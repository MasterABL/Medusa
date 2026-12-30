import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { getSpotifyStatus } from '@/lib/spotify/spotifyClient';
import { hasSpotifyConnection } from '@/lib/spotify/spotifyConnection';
import { spotifyPrivateHeaders as headers } from '@/lib/spotify/spotifyOAuth';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req);
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status ?? 401, headers });
  }

  const status = getSpotifyStatus();
  if (!status.configured) return NextResponse.json(status, { headers });

  try {
    return NextResponse.json(await hasSpotifyConnection() ? {
      ok: true, configured: true, connected: true, reason: null,
    } : status, { headers });
  } catch {
    return NextResponse.json({ ok: false, reason: 'status_unavailable' }, { status: 503, headers });
  }
}
