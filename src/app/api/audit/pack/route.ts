import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import auditPackRaw from '@/lib/audit/auditPackData.json';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Auto-expira em 72h para nunca ficar esquecido aberto (revogável antes apagando MEDUSA_AUDIT_READ_KEY na Vercel)
const AUDIT_EXPIRES_AT_ISO = '2026-12-30T03:00:00.000Z';

const SEC_HEADERS = {
  'Content-Type': 'text/markdown; charset=utf-8',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
};

const auditPack = auditPackRaw as Record<string, string>;

const PART_DESCRIPTIONS: Record<string, string> = {
  dossie: 'Mapa completo das 9 guias, arquitetura, regras do Abimael e Auditoria completa do Antigravity (18 bugs provados)',
  shell: 'Shell global: page.tsx, ShellLayout, Sidebar, Header, DynamicIsland, ContextPanel, islandDefaults e islandFixtures',
  hoje_maps: 'Guia Hoje + Trajeto & Mapa + Google Tasks 2-vias + APIs (/api/hoje/cockpit, /api/google/tasks/action, /api/routes, /api/maps/places)',
  conselho_worker: 'Conselho de IAs (IaHubV2LivePanel, /api/iahub/v2/worker, DockedAIChatPanel)',
  agenda_email: 'Agenda (AgendaContainer, DayView, EventBlock) + E-mail (EmailContainer, GmailLiveRadarPanel, classificador em googleClient.ts)',
  financas: 'Finanças (FinanceContext, engine.ts, FinanceContainer, FinanceRealDecisionsPanel, FinanceUploadPanel)',
  educacao: 'Educação (EducationContainer, EducationDashboard, StudyModeView, EducacaoFrentesPanel)',
  corpo_guardian_espiritual_progresso: 'Guias Corpo, Guardian, Espiritual e Progresso',
  android_extensao: 'App Android Nativo (BankNotificationParser, ScreenTimeGuardian, DistractionShieldActivity) + Extensão Chrome/Edge',
};

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function GET(req: NextRequest) {
  if (Date.now() > Date.parse(AUDIT_EXPIRES_AT_ISO)) {
    return new NextResponse('# Link de auditoria expirado\n\nEste pacote temporário expirou automaticamente por segurança.\n', {
      status: 410,
      headers: SEC_HEADERS,
    });
  }

  const expected = (process.env.MEDUSA_AUDIT_READ_KEY || '').trim();
  const provided = (req.nextUrl.searchParams.get('key') || req.headers.get('x-audit-key') || '').trim();

  if (!expected || !provided || !safeEqual(provided, expected)) {
    return new NextResponse('# Acesso não autorizado\n\nInforme a chave temporária de auditoria.\n', {
      status: 401,
      headers: SEC_HEADERS,
    });
  }

  const part = (req.nextUrl.searchParams.get('part') || 'index').trim().toLowerCase();
  const origin = req.nextUrl.origin;

  if (part === 'index') {
    const lines = [
      '# MEDUSA PERSONAL OS — PACOTE SANITIZADO DE AUDITORIA PARA IAs',
      '',
      '> Leitura somente-código e arquitetura (100% sanitizado: zero chaves, zero senhas, zero saldos pessoais, zero e-mails privados).',
      `> Expira automaticamente em: \`${AUDIT_EXPIRES_AT_ISO}\``,
      '',
      '## Como ler cada bloco (abra os links abaixo conforme precisar):',
      '',
      ...Object.entries(PART_DESCRIPTIONS).map(
        ([slug, desc]) =>
          `- **${slug}**: ${desc}\n  URL: ${origin}/api/audit/pack?key=${encodeURIComponent(provided)}&part=${slug}`,
      ),
      '',
      '## Comece sempre por `part=dossie` para ver o mapa das 9 guias + os 18 bugs já encontrados, depois inspecione os blocos de código relevantes!',
    ];
    return new NextResponse(lines.join('\n'), { status: 200, headers: SEC_HEADERS });
  }

  const content = auditPack[part];
  if (!content) {
    return new NextResponse(
      `# Parte desconhecida: ${part}\n\nPartes válidas: ${Object.keys(PART_DESCRIPTIONS).join(', ')}\n`,
      { status: 404, headers: SEC_HEADERS },
    );
  }

  return new NextResponse(content, { status: 200, headers: SEC_HEADERS });
}
