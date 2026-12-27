import { FINANCE_OWNER_KEY, sbRest } from '@/lib/finance/supabaseRest';
import { shieldSensitivePayload } from '@/lib/security/aiPrivacyShield';

export type MedusaRagDomain =
  | 'general'
  | 'routine_preferences'
  | 'finance_rules'
  | 'education_adm'
  | 'education_enem'
  | 'education_english';

export const ALLOWED_RAG_DOMAINS: readonly MedusaRagDomain[] = [
  'general',
  'routine_preferences',
  'finance_rules',
  'education_adm',
  'education_enem',
  'education_english',
] as const;

export const EMBEDDING_MODEL = 'gemini-embedding-001';
export const EMBEDDING_DIM = 768;

// Bloqueio rígido contra ingestão de segredos corporativos / fiscais sigilosos (TOPPAN / NF-e / senhas)
const RESTRICTED_WORK_RE =
  /\b(chave\s+de\s+acesso\s+nf-?e|danfe\s+confidencial|faturamento\s+interno\s+toppan|base\s+de\s+clientes\s+toppan|senha\s+do\s+erp|certificado\s+a1)\b|\b\d{44}\b/i;

export interface RagMemoryMatch {
  id: string;
  domain: MedusaRagDomain;
  source_key: string;
  title: string;
  content: string;
  similarity: number;
}

/**
 * Normalização L2 obrigatória para dimensões reduzidas (< 3072) do gemini-embedding-001
 * para que similaridade cosseno e produto interno no pgvector funcionem com máxima precisão.
 */
export function l2NormalizeVector(values: number[]): number[] {
  let sumSq = 0;
  for (let i = 0; i < values.length; i += 1) {
    const v = Number(values[i]) || 0;
    sumSq += v * v;
  }
  if (sumSq <= 0) return values.map(() => 0);
  const norm = Math.sqrt(sumSq);
  return values.map((v) => Math.round(((Number(v) || 0) / norm) * 1e6) / 1e6);
}

export function formatPgVectorLiteral(values: number[]): string {
  return `[${values.map((v) => (Number.isFinite(v) ? v : 0)).join(',')}]`;
}

export function getGeminiEmbeddingKey(): string {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.GEMIENI_API_KEY ||
    process.env.Gemini_API_Key ||
    ''
  ).trim();
}

export async function generateGeminiEmbedding(
  text: string,
  taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY',
): Promise<number[] | null> {
  const apiKey = getGeminiEmbeddingKey();
  if (!apiKey) return null;

  const cleaned = String(text || '').trim().slice(0, 6000);
  if (!cleaned) return null;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${EMBEDDING_MODEL}:embedContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: `models/${EMBEDDING_MODEL}`,
        content: { parts: [{ text: cleaned }] },
        taskType,
        outputDimensionality: EMBEDDING_DIM,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { embedding?: { values?: number[] } };
    const raw = data?.embedding?.values;
    if (!Array.isArray(raw) || raw.length !== EMBEDDING_DIM) return null;
    return l2NormalizeVector(raw);
  } catch {
    return null;
  }
}

/**
 * Isolamento rígido por domínio (Privilégio Mínimo + Quarentena Anti-Prompt-Injection):
 * - Em quarentena (anexo PDF/imagem ou e-mail externo): retorna [] (ZERO memória privada).
 * - Em Educação: nunca inclui `finance_rules`.
 * - Em Finanças: inclui `finance_rules` + preferências.
 * - Em Hoje / geral: inclui apenas preferências + domínio explicitamente mencionado na pergunta.
 */
export function resolveAllowedRagDomains(params: {
  activeRoute?: string;
  prompt: string;
  untrustedContent?: boolean;
}): MedusaRagDomain[] {
  if (params.untrustedContent) return [];

  const route = String(params.activeRoute || 'hoje').toLowerCase().trim();
  const prompt = String(params.prompt || '').toLowerCase();

  // Saudações curtas não precisam gastar consulta vetorial nem poluir o contexto
  if (/^(oi|ol[aá]|opa|salve|bom dia|boa tarde|boa noite|tudo bem\??|e a[ií]\??)[!.\s]*$/i.test(prompt.trim())) {
    return [];
  }

  const domains = new Set<MedusaRagDomain>(['routine_preferences', 'general']);

  const mentionsFinance =
    /\b(dinheiro|fatura|cart[aã]o|sal[aá]rio|gasto|d[ií]vida|banco|pix|picpay|nubank|inter|sobra|saldo|plano 2027|meta|virada|assinatura|juros|parcela)\b/i.test(
      prompt,
    );
  const mentionsAdm =
    /\b(adm|administra[çc][aã]o|produ[çc][aã]o|takt|layout|celular|posicional|funcional|estoque|demanda|psicologia|cruzeiro|faculdade|blackboard|aac)\b/i.test(
      prompt,
    );
  const mentionsEnem = /\b(enem|reda[çc][aã]o|simulado|vestibular|biologia|matem[aá]tica|f[ií]sica|qu[ií]mica|tri)\b/i.test(
    prompt,
  );
  const mentionsEnglish = /\b(ingl[eê]s|english|shadowing|cefr|vocabulary|phrasal|grammar|pron[uú]ncia)\b/i.test(prompt);

  if (route === 'educacao') {
    domains.add('education_adm');
    domains.add('education_enem');
    domains.add('education_english');
    // Em Educação, NUNCA carrega finance_rules a menos que o usuário mude explicitamente de assunto
    return Array.from(domains);
  }

  if (route === 'financas') {
    domains.add('finance_rules');
    return Array.from(domains);
  }

  if (mentionsFinance) domains.add('finance_rules');
  if (mentionsAdm) domains.add('education_adm');
  if (mentionsEnem) domains.add('education_enem');
  if (mentionsEnglish) domains.add('education_english');

  return Array.from(domains);
}

