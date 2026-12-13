import type { Metadata } from "next";
import { LinksPageView } from "@/components/LinksPageView";
import { PROFILE_CONFIG } from "@/config/profile";

export const metadata: Metadata = {
  title: `Official Links & TikTok Coins Recharge — ${PROFILE_CONFIG.stageName} (@${PROFILE_CONFIG.tiktokUsername})`,
  description: `All verified official links for ${PROFILE_CONFIG.stageName}: TikTok LIVE (@naomimouymumu), Lemon8 (lemon8-app.com/Dolly), Official TikTok Coins Recharge, and Room ${PROFILE_CONFIG.agencyDisplayName} (@top1919s).`,
  alternates: {
    canonical: "/links",
  },
};

export default function LinksPage() {
  return <LinksPageView />;
}
