import crypto from "crypto";
import { PROFILE_CONFIG } from "@/config/profile";
import type { Dictionary } from "@/i18n/types";

export interface GalleryMoment {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  captionKey?: keyof Dictionary["gallery"]["captions"];
  width: number;
  height: number;
  focalPoint: string;
  tag: string;
  capturedAt: string;
  source: "google-drive" | "local-fallback";
}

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
  imageMediaMetadata?: {
    width?: number;
    height?: number;
  };
}

const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|avif|heic)$/i;
const CACHE_TTL_MS = 60_000; // 60s refresh so newly uploaded Drive photos appear rapidly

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
  return {
    source: "local-fallback",
    folderId,
    updatedAt: new Date().toISOString(),
    items: PROFILE_CONFIG.fallbackMoments.map((m) => ({
      id: m.id,
      src: m.src,
      alt: m.alt,
      captionKey: m.captionKey,
      width: m.width,
      height: m.height,
      focalPoint: m.focalPoint,
      tag: m.tag,
      capturedAt: m.capturedAt,
      source: "local-fallback",
    })),
  };
}

function cleanFileCaption(filename: string): string {
  const withoutExt = filename.replace(/\.[^/.]+$/, "");
  if (/^(\d{10,}|[a-f0-9]{16,}|messenger_creation_|img_\d+)/i.test(withoutExt)) {
    return "Official Moment • VJ Dolly";
  }
  return withoutExt.replace(/[_-]+/g, " ").trim();
}

/**
 * Tier 3 Zero-Config Public Folder Auto-Sync:
 * Fetches Google Drive's public embedded folder listing HTML so any newly uploaded
 * image in a public ("Anyone with the link") folder automatically appears on the
 * site even before an API key or Service Account is configured.
 */
async function fetchPublicEmbeddedDriveImages(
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

    // Parse entries: id="entry-<FILE_ID>" ... <div class="flip-entry-title">filename.jpg</div>
    const entryRegex =
      /id="entry-([a-zA-Z0-9_-]{15,})"[\s\S]*?class="flip-entry-title">([^<]+)</g;

    const results: GalleryMoment[] = [];
    const seen = new Set<string>();
    let match: RegExpExecArray | null = null;
    let idx = 0;

    while ((match = entryRegex.exec(html)) !== null) {
      const id = match[1];
      const rawName = match[2].trim();
      if (!id || seen.has(id) || !IMAGE_EXT_REGEX.test(rawName)) continue;
      seen.add(id);

      const caption = cleanFileCaption(rawName);
      results.push({
        id,
        src: useDirectCdnUrl
          ? `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w1400`
          : `/api/drive-image/${encodeURIComponent(id)}`,
        alt: `VJ Dolly — ${caption}`,
        caption,
        width: 1080,
        height: 1440,
        focalPoint: "50% 25%",
        tag: idx % 3 === 0 ? "Stage" : idx % 3 === 1 ? "Spotlight" : "Backstage",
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

  // Tier 1 & 2: Official Google Drive API v3 (Service Account or API Key)
  if (apiKey || hasServiceAccount) {
    try {
      const query = `'${folderId}' in parents and mimeType contains 'image/' and trashed = false`;
      const params = new URLSearchParams({
        q: query,
        fields:
          "files(id,name,mimeType,createdTime,modifiedTime,imageMediaMetadata(width,height))",
        orderBy: "modifiedTime desc",
        pageSize: "50",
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
        const files = (data.files ?? []).filter((f) =>
          f.mimeType?.startsWith("image/")
        );

        if (files.length > 0) {
          const items: GalleryMoment[] = files.map((file, idx) => ({
            id: file.id,
            src: isStaticExport
              ? `https://lh3.googleusercontent.com/d/${encodeURIComponent(file.id)}=w1400`
              : `/api/drive-image/${encodeURIComponent(file.id)}`,
            alt: `VJ Dolly — ${cleanFileCaption(file.name)}`,
            caption: cleanFileCaption(file.name),
            width: file.imageMediaMetadata?.width ?? 1080,
            height: file.imageMediaMetadata?.height ?? 1440,
            focalPoint: "50% 25%",
            tag:
              idx % 3 === 0 ? "Stage" : idx % 3 === 1 ? "Spotlight" : "Backstage",
            capturedAt: (
              file.modifiedTime ??
              file.createdTime ??
              new Date().toISOString()
            ).slice(0, 10),
            source: "google-drive",
          }));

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

  // Tier 3: Zero-config public Drive folder auto-sync (skipped during static build so bundled local images remain primary on offline/static host)
  if (!isStaticExport) {
    const publicItems = await fetchPublicEmbeddedDriveImages(folderId, false);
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

  // Tier 4: Bundled authentic VJ Dolly photos fallback
  return buildFallbackPayload(folderId);
}
