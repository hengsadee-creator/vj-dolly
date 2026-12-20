import { NextRequest, NextResponse } from "next/server";
import { PROFILE_CONFIG } from "@/config/profile";
import {
  DEFAULT_DOLLY_TRACKS,
  DOLLY_FLOW_MUSIC_URL,
  type DollyAudioTrack,
} from "@/lib/audio";
import {
  extractDriveFolderId,
  getServiceAccountAccessToken,
} from "@/lib/drive";

export const dynamic = "force-dynamic";

const AUDIO_EXT_REGEX = /\.(mp3|m4a|wav|ogg|aac|flac)$/i;
const CACHE_TTL_MS = 15_000;

let cachedTracks: { tracks: DollyAudioTrack[]; expiresAt: number } | null = null;
const FALLBACK_TRACKS: DollyAudioTrack[] = DEFAULT_DOLLY_TRACKS;

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function formatTrackTitle(filename: string, index: number): string {
  const decoded = decodeHtmlEntities(filename);
  const clean = decoded
    .replace(/\.[^/.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();
  if (!clean || /^\d{8,}$/.test(clean)) {
    return `VJ Dolly Track 0${index + 1}`;
  }
  return clean.slice(0, 52);
}

async function fetchPublicDriveAudio(folderId: string): Promise<DollyAudioTrack[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}#list`,
      {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          Accept: "text/html",
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return [];
    const html = await res.text();
    const entryRegex =
      /id="entry-([a-zA-Z0-9_-]{15,})"[\s\S]*?class="flip-entry-title">([^<]+)</g;

    const tracks: DollyAudioTrack[] = [];
    const seen = new Set<string>();
    let match: RegExpExecArray | null = null;

    while ((match = entryRegex.exec(html)) !== null) {
      const id = match[1];
      const rawName = decodeHtmlEntities(match[2].trim());
      if (!id || seen.has(id) || !AUDIO_EXT_REGEX.test(rawName)) continue;
      seen.add(id);

      const idx = tracks.length;
      tracks.push({
        id,
        title: formatTrackTitle(rawName, idx),
        artist: "VJ Dolly Official Playlist",
        src: `/api/drive-audio/${encodeURIComponent(id)}`,
        cover:
          idx % 2 === 0
            ? PROFILE_CONFIG.heroAssets.primaryPortrait
            : PROFILE_CONFIG.heroAssets.stagePortrait,
        source: "google-drive",
      });
    }
    return tracks;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request: NextRequest) {
  const forceRefresh = request.nextUrl.searchParams.get("refresh") === "1";
  const now = Date.now();
  if (!forceRefresh && cachedTracks && cachedTracks.expiresAt > now) {
    return NextResponse.json({
      tracks: cachedTracks.tracks,
      flowMusicUrl: DOLLY_FLOW_MUSIC_URL,
    });
  }

  const folderId = extractDriveFolderId(process.env.GOOGLE_DRIVE_FOLDER_ID);
  const apiKey = process.env.GOOGLE_DRIVE_API_KEY?.trim();
  const hasServiceAccount = Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() &&
      process.env.GOOGLE_PRIVATE_KEY?.trim()
  );

  let tracks: DollyAudioTrack[] = [];

  if (apiKey || hasServiceAccount) {
    try {
      const query = `'${folderId}' in parents and (mimeType contains 'audio/' or name contains '.mp3' or name contains '.m4a' or name contains '.wav') and trashed = false`;
      const params = new URLSearchParams({
        q: query,
        fields: "files(id,name,mimeType,modifiedTime)",
        orderBy: "modifiedTime desc",
        pageSize: "15",
        supportsAllDrives: "true",
        includeItemsFromAllDrives: "true",
      });
      const headers: Record<string, string> = { Accept: "application/json" };
      if (hasServiceAccount) {
        const token = await getServiceAccountAccessToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      } else if (apiKey) {
        params.set("key", apiKey);
      }

      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
        { headers, cache: "no-store" }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          files?: Array<{ id: string; name: string; mimeType?: string }>;
        };
        tracks = (data.files ?? [])
          .filter(
            (f) =>
              f.mimeType?.startsWith("audio/") || AUDIO_EXT_REGEX.test(f.name)
          )
          .map((f, idx) => ({
            id: f.id,
            title: formatTrackTitle(f.name, idx),
            artist: "VJ Dolly Official Playlist",
            src: `/api/drive-audio/${encodeURIComponent(f.id)}`,
            cover:
              idx % 2 === 0
                ? PROFILE_CONFIG.heroAssets.primaryPortrait
                : PROFILE_CONFIG.heroAssets.stagePortrait,
            source: "google-drive",
          }));
      }
    } catch {
      // Fallback to public Drive folder discovery below
    }
  }

  if (tracks.length === 0) {
    tracks = await fetchPublicDriveAudio(folderId);
  }

  const resolved = tracks.length > 0 ? tracks : FALLBACK_TRACKS;
  cachedTracks = { tracks: resolved, expiresAt: now + CACHE_TTL_MS };

  return NextResponse.json({
    tracks: resolved,
    flowMusicUrl: DOLLY_FLOW_MUSIC_URL,
  });
}
