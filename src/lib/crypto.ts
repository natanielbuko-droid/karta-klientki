import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { env } from "@/lib/env";

/**
 * Szyfrowanie tokenów Google: AES-256-GCM.
 * Klucz: TOKEN_ENCRYPTION_KEY = 32 bajty w base64 (openssl rand -base64 32).
 * Format zapisu: v1.<iv>.<authTag>.<ciphertext> (base64url).
 */
function key(): Buffer {
  const k = Buffer.from(env.tokenEncryptionKey(), "base64");
  if (k.length !== 32) throw new Error("TOKEN_ENCRYPTION_KEY musi mieć 32 bajty (base64).");
  return k;
}

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64url"), tag.toString("base64url"), enc.toString("base64url")].join(".");
}

export function decrypt(payload: string): string {
  const [version, iv, tag, data] = payload.split(".");
  if (version !== "v1" || !iv || !tag || !data) throw new Error("Nieprawidłowy format zaszyfrowanego tokenu.");
  const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}

/** Losowy token do linku formularza (256 bitów). */
export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Skrót SHA-256 – w bazie trzymamy tylko skrót tokenu, nie sam token. */
export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
