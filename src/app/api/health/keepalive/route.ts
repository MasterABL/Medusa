import { NextRequest, NextResponse } from 'next/server';
import { sbRest } from '@/lib/finance/supabaseRest';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Keepalive leve (Frente 8 Infra): evita pausa automática do Supabase Free após 7 dias de inatividade.
 * Protegido por CRON_SECRET quando chamado externamente.
 */
export async function GET(req: NextRequest) {
  const cronSecret = (process.env.CRON_SECRET || '').trim();
  const authHeader = (req.headers.get('authorization') || '').trim();
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401 });
  }

  try {
    await sbRest('/rest/v1/finance_settings?select=owner_key&limit=1');
    return NextResponse.json({ ok: true, supabase: 'awake', ts: new Date().toISOString() });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'ping falhou' },
      { status: 500 },
    );
  }
}
