'use client';

import React, { useEffect, useState } from 'react';
import { useAgenda } from '@/context/AgendaContext';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { summonMascotCompanion } from '@/lib/mascotCompanionBus';

interface FiscalNewsAction {
  id: string;
  title: string;
  sourceLabel: string;
  actionText: string;
  minutes: number;
  url: string;
}

const FISCAL_ACTIONS: FiscalNewsAction[] = [
  {
    id: 'fiscal-cide',
    title: 'Lei 15.588/2026 · CIDE-Digital',
    sourceLabel: 'Sancionada 15/12 · Vigência 01/04/2027',
    actionText: 'Ler arts. 1º a 10º para distinguir enquadramento (€ 750M global / R$ 100M Brasil), base (5%) e exclusões.',
    minutes: 15,
    url: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15588.htm',
  },
  {
    id: 'fiscal-puc',
    title: 'PUC · Créditos PIS/Cofins na CBS',
    sourceLabel: 'Receita Federal · 14/12/2026',
    actionText: 'Revisar como o saldo credor válido em 31/12/2026 na EFD-Contribuições entra via PER/DCOMP para compensar CBS.',
    minutes: 15,
    url: 'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/receita-federal-regulamenta-a-utilizacao-de-saldos-credores-da-nao-cumulatividade-de-pis-pasep-e-de-cofins-para-compensacao-com-a-cbs/',
  },
  {
    id: 'fiscal-reforma',
    title: 'Reforma Tributária · Testes STF',
    sourceLabel: 'Fazenda / CGIBS · 19/12/2026',
    actionText: 'Acompanhar homologação do acordo de testes até 01/03/2027 — mantendo preparo técnico para 01/01/2027.',
    minutes: 10,
    url: 'https://www.gov.br/fazenda/pt-br/canais_atendimento/imprensa/notas-conjuntas/fazenda-agu-e-o-comite-gestor-do-ibs-acolhem-pedidos-de-setores-economicos-para-propor-ao-STF-prorrogacao-inicio-da-reforma-tributaria/',
  },
];

const POWER_QUERY_STEPS = [
  { id: 'pq-1', label: '1. Importar base fictícia de notas fiscais (nota, fornecedor, data, CFOP, valor)' },
  { id: 'pq-2', label: '2. Padronizar datas, CNPJ, valores e tipos de dados' },
  { id: 'pq-3', label: '3. Tratar erros de leitura e remover duplicidades' },
  { id: 'pq-4', label: '4. Criar verificações de consistência automática' },
  { id: 'pq-5', label: '5. Produzir resumo por fornecedor, CFOP e período (reaproveitável)' },
];

const NOTEBOOKLM_FERIAS = [
  {
    title: 'Psicologia do Trabalho: Motivação e Teorias',
    min: '20 min',
    url: 'https://gemini.google.com/notebook/92cdcffb-7194-40c9-91da-2da7fe5a1e66',
  },
  {
    title: 'Administração da Produção e Sistemas Produtivos',
    min: '25 min',
    url: 'https://gemini.google.com/notebook/5a7f4789-4869-4c07-934d-aedaa22f499c',
  },
];

const STORAGE_KEY = 'medusa_edu_frentes_v1';

interface YouTubeLesson {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  url: string;
}

const YT_PRESETS = ['Power Query notas fiscais', 'Reforma Tributária IBS CBS', 'ENEM matemática razão', 'Inglês B2 listening'];

