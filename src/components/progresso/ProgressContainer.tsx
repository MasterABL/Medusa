'use client';

import React, { useEffect, useState } from 'react';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';
import { playFeedback } from '@/lib/audioFeedback';

export function ProgressContainer() {
  const { profile, metaAguaMl, janCardsOpen, smartFitActive } = useMedusaLiveProfile();

  const [aguaMl, setAguaMl] = useState(0);
  const [eduDoneCount, setEduDoneCount] = useState(0);
  const [spiritualCount, setSpiritualCount] = useState(0);
  const [checkInDates, setCheckInDates] = useState<string[]>([]);
  const [retroLoading, setRetroLoading] = useState(false);
  const [retroText, setRetroText] = useState<string | null>(null);

  useEffect(() => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      if (localStorage.getItem('medusa_agua_date') === today) {
        setAguaMl(Number(localStorage.getItem('medusa_agua_ml') || 0));
      }
      const eduRaw = localStorage.getItem('medusa_edu_timeline_v1');
      if (eduRaw) {
        const parsed = JSON.parse(eduRaw);
        if (Array.isArray(parsed)) setEduDoneCount(parsed.length);
      }
      const spRaw = localStorage.getItem('medusa_spiritual_studies_v1');
      if (spRaw) {
        const parsed = JSON.parse(spRaw);
        if (Array.isArray(parsed)) setSpiritualCount(parsed.length);
      }
      const dates = new Set<string>();
      const nightRaw = localStorage.getItem('medusa_night_checkins_v1');
      if (nightRaw) {
        const arr = JSON.parse(nightRaw);
        if (Array.isArray(arr)) arr.forEach((x: { date?: string }) => x?.date && dates.add(x.date));
      }
      const bodyRaw = localStorage.getItem('medusa_body_checkins_v1');
      if (bodyRaw) {
        const arr = JSON.parse(bodyRaw);
        if (Array.isArray(arr)) arr.forEach((x: { date?: string }) => x?.date && dates.add(x.date));
      }
      if (localStorage.getItem('medusa_agua_date') === today && Number(localStorage.getItem('medusa_agua_ml') || 0) > 0) {
        dates.add(today);
      }
      setCheckInDates(Array.from(dates));
    } catch {}
  }, []);

  const waterPct = Math.min(100, Math.round((aguaMl / Math.max(1, metaAguaMl)) * 100));
  const eduPct = Math.min(100, Math.round((eduDoneCount / 5) * 100));
  const examsTotal = (profile.exames || []).length || 1;
  const examsDone = (profile.exames || []).filter((e) => e.status === 'concluido').length;
  const financeWins = (smartFitActive ? 0 : 1) + (profile.dividaPaiPaid ? 1 : 0) + (profile.oculosBought ? 1 : 0);
  const lifeScore = Math.round(waterPct * 0.3 + eduPct * 0.3 + Math.min(100, spiritualCount * 25) * 0.2 + Math.min(100, financeWins * 34) * 0.2);

  // Últimos 28 dias para mapa de calor real
  const last28Days = Array.from({ length: 28 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - i));
    const iso = d.toISOString().slice(0, 10);
    return { iso, active: checkInDates.includes(iso) };
  });

  const goals2027 = [
    {
      label: 'Zerar faturas de Janeiro',
      detail: janCardsOpen > 0 ? `Falta R$ ${janCardsOpen.toFixed(2).replace('.', ',')}` : 'Quitado ✓',
      pct: Math.max(0, Math.min(100, Math.round(((1608 - janCardsOpen) / 1608) * 100))),
    },
    {
      label: 'Cortes de fixos (Smart Fit)',
      detail: smartFitActive ? 'Pendente cancelar' : 'Cancelada (-R$ 150/mês) ✓',
      pct: smartFitActive ? 0 : 100,
    },
    {
      label: 'Horas AAC Faculdade (Meta 120h)',
      detail: `${profile.aacHoras}h / 120h`,
      pct: Math.min(100, Math.round((profile.aacHoras / 120) * 100)),
    },
    {
      label: 'Exames médicos concluídos',
      detail: `${examsDone} / ${examsTotal}`,
      pct: Math.round((examsDone / examsTotal) * 100),
    },
  ];

  const handleGenerateRetro = async () => {
    setRetroLoading(true);
    playFeedback('action');
    try {
      const res = await fetch('/api/ia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'auto',
          prompt: `Faça uma retrospectiva semanal curta (5 linhas diretas) para o Abimael com base apenas nestes números reais:
- Life Score hoje: ${lifeScore}/100
- Água hoje: ${aguaMl}ml / ${metaAguaMl}ml (${waterPct}%)
- Estudos concluídos na linha do tempo: ${eduDoneCount}/5
- Estudos de Apocalipse concluídos: ${spiritualCount}
- Smart Fit: ${smartFitActive ? 'ativa' : 'cancelada (-R$ 150/mês)'}
- Cartões Jan em aberto: R$ ${janCardsOpen.toFixed(2)}
- Exames concluídos: ${examsDone}/${examsTotal}
Feche com 1 ajuste prático para a próxima semana.`,
        }),
      });
      const data = await res.json();
      setRetroText(data?.ok && data.text ? String(data.text) : data?.error || 'Não foi possível gerar a retrospectiva.');
    } catch {
      setRetroText('Erro ao conectar em /api/ia.');
    } finally {
      setRetroLoading(false);
    }
  };

  return (
    <main className="w-full pb-20 px-4 sm:px-8 max-w-5xl mx-auto flex flex-col gap-6 pt-6 flex-1">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">Progresso</h1>
        <button
          type="button"
          onClick={handleGenerateRetro}
          disabled={retroLoading}
          className="px-4 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold self-start sm:self-auto disabled:opacity-60"
        >
          {retroLoading ? 'Gerando...' : 'Retrospectiva Semanal (IA)'}
        </button>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-surface border border-medusa-primary/50 shadow-calm">
          <span className="text-[11px] font-mono text-text-muted uppercase">Índice Real</span>
          <div className="text-3xl font-bold font-mono text-[#2A7A73] dark:text-medusa-primary mt-1">{lifeScore}</div>
          <span className="text-[11px] text-text-secondary">de 100 pontos hoje</span>
        </div>
        <div className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm">
          <span className="text-[11px] font-mono text-text-muted uppercase">Hidratação</span>
          <div className="text-2xl font-bold font-mono text-text-primary mt-1">{waterPct}%</div>
          <span className="text-[11px] text-text-secondary">{aguaMl} / {metaAguaMl} ml</span>
        </div>
        <div className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm">
          <span className="text-[11px] font-mono text-text-muted uppercase">Linha Estudos</span>
          <div className="text-2xl font-bold font-mono text-text-primary mt-1">{eduDoneCount}/5</div>
          <span className="text-[11px] text-text-secondary">blocos concluídos</span>
        </div>
        <div className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm">
          <span className="text-[11px] font-mono text-text-muted uppercase">Apocalipse</span>
          <div className="text-2xl font-bold font-mono text-text-primary mt-1">{spiritualCount}</div>
          <span className="text-[11px] text-text-secondary">estudos concluídos</span>
        </div>
      </div>

      {retroText && (
        <section className="p-5 rounded-2xl bg-surface border border-medusa-primary/45 shadow-calm space-y-2">
          <h2 className="text-[14.5px] font-semibold text-text-primary">Retrospectiva Semanal</h2>
          <p className="text-[12.5px] text-text-secondary whitespace-pre-wrap leading-relaxed">{retroText}</p>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="p-5 rounded-2xl bg-surface border border-border/70 shadow-calm space-y-3.5">
          <h2 className="text-[15px] font-semibold text-text-primary">Metas 2027</h2>
          <div className="space-y-3">
            {goals2027.map((g) => (
              <div key={g.label} className="space-y-1">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-text-primary">{g.label}</span>
                  <span className="font-mono text-[11px] text-text-muted">{g.detail}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-secondary overflow-hidden">
                  <div className="h-full bg-medusa-primary rounded-full transition-all" style={{ width: `${Math.max(3, g.pct)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="p-5 rounded-2xl bg-surface border border-border/70 shadow-calm space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-text-primary">Consistência (28 dias)</h2>
            <span className="text-[11px] font-mono text-text-muted">{checkInDates.length} dia(s) ativo(s)</span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {last28Days.map((d) => (
              <div
                key={d.iso}
                title={d.iso}
                className={`h-8 rounded-lg border flex items-center justify-center text-[10px] font-mono ${
                  d.active
                    ? 'bg-medusa-primary/35 border-medusa-primary text-text-primary font-semibold'
                    : 'bg-surface-secondary/50 border-border/50 text-text-muted'
                }`}
              >
                {d.iso.slice(8, 10)}
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
