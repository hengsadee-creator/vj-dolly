import { NextResponse } from "next/server";
import {
  getAppDownloadsCount,
  incrementAppDownloadsCount,
} from "@/lib/chat-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const downloads = await getAppDownloadsCount();
  return NextResponse.json(
    { downloads },
    {
      headers: {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}

export async function POST() {
  const downloads = await incrementAppDownloadsCount();
  return NextResponse.json(
    { downloads },
    {
      headers: {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}
