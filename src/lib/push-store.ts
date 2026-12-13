import type { PushSubscription } from "web-push";
import type { SupportedLang } from "@/i18n/types";
import { readCloudDoc, writeCloudDoc } from "./cloud-db";

export interface StoredFanSubscription {
  endpoint: string;
  subscription: PushSubscription;
  fanId?: string;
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

interface PushDbDoc {
  subscriptions: Record<string, StoredFanSubscription>;
  liveState: LiveBroadcastState;
}

const DEFAULT_LIVE_STATE: LiveBroadcastState = {
  dollyWasLive: false,
  roomWasLive: false,
  lastDollyNotifiedAt: 0,
  lastRoomNotifiedAt: 0,
};

const PUSH_DOC_KEY = "web-push-subscriptions";

export async function saveFanSubscription(
  record: StoredFanSubscription
): Promise<void> {
  const db = await readCloudDoc<PushDbDoc>(PUSH_DOC_KEY, {
    subscriptions: {},
    liveState: { ...DEFAULT_LIVE_STATE },
  });
  db.subscriptions[record.endpoint] = record;
  await writeCloudDoc(PUSH_DOC_KEY, db);
}

export async function removeFanSubscription(endpoint: string): Promise<void> {
  const db = await readCloudDoc<PushDbDoc>(PUSH_DOC_KEY, {
    subscriptions: {},
    liveState: { ...DEFAULT_LIVE_STATE },
  });
  delete db.subscriptions[endpoint];
  await writeCloudDoc(PUSH_DOC_KEY, db);
}

export async function listFanSubscriptions(): Promise<StoredFanSubscription[]> {
  const db = await readCloudDoc<PushDbDoc>(PUSH_DOC_KEY, {
    subscriptions: {},
    liveState: { ...DEFAULT_LIVE_STATE },
  });
  return Object.values(db.subscriptions);
}

export async function getLiveBroadcastState(): Promise<LiveBroadcastState> {
  const db = await readCloudDoc<PushDbDoc>(PUSH_DOC_KEY, {
    subscriptions: {},
    liveState: { ...DEFAULT_LIVE_STATE },
  });
  return { ...DEFAULT_LIVE_STATE, ...db.liveState };
}

export async function setLiveBroadcastState(
  next: LiveBroadcastState
): Promise<void> {
  const db = await readCloudDoc<PushDbDoc>(PUSH_DOC_KEY, {
    subscriptions: {},
    liveState: { ...DEFAULT_LIVE_STATE },
  });
  db.liveState = next;
  await writeCloudDoc(PUSH_DOC_KEY, db);
}
