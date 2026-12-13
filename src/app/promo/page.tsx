import type { Metadata } from "next";
import { PromoMediaKitView } from "@/components/PromoMediaKitView";
import { PROFILE_CONFIG } from "@/config/profile";

export const metadata: Metadata = {
  title: `Official Promo Posters & Media Kit — ${PROFILE_CONFIG.stageName}`,
  description: `Download 9:16 official promo posters, QR code, and multi-language captions to promote ${PROFILE_CONFIG.stageName} (@${PROFILE_CONFIG.tiktokUsername}) under ${PROFILE_CONFIG.agencyDisplayName}.`,
  alternates: {
    canonical: "/promo",
  },
};

export default function PromoPage() {
  return <PromoMediaKitView />;
}
