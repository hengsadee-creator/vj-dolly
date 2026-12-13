import type { Metadata } from "next";
import { SchedulePageView } from "@/components/SchedulePageView";
import { PROFILE_CONFIG } from "@/config/profile";

export const metadata: Metadata = {
  title: `Live Schedule, World Clock & Phone Alerts — ${PROFILE_CONFIG.stageName} (@${PROFILE_CONFIG.tiktokUsername})`,
  description: `Check ${PROFILE_CONFIG.stageName}'s daily 04:00–08:00 AM Thailand Time (ICT) TikTok LIVE schedule converted to your city, install the Web App, and enable phone live alerts.`,
  alternates: {
    canonical: "/schedule",
  },
};

export default function SchedulePage() {
  return <SchedulePageView />;
}
