'use client';

import { enemLessonLabs } from './labs/enemLabPolicy';
import { HYDROLOGY_ID } from './lessons/hydrologyLesson';
import './lesson-written-layout.css';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { TrackDefinition } from './types';
import { getTrackAccent } from './trackAccent';
import { getRealModuleLesson } from './admRealLessons';
import { AnimatedIcon } from '@/components/ui/AnimatedIcon';
import {
  claimMedusaVoiceChannel,
  isMedusaVoiceChannelActive,
  releaseMedusaVoiceChannel,
} from '@/lib/voice/globalAudioCoordinator';
import { playFeedback } from '@/lib/audioFeedback';

const FactoryVisualLesson = dynamic(() => import('./FactoryVisualLesson'), { ssr: false });
const Explore = dynamic(() => import('./labs/Explore'));
const LabSkeleton = () => (
  <div className="w-full h-56 rounded-3xl bg-surface-secondary/50 border border-border/60 animate-pulse flex items-center justify-center text-[12px] font-mono text-text-muted">
    Carregando simulador interativo...
  </div>
);

// Lazy loading (code-splitting) de todos os laboratórios pesados — derruba o First Load JS!
const AdmProducaoUnitLab = dynamic(() => import('./labs/AdmProducaoLabs').then((m) => m.AdmProducaoUnitLab), { ssr: false, loading: LabSkeleton });
const AdmDemandaUnitLab = dynamic(() => import('./labs/AdmDemandaLabs').then((m) => m.AdmDemandaUnitLab), { ssr: false, loading: LabSkeleton });
const AdmFinancasUnitLab = dynamic(() => import('./labs/AdmFinancasLabs').then((m) => m.AdmFinancasUnitLab), { ssr: false, loading: LabSkeleton });
const AdmPsicologiaUnitLab = dynamic(() => import('./labs/AdmPsicologiaLabs').then((m) => m.AdmPsicologiaUnitLab), { ssr: false, loading: LabSkeleton });
const InteractiveTransversaisLab = dynamic(() => import('./InteractiveTransversaisLab').then((m) => m.InteractiveTransversaisLab), { ssr: false, loading: LabSkeleton });
const EcologyVisualLesson = dynamic(() => import('./EcologyVisualLesson'), { ssr: false, loading: LabSkeleton });
const EnemProportionalityExamples = dynamic(() => import('./EnemProportionalityExamples'), { ssr: false, loading: LabSkeleton });
const EnemProportionalityLab = dynamic(() => import('./EnemProportionalityLab'), { ssr: false, loading: LabSkeleton });
const EnemLanguageLab = dynamic(() => import('./EnemLanguageLab'), { ssr: false, loading: LabSkeleton });
const HydrologyLab = dynamic(() => import('./HydrologyLab'), { ssr: false, loading: LabSkeleton });
const EnemHumanitiesLab = dynamic(() => import('./EnemHumanitiesLab'), { ssr: false, loading: LabSkeleton });
const EnemGeneticsLab = dynamic(() => import('./EnemGeneticsLab'), { ssr: false, loading: LabSkeleton });
const EnemGeometryLab = dynamic(() => import('./EnemGeometryLab'), { ssr: false, loading: LabSkeleton });
const EnemCircuitLab = dynamic(() => import('./EnemCircuitLab'), { ssr: false, loading: LabSkeleton });
const EnemStatisticsLab = dynamic(() => import('./EnemStatisticsLab'), { ssr: false, loading: LabSkeleton });
const EnemOrganicLab = dynamic(() => import('./EnemOrganicLab'), { ssr: false, loading: LabSkeleton });
const EnemStoichiometryLab = dynamic(() => import('./EnemStoichiometryLab'), { ssr: false, loading: LabSkeleton });
const EnemSolutionsLab = dynamic(() => import('./EnemSolutionsLab'), { ssr: false, loading: LabSkeleton });
const EnemScienceLab = dynamic(() => import('./EnemScienceLab'), { ssr: false, loading: LabSkeleton });
const EnemBiologyBlenderLab = dynamic(() => import('./EnemBiologyBlenderLab'), { ssr: false, loading: LabSkeleton });
const EnemMedianExample = dynamic(() => import('./EnemStatisticsLab').then(m => m.EnemMedianExample), { ssr: false, loading: LabSkeleton });
const InteractiveWaveBlock = dynamic(() => import('./InteractiveWaveBlock').then((m) => m.InteractiveWaveBlock), { ssr: false, loading: LabSkeleton });
const InteractiveEnemElectromagneticSpectrum = dynamic(() => import('./InteractiveEnemElectromagneticSpectrum').then((m) => m.InteractiveEnemElectromagneticSpectrum), { ssr: false, loading: LabSkeleton });
const InteractiveEnglishBlock = dynamic(() => import('./InteractiveEnglishBlock').then((m) => m.InteractiveEnglishBlock), { ssr: false, loading: LabSkeleton });
const InteractiveEnglishTimelineGrammar = dynamic(() => import('./InteractiveEnglishTimelineGrammar').then((m) => m.InteractiveEnglishTimelineGrammar), { ssr: false, loading: LabSkeleton });

