'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useEscapeKey } from '@/lib/useEscapeKey';
import { useClickOutside } from '@/lib/useClickOutside';
import {
  AudioCategory,
  AudioPrefs,
  DEFAULT_AUDIO_PREFS,
  getAudioPrefs,
  setAudioEnabled,
  setAudioVolume,
  setCategoryEnabled,
  playFeedback,
} from '@/lib/audioFeedback';
import { AnimatedIcon } from '@/components/ui/AnimatedIcon';

interface AudioGroup {
  id: string;
  label: string;
  desc: string;
  preview: AudioCategory;
  categories: AudioCategory[];
}

const AUDIO_GROUPS: AudioGroup[] = [
  {
    id: 'interface',
    label: 'Cliques e Navegação',
    desc: 'Toques, abas e painéis',
    preview: 'press',
    categories: ['press', 'toggle', 'navigation', 'open', 'close', 'mode_switch', 'action', 'delete'],
  },
  {
    id: 'study-session',
    label: 'Sessão de estudo',
    desc: 'Início, pausa e retomada',
    preview: 'session_start',
    categories: ['session_start', 'session_pause', 'session_resume'],
  },
  {
    id: 'feedback',
    label: 'Conquistas e Alertas',
    desc: 'Acertos, erros, revisões e avisos',
    preview: 'success',
    categories: [
      'success',
      'completion',
      'celebration',
      'notification',
      'ready',
      'processing',
      'error',
      'checkpoint',
      'tutor',
      'voice',
      'mic',
      'learning_correct',
      'learning_error',
      'upload_drop',
      'upload_ready',
    ],
  },
];

export function AudioSettingsWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [prefs, setPrefs] = useState<AudioPrefs>(DEFAULT_AUDIO_PREFS);
  const popoverRef = useRef<HTMLDivElement>(null);

  useClickOutside(popoverRef, () => setIsOpen(false), isOpen);
  useEscapeKey(isOpen, () => setIsOpen(false));

  useEffect(() => {
    setPrefs(getAudioPrefs());
  }, []);

  useEffect(() => {
    if (isOpen) setPrefs(getAudioPrefs());
  }, [isOpen]);

  const toggleEnabled = () => setPrefs(setAudioEnabled(!prefs.enabled));
  const changeVolume = (v: number) => setPrefs(setAudioVolume(v));

  const isGroupEnabled = (group: AudioGroup) =>
    group.categories.some((cat) => prefs.categories[cat]);

  const toggleGroup = (group: AudioGroup) => {
    const nextEnabled = !isGroupEnabled(group);
    let latest = prefs;
    for (const cat of group.categories) {
      latest = setCategoryEnabled(cat, nextEnabled);
    }
    setPrefs(latest);
    if (nextEnabled && latest.enabled) playFeedback(group.preview);
  };

  return (
    <div className="relative flex-shrink-0">
      <button
        type="button"
        id="btn-audio-settings"
        onClick={() => {
          playFeedback(isOpen ? 'close' : 'open');
          setIsOpen((v) => !v);
        }}
        title="Sons do site"
        aria-label="Configurar som"
        aria-expanded={isOpen}
        className="btn-interactive group w-7 h-7 rounded-full bg-surface border border-border/60 text-text-secondary hover:text-text-primary hover:border-medusa-primary/40 flex items-center justify-center flex-shrink-0"
      >
        <AnimatedIcon name={prefs.enabled ? 'volume' : 'volume_off'} size={15} />
      </button>

      {isOpen && (
        <div
          ref={popoverRef}
          id="audio-settings-popover"
          role="dialog"
          aria-label="Configurações de som"
          className="modal-pop-enter absolute right-0 top-9 z-50 w-60 bg-surface border border-border/70 rounded-2xl shadow-island p-3.5 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted">Som</span>
            <button
              type="button"
              id="btn-audio-master-toggle"
              onClick={toggleEnabled}
              aria-pressed={prefs.enabled}
              className={`relative w-9 h-5 rounded-full transition-colors flex-shrink-0 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none ${
                prefs.enabled ? 'bg-medusa-primary' : 'bg-border'
              }`}
            >
              <span
                className={`absolute left-0 top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                  prefs.enabled ? 'translate-x-[18px]' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          <div className={`flex flex-col gap-2.5 transition-opacity ${prefs.enabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
            <label className="flex flex-col gap-1 text-[11px] text-text-secondary">
              <div className="flex justify-between">
                <span>Volume</span>
                <span className="font-mono text-[10.5px]">{Math.round(prefs.volume * 100)}%</span>
              </div>
              <input
                type="range"
                id="audio-volume-slider"
                min={0}
                max={1}
                step={0.05}
                value={prefs.volume}
                onChange={(e) => changeVolume(Number(e.target.value))}
                onMouseUp={() => playFeedback('action')}
                className="w-full accent-medusa-primary"
              />
            </label>

            <div className="h-px bg-border/60" />

            {AUDIO_GROUPS.map((group) => {
              const active = isGroupEnabled(group);
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => toggleGroup(group)}
                  aria-pressed={active}
                  className="w-full flex items-center justify-between gap-2 p-1.5 rounded-lg hover:bg-surface-secondary/60 transition-colors text-left"
                >
                  <span className="flex flex-col">
                    <span className="text-[12px] font-medium text-text-primary">{group.label}</span>
                    <span className="text-[10px] text-text-muted">{group.desc}</span>
                  </span>
                  <span
                    className={`relative w-8 h-[18px] rounded-full transition-colors flex-shrink-0 ${
                      active ? 'bg-medusa-primary' : 'bg-border'
                    }`}
                  >
                    <span
                      className={`absolute left-0 top-0.5 w-3.5 h-3.5 rounded-full bg-white shadow-sm transition-transform ${
                        active ? 'translate-x-[16px]' : 'translate-x-0.5'
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