/**
 * Grava ou atualiza um bloco de memória semântica no Supabase pgvector,
 * sempre passando pelo Privacy Shield v2 ANTES de gerar o embedding e ANTES de persistir.
 */
export async function upsertMemoryChunk(input: {
  domain: MedusaRagDomain;
  sourceKey: string;
  title: string;
  content: string;
  metadata?: Record<string, unknown>;
}): Promise<{ ok: boolean; embedded: boolean; reason?: string }> {
  if (!ALLOWED_RAG_DOMAINS.includes(input.domain)) {
    return { ok: false, embedded: false, reason: 'Domínio não permitido na memória nuvem.' };
  }

  const rawCombined = `${input.title}\n${input.content}`;
  if (RESTRICTED_WORK_RE.test(rawCombined)) {
    return {
      ok: false,
      embedded: false,
      reason: 'Conteúdo bloqueado pela regra de sigilo corporativo/fiscal (TOPPAN/NF-e).',
    };
  }

  const shieldedTitle = shieldSensitivePayload(input.title).shieldedText.slice(0, 160);
  const shieldedContent = shieldSensitivePayload(input.content).shieldedText.slice(0, 2400);
  const embedding = await generateGeminiEmbedding(
    `${shieldedTitle}\n${shieldedContent}`,
    'RETRIEVAL_DOCUMENT',
  );

  await sbRest('medusa_ai_memory_chunks?on_conflict=owner_key,source_key', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: {
      owner_key: FINANCE_OWNER_KEY,
      domain: input.domain,
      source_key: input.sourceKey.slice(0, 120),
      title: shieldedTitle,
      content: shieldedContent,
      embedding: embedding ? formatPgVectorLiteral(embedding) : null,
      embedding_model: EMBEDDING_MODEL,
      metadata: input.metadata || {},
      updated_at: new Date().toISOString(),
    },
  });

  return { ok: true, embedded: Boolean(embedding) };
}

/**
 * Fallback leve por palavras-chave caso a API de embeddings oscile momentaneamente,
 * mantendo o isolamento estrito por `domains`.
 */
async function keywordFallbackRetrieve(
  domains: MedusaRagDomain[],
  prompt: string,
  topK: number,
): Promise<RagMemoryMatch[]> {
  if (domains.length === 0) return [];
  const inClause = domains.map((d) => encodeURIComponent(d)).join(',');
  const rows = await sbRest<
    Array<{ id: string; domain: MedusaRagDomain; source_key: string; title: string; content: string }>
  >(
    `medusa_ai_memory_chunks?owner_key=eq.${encodeURIComponent(FINANCE_OWNER_KEY)}&domain=in.(${inClause})&select=id,domain,source_key,title,content&limit=40`,
  ).catch(() => []);

  if (!Array.isArray(rows) || rows.length === 0) return [];
  const tokens = prompt
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);
  if (tokens.length === 0) return [];

  const scored = rows
    .map((r) => {
      const hay = `${r.title} ${r.content}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      let hits = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) hits += 1;
      }
      const similarity = Math.min(0.95, hits / Math.max(2, tokens.length));
      return { ...r, similarity };
    })
    .filter((x) => x.similarity >= 0.25)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK);

  return scored;
}

export async function retrieveRelevantMemory(params: {
  activeRoute?: string;
  prompt: string;
  untrustedContent?: boolean;
  topK?: number;
}): Promise<{ matches: RagMemoryMatch[]; domains: MedusaRagDomain[]; mode: 'vector' | 'keyword' | 'skipped' }> {
  const domains = resolveAllowedRagDomains(params);
  if (domains.length === 0) {
    return { matches: [], domains: [], mode: 'skipped' };
  }

  const topK = Math.max(1, Math.min(params.topK ?? 4, 6));
  const queryVec = await generateGeminiEmbedding(params.prompt, 'RETRIEVAL_QUERY');

  if (queryVec) {
    try {
      const matches = await sbRest<RagMemoryMatch[]>('rpc/match_medusa_ai_memory', {
        method: 'POST',
        body: {
          p_owner_key: FINANCE_OWNER_KEY,
          p_domains: domains,
          p_query_embedding: formatPgVectorLiteral(queryVec),
          p_match_count: topK,
          p_min_similarity: 0.48,
        },
      });
      if (Array.isArray(matches) && matches.length > 0) {
        return { matches, domains, mode: 'vector' };
      }
    } catch {
      // Cai para fallback leve por palavras-chave sem derrubar o chat
    }
  }

  const kw = await keywordFallbackRetrieve(domains, params.prompt, topK);
  return { matches: kw, domains, mode: kw.length > 0 ? 'keyword' : 'skipped' };
}

export function formatRagContextBlock(matches: RagMemoryMatch[]): string {
  if (!Array.isArray(matches) || matches.length === 0) return '';
  const lines = matches.map(
    (m, i) => `${i + 1}. [${m.title}]: ${m.content.replace(/\s+/g, ' ').trim()}`,
  );
  return `[Memória Pessoal do Medusa — regras e conhecimentos verificados relevantes a esta pergunta]:\n${lines.join('\n')}`;
}
