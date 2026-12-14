import type { LiveCallSubtitle } from "@/lib/chat-store";

export const SAFE_ROOM_ID = /^[a-zA-Z0-9_-]{8,80}$/;
const EPHEMERAL_ROOM_TTL_MS = 15 * 60 * 1000;

// Strictly ephemeral in-memory caption store keyed ONLY by single-use UUID v4 callRoomId.
// NEVER persisted to PostgreSQL or localStorage, and wiped immediately on hangup.
const globalStore = globalThis as unknown as {
  __vjDollyEphemeralRooms?: Map<
    string,
    { expiresAt: number; items: LiveCallSubtitle[] }
  >;
};

const ephemeralRoomCaptions =
  globalStore.__vjDollyEphemeralRooms ??
  (globalStore.__vjDollyEphemeralRooms = new Map<
    string,
    { expiresAt: number; items: LiveCallSubtitle[] }
  >());

function pruneExpiredRooms() {
  const now = Date.now();
  for (const [key, entry] of ephemeralRoomCaptions.entries()) {
    if (entry.expiresAt <= now) {
      ephemeralRoomCaptions.delete(key);
    }
  }
}

export function appendEphemeralSubtitle(
  callRoomId: string,
  sub: LiveCallSubtitle
): LiveCallSubtitle[] {
  pruneExpiredRooms();
  const prev = ephemeralRoomCaptions.get(callRoomId)?.items ?? [];
  const next = [...prev, sub].slice(-20);
  ephemeralRoomCaptions.set(callRoomId, {
    expiresAt: Date.now() + EPHEMERAL_ROOM_TTL_MS,
    items: next,
  });
  return next;
}

export function readEphemeralSubtitles(
  callRoomId?: string
): LiveCallSubtitle[] {
  if (!callRoomId || !SAFE_ROOM_ID.test(callRoomId)) return [];
  pruneExpiredRooms();
  return ephemeralRoomCaptions.get(callRoomId)?.items ?? [];
}

export function wipeEphemeralRoom(callRoomId?: string): void {
  if (!callRoomId) return;
  ephemeralRoomCaptions.delete(callRoomId);
}
