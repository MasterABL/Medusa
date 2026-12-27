'use client';

import React, { useEffect, useState } from 'react';
import { TRACK_DEFINITIONS } from './educationFixtures';
import { ContextPanelSection } from '@/components/shell/ContextPanelSection';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { NoticeSeverity } from './types';
import { playFeedback } from '@/lib/audioFeedback';

const NOTICE_STYLE: Record<NoticeSeverity, { icon: string; className: string }> = {
  informativo: { icon: 'info', className: 'text-[#2E7D6A] dark:text-[#94DFC8]' },
  atencao: { icon: 'error_outline', className: 'text-[#9E6F32] dark:text-[#F2CFA0]' },
  urgente: { icon: 'warning', className: 'text-medusa-alert' },
};

const URGENT_DEADLINE_LABELS = ['Terça-feira', 'Quarta-feira'];

/**
 * Painel contextual da Faculdade:
 * Contexto da disciplina ativa, Próxima Ação, Domínio real (sincronizado com módulos concluídos),
 * Revisões, Prazos, Avisos e atalho honesto para o Leitor de Materiais real (`NDocStudyImporter`) no palco.
 */
export function FaculdadeContextPanel() {
  const trackDef = TRACK_DEFINITIONS.faculdade;
  const {
    faculdadeDisciplineCode,
    openReviewModal,
    isSessionCompleted,
    sessionResultMirror,
    facultyExtraDisciplines,
    requestStartStudy,
  } = useEducationPanel();

  const [completedIds, setCompletedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('medusa_edu_completed_modules_v2');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCompletedIds(parsed);
      }
    } catch {}
  }, [faculdadeDisciplineCode, isSessionCompleted]);

  const disciplines = [...(trackDef.disciplines ?? []), ...facultyExtraDisciplines];
  const selected = disciplines.find((d) => d.code === faculdadeDisciplineCode) ?? disciplines[0];

  if (!selected) return null;

  const completedSet = new Set(completedIds);
  const contentToShow = selected.content.map((m) =>
    completedSet.has(m.id) ? { ...m, status: 'completed' as const } : m,
  );
  const completedCount = contentToShow.filter((m) => m.status === 'completed').length;
  const totalCount = contentToShow.length;
  const masteryPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const nextAction = contentToShow.find((m) => m.status !== 'completed');
  const reviewCandidates = contentToShow.filter((m) => m.status === 'completed').slice(0, 2);

  const isPrimaryDiscipline = selected.code === disciplines.find((d) => d.isActive)?.code;
  const justCompletedReview =
    isSessionCompleted && isPrimaryDiscipline && sessionResultMirror?.track === 'faculdade'
      ? {
          id: 'just-completed-faculdade',
          title: trackDef.lesson.topic,
          subtitle: selected.title,
          nextReviewDate: sessionResultMirror.nextReviewDate,
        }
      : null;

  const notices: { text: string; severity: NoticeSeverity }[] =
    selected.noticeDetails ?? selected.notices.map((text) => ({ text, severity: 'informativo' as NoticeSeverity }));

  const handleJumpToImporter = () => {
    playFeedback('navigation');
    const el = document.getElementById('ndoc-study-importer');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div id="context-panel-track-faculdade" key={selected.code} className="flex flex-col gap-6 study-summary-enter">
      {/* 1. CONTEXTO DA TRILHA — compacto */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-lg bg-[#94DFC8]/18 border border-[#94DFC8]/35 flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-[14px] text-[#2E7D6A] dark:text-[#94DFC8]">school</span>
          </span>
          <span className="text-[11px] font-semibold text-text-primary truncate">
            {selected.code} · {selected.title}
          </span>
        </div>
        <span className="text-[10px] font-mono text-text-muted flex-shrink-0">{selected.credits} créditos</span>
      </div>
      <p className="text-[11px] text-text-secondary -mt-4">{selected.dateRange}</p>

      {/* 2. PRÓXIMA AÇÃO */}
      {nextAction && (
        <ContextPanelSection label="Próxima Ação">
          {requestStartStudy ? (
            <button
              type="button"
              id="panel-next-action-faculdade"
              onClick={requestStartStudy}
              className="w-full text-left p-3.5 rounded-xl bg-[#94DFC8]/12 backdrop-blur-sm border border-[#94DFC8]/35 flex flex-col gap-1 transition-all duration-220 hover:-translate-y-0.5 hover:shadow-glass hover:border-[#94DFC8]/55 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
            >
              <h4 className="text-[13px] font-semibold text-text-primary leading-snug">{nextAction.title}</h4>
              <p className="text-[11px] text-text-secondary">
                {selected.focusDuration} · {nextAction.code}
              </p>
              <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#2E7D6A] dark:text-[#94DFC8]">
                <span className="material-symbols-outlined text-[14px]">play_circle</span>
                Iniciar sessão
              </span>
            </button>
          ) : (
            <div
              id="panel-next-action-faculdade"
              className="p-3.5 rounded-xl bg-medusa-primary/10 backdrop-blur-sm border border-medusa-primary/30 flex flex-col gap-1"
            >
              <h4 className="text-[13px] font-semibold text-text-primary leading-snug">{nextAction.title}</h4>
              <p className="text-[11px] text-text-secondary">
                {selected.focusDuration} · {nextAction.code}
              </p>
            </div>
          )}
        </ContextPanelSection>
      )}

      {/* 3. DOMÍNIO — calculado ao vivo a partir do progresso real da disciplina */}
      <ContextPanelSection label="Domínio da Disciplina Ativa">
        <div className="p-3 rounded-xl bg-surface/60 border border-border/50 flex items-baseline justify-between">
          <span className="text-2xl font-bold tracking-tight text-text-primary tabular-nums">{masteryPercent}%</span>
          <span className="text-[11px] text-text-secondary">
            {completedCount}/{totalCount} conteúdos
          </span>
        </div>
        <div className="w-full bg-surface-subtle h-1.5 rounded-full overflow-hidden mt-1.5">
          <div
            className={`${masteryPercent >= 70 ? 'bg-medusa-support' : 'bg-medusa-accent'} h-full rounded-full transition-all duration-500`}
            style={{ width: `${masteryPercent}%` }}
          />
        </div>
      </ContextPanelSection>

      {/* 4. PRÓXIMAS REVISÕES */}
      {(justCompletedReview || reviewCandidates.length > 0) && (
        <ContextPanelSection label="Próximas Revisões">
          <div id="panel-reviews-faculdade" className="flex flex-col gap-2">
            {justCompletedReview && (
              <div
                id="panel-review-just-completed"
                className="p-3 rounded-xl bg-medusa-support/10 border border-medusa-support/40 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="text-[9px] font-mono uppercase tracking-wider text-[#1B502C] dark:text-medusa-support">
                    Recém-concluída
                  </span>
                  <h5 className="text-[12px] font-semibold text-text-primary truncate">{justCompletedReview.title}</h5>
                  <p className="text-[11px] text-text-muted truncate">
                    Revisão agendada: {justCompletedReview.nextReviewDate}
                  </p>
                </div>
                <button
                  type="button"
                  id="btn-panel-review-just-completed"
                  onClick={() =>
                    openReviewModal({
                      id: justCompletedReview.id,
                      title: justCompletedReview.title,
                      subtitle: justCompletedReview.subtitle,
                      completedAt: 'Agora',
                      durationMinutes: undefined,
                    })
                  }
                  className="flex-shrink-0 text-[11px] font-mono text-[#1B502C] dark:text-medusa-support bg-medusa-support/20 px-2.5 py-1 rounded-full border border-medusa-support/40 hover:opacity-80 transition-opacity focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
                >
                  Revisar agora
                </button>
              </div>
            )}
            {reviewCandidates.map((m) => (
              <div key={m.id} className="p-3 rounded-xl bg-surface/70 border border-border/50 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h5 className="text-[12px] font-semibold text-text-primary truncate">{m.title}</h5>
                  <p className="text-[11px] text-text-muted truncate">
                    {m.code} · Próxima revisão: {trackDef.nextReviewSuggestion}
                  </p>
                </div>
                <button
                  type="button"
                  id={`btn-panel-review-${m.id}`}
                  onClick={() =>
                    openReviewModal({
                      id: m.id,
                      title: m.title,
                      subtitle: m.code,
                      completedAt: m.date,
                      durationMinutes: undefined,
                    })
                  }
                  className="flex-shrink-0 text-[11px] font-mono text-[#2E7D6A] dark:text-[#94DFC8] bg-[#94DFC8]/18 px-2.5 py-1 rounded-full border border-[#94DFC8]/35 hover:opacity-80 transition-opacity focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
                >
                  Revisão
                </button>
              </div>
            ))}
          </div>
        </ContextPanelSection>
      )}

      {/* 5. CRONOGRAMA DA SEMANA */}
      {selected.deadlines.length > 0 && (
        <ContextPanelSection label="Cronograma da Semana">
          <div className="flex flex-col gap-1.5">
            {selected.deadlines.map((dl) => {
              const isUrgent = URGENT_DEADLINE_LABELS.includes(dl.date);
              return (
                <div key={dl.id} className="flex items-center justify-between text-[12px]">
                  <span className="text-text-secondary flex items-center gap-1.5">
                    {isUrgent && <span className="material-symbols-outlined text-[14px] text-medusa-alert">warning</span>}
                    {dl.label}
                  </span>
                  <span className={`font-mono text-[11px] ${isUrgent ? 'text-medusa-alert font-semibold' : 'text-text-muted'}`}>
                    {dl.date}
                  </span>
                </div>
              );
            })}
          </div>
        </ContextPanelSection>
      )}

      {/* 6. AVISOS */}
      {notices.length > 0 && (
        <ContextPanelSection label="Avisos">
          <div id="context-panel-faculdade-notices" className="flex flex-col gap-1.5">
            {notices.map((notice, i) => {
              const style = NOTICE_STYLE[notice.severity];
              return (
                <div key={i} className="flex items-start gap-1.5 text-[12px] text-text-secondary">
                  <span className={`material-symbols-outlined text-[14px] mt-0.5 flex-shrink-0 ${style.className}`}>
                    {style.icon}
                  </span>
                  <span>{notice.text}</span>
                </div>
              );
            })}
          </div>
        </ContextPanelSection>
      )}

      {/* 7. MATERIAIS — atalho honesto para o Leitor de Materiais real no palco principal */}
      <ContextPanelSection label="Materiais" noBorder>
        <div className="rounded-xl border border-[#9ACBF5]/35 bg-[#9ACBF5]/10 p-3.5 space-y-2.5">
          <div className="flex items-start gap-2">
            <span className="material-symbols-outlined text-[18px] text-[#3B74A6] dark:text-[#9ACBF5] shrink-0 mt-0.5">
              description
            </span>
            <p className="text-[11.5px] text-text-secondary leading-snug">
              Importe PDFs, Word ou planilhas de <strong className="text-text-primary">{selected.title}</strong> no Leitor de Materiais para gerar resumo e cartões de revisão.
            </p>
          </div>
          <button
            type="button"
            onClick={handleJumpToImporter}
            className="w-full py-1.5 px-3 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11.5px] font-semibold hover:bg-[#A6E6D2] transition-colors flex items-center justify-center gap-1"
          >
            <span>Abrir Leitor de Materiais</span>
            <span className="material-symbols-outlined text-[14px]">arrow_downward</span>
          </button>
        </div>
      </ContextPanelSection>
    </div>
  );
}
