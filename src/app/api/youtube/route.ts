import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface YouTubeLessonItem {
  videoId: string;
  title: string;
  channelTitle: string;
  publishedAt: string;
  thumbnail: string;
  url: string;
}

export async function GET(req: NextRequest) {
  const apiKey = (process.env.YOUTUBE_API_KEY || '').trim();
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, configured: false, error: 'YOUTUBE_API_KEY não configurada.', items: [] },
      { status: 200 },
    );
  }

  const q = (req.nextUrl.searchParams.get('q') || '').trim();
  if (!q) {
    return NextResponse.json({ ok: false, configured: true, error: 'Informe ?q= para buscar.', items: [] }, { status: 400 });
  }

  const maxResults = Math.min(Math.max(Number(req.nextUrl.searchParams.get('max') || 6), 1), 10);

  try {
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.searchParams.set('part', 'snippet');
    url.searchParams.set('type', 'video');
    url.searchParams.set('videoEmbeddable', 'true');
    url.searchParams.set('relevanceLanguage', 'pt');
    url.searchParams.set('maxResults', String(maxResults));
    url.searchParams.set('q', q);
    url.searchParams.set('key', apiKey);

    const res = await fetch(url.toString(), {
      next: { revalidate: 1800 },
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, configured: true, error: `YouTube API HTTP ${res.status}`, items: [] },
        { status: 502 },
      );
    }

    const data = await res.json();
    const items: YouTubeLessonItem[] = Array.isArray(data?.items)
      ? data.items
          .filter((item: { id?: { videoId?: string } }) => Boolean(item?.id?.videoId))
          .map((item: {
            id: { videoId: string };
            snippet?: {
              title?: string;
              channelTitle?: string;
              publishedAt?: string;
              thumbnails?: { medium?: { url?: string }; default?: { url?: string } };
            };
          }) => ({
            videoId: item.id.videoId,
            title: item.snippet?.title || 'Aula sem título',
            channelTitle: item.snippet?.channelTitle || 'YouTube',
            publishedAt: item.snippet?.publishedAt || '',
            thumbnail: item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.default?.url || '',
            url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
          }))
      : [];

    return NextResponse.json({ ok: true, configured: true, items });
  } catch (err) {
    return NextResponse.json(
      { ok: false, configured: true, error: err instanceof Error ? err.message : 'Erro ao buscar YouTube', items: [] },
      { status: 500 },
    );
  }
}
