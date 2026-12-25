/**
 * Seed real Onda 1 no Supabase (execução única segura & idempotente):
 * 1. ENEM (api.enem.dev) -> edu_enem_questions
 * 2. Corpo (joao-gugel/exercicios-bd-ptbr) -> body_exercises
 * 3. Espiritual (damarals/biblias - domínio público BLIVRE) -> spiritual_bible_verses (Apocalipse + João + Salmos + Provérbios)
 * 4. FSRS Educação inicial -> edu_fsrs_cards
 */
import fs from 'node:fs';
import path from 'node:path';

function loadEnv() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const key = m[1];
    const val = m[2].replace(/^['"]|['"]$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnv();

const SB_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
if (!SB_URL || !SB_KEY) {
  console.error('Faltando SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY no .env.local');
  process.exit(1);
}

async function sbUpsert(table, rows, onConflict) {
  if (!rows.length) return 0;
  let inserted = 0;
  const chunkSize = 200;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const res = await fetch(`${SB_URL}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`, {
      method: 'POST',
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${SB_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(chunk),
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Upsert ${table} HTTP ${res.status}: ${txt.slice(0, 200)}`);
    }
    inserted += chunk.length;
  }
  return inserted;
}

async function seedEnem() {
  console.log('1/4 Seeding ENEM (api.enem.dev)...');
  const rows = [];
  // 2 pages (offset 0 and 15) from ENEM 2023 respecting 1 req/s
  for (const offset of [0, 90, 135]) {
    try {
      const res = await fetch(`https://api.enem.dev/v1/exams/2023/questions?limit=10&offset=${offset}`, {
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        console.warn(`  enem-api offset=${offset} HTTP ${res.status}`);
        continue;
      }
      const data = await res.json();
      for (const q of data.questions || []) {
        if (!q.title || !q.correctAlternative) continue;
        rows.push({
          year: Number(q.year || 2023),
          question_index: Number(q.index),
          discipline: String(q.discipline || 'geral'),
          language: q.language ? String(q.language) : 'geral',
          title: String(q.title),
          context: q.context ? String(q.context).slice(0, 4000) : null,
          alternatives_intro: q.alternativesIntroduction ? String(q.alternativesIntroduction).slice(0, 1000) : null,
          alternatives: (q.alternatives || []).map((a) => ({
            letter: a.letter,
            text: a.text || '',
            isCorrect: Boolean(a.isCorrect),
          })),
          correct_alternative: String(q.correctAlternative),
          source: 'enem-api',
        });
      }
      await new Promise((r) => setTimeout(r, 1200));
    } catch (e) {
      console.warn(`  enem-api err:`, e.message);
    }
  }
  const n = await sbUpsert('edu_enem_questions', rows, 'year,question_index,language');
  console.log(`  ENEM seeded: ${n} questões.`);
}

async function seedBodyExercises() {
  console.log('2/4 Seeding Corpo (exercicios-bd-ptbr)...');
  const candidateUrls = [
    'https://raw.githubusercontent.com/joao-gugel/exercicios-bd-ptbr/main/dist/exercises.json',
    'https://raw.githubusercontent.com/joao-gugel/exercicios-bd-ptbr/master/dist/exercises.json',
    'https://raw.githubusercontent.com/joao-gugel/exercicios-bd-ptbr/main/exercises.json',
    'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json',
  ];
  let list = null;
  let sourceName = 'exercicios-bd-ptbr';
  for (const url of candidateUrls) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
      if (res.ok) {
        const parsed = await res.json();
        if (Array.isArray(parsed) && parsed.length > 50) {
          list = parsed;
          sourceName = url.includes('joao-gugel') ? 'exercicios-bd-ptbr' : 'free-exercise-db';
          console.log(`  Fetched ${list.length} exercises from ${sourceName}`);
          break;
        }
      }
    } catch {
      continue;
    }
  }
  if (!list) {
    console.warn('  Não foi possível baixar exercícios do GitHub.');
    return;
  }
  const rows = list.slice(0, 880).map((ex, idx) => ({
    id: String(ex.id || `ex-${idx}`),
    name: String(ex.name || `Exercício ${idx}`),
    force: ex.force || null,
    level: ex.level || null,
    mechanic: ex.mechanic || null,
    equipment: ex.equipment || 'body only',
    category: ex.category || 'strength',
    primary_muscles: Array.isArray(ex.primaryMuscles) ? ex.primaryMuscles : [],
    secondary_muscles: Array.isArray(ex.secondaryMuscles) ? ex.secondaryMuscles : [],
    instructions: Array.isArray(ex.instructions) ? ex.instructions.slice(0, 10) : [],
    source: sourceName,
  }));
  const n = await sbUpsert('body_exercises', rows, 'id');
  console.log(`  Corpo seeded: ${n} exercícios (${sourceName}).`);
}

