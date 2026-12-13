import type { Metadata } from "next";
import { DollyAdminView } from "@/components/DollyAdminView";

export const metadata: Metadata = {
  title: "VJ Dolly Admin Inbox & Video Call Studio",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return <DollyAdminView />;
}
