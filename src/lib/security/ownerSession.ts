// Edge-compatible + Node-compatible cryptographic session helpers for Medusa Option A (P0.4)
// Uses Web Crypto API (crypto.subtle) for HMAC-SHA256 signing and constant-time verification.

export const PROD_COOKIE_NAME = '__Host-medusa_session';
export const DEV_COOKIE_NAME = 'medusa_session_dev';
export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days

export interface OwnerSessionPayload {
  sid: string;
  ver: number;
  iat: number;
  exp: number;
}

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array | null {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLen);
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

function getSessionSecret(): string {
  return (process.env.MEDUSA_SESSION_SECRET || '').trim();
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export function isHttpsRequest(req: { headers: Headers; url: string }): boolean {
  const proto = (req.headers.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  if (proto === 'https') return true;
  try {
    return new URL(req.url).protocol === 'https:';
  } catch {
    return process.env.NODE_ENV === 'production';
  }
}

export function getSessionCookieName(req: { headers: Headers; url: string }): string {
  // __Host- cookies strictly require Secure (HTTPS) per browser specification
  return isHttpsRequest(req) ? PROD_COOKIE_NAME : DEV_COOKIE_NAME;
}

export function extractSessionTokenFromCookieHeader(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const name of [PROD_COOKIE_NAME, DEV_COOKIE_NAME]) {
    for (const part of parts) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      const k = part.slice(0, idx).trim();
      if (k === name) {
        const val = part.slice(idx + 1).trim();
        if (val) return decodeURIComponent(val);
      }
    }
  }
  return null;
}

export async function signOwnerSessionToken(ver: number): Promise<{ token: string; payload: OwnerSessionPayload }> {
  const secret = getSessionSecret();
  if (secret.length < 32) {
    throw new Error('MEDUSA_SESSION_SECRET ausente ou menor que 32 bytes.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const randBytes = new Uint8Array(16);
  crypto.getRandomValues(randBytes);
  const sid = bytesToBase64Url(randBytes);

  const payload: OwnerSessionPayload = {
    sid,
    ver,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
  };

  const payloadB64 = bytesToBase64Url(textEncoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const sigBuf = await crypto.subtle.sign('HMAC', key, textEncoder.encode(payloadB64));
  const sigB64 = bytesToBase64Url(new Uint8Array(sigBuf));

  return { token: `${payloadB64}.${sigB64}`, payload };
}

export async function verifyOwnerSessionToken(token: string | null | undefined): Promise<OwnerSessionPayload | null> {
  if (!token || typeof token !== 'string') return null;
  const secret = getSessionSecret();
  if (secret.length < 32) return null;

  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0 || dotIdx !== token.lastIndexOf('.')) return null;

  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) return null;

  const sigBytes = base64UrlToBytes(sigB64);
  const payloadBytes = base64UrlToBytes(payloadB64);
  if (!sigBytes || !payloadBytes) return null;

  try {
    const key = await importHmacKey(secret);
    const sigCopy = new Uint8Array(sigBytes.length);
    sigCopy.set(sigBytes);
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigCopy.buffer as ArrayBuffer,
      textEncoder.encode(payloadB64),
    );
    if (!valid) return null;

    const parsed = JSON.parse(textDecoder.decode(payloadBytes)) as Partial<OwnerSessionPayload>;
    if (
      typeof parsed.sid !== 'string' ||
      typeof parsed.ver !== 'number' ||
      !Number.isInteger(parsed.ver) ||
      typeof parsed.iat !== 'number' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (parsed.exp <= nowSec || parsed.iat > nowSec + 120) {
      return null;
    }

    return {
      sid: parsed.sid,
      ver: parsed.ver,
      iat: parsed.iat,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

/**
 * Strict internal path sanitizer for ?next= (P0.4 Claude audit):
 * Blocks //evil.com, https://evil.com, javascript:, backslash tricks, etc.
 */
export function sanitizeInternalNextPath(rawNext: string | null | undefined, requestOrigin: string): string {
  if (!rawNext || typeof rawNext !== 'string') return '/';
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return '/';
  }
  try {
    const base = new URL(requestOrigin);
    const resolved = new URL(trimmed, base);
    if (resolved.origin !== base.origin) return '/';
    if (resolved.pathname === '/login') return '/';
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return '/';
  }
}

/**
 * CSRF protection for cookie-authenticated mutations (POST/PUT/PATCH/DELETE).
 * Requires Origin (or Referer fallback) to strictly match request host.
 */
export function isValidCsrfOrigin(req: { headers: Headers; url: string }): boolean {
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(',')[0].trim().toLowerCase();
  if (!host) return false;

  const origin = (req.headers.get('origin') || '').trim();
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  const referer = (req.headers.get('referer') || '').trim();
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  return false;
}
