'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { getSupabaseConfig } from '@/lib/supabaseClient';

interface ConnectionsSettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function ConnectionsSettingsModal({ open, onClose }: ConnectionsSettingsModalProps) {
  const [loading, setLoading] = useState(false);
  const [iaStatus, setIaStatus] = useState<Record<string, boolean>>({});
  const [pluggyConfigured, setPluggyConfigured] = useState(false);
  const supabase = getSupabaseConfig();

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setLoading(true);
    Promise.all([
      fetch('/api/ia').then((r) => r.json()).catch(() => null),
      fetch('/api/pluggy').then((r) => r.json()).catch(() => null),
    ]).then(([ia, pluggy]) => {
      if (!alive) return;
      if (ia?.providers) setIaStatus(ia.providers);
      setPluggyConfigured(Boolean(pluggy?.configured));
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const rows = [
    { name: 'OpenRouter (IA Grátis)', ok: Boolean(iaStatus.openrouter) },
    { name: 'Gemini API', ok: Boolean(iaStatus.gemini) },
    { name: 'Groq / Grok API', ok: Boolean(iaStatus.groq) },
    { name: 'OpenAI API', ok: Boolean(iaStatus.openai) },
    { name: 'IA-Hub Nuvem (D1 + Gmail + Agenda)', ok: Boolean(iaStatus.iahub_cloud) },
    { name: 'Pluggy Open Finance', ok: pluggyConfigured },
    { name: 'Supabase Postgres (7 tabelas)', ok: supabase.isConfigured },
  ];

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-surface border border-border/80 shadow-island p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-medusa-primary">tune</span>
            <h2 className="text-[15px] font-semibold text-text-primary">Configurações & Conexões</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-text-muted hover:text-text-primary"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {loading ? (
          <p className="text-[12px] text-text-muted">Verificando conexões...</p>
        ) : (
          <div className="space-y-2">
            {rows.map((r) => (
              <div
                key={r.name}
                className="flex items-center justify-between p-2.5 rounded-xl bg-surface-secondary/60 border border-border/60 text-[12px]"
              >
                <span className="text-text-primary font-medium">{r.name}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10.5px] font-mono font-semibold ${
                    r.ok
                      ? 'bg-medusa-primary/20 text-[#2A7A73] dark:text-medusa-primary'
                      : 'bg-surface border border-border/70 text-text-muted'
                  }`}
                >
                  {r.ok ? 'Ativo' : 'Pendente'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
