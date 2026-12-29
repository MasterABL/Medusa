'use client';

import {activeWindow,progressIndex} from '@/lib/progress';
import React, { useEffect, useState } from 'react';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';
import { useFinance } from '@/context/FinanceContext';
import { formatYmShortPt, getTodayBrtIso } from '@/lib/dateBrt';
import { playFeedback } from '@/lib/audioFeedback';
import './orbita-progresso.css';

export function ProgressContainer() {
  const { profile, metaAguaMl, cloudSynced } = useMedusaLiveProfile();
  const finance = useFinance();

  const [mounted, setMounted] = useState(false);
  const [aguaMl, setAguaMl] = useState<number|null>(null);
  const waterGoal = metaAguaMl || 2000;
  const [eduDoneCount, setEduDoneCount] = useState<number|null>(null);
  const [spiritualCount, setSpiritualCount] = useState(0);
  const [checkInDates, setCheckInDates] = useState<string[]>([]);
  const [retroLoading, setRetroLoading] = useState(false);
  const [retroText, setRetroText] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    let alive = true;

    const dates = new Set<string>();
    try {
      const spRaw = localStorage.getItem('medusa_spiritual_studies_v1');
      if (spRaw) {
        const parsed = JSON.parse(spRaw);
        if (Array.isArray(parsed)) setSpiritualCount(parsed.length);
      }
      const days = JSON.parse(localStorage.getItem('medusa:closing:dates') || '[]');
      if (Array.isArray(days)) days.forEach(d => typeof d === 'string' && dates.add(d));
      const nightRaw = localStorage.getItem('medusa_night_checkins_v1');
      if (nightRaw) {
        const arr = JSON.parse(nightRaw);
        if (Array.isArray(arr)) arr.forEach((x: { date?: string }) => x?.date && dates.add(x.date));
      }
    } catch {}

    Promise.all([
      fetch('/api/hoje/water', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/educacao/state', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([waterRes, eduRes]) => {
      if (!alive) return;
      if (waterRes?.ok && Number.isFinite(waterRes.waterMl)) {
        setAguaMl(Number(waterRes.waterMl || 0));
        if (Array.isArray(waterRes.activeDates28d)) {
          waterRes.activeDates28d.forEach((iso: string) => dates.add(iso));
        }
      }
      const mods =
        eduRes?.state?.completed_modules ||
        eduRes?.state?.completedModules ||
        eduRes?.completedModules;
      if (eduRes?.ok && Array.isArray(mods)) {
        setEduDoneCount(mods.length);
      }
      setCheckInDates(activeWindow(Array.from(dates)));
    });

    return () => {
      alive = false;
    };
  }, []);

  // Faturas reais do mês ativo direto do Supabase (nunca o número antigo 1608!)
  const monthInvoices = (finance.bundle?.invoices || []).filter(
    (inv) => inv.reference_month === finance.selectedMonth && inv.amount > 0,
  );
  const totalInvoicesMonth = monthInvoices.reduce((acc, inv) => acc + Number(inv.amount || 0), 0);
  const openInvoicesMonth = monthInvoices
    .filter((inv) => inv.status !== 'paga')
    .reduce((acc, inv) => acc + Number(inv.amount || 0), 0);
  const paidInvoicesPct =
    totalInvoicesMonth > 0
      ? Math.max(0, Math.min(100, Math.round(((totalInvoicesMonth - openInvoicesMonth) / totalInvoicesMonth) * 100)))
      : null;

  const waterPct = aguaMl === null ? null : Math.min(100, Math.round((aguaMl / Math.max(1, waterGoal)) * 100));
  const eduPct = eduDoneCount === null ? null : Math.min(100, Math.round((eduDoneCount / 6) * 100));
  const examsTotal = (profile.exames || []).length;
  const examsDone = (profile.exames || []).filter((e) => e.status === 'concluido').length;
  const activeDaysPct = Math.min(100, Math.round((checkInDates.length / 14) * 100));
  const lifeScore = progressIndex(waterPct, eduPct, activeDaysPct, paidInvoicesPct);
  const billText = !finance.bundle ? 'Dados indisponíveis' : !monthInvoices.length ? 'Sem faturas no período'
    : openInvoicesMonth > 0 ? 'Faturas em aberto' : 'Faturas quitadas';

  // Últimos 28 dias em horário de Brasília, alinhados ao dia real da semana (Dom=0 .. Sáb=6)
  const last28Days = mounted
    ? Array.from({ length: 28 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (27 - i));
        const iso = getTodayBrtIso(d);
        return { iso, active: checkInDates.includes(iso) };
      })
    : [];
  const leadingBlanks =
    last28Days.length > 0 ? new Date(`${last28Days[0].iso}T12:00:00-03:00`).getUTCDay() : 0;

  const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const goals2027 = [
    {
      label: `Faturas de ${formatYmShortPt(finance.selectedMonth)}`,
      detail: openInvoicesMonth > 0 ? `Faltam ${brl(openInvoicesMonth)}` : billText,
      pct: paidInvoicesPct,
    },
    {
      label: 'Horas AAC Faculdade (Meta 120h)',
      detail: `${profile.aacHoras}h / 120h`,
      pct: Math.min(100, Math.round((profile.aacHoras / 120) * 100)),
    },
    {
      label: 'Exames médicos concluídos',
      detail: !cloudSynced ? 'Dados indisponíveis' : examsTotal ? `${examsDone} / ${examsTotal}` : 'Sem registros',
      pct: cloudSynced && examsTotal ? Math.round((examsDone / examsTotal) * 100) : null,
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
          prompt: `Sugira uma rotina breve para a próxima semana, sem presumir datas ou progresso além dos dados. Módulos concluídos no total — ${eduDoneCount}. Dias com registros nos últimos 28 dias — ${checkInDates.length}.`,
        }),
      });
      const data = await res.json();
      setRetroText(data?.ok && data.text ? String(data.text) : data?.error || 'Não foi possível gerar a retrospectiva.');
    } catch {
      setRetroText('Erro ao conectar à IA.');
    } finally {
      setRetroLoading(false);
    }
  };

  return (
    <main className="orbita-progresso w-full pb-24 px-4 sm:px-8 max-w-[1360px] mx-auto flex flex-col gap-6 pt-6 flex-1 min-w-0">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">Progresso</h1>
        <button
          type="button"
          onClick={handleGenerateRetro}
          disabled={retroLoading || lifeScore === null}
          className="px-4 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold self-start sm:self-auto disabled:opacity-60"
        >
          {retroLoading ? 'Gerando...' : 'Planejar semana (IA)'}
        </button>
      </header>

      <div className="orbita-progress-kpis grid gap-3.5">
        <div className="p-4 rounded-2xl bg-surface border border-medusa-primary/50 shadow-calm">
          <span className="text-[11px] font-mono text-text-muted uppercase">Índice de rotina</span>
          <div className="text-3xl font-bold font-mono text-[#2A7A73] dark:text-medusa-primary mt-1">{lifeScore ?? '—'}</div>
          <span className="text-[11px] text-text-secondary">{lifeScore === null ? 'Aguardando dados' : paidInvoicesPct === null ? 'de 100 · sem faturas no cálculo' : 'de 100 pontos hoje'}</span>
        </div>
        <div className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm">
          <span className="text-[11px] font-mono text-text-muted uppercase">Hidratação</span>
          <div className="text-2xl font-bold font-mono text-text-primary mt-1">{waterPct === null ? '—' : waterPct + '%'}</div>
          <span className="text-[11px] text-text-secondary">{aguaMl ?? '—'} / {waterGoal} ml</span>
        </div>
        <div className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm">
          <span className="text-[11px] font-mono text-text-muted uppercase">Educação</span>
          <div className="text-2xl font-bold font-mono text-text-primary mt-1">{eduDoneCount ?? '—'}</div>
          <span className="text-[11px] text-text-secondary">módulos concluídos</span>
        </div>
        <div className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm">
          <span className="text-[11px] font-mono text-text-muted uppercase">Espiritual</span>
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

      <div className="orbita-progress-detail grid gap-4">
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
                  <div className="h-full bg-medusa-primary rounded-full transition-all" style={{ width: `${g.pct ?? 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="p-5 rounded-2xl bg-surface border border-border/70 shadow-calm space-y-3.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-[15px] font-semibold text-text-primary">Consistência (28 dias)</h2>
            <div className="flex items-center gap-3 text-[11px] text-text-muted">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-medusa-primary/45 border border-medusa-primary" />
                Ativo ({checkInDates.length})
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded bg-surface-secondary/70 border border-border/60" />
                Sem registro
              </span>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-2 text-center text-[10px] font-mono text-text-muted">
            {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((wd, idx) => (
              <span key={`wd-${idx}`}>{wd}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: leadingBlanks }).map((_, idx) => (
              <div key={`blank-${idx}`} className="h-8" aria-hidden="true" />
            ))}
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

      {/* Resumo integrado do ecossistema (elimina espaço vazio inferior) */}
      <section className="p-5 rounded-2xl bg-surface border border-border/70 shadow-subtle grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase text-text-muted">Direção Financeira</div>
          <div className="text-[14px] font-semibold text-text-primary">
            {openInvoicesMonth > 0 ? `${brl(openInvoicesMonth)} em faturas abertas` : billText}
          </div>
          <p className="text-[11.5px] text-text-secondary">
            Referência de {formatYmShortPt(finance.selectedMonth)}.
          </p>
        </div>
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase text-text-muted">Ritmo de Estudos</div>
          <div className="text-[14px] font-semibold text-text-primary">
            {eduDoneCount ?? '—'} módulo(s) · {profile.aacHoras}h AAC
          </div>
          <p className="text-[11.5px] text-text-secondary">
            {eduDoneCount === null ? 'Sem leitura de Educação' : 'Fonte · Educação'}
          </p>
        </div>
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase text-text-muted">Saúde &amp; Hábitos</div>
          <div className="text-[14px] font-semibold text-text-primary">
            {waterPct === null ? '—' : waterPct + '%'} da meta de água {cloudSynced && examsTotal > 0 && <>· {examsDone}/{examsTotal} exames</>}
          </div>
          <p className="text-[11.5px] text-text-secondary">
            Fonte · Hoje e Corpo
          </p>
        </div>
      </section>
    </main>
  );
}
