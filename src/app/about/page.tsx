import type { Metadata } from "next";
import { AboutPageView } from "@/components/AboutPageView";
import { PROFILE_CONFIG } from "@/config/profile";

export const metadata: Metadata = {
  title: `About ${PROFILE_CONFIG.stageName} (@${PROFILE_CONFIG.tiktokUsername}) — Dance VJ Thailand | ${PROFILE_CONFIG.agencyDisplayName}`,
  description: `Discover ${PROFILE_CONFIG.stageName} (Dolly), Thailand Dance VJ under ${PROFILE_CONFIG.agencyDisplayName}. Biography, daily live schedule 04:00–08:00 AM ICT, stage story, and fan FAQ.`,
  alternates: {
    canonical: "/about",
  },
};

export default function AboutPage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "What time does VJ Dolly go LIVE on TikTok?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "VJ Dolly (@naomimouymumu) streams daily from 04:00 to 08:00 AM Thailand Time (ICT / UTC+7) under @TOP-1919 / top 191.",
        },
      },
      {
        "@type": "Question",
        name: "How can fans follow VJ Dolly outside TikTok?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Fans can install the official VJ Dolly Web App on any iPhone or Android phone, browse Official Moments synced from Google Drive, and follow her Lemon8 diary at lemon8-app.com/Dolly.",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <AboutPageView />
    </>
  );
}
