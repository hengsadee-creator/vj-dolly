import type { Metadata } from "next";
import { MomentsGallery } from "@/components/MomentsGallery";
import { PROFILE_CONFIG } from "@/config/profile";
import { fetchDriveMoments } from "@/lib/drive";

export const metadata: Metadata = {
  title: `Official Moments Photo Gallery — ${PROFILE_CONFIG.stageName} (@${PROFILE_CONFIG.tiktokUsername})`,
  description: `Browse ${PROFILE_CONFIG.stageName}'s Official Moments — stage looks at ${PROFILE_CONFIG.agencyDisplayName}, backstage selfies, and candid photos automatically synced from Google Drive.`,
  alternates: {
    canonical: "/moments",
  },
};

export default async function MomentsPage() {
  const initialMoments = await fetchDriveMoments();
  return (
    <div className="page-safe-top pb-8">
      <MomentsGallery initialMoments={initialMoments} compactTop />
    </div>
  );
}
