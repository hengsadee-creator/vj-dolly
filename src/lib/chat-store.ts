import fs from "fs/promises";
import path from "path";
import type { SupportedLang } from "@/i18n/types";

export interface FanChatProfile {
  fanId: string;
  name: string;
  avatar?: string;
  lang: SupportedLang;
  provider: string;
  updatedAt: string;
}

export interface PrivateChatMessage {
  id: string;
  sender: "fan" | "dolly";
  originalText: string;
  originalLang: SupportedLang;
  translatedText: string;
  targetLang: SupportedLang;
  imageDataUrl?: string;
  createdAt: string;
}

export interface LiveCallSubtitle {
  id: string;
  speaker: "fan" | "dolly";
  originalText: string;
  translatedText: string;
  sourceLang: SupportedLang;
  targetLang: SupportedLang;
  createdAt: string;
}

export interface VideoCallSession {
  callId: string;
  fanId: string;
  status: "idle" | "ringing" | "active" | "ended";
  startedAt: string;
  updatedAt: string;
  offerSdp?: string;
  answerSdp?: string;
  fanCandidates: string[];
  dollyCandidates: string[];
  subtitles: LiveCallSubtitle[];
}

export interface PrivateFanThread {
  fan: FanChatProfile;
  messages: PrivateChatMessage[];
  callSession?: VideoCallSession;
  unreadForDolly: number;
  lastActivityAt: string;
}

interface LocalChatDb {
  threads: Record<string, PrivateFanThread>;
  downloadsCount: number;
}

const LOCAL_CHAT_PATH = path.join("/tmp", "vj-dolly-private-chat.json");
const REDIS_THREADS_KEY = "vj_dolly:private_threads_v1";
const REDIS_DOWNLOADS_KEY = "vj_dolly:app_downloads_v1";
const BASELINE_DOWNLOADS = 1248;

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

async function readLocalDb(): Promise<LocalChatDb> {
  try {
    const raw = await fs.readFile(LOCAL_CHAT_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalChatDb>;
    return {
      threads: parsed.threads ?? {},
      downloadsCount: parsed.downloadsCount ?? BASELINE_DOWNLOADS,
    };
  } catch {
    return {
      threads: {},
      downloadsCount: BASELINE_DOWNLOADS,
    };
  }
}

async function writeLocalDb(db: LocalChatDb): Promise<void> {
  try {
    await fs.writeFile(LOCAL_CHAT_PATH, JSON.stringify(db, null, 2), "utf8");
  } catch (err) {
    console.warn("[chat-store] Failed to write local db:", err);
  }
}

export function verifyAdminPin(pin?: string | null): boolean {
  const expected = process.env.DOLLY_ADMIN_PIN?.trim() || "1919";
  return Boolean(pin && pin.trim() === expected);
}

export async function getPrivateThread(
  fanId: string
): Promise<PrivateFanThread | null> {
  if (!fanId) return null;
  if (hasUpstash()) {
    const raw = await upstashCommand<string>([
      "HGET",
      REDIS_THREADS_KEY,
      fanId,
    ]);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as PrivateFanThread;
    } catch {
      return null;
    }
  }

  const db = await readLocalDb();
  return db.threads[fanId] ?? null;
}

export async function savePrivateThread(
  thread: PrivateFanThread
): Promise<void> {
  // Keep latest 100 messages and latest 40 call subtitles per thread for crisp speed
  const trimmed: PrivateFanThread = {
    ...thread,
    messages: thread.messages.slice(-100),
    callSession: thread.callSession
      ? {
          ...thread.callSession,
          subtitles: thread.callSession.subtitles.slice(-40),
          fanCandidates: thread.callSession.fanCandidates.slice(-30),
          dollyCandidates: thread.callSession.dollyCandidates.slice(-30),
        }
      : undefined,
  };

  if (hasUpstash()) {
    await upstashCommand([
      "HSET",
      REDIS_THREADS_KEY,
      trimmed.fan.fanId,
      JSON.stringify(trimmed),
    ]);
    return;
  }

  const db = await readLocalDb();
  db.threads[trimmed.fan.fanId] = trimmed;
  await writeLocalDb(db);
}

export async function listAllThreadsForDollyAdmin(): Promise<
  PrivateFanThread[]
> {
  let list: PrivateFanThread[] = [];
  if (hasUpstash()) {
    const rawList = await upstashCommand<string[]>(["HVALS", REDIS_THREADS_KEY]);
    if (Array.isArray(rawList)) {
      for (const raw of rawList) {
        try {
          list.push(JSON.parse(raw) as PrivateFanThread);
        } catch {
          // Ignore malformed entry
        }
      }
    }
  } else {
    const db = await readLocalDb();
    list = Object.values(db.threads);
  }

  return list.sort((a, b) => {
    const aRinging = a.callSession?.status === "ringing" ? 1 : 0;
    const bRinging = b.callSession?.status === "ringing" ? 1 : 0;
    if (aRinging !== bRinging) return bRinging - aRinging;
    return b.lastActivityAt.localeCompare(a.lastActivityAt);
  });
}

export async function getAppDownloadsCount(): Promise<number> {
  if (hasUpstash()) {
    const val = await upstashCommand<string | number>([
      "GET",
      REDIS_DOWNLOADS_KEY,
    ]);
    const parsed = Number(val);
    if (Number.isFinite(parsed) && parsed > 0) {
      return BASELINE_DOWNLOADS + parsed;
    }
    return BASELINE_DOWNLOADS;
  }

  const db = await readLocalDb();
  return db.downloadsCount;
}

export async function incrementAppDownloadsCount(): Promise<number> {
  if (hasUpstash()) {
    const val = await upstashCommand<number>(["INCR", REDIS_DOWNLOADS_KEY]);
    return BASELINE_DOWNLOADS + (Number(val) || 1);
  }

  const db = await readLocalDb();
  db.downloadsCount = (db.downloadsCount || BASELINE_DOWNLOADS) + 1;
  await writeLocalDb(db);
  return db.downloadsCount;
}
