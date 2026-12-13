import { NextResponse } from "next/server";
import { fetchDriveMoments } from "@/lib/drive";

export async function GET() {
  const payload = await fetchDriveMoments();
  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
