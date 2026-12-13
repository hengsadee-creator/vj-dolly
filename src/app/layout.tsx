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

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  "https://hengsadee-creator.github.io/vj-dolly";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${PROFILE_CONFIG.stageName} — Official Moments & Global Fan App`,
    template: `%s | ${PROFILE_CONFIG.stageName} Official`,
  },
  description: `${PROFILE_CONFIG.bio} Daily Live ${PROFILE_CONFIG.schedule.displayRange} ${PROFILE_CONFIG.schedule.timezoneLabel} under ${PROFILE_CONFIG.agencyDisplayName}.`,
  keywords: [
    "VJ Dolly",
    "Dolly Thailand",
    "Dance VJ Thailand",
    "naomimouymumu",
    "@naomimouymumu",
    "TOP-1919",
    "top 191",
    "@top1919s",
    "TikTok Dance VJ",
    "ดอลลี่ วีเจ",
    "วีเจดอลลี่",
    "VJ Dolly Official Moments",
    "Lemon8 Dolly",
  ],
  authors: [{ name: "VJ Dolly", url: `https://www.tiktok.com/@${PROFILE_CONFIG.tiktokUsername}` }],
  creator: "VJ Dolly",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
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
    title: `${PROFILE_CONFIG.stageName} — Official Moments & Global Fan Portal`,
    description: PROFILE_CONFIG.bio,
    type: "website",
    siteName: "VJ Dolly Official",
    images: [
      {
        url: PROFILE_CONFIG.heroAssets.primaryPortrait,
        width: 1080,
        height: 1440,
        alt: `${PROFILE_CONFIG.stageName} Official Portrait`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${PROFILE_CONFIG.stageName} — Official Moments`,
    description: PROFILE_CONFIG.bio,
    images: [PROFILE_CONFIG.heroAssets.primaryPortrait],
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
