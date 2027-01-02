'use client';

import React, { useMemo, useState } from 'react';
import { openDockedAIChat } from '@/lib/aiPanelBus';
import { playFeedback } from '@/lib/audioFeedback';
import {
  analyzeUploadedStudyDocument,
  buildStableCardKey,
  type AutoFlashcardDomain,
} from '@/lib/education/autoFlashcards';

interface NDocStudyImporterProps {
  subject: string;
  domain: AutoFlashcardDomain;
}

export function NDocStudyImporter({ subject, domain }: NDocStudyImporterProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doc, setDoc] = useState<{ fileName: string; kind: string; text: string; charCount: number } | null>(null);
  const [savedCard, setSavedCard] = useState(false);

  const analysis = useMemo(
    () => (doc ? analyzeUploadedStudyDocument(doc.fileName, doc.text) : null),
    [doc],
  );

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

  const handlePurpose = (purpose: 'aula' | 'questoes' | 'resumo') => {
    if (!doc) return;
    playFeedback('action');
    const promptByPurpose: Record<typeof purpose, string> = {
      aula: `Transforme este material de ${subject} (${doc.fileName}) em uma aula visual guiada, simples e com exemplos práticos do dia a dia:\n\n${doc.text.slice(0, 7500)}`,
      questoes: `Com base neste material de ${subject} (${doc.fileName}), crie 5 questões de múltipla escolha equilibradas (com gabarito explicado) no estilo de prova:\n\n${doc.text.slice(0, 7500)}`,
      resumo: `Faça um resumo objetivo de 2 minutos com os pontos essenciais e possíveis pegadinhas deste material de ${subject} (${doc.fileName}):\n\n${doc.text.slice(0, 7500)}`,
    };
    openDockedAIChat({ prompt: promptByPurpose[purpose] });
  };

  const handleGenerateFlashcards = async () => {
    if (!doc) return;
    const paragraphs = doc.text
      .split(/\r?\n{2,}|\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 25)
      .slice(0, 3);
    const back = paragraphs.join(' ').slice(0, 420) || doc.text.slice(0, 420);
    const front = `Pontos-chave de ${doc.fileName} (${subject})`;
    const res = await fetch('/api/educacao/fsrs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        cardKey: buildStableCardKey(domain, subject, front),
        domain,
        subject,
        front,
        back,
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
      className="rounded-2xl bg-surface dark:bg-[#101419] border border-border/70 dark:border-white/[0.08] p-4 sm:p-5 shadow-calm space-y-3 scroll-mt-16"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-[#3B74A6] dark:text-[#9ACBF5]">description</span>
          <h3 className="text-[14px] font-semibold text-text-primary">Enviar material · PDF ou Word</h3>
        </div>
        <label className="px-3.5 py-1.5 rounded-full bg-[#94DFC8] text-[#14221E] text-[12px] font-semibold cursor-pointer hover:bg-[#A6E6D2] transition-colors">
          {loading ? 'Analisando...' : 'Escolher arquivo'}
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

      {error && <p className="text-[12px] text-[#B95C68] dark:text-[#F0A8B0]">{error}</p>}

      {doc && analysis && (
        <div className="rounded-xl bg-surface-secondary/45 dark:bg-[#141A21] border border-border/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2.5 py-0.5 rounded-full bg-[#9ACBF5]/20 border border-[#9ACBF5]/40 text-[11px] font-semibold text-[#1E4B73] dark:text-[#9ACBF5]">
                {analysis.categoryLabel}
              </span>
              <span className="text-[12px] font-semibold text-text-primary truncate">{doc.fileName}</span>
            </div>
            <span className="text-[11px] font-mono text-text-muted tabular-nums">
              ~{analysis.estimatedReadMinutes} min de leitura · {analysis.wordCount.toLocaleString('pt-BR')} palavras
            </span>
          </div>

          <p className="text-[12.5px] text-text-secondary leading-relaxed">{analysis.summary}</p>

          {analysis.detectedTopics.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {analysis.detectedTopics.map((topic) => (
                <span
                  key={topic}
                  className="px-2 py-0.5 rounded-md bg-surface border border-border/60 text-[11px] text-text-secondary"
                >
                  {topic}
                </span>
              ))}
            </div>
          )}

          <div className="pt-1 space-y-2">
            <p className="text-[11.5px] font-semibold text-text-primary">
              Como você quer usar este material?
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handlePurpose('aula')}
                className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                  analysis.recommendedAction === 'aula'
                    ? 'bg-[#94DFC8] text-[#14221E]'
                    : 'bg-surface border border-border/70 text-text-primary hover:border-[#94DFC8]'
                }`}
              >
                Criar aula visual
              </button>
              <button
                type="button"
                onClick={() => void handleGenerateFlashcards()}
                className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                  analysis.recommendedAction === 'flashcards'
                    ? 'bg-[#94DFC8] text-[#14221E]'
                    : 'bg-surface border border-border/70 text-text-primary hover:border-[#94DFC8]'
                }`}
              >
                {savedCard ? 'Flashcards gerados' : 'Gerar flashcards'}
              </button>
              <button
                type="button"
                onClick={() => handlePurpose('questoes')}
                className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                  analysis.recommendedAction === 'questoes'
                    ? 'bg-[#94DFC8] text-[#14221E]'
                    : 'bg-surface border border-border/70 text-text-primary hover:border-[#94DFC8]'
                }`}
              >
                Simular questões
              </button>
              <button
                type="button"
                onClick={() => handlePurpose('resumo')}
                className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                  analysis.recommendedAction === 'resumo'
                    ? 'bg-[#94DFC8] text-[#14221E]'
                    : 'bg-surface border border-border/70 text-text-primary hover:border-[#94DFC8]'
                }`}
              >
                Resumo rápido
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
