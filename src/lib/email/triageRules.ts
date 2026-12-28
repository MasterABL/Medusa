/**
 * Regras determinísticas, contextuais e auditáveis de triagem de e-mails do Medusa.
 *
 * Garantias:
 * - Notas fiscais (NF-e / NFS-e / DANFE / cupom fiscal) NUNCA vão para arquivar genérico:
 *   vão para a pasta 'Financeiro/Notas Fiscais'.
 * - Mensagens de Natal, Ano Novo, Boas Festas e felicitações NUNCA entram como 'Precisa de ação'.
 * - Spams, promoções e alertas de vagas de emprego NUNCA entram como 'Urgente'.
 * - Classificação contextual de urgência: evita falsos positivos por palavras isoladas
 *   (ex.: "à prova d'água", "Revista Exame", "consulta pública", "Inter de Milão").
 * - Suporta sobrescrita explícita pelo proprietário (armazena apenas { bucket, updatedAt } por ID opaco).
 */

export interface TriageEmailInput {
  id?: string;
  from: string;
  subject: string;
  snippet: string;
}

export type PriorityBucket = 'urgente' | 'acao' | 'notas_fiscais' | 'arquivar' | 'excluir';

export type ArchiveFolder =
  | 'Conselho & Medusa'
  | 'Códigos de Segurança'
  | 'Felicitações & Avisos'
  | 'Pedidos & Entregas'
  | 'Notificações & Contas'
  | 'Informativos Gerais';

export interface EmailTriageDecision {
  bucket: PriorityBucket;
  isSecurityCode: boolean;
  targetFolder: string | null;
  archiveFolder: ArchiveFolder | null;
  reason: string;
  overriddenByOwner?: boolean;
}

export interface EmailClassificationOverride {
  bucket: PriorityBucket;
  updatedAt: string;
}

export type EmailClassificationOverridesMap = Record<string, EmailClassificationOverride>;

export const EMAIL_TRIAGE_OVERRIDES_KEY = 'medusa_email_triage_overrides_v1';

const SECURITY_CODE_RE =
  /(security code|verification code|c[óo]digo de verifica|c[óo]digo de seguran|one-time|otp|2fa|sign-?in code|vercel.*code|openai.*code)/i;

const INVOICE_RE =
  /(nota fiscal|nf-?e\b|nfs-?e\b|danfe|cupom fiscal|recibo fiscal|xml da nota|emiss[ãa]o de nota|nota carioca|nota paulista|nota fiscal eletr[ôo]nica)/i;

const HOLIDAY_GREETING_RE =
  /(feliz natal|boas festas|feliz ano novo|pr[óo]spero ano novo|feliz p[áa]scoa|merry christmas|happy new year|happy holidays|felicita[çc][õo]es|desejamos (?:a voc[êe]|um) (?:feliz|ótimo|excelente)|celebre o natal|magia do natal)/i;

const JOB_SPAM_RE =
  /(vagas? recomendadas|novas? vagas?|vagas? abertas?|vagas? compat[íi]veis|alerta de vagas?|oportunidades? de emprego|vaga para |vaga de |gupy|catho|infojobs|indeed|glassdoor|solides|kenoby|pandape|trampos|vagas\.com|jobalerts|linkedin.*(?:vaga|alert|job|oportunidade)|processo seletivo.*(?:aberto|inscreva|candidat)|candidate-se)/i;

const PROMO_SPAM_RE =
  /(pinterest|chess\.com|prime video|promo[çc][ãa]o|oferta imperd[íi]vel|\boferta\b|desconto|\bcupom\b|black friday|liquida[çc][ãa]o|frete gr[áa]tis|unsubscribe|descadastrar|cancelar inscri[çc][ãa]o|newsletter|\d{1,2}%\s*off|aproveite agora|s[óo] hoje)/i;

