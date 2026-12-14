import { PROFILE_CONFIG } from "@/config/profile";
import {
  getAdminSettings,
  type CallAvailabilityMode,
} from "./chat-store";

export interface ChannelLiveInfo {
  username: string;
  isLive: boolean;
  liveUrl: string;
  roomId?: string;
  title?: string;
  viewerCount?: number;
}

export interface LiveStatusResponse {
  isLive: boolean;
  activeChannel: "dolly" | "room" | "none";
  dolly: ChannelLiveInfo;
  room: ChannelLiveInfo;
  callAvailability: CallAvailabilityMode;
  checkedAt: string;
  source: "live-check" | "override" | "fallback";
  cacheTtlSeconds: number;
}

const CACHE_TTL_MS = 30_000;

let cachedLiveStatus: {
  data: LiveStatusResponse;
  expiresAt: number;
} | null = null;

export function invalidateLiveStatusCache(): void {
  cachedLiveStatus = null;
}

async function checkTikTokChannelLive(
  username: string
): Promise<ChannelLiveInfo> {
  const liveUrl = `https://www.tiktok.com/@${username}/live`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const apiUrl = `https://www.tiktok.com/api-live/user/room/?aid=1988&sourceType=54&uniqueId=${encodeURIComponent(
      username
    )}`;
    const res = await fetch(apiUrl, {
      method: "GET",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
        Accept: "application/json, text/plain, */*",
        "Accept-Language": "en-US,en;q=0.9,th;q=0.8",
        Referer: liveUrl,
      },
      cache: "no-store",
    });

    if (res.ok) {
      const contentType = res.headers.get("content-type") ?? "";
      if (contentType.includes("application/json")) {
        const json = (await res.json()) as {
          data?: {
            user?: { roomId?: string };
            liveRoom?: {
              status?: number;
              title?: string;
              liveRoomStats?: { userCount?: number };
            };
          };
        };

        const roomId = json.data?.user?.roomId;
        const liveStatus = json.data?.liveRoom?.status;
        const isLive = Boolean(roomId && roomId !== "0" && liveStatus === 2);

        return {
          username,
          isLive,
          liveUrl,
          roomId: isLive ? roomId : undefined,
          title: isLive ? json.data?.liveRoom?.title : undefined,
          viewerCount: isLive
            ? json.data?.liveRoom?.liveRoomStats?.userCount
            : undefined,
        };
      }
    }

    const htmlRes = await fetch(liveUrl, {
      method: "GET",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9,th;q=0.8",
      },
      cache: "no-store",
    });

    if (htmlRes.ok) {
      const html = await htmlRes.text();
      const statusMatch = html.match(/"liveRoom":\s*\{[^}]*"status":\s*(\d+)/);
      const roomIdMatch = html.match(/"roomId":\s*"(\d{5,})"/);
      const viewerMatch = html.match(/"userCount":\s*(\d+)/);
      const isLive = statusMatch?.[1] === "2" && Boolean(roomIdMatch?.[1]);

      return {
        username,
        isLive,
        liveUrl,
        roomId: isLive ? roomIdMatch?.[1] : undefined,
        viewerCount:
          isLive && viewerMatch?.[1] ? Number(viewerMatch[1]) : undefined,
      };
    }

    return { username, isLive: false, liveUrl };
  } catch {
    return { username, isLive: false, liveUrl };
  } finally {
    clearTimeout(timeout);
  }
}

export async function getLiveStatus(): Promise<LiveStatusResponse> {
  const adminSettings = await getAdminSettings();
  const callAvailability: CallAvailabilityMode =
    adminSettings.callAvailability ?? "online";

  const dollyUrl = `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`;
  const roomUrl = `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}/live`;

  const manualDolly = Boolean(adminSettings.manualDollyLive);
  const manualRoom = Boolean(adminSettings.manualRoomLive);

  // Explicit forced offline mode
  if (adminSettings.liveOverride === "offline" && !manualDolly && !manualRoom) {
    return {
      isLive: false,
      activeChannel: "none",
      dolly: {
        username: PROFILE_CONFIG.tiktokUsername,
        isLive: false,
        liveUrl: dollyUrl,
      },
      room: {
        username: PROFILE_CONFIG.agencyTiktokUsername,
        isLive: false,
        liveUrl: roomUrl,
      },
      callAvailability,
      checkedAt: new Date().toISOString(),
      source: "override",
      cacheTtlSeconds: CACHE_TTL_MS / 1000,
    };
  }

  // Independent manual LIVE switches toggled from Dolly VJ Studio (/vj-app) or /admin
  if (manualDolly || manualRoom) {
    return {
      isLive: true,
      activeChannel: manualDolly ? "dolly" : "room",
      dolly: {
        username: PROFILE_CONFIG.tiktokUsername,
        isLive: manualDolly,
        liveUrl: dollyUrl,
      },
      room: {
        username: PROFILE_CONFIG.agencyTiktokUsername,
        isLive: manualRoom,
        liveUrl: roomUrl,
      },
      callAvailability,
      checkedAt: new Date().toISOString(),
      source: "override",
      cacheTtlSeconds: CACHE_TTL_MS / 1000,
    };
  }

  const now = Date.now();
  if (cachedLiveStatus && cachedLiveStatus.expiresAt > now) {
    return {
      ...cachedLiveStatus.data,
      callAvailability,
    };
  }

  const [dolly, room] = await Promise.all([
    checkTikTokChannelLive(PROFILE_CONFIG.tiktokUsername),
    checkTikTokChannelLive(PROFILE_CONFIG.agencyTiktokUsername),
  ]);

  const activeChannel = dolly.isLive
    ? "dolly"
    : room.isLive
      ? "room"
      : "none";

  const data: LiveStatusResponse = {
    isLive: dolly.isLive || room.isLive,
    activeChannel,
    dolly,
    room,
    callAvailability,
    checkedAt: new Date().toISOString(),
    source: "live-check",
    cacheTtlSeconds: CACHE_TTL_MS / 1000,
  };

  cachedLiveStatus = {
    data,
    expiresAt: now + CACHE_TTL_MS,
  };

  return data;
}
