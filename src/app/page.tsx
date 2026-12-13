import type { Metadata } from "next";
import { HomePortalView } from "@/components/HomePortalView";
import { PROFILE_CONFIG } from "@/config/profile";
import { fetchDriveMoments } from "@/lib/drive";

export const metadata: Metadata = {
  title: `${PROFILE_CONFIG.stageName} (@${PROFILE_CONFIG.tiktokUsername}) — Official Moments, Live Schedule & Global Fan App`,
  description: `Official website of ${PROFILE_CONFIG.stageName} (Dolly, Dance VJ Thailand under ${PROFILE_CONFIG.agencyDisplayName}). Watch daily TikTok LIVE 04:00–08:00 AM ICT, browse Official Moments, install the Web App & get live alerts.`,
  alternates: {
    canonical: "/",
  },
};

export default async function HomePage() {
  const initialMoments = await fetchDriveMoments();
  return <HomePortalView initialMoments={initialMoments} />;
}
