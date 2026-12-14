import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dolly VJ Studio — แอปรับสาย & คุมไลฟ์สำหรับดอลลี่",
  description:
    "แอปส่วนตัวของ VJ Dolly สำหรับรับสายวิดีโอคอลสดพร้อมแปลภาษาไทยอัตโนมัติ และเปิด-ปิดสถานะไลฟ์สดแบบเรียลไทม์",
  manifest: "/manifest-vj.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Dolly VJ Studio",
  },
  icons: {
    icon: [
      { url: "/icons/vj-studio-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/vj-studio-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/vj-studio-192.png", sizes: "192x192", type: "image/png" },
    ],
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function VjAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
