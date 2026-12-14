import type { SupportedLang } from "@/i18n/types";
import { readCloudDoc, writeCloudDoc } from "./cloud-db";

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
  callRoomId?: string;
  speaker: "fan" | "dolly";
  originalText: string;
  translatedText: string;
  sourceLang: SupportedLang;
  targetLang: SupportedLang;
  createdAt: string;
}

export interface VideoCallSession {
  callId: string;
  callRoomId?: string;
  fanId: string;
  initiatedBy?: "fan" | "dolly";
  callerPeerId?: string;
  calleePeerId?: string;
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

export type CallAvailabilityMode = "online" | "busy" | "offline";

export interface DollyPortalAdminSettings {
  adminPin: string;
  liveOverride: "auto" | "live_dolly" | "live_room" | "offline";
  manualDollyLive?: boolean;
  manualRoomLive?: boolean;
  callAvailability?: CallAvailabilityMode;
  muteAdminTelegramAlerts?: boolean;
  announcement?: string;
  updatedAt: string;
}

interface ChatDbDoc {
  threads: Record<string, PrivateFanThread>;
}

interface StatsDbDoc {
  downloadsCount: number;
}

const CHAT_DOC_KEY = "private-chat-threads";
const STATS_DOC_KEY = "portal-stats";
const SETTINGS_DOC_KEY = "admin-settings";
const BASELINE_DOWNLOADS = 1248;

export async function getAdminSettings(): Promise<DollyPortalAdminSettings> {
  const defaultPin = process.env.DOLLY_ADMIN_PIN?.trim() || "1919";
  const defaultOverride = (
    process.env.DOLLY_LIVE_OVERRIDE?.trim().toLowerCase() || "auto"
  ) as DollyPortalAdminSettings["liveOverride"];

  const stored = await readCloudDoc<DollyPortalAdminSettings>(SETTINGS_DOC_KEY, {
    adminPin: defaultPin,
    liveOverride:
      defaultOverride === "live_dolly" ||
      defaultOverride === "live_room" ||
      defaultOverride === "offline"
        ? defaultOverride
        : "auto",
    manualDollyLive: false,
    manualRoomLive: false,
    callAvailability: "online",
    muteAdminTelegramAlerts: false,
    updatedAt: new Date().toISOString(),
  });

  return {
    ...stored,
    manualDollyLive:
      stored.manualDollyLive ?? stored.liveOverride === "live_dolly",
    manualRoomLive:
      stored.manualRoomLive ?? stored.liveOverride === "live_room",
    callAvailability: stored.callAvailability ?? "online",
    muteAdminTelegramAlerts: Boolean(stored.muteAdminTelegramAlerts),
  };
}

export async function updateAdminSettings(
  patch: Partial<
    Pick<
      DollyPortalAdminSettings,
      | "adminPin"
      | "liveOverride"
      | "manualDollyLive"
      | "manualRoomLive"
      | "callAvailability"
      | "muteAdminTelegramAlerts"
      | "announcement"
    >
  >
): Promise<DollyPortalAdminSettings> {
  const current = await getAdminSettings();
  const next: DollyPortalAdminSettings = {
    ...current,
    ...(patch.adminPin && patch.adminPin.trim().length >= 4
      ? { adminPin: patch.adminPin.trim().slice(0, 24) }
      : {}),
    ...(patch.liveOverride ? { liveOverride: patch.liveOverride } : {}),
    ...(typeof patch.manualDollyLive === "boolean"
      ? { manualDollyLive: patch.manualDollyLive }
      : {}),
    ...(typeof patch.manualRoomLive === "boolean"
      ? { manualRoomLive: patch.manualRoomLive }
      : {}),
    ...(patch.callAvailability
      ? { callAvailability: patch.callAvailability }
      : {}),
    ...(typeof patch.muteAdminTelegramAlerts === "boolean"
      ? { muteAdminTelegramAlerts: patch.muteAdminTelegramAlerts }
      : {}),
    ...(patch.announcement !== undefined
      ? { announcement: patch.announcement.slice(0, 180) }
      : {}),
    updatedAt: new Date().toISOString(),
  };

  // Keep legacy liveOverride consistent when independent switches are toggled
  if (
    typeof patch.manualDollyLive === "boolean" ||
    typeof patch.manualRoomLive === "boolean"
  ) {
    if (next.manualDollyLive) {
      next.liveOverride = "live_dolly";
    } else if (next.manualRoomLive) {
      next.liveOverride = "live_room";
    } else {
      next.liveOverride = "auto";
    }
  } else if (patch.liveOverride) {
    next.manualDollyLive = patch.liveOverride === "live_dolly";
    next.manualRoomLive = patch.liveOverride === "live_room";
  }

  await writeCloudDoc(SETTINGS_DOC_KEY, next);
  return next;
}

export async function verifyAdminPin(pin?: string | null): Promise<boolean> {
  if (!pin?.trim()) return false;
  const settings = await getAdminSettings();
  return pin.trim() === settings.adminPin;
}

export async function getPrivateThread(
  fanId: string
): Promise<PrivateFanThread | null> {
  if (!fanId) return null;
  const db = await readCloudDoc<ChatDbDoc>(CHAT_DOC_KEY, { threads: {} });
  return db.threads[fanId] ?? null;
}

export async function savePrivateThread(
  thread: PrivateFanThread
): Promise<void> {
  const db = await readCloudDoc<ChatDbDoc>(CHAT_DOC_KEY, { threads: {} });
  db.threads[thread.fan.fanId] = {
    ...thread,
    messages: thread.messages.slice(-100),
    callSession: thread.callSession
      ? {
          ...thread.callSession,
          // Strictly NEVER persist live call transcripts to the database
          subtitles: [],
          fanCandidates: thread.callSession.fanCandidates.slice(-10),
          dollyCandidates: thread.callSession.dollyCandidates.slice(-10),
        }
      : undefined,
  };
  await writeCloudDoc(CHAT_DOC_KEY, db);
}

export async function listAllThreadsForDollyAdmin(): Promise<
  PrivateFanThread[]
> {
  const db = await readCloudDoc<ChatDbDoc>(CHAT_DOC_KEY, { threads: {} });
  return Object.values(db.threads).sort((a, b) => {
    const aRinging = a.callSession?.status === "ringing" ? 1 : 0;
    const bRinging = b.callSession?.status === "ringing" ? 1 : 0;
    if (aRinging !== bRinging) return bRinging - aRinging;
    return b.lastActivityAt.localeCompare(a.lastActivityAt);
  });
}

export async function getAppDownloadsCount(): Promise<number> {
  const stats = await readCloudDoc<StatsDbDoc>(STATS_DOC_KEY, {
    downloadsCount: BASELINE_DOWNLOADS,
  });
  return stats.downloadsCount || BASELINE_DOWNLOADS;
}

export async function incrementAppDownloadsCount(): Promise<number> {
  const stats = await readCloudDoc<StatsDbDoc>(STATS_DOC_KEY, {
    downloadsCount: BASELINE_DOWNLOADS,
  });
  stats.downloadsCount = (stats.downloadsCount || BASELINE_DOWNLOADS) + 1;
  await writeCloudDoc(STATS_DOC_KEY, stats);
  return stats.downloadsCount;
}

function getCallSubDocKey(fanId: string): string {
  const safe = fanId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 60);
  return `call-subs-${safe}`;
}

export async function getCallSubtitles(
  fanId: string
): Promise<LiveCallSubtitle[]> {
  if (!fanId) return [];
  const doc = await readCloudDoc<{ items: LiveCallSubtitle[] }>(
    getCallSubDocKey(fanId),
    { items: [] }
  );
  return Array.isArray(doc.items) ? doc.items : [];
}

export async function appendCallSubtitle(
  fanId: string,
  subtitle: LiveCallSubtitle
): Promise<LiveCallSubtitle[]> {
  const existing = await getCallSubtitles(fanId);
  const next = [...existing.slice(-39), subtitle];
  await writeCloudDoc(getCallSubDocKey(fanId), { items: next });
  return next;
}

export async function clearCallSubtitles(fanId: string): Promise<void> {
  if (!fanId) return;
  await writeCloudDoc(getCallSubDocKey(fanId), { items: [] });
}
