import type { Metadata, Viewport } from "next";
import {
  IBM_Plex_Sans_Thai,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Syne,
} from "next/font/google";
import { JsonLdSchema } from "@/components/JsonLdSchema";
import { PortalShell } from "@/components/PortalShell";
import { PROFILE_CONFIG, withBasePath } from "@/config/profile";
import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/i18n/LanguageContext";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const ibmPlexSansThai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-thai",
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const syne = Syne({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-syne",
  display: "swap",
});

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://vj-dolly.vercel.app"
).replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "VJ Dolly Official",
  category: "entertainment",
  title: {
    default:
      "VJ Dolly (@naomimouymumu) — Official Portal, TOP-1919 Dance LIVE & 13-Language Fan App",
    template: `%s | ${PROFILE_CONFIG.stageName} Official`,
  },
  description:
    "Official global hub for VJ Dolly (@naomimouymumu), Thailand's warm, curvy & radiant Dance VJ at TOP-1919 (@top1919s). Listen to Dolly's playlist, watch official dance reels, join daily LIVE 04:00–08:00 ICT, DM Dolly on TikTok (she replies personally!), or start a 1-on-1 live-translated video call in 13 languages.",
  keywords: [
    "VJ Dolly",
    "Dolly Thailand",
    "Dance VJ Thailand",
    "naomimouymumu",
    "@naomimouymumu",
    "TOP-1919",
    "top 191",
    "@top1919s",
    "ท็อป 1919",
    "ช่องท็อป 1919",
    "TikTok Dance VJ",
    "TikTok LIVE Thailand",
    "ดอลลี่ วีเจ",
    "วีเจดอลลี่",
    "ดอลลี่ TikTok",
    "ไลฟ์สดเต้น ไทย",
    "วีเจสายเต้น น่ารัก",
    "Curvy Thai Creator",
    "Plus Size Cute Thai VJ",
    "Thai Lucky Charm Live",
    "VJ Dolly Official Moments",
    "VJ Dolly Music",
    "Lemon8 Dolly",
    "泰国跳舞主播 Dolly",
    "タイ ライブ配信 ドリー",
    "태국 틱톡 댄스 VJ 돌리",
  ],
  authors: [
    {
      name: "VJ Dolly",
      url: "https://www.tiktok.com/@naomimouymumu?_r=1&_t=ZS-9CNbhwWcdVJ",
    },
  ],
  creator: "VJ Dolly (@naomimouymumu)",
  publisher: "VJ Dolly Official • TOP-1919 Thailand",
  alternates: {
    canonical: "/",
    languages: {
      "x-default": "/",
      en: "/?lang=en",
      th: "/?lang=th",
      "zh-CN": "/?lang=zh-CN",
      "zh-TW": "/?lang=zh-TW",
      ja: "/?lang=ja",
      ko: "/?lang=ko",
      ar: "/?lang=ar",
      de: "/?lang=de",
      fr: "/?lang=fr",
      es: "/?lang=es",
      it: "/?lang=it",
      ru: "/?lang=ru",
      id: "/?lang=id",
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-video-preview": -1,
      "max-snippet": -1,
    },
  },
  manifest: withBasePath("/manifest.webmanifest"),
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "VJ Dolly",
  },
  icons: {
    icon: [
      { url: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
      { url: withBasePath("/icons/icon-512.png"), sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: withBasePath("/icons/apple-touch-icon.png"), sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title:
      "VJ Dolly (@naomimouymumu) — Warm & Radiant Thai Dance VJ • TOP-1919 Official Portal",
    description:
      "Meet Thailand's warmest curvy Dance VJ! Listen to Dolly's music, watch official reels, follow @top1919s LIVE (04:00–08:00 ICT), or DM @naomimouymumu on TikTok — Dolly replies personally!",
    url: siteUrl,
    type: "website",
    locale: "en_US",
    alternateLocale: [
      "th_TH",
      "zh_CN",
      "zh_TW",
      "ja_JP",
      "ko_KR",
      "ar_SA",
      "de_DE",
      "fr_FR",
      "es_ES",
      "it_IT",
      "ru_RU",
      "id_ID",
    ],
    siteName: "VJ Dolly Official",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "VJ Dolly (@naomimouymumu) & TOP-1919 Official Global Portal",
      },
      {
        url: PROFILE_CONFIG.heroAssets.primaryPortrait,
        width: 1080,
        height: 1440,
        alt: `${PROFILE_CONFIG.stageName} Official Portrait`,
      },
    ],
    videos: [
      {
        url: `${siteUrl}/videos/dolly-welcome.mp4`,
        width: 720,
        height: 1280,
        type: "video/mp4",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "VJ Dolly (@naomimouymumu) — Official Portal & TOP-1919 Dance LIVE",
    description:
      "Thailand's warm, curvy & radiant Dance VJ ✨ DM @naomimouymumu on TikTok (replies personally!) or join TOP-1919 LIVE daily 04:00–08:00 ICT.",
    images: ["/opengraph-image"],
  },
};

export const viewport: Viewport = {
  themeColor: "#09090D",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${ibmPlexSansThai.variable} ${playfairDisplay.variable} ${syne.variable} antialiased`}
    >
      <body className="min-h-dvh">
        <JsonLdSchema />
        <LanguageProvider>
          <AuthProvider>
            <PortalShell>{children}</PortalShell>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
