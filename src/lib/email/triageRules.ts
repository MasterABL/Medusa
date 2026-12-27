/**
 * Regras determinísticas e auditáveis de triagem de e-mails do Medusa (Lote B · 27/12/2026).
 *
 * Garantias:
 * - Notas fiscais (NF-e / NFS-e / DANFE / cupom fiscal) NUNCA vão para arquivar genérico:
 *   vão para a pasta 'Financeiro/Notas Fiscais'.
 * - Mensagens de Natal, Ano Novo, Boas Festas e felicitações NUNCA entram como 'Precisa de ação'.
 * - Spams, promoções e alertas de vagas de emprego NUNCA entram como 'Urgente'.
 * - 'Candidatas a arquivar' são separadas em subpastas específicas por conteúdo.
 */

export interface TriageEmailInput {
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
}

const SECURITY_CODE_RE =
  /(security code|verification code|c[óo]digo de verifica|c[óo]digo de seguran|one-time|otp|2fa|sign-?in code|vercel.*code|openai.*code)/i;

const INVOICE_RE =
  /(nota fiscal|nf-?e\b|nfs-?e\b|danfe|cupom fiscal|recibo fiscal|xml da nota|emiss[ãa]o de nota|nota carioca|nota paulista|nota fiscal eletr[ôo]nica)/i;

const HOLIDAY_GREETING_RE =
  /(feliz natal|boas festas|feliz ano novo|pr[óo]spero ano novo|feliz p[áa]scoa|merry christmas|happy new year|happy holidays|felicita[çc][õo]es|desejamos (?:a voc[êe]|um) (?:feliz|ótimo|excelente)|celebre o natal|magia do natal)/i;

const JOB_SPAM_RE =
  /(vagas? recomendadas|novas? vagas?|alerta de vagas?|oportunidade de emprego|vaga para |vaga de |gupy|catho|infojobs|indeed|glassdoor|vagas\.com|linkedin.*(?:vaga|alert|job|oportunidade)|processo seletivo.*(?:aberto|inscreva|candidat))/i;

const PROMO_SPAM_RE =
  /(pinterest|chess\.com|prime video|promo[çc][ãa]o|oferta imperd[íi]vel|\boferta\b|desconto|\bcupom\b|black friday|liquida[çc][ãa]o|frete gr[áa]tis|unsubscribe|descadastrar|cancelar inscri[çc][ãa]o|newsletter|\d{1,2}%\s*off|aproveite agora|s[óo] hoje)/i;

const URGENT_RE =
  /(toppan|\brh\b|\bciee\b|cruzeiro do sul|\bunicid\b|sobam|m[eé]dico|laudo|exame|consulta|holerite|efetiva[çc][ãa]o|\bprova\b|matr[íi]cula|prazo.*(hoje|amanh[ãa]|48h)|\[decisao-humana\]|vencimento.*hoje|fatura.*vencida)/i;

const FINANCE_ACTION_RE =
  /(\bbanco inter\b|\binter\b|nubank|picpay|\bfatura\b|\bboleto\b|vencimento|\bpix\b|comprovante|cobran[çc]a|cart[ãa]o de cr[ée]dito)/i;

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

export function classifyEmailTriage(em: TriageEmailInput): EmailTriageDecision {
  const subjectLower = (em.subject || '').toLowerCase();
  const hay = `${em.from} ${em.subject} ${em.snippet}`.toLowerCase();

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
  // (Avaliado ANTES de bancos/urgente para "Feliz Natal do Nubank" nunca virar "Precisa de ação")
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

  // 6. Urgente real (Saúde, TOPPAN/CIEE/RH, Faculdade, prazos críticos)
  if (URGENT_RE.test(hay)) {
    let reason = 'Contém prazo crítico ou decisão prioritária.';
    if (/(sobam|m[eé]dico|laudo|exame|consulta)/.test(hay)) {
      reason = 'Envolve saúde, exame ou consulta médica.';
    } else if (/(toppan|\brh\b|\bciee\b|holerite|efetiva)/.test(hay)) {
      reason = 'Assunto direto de trabalho (TOPPAN/CIEE/RH).';
    } else if (/(cruzeiro do sul|unicid|\bprova\b|matr[íi]cula)/.test(hay)) {
      reason = 'Prazo ou aviso acadêmico da faculdade.';
    }
    return {
      bucket: 'urgente',
      isSecurityCode: false,
      targetFolder: null,
      archiveFolder: null,
      reason,
    };
  }

  // 7. Precisa de ação (Financeiro real — faturas, boletos, comprovantes)
  if (FINANCE_ACTION_RE.test(hay)) {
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
