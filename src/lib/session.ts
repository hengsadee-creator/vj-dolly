import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import type { SupportedLang } from "@/i18n/types";

export type AuthProviderType = "google" | "whatsapp" | "wechat" | "guest";

export interface SessionFanUser {
  mode: AuthProviderType;
  id: string;
  name: string;
  email?: string;
  phone?: string;
  wechatOpenId?: string;
  picture?: string;
  lang?: SupportedLang;
  signedInAt: string;
}

export interface ChannelSubscriber {
  channel: "whatsapp" | "wechat";
  recipientId: string; // E.164 phone for WhatsApp or openid for WeChat
  name: string;
  lang: SupportedLang;
  notifyDolly: boolean;
  notifyRoom: boolean;
  updatedAt: string;
}

interface OtpRecord {
  codeHash: string;
  expiresAt: number;
  attempts: number;
}

interface LocalMultiStore {
  otps: Record<string, OtpRecord>;
  subscribers: Record<string, ChannelSubscriber>;
}

const LOCAL_MULTI_PATH = path.join("/tmp", "vj-dolly-channels-store.json");
const REDIS_SUBS_KEY = "vj_dolly:channel_subs_v1";
const REDIS_OTP_PREFIX = "vj_dolly:wa_otp:";

export const SESSION_COOKIE_NAME = "vj_dolly_session";

function getSessionSecret(): string {
  return (
    process.env.AUTH_SESSION_SECRET?.trim() ||
    process.env.VAPID_PRIVATE_KEY?.trim() ||
    "vj-dolly-dev-session-secret-change-in-production"
  );
}

function hasUpstash(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );
}

async function upstashCommand<T = unknown>(args: string[]): Promise<T | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Upstash error (${res.status})`);
  const data = (await res.json()) as { result?: T };
  return data.result ?? null;
}

async function readLocalMulti(): Promise<LocalMultiStore> {
  try {
    const raw = await fs.readFile(LOCAL_MULTI_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalMultiStore>;
    return {
      otps: parsed.otps ?? {},
      subscribers: parsed.subscribers ?? {},
    };
  } catch {
    return { otps: {}, subscribers: {} };
  }
}

async function writeLocalMulti(store: LocalMultiStore): Promise<void> {
  try {
    await fs.writeFile(LOCAL_MULTI_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.warn("[session.ts] Failed to write local multi store:", err);
  }
}

function b64url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

export function signSessionToken(user: SessionFanUser): string {
  const payload = b64url(JSON.stringify(user));
  const sig = b64url(
    crypto
      .createHmac("sha256", getSessionSecret())
      .update(payload)
      .digest()
  );
  return `${payload}.${sig}`;
}

export function verifySessionToken(token?: string | null): SessionFanUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;

  const expected = b64url(
    crypto
      .createHmac("sha256", getSessionSecret())
      .update(payload)
      .digest()
  );
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }

  try {
    const padded = payload
      .replaceAll("-", "+")
      .replaceAll("_", "/")
      .padEnd(payload.length + ((4 - (payload.length % 4)) % 4), "=");
    return JSON.parse(Buffer.from(padded, "base64").toString("utf8")) as SessionFanUser;
  } catch {
    return null;
  }
}

export function normalizePhoneE164(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  // Convenience: Thai local numbers starting with 0 (e.g. 0812345678 -> 66812345678)
  if (digits.startsWith("0") && digits.length === 10) {
    return `66${digits.slice(1)}`;
  }
  return digits;
}

export async function createWhatsAppOtp(phoneDigits: string): Promise<string> {
  const code = String(crypto.randomInt(100000, 999999));
  const codeHash = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`${phoneDigits}:${code}`)
    .digest("hex");

  const record: OtpRecord = {
    codeHash,
    expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes
    attempts: 0,
  };

  if (hasUpstash()) {
    await upstashCommand([
      "SET",
      `${REDIS_OTP_PREFIX}${phoneDigits}`,
      JSON.stringify(record),
      "EX",
      "300",
    ]);
  } else {
    const store = await readLocalMulti();
    store.otps[phoneDigits] = record;
    await writeLocalMulti(store);
  }

  return code;
}

export async function verifyWhatsAppOtp(
  phoneDigits: string,
  code: string
): Promise<boolean> {
  let record: OtpRecord | null = null;

  if (hasUpstash()) {
    const raw = await upstashCommand<string>([
      "GET",
      `${REDIS_OTP_PREFIX}${phoneDigits}`,
    ]);
    if (raw) {
      try {
        record = JSON.parse(raw) as OtpRecord;
      } catch {
        record = null;
      }
    }
  } else {
    const store = await readLocalMulti();
    record = store.otps[phoneDigits] ?? null;
  }

  if (!record || record.expiresAt < Date.now() || record.attempts >= 5) {
    return false;
  }

  const candidateHash = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`${phoneDigits}:${code.trim()}`)
    .digest("hex");

  const ok =
    candidateHash.length === record.codeHash.length &&
    crypto.timingSafeEqual(
      Buffer.from(candidateHash),
      Buffer.from(record.codeHash)
    );

  if (ok) {
    if (hasUpstash()) {
      await upstashCommand(["DEL", `${REDIS_OTP_PREFIX}${phoneDigits}`]);
    } else {
      const store = await readLocalMulti();
      delete store.otps[phoneDigits];
      await writeLocalMulti(store);
    }
    return true;
  }

  // Increment failed attempts
  record.attempts += 1;
  if (hasUpstash()) {
    await upstashCommand([
      "SET",
      `${REDIS_OTP_PREFIX}${phoneDigits}`,
      JSON.stringify(record),
      "EX",
      "300",
    ]);
  } else {
    const store = await readLocalMulti();
    store.otps[phoneDigits] = record;
    await writeLocalMulti(store);
  }
  return false;
}

export async function saveChannelSubscriber(
  sub: ChannelSubscriber
): Promise<void> {
  const key = `${sub.channel}:${sub.recipientId}`;
  if (hasUpstash()) {
    await upstashCommand(["HSET", REDIS_SUBS_KEY, key, JSON.stringify(sub)]);
    return;
  }
  const store = await readLocalMulti();
  store.subscribers[key] = sub;
  await writeLocalMulti(store);
}

export async function listChannelSubscribers(
  channel: "whatsapp" | "wechat"
): Promise<ChannelSubscriber[]> {
  if (hasUpstash()) {
    const rawList = await upstashCommand<string[]>(["HVALS", REDIS_SUBS_KEY]);
    if (!Array.isArray(rawList)) return [];
    const results: ChannelSubscriber[] = [];
    for (const raw of rawList) {
      try {
        const parsed = JSON.parse(raw) as ChannelSubscriber;
        if (parsed.channel === channel) results.push(parsed);
      } catch {
        // Ignore malformed
      }
    }
    return results;
  }
  const store = await readLocalMulti();
  return Object.values(store.subscribers).filter((s) => s.channel === channel);
}
