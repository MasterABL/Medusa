'use client';

import React, { useState } from 'react';
import { openDockedAIChat } from '@/lib/aiPanelBus';
import { playFeedback } from '@/lib/audioFeedback';

interface NDocStudyImporterProps {
  subject: string;
  domain: 'faculdade' | 'enem' | 'ingles';
}

export function NDocStudyImporter({ subject, domain }: NDocStudyImporterProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doc, setDoc] = useState<{ fileName: string; kind: string; text: string; charCount: number } | null>(null);
  const [savedCard, setSavedCard] = useState(false);

  const handleFile = async (file: File) => {
    setLoading(true);
    setError(null);
    setSavedCard(false);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/educacao/ndoc', { method: 'POST', body: form });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        fileName?: string;
        kind?: string;
        text?: string;
        charCount?: number;
      };
      if (!res.ok || !data.ok || !data.text) {
        setError(data.error || 'Não foi possível ler este arquivo.');
        playFeedback('error');
        return;
      }
      setDoc({
        fileName: data.fileName || file.name,
        kind: data.kind || 'text',
        text: data.text,
        charCount: data.charCount || data.text.length,
      });
      playFeedback('upload_ready');
    } catch {
      setError('Falha de rede ao ler o documento.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendToAi = () => {
    if (!doc) return;
    playFeedback('action');
    openDockedAIChat({
      prompt: `Resuma de forma simples, didática e com exemplos práticos este material de ${subject} (${doc.fileName}), e ao final gere 3 perguntas de revisão:\n\n${doc.text.slice(0, 7500)}`,
    });
  };

  const handleQuickFsrsCard = async () => {
    if (!doc) return;
    const firstLines = doc.text.split(/\r?\n/).filter((l) => l.trim().length > 15).slice(0, 3).join(' ');
    const res = await fetch('/api/educacao/fsrs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        domain,
        subject,
        front: `Pontos-chave de ${doc.fileName} (${subject})`,
        back: firstLines.slice(0, 420) || doc.text.slice(0, 420),
      }),
    });
    if (res.ok) {
      setSavedCard(true);
      playFeedback('finance_confirm');
    }
  };

  return (
    <section
      id="ndoc-study-importer"
      aria-label="Importar material de estudo"
      className="rounded-2xl bg-surface dark:bg-[#101419] border border-border/75 dark:border-white/[0.08] p-4 sm:p-5 shadow-calm space-y-3 scroll-mt-16"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-[#3B74A6] dark:text-[#9ACBF5]">description</span>
          <h3 className="text-[14px] font-semibold text-text-primary">Leitor de Materiais · PDF, Word e Excel</h3>
        </div>
        <label className="px-3 py-1.5 rounded-xl bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold cursor-pointer hover:bg-[#A6E6D2] transition-colors">
          {loading ? 'Lendo...' : 'Abrir arquivo'}
          <input
            type="file"
            accept=".pdf,.docx,.xlsx,.xls,.csv,.txt,.md"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      {error && (
        <p className="text-[12px] text-[#B95C68] dark:text-[#F0A8B0]">{error}</p>
      )}

      {doc && (
        <div className="rounded-xl bg-surface-secondary/45 dark:bg-[#141A21] border border-border/60 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2 text-[11.5px]">
            <span className="font-semibold text-text-primary truncate">{doc.fileName}</span>
            <span className="font-mono text-text-muted shrink-0">
              {doc.kind.toUpperCase()} · {doc.charCount.toLocaleString('pt-BR')} caracteres
            </span>
          </div>
          <pre className="text-[11.5px] text-text-secondary whitespace-pre-wrap max-h-36 overflow-y-auto font-sans leading-relaxed">
            {doc.text.slice(0, 1200)}
            {doc.text.length > 1200 ? '…' : ''}
          </pre>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleSendToAi}
              className="px-3.5 py-1.5 rounded-lg bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold"
            >
              Explicar &amp; criar aula na IA
            </button>
            <button
              type="button"
              onClick={() => void handleQuickFsrsCard()}
              className="px-3 py-1.5 rounded-lg bg-surface border border-border/70 text-[12px] font-medium text-text-primary hover:border-[#94DFC8]"
            >
              {savedCard ? 'Salvo na revisão ✓' : '+ Salvar na revisão'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
