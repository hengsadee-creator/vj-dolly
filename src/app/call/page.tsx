import type { Metadata } from "next";
import { DirectVideoCallLobby } from "@/components/DirectVideoCallLobby";

export const metadata: Metadata = {
  title: "1-on-1 Live Video Call with VJ Dolly | Real-Time Subtitles",
  description:
    "Connect directly in a private 1-on-1 video call with VJ Dolly (@naomimouymumu) featuring real-time two-way subtitle translation. No sign-in required.",
  alternates: {
    canonical: "/call",
  },
};

export default function VideoCallPage() {
  return <DirectVideoCallLobby />;
}
