/**
 * Seeder idempotente da Memória Vetorial (Supabase pgvector + gemini-embedding-001 768d).
 * Popula a base inicial verificada do Abimael (ZERO PII, ZERO dados confidenciais TOPPAN/NF-e).
 * Uso: node scripts/seed-medusa-rag.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnvLocal();

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SERVICE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const GEMINI_KEY = (process.env.GEMINI_API_KEY || process.env.GEMIENI_API_KEY || process.env.Gemini_API_Key || '').trim();
const EMBEDDING_MODEL = 'gemini-embedding-001';
const EMBEDDING_DIM = 768;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('ERRO: NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY ausentes no .env.local.');
  process.exit(1);
}

function l2Normalize(values) {
  let sumSq = 0;
  for (const v of values) sumSq += v * v;
  const norm = Math.sqrt(sumSq) || 1;
  return values.map((v) => Math.round((v / norm) * 1e6) / 1e6);
}

async function embedText(text) {
  if (!GEMINI_KEY) return null;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${EMBEDDING_MODEL}:embedContent?key=${encodeURIComponent(GEMINI_KEY)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: `models/${EMBEDDING_MODEL}`,
      content: { parts: [{ text }] },
      taskType: 'RETRIEVAL_DOCUMENT',
      outputDimensionality: EMBEDDING_DIM,
    }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    console.warn(`Aviso embedding HTTP ${res.status}: ${txt.slice(0, 120)}`);
    return null;
  }
  const data = await res.json();
  const vals = data?.embedding?.values;
  if (!Array.isArray(vals) || vals.length !== EMBEDDING_DIM) return null;
  return l2Normalize(vals);
}

const CURATED_CHUNKS = [
  {
    domain: 'routine_preferences',
    source_key: 'prefs:tone-and-style',
    title: 'Tom de conversa e linguagem preferida',
    content:
      'Converse como um parceiro brasileiro direto, claro e humano — sem papo corporativo de robô e sem jogar sopa de siglas técnicas. Sempre explique o impacto prático (Antes vs. Depois) e seja 100% sincero quando uma ideia for frágil ou cara demais.',
  },
  {
    domain: 'routine_preferences',
    source_key: 'prefs:bus-music-only',
    title: 'Regra do trajeto de ônibus',
    content:
      'No trajeto de ônibus (ida e volta do trabalho/faculdade), o Abimael escuta APENAS música. NUNCA sugira podcast de estudo, resumo em áudio de aula ou estudar ouvindo no ônibus.',
  },
  {
    domain: 'routine_preferences',
    source_key: 'prefs:work-routine-toppan',
    title: 'Rotina de trabalho (TOPPAN e CIEE)',
    content:
      'O Abimael trabalha na TOPPAN (segunda a quinta com saída às 14h) e faz CIEE às sextas de manhã (08h às 12h). Regra fixa: na TOPPAN o celular NUNCA deve ativar Não Perturbe (som livre). Apenas na Faculdade ou quando o Modo Foco é ligado manualmente o celular silencia.',
  },
  {
    domain: 'routine_preferences',
    source_key: 'prefs:visual-design',
    title: 'Preferências visuais do Medusa',
    content:
      'Estética minimalista, compacta e calma com paleta pastel suave (menta #94DFC8, blush #F0A8B0, pêssego #F2CFA0, céu #9ACBF5, lavanda #C6B7F5). Zero jargão técnico na interface (usar Dia 15 e Dia 30 em vez de d15/d30).',
  },
  {
    domain: 'finance_rules',
    source_key: 'finance:focus-mastery',
    title: 'Objetivo financeiro principal (sem renda extra genérica)',
    content:
      'O foco financeiro do Abimael é aperfeiçoamento pessoal, domínio do orçamento e zerar dívidas em 2027. Não fique sugerindo ideias genéricas de renda extra (freelance, vendas etc.) quando ele pedir ajuda com finanças — foque em organização real do fluxo de caixa, cortes inteligentes e eliminação de juros.',
  },
  {
    domain: 'finance_rules',
    source_key: 'finance:picpay-day30',
    title: 'Regra do cartão PicPay (vencimento dia 25 vs pagamento dia 30)',
    content:
      'A fatura do PicPay vence oficialmente dia 25, mas o caixa do Abimael só fecha para pagá-la no dia 30 (quando cai a 2ª parcela do salário). Sempre orientar que pagar 5 dias após o vencimento gera juros evitáveis e lembrar de alterar a data de vencimento no app PicPay para dia 1 ou dia 5.',
  },
  {
    domain: 'finance_rules',
    source_key: 'finance:buckets-and-isolation',
    title: 'Separação de baldes financeiros e isolamento mensal',
    content:
      'Regras contábeis do Medusa: (1) Salário cai em duas parcelas (Dia 15 e Dia 30) mais prêmio mensal condicional; (2) Vale Alimentação (R$ 230) é repasse integral para a mãe (efeito líquido R$ 0 no caixa livre); (3) Entradas pontuais como a Virada de Janeiro pertencem exclusivamente ao mês âncora e nunca vazam para meses futuros.',
  },
  {
    domain: 'finance_rules',
    source_key: 'finance:subscriptions-active',
    title: 'Assinaturas ativas após faxina',
    content:
      'O Abimael cancelou iFood, Kindle e HBO Max. Ficaram ativas apenas Spotify, Disney+ (em promoção de 3 meses — lembrar de revisar antes de virar preço cheio em fevereiro/2027) e Gemini Pro.',
  },
  {
    domain: 'education_adm',
    source_key: 'adm:producao-layouts',
    title: 'Administração da Produção — 4 Tipos de Arranjo Físico (Layout)',
    content:
      'Os 4 tipos de arranjo físico em Administração da Produção: (1) Posicional/Posição Fixa: produto grande fica parado e recursos vão até ele (avião, navio); (2) Funcional/Por Processo: máquinas similares juntas, alta flexibilidade mas trajeto longo (hospital, oficina); (3) Celular: agrupa máquinas por família de produtos em célula (formato em U), cortando drasticamente a distância mantendo boa flexibilidade; (4) Por Produto/Em Linha: estações em sequência fixa para altíssimo volume e baixo custo (montadora).',
  },
  {
    domain: 'education_adm',
    source_key: 'adm:producao-takt-lead',
    title: 'Administração da Produção — Takt Time, Tempo de Ciclo e Lead Time',
    content:
      'Takt Time = Tempo Disponível de Produção dividido pela Demanda do Cliente (ritmo que a fábrica precisa manter para atender sem sobra nem falta). Tempo de Ciclo é o tempo real entre duas unidades saírem da linha (para não atrasar, Tempo de Ciclo <= Takt Time). Lead Time é o tempo total desde o pedido do cliente até a entrega final.',
  },
  {
    domain: 'education_adm',
    source_key: 'adm:demanda-estoque',
    title: 'Gestão de Demanda e Estoques — Curva ABC e Lote Econômico',
    content:
      'Na Curva ABC (Princípio de Pareto): itens Classe A representam cerca de 20% dos itens mas ~80% do valor financeiro (exigem controle rigoroso); Classe B tem controle intermediário; Classe C são muitos itens baratos com controle simplificado. Estoque de segurança protege contra variações de demanda e atraso de fornecedor.',
  },
  {
    domain: 'education_adm',
    source_key: 'adm:psicologia-organizacional',
    title: 'Psicologia Aplicada à Administração — Clima, Cultura e Motivação',
    content:
      'Cultura organizacional são os valores e crenças profundos da empresa (muda devagar); Clima organizacional é a percepção momentânea da equipe sobre o ambiente (muda rápido). Teoria dos Dois Fatores de Herzberg: fatores higiênicos (salário, ambiente) evitam insatisfação, enquanto fatores motivacionais (reconhecimento, crescimento, autonomia) geram satisfação real.',
  },
  {
    domain: 'education_enem',
    source_key: 'enem:redacao-estrutura',
    title: 'ENEM — Estrutura da Redação Nota 900+ e Proposta de Intervenção',
    content:
      'Redação ENEM exige texto dissertativo-argumentativo com 4 parágrafos (Introdução com repertório + tese de 2 causas; D1 causa 1; D2 causa 2; Conclusão). A Proposta de Intervenção na Competência 5 exige obrigatoriamente os 5 elementos: Agente (quem faz), Ação (o que faz), Meio/Modo (como faz), Finalidade (para quê) e Detalhamento de um dos elementos.',
  },
  {
    domain: 'education_english',
    source_key: 'english:a2-b1-strategy',
    title: 'Inglês A2 → B1 — Método prático de evolução',
    content:
      'Para destravar do A2 para o B1 sem travar na gramática: priorizar chunks/expressões prontas do dia a dia e trabalho (ex.: "It turns out that...", "I am looking forward to..."), praticar shadowing (ouvir frase curta nativa e repetir imitando ritmo e entonação) e revisar vocabulário em contexto de frases completas.',
  },
];

async function main() {
  console.log(`Semear ${CURATED_CHUNKS.length} blocos na memória vetorial (${EMBEDDING_MODEL} ${EMBEDDING_DIM}d)...`);
  let embeddedCount = 0;

  for (const chunk of CURATED_CHUNKS) {
    const vec = await embedText(`${chunk.title}\n${chunk.content}`);
    if (vec) embeddedCount += 1;

    const res = await fetch(`${SUPABASE_URL}/rest/v1/medusa_ai_memory_chunks?on_conflict=owner_key,source_key`, {
      method: 'POST',
      headers: {
        apikey: SERVICE_KEY,
        Authorization: `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        owner_key: 'abimael',
        domain: chunk.domain,
        source_key: chunk.source_key,
        title: chunk.title,
        content: chunk.content,
        embedding: vec ? `[${vec.join(',')}]` : null,
        embedding_model: EMBEDDING_MODEL,
        metadata: { curated: true, version: 'fase-b-v1' },
        updated_at: new Date().toISOString(),
      }),
    });

    if (!res.ok) {
      const err = await res.text().catch(() => '');
      throw new Error(`Falha ao gravar ${chunk.source_key}: HTTP ${res.status} ${err}`);
    }
    console.log(`  ✓ [${chunk.domain}] ${chunk.source_key} (${vec ? 'vector 768d' : 'sem vetor'})`);
  }

  console.log(`\nConcluído! ${CURATED_CHUNKS.length}/${CURATED_CHUNKS.length} blocos gravados (${embeddedCount} com embedding 768d).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