interface LessonWrittenContentProps {
  trackDef: TrackDefinition;
  activeModuleId?: string | null;
  onAskTutor: () => void;
}

/**
 * Aula Escrita Dinâmica & Interativa (Camada 1 + Camada 2):
 * - Barra viva de progresso de leitura no topo
 * - Pontos essenciais clicáveis ("Entendi ") com progresso de domínio
 * - Comparações em modo Active Recall (clique para revelar / testar memória)
 * - Fórmulas com termos clicáveis
 * - Micro-checkpoint relâmpago (1 pergunta real no meio da aula com feedback sonoro)
 * - Mini-flashcards interativos na própria leitura
 * - Simulador SVG 60fps específico para cada uma das 5 disciplinas de ADM!
 */
export function LessonWrittenContent({ trackDef, activeModuleId, onAskTutor }: LessonWrittenContentProps) {
  const accent = getTrackAccent(trackDef.id);
  const writtenLesson = trackDef.writtenLesson;
  const realModule = getRealModuleLesson(activeModuleId);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [readProgress, setReadProgress] = useState(0);
  const [masteredPointIds, setMasteredPointIds] = useState<string[]>([]);
  const [recallMode, setRecallMode] = useState(false);
  const [revealedCards, setRevealedCards] = useState<Record<string, boolean>>({});
  const [checkpointChoice, setCheckpointChoice] = useState<string | null>(null);
  const [activeFormulaToken, setActiveFormulaToken] = useState<string | null>(null);
  const [flippedFlashcards, setFlippedFlashcards] = useState<Record<number, boolean>>({});

  // Áudio-Resumo da Aula sob demanda com prefetch + cache em memória (sem pausa lenta nem sobreposição)
  const [ttsState, setTtsState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [ttsChunkInfo, setTtsChunkInfo] = useState<string>('');
  const [activeGlossaryId, setActiveGlossaryId] = useState<string | null>(null);
  const ttsRunIdRef = useRef<number>(0);
  const ttsAbortCtrlRef = useRef<AbortController | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const ttsBlobCacheRef = useRef<Map<string, Blob>>(new Map());

  const stopAudioSummary = () => {
    ttsRunIdRef.current += 1;
    if (ttsAbortCtrlRef.current) {
      ttsAbortCtrlRef.current.abort();
      ttsAbortCtrlRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current.pause();
      audioElRef.current.src = '';
      audioElRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setTtsState('idle');
    setTtsChunkInfo('');
  };

  // Reset limpo ao trocar de módulo/aula ou desmontar
  useEffect(() => {
    stopAudioSummary();
    setReadProgress(0);
    setMasteredPointIds([]);
    setRecallMode(false);
    setRevealedCards({});
    setCheckpointChoice(null);
    setActiveFormulaToken(null);
    setFlippedFlashcards({});
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    return () => stopAudioSummary();
  }, [activeModuleId, trackDef.lesson.topic]);

  const handleToggleAudioSummary = async () => {
    if (ttsState !== 'idle') {
      stopAudioSummary();
      playFeedback('close');
      return;
    }
    stopAudioSummary();
    const localRunId = ++ttsRunIdRef.current;
    const channelToken = claimMedusaVoiceChannel(stopAudioSummary);
    const isCancelled = () =>
      localRunId !== ttsRunIdRef.current || !isMedusaVoiceChannelActive(channelToken);

    playFeedback('action');
    setTtsState('loading');

    const rawChunks: string[] = [
      `${trackDef.lesson.discipline}. ${trackDef.lesson.topic}. ${realModule?.simpleAnalogy || writtenLesson?.intro || ''}`,
      ...trackDef.summaryPoints.slice(0, 3).map((p) => `${p.title}. ${p.text}`),
      ...(realModule?.examTip ? [`Dica de prova. ${realModule.examTip}`] : []),
    ]
      .map((s) => s.replace(/\s+/g, ' ').trim().slice(0, 285))
      .filter((s) => s.length > 10);

    const fetchChunkBlob = async (text: string, signal: AbortSignal): Promise<Blob | null> => {
      const cached = ttsBlobCacheRef.current.get(text);
      if (cached) return cached;
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mascotId: 'gemini', text }),
          signal,
        });
        if (!res.ok) return null;
        const blob = await res.blob();
        if (blob.size > 150) {
          ttsBlobCacheRef.current.set(text, blob);
          return blob;
        }
        return null;
      } catch {
        return null;
      }
    };

    // Prefetch do próximo bloco enquanto o atual toca para eliminar lentidão entre frases
    let nextBlobPromise: Promise<Blob | null> | null =
      rawChunks.length > 0
        ? fetchChunkBlob(rawChunks[0], (ttsAbortCtrlRef.current = new AbortController()).signal)
        : null;

    for (let i = 0; i < rawChunks.length; i++) {
      if (isCancelled()) break;
      setTtsChunkInfo(`${i + 1}/${rawChunks.length}`);
      const currentPromise = nextBlobPromise;
      if (i + 1 < rawChunks.length) {
        const nextCtrl = new AbortController();
        ttsAbortCtrlRef.current = nextCtrl;
        nextBlobPromise = fetchChunkBlob(rawChunks[i + 1], nextCtrl.signal);
      } else {
        nextBlobPromise = null;
      }

      const blob = currentPromise ? await currentPromise : null;
      if (isCancelled()) break;

      if (blob) {
        const url = URL.createObjectURL(blob);
        setTtsState('playing');
        await new Promise<void>((resolve) => {
          const audio = new Audio(url);
          audioElRef.current = audio;
          const done = () => {
            if (audioElRef.current === audio) audioElRef.current = null;
            URL.revokeObjectURL(url);
            resolve();
          };
          audio.onended = done;
          audio.onerror = done;
          audio.play().catch(done);
        });
      } else if (typeof window !== 'undefined' && 'speechSynthesis' in window && !isCancelled()) {
        window.speechSynthesis.cancel();
        setTtsState('playing');
        await new Promise<void>((resolve) => {
          const utter = new SpeechSynthesisUtterance(rawChunks[i]);
          utter.lang = 'pt-BR';
          utter.rate = 1.05;
          utter.onend = () => resolve();
          utter.onerror = () => resolve();
          window.speechSynthesis.speak(utter);
        });
      }
    }
    if (!isCancelled()) {
      releaseMedusaVoiceChannel(channelToken);
      setTtsState('idle');
      setTtsChunkInfo('');
    }
  };

  const jumpToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      playFeedback('navigation');
    }
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setReadProgress(100);
      return;
    }
    setReadProgress(Math.min(100, Math.round((el.scrollTop / maxScroll) * 100)));
  };

  const checkpointQuestion = useMemo(() => {
    const list = realModule?.exercises?.length ? realModule.exercises : trackDef.exerciseQuestions;
    return list?.[0] ?? null;
  }, [realModule?.exercises, trackDef.exerciseQuestions]);

  const previewFlashcards = useMemo(() => {
    if (realModule?.flashcards?.length) return realModule.flashcards.slice(0, 3);
    return [];
  }, [realModule?.flashcards]);

  const themeAtmosphereClass = useMemo(() => {
    const key = `${activeModuleId || ''} ${trackDef.lesson.discipline} ${trackDef.lesson.topic}`.toLowerCase();
    if (key.includes('ecologia') || key.includes('bio') || key.includes('água') || key.includes('lago')) {
      return 'bg-[radial-gradient(680px_280px_at_12%_0%,rgba(148,223,200,0.22),transparent_70%),radial-gradient(560px_260px_at_88%_6%,rgba(154,203,245,0.2),transparent_70%)] dark:bg-[radial-gradient(680px_280px_at_12%_0%,rgba(148,223,200,0.09),transparent_70%),radial-gradient(560px_260px_at_88%_6%,rgba(154,203,245,0.08),transparent_70%)]';
    }
    if (key.includes('física') || key.includes('onda') || key.includes('eletro') || trackDef.id === 'ingles') {
      return 'bg-[radial-gradient(680px_280px_at_15%_0%,rgba(154,203,245,0.22),transparent_70%),radial-gradient(560px_260px_at_88%_6%,rgba(198,183,245,0.16),transparent_70%)] dark:bg-[radial-gradient(680px_280px_at_15%_0%,rgba(154,203,245,0.09),transparent_70%),radial-gradient(560px_260px_at_88%_6%,rgba(198,183,245,0.08),transparent_70%)]';
    }
    if (key.includes('finan') || key.includes('dre') || key.includes('contab') || key.includes('demanda')) {
      return 'bg-[radial-gradient(680px_280px_at_12%_0%,rgba(148,223,200,0.2),transparent_70%),radial-gradient(560px_260px_at_88%_6%,rgba(242,207,160,0.18),transparent_70%)] dark:bg-[radial-gradient(680px_280px_at_12%_0%,rgba(148,223,200,0.08),transparent_70%),radial-gradient(560px_260px_at_88%_6%,rgba(242,207,160,0.08),transparent_70%)]';
    }
    return 'bg-[radial-gradient(680px_280px_at_14%_0%,rgba(242,207,160,0.18),transparent_70%),radial-gradient(560px_260px_at_86%_6%,rgba(154,203,245,0.16),transparent_70%)] dark:bg-[radial-gradient(680px_280px_at_14%_0%,rgba(242,207,160,0.07),transparent_70%),radial-gradient(560px_260px_at_86%_6%,rgba(154,203,245,0.07),transparent_70%)]';
  }, [activeModuleId, trackDef.lesson.discipline, trackDef.lesson.topic, trackDef.id]);

  const glossaryTerms = useMemo(
    () => trackDef.summaryPoints.slice(0, 5).map((p) => ({ id: p.id, term: p.title, explanation: p.text })),
    [trackDef.summaryPoints],
  );
  const activeGlossary = glossaryTerms.find((g) => g.id === activeGlossaryId) || null;

  // Legacy discipline-wide abstract renders intentionally hidden pending lesson-specific replacements.
  if (!writtenLesson) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 p-8 text-center">
        <AnimatedIcon name="auto_stories" size={28} className="text-text-muted" />
        <p className="text-[12px] text-text-muted max-w-xs">
          O conteúdo escrito desta aula ainda não foi produzido. Volte para &quot;Vídeo&quot; ou &quot;Vídeo + Aula&quot;.
        </p>
      </div>
    );
  }

  const isFaculdade = trackDef.id === 'faculdade';
  const isVestibular = trackDef.id === 'vestibular';
  const isIngles = trackDef.id === 'ingles';

  const enemLabs = isVestibular ? enemLessonLabs(activeModuleId) : [];
  const experiment = enemLabs.includes('spring') ? 'spring' : enemLabs.includes('curve') ? 'curve' : null;
  const hasSimulator = isFaculdade || isIngles || enemLabs.length > 0 || (isVestibular && activeModuleId === HYDROLOGY_ID);

  // Roteamento 1-para-1 por UNIDADE (zero repetição genérica entre aulas da mesma matéria!)
  const disciplineCode = realModule?.disciplineCode || 'ADM-PROD';
  const renderFaculdadeLab = () => {
    if (!isFaculdade) return null;
    if (activeModuleId === 'fac-mod-1' || realModule?.moduleId === 'fac-mod-1') return <FactoryVisualLesson />;
    if (disciplineCode === 'ADM-DEMANDA' || activeModuleId?.startsWith('dem-')) {
      return <AdmDemandaUnitLab moduleId={activeModuleId} />;
    }
    if (disciplineCode === 'ADM-FIN' || activeModuleId?.startsWith('fin-')) {
      return <AdmFinancasUnitLab moduleId={activeModuleId} />;
    }
    if (disciplineCode === 'ADM-PSIC' || activeModuleId?.startsWith('psic-')) {
      return <AdmPsicologiaUnitLab moduleId={activeModuleId} />;
    }
    if (disciplineCode === 'ADM-TRANSV' || activeModuleId?.startsWith('transv-')) {
      return <InteractiveTransversaisLab moduleId={activeModuleId} />;
    }
    return <AdmProducaoUnitLab moduleId={activeModuleId} />;
  };

  const togglePointMastered = (id: string) => {
    playFeedback('toggle');
    setMasteredPointIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const totalPoints = trackDef.summaryPoints.length;
  const masteredCount = masteredPointIds.length;

  return (
    <div ref={scrollRef} onScroll={handleScroll} id="lesson-written-content" className={`flex-1 overflow-y-auto w-full relative ${themeAtmosphereClass}`}>
      {/* Barra Viva de Progresso + Salto Rápido + Áudio-Resumo TTS */}
      <div className="bg-surface/95 border-b border-border/60 px-4 sm:px-8 py-2 flex items-center justify-between gap-2.5 flex-wrap">
        <div className="flex items-center gap-2.5 flex-1 min-w-[160px]">
          <span className="text-[10.5px] font-mono font-bold text-medusa-primary tabular-nums shrink-0">
            {readProgress}%
          </span>
          <div className="h-1.5 flex-1 max-w-[140px] rounded-full bg-surface-secondary overflow-hidden">
            <div
              className="h-full rounded-full bg-medusa-primary transition-all duration-200"
              style={{ width: `${Math.max(4, readProgress)}%` }}
            />
          </div>
          {/* Índice rápido de salto */}
          <div className="lesson-quick-index hidden items-center gap-1 text-[10.5px] font-mono">
            {[
              { id: 'sec-pontos', label: 'Conceitos' },
              ...(hasSimulator ? [{ id: 'sec-simulador', label: 'Simulador' }] : []),
              { id: 'sec-checkpoint', label: 'Checkpoint' },
              { id: 'sec-flashcards', label: 'Flashcards' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => jumpToSection(s.id)}
                className="px-2 py-0.5 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-secondary transition-colors"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lesson-toolbar-actions flex flex-wrap items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={handleToggleAudioSummary}
            className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border transition-colors whitespace-nowrap flex items-center gap-1 ${
              ttsState !== 'idle'
                ? 'bg-amber-400 text-[#1C2420] border-amber-400'
                : 'bg-surface-secondary border-border/70 text-text-secondary hover:text-text-primary'
            }`}
            title="Ouvir o resumo narrado desta aula para descansar a vista"
          >
            <span className="material-symbols-outlined text-[13px]">
              {ttsState === 'idle' ? 'headphones' : ttsState === 'loading' ? 'hourglass_top' : 'stop_circle'}
            </span>
            <span>
              {ttsState === 'idle'
                ? 'Ouvir Resumo'
                : ttsState === 'loading'
                  ? `Gerando ${ttsChunkInfo}...`
                  : `Parar (${ttsChunkInfo})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setRecallMode((v) => !v);
              if (!recallMode) requestAnimationFrame(() => scrollRef.current?.querySelector('[data-recall]')?.scrollIntoView({block:'nearest'}));
              setRevealedCards({});
              playFeedback('toggle');
            }}
            className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold border transition-colors whitespace-nowrap flex items-center gap-1 ${
              recallMode
                ? 'bg-medusa-primary text-[#1C2420] border-medusa-primary'
                : 'bg-surface-secondary border-border/70 text-text-secondary hover:text-text-primary'
            }`}
            aria-pressed={recallMode}
            disabled={!totalPoints && !writtenLesson.blocks.some(b => ['example','application','comparison'].includes(b.type) && b.items?.length)}
            title="Tente explicar o conceito e depois revele a resposta"
          >
            <span className="material-symbols-outlined text-[13px]">{recallMode ? 'visibility' : 'psychology'}</span>
            <span>{recallMode ? 'Modo Teste' : 'Testar Memória'}</span>
          </button>
        </div>
      </div>

      <article className="lesson-written-layout w-full min-w-0 flex flex-col">
        {/* 1. Abertura Editorial em Largura Útil (sem título repetido nem banner 3D genérico) */}
        <header className="lesson-editorial stagger-item border-b border-border/60 pb-5" data-support={Boolean(glossaryTerms.length || realModule?.simpleAnalogy)}>
          <div className="lesson-editorial-main flex flex-col gap-3 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[11px] font-mono font-bold uppercase tracking-wider ${accent.text}`}>
                {trackDef.lesson.discipline}
              </span>
              <span className="text-text-muted/40">•</span>
              <span className="text-[11px] font-mono text-text-muted">{trackDef.lesson.estimatedDuration}</span>
              {realModule?.sourceVerification && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-secondary/80 border border-border/70 text-[10.5px] font-mono text-text-secondary">
                  <span className="material-symbols-outlined text-[13px] text-medusa-primary">verified</span>
                  <span>{realModule.sourceVerification}</span>
                </span>
              )}
            </div>

            {realModule?.sessionObjective && (
              <div className="px-4 py-3 rounded-2xl bg-surface/85 border border-border/60 text-[13px] text-text-secondary leading-relaxed">
                <strong className="text-text-primary">Objetivo desta aula: </strong>
                {realModule.sessionObjective}
              </div>
            )}

            <p className="text-[14.5px] sm:text-[15.5px] text-text-secondary leading-relaxed font-normal">
              {writtenLesson.intro}
            </p>
          </div>

          {(glossaryTerms.length > 0 || realModule?.simpleAnalogy) && (
            <div className="lesson-editorial-support flex flex-col gap-4 min-w-0">
              {glossaryTerms.length > 0 && (
                <div className="pt-0.5 space-y-2">
                  <span className="text-[10.5px] font-mono uppercase tracking-wider text-text-muted">
                    Termos-chave da aula (toque para explicar)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {glossaryTerms.map((g) => {
                      const open = activeGlossaryId === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onMouseEnter={() => setActiveGlossaryId(g.id)}
                          onClick={() => {
                            playFeedback('press');
                            setActiveGlossaryId((cur) => (cur === g.id ? null : g.id));
                          }}
                          className={`px-3 py-1 rounded-full text-[11.5px] font-medium border transition-all ${
                            open
                              ? 'bg-[#94DFC8]/25 border-[#94DFC8] text-text-primary shadow-subtle'
                              : 'bg-surface/80 border-border/60 text-text-secondary hover:text-text-primary hover:border-[#94DFC8]/60'
                          }`}
                        >
                          {g.term}
                        </button>
                      );
                    })}
                  </div>
                  {activeGlossary && (
                    <div className="p-3.5 rounded-2xl bg-surface/90 backdrop-blur-md border border-[#94DFC8]/45 text-[13px] text-text-secondary leading-relaxed shadow-subtle">
                      <strong className="text-text-primary">{activeGlossary.term}:</strong> {activeGlossary.explanation}
                    </div>
                  )}
                </div>
              )}

              {realModule?.simpleAnalogy && (
                <div className="min-w-0 p-4 sm:p-5 rounded-2xl bg-medusa-primary/10 border border-medusa-primary/35 flex flex-col gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-medusa-primary font-bold">
                    <span className="material-symbols-outlined text-[16px]">lightbulb</span>
                    <span>Para entender em 15 segundos (na prática)</span>
                  </div>
                  <p className="text-[13.5px] sm:text-[14px] text-text-primary leading-relaxed">{realModule.simpleAnalogy}</p>
                </div>
              )}
            </div>
          )}
        </header>

        {/* 2. Mapa Interativo dos Pontos Principais em largura completa */}
        {trackDef.summaryPoints.length > 0 && (
          <section id="sec-pontos" className="scroll-mt-14 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-text-muted">
                {recallMode ? 'Explique de memória e toque para conferir' : 'Pontos essenciais · Marque o que já domina'}
              </span>
              <span className="text-[10.5px] font-mono text-medusa-primary font-semibold">
                {recallMode ? 'Prática sem nota' : `${masteredCount}/${totalPoints} `}
              </span>
            </div>
            <div className="lesson-points-grid grid gap-3">
              {trackDef.summaryPoints.map((pt) => {
                const key = 'point:' + pt.id;
                const isDone = recallMode ? !!revealedCards[key] : masteredPointIds.includes(pt.id);
                return (
                  <button
                    key={pt.id}
                    type="button"
                    data-recall=""
                    aria-expanded={recallMode ? isDone : undefined}
                    onClick={() => recallMode ? setRevealedCards(prev => ({...prev, [key]: !prev[key]})) : togglePointMastered(pt.id)}
                    className={`text-left p-3.5 rounded-xl border flex flex-col gap-1.5 transition-all duration-200 hover:-translate-y-0.5 ${
                      isDone
                        ? 'bg-medusa-primary/12 border-medusa-primary/60 shadow-subtle'
                        : 'bg-surface-secondary/50 border-border/60 hover:border-medusa-primary/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <div className="flex items-center gap-1.5 min-w-0 text-[13px] font-bold text-text-primary">
                        <span className="material-symbols-outlined text-[16px] text-medusa-primary">{pt.icon}</span>
                        <span>{pt.title}</span>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                          isDone
                            ? 'bg-medusa-primary border-medusa-primary text-[#1C2420]'
                            : 'border-border/70 text-transparent'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[13px]">check</span>
                      </span>
                    </div>
                    <p className="text-[12.5px] text-text-secondary leading-relaxed">{recallMode && !isDone ? 'Revelar explicação' : pt.text}</p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. Fundamento Conceitual Explicado em Detalhe */}
        {writtenLesson.blocks.some((b) => b.type === 'concept') && <div className="lesson-concepts-grid">
        {writtenLesson.blocks
          .filter((b) => b.type === 'concept')
          .map((block) => (
            <section
              key={block.id}
              className="lesson-concept min-w-0 flex flex-col gap-2.5 pl-4 border-l-2 border-medusa-primary/60 bg-surface-secondary/20 py-3 pr-4 rounded-r-xl"
            >
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-medusa-primary">
                Explicação Completa
              </span>
              <h2 className="text-lg font-bold text-text-primary">{block.title}</h2>
              <p className="text-[14px] text-text-secondary leading-relaxed">{block.body}</p>
            </section>
          ))}
        </div>}

        {/* 4. Laboratório Visual Interativo 60fps (Sob Medida por Disciplina!) */}
        {hasSimulator && (
          <section id="sec-simulador" aria-label="Laboratório Visual Interativo" className="lesson-visual-region w-full min-w-0 scroll-mt-14 flex flex-col gap-5">
            {renderFaculdadeLab()}
            {experiment && <Explore key={experiment} initial={experiment} locked />}
            {enemLabs.includes('ecology') && <EcologyVisualLesson />}
            {enemLabs.includes('proportionality') && <EnemProportionalityLab />}
            {enemLabs.includes('statistics') && <EnemStatisticsLab />}
            {enemLabs.includes('circuit') && <EnemCircuitLab />}
            {enemLabs.includes('geometry') && <EnemGeometryLab />}
            {enemLabs.includes('genetics') && <EnemGeneticsLab />}
            {enemLabs.includes('organica') && <EnemOrganicLab />}
            {enemLabs.includes('estequiometria') && <EnemStoichiometryLab />}
            {enemLabs.includes('solucoes') && <EnemSolutionsLab />}
            {(['fisiologia','termoquimica','interacoes'] as const).map(topic => enemLabs.includes(topic) && <EnemScienceLab key={topic} topic={topic} />)}
            {(['citologia','imunologia'] as const).map(topic => enemLabs.includes(topic) && <EnemBiologyBlenderLab key={topic} topic={topic} />)}
            {enemLabs.includes('language') && <EnemLanguageLab />}
            {isVestibular && activeModuleId === HYDROLOGY_ID && <HydrologyLab />}
            {(['contratualismo','era-vargas','urbanizacao'] as const).map(topic =>
              enemLabs.includes(topic) && <EnemHumanitiesLab key={topic} topic={topic} />)}
            {enemLabs.includes('waves') && <InteractiveWaveBlock />}
            {enemLabs.includes('spectrum') && <InteractiveEnemElectromagneticSpectrum />}
            {isIngles && (
              <>
                <InteractiveEnglishBlock />
                <InteractiveEnglishTimelineGrammar />
              </>
            )}
          </section>
        )}

        {/* 5. Fórmula / Estrutura-Chave com Termos Clicáveis */}
        {writtenLesson.blocks
          .filter((b) => b.type === 'formula')
          .map((block) => {
            const parts = (block.formula || '')
              .split(/[=÷×·+\-]/g)
              .map((s) => s.trim())
              .filter((s) => s.length >= 2 && s.length <= 28)
              .slice(0, 5);
            return (
              <section key={block.id} className="flex flex-col gap-3 bg-surface-secondary/40 p-5 rounded-2xl border border-border/60">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-medusa-primary/20 text-[#18534B] dark:text-[#71DBD2] flex items-center justify-center text-[14px]">
                    <AnimatedIcon name="functions" size={15} />
                  </span>
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-text-primary">
                    {block.title}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-surface border border-border font-mono text-[16px] sm:text-[17px] font-bold text-medusa-primary tracking-wide shadow-subtle flex items-baseline justify-between flex-wrap gap-2">
                  <span>{block.formula}</span>
                  {block.formulaLabel && (
                    <span className="text-[11.5px] font-sans font-normal text-text-muted">{block.formulaLabel}</span>
                  )}
                </div>

                {parts.length > 1 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10.5px] font-mono text-text-muted">Clique nos termos:</span>
                    {parts.map((tok) => (
                      <button
                        key={tok}
                        type="button"
                        onClick={() => {
                          setActiveFormulaToken((prev) => (prev === tok ? null : tok));
                          playFeedback('toggle');
                        }}
                        className={`px-2.5 py-0.5 rounded-lg text-[11px] font-mono border transition-colors ${
                          activeFormulaToken === tok
                            ? 'bg-medusa-primary text-[#1C2420] border-medusa-primary font-bold'
                            : 'bg-surface border-border/70 text-text-secondary hover:text-text-primary'
                        }`}
                      >
                        {tok}
                      </button>
                    ))}
                  </div>
                )}

                <p className="text-[13.5px] text-text-secondary leading-relaxed">{block.body}</p>
              </section>
            );
          })}

        {/* 6. Exemplos Práticos & Comparações Interativas (Active Recall) */}
        {writtenLesson.blocks.some((b) => ['example', 'application', 'comparison'].includes(b.type)) && <div className="lesson-examples-grid">
        {writtenLesson.blocks
          .filter((b) => ['example', 'application', 'comparison'].includes(b.type))
          .map((block) => (
            <section key={block.id} className={`lesson-example min-w-0 flex flex-col gap-2.5 ${block.items?.length || (!recallMode && ((activeModuleId === 'enem-mod-1' && ['em1-b3','em1-b3b','em1-b3c'].includes(block.id)) || (activeModuleId === 'enem-mod-2' && block.id === 'em2-b3'))) ? 'lesson-example-wide' : ''}`}>
              <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-text-muted">
                {block.type === 'application'
                  ? 'No Trabalho Real'
                  : block.type === 'comparison'
                    ? recallMode
                      ? 'Comparação · Clique em cada card para revelar'
                      : 'Comparação Direta'
                    : 'Exemplo Prático'}
              </span>
              <h3 className="text-base font-bold text-text-primary">{block.title}</h3>
              <p className="text-[13.5px] text-text-secondary leading-relaxed">{block.body}</p>
              {activeModuleId === 'enem-mod-1' && !recallMode && block.id === 'em1-b3' && <EnemProportionalityExamples kind="percent" />}
              {activeModuleId === 'enem-mod-1' && !recallMode && block.id === 'em1-b3b' && <EnemProportionalityExamples kind="map" />}
              {activeModuleId === 'enem-mod-1' && !recallMode && block.id === 'em1-b3c' && <EnemProportionalityExamples kind="work" />}
              {activeModuleId === 'enem-mod-2' && !recallMode && block.id === 'em2-b3' && <EnemMedianExample />}

              {block.items && block.items.length > 0 && (
                <div className={`grid grid-cols-1 sm:grid-cols-2 ${block.items.length >= 3 ? 'lg:grid-cols-3' : ''} gap-3 mt-1`}>
                  {block.items.map((item) => {
                    const cardKey = `${block.id}-${item.label}`;
                    const isHidden = recallMode && !revealedCards[cardKey];
                    return (
                      <button
                        key={item.label}
                        data-recall=""
                        aria-expanded={recallMode ? !isHidden : undefined}
                        type="button"
                        onClick={() => {
                          setRevealedCards((prev) => ({ ...prev, [cardKey]: !prev[cardKey] }));
                          playFeedback('toggle');
                        }}
                        className={`text-left p-3.5 rounded-xl border flex flex-col gap-1.5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 ${
                          isHidden
                            ? 'bg-surface-secondary/70 border-dashed border-medusa-primary/50'
                            : 'bg-surface border-border/70 hover:border-medusa-primary/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span className={`text-[10.5px] font-mono font-bold uppercase tracking-wider ${accent.text}`}>
                            {item.label}
                          </span>
                          {recallMode && (
                            <span className="text-[10px] font-mono text-text-muted">
                              {isHidden ? 'Clique p/ revelar' : 'Revelado '}
                            </span>
                          )}
                        </div>
                        <span className="text-[13px] leading-relaxed text-text-secondary">
                          {isHidden ? 'Qual é a diferença?' : item.text}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>}

        {/* 6B. Micro-Checkpoint Relâmpago (10 segundos no meio da aula!) */}
        {checkpointQuestion && (
          <section id="sec-checkpoint" className="scroll-mt-14 p-5 rounded-2xl bg-surface border border-medusa-primary/40 shadow-calm flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-medusa-primary font-bold">
                <span className="material-symbols-outlined text-[16px]">bolt</span>
                <span>Checkpoint Relâmpago (10s) · Teste se fixou!</span>
              </div>
              {checkpointChoice && (
                <span
                  className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full ${
                    checkpointChoice === checkpointQuestion.correctOptionId
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/35'
                      : 'bg-amber-500/15 text-amber-400 border border-amber-500/35'
                  }`}
                >
                  {checkpointChoice === checkpointQuestion.correctOptionId ? 'Acertou de primeira! ' : 'Quase! Veja a explicação'}
                </span>
              )}
            </div>

            <p className="text-[13.5px] font-semibold text-text-primary leading-relaxed">{checkpointQuestion.question}</p>

            <div className="lesson-checkpoint-grid grid gap-2">
              {checkpointQuestion.options.map((opt) => {
                const picked = checkpointChoice === opt.id;
                const isCorrect = opt.id === checkpointQuestion.correctOptionId;
                let style = 'bg-surface-secondary/50 border-border/70 text-text-secondary hover:border-medusa-primary/50 hover:text-text-primary';
                if (checkpointChoice) {
                  if (isCorrect) style = 'bg-emerald-500/15 border-emerald-500/60 text-text-primary font-semibold';
                  else if (picked) style = 'bg-rose-500/15 border-rose-500/60 text-text-primary';
                  else style = 'bg-surface-secondary/30 border-border/40 text-text-muted opacity-70';
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={Boolean(checkpointChoice)}
                    onClick={() => {
                      setCheckpointChoice(opt.id);
                      playFeedback(isCorrect ? 'success' : 'error');
                    }}
                    className={`text-left px-3.5 py-2.5 rounded-xl border text-[12.5px] transition-all flex items-start gap-2.5 ${style}`}
                  >
                    <span className="font-mono font-bold text-medusa-primary shrink-0">{opt.letter})</span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>

            {checkpointChoice && (
              <div className="p-3 rounded-xl bg-surface-secondary/70 border border-border/60 text-[12.5px] text-text-secondary leading-relaxed animate-fadeRise">
                <strong role="status" className="text-text-primary">
                  {checkpointChoice === checkpointQuestion.correctOptionId ? 'Acertou! ' : 'Revise o conceito. '}
                </strong>
                {checkpointChoice !== checkpointQuestion.correctOptionId && checkpointQuestion.confusionDiagnosis && <p>{checkpointQuestion.confusionDiagnosis}</p>}
                {checkpointQuestion.explanation}
              </div>
            )}
          </section>
        )}

        {/* 6C. Mini-Flashcards Viráveis na própria Aula Escrita */}
        {previewFlashcards.length > 0 && (
          <section id="sec-flashcards" className="scroll-mt-14 flex flex-col gap-3">
            <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-text-muted">
              Flashcards Rápidos desta Unidade · Clique para virar
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {previewFlashcards.map((fc, idx) => {
                const flipped = Boolean(flippedFlashcards[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setFlippedFlashcards((prev) => ({ ...prev, [idx]: !prev[idx] }));
                      playFeedback('toggle');
                    }}
                    className={`p-4 rounded-xl border text-left transition-all duration-200 hover:-translate-y-0.5 min-h-[120px] flex flex-col justify-between gap-2 ${
                      flipped
                        ? 'bg-medusa-primary/15 border-medusa-primary/60'
                        : 'bg-surface border-border/70 hover:border-medusa-primary/40'
                    }`}
                  >
                    <span className="text-[10px] font-mono uppercase font-bold text-medusa-primary">
                      {flipped ? 'Resposta ' : `Pergunta #${idx + 1} · Virar`}
                    </span>
                    <p className="text-[12.5px] text-text-primary leading-relaxed font-medium">
                      {flipped ? fc.back : fc.front}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 7. Dica de Prova / Verificação */}
        {realModule?.examTip && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/35 flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-amber-400 font-bold">
              <span className="material-symbols-outlined text-[15px]">school</span>
              <span>
                {isVestibular
                  ? 'Pegadinha e padrão real de cobrança no ENEM'
                  : isIngles
                    ? 'Ponto crítico de avaliação (Cambridge EGP / CEFR)'
                    : 'O que costuma cair na Prova A1 / A2'}
              </span>
            </div>
            <p className="text-[13px] text-text-primary leading-relaxed">{realModule.examTip}</p>
          </div>
        )}

        {/* 8. Ação Direta com a Medusa IA Unificada */}
        <div className="stagger-item flex items-center justify-between gap-3 flex-wrap px-4 py-3 rounded-2xl bg-surface border border-border/70 shadow-calm">
          <span className="text-[12.5px] font-medium text-text-primary">
            Dúvidas sobre esta aula?
          </span>
          <button
            type="button"
            id="btn-ask-tutor-from-lesson"
            onClick={onAskTutor}
            className={`btn-interactive flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-semibold ${accent.solidBg} ${accent.solidText} shadow-subtle focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none flex-shrink-0 hover:opacity-95`}
          >
            <span className="material-symbols-outlined text-[15px]">auto_awesome</span>
            <span>Medusa IA</span>
          </button>
        </div>
      </article>
    </div>
  );
}
