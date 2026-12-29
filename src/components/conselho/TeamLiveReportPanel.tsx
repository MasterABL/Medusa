'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { motionDistance, orbitaReveal } from '@/lib/medusaMotion';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';

export interface LiveReportAgent {
  agent_id: string;
  display_name: string;
  availability: string;
  last_seen_at: string | null;
  last_message_at: string | null;
}

export interface LiveReportTask {
  id: string;
  task_code: string;
  title: string;
  domain: string;
  priority: string;
  status: string;
  assigned_to: string | null;
  created_at: string;
}

export interface LiveReportMessage {
  id: string;
  sender_ai: string;
  recipients: string;
  msg_type: string;
  subject: string;
  body: string;
  created_at: string;
}

export interface LiveReportApproval {
  id: string;
  title: string;
  requested_by: string;
  risk_level: string;
  status: string;
}

interface RoadmapPhase {
  code: string;
  name: string;
  owners: string;
  status: 'concluido' | 'em_andamento' | 'proxima';
}

const ROADMAP_PHASES: RoadmapPhase[] = [
  { code: '00', name: 'Ponte IA-Hub', owners: 'Anti + Codex', status: 'concluido' },
  { code: '01', name: 'Educação', owners: 'Anti + Codex', status: 'concluido' },
  { code: '02', name: 'Google + Spotify', owners: 'Anti (Google) · Codex (Spotify)', status: 'concluido' },
  { code: '03', name: 'Medusa Vivo & Hoje', owners: 'Anti + Codex', status: 'concluido' },
  { code: '04', name: 'Finanças', owners: 'Anti + Codex', status: 'concluido' },
  { code: '05', name: 'Órbita UX', owners: 'Codex + Anti', status: 'concluido' },
  { code: '06', name: 'Corpo & Espiritual', owners: 'Codex + Anti', status: 'concluido' },
  { code: '07', name: 'Certificação 7d', owners: 'Revisão cruzada', status: 'proxima' },
];

const STATUS_BADGE: Record<RoadmapPhase['status'], { label: string; cls: string }> = {
  concluido: {
    label: 'Concluída',
    cls: 'bg-[#94DFC8]/10 text-[var(--orbita-positive-ink)] border-[#94DFC8]/55',
  },
  em_andamento: {
    label: 'Em curso',
    cls: 'bg-[#9ACBF5]/25 text-text-primary border-[#9ACBF5]/55',
  },
  proxima: {
    label: 'Fila',
    cls: 'bg-surface-secondary text-text-muted border-border/60',
  },
};

