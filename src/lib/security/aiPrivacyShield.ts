/**
 * Medusa AI Privacy Shield v2 (Frente 1 — Segurança sem perda de capacidade):
 * 1) Camada Hard-Block (irreversível -> [BLOQUEADO_SEGURANCA], nunca entra no vault):
 *    chaves/tokens de API, JWT, Bearer, códigos OTP/2FA, chaves NF-e (44 dígitos)
 *    e termos residenciais/corporativos sigilosos.
 * 2) Camada Pseudonimização Reversível (entra no vault e volta no unshieldText):
 *    CPF (com ou sem pontuação junto a rótulo), CNPJ, CEP, cartões, conta/agência,
 *    telefone, e-mail, endereço completo, RG/CNS/carteirinha médica, RA/matrícula,
 *    nome completo e nome da mãe.
 * 3) Egress Filter (sanitizeModelOutput): bloqueia qualquer vazamento acidental de
 *    segredos/tokens antes da resposta chegar ao navegador.
 *
 * Mantém 100% intactos: valores em R$, datas, nomes de bancos, exames laboratoriais,
 * sintomas, medicações e dosagens — preservando capacidade analítica total.
 */

export interface PrivacyShieldResult {
  shieldedText: string;
  vault: Map<string, string>;
  redactedCount: number;
  categories: string[];
  containsSensitiveDomain: boolean;
}

export const HARD_BLOCK_PLACEHOLDER = '[BLOQUEADO_SEGURANCA]';

const SENSITIVE_DOMAIN_RE =
  /\b(fatura|extrato|saldo|sal[aá]rio|banco|nubank|inter|picpay|cpf|cnpj|pix|exame|laudo|hemograma|colesterol|glicemia|tsh|m[eé]dico|rem[eé]dio|dosagem|sintoma|receita|prontu[aá]rio|press[aã]o|diagn[oó]stico)\b/i;

interface HardBlockRule {
  category: string;
  pattern: RegExp;
}

interface RedactionRule {
  category: string;
  prefix: string;
  pattern: RegExp;
}

