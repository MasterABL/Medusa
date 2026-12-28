import { NextRequest, NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { getTodayBrtIso } from '@/lib/dateBrt';
import { classifyEmailTriage } from '@/lib/email/triageRules';
import {
  evaluateIntelligenceContext,
  type ContextEventItem,
  type ContextPendingInvoice,
  type ContextUrgentEmail,
} from '@/lib/intelligence/intelligenceCore';
import {
  shouldSuppressRecommendation,
  type RejectedSuggestionRecord,
} from '@/lib/learning/memoryEngine';
import { ContextualCache } from '@/lib/reliability/resilienceEngine';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };
const briefCache = new ContextualCache<Record<string, unknown>>(8);

function getNowMinutesBrt(): number {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());
  const [hh, mm] = fmt.split(':').map(Number);
  return (Number.isFinite(hh) ? hh : 0) * 60 + (Number.isFinite(mm) ? mm : 0);
}

export function parseEventMinutesBrt(iso?: string | null): number | null {
  if (!iso || !iso.includes('T')) return null;
  // Google sync stores local São Paulo timestamps without a timezone offset.
  // Preserve explicit offsets and Z; treat offset-free values as BRT.
  const normalizedIso = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : `${iso}-03:00`;
  const d = new Date(normalizedIso);
  if (Number.isNaN(d.getTime())) return null;
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);
  const [hh, mm] = fmt.split(':').map(Number);
  return (Number.isFinite(hh) ? hh : 0) * 60 + (Number.isFinite(mm) ? mm : 0);
}

/**
 * Snapshot determinístico do Intelligence Core (custo zero de LLM, cache de 60s com singleflight).
 * Contrato estável para a guia Hoje e para a frente Motion Experience (Codex).
 */
export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  const todayIso = getTodayBrtIso();
  const ownerKey = FINANCE_OWNER_KEY;
  const force = req.nextUrl.searchParams.get('fresh') === '1';
  if (force) briefCache.invalidate(`brief:${ownerKey}:`);

  const payload = await briefCache.getOrCompute(`brief:${ownerKey}:${todayIso}`, 60_000, async () => {
    const limitDate = new Date(Date.parse(`${todayIso}T12:00:00-03:00`) + 3 * 86_400_000)
      .toISOString()
      .slice(0, 10);

    const [eventsRaw, invoicesRaw, cardsRaw, emailsRaw, reviewsRaw, signalsRaw] = await Promise.all([
      sbRest<Array<{ id: string; title?: string; start_iso?: string; end_iso?: string }>>(
        `google_synced_events?owner_key=eq.${ownerKey}&status=neq.cancelled&start_iso=gte.${todayIso}&start_iso=lt.${todayIso}T23:59:59&select=id,title,start_iso,end_iso&limit=30`,
      ).catch(() => []),
      sbRest<Array<{ id: string; card_id?: string; due_date?: string }>>(
        `finance_invoices?owner_key=eq.${ownerKey}&status=not.in.(paid,paga)&due_date=lte.${encodeURIComponent(limitDate)}&select=id,card_id,due_date&limit=10`,
      ).catch(() => []),
      sbRest<Array<{ id: string; name?: string }>>(
        `finance_credit_cards?owner_key=eq.${ownerKey}&select=id,name&limit=12`,
      ).catch(() => []),
      sbRest<Array<{ id: string; from_header?: string; subject?: string; snippet?: string; is_unread?: boolean }>>(
        `google_synced_emails?owner_key=eq.${ownerKey}&order=received_at.desc&limit=15`,
      ).catch(() => []),
      sbRest<Array<{ id: string }>>(
        `edu_fsrs_cards?owner_key=eq.${ownerKey}&due=lte.${encodeURIComponent(new Date().toISOString())}&select=id&limit=30`,
      ).catch(() => []),
      sbRest<Array<{ event_type?: string; signal_key?: string; created_at?: string }>>(
        `medusa_user_signals?owner_key=eq.${ownerKey}&event_type=eq.dismiss&order=created_at.desc&limit=25`,
      ).catch(() => []),
    ]);

    const cardMap = new Map((Array.isArray(cardsRaw) ? cardsRaw : []).map((c) => [c.id, c.name || 'Cartão']));
    const eventsToday: ContextEventItem[] = (Array.isArray(eventsRaw) ? eventsRaw : [])
      .map((ev) => {
        const s = parseEventMinutesBrt(ev.start_iso);
        const e = parseEventMinutesBrt(ev.end_iso);
        if (s === null) return null;
        return {
          id: ev.id,
          title: ev.title || 'Compromisso',
          domain: /toppan|trabalho/i.test(ev.title || '')
            ? 'work'
            : /faculdade|aula|prova|enem|ingl/i.test(ev.title || '')
              ? 'education'
              : /ônibus|onibus|trajeto|deslocamento/i.test(ev.title || '')
                ? 'commute'
                : 'personal',
          startMinutes: s,
          endMinutes: e !== null && e > s ? e : s + 45,
        } as ContextEventItem;
      })
      .filter((x): x is ContextEventItem => Boolean(x));

    const pendingInvoices: ContextPendingInvoice[] = (Array.isArray(invoicesRaw) ? invoicesRaw : []).map((inv) => ({
      id: inv.id,
      cardName: cardMap.get(inv.card_id || '') || 'Cartão',
      dueDateIso: inv.due_date || todayIso,
      isOverdue: Boolean(inv.due_date && inv.due_date < todayIso),
    }));

    const urgentEmails: ContextUrgentEmail[] = (Array.isArray(emailsRaw) ? emailsRaw : [])
      .filter((em) => em.is_unread !== false)
      .filter(
        (em) =>
          classifyEmailTriage({
            from: em.from_header || '',
            subject: em.subject || '',
            snippet: em.snippet || '',
          }).bucket === 'urgente',
      )
      .map((em) => ({
        id: em.id,
        subject: em.subject || '(sem assunto)',
        from: em.from_header || '',
      }));

    const nowDate = new Date();
    const rejections: RejectedSuggestionRecord[] = (Array.isArray(signalsRaw) ? signalsRaw : [])
      .filter((s) => s.signal_key && s.created_at)
      .map((s) => ({
        recommendationId: String(s.signal_key),
        category: String(s.signal_key),
        rejectedAtIso: String(s.created_at),
        suppressUntilIso: new Date(Date.parse(String(s.created_at)) + 24 * 60 * 60 * 1000).toISOString(),
      }));

    const nowBrtIso = nowDate.toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).replace(' ', 'T') + '-03:00';
    const rawSnapshot = evaluateIntelligenceContext({
      nowBrtIso,
      todayBrtIso: todayIso,
      nowMinutesBrt: getNowMinutesBrt(),
      eventsToday,
      pendingInvoices,
      urgentEmails,
      overdueReviewsCount: Array.isArray(reviewsRaw) ? reviewsRaw.length : 0,
    });

    const snapshot = {
      ...rawSnapshot,
      needsAttention: rawSnapshot.needsAttention.filter(
        (r) => !shouldSuppressRecommendation(r.id, r.category, r.priority, rejections, nowDate),
      ),
      canDefer: rawSnapshot.canDefer.filter(
        (r) => !shouldSuppressRecommendation(r.id, r.category, r.priority, rejections, nowDate),
      ),
    };

    return {
      ok: true,
      ownerScoped: true,
      snapshot,
      suppressedRejectionsLoaded: rejections.length,
      cacheStats: briefCache.getStats(),
    };
  });

  return NextResponse.json(payload, { headers: NO_STORE });
}
