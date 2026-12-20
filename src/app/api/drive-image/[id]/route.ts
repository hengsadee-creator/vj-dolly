import { NextRequest, NextResponse } from "next/server";
import { getServiceAccountAccessToken } from "@/lib/drive";

const DRIVE_ID_PATTERN = /^[a-zA-Z0-9_-]{10,120}$/;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !DRIVE_ID_PATTERN.test(id)) {
    return new NextResponse("Invalid file id", { status: 400 });
  }

  const preferThumb = req.nextUrl.searchParams.get("thumb") === "1";
  const apiKey = process.env.GOOGLE_DRIVE_API_KEY?.trim();
  const hasServiceAccount = Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() &&
      process.env.GOOGLE_PRIVATE_KEY?.trim()
  );

  try {
    const candidates: Array<{ url: string; headers?: Record<string, string> }> =
      [];

    if (preferThumb) {
      candidates.push(
        {
          url: `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1600`,
        },
        {
          url: `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w1600`,
        }
      );
    }

    if (hasServiceAccount) {
      const token = await getServiceAccountAccessToken();
      if (token && !preferThumb) {
        candidates.push({
          url: `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media&supportsAllDrives=true`,
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } else if (apiKey && !preferThumb) {
      candidates.push({
        url: `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media&supportsAllDrives=true&key=${encodeURIComponent(apiKey)}`,
      });
    }

    candidates.push(
      {
        url: `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1600`,
      },
      {
        url: `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w1600`,
      }
    );

    for (const candidate of candidates) {
      const upstream = await fetch(candidate.url, {
        headers: candidate.headers,
        next: { revalidate: 3600 },
      });

      const contentType = (upstream.headers.get("content-type") ?? "").toLowerCase();
      // Never send raw Apple HEIC/HEIF to browsers (Chrome/Android/Windows cannot decode it!)
      const isBrowserSafeImage =
        contentType.startsWith("image/") &&
        !contentType.includes("heic") &&
        !contentType.includes("heif");

      if (upstream.ok && isBrowserSafeImage) {
        const buffer = await upstream.arrayBuffer();
        return new NextResponse(buffer, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Cache-Control":
              "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
          },
        });
      }
    }

    return new NextResponse("Failed to load Drive image", { status: 404 });
  } catch {
    return new NextResponse("Error streaming Drive image", { status: 502 });
  }
}
