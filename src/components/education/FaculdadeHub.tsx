'use client';

import React, { useState } from 'react';
import { TrackDefinition, TrackModuleItem } from './types';
import { TrackModuleList } from './TrackModuleList';
import { CompletedActivityList } from './CompletedActivityList';
import { FsrsReviewDeck } from './FsrsReviewDeck';
import { NDocStudyImporter } from './NDocStudyImporter';
import { UnifiedTrackScheduleView } from './UnifiedTrackScheduleView';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { getTrackAccent } from './trackAccent';
import { playFeedback } from '@/lib/audioFeedback';

interface FaculdadeHubProps {
  trackDef: TrackDefinition;
  trackItems: TrackModuleItem[];
  completedModules?: string[];
  onStartModule?: (moduleId: string) => void;
}

/**
 * Hub de Faculdade — organização acadêmica. A disciplina selecionada é estado real (não só
 * apresentação): escolher outra disciplina troca a sessão em foco e o conteúdo, tudo dentro do
 * mesmo Hub — nunca uma navegação para outra tela.
 */
export function FaculdadeHub({ trackDef, trackItems, completedModules = [], onStartModule }: FaculdadeHubProps) {
  const accent = getTrackAccent(trackDef.id);
  const {
    faculdadeDisciplineCode: selectedCode,
    setFaculdadeDisciplineCode: setSelectedCode,
    facultyExtraDisciplines,
    addFaculdadeDiscipline,
    openReviewModal,
  } = useEducationPanel();

  const rawDisciplines = [...(trackDef.disciplines ?? []), ...facultyExtraDisciplines];
  const primaryCode = trackDef.disciplines?.find((d) => d.isActive)?.code;

  // Aplica completedModules em TODAS as 5 disciplinas (não só na disciplina primária ADM-PROD)
  const completedSet = new Set(completedModules);
  const trackItemsById = new Map(trackItems.map((item) => [item.id, item]));

  const disciplines = rawDisciplines.map((disc) => ({
    ...disc,
    content: disc.content.map((m) => {
      if (completedSet.has(m.id)) {
        return { ...m, status: 'completed' as const, score: m.score || 'Concluído', date: 'Salvo' };
      }
      if (disc.code === primaryCode && trackItemsById.has(m.id)) {
        return trackItemsById.get(m.id)!;
      }
      return m;
    }),
  }));

  const [hubTab, setHubTab] = useState<'disciplinas' | 'cronograma'>('disciplinas');
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newCredits, setNewCredits] = useState('4');

  const selected = disciplines.find((d) => d.code === selectedCode) ?? disciplines[0];
  const contentToShow = selected?.content ?? [];
  const completedContent = contentToShow.filter((m) => m.status === 'completed');

  const allModulesAcrossDisciplines = disciplines.flatMap((d) => d.content);
  const totalFacCompleted = allModulesAcrossDisciplines.filter((m) => m.status === 'completed').length;
  const totalFacCount = allModulesAcrossDisciplines.length;
  const overallFacPct = totalFacCount > 0 ? Math.round((totalFacCompleted / totalFacCount) * 100) : 0;

  function resetForm() {
    setNewTitle('');
    setNewCode('');
    setNewCredits('4');
    setIsAdding(false);
  }

  function handleAddDiscipline(e: React.FormEvent) {
    e.preventDefault();
    const title = newTitle.trim();
    const code = newCode.trim().toUpperCase() || title.slice(0, 3).toUpperCase();
    if (!title || disciplines.some((d) => d.code === code)) return;

    addFaculdadeDiscipline({
      code,
      title,
      dateRange: 'Período letivo atual',
      credits: Number(newCredits) || 4,
      isActive: false,
      focusTopic: 'Ainda sem tópico definido',
      focusObjective: 'Adicione conteúdo e prazos assim que o plano da disciplina estiver definido.',
      focusDuration: '—',
      content: [],
      notices: [],
      materials: [],
      deadlines: [],
    });
    setSelectedCode(code);
    resetForm();
    // Confirmação discreta de ação do usuário (Round 6 §33/§9) — categoria `action`, não
    // `completion`: adicionar uma disciplina é um passo pequeno, não o fim de uma jornada.
    playFeedback('action');
  }

  if (!selected) return null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-1 p-1 bg-surface-secondary/70 border border-border/60 rounded-xl w-fit">
        <button
          type="button"
          id="btn-faculdade-tab-disciplinas"
          onClick={() => setHubTab('disciplinas')}
          aria-pressed={hubTab === 'disciplinas'}
          className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
            hubTab === 'disciplinas'
              ? 'bg-surface text-text-primary shadow-subtle font-semibold'
              : 'text-text-muted hover:text-text-primary'
          }`}
        >
          Disciplinas &amp; Aulas
        </button>
        <button
          type="button"
          id="btn-faculdade-tab-cronograma"
          onClick={() => setHubTab('cronograma')}
          aria-pressed={hubTab === 'cronograma'}
          className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
            hubTab === 'cronograma'
              ? 'bg-surface text-text-primary shadow-subtle font-semibold'
              : 'text-text-muted hover:text-text-primary'
          }`}
        >
          Cronograma
        </button>
      </div>

      {hubTab === 'cronograma' ? (
        <UnifiedTrackScheduleView
          scopeTrack="faculdade"
          completedModules={completedModules}
          onOpenModule={onStartModule}
        />
      ) : (
        <div className="flex flex-col gap-6">
      <section aria-label="Disciplinas Ativas" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-mono font-medium uppercase tracking-widest text-text-muted">
              Disciplinas Ativas ({disciplines.length})
            </span>
            <div className="h-px bg-border/60 w-16" />
          </div>
          <span className="text-[11px] font-mono text-text-secondary tabular-nums">
            Semestre: <strong className="text-[#2E7D6A] dark:text-[#94DFC8]">{totalFacCompleted}/{totalFacCount}</strong> aulas ({overallFacPct}%)
          </span>
        </div>

        <div id="faculdade-discipline-selector" className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Selecionar disciplina">
          {disciplines.map((d) => {
            const isSelected = d.code === selectedCode;
            const dDone = d.content.filter((m) => m.status === 'completed').length;
            const dTotal = d.content.length;
            return (
              <button
                key={d.code}
                type="button"
                id={`discipline-chip-${d.code}`}
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedCode(d.code)}
                className={`btn-interactive flex items-center gap-2.5 px-3.5 py-2 rounded-full border text-[12px] transition-all focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none ${
                  isSelected
                    ? `${accent.softBg} ${accent.softBorder} ${accent.text} font-semibold shadow-subtle scale-[1.02]`
                    : 'bg-surface-secondary/50 border-border/50 text-text-secondary hover:text-text-primary hover:border-border/70'
                }`}
              >
                <span className="font-mono text-[10px] uppercase tracking-wide">{d.code}</span>
                <span className="text-text-muted/40">•</span>
                <span>{d.title}</span>
                <span className="text-text-muted/40">•</span>
                <span className="font-mono text-[10px] text-text-muted tabular-nums">
                  {dTotal > 0 ? `${dDone}/${dTotal}` : `${d.credits} créd.`}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            id="btn-add-discipline"
            onClick={() => setIsAdding((v) => !v)}
            aria-expanded={isAdding}
            aria-controls="add-discipline-form"
            className={`btn-interactive flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-dashed text-[12px] font-medium transition-all focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none ${
              isAdding
                ? `${accent.softBg} ${accent.softBorder} ${accent.text}`
                : 'border-border/60 text-text-muted hover:text-text-primary hover:border-border/90'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            Adicionar disciplina
          </button>
        </div>

        {isAdding && (
          <form
            id="add-discipline-form"
            onSubmit={handleAddDiscipline}
            className="summary-item-rise flex flex-col sm:flex-row sm:items-end gap-3 p-4 rounded-xl bg-surface border border-border/70 shadow-subtle"
          >
            <label className="flex flex-col gap-1 flex-1 min-w-0">
              <span className="text-[10px] font-mono uppercase tracking-wide text-text-muted">Nome da disciplina</span>
              <input
                autoFocus
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ex.: Contabilidade Gerencial"
                className="px-3 py-2 rounded-lg bg-surface-secondary/60 border border-border/60 text-[13px] text-text-primary placeholder:text-text-muted focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1 w-full sm:w-28">
              <span className="text-[10px] font-mono uppercase tracking-wide text-text-muted">Código</span>
              <input
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="ADM-CONTAB"
                className="px-3 py-2 rounded-lg bg-surface-secondary/60 border border-border/60 text-[13px] text-text-primary placeholder:text-text-muted focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1 w-full sm:w-24">
              <span className="text-[10px] font-mono uppercase tracking-wide text-text-muted">Créditos</span>
              <input
                type="number"
                min={1}
                max={12}
                value={newCredits}
                onChange={(e) => setNewCredits(e.target.value)}
                className="px-3 py-2 rounded-lg bg-surface-secondary/60 border border-border/60 text-[13px] text-text-primary focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
              />
            </label>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="submit"
                disabled={!newTitle.trim()}
                className={`px-4 py-2 rounded-lg text-[12px] font-semibold transition-opacity disabled:opacity-40 disabled:cursor-not-allowed ${accent.solidBg} ${accent.solidText}`}
              >
                Adicionar
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-2 rounded-lg text-[12px] text-text-muted hover:text-text-primary transition-colors"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Lista limpa de aulas da disciplina selecionada (card redundante "Sessão em Foco" removido!) */}
      <div key={selectedCode} id="faculdade-discipline-content" className="study-summary-enter flex flex-col gap-5">
        <p className="text-[12.5px] text-text-secondary leading-relaxed px-1">
          <strong className="text-text-primary">{selected.title}:</strong> {selected.focusObjective}
        </p>

        <TrackModuleList
          title={`Aulas & Conteúdos · ${selected.title}`}
          domainLabel={trackDef.domainLabel}
          items={contentToShow}
          accent={accent}
          onSelectModule={(item) => onStartModule?.(item.id)}
          onReviewModule={(item) =>
            openReviewModal({
              id: item.id,
              title: item.title,
              subtitle: `${selected.title} · ${item.code}`,
              completedAt: item.date,
            })
          }
        />

        <FsrsReviewDeck domain="faculdade" defaultSubject={selected.title} />

        <NDocStudyImporter domain="faculdade" subject={selected.title} />

        <CompletedActivityList
          sectionId="faculdade-completed-activities"
          title={`Aulas Concluídas · ${selected.title}`}
          accent={accent}
          items={completedContent.map((m) => ({
            id: m.id,
            title: m.title,
            subtitle: m.code,
            completedAt: m.date,
          }))}
        />
      </div>
        </div>
      )}
    </div>
  );
}
