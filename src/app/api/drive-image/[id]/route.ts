import { NextRequest, NextResponse } from "next/server";
import { getServiceAccountAccessToken } from "@/lib/drive";

const DRIVE_ID_PATTERN = /^[a-zA-Z0-9_-]{10,120}$/;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !DRIVE_ID_PATTERN.test(id)) {
    return new NextResponse("Invalid file id", { status: 400 });
  }

  const apiKey = process.env.GOOGLE_DRIVE_API_KEY?.trim();
  const hasServiceAccount = Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() &&
      process.env.GOOGLE_PRIVATE_KEY?.trim()
  );

  try {
    let url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media&supportsAllDrives=true`;
    const headers: Record<string, string> = {};

    if (hasServiceAccount) {
      const token = await getServiceAccountAccessToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } else if (apiKey) {
      url += `&key=${encodeURIComponent(apiKey)}`;
    } else {
      // Public fallback URL if no credentials configured
      url = `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w1600`;
    }

    const upstream = await fetch(url, {
      headers,
      next: { revalidate: 3600 },
    });

    if (!upstream.ok) {
      return new NextResponse("Failed to load Drive image", {
        status: upstream.status,
      });
    }

    const contentType = upstream.headers.get("content-type") ?? "image/jpeg";
    const buffer = await upstream.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return new NextResponse("Error streaming Drive image", { status: 502 });
  }
}