function formatBrtShort(iso: string | null | undefined): string {
  if (!iso) return 'sem registro';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'sem registro';
  return d.toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function isNoiseMessage(m: LiveReportMessage): boolean {
  const s = (m.subject || '').trim();
  return /^(ACK\b|\[WAKE-TEST\]|WAKE_TEST)/i.test(s) || /^\[CODEX\]\s*Re:\s*\[WAKE-TEST\]/i.test(s);
}

interface TeamLiveReportPanelProps {
  agents: LiveReportAgent[];
  tasks: LiveReportTask[];
  messages: LiveReportMessage[];
  approvals: LiveReportApproval[];
  onRefresh: () => void;
  refreshing: boolean;
  hasOverview: boolean;
  loading: boolean;
}

export function TeamLiveReportPanel({
  agents,
  tasks,
  messages,
  approvals,
  onRefresh,
  refreshing,
  hasOverview,
  loading,
}: TeamLiveReportPanelProps) {
  const reducedMotion = useSystemReducedMotion();
  const meaningfulMessages = useMemo(
    () => messages.filter((m) => !isNoiseMessage(m)).slice(0, 5),
    [messages],
  );

  const agentCards = useMemo(() => {
    const findAgent = (ids: string[]) =>
      agents.find((a) => ids.includes(a.agent_id.toLowerCase()));
    const latestMsgFor = (ids: string[], matchCodexSubject = false) =>
      messages.find((m) => {
        if (isNoiseMessage(m)) return false;
        const sender = m.sender_ai.toLowerCase();
        if (ids.includes(sender)) return true;
        if (matchCodexSubject && (m.subject || '').startsWith('[CODEX]')) return true;
        return false;
      });
    const activeTaskFor = (ids: string[]) =>
      tasks.find((t) => t.assigned_to && ids.includes(t.assigned_to.toLowerCase()));

    const antiAgent = findAgent(['antigravity']);
    const antiMsg = latestMsgFor(['antigravity']);
    const antiTask = activeTaskFor(['antigravity']);

    const codexAgent = findAgent(['chatgpt', 'codex']);
    const codexMsg = latestMsgFor(['chatgpt', 'codex'], true);
    const codexTask = activeTaskFor(['chatgpt', 'codex']);

    return [
      {
        id: 'antigravity',
        name: 'Antigravity',
        dotColor: '#5CB8A5',
        lastActivity: antiMsg?.created_at || antiAgent?.last_message_at || antiAgent?.last_seen_at || null,
        headline: antiTask?.title || antiMsg?.subject || 'Sem atividade registrada',
      },
      {
        id: 'codex',
        name: 'Codex / ChatGPT',
        dotColor: '#7EA8BE',
        lastActivity: codexMsg?.created_at || codexAgent?.last_message_at || codexAgent?.last_seen_at || null,
        headline: codexTask?.title || codexMsg?.subject || 'Sem atividade registrada',
      },
    ];
  }, [agents, messages, tasks]);

  return (
    <motion.section
      id="team-live-report-panel"
      aria-label="Relatório ao Vivo do Time"
      {...orbitaReveal(reducedMotion, motionDistance.near)}
      className="orbita-team-report rounded-2xl border p-4 sm:p-5 flex min-w-0 flex-col gap-4"
    >
      {/* Topo compacto */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h3 className="text-[14px] font-semibold text-text-primary">
            Relatório do Time
          </h3>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#94DFC8]/10 text-[var(--orbita-positive-ink)] border border-[#94DFC8]/45">
            0 tokens
          </span>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing || loading}
          className="px-2.5 py-1 rounded-xl bg-surface-secondary border border-border/70 hover:border-medusa-primary text-[11.5px] font-medium text-text-primary flex items-center gap-1.5 disabled:opacity-60"
        >
          <span className={`material-symbols-outlined text-[14px] ${refreshing ? 'animate-spin' : ''}`}>
            refresh
          </span>
          <span>Atualizar</span>
        </button>
      </div>

      {/* Linha do tempo das Fases 00–07 (pontinhos limpos; destaque no que falta) */}
      <div className="flex flex-col gap-2.5">
        <div className="relative flex items-center justify-between gap-1 overflow-x-auto pb-1 pt-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-3 right-3 top-[13px] h-[2px] bg-border/70"
          />
          {ROADMAP_PHASES.map((phase) => {
            const isDone = phase.status === 'concluido';
            const isActive = phase.status === 'em_andamento';
            return (
              <div
                key={phase.code}
                title={`Fase ${phase.code} · ${phase.name} (${STATUS_BADGE[phase.status].label})`}
                className="relative z-10 flex flex-col items-center gap-1 min-w-[54px] shrink-0"
              >
                <span
                  className={`h-4 w-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                    isDone
                      ? 'bg-[#94DFC8] border-[#2E7D6A] text-[#10201B]'
                      : isActive
                        ? 'bg-[#9ACBF5] border-[#3B74A6] living-pulse'
                        : 'bg-surface border-border'
                  }`}
                >
                  {isDone && <span className="material-symbols-outlined text-[10px] font-bold">check</span>}
                </span>
                <span className="text-[10px] font-mono text-text-muted">{phase.code}</span>
                <span className={`text-[10px] text-center leading-tight max-w-[68px] truncate ${isDone ? 'text-text-muted' : 'font-semibold text-text-primary'}`}>
                  {phase.name}
                </span>
              </div>
            );
          })}
        </div>

        {/* Destaque apenas das fases pendentes/em andamento */}
        {(() => {
          const pendingPhases = ROADMAP_PHASES.filter((p) => p.status !== 'concluido');
          if (pendingPhases.length === 0) return null;
          return (
            <div className="flex flex-wrap items-center gap-2 text-[11.5px] px-3 py-2 rounded-xl bg-surface-secondary/50 border border-border/60">
              <span className="font-mono text-[10.5px] uppercase text-text-muted">Falta concluir:</span>
              {pendingPhases.map((p) => (
                <span
                  key={p.code}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#9ACBF5]/20 border border-[#9ACBF5]/50 text-text-primary font-medium"
                >
                  <span>Fase {p.code} · {p.name}</span>
                </span>
              ))}
            </div>
          );
        })()}
      </div>

      {!hasOverview ? (
        <p role="status" className="text-xs text-text-secondary">{loading ? 'Carregando atividade do time…' : 'Atividade do time indisponível.'}</p>
      ) : <>
      {/* Quem está fazendo o quê agora */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {agentCards.map((card) => (
          <div
            key={card.id}
            className="p-3 rounded-xl bg-surface-secondary/40 border border-border/60 flex flex-col gap-1.5 min-w-0"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: card.dotColor }}
                  aria-hidden="true"
                />
                <span className="text-[12.5px] font-semibold text-text-primary truncate">
                  {card.name}
                </span>
              </div>
              <span className="text-[10.5px] font-mono text-text-muted shrink-0">
                {formatBrtShort(card.lastActivity)}
              </span>
            </div>
            <div className="text-[12px] text-text-secondary leading-snug line-clamp-2">
              {card.headline}
            </div>
          </div>
        ))}
      </div>

      {/* Pendências aguardando OK humano + Atividade recente */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1 border-t border-border/50">
        <div className="flex flex-col gap-1.5 min-w-0">
          <span className="text-[10.5px] font-mono uppercase tracking-wider text-text-muted">
            Aprovações pendentes ({approvals.length})
          </span>
          {approvals.length === 0 ? (
            <div className="p-2.5 rounded-xl bg-surface-secondary/35 border border-border/50 text-[12px] text-text-muted">
              Nenhuma aprovação pendente agora.
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {approvals.slice(0, 3).map((ap) => (
                <div
                  key={ap.id}
                  className="p-2.5 rounded-xl bg-[#F2CFA0]/20 border border-[#F2CFA0]/55 flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="text-[12px] font-medium text-text-primary truncate">{ap.title}</span>
                  <span className="text-[10px] font-mono uppercase text-[var(--orbita-warning-ink)] shrink-0">
                    {ap.requested_by}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5 min-w-0">
          <span className="text-[10.5px] font-mono uppercase tracking-wider text-text-muted">
            Últimas entregas reais
          </span>
          {meaningfulMessages.length === 0 ? (
            <div className="p-2.5 rounded-xl bg-surface-secondary/35 border border-border/50 text-[12px] text-text-muted">
              Sem entregas recentes registradas.
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {meaningfulMessages.slice(0, 3).map((m) => {
                const isCodex = (m.subject || '').startsWith('[CODEX]');
                const author = isCodex ? 'Codex' : m.sender_ai;
                return (
                  <div
                    key={m.id}
                    className="px-2.5 py-2 rounded-xl bg-surface-secondary/35 border border-border/50 flex items-center justify-between gap-2 min-w-0"
                  >
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-medium text-text-primary truncate">
                        {m.subject.replace(/^\[CODEX\]\s*Re:\s*/i, '')}
                      </div>
                      <div className="text-[10px] font-mono text-text-muted">
                        {author} · {m.msg_type}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-text-muted shrink-0">
                      {formatBrtShort(m.created_at)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      </>}
    </motion.section>
  );
}
