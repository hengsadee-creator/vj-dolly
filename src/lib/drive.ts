import crypto from "crypto";
import { PROFILE_CONFIG, withBasePath } from "@/config/profile";
import type { Dictionary } from "@/i18n/types";

export interface GalleryMoment {
  id: string;
  src: string;
  alt: string;
  mediaType: "image" | "video";
  mimeType?: string;
  videoSrc?: string;
  embedUrl?: string;
  caption?: string;
  captionKey?: keyof Dictionary["gallery"]["captions"];
  width: number;
  height: number;
  focalPoint: string;
  tag: string;
  capturedAt: string;
  source: "google-drive" | "local-fallback";
}

const LOCAL_VERIFIED_VIDEOS: Record<
  string,
  { videoSrc: string; poster: string; caption: string }
> = {
  "14a2SY0lQ9ENdDH_wWQR_GRgUB_HnudiY": {
    videoSrc: withBasePath("/videos/dolly-welcome.mp4"),
    poster: PROFILE_CONFIG.heroAssets.primaryPortrait,
    caption: "VJ Dolly Official Welcome Reel 💕",
  },
  "165J4YnANe7uZu25Yn9PvI4b9OlyQ3BLr": {
    videoSrc: withBasePath("/videos/dolly-reel-1.mp4"),
    poster: PROFILE_CONFIG.heroAssets.stagePortrait,
    caption: "VJ Dolly Stage Dance Reel • @TOP-1919 ✨",
  },
  "1HobO8-OdAbeKqxCQ05KZO9IoWQ47Wy13": {
    videoSrc: withBasePath("/videos/dolly-reel-2.mp4"),
    poster: PROFILE_CONFIG.heroAssets.editorialPortrait,
    caption: "VJ Dolly Live Performance Clip 🎬",
  },
};

export interface DriveMomentsPayload {
  source: "google-drive" | "local-fallback";
  folderId: string;
  updatedAt: string;
  items: GalleryMoment[];
}

interface DriveApiFile {
  id: string;
  name: string;
  mimeType: string;
  createdTime?: string;
  modifiedTime?: string;
  thumbnailLink?: string;
  imageMediaMetadata?: {
    width?: number;
    height?: number;
  };
  videoMediaMetadata?: {
    width?: number;
    height?: number;
    durationMillis?: string;
  };
}

const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|avif|heic)$/i;
const VIDEO_EXT_REGEX = /\.(mp4|mov|webm|m4v)$/i;
const CACHE_TTL_MS = 60_000;

let cachedMoments: { payload: DriveMomentsPayload; expiresAt: number } | null =
  null;
let cachedServiceToken: { accessToken: string; expiresAt: number } | null =
  null;

export function extractDriveFolderId(input?: string | null): string {
  const raw = (input ?? "").trim();
  if (!raw) return PROFILE_CONFIG.googleDrive.defaultFolderId;

  const folderMatch = raw.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch?.[1]) return folderMatch[1];

  const idParamMatch = raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idParamMatch?.[1]) return idParamMatch[1];

  return raw;
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

export async function getServiceAccountAccessToken(): Promise<string | null> {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKeyRaw = process.env.GOOGLE_PRIVATE_KEY?.trim();

  if (!clientEmail || !privateKeyRaw) {
    return null;
  }

  const now = Date.now();
  if (cachedServiceToken && cachedServiceToken.expiresAt > now + 60_000) {
    return cachedServiceToken.accessToken;
  }

  const privateKey = privateKeyRaw.replace(/\\n/g, "\n");
  const iat = Math.floor(now / 1000);
  const exp = iat + 3600;

  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope: "https://www.googleapis.com/auth/drive.readonly",
      aud: "https://oauth2.googleapis.com/token",
      exp,
      iat,
    })
  );

  const unsignedJwt = `${header}.${claimSet}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsignedJwt);
  signer.end();
  const signature = base64UrlEncode(signer.sign(privateKey));
  const assertion = `${unsignedJwt}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    cache: "no-store",
  });

  if (!tokenRes.ok) {
    throw new Error(`Service account token request failed (${tokenRes.status})`);
  }

  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    expires_in?: number;
  };

  if (!tokenData.access_token) {
    throw new Error("Missing access_token from Google OAuth response");
  }

  cachedServiceToken = {
    accessToken: tokenData.access_token,
    expiresAt: now + (tokenData.expires_in ?? 3500) * 1000,
  };

  return cachedServiceToken.accessToken;
}

