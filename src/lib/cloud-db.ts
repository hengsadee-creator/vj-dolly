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

function isPgCode(err: unknown, code: string): boolean {
  return Boolean(err && typeof err === "object" && (err as { code?: string }).code === code);
}

function isReadOnlyError(err: unknown): boolean {
  if (isPgCode(err, "25006")) return true;
  const msg = err instanceof Error ? err.message : String(err || "");
  return /read-only transaction|cannot execute .* in a read-only/i.test(msg);
}

/**
 * Reads an AES-256-GCM encrypted JSON document from PostgreSQL
 * (without running DDL so reads succeed 100% even if DB is temporarily read-only)
 * with /tmp local fallback.
 */
export async function readCloudDoc<T>(
  docKey: string,
  fallback: T
): Promise<T> {
  const pool = getPgPool();
  if (pool) {
    try {
      const res = await pool.query<{ payload: string }>(
        "SELECT payload FROM vj_dolly_cloud_docs WHERE doc_key = $1",
        [docKey]
      );
      const raw = res.rows[0]?.payload;
      if (raw) {
        const decoded = decryptJson<T>(raw);
        if (decoded !== null) return decoded;
      }
    } catch (err) {
      if (!isPgCode(err, "42P01")) {
        console.warn(`[cloud-db] Postgres read failed for ${docKey}:`, err);
      }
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
 * Writes an AES-256-GCM encrypted JSON document atomically into PostgreSQL,
 * creating the table only if missing (42P01) and falling back cleanly to /tmp
 * if PostgreSQL is temporarily read-only so user flows never 500-crash.
 */
export async function writeCloudDoc<T>(docKey: string, data: T): Promise<void> {
  const payload = encryptJson(data);
  await fs.writeFile(getLocalFilePath(docKey), payload, "utf8").catch(() => {});

  const pool = getPgPool();
  if (!pool) return;

  const upsertSql = `INSERT INTO vj_dolly_cloud_docs (doc_key, payload, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (doc_key)
       DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`;

  try {
    await pool.query(upsertSql, [docKey, payload]);
  } catch (err) {
    if (isPgCode(err, "42P01")) {
      try {
        await ensureTable(pool);
        await pool.query(upsertSql, [docKey, payload]);
        return;
      } catch (retryErr) {
        if (isReadOnlyError(retryErr)) {
          console.warn(`[cloud-db] Postgres read-only during table init for ${docKey}; served via /tmp fallback`);
          return;
        }
        throw retryErr;
      }
    }
    if (isReadOnlyError(err)) {
      console.warn(`[cloud-db] Postgres read-only on write for ${docKey}; served via /tmp fallback`);
      return;
    }
    throw err;
  }
}
