'use client';

import { getTodayBrtIso } from '@/lib/dateBrt';
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  SCRIPTURE_PASSAGES,
  READING_PLANS,
  MEMORY_CARDS,
  PRAYER_INTENTIONS,
  GRATITUDE_ENTRIES,
  ScripturePassage,
  ScriptureVerse,
  MemoryVerseCard,
} from './spiritualFixtures';
import { useShell } from '@/context/ShellContext';
import { openDockedAIChat } from '@/lib/aiPanelBus';
import { playFeedback } from '@/lib/audioFeedback';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { useDemoMode } from '@/lib/dataMode';
import { ProvenanceBadge } from '@/components/ui/ProvenanceBadge';
import type { RecallGrade } from '@/domains/spiritual/model/memory';
import type { BibleReference } from '@/domains/spiritual/model/bible';

// Os textos bíblicos desta aba são conteúdo de exemplo (passagens fixas);
// o que o usuário REGISTRA (gratidão, oração, revisão de memória) é salvo no Personal OS.
const BOOK_CODE: Record<string, string> = { Romanos: 'ROM', Filipenses: 'PHP', Salmos: 'PSA', Salmo: 'PSA' };
function parseReference(ref: string): BibleReference {
  const m = ref.match(/^(.+?)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/);
  if (!m) return { book: ref.toUpperCase(), chapter: 1 };
  return {
    book: BOOK_CODE[m[1]] ?? m[1].toUpperCase(),
    chapter: Number(m[2]),
    verseStart: m[3] ? Number(m[3]) : undefined,
    verseEnd: m[4] ? Number(m[4]) : m[3] ? Number(m[3]) : undefined,
  };
}
const GRADE_LABEL: Record<RecallGrade, string> = { errei: 'Errei', dificil: 'Difícil', bom: 'Bom', facil: 'Fácil' };

type SpiritualSubView = 'estudo_diario' | 'escritura' | 'planos' | 'memoria' | 'oracao' | 'gratidao';
type BreathPhase = 'inspira' | 'retém1' | 'expira' | 'retém2';

const APOCALIPSE_DAILY_STUDIES = [
  {
    id: 'apoc-1',
    ref: 'Apocalipse 1:17-18',
    verse: 'Não temas; eu sou o primeiro e o último, e o que vivo e fui morto, mas eis aqui estou vivo para todo o sempre.',
    context:
      'João estava exilado na ilha de Patmos em meio à perseguição do Império Romano. As sete igrejas da Ásia precisavam lembrar quem realmente segura a história quando tudo parece fora de controle.',
    explanation:
      'O livro de Apocalipse não foi escrito para gerar medo, mas consolo e firmeza. Quando Jesus se apresenta como "o Primeiro e o Último", Ele garante que o começo e o fim da sua trajetória estão seguros nas mãos dEle — a morte e o caos não têm a última palavra.',
    application:
      'Nos próximos 15 minutos, leia Apocalipse 1:9-20 com calma e anote uma preocupação atual que você quer entregar sabendo que Cristo já venceu o desfecho.',
  },
  {
    id: 'apoc-2',
    ref: 'Apocalipse 3:8',
    verse: 'Eis que diante de ti pus uma porta aberta, e ninguém a pode fechar; tendo pouca força, guardaste a minha palavra.',
    context:
      'Carta à igreja de Filadélfia, uma comunidade pequena e sem grande poder humano, cercada por pressão cultural e econômica.',
    explanation:
      'Deus não exige que você tenha força infinita — o texto elogia justamente quem tem "pouca força", mas permanece fiel. Quando Deus abre uma porta (trabalho, estudo, propósito), nenhuma limitação externa consegue fechá-la.',
    application:
      'Leia Apocalipse 3:7-13 (15 min) e escreva 1 passo concreto de fidelidade para o dia de hoje mesmo sentindo cansaço.',
  },
  {
    id: 'apoc-3',
    ref: 'Apocalipse 21:4-5',
    verse: 'E Deus limpará de seus olhos toda lágrima... Eis que faço novas todas as coisas.',
    context:
      'Clímax final da Bíblia: a Nova Jerusalém, onde céu e terra são restaurados e não existe mais dor, luto ou desgaste.',
    explanation:
      '"Fazer novas todas as coisas" não significa descartar a criação, mas restaurá-la por completo. Cada esforço honesto, cuidado com o próximo e perseverança nesta vida aponta para essa promessa.',
    application:
      'Leia Apocalipse 21:1-7 (15 min) e feche o estudo agradecendo por 2 coisas simples de hoje.',
  },
];