function buildFallbackPayload(folderId: string): DriveMomentsPayload {
  const photos: GalleryMoment[] = PROFILE_CONFIG.fallbackMoments.map((m) => ({
    id: m.id,
    src: m.src,
    alt: m.alt,
    mediaType: "image",
    captionKey: m.captionKey,
    width: m.width,
    height: m.height,
    focalPoint: m.focalPoint,
    tag: m.tag,
    capturedAt: m.capturedAt,
    source: "local-fallback",
  }));

  // Include Dolly's 3 official verified compact MP4 dance & welcome videos (100% reliable HTML5 playback!)
  const videos: GalleryMoment[] = [
    {
      id: "14a2SY0lQ9ENdDH_wWQR_GRgUB_HnudiY",
      src: PROFILE_CONFIG.heroAssets.primaryPortrait,
      videoSrc: withBasePath("/videos/dolly-welcome.mp4"),
      alt: "VJ Dolly Official Welcome Reel (@naomimouymumu)",
      mediaType: "video",
      mimeType: "video/mp4",
      caption: "VJ Dolly Official Welcome Reel 💕",
      width: 1080,
      height: 1920,
      focalPoint: "50% 22%",
      tag: "Video Reel",
      capturedAt: "2026-12-14",
      source: "local-fallback",
    },
    {
      id: "165J4YnANe7uZu25Yn9PvI4b9OlyQ3BLr",
      src: PROFILE_CONFIG.heroAssets.stagePortrait,
      videoSrc: withBasePath("/videos/dolly-reel-1.mp4"),
      alt: "VJ Dolly Official Dance Reel #1 (@TOP-1919)",
      mediaType: "video",
      mimeType: "video/mp4",
      caption: "VJ Dolly Stage Dance Reel • @TOP-1919 ✨",
      width: 1080,
      height: 1920,
      focalPoint: "50% 58%",
      tag: "Video Reel",
      capturedAt: "2026-12-12",
      source: "local-fallback",
    },
    {
      id: "1HobO8-OdAbeKqxCQ05KZO9IoWQ47Wy13",
      src: PROFILE_CONFIG.heroAssets.editorialPortrait,
      videoSrc: withBasePath("/videos/dolly-reel-2.mp4"),
      alt: "VJ Dolly Official Dance Reel #2 (@naomimouymumu)",
      mediaType: "video",
      mimeType: "video/mp4",
      caption: "VJ Dolly Live Performance Clip 🎬",
      width: 1080,
      height: 1920,
      focalPoint: "50% 52%",
      tag: "Video Reel",
      capturedAt: "2026-12-11",
      source: "local-fallback",
    },
  ];

  return {
    source: "local-fallback",
    folderId,
    updatedAt: new Date().toISOString(),
    items: [...photos.slice(0, 2), ...videos, ...photos.slice(2)],
  };
}

function cleanFileCaption(filename: string, isVideo: boolean): string {
  const withoutExt = filename.replace(/\.[^/.]+$/, "");
  if (
    /^(\d{10,}|[a-f0-9]{16,}|messenger_creation_|img_\d+|video_\d+)/i.test(
      withoutExt
    )
  ) {
    return isVideo ? "Official Dance Reel • VJ Dolly 🎬" : "Official Moment • VJ Dolly";
  }
  return withoutExt.replace(/[_-]+/g, " ").trim();
}

/**
 * Tier 3 Zero-Config Public Folder Auto-Sync:
 * Automatically discovers BOTH new photos AND new videos uploaded to a public Google Drive folder!
 */
