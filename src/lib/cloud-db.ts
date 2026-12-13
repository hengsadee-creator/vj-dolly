import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { list, put } from "@vercel/blob";

function getEncryptionKey(): Buffer {
  const secret =
    process.env.AUTH_SESSION_SECRET?.trim() ||
    process.env.VAPID_PRIVATE_KEY?.trim() ||
    "vj-dolly-local-dev-encryption-key-v1";
  return crypto.createHash("sha256").update(secret).digest();
}

function encryptJson(value: unknown): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(value), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return JSON.stringify({
    v: 1,
    iv: iv.toString("base64"),
    tag: authTag.toString("base64"),
    data: encrypted.toString("base64"),
  });
}

function decryptJson<T>(raw: string): T | null {
  try {
    const parsed = JSON.parse(raw) as {
      v?: number;
      iv?: string;
      tag?: string;
      data?: string;
    };
    if (parsed.v !== 1 || !parsed.iv || !parsed.tag || !parsed.data) {
      return null;
    }
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(parsed.iv, "base64")
    );
    decipher.setAuthTag(Buffer.from(parsed.tag, "base64"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(parsed.data, "base64")),
      decipher.final(),
    ]);
    return JSON.parse(decrypted.toString("utf8")) as T;
  } catch {
    return null;
  }
}

function hasBlobStorage(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

function getLocalFilePath(docKey: string): string {
  const safeName = docKey.replace(/[^a-zA-Z0-9._-]/g, "_");
  return path.join("/tmp", `vj-dolly-db-${safeName}.enc`);
}

/**
 * Reads an AES-256-GCM encrypted JSON document from Vercel Blob Storage
 * (shared globally across all Vercel Serverless containers) with /tmp local fallback.
 */
export async function readCloudDoc<T>(
  docKey: string,
  fallback: T
): Promise<T> {
  const blobPath = `vjdolly-db/${docKey}.enc`;

  if (hasBlobStorage()) {
    try {
      const { blobs } = await list({ prefix: blobPath, limit: 5 });
      const exact = blobs.find((b) => b.pathname === blobPath);
      if (!exact?.url) return fallback;

      // Append cache-busting query param to bypass edge CDN caching for instant read-after-write
      const res = await fetch(`${exact.url}?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) return fallback;
      const raw = await res.text();
      const decoded = decryptJson<T>(raw);
      return decoded ?? fallback;
    } catch (err) {
      console.warn(`[cloud-db] Blob read failed for ${docKey}:`, err);
      return fallback;
    }
  }

  try {
    const raw = await fs.readFile(getLocalFilePath(docKey), "utf8");
    const decoded = decryptJson<T>(raw);
    return decoded ?? fallback;
  } catch {
    return fallback;
  }
}

/**
 * Writes an AES-256-GCM encrypted JSON document to Vercel Blob Storage
 * with overwrite enabled and zero CDN cache delay.
 */
export async function writeCloudDoc<T>(docKey: string, data: T): Promise<void> {
  const payload = encryptJson(data);
  const blobPath = `vjdolly-db/${docKey}.enc`;

  if (hasBlobStorage()) {
    await put(blobPath, payload, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 0,
      contentType: "application/json",
    });
    return;
  }

  await fs.writeFile(getLocalFilePath(docKey), payload, "utf8");
}
