import { NextRequest, NextResponse } from "next/server";
import { getServiceAccountAccessToken } from "@/lib/drive";

const DRIVE_ID_PATTERN = /^[a-zA-Z0-9_-]{10,120}$/;

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !DRIVE_ID_PATTERN.test(id)) {
    return new NextResponse("Invalid audio id", { status: 400 });
  }

  const rangeHeader = req.headers.get("range");
  const apiKey = process.env.GOOGLE_DRIVE_API_KEY?.trim();
  const hasServiceAccount = Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() &&
      process.env.GOOGLE_PRIVATE_KEY?.trim()
  );

  try {
    const candidates: Array<{ url: string; headers?: Record<string, string> }> =
      [];

    if (hasServiceAccount) {
      const token = await getServiceAccountAccessToken();
      if (token) {
        candidates.push({
          url: `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media&supportsAllDrives=true`,
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    } else if (apiKey) {
      candidates.push({
        url: `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media&supportsAllDrives=true&key=${encodeURIComponent(apiKey)}`,
      });
    }

    candidates.push({
      url: `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`,
    });

    for (const candidate of candidates) {
      const headers: Record<string, string> = {
        ...(candidate.headers ?? {}),
        ...(rangeHeader ? { Range: rangeHeader } : {}),
      };

      const upstream = await fetch(candidate.url, {
        headers,
        cache: "no-store",
      });

      const contentType = upstream.headers.get("content-type") ?? "";
      if (
        (upstream.ok || upstream.status === 206) &&
        !contentType.includes("text/html")
      ) {
        const respHeaders = new Headers();
        respHeaders.set(
          "Content-Type",
          contentType.startsWith("audio/") || contentType.startsWith("video/")
            ? contentType
            : "audio/mpeg"
        );
        respHeaders.set("Accept-Ranges", "bytes");
        respHeaders.set(
          "Cache-Control",
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
        );
        const contentRange = upstream.headers.get("content-range");
        if (contentRange) respHeaders.set("Content-Range", contentRange);
        const contentLength = upstream.headers.get("content-length");
        if (contentLength) respHeaders.set("Content-Length", contentLength);

        return new NextResponse(upstream.body, {
          status: upstream.status,
          headers: respHeaders,
        });
      }
    }

    return new NextResponse("Audio track not found", { status: 404 });
  } catch {
    return new NextResponse("Error streaming Drive audio", { status: 502 });
  }
}