export function EducacaoFrentesPanel() {
  const { addExternalItem } = useAgenda();
  const { triggerIslandNotification } = useShell();

  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [ytQuery, setYtQuery] = useState('Power Query notas fiscais');
  const [ytResults, setYtResults] = useState<YouTubeLesson[]>([]);
  const [ytLoading, setYtLoading] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);

  const searchYouTube = async (customQuery?: string) => {
    const q = (customQuery ?? ytQuery).trim();
    if (!q) return;
    if (customQuery) setYtQuery(customQuery);
    setYtLoading(true);
    setYtError(null);
    playFeedback('action');
    try {
      const res = await fetch(`/api/youtube?q=${encodeURIComponent(q)}&max=4`);
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setYtError(data?.error || 'Não foi possível buscar aulas.');
        setYtResults([]);
      } else {
        setYtResults(Array.isArray(data.items) ? data.items : []);
      }
    } catch {
      setYtError('Falha ao conectar em /api/youtube.');
    } finally {
      setYtLoading(false);
    }
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setDoneIds(parsed);
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(doneIds));
    } catch {}
  }, [doneIds, hydrated]);

  const toggleDone = (id: string) => {
    playFeedback('action');
    setDoneIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const scheduleAction = (item: FiscalNewsAction) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();
    addExternalItem({
      id: `edu-${item.id}-${todayIso}`,
      title: `${item.title} (${item.minutes} min)`,
      kind: 'time_block',
      domain: 'education',
      categoryId: 'cat-education',
      colorId: 'violet',
      date: todayIso,
      startTime: '16:30',
      endTime: item.minutes >= 20 ? '16:50' : '16:45',
      durationMinutes: item.minutes,
      source: { sourceType: 'review', sourceId: item.id, sourceLabel: 'Educação · Fiscal' },
      status: 'scheduled',
      description: item.actionText,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    playFeedback('success');
    triggerIslandNotification({
      title: 'Bloco adicionado à Agenda',
      desc: `${item.title} às 16:30`,
      badge: 'Educação',
      state: 'success',
      durationMs: 2400,
    });
    summonMascotCompanion({
      agentId: 'gemini',
      title: 'Bloco Fiscal Agendado · Coruja',
      summary: `Agendei ${item.minutes} minutos hoje às 16:30 para "${item.title}". Foco direto na prática, sem sobrecarga.`,
      autoSpeak: false,
      mood: 'alegre',
      actions: [{ label: 'Ver na Agenda', route: 'agenda' }],
    });
  };

  const pqDoneCount = POWER_QUERY_STEPS.filter((s) => doneIds.includes(s.id)).length;
  const pqPct = Math.round((pqDoneCount / POWER_QUERY_STEPS.length) * 100);

  return (
    <div className="flex flex-col gap-6 study-stage-enter">
      {/* 0. PERFIL REAL DE ESTUDOS DO ABIMAEL */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-surface border border-border/70 shadow-subtle">
          <div className="text-[10.5px] font-mono text-text-muted uppercase">Faculdade</div>
          <div className="text-[13.5px] font-semibold text-text-primary mt-0.5">
            Administração (ADM)
          </div>
          <div className="text-[11.5px] text-text-secondary">
            3º semestre em janeiro · Cruzeiro do Sul
          </div>
        </div>
        <div className="p-3.5 rounded-2xl bg-surface border border-border/70 shadow-subtle">
          <div className="text-[10.5px] font-mono text-text-muted uppercase">Horas AAC</div>
          <div className="text-[13.5px] font-semibold text-text-primary mt-0.5 font-mono tabular-nums">
            0h / 120h
          </div>
          <div className="text-[11.5px] text-text-secondary">
            Nenhuma atividade validada ainda
          </div>
        </div>
        <div className="p-3.5 rounded-2xl bg-surface border border-border/70 shadow-subtle">
          <div className="text-[10.5px] font-mono text-text-muted uppercase">Inglês</div>
          <div className="text-[13.5px] font-semibold text-text-primary mt-0.5">
            Nível A2 → Meta B2
          </div>
          <div className="text-[11.5px] text-text-secondary">
            Foco prático nos fins de semana
          </div>
        </div>
        <div className="p-3.5 rounded-2xl bg-surface border border-border/70 shadow-subtle">
          <div className="text-[10.5px] font-mono text-text-muted uppercase">ENEM &amp; Férias</div>
          <div className="text-[13.5px] font-semibold text-text-primary mt-0.5">
            Tópicos que mais caem
          </div>
          <div className="text-[11.5px] text-text-secondary">
            Janela 10h–15h · Sex leve · FDS descanso
          </div>
        </div>
      </section>

      {/* 1. DA NOTÍCIA À AÇÃO (ATUALIZAÇÕES FISCAIS REAIS) */}
      <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 className="text-[15px] font-semibold text-text-primary">
              Atualizações fiscais · Da notícia à ação
            </h2>
            <p className="text-[12px] text-text-muted">
              Apenas normas publicadas com aplicação direta na sua trilha fiscal (10–15 min cada).
            </p>
          </div>
          <span className="text-[11px] font-mono text-text-muted">
            Fontes oficiais · Dez/2026
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {FISCAL_ACTIONS.map((item) => {
            const isDone = doneIds.includes(item.id);
            return (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 transition-colors ${
                  isDone
                    ? 'bg-medusa-support/12 border-medusa-support/45'
                    : 'bg-surface-secondary/50 border-border/60'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-mono text-text-muted">{item.sourceLabel}</span>
                    <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-surface border border-border/60 text-text-secondary">
                      {item.minutes} min
                    </span>
                  </div>
                  <h3 className="text-[13.5px] font-semibold text-text-primary">{item.title}</h3>
                  <p className="text-[12px] text-text-secondary leading-relaxed">{item.actionText}</p>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <button
                    type="button"
                    onClick={() => toggleDone(item.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium border transition-colors ${
                      isDone
                        ? 'bg-medusa-support text-[#1C2420] border-medusa-support font-semibold'
                        : 'bg-surface border-border/70 text-text-primary'
                    }`}
                  >
                    {isDone ? 'Concluído' : 'Marcar feito'}
                  </button>
                  <button
                    type="button"
                    onClick={() => scheduleAction(item)}
                    className="px-2.5 py-1 rounded-lg bg-medusa-primary/20 border border-medusa-primary/45 text-[11.5px] font-semibold text-text-primary"
                  >
                    + Agendar
                  </button>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11.5px] text-text-secondary hover:text-text-primary"
                  >
                    Fonte ↗
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. PROJETO PRÁTICO POWER QUERY + OPORTUNIDADES VERIFICADAS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Meta mensal Power Query */}
        <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-text-primary">
                Meta de Dezembro · Power Query
              </h2>
              <p className="text-[12px] text-text-muted">
                Entregáveis reais com base fictícia de notas fiscais (não conta só horas de vídeo).
              </p>
            </div>
            <span className="text-[12px] font-mono font-semibold text-text-primary tabular-nums">
              {pqDoneCount}/5 ({pqPct}%)
            </span>
          </div>

          <div className="w-full h-2 rounded-full bg-surface-secondary overflow-hidden">
            <div
              className="h-full bg-medusa-primary rounded-full transition-all duration-300"
              style={{ width: `${pqPct}%` }}
            />
          </div>

          <div className="space-y-2">
            {POWER_QUERY_STEPS.map((step) => {
              const checked = doneIds.includes(step.id);
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => toggleDone(step.id)}
                  className={`w-full text-left p-2.5 rounded-xl border flex items-center gap-2.5 transition-colors ${
                    checked
                      ? 'bg-medusa-support/12 border-medusa-support/45'
                      : 'bg-surface-secondary/45 border-border/60 hover:border-medusa-primary/50'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-medusa-support border-medusa-support text-[#1C2420]'
                        : 'border-border-strong'
                    }`}
                  >
                    {checked && <span className="material-symbols-outlined text-[13px] font-bold">check</span>}
                  </span>
                  <span
                    className={`text-[12.5px] ${
                      checked ? 'line-through text-text-muted' : 'text-text-primary font-medium'
                    }`}
                  >
                    {step.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Oportunidades Verificadas + Férias NotebookLM */}
        <div className="flex flex-col gap-6">
          <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-3">
            <h2 className="text-[15px] font-semibold text-text-primary">
              Oportunidades verificadas
            </h2>

            <div className="p-3.5 rounded-xl bg-surface-secondary/50 border border-medusa-primary/40 flex items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[13px] font-semibold text-text-primary">
                    Microsoft Learn · Power BI
                  </span>
                  <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-medusa-support/25 text-text-primary font-semibold">
                    Aberto · Gratuito
                  </span>
                </div>
                <p className="text-[11.5px] text-text-secondary">
                  7 módulos · 8h11 · Power Query, transformação e relatórios (complementa seu projeto prático).
                </p>
              </div>
              <a
                href="https://learn.microsoft.com/pt-br/training/paths/prepare-visualize-data-power-bi/"
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 px-3 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold"
              >
                Abrir ↗
              </a>
            </div>

            <div className="p-3.5 rounded-xl bg-surface-secondary/35 border border-border/60 flex items-center justify-between gap-3 opacity-80">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[13px] font-semibold text-text-primary">
                    EV.G / Enap · Dados com Microsoft 365
                  </span>
                  <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-surface border border-border/70 text-text-muted">
                    Inscrições fechadas
                  </span>
                </div>
                <p className="text-[11.5px] text-text-muted">
                  4h · Reavaliar somente quando reabrir matrícula.
                </p>
              </div>
              <a
                href="https://www.escolavirtual.gov.br/curso/1160"
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[12px] text-text-secondary"
              >
                Checar ↗
              </a>
            </div>
          </section>

          <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-text-primary">
                Férias leves (24/12–04/01) · NotebookLM
              </h2>
              <span className="text-[11px] font-mono text-text-muted">Natal e Ano Novo livres</span>
            </div>

            <div className="space-y-2">
              {NOTEBOOKLM_FERIAS.map((nb) => (
                <a
                  key={nb.title}
                  href={nb.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 rounded-xl bg-surface-secondary/50 border border-border/60 hover:border-medusa-primary/60 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-semibold text-text-primary truncate">{nb.title}</div>
                    <div className="text-[11px] text-text-muted">Bloco sugerido: {nb.min}</div>
                  </div>
                  <span className="material-symbols-outlined text-[18px] text-medusa-primary shrink-0">
                    open_in_new
                  </span>
                </a>
              ))}
            </div>
          </section>

          <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-text-primary">
                Aulas no YouTube
              </h2>
              <span className="text-[11px] font-mono text-text-muted">YOUTUBE_API_KEY</span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={ytQuery}
                onChange={(e) => setYtQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') searchYouTube();
                }}
                placeholder="Buscar aula ou tema..."
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-surface-secondary border border-border/70 text-[12.5px] text-text-primary outline-none focus:border-medusa-primary"
              />
              <button
                type="button"
                onClick={() => searchYouTube()}
                disabled={ytLoading}
                className="px-3.5 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold shrink-0 disabled:opacity-60"
              >
                {ytLoading ? 'Buscando...' : 'Buscar'}
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {YT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => searchYouTube(preset)}
                  className="px-2.5 py-1 rounded-full bg-surface-secondary/70 border border-border/60 hover:border-medusa-primary/60 text-[11px] text-text-secondary transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>

            {ytError && (
              <p className="text-[11.5px] text-rose-500">{ytError}</p>
            )}

            {ytResults.length > 0 && (
              <div className="space-y-2 pt-1">
                {ytResults.map((video) => (
                  <a
                    key={video.videoId}
                    href={video.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2.5 rounded-xl bg-surface-secondary/45 border border-border/60 hover:border-medusa-primary/60 flex items-center gap-3 transition-colors"
                  >
                    {video.thumbnail && (
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        className="w-20 h-12 object-cover rounded-lg shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] font-semibold text-text-primary line-clamp-1">{video.title}</div>
                      <div className="text-[11px] text-text-muted truncate">{video.channelTitle}</div>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