export function SpiritualContainer() {
  const [subView, setSubView] = useState<SpiritualSubView>('estudo_diario');
  const [dailyStudyIdx, setDailyStudyIdx] = useState<number>(0);
  const [studySecondsLeft, setStudySecondsLeft] = useState<number>(15 * 60);
  const [studyTimerRunning, setStudyTimerRunning] = useState<boolean>(false);
  const [completedStudies, setCompletedStudies] = useState<string[]>([]);
  const [reflectionByStudy, setReflectionByStudy] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      const refRaw = localStorage.getItem('medusa_spiritual_reflections_v1');
      if (refRaw) setReflectionByStudy(JSON.parse(refRaw));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      const today = getTodayBrtIso();
      const dayOfYear = (Date.parse(today) - Date.UTC(Number(today.slice(0,4)), 0, 0)) / 86400000;
      setDailyStudyIdx(dayOfYear % APOCALIPSE_DAILY_STUDIES.length);
      const raw = localStorage.getItem('medusa_spiritual_studies_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCompletedStudies(parsed);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!studyTimerRunning) return;
    const id = setInterval(() => {
      setStudySecondsLeft((s) => {
        if (s <= 1) {
          setStudyTimerRunning(false);
          playFeedback('success');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [studyTimerRunning]);

  // Estados da Escritura Viva (Home)
  const [selectedPassageId, setSelectedPassageId] = useState<string>('romanos-8');
  const [focusedVerseNumber, setFocusedVerseNumber] = useState<number | null>(31);
  const [userNotes, setUserNotes] = useState<Record<number, string>>({});
  const [editingNoteVerse, setEditingNoteVerse] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState<string>('');

  // Estados dos Planos de Leitura
  const [plans, setPlans] = useState(READING_PLANS);

  // Estados do Modo Memória & SRS
  const [selectedMemoryCardId, setSelectedMemoryCardId] = useState<string>('mem-1');
  const [hidePercent, setHidePercent] = useState<25 | 50 | 75 | 100>(50);
  const [revealedWords, setRevealedWords] = useState<Set<string>>(new Set());

  // Estados de Oração & Respiração Contemplativa
  const [breathPhase, setBreathPhase] = useState<BreathPhase>('inspira');
  const [breathSeconds, setBreathSeconds] = useState<number>(4);
  const [silenceSeconds, setSilenceSeconds] = useState<number>(0);
  const [isMeditating, setIsMeditating] = useState<boolean>(false);
  const [intentions, setIntentions] = useState(PRAYER_INTENTIONS);

  // Estados do Diário de Gratidão
  const { os, version } = usePersonalOS();
  const demo = useDemoMode();
  const gratitudeEntries = useMemo(() => {
    const groups = new Map<string, string[]>();
    for (const g of os.spiritual.gratitude()) {
      const list = groups.get(g.date) ?? [];
      list.push(g.content);
      groups.set(g.date, list);
    }
    const todayKey = os.now().slice(0, 10);
    const real = Array.from(groups.entries()).map(([date, motives]) => ({
      id: `real-${date}`,
      date: date === todayKey ? 'Hoje' : `${date.slice(8, 10)}/${date.slice(5, 7)}`,
      motives,
      isExample: false,
    }));
    return [...real, ...(demo ? GRATITUDE_ENTRIES.map((e) => ({ ...e, isExample: true })) : [])];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [os, version, demo]);
  const [newMotiveDraft, setNewMotiveDraft] = useState<string>('');

  const { triggerIslandNotification } = useShell();

  const passage: ScripturePassage = useMemo(() => {
    return SCRIPTURE_PASSAGES.find((p) => p.id === selectedPassageId) || SCRIPTURE_PASSAGES[0];
  }, [selectedPassageId]);

  const activeMemoryCard: MemoryVerseCard = useMemo(() => {
    return MEMORY_CARDS.find((m) => m.id === selectedMemoryCardId) || MEMORY_CARDS[0];
  }, [selectedMemoryCardId]);

  // Se trocar de passagem, redefine o foco para o primeiro versículo
  useEffect(() => {
    if (passage.verses[0]) {
      setFocusedVerseNumber(passage.verses[0].number);
    }
  }, [passage]);

  // Ciclo da Respiração Contemplativa de 4 Tempos (Inspira 4s -> Retém 4s -> Expira 4s -> Retém 4s)
  useEffect(() => {
    if (subView !== 'oracao' || !isMeditating) return;

    const timerInterval = setInterval(() => {
      setSilenceSeconds((s) => s + 1);
      setBreathSeconds((sec) => {
        if (sec <= 1) {
          setBreathPhase((prev) => {
            if (prev === 'inspira') return 'retém1';
            if (prev === 'retém1') return 'expira';
            if (prev === 'expira') return 'retém2';
            return 'inspira';
          });
          return 4;
        }
        return sec - 1;
      });
    }, 1000);

    return () => clearInterval(timerInterval);
  }, [subView, isMeditating]);

  const focusedVerse: ScriptureVerse | undefined = useMemo(() => {
    return passage.verses.find((v) => v.number === focusedVerseNumber);
  }, [passage, focusedVerseNumber]);

  // Salvar anotação reflexiva
  const handleSaveNote = useCallback(
    (verseNum: number) => {
      if (!noteDraft.trim()) return;
      setUserNotes((prev) => ({ ...prev, [verseNum]: noteDraft }));
      setEditingNoteVerse(null);
      setNoteDraft('');
      playFeedback('success');
      triggerIslandNotification({
        title: 'Reflexão Registrada',
        tag: 'ESCRITURA VIVA',
        description: `Nota salva nesta sessão para o versículo ${verseNum}.`,
        badge: 'PRIVADO',
        state: 'active',
        durationMs: 3000,
      });
    },
    [noteDraft, triggerIslandNotification]
  );

  // Marcar leitura de plano como concluída
  const handleTogglePlanToday = useCallback(
    (planId: string) => {
      setPlans((prev) =>
        prev.map((p) => {
          if (p.id !== planId) return p;
          const nextDone = !p.todayCompleted;
          playFeedback(nextDone ? 'action' : 'press');
          return {
            ...p,
            todayCompleted: nextDone,
            completedDays: nextDone ? p.completedDays + 1 : p.completedDays - 1,
          };
        })
      );
    },
    []
  );

  // Revelar/Ocultar palavra no modo memória
  const toggleWordReveal = useCallback((wordKey: string) => {
    setRevealedWords((prev) => {
      const next = new Set(prev);
      if (next.has(wordKey)) next.delete(wordKey);
      else next.add(wordKey);
      return next;
    });
    playFeedback('press');
  }, []);

  // Adicionar motivo de gratidão
  const handleAddGratitude = useCallback(() => {
    if (!newMotiveDraft.trim()) return;
    os.spiritual.addGratitude(newMotiveDraft);
    setNewMotiveDraft('');
    playFeedback('success');
  }, [newMotiveDraft, os]);

  // Revisão de memória: SM-2 real do domínio espiritual (o intervalo mostrado é o calculado, não um texto fixo)
  const handleReviewMemory = useCallback(
    (grade: RecallGrade) => {
      const card = os.spiritual.addMemoryCard(parseReference(activeMemoryCard.reference));
      const next = os.spiritual.reviewMemory(card.id, grade);
      const days = next.srs.intervalDays;
      playFeedback(grade === 'facil' ? 'success' : 'press');
      triggerIslandNotification({
        title: `${GRADE_LABEL[grade]} · próxima revisão em ${days} ${days === 1 ? 'dia' : 'dias'}`,
        tag: 'MEMÓRIA SRS',
        description: `${activeMemoryCard.reference} volta em ${next.srs.dueDate.slice(8, 10)}/${next.srs.dueDate.slice(5, 7)}. Revisão salva.`,
        badge: 'SALVO',
        state: 'active',
        durationMs: 3500,
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [os, triggerIslandNotification, selectedMemoryCardId]
  );

  // Concluir a oração: registra a prática (com o tempo real de silêncio) no Personal OS
  const handleFinishPrayer = useCallback(() => {
    const minutes = Math.max(1, Math.round(silenceSeconds / 60));
    os.spiritual.recordPractice('oracao', 'Oração contemplativa', minutes);
    setIsMeditating(false);
    setSilenceSeconds(0);
    playFeedback('success');
    triggerIslandNotification({
      title: 'Oração registrada',
      tag: 'PRESENÇA',
      description: `${minutes} min de oração salvos. Presença conta dias, sem cobrança de sequência.`,
      badge: 'SALVO',
      state: 'active',
      durationMs: 3000,
    });
  }, [os, silenceSeconds, triggerIslandNotification]);

  return (
    <main
      className={`w-full pb-24 px-4 sm:px-8 max-w-[1360px] mx-auto flex flex-col gap-8 pt-6 flex-1 transition-colors duration-700 study-stage-enter ${
        subView === 'oracao' ? 'bg-[#101513] text-[#FAFDF5] rounded-3xl p-6 sm:p-10 shadow-2xl' : ''
      }`}
      aria-label="Escritura Viva · Vida Espiritual"
    >
      {/* Cabeçalho limpo + subnav que adapta sem cortar em 720px/390px */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/40 pb-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          {subView === 'estudo_diario'
            ? 'Apocalipse · 15 min'
            : subView === 'escritura'
            ? passage.reference
            : subView === 'planos'
            ? 'Planos de Leitura'
            : subView === 'memoria'
            ? 'Memória Bíblica'
            : subView === 'oracao'
            ? 'Oração'
            : 'Gratidão'}
        </h1>

        <div className="flex items-center gap-1 p-1 rounded-2xl bg-surface border border-border/70 shadow-subtle flex-nowrap overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => {
              setSubView('estudo_diario');
              playFeedback('press');
            }}
            className={`px-2.5 py-1.5 rounded-xl text-[12px] font-medium transition-colors duration-75 flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              subView === 'estudo_diario'
                ? 'bg-surface-elevated font-semibold text-text-primary shadow-subtle border border-border/60'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">auto_stories</span>
            <span>Apocalipse</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubView('escritura');
              playFeedback('press');
            }}
            className={`px-3 py-1.5 rounded-xl text-[12px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              subView === 'escritura'
                ? 'bg-surface-elevated font-semibold text-text-primary shadow-subtle border border-border/60'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">menu_book</span>
            <span>Escritura</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubView('planos');
              playFeedback('press');
            }}
            className={`px-3 py-1.5 rounded-xl text-[12px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              subView === 'planos'
                ? 'bg-surface-elevated font-semibold text-text-primary shadow-subtle border border-border/60'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">calendar_month</span>
            <span>Planos</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubView('memoria');
              playFeedback('press');
            }}
            className={`px-3 py-1.5 rounded-xl text-[12px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              subView === 'memoria'
                ? 'bg-surface-elevated font-semibold text-text-primary shadow-subtle border border-border/60'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">psychology</span>
            <span>Memória</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubView('oracao');
              setIsMeditating(true);
              playFeedback('press');
            }}
            className={`px-3 py-1.5 rounded-xl text-[12px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              subView === 'oracao'
                ? 'bg-[#1C2420] text-[#ADE4B5] font-semibold shadow-subtle'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">spa</span>
            <span>Oração</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubView('gratidao');
              playFeedback('press');
            }}
            className={`px-3 py-1.5 rounded-xl text-[12px] font-mono font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              subView === 'gratidao'
                ? 'bg-surface-elevated font-semibold text-text-primary shadow-subtle border border-border/60'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">favorite</span>
            <span>Gratidão</span>
          </button>
        </div>
      </header>

      {/* ========================================================= */}
      {/* SUBVIEW 0: ESTUDO DIÁRIO (15 MIN) · APOCALIPSE & VERSÍCULO */}
      {/* ========================================================= */}
      {subView === 'estudo_diario' && (
        <div className="flex flex-col gap-6 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 flex-wrap">
            {APOCALIPSE_DAILY_STUDIES.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setDailyStudyIdx(idx);
                  playFeedback('press');
                }}
                className={`px-3 py-1.5 rounded-xl text-[12px] font-mono border transition-colors ${
                  dailyStudyIdx === idx
                    ? 'bg-surface-elevated border-medusa-primary text-text-primary font-semibold'
                    : 'bg-surface border-border/70 text-text-muted hover:text-text-primary'
                }`}
              >
                {st.ref}
              </button>
            ))}
          </div>

          {(() => {
            const cur = APOCALIPSE_DAILY_STUDIES[dailyStudyIdx] || APOCALIPSE_DAILY_STUDIES[0];
            const isDone = completedStudies.includes(cur.id);
            const mins = Math.floor(studySecondsLeft / 60);
            const secs = studySecondsLeft % 60;
            return (
              <section className="p-6 sm:p-8 rounded-3xl bg-surface border border-border/70 shadow-calm flex flex-col gap-5">
                <div className="flex items-center justify-between gap-3 flex-wrap border-b border-border/50 pb-4">
                  <div>
                    <span className="text-[11px] font-mono uppercase text-medusa-primary font-semibold">
                      Estudo Diário · 15 minutos
                    </span>
                    <h2 className="text-xl font-bold text-text-primary mt-0.5">{cur.ref}</h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1.5 rounded-xl bg-surface-secondary font-mono text-[13px] font-bold text-text-primary tabular-nums">
                      {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setStudyTimerRunning((r) => !r)}
                      className="px-3.5 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold"
                    >
                      {studyTimerRunning ? 'Pausar' : 'Iniciar 15 min'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStudyTimerRunning(false);
                        setStudySecondsLeft(15 * 60);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-secondary"
                    >
                      Resetar
                    </button>
                  </div>
                </div>

                <blockquote className="p-4 rounded-2xl bg-surface-secondary/50 border-l-4 border-medusa-primary text-[16px] sm:text-[17px] leading-relaxed font-serif text-text-primary">
                  “{cur.verse}”
                </blockquote>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-surface-secondary/40 border border-border/60 space-y-1.5">
                    <div className="text-[11.5px] font-semibold text-text-primary">Contexto histórico</div>
                    <p className="text-[13px] text-text-secondary leading-relaxed">{cur.context}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-surface-secondary/40 border border-border/60 space-y-1.5">
                    <div className="text-[11.5px] font-semibold text-text-primary">Explicação clara</div>
                    <p className="text-[13px] text-text-secondary leading-relaxed">{cur.explanation}</p>
                  </div>
                </div>

                {/* Reflexão curta + Debate com IA */}
                <div className="p-4 rounded-2xl bg-surface-secondary/40 border border-border/60 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[12px] font-semibold text-text-primary">Reflexão de hoje (3 linhas)</span>
                    <button
                      type="button"
                      onClick={() =>
                        openDockedAIChat({
                          prompt: `Vamos estudar juntos ${cur.ref} ("${cur.verse}"). Me conecte com passagens do Antigo Testamento (Daniel/Ezequiel/Isaías) e me faça 2 perguntas de reflexão prática.`,
                        })
                      }
                      className="px-3 py-1 rounded-xl bg-medusa-primary/20 border border-medusa-primary/45 text-[11.5px] font-semibold text-text-primary"
                    >
                      Debater passagem no Chat IA
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={reflectionByStudy[cur.id] || ''}
                    onChange={(e) => {
                      const next = { ...reflectionByStudy, [cur.id]: e.target.value };
                      setReflectionByStudy(next);
                      try {
                        localStorage.setItem('medusa_spiritual_reflections_v1', JSON.stringify(next));
                      } catch {}
                    }}
                    placeholder="O que mais chamou atenção nesta passagem hoje?"
                    className="w-full px-3 py-2 rounded-xl bg-surface border border-border/70 text-[12.5px] text-text-primary outline-none focus:border-medusa-primary resize-none"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-medusa-primary/10 border border-medusa-primary/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-[11.5px] font-semibold text-text-primary">Prática de hoje (15 min)</div>
                    <p className="text-[12.5px] text-text-secondary">{cur.application}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playFeedback('success');
                      const next = isDone
                        ? completedStudies.filter((x) => x !== cur.id)
                        : [...completedStudies, cur.id];
                      setCompletedStudies(next);
                      try {
                        localStorage.setItem('medusa_spiritual_studies_v1', JSON.stringify(next));
                      } catch {}
                    }}
                    className={`shrink-0 px-4 py-2 rounded-xl text-[12px] font-semibold border transition-colors ${
                      isDone
                        ? 'bg-medusa-support text-[#1C2420] border-medusa-support'
                        : 'bg-surface border-border/70 text-text-primary hover:border-medusa-primary'
                    }`}
                  >
                    {isDone ? 'Estudo concluído ✓' : 'Concluir estudo'}
                  </button>
                </div>
              </section>
            );
          })()}
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBVIEW 1: ESCRITURA VIVA (HOME OFICIAL DE ESPIRITUAL)     */}
      {/* ========================================================= */}
      {subView === 'escritura' && (
        <div className="flex flex-col gap-8 animate-in fade-in duration-300">
          {/* Seletor de Livros & Passagens */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {SCRIPTURE_PASSAGES.map((p) => {
              const isSelected = p.id === selectedPassageId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedPassageId(p.id);
                    playFeedback('press');
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-[12px] font-mono transition-all border shadow-subtle ${
                    isSelected
                      ? 'bg-surface font-bold text-text-primary border-[#71DBD2] ring-1 ring-[#71DBD2]/40'
                      : 'bg-surface border-border/70 text-text-muted hover:text-text-primary'
                  }`}
                >
                  {p.book} {p.chapter} ({p.reference.split(' ')[1]})
                </button>
              );
            })}
          </div>

          {/* Texto Bíblico Formatado com Versículos Numerados */}
          <section
            aria-label="Texto da Escritura"
            className="p-6 sm:p-10 rounded-3xl bg-surface border border-border/70 shadow-calm flex flex-col gap-6"
          >
            <div className="border-b border-border/40 pb-4">
              <span className="text-[10px] font-mono uppercase tracking-widest text-text-muted block">
                Tema: {passage.theme}
              </span>
              <p className="text-[13px] text-text-secondary leading-relaxed pt-1">
                {passage.summary}
              </p>
            </div>

            <div className="space-y-4 text-base sm:text-lg leading-relaxed text-text-primary font-serif">
              {passage.verses.map((v) => {
                const isFocused = v.number === focusedVerseNumber;

                return (
                  <div
                    key={v.number}
                    onClick={() => {
                      setFocusedVerseNumber(v.number);
                      playFeedback('press');
                    }}
                    className={`p-3 rounded-2xl transition-all duration-300 cursor-pointer flex items-baseline gap-3 ${
                      isFocused
                        ? 'bg-surface-elevated border border-[#71DBD2]/50 shadow-calm ring-1 ring-[#71DBD2]/30 pl-4'
                        : 'hover:bg-surface-secondary/40'
                    }`}
                  >
                    <span className="text-xs font-mono font-bold text-[#71DBD2] flex-shrink-0 select-none">
                      {v.number}
                    </span>
                    <p className={`flex-1 ${isFocused ? 'font-medium' : 'text-text-secondary'}`}>
                      {v.text}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Painel de Foco e Reflexão do Versículo Selecionado */}
            {focusedVerse && (
              <div className="mt-4 p-5 rounded-2xl bg-surface-secondary/40 border border-border/60 flex flex-col gap-3 font-sans animate-in fade-in duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase font-bold text-text-muted">
                    Reflexão · Versículo {focusedVerse.number}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNoteVerse(focusedVerse.number);
                      setNoteDraft(userNotes[focusedVerse.number] || '');
                    }}
                    className="text-[11px] font-mono text-[#71DBD2] hover:underline"
                  >
                    {userNotes[focusedVerse.number] ? 'Editar reflexão' : 'Adicionar reflexão'}
                  </button>
                </div>

                <p className="text-[13px] text-text-secondary leading-relaxed">
                  {focusedVerse.reflection}
                </p>

                {/* Caixa de Anotação Reflexiva */}
                {editingNoteVerse === focusedVerse.number ? (
                  <div className="space-y-2 pt-2 border-t border-border/40">
                    <textarea
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Escreva sua oração ou aplicação prática pessoal deste versículo..."
                      rows={3}
                      className="w-full p-3 rounded-xl bg-surface border border-border/70 text-[12px] text-text-primary focus:outline-none focus:border-[#71DBD2]"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingNoteVerse(null)}
                        className="px-3 py-1.5 text-[11px] font-mono text-text-muted"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveNote(focusedVerse.number)}
                        className="px-4 py-1.5 rounded-xl bg-[#71DBD2] hover:bg-[#71DBD2]/90 text-[#1C2420] text-[12px] font-bold shadow-subtle"
                      >
                        Salvar Anotação
                      </button>
                    </div>
                  </div>
                ) : (
                  userNotes[focusedVerse.number] && (
                    <div className="p-3 rounded-xl bg-surface border border-border/50 text-[12px] text-text-primary italic">
                      &quot;{userNotes[focusedVerse.number]}&quot;
                    </div>
                  )
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBVIEW 2: PLANOS DE LEITURA                             */}
      {/* ========================================================= */}
      {subView === 'planos' && (
        <div className="flex flex-col gap-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-border/50 pb-4">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-text-muted block">
                Constância &amp; Continuidade Bíblica
              </span>
              <p className="text-[13px] text-text-secondary">
                Planos de leitura estruturados por livros temáticos e cronologia da fé.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {plans.map((plan) => {
              const progressPct = Math.round((plan.completedDays / plan.durationDays) * 100);

              return (
                <div
                  key={plan.id}
                  className="p-6 rounded-2xl bg-surface border border-border/70 shadow-calm flex flex-col gap-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-surface-secondary text-text-secondary">
                          {plan.category}
                        </span>
                        <span className="text-[11px] font-mono text-text-muted">
                          Dia {plan.completedDays} de {plan.durationDays}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-text-primary">
                        {plan.title}
                      </h3>
                      <p className="text-[12px] text-text-secondary">
                        Leitura de hoje: <strong>{plan.currentReadingReference}</strong> ({plan.currentDayTitle})
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleTogglePlanToday(plan.id)}
                      className={`px-4 py-2 rounded-xl text-[12px] font-bold font-mono transition-all flex items-center gap-1.5 self-start sm:self-auto shadow-subtle ${
                        plan.todayCompleted
                          ? 'bg-[#ADE4B5] text-[#1C2420]'
                          : 'bg-surface border border-border/70 hover:border-[#71DBD2] text-text-primary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        {plan.todayCompleted ? 'check_circle' : 'circle'}
                      </span>
                      <span>{plan.todayCompleted ? 'Lido Hoje' : 'Marcar como Lido'}</span>
                    </button>
                  </div>

                  <div className="space-y-1 pt-2 border-t border-border/40">
                    <div className="w-full bg-surface-secondary h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-[#71DBD2] h-full rounded-full transition-all duration-500"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] font-mono text-text-muted pt-0.5">
                      <span>Progresso: {progressPct}%</span>
                      <span>{plan.durationDays - plan.completedDays} dias restantes</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBVIEW 3: MEMÓRIA BÍBLICA & RETENÇÃO (SRS)               */}
      {/* ========================================================= */}
      {subView === 'memoria' && (
        <div className="flex flex-col gap-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-border/50 pb-4">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-text-muted block">
                Ocultação Progressiva de Palavras
              </span>
              <p className="text-[13px] text-text-secondary">
                Guarde a Palavra no coração ocultando partes do versículo e revelando ao clique.
              </p>
            </div>

            {/* Seletor de Nível de Ocultação */}
            <div className="flex items-center gap-1">
              {([25, 50, 75, 100] as const).map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => {
                    setHidePercent(pct);
                    setRevealedWords(new Set());
                    playFeedback('press');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all border ${
                    hidePercent === pct
                      ? 'bg-[#1C2420] text-[#FAFDF5] font-bold shadow-subtle'
                      : 'bg-surface border-border/60 text-text-muted hover:text-text-primary'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          {/* Cartão de Memorização Ativo */}
          <div className="p-8 rounded-3xl bg-surface border border-border/70 shadow-calm flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold text-[#71DBD2] uppercase">
                {activeMemoryCard.reference} · {activeMemoryCard.theme}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface-secondary text-text-secondary">
                Nível: {activeMemoryCard.retentionLevel}
              </span>
            </div>

            {/* Texto com Palavras Ocultadas / Interativas */}
            <div className="text-xl sm:text-2xl font-serif leading-relaxed text-text-primary flex flex-wrap gap-2 py-4">
              {activeMemoryCard.fullText.split(' ').map((word, idx) => {
                const cleanWord = word.replace(/[^a-zA-ZÀ-ÿ]/g, '');
                const shouldHide = activeMemoryCard.keyWords.includes(cleanWord);
                const isRevealed = revealedWords.has(`${idx}-${cleanWord}`);

                if (shouldHide && !isRevealed) {
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleWordReveal(`${idx}-${cleanWord}`)}
                      className="px-2 py-0.5 rounded-lg bg-surface-secondary/90 hover:bg-[#FFF18C]/60 text-transparent border border-border/70 select-none transition-all cursor-pointer font-sans text-sm inline-block"
                      title="Clique para revelar a palavra"
                    >
                      {word}
                    </button>
                  );
                }

                return (
                  <span
                    key={idx}
                    className={shouldHide && isRevealed ? 'text-[#18534B] dark:text-[#ADE4B5] font-bold' : ''}
                  >
                    {word}
                  </span>
                );
              })}
            </div>

            {/* Avaliação de Retenção Espaçada */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-border/40">
              <span className="text-[11px] font-mono text-text-muted">
                Avalie sua retenção ao recitar mentalmente:
              </span>

              <div className="flex items-center gap-2 flex-wrap">
                {(['errei', 'dificil', 'bom'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleReviewMemory(g)}
                    className="px-3 py-1.5 rounded-xl bg-surface border border-border/70 hover:border-border text-xs font-mono font-medium text-text-secondary"
                  >
                    {GRADE_LABEL[g]}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleReviewMemory('facil')}
                  className="px-4 py-1.5 rounded-xl bg-[#ADE4B5] hover:bg-[#ADE4B5]/90 text-[#1C2420] text-xs font-mono font-bold"
                >
                  Fácil
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBVIEW 4: ORAÇÃO CONTEMPLATIVA & SILÊNCIO                */}
      {/* ========================================================= */}
      {subView === 'oracao' && (
        <div className="flex flex-col items-center justify-center gap-8 py-6 text-center animate-in fade-in duration-700">
          {/* Versículo Âncora */}
          <div className="space-y-1 max-w-xl">
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#ADE4B5] font-semibold">
              Versículo Âncora do Silêncio
            </span>
            <p className="text-xl sm:text-2xl font-serif italic text-[#FAFDF5]">
              &quot;Aquietai-vos e sabei que eu sou Deus.&quot;
            </p>
            <span className="text-xs font-mono opacity-60">Salmo 46:10</span>
          </div>

          {/* CÍRCULO VIVO DE RESPIRAÇÃO GUIADA (4 TEMPOS REAIS) */}
          <div className="relative w-64 h-64 flex items-center justify-center my-4">
            {/* Círculo Externo com Escala Suave */}
            <div
              className={`absolute rounded-full border border-[#ADE4B5]/30 transition-all duration-1000 ease-in-out ${
                breathPhase === 'inspira'
                  ? 'w-60 h-60 bg-[#ADE4B5]/10 scale-105'
                  : breathPhase === 'retém1'
                  ? 'w-60 h-60 bg-[#ADE4B5]/15 scale-105'
                  : breathPhase === 'expira'
                  ? 'w-44 h-44 bg-[#ADE4B5]/5 scale-90'
                  : 'w-44 h-44 bg-[#ADE4B5]/5 scale-90'
              }`}
            />

            {/* Núcleo Central de Respiração */}
            <div className="relative z-10 flex flex-col items-center justify-center space-y-1">
              <span className="text-sm font-mono font-bold tracking-widest uppercase text-[#ADE4B5]">
                {breathPhase === 'inspira'
                  ? 'INSPIRA'
                  : breathPhase === 'retém1'
                  ? 'RETÉM'
                  : breathPhase === 'expira'
                  ? 'EXPIRA'
                  : 'RETÉM'}
              </span>
              <span className="text-3xl font-extrabold font-mono text-[#FAFDF5] tabular-nums">
                {breathSeconds}s
              </span>
              <span className="text-[10px] font-mono opacity-60">
                Silêncio: {Math.floor(silenceSeconds / 60)}m {silenceSeconds % 60}s
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleFinishPrayer}
            disabled={silenceSeconds < 10}
            className="px-4 py-2 rounded-xl border border-[#ADE4B5]/40 text-[#ADE4B5] text-xs font-mono font-semibold disabled:opacity-40"
          >
            Concluir e registrar oração
          </button>

          {/* Intenções de Oração do Dia */}
          <div className="w-full max-w-xl text-left bg-[#18201D] border border-border/40 p-5 rounded-2xl space-y-3">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#ADE4B5] font-bold block">
              Intenções Perante Deus
            </span>

            <div className="space-y-2">
              {intentions.map((intent) => (
                <div
                  key={intent.id}
                  className="p-3 rounded-xl bg-[#111614] border border-border/30 flex items-center justify-between text-xs"
                >
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-mono uppercase text-[#ADE4B5]">
                      {intent.category}
                    </span>
                    <p className="text-[#FAFDF5]">{intent.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIntentions((prev) =>
                        prev.map((i) =>
                          i.id === intent.id ? { ...i, isAnswered: !i.isAnswered } : i
                        )
                      );
                      playFeedback('success');
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono transition-colors ${
                      intent.isAnswered
                        ? 'bg-[#ADE4B5] text-[#1C2420] font-bold'
                        : 'bg-surface-secondary text-text-muted hover:text-[#FAFDF5]'
                    }`}
                  >
                    {intent.isAnswered ? 'Atendida ✓' : 'Interceder'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBVIEW 5: DIÁRIO DE GRATIDÃO & REFLEXÕES                 */}
      {/* ========================================================= */}
      {subView === 'gratidao' && (
        <div className="flex flex-col gap-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-border/50 pb-4">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-text-muted block">
                Coração Grato · Blindagem contra a Ansiedade
              </span>
              <p className="text-[13px] text-text-secondary">
                Registre os motivos diários de ação de graças perante a providência de Deus.
              </p>
            </div>
          </div>

          {/* Adicionar Motivo Rápido */}
          <div className="p-5 rounded-2xl bg-surface border border-border/70 shadow-calm flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={newMotiveDraft}
              onChange={(e) => setNewMotiveDraft(e.target.value)}
              placeholder="Pelo que você é grato a Deus hoje?"
              className="flex-1 px-4 py-2 rounded-xl bg-surface-secondary/40 border border-border/70 text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-[#71DBD2]"
              onKeyDown={(e) => e.key === 'Enter' && handleAddGratitude()}
            />
            <button
              type="button"
              onClick={handleAddGratitude}
              className="px-5 py-2 rounded-xl bg-[#ADE4B5] hover:bg-[#ADE4B5]/90 text-[#1C2420] text-xs font-bold font-mono transition-transform active:scale-95 shadow-subtle flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Agradecer</span>
            </button>
          </div>

          {/* Lista de Registros Preservados */}
          <div className="space-y-4">
            {gratitudeEntries.length === 0 && (
              <p className="text-[13px] text-text-muted" data-testid="gratitude-empty">
                Nenhum registro ainda. O que você escrever acima fica salvo neste aparelho.
              </p>
            )}
            {gratitudeEntries.map((entry) => (
              <div
                key={entry.id}
                className="p-5 rounded-2xl bg-surface border border-border/70 shadow-calm space-y-3"
              >
                <span className="text-[11px] font-mono font-bold text-text-muted uppercase flex items-center gap-2">
                  {entry.date}
                  {entry.isExample && <ProvenanceBadge kind="fixture" />}
                </span>

                <div className="space-y-2">
                  {entry.motives.map((mot, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-[13px] text-text-secondary">
                      <span className="text-[#71DBD2] select-none font-bold">●</span>
                      <p className="leading-relaxed">{mot}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
