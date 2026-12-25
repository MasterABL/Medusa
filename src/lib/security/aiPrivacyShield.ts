/**
 * Medusa AI Privacy Shield (Frente 1 — Segurança sem perda de capacidade):
 * Pseudonimiza dados pessoais identificáveis (CPF, CNPJ, cartões, conta/agência,
 * telefone, e-mail, endereço completo, RG/CNS/carteirinha médica e nome completo)
 * ANTES de enviar para provedores externos de IA (Groq, Gemini Free, OpenRouter, Workers AI).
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

const SENSITIVE_DOMAIN_RE =
  /\b(fatura|extrato|saldo|sal[aá]rio|banco|nubank|inter|picpay|cpf|cnpj|pix|exame|laudo|hemograma|colesterol|glicemia|tsh|m[eé]dico|rem[eé]dio|dosagem|sintoma|receita|prontu[aá]rio|press[aã]o|diagn[oó]stico)\b/i;

interface RedactionRule {
  category: string;
  prefix: string;
  pattern: RegExp;
}

const REDACTION_RULES: RedactionRule[] = [
  {
    category: 'cpf',
    prefix: 'CPF',
    pattern: /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|\b(?:cpf[\s:.-]*)\d{11}\b/gi,
  },
  {
    category: 'cnpj',
    prefix: 'CNPJ',
    pattern: /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g,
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
    pattern: /\bAbimael\s+Balbino(?:\s+[A-ZÀ-Úa-zà-ú]+)?\b/gi,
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