const HARD_BLOCK_RULES: HardBlockRule[] = [
  {
    category: 'secret_jwt',
    pattern: /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
  },
  {
    category: 'secret_bearer',
    pattern: /\bBearer\s+[A-Za-z0-9._-]{16,}\b/gi,
  },
  {
    category: 'secret_api_key',
    pattern: /\b(?:AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9_-]{16,}|gsk_[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|medusa_and_[A-Za-z0-9_-]{12,}|sb_secret_[A-Za-z0-9_-]{12,}|sbp_[A-Za-z0-9]{16,})\b/g,
  },
  {
    category: 'otp_2fa',
    pattern: /\b(?:c[oó]digo|token|otp|pin)(?:\s+(?:de\s+)?(?:seguran[çc]a|verifica[çc][aã]o|acesso|confirma[çc][aã]o|2fa))?(?:\s+[eé])?\s*[:#=\-]?\s*\d{4,8}\b/gi,
  },
  {
    category: 'nfe_key',
    pattern: /\b\d{44}\b/g,
  },
  {
    category: 'residential_neighborhood',
    pattern: /\bParque\s+Residencial\s+Jundia[ií](?=$|[^A-Za-zÀ-Úà-ú0-9_])/gi,
  },
];

const REDACTION_RULES: RedactionRule[] = [
  {
    category: 'cpf',
    prefix: 'CPF',
    pattern: /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|\b(?:cpf(?:\s*(?:n[º°.]?|:|-|do\s+titular))?\s*)\d{11}\b/gi,
  },
  {
    category: 'cnpj',
    prefix: 'CNPJ',
    pattern: /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g,
  },
  {
    category: 'cep',
    prefix: 'CEP',
    pattern: /\b\d{5}-\d{3}\b/g,
  },
  {
    category: 'card_number',
    prefix: 'CARTAO',
    pattern: /\b(?:\d{4}[\s-]){3}\d{4}\b/g,
  },
  {
    category: 'bank_account',
    prefix: 'CONTA',
    pattern: /\b(?:ag[êe]ncia|ag\.?)\s*[:#]?\s*\d{3,5}(?:-\d)?[\s,;/]+(?:conta|c\/c|cc)\s*[:#]?\s*\d{4,12}(?:-[\dxX])?\b/gi,
  },
  {
    category: 'medical_id',
    prefix: 'DOC_MEDICO',
    pattern: /\b(?:cns|carteirinha|prontu[aá]rio|crm|rg)\s*[:#nº.]*\s*[\d.\-]{6,18}\b/gi,
  },
  {
    category: 'academic_id',
    prefix: 'MATRICULA',
    pattern: /\b(?:r\.?a\.?|matr[ií]cula|rgm)(?:\s*n[º°.]?)?\s*[:#=\-]?\s*(?=[A-Za-z0-9.\-]*\d{4})[A-Za-z0-9.\-]{5,18}\b/gi,
  },
  {
    category: 'email',
    prefix: 'EMAIL',
    pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    category: 'phone',
    prefix: 'TELEFONE',
    pattern: /(?:\+?55\s?)?\(?\d{2}\)?\s?9\d{4}[-\s]?\d{4}\b/g,
  },
  {
    category: 'street_address',
    prefix: 'ENDERECO',
    pattern: /\b(?:Rua|R\.|Avenida|Av\.|Alameda|Travessa|Estrada)\s+[A-ZÀ-Úa-zà-ú0-9\s]{4,55}(?:,\s*(?:n[º°.]?\s*)?\d{1,5})?/gi,
  },
  {
    category: 'full_name',
    prefix: 'TITULAR',
    pattern: /\bAbimael\s+Balbino(?:\s+[A-ZÀ-Úa-zà-ú]+)?(?=$|[^A-Za-zÀ-Úà-ú0-9_])/gi,
  },
  {
    category: 'family_name',
    prefix: 'FAMILIAR',
    pattern: /\bMaria\s+das\s+Dores(?:\s+[A-ZÀ-Úa-zà-ú]+){0,3}(?=$|[^A-Za-zÀ-Úà-ú0-9_])/gi,
  },
];

export function detectSensitiveDomain(text: string): boolean {
  return SENSITIVE_DOMAIN_RE.test(text || '');
}

export function shieldSensitivePayload(
  text: string,
  existingVault?: Map<string, string>,
): PrivacyShieldResult {
  const vault = existingVault || new Map<string, string>();
  const reverseLookup = new Map<string, string>();
  vault.forEach((orig, token) => reverseLookup.set(orig.toLowerCase(), token));

  const counters = new Map<string, number>();
  vault.forEach((_orig, token) => {
    const m = token.match(/^\[([A-Z_]+)_(\d+)\]$/);
    if (m) {
      counters.set(m[1], Math.max(counters.get(m[1]) || 0, Number(m[2])));
    }
  });

  const categories = new Set<string>();
  let redactedCount = 0;
  let output = String(text || '');

  // 1. Camada Hard-Block: substituição permanente — NUNCA entra no vault nem é restaurada
  for (const rule of HARD_BLOCK_RULES) {
    output = output.replace(rule.pattern, (match) => {
      if (!match.trim()) return match;
      categories.add(rule.category);
      redactedCount += 1;
      return HARD_BLOCK_PLACEHOLDER;
    });
  }

  // 2. Camada Pseudonimização Reversível
  for (const rule of REDACTION_RULES) {
    output = output.replace(rule.pattern, (match) => {
      const trimmed = match.trim();
      if (!trimmed) return match;
      const key = trimmed.toLowerCase();
      let token = reverseLookup.get(key);
      if (!token) {
        const nextIdx = (counters.get(rule.prefix) || 0) + 1;
        counters.set(rule.prefix, nextIdx);
        token = `[${rule.prefix}_${nextIdx}]`;
        vault.set(token, trimmed);
        reverseLookup.set(key, token);
      }
      categories.add(rule.category);
      redactedCount += 1;
      return token;
    });
  }

  return {
    shieldedText: output,
    vault,
    redactedCount,
    categories: Array.from(categories),
    containsSensitiveDomain: detectSensitiveDomain(text),
  };
}

export function unshieldText(text: string, vault: Map<string, string>): string {
  if (!text || vault.size === 0) return text;
  let restored = text;
  vault.forEach((original, token) => {
    restored = restored.split(token).join(original);
  });
  return restored;
}

/**
 * Egress filter final: remove qualquer vazamento acidental de chaves, tokens, JWT,
 * OTP/2FA, chaves NF-e ou endereço residencial sensível antes de devolver ao browser.
 */
export function sanitizeModelOutput(text: string): string {
  let out = String(text || '');
  if (!out) return out;
  for (const rule of HARD_BLOCK_RULES) {
    out = out.replace(rule.pattern, HARD_BLOCK_PLACEHOLDER);
  }
  return out;
}
