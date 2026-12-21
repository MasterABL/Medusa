'use client';

import React, { useEffect, useState } from 'react';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { EnglishContextPanel } from './EnglishContextPanel';
import { EnemContextPanel } from './EnemContextPanel';
import { FaculdadeContextPanel } from './FaculdadeContextPanel';
import { ContextPanelSection } from '@/components/shell/ContextPanelSection';
import { playFeedback } from '@/lib/audioFeedback';

const TIMELINE_KEY = 'medusa_edu_timeline_v1';

const DEFAULT_STUDY_TIMELINE = [
  { id: 'st-1', slot: '10:00', title: 'Fiscal · CIDE-Digital & PUC (20 min)', track: 'Fiscal' },
  { id: 'st-2', slot: '10:30', title: 'Power Query · Base fictícia de notas (40 min)', track: 'Dados' },
  { id: 'st-3', slot: '11:30', title: 'ADM Férias · NotebookLM Produção / Psico (25 min)', track: 'Facul' },
  { id: 'st-4', slot: '14:30', title: 'Inglês A2 → B2 · Listening + fala (20 min)', track: 'Inglês' },
  { id: 'st-5', slot: '15:10', title: 'ENEM · Tópicos de maior peso + revisão (30 min)', track: 'ENEM' },
];

export function TrackContextPanel() {
  const { currentTrack } = useEducationPanel();
  const [doneIds, setDoneIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(TIMELINE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setDoneIds(parsed);
      }
    } catch {}
  }, []);

  const toggleItem = (id: string) => {
    playFeedback('action');
    setDoneIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(TIMELINE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <ContextPanelSection
        label="Linha do Tempo de Estudos"
        rightSlot={
          <span className="text-[10.5px] font-mono text-text-muted">
            {doneIds.length}/{DEFAULT_STUDY_TIMELINE.length}
          </span>
        }
      >
        <div className="relative pl-4 border-l border-border/70 space-y-2.5">
          {DEFAULT_STUDY_TIMELINE.map((item) => {
            const done = doneIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className="w-full text-left relative group flex items-start justify-between gap-2"
              >
                <span
                  className={`absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full border-2 transition-colors ${
                    done
                      ? 'bg-medusa-primary border-medusa-primary'
                      : 'bg-surface border-border group-hover:border-medusa-primary'
                  }`}
                />
                <div className="min-w-0">
                  <div className={`text-[11.5px] font-medium leading-snug ${done ? 'line-through text-text-muted' : 'text-text-primary'}`}>
                    {item.title}
                  </div>
                  <div className="text-[10px] font-mono text-text-muted">
                    {item.slot} · {item.track}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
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