async function seedBible() {
  console.log('3/4 Seeding Espiritual (damarals/biblias — domínio público BLIVRE)...');
  const candidateUrls = [
    'https://raw.githubusercontent.com/damarals/biblias/master/inst/json/blivre.json',
    'https://raw.githubusercontent.com/damarals/biblias/main/inst/json/blivre.json',
    'https://raw.githubusercontent.com/damarals/biblias/master/json/blivre.json',
    'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/pt_acf.json',
  ];
  let books = null;
  let trans = 'blivre';
  for (const url of candidateUrls) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (res.ok) {
        const text = (await res.text()).replace(/^\uFEFF/, '');
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed) && parsed.length > 20) {
          books = parsed;
          trans = url.includes('blivre') ? 'blivre' : 'acf';
          console.log(`  Fetched ${books.length} books (${trans})`);
          break;
        }
      }
    } catch {
      continue;
    }
  }
  if (!books) {
    console.warn('  Não foi possível baixar Bíblia em domínio público.');
    return;
  }
  // Livros prioritários: Apocalipse, João, Salmos, Provérbios, Romanos (mantém DB leve < 2MB)
  const wantedAbbrevs = new Set(['ap', 'jo', 'sl', 'pv', 'rm']);
  const rows = [];
  for (const b of books) {
    const abbrev = String(b.abbrev || '').toLowerCase();
    if (!wantedAbbrevs.has(abbrev)) continue;
    const bookName = String(b.name || abbrev.toUpperCase());
    const chapters = Array.isArray(b.chapters) ? b.chapters : [];
    chapters.forEach((ch, chIdx) => {
      if (!Array.isArray(ch)) return;
      ch.forEach((vText, vIdx) => {
        if (!vText) return;
        rows.push({
          translation: 'blivre',
          book_abbrev: abbrev,
          book_name: bookName,
          chapter: chIdx + 1,
          verse: vIdx + 1,
          text: String(vText).trim(),
        });
      });
    });
  }
  const n = await sbUpsert('spiritual_bible_verses', rows, 'translation,book_abbrev,chapter,verse');
  console.log(`  Espiritual seeded: ${n} versículos (Apocalipse, João, Salmos, Provérbios, Romanos).`);
}

async function seedInitialFsrs() {
  console.log('4/4 Seeding FSRS inicial Educação...');
  const nowIso = new Date().toISOString();
  const cards = [
    {
      owner_key: 'abimael',
      card_key: 'faculdade:adm-prod:takt-time',
      domain: 'faculdade',
      subject: 'Administração da Produção',
      front: 'Como calcular o Takt Time e para que ele serve?',
      back: 'Takt Time = Tempo Disponível ÷ Demanda do Cliente. Define o ritmo exato que a linha precisa manter para atender a demanda sem gerar excesso de estoque.',
      due: nowIso,
    },
    {
      owner_key: 'abimael',
      card_key: 'faculdade:adm-prod:push-vs-pull',
      domain: 'faculdade',
      subject: 'Administração da Produção',
      front: 'Qual a diferença central entre produção Empurrada (Push) e Puxada (Pull/Kanban)?',
      back: 'Push produz baseado em previsão (gera fila WIP antes do gargalo). Pull produz somente quando o posto seguinte puxa demanda (estoque mínimo controlado).',
      due: nowIso,
    },
    {
      owner_key: 'abimael',
      card_key: 'faculdade:financas:liquidez-corrente',
      domain: 'faculdade',
      subject: 'Gestão Financeira',
      front: 'O que indica um Índice de Liquidez Corrente (AC ÷ PC) abaixo de 1,0?',
      back: 'Indica que os bens e direitos de curto prazo não cobrem todas as obrigações de curto prazo — sinal de aperto de caixa imediato.',
      due: nowIso,
    },
    {
      owner_key: 'abimael',
      card_key: 'enem:fisica:mhs-periodo',
      domain: 'enem',
      subject: 'Física · Ondas e MHS',
      front: 'Do que depende o período de um pêndulo simples (T = 2π·√(L/g))?',
      back: 'Depende apenas do comprimento do fio (L) e da gravidade local (g) — independe da massa pendurada.',
      due: nowIso,
    },
    {
      owner_key: 'abimael',
      card_key: 'ingles:b1:present-perfect',
      domain: 'ingles',
      subject: 'Inglês B1 · Tempos Verbais',
      front: 'Quando usar Present Perfect (have/has + V3) em vez de Simple Past?',
      back: 'Use Present Perfect para ações sem data fechada no passado que têm conexão com o presente (ex.: "I have worked here for 2 years").',
      due: nowIso,
    },
  ];
  const n = await sbUpsert('edu_fsrs_cards', cards, 'owner_key,card_key');
  console.log(`  FSRS seeded: ${n} cartões iniciais.`);
}

(async () => {
  await seedEnem();
  await seedBodyExercises();
  await seedBible();
  await seedInitialFsrs();
  console.log('ALL_SEEDS_DONE');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
