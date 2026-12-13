import type { Metadata } from "next";
import { ProfilePageView } from "@/components/ProfilePageView";

export const metadata: Metadata = {
  title: "My Fan Profile — VJ Dolly Official",
  description:
    "Customize your personal VJ Dolly fan profile, upload your profile picture, set your nickname, and connect Google, WhatsApp, or WeChat.",
  alternates: {
    canonical: "/profile",
  },
};

export default function ProfilePage() {
  return <ProfilePageView />;
}
