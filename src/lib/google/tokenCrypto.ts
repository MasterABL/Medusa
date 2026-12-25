/**
 * MEDUSA — Criptografia AES-256-GCM e PKCE para Google OAuth (Fase 4).
 *
 * Tokens de acesso e refresh NUNCA são gravados em texto puro no banco.
 * Formato persistido: `v1:<iv_b64url>:<tag_b64url>:<ciphertext_b64url>`
 */

import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const VERSION = 'v1';

function resolveEncryptionKey(explicitHexOrSecret?: string): Buffer {
  const raw =
    (explicitHexOrSecret ??
      process.env.GOOGLE_OAUTH_TOKEN_KEY ??
      process.env.MEDUSA_SESSION_SECRET ??
      '').trim();

  if (!raw) {
    throw new Error('GOOGLE_OAUTH_TOKEN_KEY não configurada no servidor.');
  }

  // Se já for uma chave hex de 64 chars (32 bytes exatos), usa direto
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex');
  }

  // Caso contrário, deriva 32 bytes determinísticos via SHA-256 com namespace dedicado
  return createHash('sha256').update(`medusa-google-oauth-v1:${raw}`, 'utf8').digest();
}

export function encryptOAuthToken(plaintext: string, explicitKey?: string): string {
  const key = resolveEncryptionKey(explicitKey);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${VERSION}:${iv.toString('base64url')}:${tag.toString('base64url')}:${encrypted.toString('base64url')}`;
}

export function decryptOAuthToken(payload: string, explicitKey?: string): string {
  const parts = String(payload || '').split(':');
  if (parts.length !== 4 || parts[0] !== VERSION) {
    throw new Error('Formato de token criptografado inválido.');
  }
  const key = resolveEncryptionKey(explicitKey);
  const iv = Buffer.from(parts[1], 'base64url');
  const tag = Buffer.from(parts[2], 'base64url');
  const ciphertext = Buffer.from(parts[3], 'base64url');

  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

export function generateOAuthState(): string {
  return randomBytes(24).toString('base64url');
}

export function generatePkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = randomBytes(32).toString('base64url');
  const codeChallenge = createHash('sha256').update(codeVerifier, 'ascii').digest('base64url');
  return { codeVerifier, codeChallenge };
}
