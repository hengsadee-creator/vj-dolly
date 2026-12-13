import { NextResponse } from "next/server";
import { getVapidConfig } from "@/lib/web-push";
import { getWeChatConfig } from "@/lib/wechat";
import { getWhatsAppConfig } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      google: Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()),
      whatsapp: getWhatsAppConfig().isConfigured,
      wechat: getWeChatConfig().isConfigured,
      webPush: getVapidConfig().isConfigured,
      googleDrive: true, // Tier 3 zero-config public folder sync is always active on server
    },
    {
      headers: {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}
