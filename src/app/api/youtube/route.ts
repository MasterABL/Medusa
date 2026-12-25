import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export interface YouTubeLessonItem {
  videoId: string;
  title: string;
  channelTitle: string;
  publishedAt: string;
  thumbnail: string;
  url: string;
  durationSeconds?: number;
  durationFormatted?: string;
  viewCount?: number;
  likeCount?: number;
  qualityScore?: number;
}

function decodeHtml(str: string): string {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function parseIso8601Duration(iso: string): number {
  const m = String(iso || '').match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return (Number(m[1] || 0) * 3600) + (Number(m[2] || 0) * 60) + Number(m[3] || 0);
}

function formatDuration(secs: number): string {
  if (!secs || secs <= 0) return '';
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

async function callYoutubeCache(action: 'get' | 'set', payload: Record<string, unknown>) {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  const serverKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const dbSecret = (process.env.MEDUSA_EDU_DB_SECRET || process.env.IAHUB_MCP_DB_SECRET || '').trim();
  if (!supabaseUrl || !serverKey || !dbSecret) return null;

  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/medusa_youtube_cache_exec`, {
      method: 'POST',
      headers: {
        apikey: serverKey,
        Authorization: `Bearer ${serverKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_db_secret: dbSecret, p_action: action, p_payload: payload }),
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    return (await res.json()) as { ok?: boolean; hit?: boolean; items?: YouTubeLessonItem[] };
  } catch {
    return null;
  }
}

