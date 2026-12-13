import fs from "fs/promises";
import path from "path";
import type { PushSubscription } from "web-push";
import type { SupportedLang } from "@/i18n/types";

export interface StoredFanSubscription {
  endpoint: string;
  subscription: PushSubscription;
  lang: SupportedLang;
  notifyDolly: boolean;
  notifyRoom: boolean;
  notifyPreLive: boolean;
  userEmail?: string;
  userName?: string;
  updatedAt: string;
}

export interface LiveBroadcastState {
  dollyWasLive: boolean;
  roomWasLive: boolean;
  lastDollyNotifiedAt: number;
  lastRoomNotifiedAt: number;
}

interface LocalStoreFile {
  subscriptions: Record<string, StoredFanSubscription>;
  liveState: LiveBroadcastState;
}

const DEFAULT_LIVE_STATE: LiveBroadcastState = {
  dollyWasLive: false,
  roomWasLive: false,
  lastDollyNotifiedAt: 0,
  lastRoomNotifiedAt: 0,
};

const LOCAL_STORE_PATH = path.join("/tmp", "vj-dolly-push-store.json");
const REDIS_SUBS_KEY = "vj_dolly:push_subs_v1";
const REDIS_STATE_KEY = "vj_dolly:live_state_v1";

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

  if (!res.ok) {
    throw new Error(`Upstash Redis error (${res.status})`);
  }

  const data = (await res.json()) as { result?: T };
  return data.result ?? null;
}

async function readLocalStore(): Promise<LocalStoreFile> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalStoreFile>;
    return {
      subscriptions: parsed.subscriptions ?? {},
      liveState: { ...DEFAULT_LIVE_STATE, ...(parsed.liveState ?? {}) },
    };
  } catch {
    return {
      subscriptions: {},
      liveState: { ...DEFAULT_LIVE_STATE },
    };
  }
}

async function writeLocalStore(store: LocalStoreFile): Promise<void> {
  try {
    await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.warn("[push-store] Failed to persist local store:", err);
  }
}

export async function saveFanSubscription(
  record: StoredFanSubscription
): Promise<void> {
  if (hasUpstash()) {
    await upstashCommand([
      "HSET",
      REDIS_SUBS_KEY,
      record.endpoint,
      JSON.stringify(record),
    ]);
    return;
  }

  const store = await readLocalStore();
  store.subscriptions[record.endpoint] = record;
  await writeLocalStore(store);
}

export async function removeFanSubscription(endpoint: string): Promise<void> {
  if (hasUpstash()) {
    await upstashCommand(["HDEL", REDIS_SUBS_KEY, endpoint]);
    return;
  }

  const store = await readLocalStore();
  delete store.subscriptions[endpoint];
  await writeLocalStore(store);
}

export async function listFanSubscriptions(): Promise<StoredFanSubscription[]> {
  if (hasUpstash()) {
    const result = await upstashCommand<string[]>(["HVALS", REDIS_SUBS_KEY]);
    if (!Array.isArray(result)) return [];
    const items: StoredFanSubscription[] = [];
    for (const raw of result) {
      try {
        items.push(JSON.parse(raw) as StoredFanSubscription);
      } catch {
        // Ignore malformed entry
      }
    }
    return items;
  }

  const store = await readLocalStore();
  return Object.values(store.subscriptions);
}

export async function getLiveBroadcastState(): Promise<LiveBroadcastState> {
  if (hasUpstash()) {
    const raw = await upstashCommand<string>(["GET", REDIS_STATE_KEY]);
    if (!raw) return { ...DEFAULT_LIVE_STATE };
    try {
      return {
        ...DEFAULT_LIVE_STATE,
        ...(JSON.parse(raw) as Partial<LiveBroadcastState>),
      };
    } catch {
      return { ...DEFAULT_LIVE_STATE };
    }
  }

  const store = await readLocalStore();
  return store.liveState;
}

export async function setLiveBroadcastState(
  next: LiveBroadcastState
): Promise<void> {
  if (hasUpstash()) {
    await upstashCommand(["SET", REDIS_STATE_KEY, JSON.stringify(next)]);
    return;
  }

  const store = await readLocalStore();
  store.liveState = next;
  await writeLocalStore(store);
}