// Expressões conhecidas que causam falso positivo se avaliadas por palavra isolada
const FALSE_POSITIVE_GUARD_RE =
  /(?:[àa]\s+prova\s+d['’]?[áa]gua|prova\s+de\s+conceito|prova\s+social|revista\s+exame|exame\.com|exame\s+de\s+consci[êe]ncia|consulta\s+p[úu]blica|consulte\s+(?:nossos|o\s+regulamento|as\s+condi[çc][õo]es)|inter\s+de\s+mil[ãa]o|inter\s+milan|inter-regional|rh\s+tech)/i;

// Sinais contextuais de urgência real (remetente institucional ou frase contextual, nunca palavra isolada solta)
const URGENT_HEALTH_RE =
  /(?:sobam|unimed|fleury|dasa|lavoisier|sus|pronto-socorro|cl[íi]nica|hospital|resultado\s+de\s+exame|exame\s+(?:agendado|marcado|pronto|dispon[íi]vel|de\s+sangue|t[óo]rax)|laudo\s+(?:m[eé]dico|dispon[íi]vel|pronto)|consulta\s+(?:m[eé]dica|agendada|marcada|confirmada|amanh[ãa]|hoje)|receita\s+m[eé]dica|telemedicina)/i;

const URGENT_WORK_RE =
  /(?:toppan|inapel|\bciee\b|holerite|contracheque|efetiva[çc][ãa]o|contrato\s+de\s+est[áa]gio|termo\s+de\s+est[áa]gio|departamento\s+pessoal|recursos\s+humanos|rh\s*@(?:toppan|inapel)|(?:toppan|inapel).*\brh\b|\brh\b.*(?:holerite|ponto|f[ée]rias|documento|contrato|assinatura|admiss[ãa]o|aviso))/i;

const URGENT_ACADEMIC_RE =
  /(?:cruzeiro\s+do\s+sul|\bunicid\b|blackboard|prova\s+(?:a1|a2|regimental|final|bimestral|online|agendada|marcada|dispon[íi]vel)|prazo\s+de\s+(?:entrega|matr[íi]cula|rematr[íi]cula|inscri[çc][ãa]o)|rematr[íi]cula|matr[íi]cula\s+(?:aberta|pendente|vence|prazo))/i;

const URGENT_DEADLINE_RE =
  /(?:prazo\s+(?:final|encerra|vence).*(?:hoje|amanh[ãa]|48h|24h)|\[decisao-humana\]|vencimento\s+(?:hoje|amanh[ãa])|fatura\s+(?:vencida|em\s+atraso)|aviso\s+de\s+atraso|bloqueio\s+iminente)/i;

// Financeiro contextual: evita que "inter" isolado em esportes/notícias vire ação financeira
const FINANCE_ACTION_RE =
  /(?:\bbanco\s+inter\b|inter\.co|@inter\.co|nubank|@nubank|picpay|@picpay|\bfatura\b|\bboleto\b|vencimento\s+da\s+fatura|\bpix\s+(?:recebido|enviado|agendado|realizado)|comprovante\s+de\s+(?:pagamento|transfer[êe]ncia|pix)|cobran[çc]a\s+(?:em\s+aberto|pendente|gerada)|cart[ãa]o\s+de\s+cr[ée]dito)/i;

const ORDER_DELIVERY_RE =
  /(pedido|rastreio|rastreamento|entrega|correios|mercado livre|amazon|shopee|magalu|kabum|transportadora|em tr[âa]nsito|saiu para entrega)/i;

const ACCOUNT_NOTICE_RE =
  /(termos de uso|pol[íi]tica de privacidade|atualiza[çc][ãa]o de conta|novo acesso|login detectado|notifica[çc][ãa]o|confirma[çc][ãa]o de cadastro|bem-vindo)/i;

export function isSecurityCodeEmail(em: TriageEmailInput): boolean {
  const hay = `${em.from} ${em.subject} ${em.snippet}`;
  return SECURITY_CODE_RE.test(hay);
}

export function maskSecurityCodeText(text: string, isSec: boolean): string {
  if (!isSec) return text;
  return text.replace(/\b\d{4,8}\b/g, '[código oculto]');
}

export function loadEmailTriageOverrides(
  storage?: Pick<Storage, 'getItem'> | null,
): EmailClassificationOverridesMap {
  const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  if (!target) return {};
  try {
    const raw = target.getItem(EMAIL_TRIAGE_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: EmailClassificationOverridesMap = {};
    for (const [id, val] of Object.entries(parsed)) {
      if (val && typeof val === 'object') {
        const b = (val as { bucket?: unknown }).bucket;
        if (b === 'urgente' || b === 'acao' || b === 'notas_fiscais' || b === 'arquivar' || b === 'excluir') {
          clean[id] = {
            bucket: b,
            updatedAt:
              typeof (val as { updatedAt?: unknown }).updatedAt === 'string'
                ? String((val as { updatedAt?: string }).updatedAt)
                : new Date().toISOString(),
          };
        }
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveEmailTriageOverride(
  emailId: string,
  bucket: PriorityBucket | null,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): EmailClassificationOverridesMap {
  const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
  const current = loadEmailTriageOverrides(target);
  if (!bucket) {
    delete current[emailId];
  } else {
    current[emailId] = { bucket, updatedAt: new Date().toISOString() };
  }
  try {
    target?.setItem(EMAIL_TRIAGE_OVERRIDES_KEY, JSON.stringify(current));
  } catch {}
  return current;
}

export function classifyEmailTriage(em: TriageEmailInput): EmailTriageDecision {
  const subjectLower = (em.subject || '').toLowerCase();
  const hay = `${em.from} ${em.subject} ${em.snippet}`.toLowerCase();
  // Remove expressões idiomáticas conhecidas de falso positivo antes de checar urgência/finanças
  const sanitizedHay = hay.replace(FALSE_POSITIVE_GUARD_RE, ' ');

  // 1. Mensagens internas [IA-HUB]
  if (/\[ia-?hub\]/.test(subjectLower) || /ia-hub\s*2\.?1/.test(subjectLower)) {
    return {
      bucket: 'arquivar',
      isSecurityCode: false,
      targetFolder: 'Medusa/Conselho',
      archiveFolder: 'Conselho & Medusa',
      reason: 'Registro do Conselho — já disponível na aba Conselho.',
    };
  }

  // 2. Códigos de segurança / OTP (sempre ocultados, nunca IA)
  if (isSecurityCodeEmail(em)) {
    return {
      bucket: 'arquivar',
      isSecurityCode: true,
      targetFolder: 'Segurança/Códigos',
      archiveFolder: 'Códigos de Segurança',
      reason: 'Código de segurança ocultado por privacidade — seguro para arquivar.',
    };
  }

  // 3. Notas Fiscais -> pasta Financeiro/Notas Fiscais (NUNCA arquivar!)
  if (INVOICE_RE.test(hay)) {
    return {
      bucket: 'notas_fiscais',
      isSecurityCode: false,
      targetFolder: 'Financeiro/Notas Fiscais',
      archiveFolder: null,
      reason: 'Nota fiscal identificada — mover para Financeiro/Notas Fiscais em vez de arquivar.',
    };
  }

  // 4. Felicitações (Natal, Ano Novo, Boas Festas) -> arquivar em Felicitações & Avisos
  if (HOLIDAY_GREETING_RE.test(hay)) {
    return {
      bucket: 'arquivar',
      isSecurityCode: false,
      targetFolder: 'Arquivo/Felicitações',
      archiveFolder: 'Felicitações & Avisos',
      reason: 'Mensagem comemorativa / felicitação — não exige ação.',
    };
  }

  // 5. Alertas de vagas de emprego e promoções/spams -> excluir (NUNCA Urgente!)
  if (JOB_SPAM_RE.test(hay)) {
    return {
      bucket: 'excluir',
      isSecurityCode: false,
      targetFolder: null,
      archiveFolder: null,
      reason: 'Alerta de vaga / recrutamento automático — não é urgente.',
    };
  }

  if (PROMO_SPAM_RE.test(hay)) {
    return {
      bucket: 'excluir',
      isSecurityCode: false,
      targetFolder: null,
      archiveFolder: null,
      reason: 'Padrão promocional ou newsletter — seguro para descartar.',
    };
  }

  // 6. Urgente contextual real (Saúde, TOPPAN/CIEE/RH, Faculdade, prazos críticos)
  if (URGENT_HEALTH_RE.test(sanitizedHay)) {
    return {
      bucket: 'urgente',
      isSecurityCode: false,
      targetFolder: null,
      archiveFolder: null,
      reason: 'Envolve saúde, exame ou consulta médica.',
    };
  }
  if (URGENT_WORK_RE.test(sanitizedHay)) {
    return {
      bucket: 'urgente',
      isSecurityCode: false,
      targetFolder: null,
      archiveFolder: null,
      reason: 'Assunto direto de trabalho (TOPPAN/Inapel/CIEE/RH).',
    };
  }
  if (URGENT_ACADEMIC_RE.test(sanitizedHay)) {
    return {
      bucket: 'urgente',
      isSecurityCode: false,
      targetFolder: null,
      archiveFolder: null,
      reason: 'Prazo ou aviso acadêmico da faculdade.',
    };
  }
  if (URGENT_DEADLINE_RE.test(sanitizedHay)) {
    return {
      bucket: 'urgente',
      isSecurityCode: false,
      targetFolder: null,
      archiveFolder: null,
      reason: 'Contém prazo crítico ou decisão prioritária.',
    };
  }

  // 7. Precisa de ação (Financeiro contextual real — faturas, boletos, comprovantes)
  if (FINANCE_ACTION_RE.test(sanitizedHay)) {
    return {
      bucket: 'acao',
      isSecurityCode: false,
      targetFolder: 'Financeiro',
      archiveFolder: null,
      reason: 'Movimentação bancária ou fatura para conferir em Finanças.',
    };
  }

  // 8. Candidatas a arquivar separadas por assunto
  if (ORDER_DELIVERY_RE.test(hay)) {
    return {
      bucket: 'arquivar',
      isSecurityCode: false,
      targetFolder: 'Arquivo/Pedidos',
      archiveFolder: 'Pedidos & Entregas',
      reason: 'Atualização de compra ou entrega — organizar em Pedidos & Entregas.',
    };
  }

  if (ACCOUNT_NOTICE_RE.test(hay)) {
    return {
      bucket: 'arquivar',
      isSecurityCode: false,
      targetFolder: 'Arquivo/Notificações',
      archiveFolder: 'Notificações & Contas',
      reason: 'Aviso automático de conta/serviço — organizar em Notificações & Contas.',
    };
  }

  return {
    bucket: 'arquivar',
    isSecurityCode: false,
    targetFolder: 'Arquivo/Informativos',
    archiveFolder: 'Informativos Gerais',
    reason: 'Informativo geral — seguro para arquivar.',
  };
}

export function classifyEmailWithOverride(
  em: TriageEmailInput,
  overrides?: EmailClassificationOverridesMap,
): EmailTriageDecision {
  const base = classifyEmailTriage(em);
  const override = em.id && overrides ? overrides[em.id] : undefined;
  if (!override) return base;
  return {
    ...base,
    bucket: override.bucket,
    targetFolder:
      override.bucket === 'notas_fiscais'
        ? 'Financeiro/Notas Fiscais'
        : override.bucket === 'acao'
          ? 'Financeiro'
          : override.bucket === 'arquivar'
            ? base.targetFolder ?? 'Arquivo/Informativos'
            : null,
    archiveFolder: override.bucket === 'arquivar' ? base.archiveFolder ?? 'Informativos Gerais' : null,
    reason: 'Classificação ajustada manualmente por você.',
    overriddenByOwner: true,
  };
}

export interface EmailSyncSummarySnapshot {
  status: 'unknown' | 'loading' | 'connected' | 'disconnected' | 'unavailable';
  total: number;
  countsByBucket: Record<PriorityBucket, number>;
  updatedAt: string | null;
  sourceLabel: string | null;
}

export function summarizeTriagedEmails(
  emails: TriageEmailInput[],
  overrides?: EmailClassificationOverridesMap,
): Record<PriorityBucket, number> {
  const counts: Record<PriorityBucket, number> = {
    urgente: 0,
    acao: 0,
    notas_fiscais: 0,
    arquivar: 0,
    excluir: 0,
  };
  for (const em of emails) {
    const decision = classifyEmailWithOverride(em, overrides);
    counts[decision.bucket] += 1;
  }
  return counts;
}

let latestEmailSyncSnapshot: EmailSyncSummarySnapshot = {
  status: 'unknown',
  total: 0,
  countsByBucket: { urgente: 0, acao: 0, notas_fiscais: 0, arquivar: 0, excluir: 0 },
  updatedAt: null,
  sourceLabel: null,
};

const EMAIL_SYNC_EVENT = 'medusa:email-sync-summary-updated';

export function publishEmailSyncSnapshot(snapshot: EmailSyncSummarySnapshot): void {
  latestEmailSyncSnapshot = snapshot;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EMAIL_SYNC_EVENT, { detail: snapshot }));
  }
}

export function getLatestEmailSyncSnapshot(): EmailSyncSummarySnapshot {
  return latestEmailSyncSnapshot;
}

export function subscribeEmailSyncSnapshot(
  listener: (snapshot: EmailSyncSummarySnapshot) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (ev: Event) => {
    const detail = (ev as CustomEvent<EmailSyncSummarySnapshot>).detail;
    if (detail) listener(detail);
  };
  window.addEventListener(EMAIL_SYNC_EVENT, handler);
  return () => window.removeEventListener(EMAIL_SYNC_EVENT, handler);
}
