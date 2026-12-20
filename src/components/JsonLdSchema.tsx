import { PROFILE_CONFIG } from "@/config/profile";
import { DOLLY_FLOW_MUSIC_URL } from "@/lib/audio";
import { SUPPORTED_LANG_CODES } from "@/i18n/dictionaries";

export function JsonLdSchema() {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://vj-dolly.vercel.app"
  ).replace(/\/$/, "");

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${siteUrl}/#vj-dolly`,
        name: "VJ Dolly",
        alternateName: [
          "Dolly",
          "ดอลลี่",
          "VJ ดอลลี่",
          "วีเจดอลลี่",
          "@naomimouymumu",
          "naomimouymumu",
          "Dolly TOP-1919",
        ],
        jobTitle: "Dance VJ & Live Entertainment Creator (Thailand)",
        description: PROFILE_CONFIG.bio,
        nationality: "Thai",
        knowsLanguage: SUPPORTED_LANG_CODES,
        url: siteUrl,
        image: `${siteUrl}/moments/dolly-05.jpg`,
        memberOf: {
          "@type": "Organization",
          name: "TOP-1919 / top 191",
          alternateName: ["ท็อป 1919", "@top1919s"],
          url: `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}`,
        },
        sameAs: [
          `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}`,
          `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}/live`,
          `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}`,
          `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}/live`,
          "https://www.lemon8-app.com/Dolly",
          "https://t.me/Family_Dolly_bot",
          DOLLY_FLOW_MUSIC_URL,
        ],
      },
      {
        "@type": "ProfilePage",
        "@id": `${siteUrl}/#profilepage`,
        url: siteUrl,
        name: "VJ Dolly (@naomimouymumu) — Official Global Fan Portal",
        mainEntity: {
          "@id": `${siteUrl}/#vj-dolly`,
        },
        inLanguage: SUPPORTED_LANG_CODES,
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: "VJ Dolly — Official Moments, Music & Global Fan Portal",
        description:
          "Official multi-language website, installable Web App (PWA), music playlist, live schedule, 1-on-1 live-translated video call, and photo gallery for VJ Dolly (@naomimouymumu) under TOP-1919 (@top1919s).",
        inLanguage: SUPPORTED_LANG_CODES,
        publisher: {
          "@id": `${siteUrl}/#vj-dolly`,
        },
      },
      {
        "@type": "BroadcastEvent",
        "@id": `${siteUrl}/#daily-live`,
        name: "VJ Dolly Daily TikTok Dance LIVE — TOP-1919 Thailand",
        description:
          "Daily live dance & warm interactive chat with VJ Dolly (@naomimouymumu) and TOP-1919 (@top1919s) every day from 04:00 to 08:00 AM Thailand time (ICT, UTC+7).",
        isLiveBroadcast: true,
        videoFormat: "HD",
        eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
        location: {
          "@type": "VirtualLocation",
          url: `https://www.tiktok.com/@${PROFILE_CONFIG.agencyTiktokUsername}`,
        },
        performer: {
          "@id": `${siteUrl}/#vj-dolly`,
        },
        eventSchedule: {
          "@type": "Schedule",
          repeatFrequency: "P1D",
          startTime: "04:00:00+07:00",
          endTime: "08:00:00+07:00",
          scheduleTimezone: "Asia/Bangkok",
        },
      },
      {
        "@type": "MusicPlaylist",
        "@id": `${siteUrl}/#playlist`,
        name: "VJ Dolly Official Portal Playlist",
        numTracks: 2,
        url: siteUrl,
        track: [
          {
            "@type": "MusicRecording",
            name: "Dolly Stage Vibe — Track 01",
            byArtist: { "@id": `${siteUrl}/#vj-dolly` },
            url: DOLLY_FLOW_MUSIC_URL,
          },
          {
            "@type": "MusicRecording",
            name: "Midnight Dance Glow — Track 02",
            byArtist: { "@id": `${siteUrl}/#vj-dolly` },
            url: siteUrl,
          },
        ],
      },
      {
        "@type": "VideoObject",
        "@id": `${siteUrl}/#video-welcome`,
        name: "VJ Dolly Official Welcome Greeting",
        description:
          "Warm personal hello from VJ Dolly (@naomimouymumu), Dance VJ Thailand at TOP-1919.",
        thumbnailUrl: `${siteUrl}/videos/poster-welcome.jpg`,
        contentUrl: `${siteUrl}/videos/dolly-welcome.mp4`,
        uploadDate: "2026-12-14T00:00:00+07:00",
      },
      {
        "@type": "VideoObject",
        "@id": `${siteUrl}/#video-reel-1`,
        name: "VJ Dolly Dance Stage Reel 01 — TOP-1919",
        description:
          "Official stage dance performance clip by VJ Dolly (@naomimouymumu) at TOP-1919 Thailand.",
        thumbnailUrl: `${siteUrl}/videos/poster-reel-1.jpg`,
        contentUrl: `${siteUrl}/videos/dolly-reel-1.mp4`,
        uploadDate: "2026-12-14T00:00:00+07:00",
      },
      {
        "@type": "VideoObject",
        "@id": `${siteUrl}/#video-reel-2`,
        name: "VJ Dolly Midnight Dance Glow Reel 02",
        description:
          "Joyful dance reel and backstage energy from VJ Dolly (@naomimouymumu).",
        thumbnailUrl: `${siteUrl}/videos/poster-reel-2.jpg`,
        contentUrl: `${siteUrl}/videos/dolly-reel-2.mp4`,
        uploadDate: "2026-12-14T00:00:00+07:00",
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${siteUrl}/#breadcrumbs`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: "Moments Gallery",
            item: `${siteUrl}/moments`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "1-on-1 Live Video Call",
            item: `${siteUrl}/call`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: "Daily LIVE Schedule",
            item: `${siteUrl}/schedule`,
          },
          {
            "@type": "ListItem",
            position: 5,
            name: "Official Links & TOP-1919",
            item: `${siteUrl}/links`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${siteUrl}/#faq`,
        mainEntity: [
          {
            "@type": "Question",
            name: "Who is VJ Dolly (@naomimouymumu) and TOP-1919?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "VJ Dolly (@naomimouymumu) is a beloved, warm-hearted curvy Thai Dance VJ performing daily with the official TOP-1919 (@top1919s) dance live room in Thailand. She is known for her radiant smile, joyful energy, and personal connection with global fans.",
            },
          },
          {
            "@type": "Question",
            name: "How can I chat with VJ Dolly or support TOP-1919?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Supporters from any country can message VJ Dolly directly on TikTok at @naomimouymumu — she reads and replies personally! You can also follow and send voluntary LIVE gifts to celebrate her shows on @top1919s, or join a 1-on-1 live-translated video call right on vj-dolly.vercel.app.",
            },
          },
          {
            "@type": "Question",
            name: "วีเจดอลลี่ (@naomimouymumu) ไลฟ์สดกี่โมง และทักคุยได้ทางไหน?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "ดอลลี่ไลฟ์สดเป็นประจำทุกวันเวลา 04:00 – 08:00 น. (เวลาประเทศไทย) ทาง TikTok @naomimouymumu และช่องสังกัด TOP-1919 (@top1919s) แฟนคลับทั่วโลกสามารถทักข้อความไปที่ช่อง TikTok @naomimouymumu ได้โดยตรง ดอลลี่ตอบเอง หรือวิดีโอคอลแปลภาษาสด 13 ภาษาผ่านเว็บไซต์นี้ได้เลย",
            },
          },
          {
            "@type": "Question",
            name: "Can international fans talk to VJ Dolly in their own language?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Yes! The official portal supports 13 global languages (English, Thai, Simplified Chinese, Traditional Chinese, Japanese, Korean, Arabic, German, French, Spanish, Italian, Russian, and Indonesian) with real-time voice translation during 1-on-1 video calls.",
            },
          },
        ],
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
    />
  );
}
