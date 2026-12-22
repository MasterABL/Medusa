'use client';

import React, { useState } from 'react';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { useMedusaLiveProfile, LiveStudyTimelineItem } from '@/context/MedusaLiveProfileContext';
import { EnglishContextPanel } from './EnglishContextPanel';
import { EnemContextPanel } from './EnemContextPanel';
import { FaculdadeContextPanel } from './FaculdadeContextPanel';
import { ContextPanelSection } from '@/components/shell/ContextPanelSection';
import { playFeedback } from '@/lib/audioFeedback';
import { openDockedAIChat } from '@/lib/aiPanelBus';

const DEFAULT_STUDY_TIMELINE: LiveStudyTimelineItem[] = [
  { id: 'st-1', slot: '10:00', title: 'Fiscal · CIDE-Digital & PUC (20 min)', track: 'Fiscal', done: false },
  { id: 'st-2', slot: '10:30', title: 'Power Query · Base fictícia de notas (40 min)', track: 'Dados', done: false },
  { id: 'st-3', slot: '11:30', title: 'ADM Férias · NotebookLM Produção / Psico (25 min)', track: 'Facul', done: false },
  { id: 'st-4', slot: '14:30', title: 'Inglês A2 → B2 · Listening + fala (20 min)', track: 'Inglês', done: false },
  { id: 'st-5', slot: '15:10', title: 'ENEM · Tópicos de maior peso + revisão (30 min)', track: 'ENEM', done: false },
];

export function TrackContextPanel() {
  const { currentTrack } = useEducationPanel();
  const { profile, updateProfile } = useMedusaLiveProfile();
  const [newTitle, setNewTitle] = useState('');
  const [newSlot, setNewSlot] = useState('16:00');

  const timeline: LiveStudyTimelineItem[] =
    Array.isArray(profile.studyTimeline) && profile.studyTimeline.length > 0
      ? profile.studyTimeline
      : DEFAULT_STUDY_TIMELINE;

  const doneCount = timeline.filter((t) => t.done).length;

  const persistTimeline = (next: LiveStudyTimelineItem[]) => {
    updateProfile((p) => ({ ...p, studyTimeline: next }));
    try {
      localStorage.setItem(
        'medusa_edu_timeline_v1',
        JSON.stringify(next.filter((x) => x.done).map((x) => x.id)),
      );
    } catch {}
  };

  const toggleItem = (id: string) => {
    playFeedback('action');
    const next = timeline.map((item) =>
      item.id === id ? { ...item, done: !item.done, updatedAt: new Date().toISOString() } : item,
    );
    persistTimeline(next);
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    playFeedback('success');
    const trackLabel = currentTrack === 'ingles' ? 'Inglês' : currentTrack === 'vestibular' ? 'ENEM' : 'Facul';
    const next: LiveStudyTimelineItem[] = [
      ...timeline,
      {
        id: `st-${Date.now()}`,
        slot: newSlot || '16:00',
        title: newTitle.trim(),
        track: trackLabel,
        done: false,
        updatedAt: new Date().toISOString(),
      },
    ];
    persistTimeline(next);
    setNewTitle('');
  };

  const removeItem = (id: string) => {
    playFeedback('press');
    persistTimeline(timeline.filter((x) => x.id !== id));
  };

  return (
    <div className="flex flex-col gap-5">
      <ContextPanelSection
        label="Linha do Tempo de Estudos"
        rightSlot={
          <span className="text-[10.5px] font-mono text-text-muted tabular-nums">
            {doneCount}/{timeline.length}
          </span>
        }
      >
        <div className="relative pl-4 border-l border-border/70 space-y-2.5">
          {timeline.map((item) => (
            <div key={item.id} className="relative group flex items-start justify-between gap-1.5">
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                className="flex-1 text-left min-w-0"
              >
                <span
                  className={`absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full border-2 transition-colors ${
                    item.done
                      ? 'bg-medusa-primary border-medusa-primary'
                      : 'bg-surface border-border group-hover:border-medusa-primary'
                  }`}
                />
                <div className={`text-[11.5px] font-medium leading-snug ${item.done ? 'line-through text-text-muted' : 'text-text-primary'}`}>
                  {item.title}
                </div>
                <div className="text-[10px] font-mono text-text-muted">
                  {item.slot} · {item.track}
                </div>
              </button>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                aria-label="Remover bloco"
                className="opacity-0 group-hover:opacity-100 text-[11px] text-text-muted hover:text-rose-500 px-1 transition-opacity"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={addItem} className="flex items-center gap-1.5 pt-2">
          <input
            type="time"
            value={newSlot}
            onChange={(e) => setNewSlot(e.target.value)}
            className="w-[74px] px-1.5 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[10.5px] font-mono text-text-primary outline-none"
          />
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Novo bloco..."
            className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-surface-secondary border border-border/70 text-[11px] text-text-primary outline-none focus:border-medusa-primary"
          />
          <button
            type="submit"
            disabled={!newTitle.trim()}
            className="px-2 py-1 rounded-lg bg-medusa-primary text-[#1C2420] text-[11px] font-semibold disabled:opacity-40"
          >
            +
          </button>
          <button
            type="button"
            title="Pedir à Medusa IA para otimizar a ordem dos blocos"
            onClick={() => {
              const doneList = timeline.filter((t) => t.done).map((t) => t.title).join('; ') || 'nenhum ainda';
              const todoList = timeline.filter((t) => !t.done).map((t) => `${t.slot} ${t.title}`).join('; ') || 'tudo concluído';
              openDockedAIChat({
                prompt: `Analise minha Linha do Tempo de Estudos de hoje e sugira a melhor ordem para o resto do dia.\nConcluídos: ${doneList}.\nPendentes: ${todoList}.`,
              });
            }}
            className="p-1 rounded-lg bg-surface-secondary border border-border/70 text-medusa-primary hover:border-medusa-primary/60 transition-colors"
            aria-label="Otimizar linha do tempo com IA"
          >
            <span className="material-symbols-outlined text-[15px] block">auto_awesome</span>
          </button>
        </form>
      </ContextPanelSection>

      {currentTrack === 'ingles' ? (
        <EnglishContextPanel />
      ) : currentTrack === 'vestibular' ? (
        <EnemContextPanel />
      ) : (
        <FaculdadeContextPanel />
      )}
    </div>
  );
}
