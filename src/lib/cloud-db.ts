import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { Pool } from "pg";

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

function getPostgresConnectionString(): string {
  const raw =
    process.env.POSTGRES_URL?.trim() ||
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.POSTGRES_URL_NON_POOLING?.trim() ||
    "";
  if (!raw) return "";
  try {
    const u = new URL(raw);
    u.searchParams.delete("sslmode");
    u.searchParams.delete("supa");
    return u.toString();
  } catch {
    return raw;
  }
}

declare global {
  var __vjDollyPgPool: Pool | undefined;
  var __vjDollyTableReady: boolean | undefined;
}

function getPgPool(): Pool | null {
  const connStr = getPostgresConnectionString();
  if (!connStr) return null;
  if (!globalThis.__vjDollyPgPool) {
    globalThis.__vjDollyPgPool = new Pool({
      connectionString: connStr,
      ssl: { rejectUnauthorized: false },
      max: 4,
      idleTimeoutMillis: 15_000,
      connectionTimeoutMillis: 8_000,
    });
  }
  return globalThis.__vjDollyPgPool;
}

async function ensureTable(pool: Pool): Promise<void> {
  if (globalThis.__vjDollyTableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS vj_dolly_cloud_docs (
      doc_key TEXT PRIMARY KEY,
      payload TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  globalThis.__vjDollyTableReady = true;
}

function getLocalFilePath(docKey: string): string {
  const safeName = docKey.replace(/[^a-zA-Z0-9._-]/g, "_");
  return path.join("/tmp", `vj-dolly-db-${safeName}.enc`);
}

/**
 * Reads an AES-256-GCM encrypted JSON document from Supabase PostgreSQL
 * (shared globally across all Vercel Serverless functions with unlimited reads/writes)
 * with /tmp local fallback for offline development.
 */
export async function readCloudDoc<T>(
  docKey: string,
  fallback: T
): Promise<T> {
  const pool = getPgPool();
  if (pool) {
    try {
      await ensureTable(pool);
      const res = await pool.query<{ payload: string }>(
        "SELECT payload FROM vj_dolly_cloud_docs WHERE doc_key = $1",
        [docKey]
      );
      const raw = res.rows[0]?.payload;
      if (!raw) return fallback;
      const decoded = decryptJson<T>(raw);
      return decoded ?? fallback;
    } catch (err) {
      console.warn(`[cloud-db] Postgres read failed for ${docKey}:`, err);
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
 * Writes an AES-256-GCM encrypted JSON document atomically into Supabase PostgreSQL.
 */
export async function writeCloudDoc<T>(docKey: string, data: T): Promise<void> {
  const payload = encryptJson(data);
  const pool = getPgPool();

  if (pool) {
    await ensureTable(pool);
    await pool.query(
      `INSERT INTO vj_dolly_cloud_docs (doc_key, payload, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (doc_key)
       DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
      [docKey, payload]
    );
    return;
  }

  await fs.writeFile(getLocalFilePath(docKey), payload, "utf8");
}