async function fetchPublicEmbeddedDriveMedia(
  folderId: string,
  useDirectCdnUrl: boolean
): Promise<GalleryMoment[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(
      `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(
        folderId
      )}#list`,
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

    const results: GalleryMoment[] = [];
    const seen = new Set<string>();
    let match: RegExpExecArray | null = null;
    let idx = 0;

    while ((match = entryRegex.exec(html)) !== null) {
      const id = match[1];
      const rawName = match[2].trim();
      const isImg = IMAGE_EXT_REGEX.test(rawName);
      const isVid = VIDEO_EXT_REGEX.test(rawName);
      if (!id || seen.has(id) || (!isImg && !isVid)) continue;
      seen.add(id);

      const localVid = isVid ? LOCAL_VERIFIED_VIDEOS[id] : undefined;
      const isHeic = /\.(heic|heif)$/i.test(rawName);
      const caption = localVid?.caption ?? cleanFileCaption(rawName, isVid);
      results.push({
        id,
        src: localVid
          ? localVid.poster
          : isVid || isHeic
            ? `/api/drive-image/${encodeURIComponent(id)}?thumb=1`
            : useDirectCdnUrl
              ? `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w1400`
              : `/api/drive-image/${encodeURIComponent(id)}`,
        videoSrc: localVid?.videoSrc,
        embedUrl:
          isVid && !localVid
            ? `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`
            : undefined,
        mediaType: isVid ? "video" : "image",
        mimeType: isVid ? "video/mp4" : "image/jpeg",
        alt: `VJ Dolly — ${caption}`,
        caption,
        width: 1080,
        height: isVid ? 1920 : 1440,
        focalPoint: "50% 25%",
        tag: isVid
          ? "Video Reel"
          : idx % 3 === 0
            ? "Stage"
            : idx % 3 === 1
              ? "Spotlight"
              : "Backstage",
        capturedAt: new Date().toISOString().slice(0, 10),
        source: "google-drive",
      });
      idx += 1;
    }

    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchDriveMoments(options?: {
  forceRefresh?: boolean;
}): Promise<DriveMomentsPayload> {
  const folderId = extractDriveFolderId(process.env.GOOGLE_DRIVE_FOLDER_ID);
  const apiKey = process.env.GOOGLE_DRIVE_API_KEY?.trim();
  const hasServiceAccount = Boolean(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() &&
      process.env.GOOGLE_PRIVATE_KEY?.trim()
  );
  const isStaticExport = process.env.STATIC_EXPORT === "true";

  const now = Date.now();
  if (!options?.forceRefresh && cachedMoments && cachedMoments.expiresAt > now) {
    return cachedMoments.payload;
  }

  // Tier 1 & 2: Official Google Drive API v3 (supports BOTH images AND videos!)
  if (apiKey || hasServiceAccount) {
    try {
      const query = `'${folderId}' in parents and (mimeType contains 'image/' or mimeType contains 'video/') and trashed = false`;
      const params = new URLSearchParams({
        q: query,
        fields:
          "files(id,name,mimeType,createdTime,modifiedTime,thumbnailLink,imageMediaMetadata(width,height),videoMediaMetadata(width,height,durationMillis))",
        orderBy: "modifiedTime desc",
        pageSize: "60",
        supportsAllDrives: "true",
        includeItemsFromAllDrives: "true",
      });

      const headers: Record<string, string> = {
        Accept: "application/json",
      };

      if (hasServiceAccount) {
        const accessToken = await getServiceAccountAccessToken();
        if (accessToken) {
          headers.Authorization = `Bearer ${accessToken}`;
        }
      } else if (apiKey) {
        params.set("key", apiKey);
      }

      const res = await fetch(
        `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
        {
          headers,
          cache: "no-store",
        }
      );

      if (res.ok) {
        const data = (await res.json()) as { files?: DriveApiFile[] };
        const files = (data.files ?? []).filter(
          (f) =>
            f.mimeType?.startsWith("image/") || f.mimeType?.startsWith("video/")
        );

        if (files.length > 0) {
          const items: GalleryMoment[] = files.map((file, idx) => {
            const isVid = file.mimeType.startsWith("video/");
            const isHeic =
              /heic|heif/i.test(file.mimeType) || /\.(heic|heif)$/i.test(file.name);
            const localVid = isVid ? LOCAL_VERIFIED_VIDEOS[file.id] : undefined;
            const caption =
              localVid?.caption ?? cleanFileCaption(file.name, isVid);
            return {
              id: file.id,
              src: localVid
                ? localVid.poster
                : isVid || isHeic
                  ? `/api/drive-image/${encodeURIComponent(file.id)}?thumb=1`
                  : isStaticExport
                    ? `https://lh3.googleusercontent.com/d/${encodeURIComponent(file.id)}=w1400`
                    : `/api/drive-image/${encodeURIComponent(file.id)}`,
              videoSrc: localVid?.videoSrc,
              embedUrl:
                isVid && !localVid
                  ? `https://drive.google.com/file/d/${encodeURIComponent(file.id)}/preview`
                  : undefined,
              mediaType: isVid ? "video" : "image",
              mimeType: file.mimeType,
              alt: `VJ Dolly — ${caption}`,
              caption,
              width:
                file.imageMediaMetadata?.width ??
                file.videoMediaMetadata?.width ??
                1080,
              height:
                file.imageMediaMetadata?.height ??
                file.videoMediaMetadata?.height ??
                (isVid ? 1920 : 1440),
              focalPoint: "50% 25%",
              tag: isVid
                ? "Video Reel"
                : idx % 3 === 0
                  ? "Stage"
                  : idx % 3 === 1
                    ? "Spotlight"
                    : "Backstage",
              capturedAt: (
                file.modifiedTime ??
                file.createdTime ??
                new Date().toISOString()
              ).slice(0, 10),
              source: "google-drive",
            };
          });

          const payload: DriveMomentsPayload = {
            source: "google-drive",
            folderId,
            updatedAt: new Date().toISOString(),
            items,
          };

          cachedMoments = { payload, expiresAt: now + CACHE_TTL_MS };
          return payload;
        }
      }
    } catch (err) {
      console.warn("[drive.ts] Drive API v3 error, trying public sync:", err);
    }
  }

  // Tier 3: Zero-config public Drive folder auto-sync (Photos + Videos!)
  if (!isStaticExport) {
    const publicItems = await fetchPublicEmbeddedDriveMedia(folderId, false);
    if (publicItems.length > 0) {
      const payload: DriveMomentsPayload = {
        source: "google-drive",
        folderId,
        updatedAt: new Date().toISOString(),
        items: publicItems,
      };
      cachedMoments = { payload, expiresAt: now + CACHE_TTL_MS };
      return payload;
    }
  }

  // Tier 4: Bundled authentic VJ Dolly photos + Drive video reels fallback
  return buildFallbackPayload(folderId);
}
