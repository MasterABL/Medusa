import { ADM_REAL_LESSONS } from '@/components/education/admRealLessons';

export type AutoFlashcardDomain = 'faculdade' | 'enem' | 'ingles';

export interface AutoFlashcardSeed {
  cardKey: string;
  domain: AutoFlashcardDomain;
  subject: string;
  front: string;
  back: string;
  source: 'lesson' | 'error';
}

const ERROR_CARDS_STORAGE_KEY = 'medusa_edu_error_flashcards_v1';

export function inferDomainFromModuleId(moduleId: string): AutoFlashcardDomain {
  const id = moduleId.toLowerCase();
  if (id.startsWith('eng-') || id.includes('ingles') || id.includes('english')) return 'ingles';
  if (id.startsWith('enem-') || id.startsWith('vest-')) return 'enem';
  return 'faculdade';
}

export function buildStableCardKey(domain: AutoFlashcardDomain, subject: string, front: string): string {
  const norm = `${domain}:${subject}:${front.slice(0, 48)}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9:_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return norm.slice(0, 96);
}

export function readErrorFlashcards(domain?: AutoFlashcardDomain): AutoFlashcardSeed[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ERROR_CARDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AutoFlashcardSeed[];
    if (!Array.isArray(parsed)) return [];
    return domain ? parsed.filter((c) => c.domain === domain) : parsed;
  } catch {
    return [];
  }
}

export function recordErrorFlashcard(input: {
  domain: AutoFlashcardDomain;
  subject: string;
  front: string;
  back: string;
}): AutoFlashcardSeed {
  const card: AutoFlashcardSeed = {
    cardKey: buildStableCardKey(input.domain, input.subject, input.front),
    domain: input.domain,
    subject: input.subject.trim() || 'Revisão de erro',
    front: input.front.trim(),
    back: input.back.trim(),
    source: 'error',
  };
  if (typeof window !== 'undefined') {
    try {
      const existing = readErrorFlashcards();
      const deduped = [card, ...existing.filter((c) => c.cardKey !== card.cardKey)].slice(0, 80);
      window.localStorage.setItem(ERROR_CARDS_STORAGE_KEY, JSON.stringify(deduped));
    } catch {
      // ignore storage quota
    }
  }
  return card;
}

/**
 * Gera flashcards automáticos a partir das aulas reais da trilha + erros registrados.
 * Sem formulário manual: prioriza erros recentes e depois cartões pedagógicos das aulas.
 */
export function generateAutomaticFlashcardsForDomain(
  domain: AutoFlashcardDomain,
  preferredSubject?: string,
  limit = 18,
): AutoFlashcardSeed[] {
  const seen = new Set<string>();
  const out: AutoFlashcardSeed[] = [];

  const pushUnique = (item: AutoFlashcardSeed) => {
    if (!item.front.trim() || !item.back.trim()) return;
    if (seen.has(item.cardKey)) return;
    seen.add(item.cardKey);
    out.push(item);
  };

  // 1) Erros reais do estudante têm prioridade máxima na fila de revisão
  for (const errCard of readErrorFlashcards(domain)) {
    pushUnique(errCard);
    if (out.length >= limit) return out;
  }

  // 2) Flashcards reais das aulas da trilha (priorizando a disciplina selecionada)
  const lessons = Object.values(ADM_REAL_LESSONS).filter(
    (lesson) => inferDomainFromModuleId(lesson.moduleId) === domain,
  );
  const normPref = (preferredSubject || '').trim().toLowerCase();
  lessons.sort((a, b) => {
    const aMatch = normPref && a.discipline.toLowerCase().includes(normPref) ? 0 : 1;
    const bMatch = normPref && b.discipline.toLowerCase().includes(normPref) ? 0 : 1;
    return aMatch - bMatch;
  });

  for (const lesson of lessons) {
    for (const fc of lesson.flashcards || []) {
      pushUnique({
        cardKey: buildStableCardKey(domain, lesson.discipline, fc.front),
        domain,
        subject: lesson.discipline,
        front: fc.front,
        back: fc.back,
        source: 'lesson',
      });
      if (out.length >= limit) return out;
    }
  }

  return out;
}

export interface MasteryCheckEvaluation {
  passed: boolean;
  correctCount: number;
  totalCount: number;
  requiredToPass: number;
  ratio: number;
}

/**
 * Verificação curta para a opção "Já domino": exige 2 a 3 perguntas reais com >= 67% de acerto.
 */
export function evaluateMasteryVerification(correctCount: number, totalCount: number): MasteryCheckEvaluation {
  const safeTotal = Math.max(1, totalCount);
  const safeCorrect = Math.max(0, Math.min(correctCount, safeTotal));
  const requiredToPass = safeTotal <= 2 ? safeTotal : Math.ceil((safeTotal * 2) / 3);
  return {
    passed: safeCorrect >= requiredToPass,
    correctCount: safeCorrect,
    totalCount: safeTotal,
    requiredToPass,
    ratio: Math.round((safeCorrect / safeTotal) * 100),
  };
}

export type UploadedDocCategory = 'prova' | 'trabalho' | 'plano' | 'apostila' | 'leitura';

export interface UploadedDocAnalysis {
  category: UploadedDocCategory;
  categoryLabel: string;
  summary: string;
  wordCount: number;
  estimatedReadMinutes: number;
  detectedTopics: string[];
  recommendedAction: 'aula' | 'flashcards' | 'questoes' | 'resumo';
}

export function analyzeUploadedStudyDocument(fileName: string, text: string): UploadedDocAnalysis {
  const clean = text.replace(/\s+/g, ' ').trim();
  const lower = `${fileName} ${clean.slice(0, 4000)}`.toLowerCase();
  const words = clean ? clean.split(' ').filter(Boolean) : [];
  const wordCount = words.length;
  const estimatedReadMinutes = Math.max(1, Math.round(wordCount / 190));

  let category: UploadedDocCategory = 'leitura';
  let categoryLabel = 'Material de leitura';
  let recommendedAction: UploadedDocAnalysis['recommendedAction'] = 'resumo';

  if (/\b(quest[aã]o|gabarito|alternativa|simulado|prova|assinale)\b/.test(lower)) {
    category = 'prova';
    categoryLabel = 'Prova ou lista de questões';
    recommendedAction = 'questoes';
  } else if (/\b(entrega|trabalho|atividade avaliativa|projeto multidisciplinar|enunciado|prazo|r[uú]brica)\b/.test(lower)) {
    category = 'trabalho';
    categoryLabel = 'Enunciado de trabalho ou atividade';
    recommendedAction = 'aula';
  } else if (/\b(cronograma|plano de ensino|ementa|bibliografia|calend[aá]rio)\b/.test(lower)) {
    category = 'plano';
    categoryLabel = 'Plano de ensino ou cronograma';
    recommendedAction = 'resumo';
  } else if (wordCount >= 350 || /\b(cap[ií]tulo|unidade|conceito|objetivo de aprendizagem|resumo)\b/.test(lower)) {
    category = 'apostila';
    categoryLabel = 'Apostila ou conteúdo de aula';
    recommendedAction = 'flashcards';
  }

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 6 && l.length <= 72);
  const detectedTopics = Array.from(
    new Set(
      lines.filter(
        (l) =>
          /^(unidade|cap[ií]tulo|m[oó]dulo|tema|\d+[\.\)]\s)/i.test(l) ||
          (l === l.toUpperCase() && /[A-ZÁÉÍÓÚÃÕÇ]{4}/.test(l)),
      ),
    ),
  ).slice(0, 4);

  const summary =
    category === 'prova'
      ? 'Identifiquei estrutura de questões/avaliação. Posso transformar em simulado interativo ou extrair os conceitos cobrados.'
      : category === 'trabalho'
        ? 'Identifiquei instruções de trabalho/atividade. Posso organizar o passo a passo ou gerar um roteiro de entrega.'
        : category === 'plano'
          ? 'Identifiquei um plano de ensino ou cronograma. Posso resumir os tópicos centrais e organizar suas prioridades.'
          : category === 'apostila'
            ? 'Identifiquei conteúdo teórico de estudo. Posso transformar em aula visual guiada ou extrair flashcards automáticos.'
            : 'Material carregado e lido com sucesso. Escolha abaixo como prefere estudar este conteúdo.';

  return {
    category,
    categoryLabel,
    summary,
    wordCount,
    estimatedReadMinutes,
    detectedTopics,
    recommendedAction,
  };
}
