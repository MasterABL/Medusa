import { NextRequest, NextResponse } from 'next/server';
import {
  extractSessionTokenFromCookieHeader,
  sanitizeInternalNextPath,
  verifyOwnerSessionToken,
} from '@/lib/security/ownerSession';

// P0.5 Deny-by-default Edge Middleware (auditoria Claude SEC4)
// Only exact auth pages/endpoints, machine-authenticated IA-Hub/MCP routes, and public static assets bypass cookie gating.
// Machine routes (/api/mcp and /api/iahub/v2/*) enforce Bearer tokens or owner session inside their own handlers.

const EXACT_PUBLIC_PATHS = new Set([
  '/login',
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/setup',
  '/api/auth/status',
  '/api/mcp',
  '/favicon.ico',
  '/icon.svg',
  '/manifest.json',
  '/manifest.webmanifest',
  '/offline.html',
  '/sw.js',
  '/robots.txt',
]);

function isPublicStaticAsset(pathname: string): boolean {
  return (
    pathname.startsWith('/_next/static/') ||
    pathname.startsWith('/_next/image/') ||
    pathname.startsWith('/mascotes/') ||
    pathname.startsWith('/fonts/') ||
    pathname.startsWith('/icons/') ||
    pathname.startsWith('/lessons/')
  );
}

function isMachineAuthenticatedApi(pathname: string): boolean {
  return (
    pathname === '/api/mcp' ||
    pathname === '/api/iahub/v2' ||
    pathname.startsWith('/api/iahub/v2/') ||
    pathname === '/api/personal-os/jobs/run' ||
    pathname === '/api/health/keepalive' ||
    pathname === '/api/google/sync' ||
    pathname === '/api/android/notifications' ||
    pathname === '/api/android/notification-feed' ||
    pathname === '/api/android/health' ||
    pathname === '/api/android/focus' ||
    pathname === '/api/android/ping' ||
    pathname === '/api/android/version' ||
    pathname === '/api/android/capture' ||
    pathname === '/api/android/expense-detect' ||
    pathname === '/api/android/expense-confirm' ||
    pathname === '/api/android/location' ||
    pathname === '/api/android/briefing' ||
    pathname === '/api/android/screen-time'
  );
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (isPublicStaticAsset(pathname)) {
    return NextResponse.next();
  }

  // Machine-to-machine APIs validate Bearer tokens or owner session directly inside their route handlers
  if (isMachineAuthenticatedApi(pathname)) {
    return NextResponse.next();
  }

  const token = extractSessionTokenFromCookieHeader(req.headers.get('cookie'));
  const session = await verifyOwnerSessionToken(token);

  if (pathname === '/login') {
    if (session) {
      const safeNext = sanitizeInternalNextPath(req.nextUrl.searchParams.get('next'), req.nextUrl.origin);
      return NextResponse.redirect(new URL(safeNext, req.nextUrl.origin));
    }
    return NextResponse.next();
  }

  if (EXACT_PUBLIC_PATHS.has(pathname)) {
    return NextResponse.next();
  }

  if (!session) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { ok: false, error: 'Não autorizado. Sessão do Medusa ausente ou expirada.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const loginUrl = new URL('/login', req.nextUrl.origin);
    const requestedPath = `${pathname}${search}`;
    const safeNext = sanitizeInternalNextPath(requestedPath, req.nextUrl.origin);
    if (safeNext !== '/') {
      loginUrl.searchParams.set('next', safeNext);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
