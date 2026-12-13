import { NextResponse } from "next/server";
import { getLiveStatus } from "@/lib/tiktok-live";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = await getLiveStatus();
  return NextResponse.json(status, {
    headers: {
      "Cache-Control": "public, s-maxage=30, stale-while-revalidate=20",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
