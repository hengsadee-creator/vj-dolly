import { DollyPortalClient } from "@/components/DollyPortalClient";
import { PROFILE_CONFIG } from "@/config/profile";
import { fetchDriveMoments } from "@/lib/drive";
import { getLiveStatus, type LiveStatusResponse } from "@/lib/tiktok-live";

export default async function HomePage() {
  const isStaticExport = process.env.STATIC_EXPORT === "true";

  const initialMoments = await fetchDriveMoments();

  const initialLiveStatus: LiveStatusResponse = isStaticExport
    ? {
        isLive: false,
        activeChannel: "none",
        dolly: {
          username: PROFILE_CONFIG.tiktokUsername,
          isLive: false,
          liveUrl: `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`,
        },
        room: {
          username: PROFILE_CONFIG.agencyTiktokUsername,
          isLive: false,
          liveUrl: `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}/live`,
        },
        checkedAt: new Date().toISOString(),
        source: "fallback",
        cacheTtlSeconds: 60,
      }
    : await getLiveStatus();

  return (
    <DollyPortalClient
      initialMoments={initialMoments}
      initialLiveStatus={initialLiveStatus}
    />
  );
}