function scoreEducationalVideo(v: {
  durationSeconds: number;
  viewCount: number;
  likeCount: number;
  publishedAt: string;
  title: string;
}): number {
  // Reject Shorts (< 3 min) and overly long recordings (> 45 min)
  if (v.durationSeconds > 0 && (v.durationSeconds < 180 || v.durationSeconds > 2700)) {
    return -10;
  }
  const viewsScore = Math.log10(Math.max(10, v.viewCount)) * 12;
  const likeRatio = v.viewCount > 50 ? v.likeCount / v.viewCount : 0.02;
  const engagementScore = Math.min(36, likeRatio * 450);

  // Sweet spot for focused study lessons: 6 to 24 minutes
  const durBonus =
    v.durationSeconds >= 360 && v.durationSeconds <= 1440
      ? 14
      : v.durationSeconds >= 180 && v.durationSeconds <= 2100
        ? 6
        : 0;

  // Recency bonus (last 24 months preferred)
  const ageMs = Date.now() - (Date.parse(v.publishedAt) || 0);
  const ageYears = ageMs / (365.25 * 86400 * 1000);
  const recencyBonus = ageYears <= 1.5 ? 10 : ageYears <= 3 ? 5 : 0;

  // Penalize obvious clickbait / Shorts markers
  const lowTitle = v.title.toLowerCase();
  const titlePenalty = /#shorts|react|cortes|podcast|trailer/.test(lowTitle) ? -25 : 0;

  return Math.round((viewsScore + engagementScore + durBonus + recencyBonus + titlePenalty) * 10) / 10;
}

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error, items: [] },
      { status: auth.status || 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'youtube_search',
    windowSeconds: 60,
    maxHits: 15,
    globalMaxHits: 120,
    globalWindowSeconds: 86400,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error, items: [] },
      { status: rl.status, headers: { 'Retry-After': String(rl.retryAfter), 'Cache-Control': 'no-store' } },
    );
  }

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

  const maxResults = Math.min(Math.max(Number(req.nextUrl.searchParams.get('max') || 4), 1), 8);
  const lang = req.nextUrl.searchParams.get('lang') === 'en' ? 'en' : 'pt';
  const duration = req.nextUrl.searchParams.get('duration') || 'medium';
  const yearsBack = Number(req.nextUrl.searchParams.get('years') || 3);
  const bypassCache = req.nextUrl.searchParams.get('fresh') === '1';

  const cacheKey = crypto
    .createHash('sha256')
    .update(`${q.toLowerCase()}|${lang}|${duration}|${yearsBack}`)
    .digest('hex')
    .slice(0, 32);

  // 1. Check 7-day Supabase cache (0 YouTube quota units!)
  if (!bypassCache) {
    const cached = await callYoutubeCache('get', { cache_key: cacheKey });
    if (cached?.ok && cached.hit && Array.isArray(cached.items) && cached.items.length > 0) {
      return NextResponse.json({
        ok: true,
        configured: true,
        cached: true,
        items: cached.items.slice(0, maxResults),
      });
    }
  }

  try {
    // 2. Search up to 10 educational candidates (filtered by recency & duration)
    const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
    searchUrl.searchParams.set('part', 'snippet');
    searchUrl.searchParams.set('type', 'video');
    searchUrl.searchParams.set('videoEmbeddable', 'true');
    searchUrl.searchParams.set('order', 'relevance');
    searchUrl.searchParams.set('videoCategoryId', '27'); // Education
    searchUrl.searchParams.set('relevanceLanguage', lang);
    searchUrl.searchParams.set('maxResults', '10');
    if (['short', 'medium', 'long'].includes(duration)) {
      searchUrl.searchParams.set('videoDuration', duration);
    }
    if (yearsBack > 0 && yearsBack <= 10) {
      const since = new Date();
      since.setFullYear(since.getFullYear() - yearsBack);
      searchUrl.searchParams.set('publishedAfter', since.toISOString());
    }
    searchUrl.searchParams.set('q', q);
    searchUrl.searchParams.set('key', apiKey);

    const searchRes = await fetch(searchUrl.toString(), {
      next: { revalidate: 1800 },
      signal: AbortSignal.timeout(12000),
    });

    if (!searchRes.ok) {
      return NextResponse.json(
        { ok: false, configured: true, error: `YouTube API HTTP ${searchRes.status}`, items: [] },
        { status: 502 },
      );
    }

    const searchData = await searchRes.json();
    const rawItems: Array<{
      id?: { videoId?: string };
      snippet?: {
        title?: string;
        channelTitle?: string;
        publishedAt?: string;
        thumbnails?: { medium?: { url?: string }; default?: { url?: string } };
      };
    }> = Array.isArray(searchData?.items) ? searchData.items : [];

    const validIds = rawItems.map((it) => it.id?.videoId).filter((id): id is string => Boolean(id));
    if (validIds.length === 0) {
      return NextResponse.json({ ok: true, configured: true, cached: false, items: [] });
    }

    // 3. Enrich with real duration (ISO-8601) + views + likes (costs only 1 quota unit total!)
    const statsMap = new Map<string, { durationSeconds: number; viewCount: number; likeCount: number }>();
    try {
      const vidUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
      vidUrl.searchParams.set('part', 'contentDetails,statistics');
      vidUrl.searchParams.set('id', validIds.join(','));
      vidUrl.searchParams.set('key', apiKey);

      const vidRes = await fetch(vidUrl.toString(), { signal: AbortSignal.timeout(10000) });
      if (vidRes.ok) {
        const vidData = await vidRes.json();
        for (const v of Array.isArray(vidData?.items) ? vidData.items : []) {
          statsMap.set(v.id, {
            durationSeconds: parseIso8601Duration(v?.contentDetails?.duration || ''),
            viewCount: Number(v?.statistics?.viewCount || 0),
            likeCount: Number(v?.statistics?.likeCount || 0),
          });
        }
      }
    } catch {
      // Graceful degradation if videos.list fails
    }

    const enriched: YouTubeLessonItem[] = rawItems
      .filter((item) => Boolean(item.id?.videoId))
      .map((item) => {
        const videoId = item.id!.videoId!;
        const title = decodeHtml(item.snippet?.title || 'Aula sem título');
        const publishedAt = item.snippet?.publishedAt || '';
        const st = statsMap.get(videoId) || { durationSeconds: 0, viewCount: 0, likeCount: 0 };
        const qualityScore = scoreEducationalVideo({
          durationSeconds: st.durationSeconds,
          viewCount: st.viewCount,
          likeCount: st.likeCount,
          publishedAt,
          title,
        });
        return {
          videoId,
          title,
          channelTitle: decodeHtml(item.snippet?.channelTitle || 'YouTube'),
          publishedAt,
          thumbnail: item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.default?.url || '',
          url: `https://www.youtube.com/watch?v=${videoId}`,
          durationSeconds: st.durationSeconds || undefined,
          durationFormatted: formatDuration(st.durationSeconds) || undefined,
          viewCount: st.viewCount || undefined,
          likeCount: st.likeCount || undefined,
          qualityScore,
        };
      })
      .filter((it) => (it.qualityScore ?? 0) > -10)
      .sort((a, b) => (b.qualityScore ?? 0) - (a.qualityScore ?? 0));

    // 4. Save top 6 ranked lessons to Supabase 7-day cache (awaited so serverless lambda persists before return)
    if (enriched.length > 0) {
      await callYoutubeCache('set', {
        cache_key: cacheKey,
        query: q,
        lang,
        items: enriched.slice(0, 6),
      });
    }

    return NextResponse.json({
      ok: true,
      configured: true,
      cached: false,
      items: enriched.slice(0, maxResults),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, configured: true, error: err instanceof Error ? err.message : 'Erro ao buscar YouTube', items: [] },
      { status: 500 },
    );
  }
}
