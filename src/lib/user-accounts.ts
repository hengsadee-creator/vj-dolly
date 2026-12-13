import crypto from "crypto";
import type { SupportedLang } from "@/i18n/types";
import { readCloudDoc, writeCloudDoc } from "./cloud-db";
import type { AuthProviderType, SessionFanUser } from "./session";

export interface StoredFanAccount {
  fanId: string;
  provider: AuthProviderType;
  identifier: string; // normalized lowercase email, phone digits, or wechat id
  name: string;
  bio?: string;
  picture?: string;
  lang: SupportedLang;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

interface AccountsDb {
  byKey: Record<string, StoredFanAccount>; // key: `${provider}:${identifier}`
  byFanId: Record<string, string>; // fanId -> key
}

const ACCOUNTS_DOC_KEY = "fan-accounts";

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

export function normalizeAccountIdentifier(
  provider: AuthProviderType,
  raw: string
): string {
  const trimmed = raw.trim();
  if (provider === "google") {
    return trimmed.toLowerCase();
  }
  if (provider === "whatsapp") {
    const digits = trimmed.replace(/[^\d]/g, "");
    if (digits.startsWith("0") && digits.length === 10) {
      return `66${digits.slice(1)}`;
    }
    return digits;
  }
  return trimmed.toLowerCase();
}

export function toSessionUser(account: StoredFanAccount): SessionFanUser {
  const cookieSafePicture =
    account.picture && !account.picture.startsWith("data:")
      ? account.picture
      : undefined;
  return {
    mode: account.provider,
    id: account.fanId,
    name: account.name,
    email: account.provider === "google" ? account.identifier : undefined,
    phone: account.provider === "whatsapp" ? `+${account.identifier}` : undefined,
    wechatOpenId: account.provider === "wechat" ? account.identifier : undefined,
    picture: cookieSafePicture,
    lang: account.lang,
    signedInAt: account.updatedAt,
  };
}

export async function registerOrLoginFanAccount(options: {
  action: "register" | "login";
  provider: "google" | "whatsapp" | "wechat";
  identifier: string;
  password: string;
  name?: string;
  lang?: SupportedLang;
}): Promise<{ ok: true; account: StoredFanAccount } | { ok: false; error: string }> {
  const normalized = normalizeAccountIdentifier(
    options.provider,
    options.identifier
  );
  if (!normalized || normalized.length < 3) {
    return { ok: false, error: "Please enter a valid Gmail, phone number, or WeChat ID." };
  }
  if (options.provider === "google" && !normalized.includes("@")) {
    return { ok: false, error: "Please enter a valid Gmail / Email address." };
  }
  if (options.password.length < 4) {
    return { ok: false, error: "Password must be at least 4 characters." };
  }

  const db = await readCloudDoc<AccountsDb>(ACCOUNTS_DOC_KEY, {
    byKey: {},
    byFanId: {},
  });

  const compositeKey = `${options.provider}:${normalized}`;
  const existing = db.byKey[compositeKey];

  if (options.action === "login") {
    if (!existing) {
      return {
        ok: false,
        error: "Account not found. Switch to Create Account to sign up!",
      };
    }
    const candidate = hashPassword(options.password, existing.passwordSalt);
    const matches =
      candidate.length === existing.passwordHash.length &&
      crypto.timingSafeEqual(
        Buffer.from(candidate),
        Buffer.from(existing.passwordHash)
      );
    if (!matches) {
      return { ok: false, error: "Incorrect password. Please try again." };
    }
    existing.updatedAt = new Date().toISOString();
    if (options.lang) existing.lang = options.lang;
    await writeCloudDoc(ACCOUNTS_DOC_KEY, db);
    return { ok: true, account: existing };
  }

  // Register new account (if already exists, verify password cleanly so re-entering works smoothly!)
  if (existing) {
    const candidate = hashPassword(options.password, existing.passwordSalt);
    if (
      candidate.length === existing.passwordHash.length &&
      crypto.timingSafeEqual(
        Buffer.from(candidate),
        Buffer.from(existing.passwordHash)
      )
    ) {
      return { ok: true, account: existing };
    }
    return {
      ok: false,
      error: "This account is already registered. Please sign in with your password.",
    };
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const now = new Date().toISOString();
  const prefix =
    options.provider === "google"
      ? "gm"
      : options.provider === "whatsapp"
        ? "wa"
        : "wx";
  const fanId = `${prefix}_${crypto.randomBytes(6).toString("hex")}`;

  const defaultName =
    options.name?.trim() ||
    (options.provider === "google"
      ? normalized.split("@")[0]
      : options.provider === "whatsapp"
        ? `+${normalized}`
        : normalized);

  const created: StoredFanAccount = {
    fanId,
    provider: options.provider,
    identifier: normalized,
    name: defaultName.slice(0, 48),
    lang: options.lang ?? "th",
    passwordSalt: salt,
    passwordHash: hashPassword(options.password, salt),
    createdAt: now,
    updatedAt: now,
  };

  db.byKey[compositeKey] = created;
  db.byFanId[fanId] = compositeKey;
  await writeCloudDoc(ACCOUNTS_DOC_KEY, db);

  return { ok: true, account: created };
}

export async function updateStoredFanAccountProfile(options: {
  fanId: string;
  name?: string;
  picture?: string;
  bio?: string;
  lang?: SupportedLang;
}): Promise<StoredFanAccount | null> {
  const db = await readCloudDoc<AccountsDb>(ACCOUNTS_DOC_KEY, {
    byKey: {},
    byFanId: {},
  });
  const key = db.byFanId[options.fanId];
  if (!key || !db.byKey[key]) return null;

  const acc = db.byKey[key];
  if (options.name !== undefined && options.name.trim()) {
    acc.name = options.name.trim().slice(0, 48);
  }
  if (options.picture !== undefined) {
    acc.picture = options.picture.slice(0, 260_000);
  }
  if (options.bio !== undefined) {
    acc.bio = options.bio.slice(0, 160);
  }
  if (options.lang !== undefined) {
    acc.lang = options.lang;
  }
  acc.updatedAt = new Date().toISOString();

  await writeCloudDoc(ACCOUNTS_DOC_KEY, db);
  return acc;
}

export async function getStoredFanAccountById(
  fanId: string
): Promise<StoredFanAccount | null> {
  const db = await readCloudDoc<AccountsDb>(ACCOUNTS_DOC_KEY, {
    byKey: {},
    byFanId: {},
  });
  const key = db.byFanId[fanId];
  return key ? db.byKey[key] ?? null : null;
}

export async function upsertOAuthFanAccount(options: {
  provider: "google" | "wechat";
  identifier: string;
  name: string;
  picture?: string;
  lang?: SupportedLang;
}): Promise<StoredFanAccount> {
  const normalized = normalizeAccountIdentifier(
    options.provider,
    options.identifier
  );
  const db = await readCloudDoc<AccountsDb>(ACCOUNTS_DOC_KEY, {
    byKey: {},
    byFanId: {},
  });

  const compositeKey = `${options.provider}:${normalized}`;
  const now = new Date().toISOString();
  const existing = db.byKey[compositeKey];

  if (existing) {
    if (!existing.picture && options.picture) {
      existing.picture = options.picture;
    }
    if (options.lang) existing.lang = options.lang;
    existing.updatedAt = now;
    await writeCloudDoc(ACCOUNTS_DOC_KEY, db);
    return existing;
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const randomSecret = crypto.randomBytes(24).toString("hex");
  const prefix = options.provider === "google" ? "gg" : "wx";
  const fanId = `${prefix}_${crypto.randomBytes(6).toString("hex")}`;

  const created: StoredFanAccount = {
    fanId,
    provider: options.provider,
    identifier: normalized,
    name: (options.name || normalized.split("@")[0] || "Dolly Fan").slice(0, 48),
    picture: options.picture,
    lang: options.lang ?? "th",
    passwordSalt: salt,
    passwordHash: hashPassword(randomSecret, salt),
    createdAt: now,
    updatedAt: now,
  };

  db.byKey[compositeKey] = created;
  db.byFanId[fanId] = compositeKey;
  await writeCloudDoc(ACCOUNTS_DOC_KEY, db);
  return created;
}

export async function countRegisteredAccounts(): Promise<number> {
  const db = await readCloudDoc<AccountsDb>(ACCOUNTS_DOC_KEY, {
    byKey: {},
    byFanId: {},
  });
  return Object.keys(db.byKey).length;
}
