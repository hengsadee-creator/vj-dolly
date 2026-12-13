import type { Metadata } from "next";
import { FanDirectChatView } from "@/components/FanDirectChatView";

export const metadata: Metadata = {
  title: "Direct Chat & Beauty Video Call with VJ Dolly",
  description:
    "Private 1-on-1 chat and live auto-translated Beauty Video Call studio with VJ Dolly (@naomimouymumu).",
  alternates: {
    canonical: "/chat",
  },
};

export default function ChatPage() {
  return <FanDirectChatView />;
}
