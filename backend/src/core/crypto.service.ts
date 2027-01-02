import crypto from "crypto";
import { jwtSecret, vaultEncryptionKey } from "../config";

const ALGORITHM = "aes-256-gcm";
const PREFIX = "enc:v1:";

function deriveKey(secret: string): Buffer {
  return crypto.createHash("sha256").update(secret).digest();
}

function getCandidateDecryptKeys(): Buffer[] {
  const keys = [deriveKey(vaultEncryptionKey)];
  if (jwtSecret && jwtSecret !== vaultEncryptionKey) {
    keys.push(deriveKey(jwtSecret));
  }
  return keys;
}

export class CryptoService {
  /**
   * Encrypts a plaintext string using AES-256-GCM.
   * Returns null if input is null/undefined/empty.
   */
  public static encrypt(plaintext: string | null | undefined): string | null {
    if (plaintext === null || plaintext === undefined || plaintext === "") {
      return null;
    }

    const iv = crypto.randomBytes(12);
    const key = deriveKey(vaultEncryptionKey);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

    const encrypted = Buffer.concat([
      cipher.update(plaintext, "utf8"),
      cipher.final(),
    ]);
    const authTag = cipher.getAuthTag();

    return `${PREFIX}${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
  }

  /**
   * Decrypts a string encrypted by CryptoService.encrypt.
   * Returns null if input is null/undefined/empty.
   */
  public static decrypt(ciphertext: string | null | undefined): string | null {
    if (ciphertext === null || ciphertext === undefined || ciphertext === "") {
      return null;
    }

    if (!ciphertext.startsWith(PREFIX)) {
      return ciphertext;
    }

    const payload = ciphertext.slice(PREFIX.length);
    const parts = payload.split(":");
    if (parts.length !== 3) {
      return null;
    }

    const iv = Buffer.from(parts[0], "base64");
    const authTag = Buffer.from(parts[1], "base64");
    const encrypted = Buffer.from(parts[2], "base64");

    for (const key of getCandidateDecryptKeys()) {
      try {
        const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
        decipher.setAuthTag(authTag);

        const decrypted = Buffer.concat([
          decipher.update(encrypted),
          decipher.final(),
        ]);
        return decrypted.toString("utf8");
      } catch {
        // Try next candidate key
      }
    }

    return null;
  }
}
