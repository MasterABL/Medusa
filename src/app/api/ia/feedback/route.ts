import { NextRequest, NextResponse } from 'next/server';
import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';
import { checkAtomicRateLimit } from '@/lib/security/rateLimit';
import { shieldSensitivePayload } from '@/lib/security/aiPrivacyShield';
import { ALLOWED_RAG_DOMAINS, type MedusaRagDomain, upsertMemoryChunk } from '@/lib/ai/medusaRag';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

function mapRouteToDomain(route?: string): MedusaRagDomain {
  const r = String(route || '').toLowerCase().trim();
  if (r === 'financas') return 'finance_rules';
  if (r === 'educacao') return 'education_adm';
  if (ALLOWED_RAG_DOMAINS.includes(r as MedusaRagDomain)) return r as MedusaRagDomain;
  return 'routine_preferences';
}

export async function GET(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const [feedbackRows, memoryRows] = await Promise.all([
    sbRest<Array<{ id: string; rating: string; domain: string; correction_note: string | null; promoted_to_memory: boolean; created_at: string }>>(
      `medusa_ai_feedback?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&order=created_at.desc&select=id,rating,domain,correction_note,promoted_to_memory,created_at&limit=50`,
    ).catch(() => []),
    sbRest<Array<{ id: string; domain: string }>>(
      `medusa_ai_memory_chunks?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&select=id,domain&limit=200`,
    ).catch(() => []),
  ]);

  const list = Array.isArray(feedbackRows) ? feedbackRows : [];
  const chunks = Array.isArray(memoryRows) ? memoryRows : [];
  const upCount = list.filter((f) => f.rating === 'up').length;
  const downCount = list.filter((f) => f.rating === 'down').length;
  const learnedCount = list.filter((f) => f.promoted_to_memory).length;

  return NextResponse.json(
    {
      ok: true,
      stats: {
        totalFeedback: list.length,
        upCount,
        downCount,
        learnedCount,
        memoryChunksCount: chunks.length,
      },
      recent: list.slice(0, 10),
    },
    { headers: NO_STORE },
  );
}

export async function POST(req: NextRequest) {
  const auth = await requireOwnerSession(req, { checkCsrf: true, checkDbVersion: true });
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status || 401, headers: NO_STORE });
  }

  const rl = await checkAtomicRateLimit(req, {
    scope: 'medusa_ia_feedback',
    windowSeconds: 60,
    maxHits: 20,
    globalMaxHits: 120,
    globalWindowSeconds: 3600,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: rl.error },
      { status: rl.status, headers: { 'Retry-After': String(rl.retryAfter), ...NO_STORE } },
    );
  }

  try {
    const body = (await req.json()) as {
      rating?: 'up' | 'down';
      activeRoute?: string;
      userPrompt?: string;
      aiResponse?: string;
      correctionNote?: string;
      provider?: string;
      model?: string;
    };

    const rating = body.rating === 'up' || body.rating === 'down' ? body.rating : null;
    if (!rating) {
      return NextResponse.json({ ok: false, error: 'Avaliação inválida.' }, { status: 400, headers: NO_STORE });
    }

    const domain = mapRouteToDomain(body.activeRoute);
    const safePrompt = shieldSensitivePayload(String(body.userPrompt || '').slice(0, 1200)).shieldedText;
    const safeResponse = shieldSensitivePayload(String(body.aiResponse || '').slice(0, 2400)).shieldedText;
    const rawNote = String(body.correctionNote || '').trim().slice(0, 800);
    const safeNote = rawNote ? shieldSensitivePayload(rawNote).shieldedText : null;

    let promoted = false;
    let memoryReason: string | undefined;

    // Loop de aprendizado contínuo: quando o Abimael ensina uma correção (>= 8 chars),
    // promove automaticamente para a memória vetorial (pgvector) já blindada!
    if (rating === 'down' && rawNote.length >= 8) {
      const sourceKey = `feedback:${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const upsertRes = await upsertMemoryChunk({
        domain,
        sourceKey,
        title: `Preferência ensinada pelo Abimael (${domain})`,
        content: `Quando perguntarem algo como "${safePrompt.slice(0, 180)}", siga esta correção do Abimael: ${rawNote}`,
        metadata: { source: 'user_feedback', rating },
      });
      promoted = upsertRes.ok;
      memoryReason = upsertRes.reason;
    }

    await sbRest('medusa_ai_feedback', {
      method: 'POST',
      prefer: 'return=minimal',
      body: {
        owner_key: FINANCE_OWNER_KEY,
        domain,
        rating,
        user_prompt: safePrompt || '(sem pergunta)',
        ai_response: safeResponse || '(sem resposta)',
        correction_note: safeNote,
        provider: body.provider ? String(body.provider).slice(0, 60) : null,
        model: body.model ? String(body.model).slice(0, 80) : null,
        promoted_to_memory: promoted,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        rating,
        promotedToMemory: promoted,
        message: promoted
          ? 'Aprendido! Já salvei essa correção na memória da Medusa.'
          : memoryReason
            ? `Feedback salvo (${memoryReason}).`
            : rating === 'up'
              ? 'Salvo no treino ✓'
              : 'Feedback registrado ✓',
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Não foi possível salvar o feedback.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
