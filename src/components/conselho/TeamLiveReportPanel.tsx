'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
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
  { code: '05', name: 'Órbita UX', owners: 'Contínuo em todas', status: 'em_andamento' },
  { code: '06', name: 'Corpo & Espiritual', owners: 'Codex + Anti', status: 'em_andamento' },
  { code: '07', name: 'Certificação 7d', owners: 'Revisão cruzada', status: 'proxima' },
];

const STATUS_BADGE: Record<RoadmapPhase['status'], { label: string; cls: string }> = {
  concluido: {
    label: 'Concluída',
    cls: 'bg-[#94DFC8]/25 text-[#16483e] dark:text-[#94DFC8] border-[#94DFC8]/55',
  },
  em_andamento: {
    label: 'Em curso',
    cls: 'bg-[#9ACBF5]/25 text-[#17466e] dark:text-[#9ACBF5] border-[#9ACBF5]/55',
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
}

export function TeamLiveReportPanel({
  agents,
  tasks,
  messages,
  approvals,
  onRefresh,
  refreshing,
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
        headline: antiTask?.title || antiMsg?.subject || 'Aguardando próxima frente',
        statusLabel: antiTask ? 'Em tarefa' : 'Ativo',
      },
      {
        id: 'codex',
        name: 'Codex / ChatGPT',
        dotColor: '#7EA8BE',
        lastActivity: codexMsg?.created_at || codexAgent?.last_message_at || codexAgent?.last_seen_at || null,
        headline: codexTask?.title || codexMsg?.subject || 'Aguardando próxima frente',
        statusLabel: codexTask ? 'Em tarefa' : 'Ativo',
      },
    ];
  }, [agents, messages, tasks]);

  const completedCount = ROADMAP_PHASES.filter((p) => p.status === 'concluido').length;

  return (
    <motion.section
      id="team-live-report-panel"
      aria-label="Relatório ao Vivo do Time"
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="bg-surface rounded-2xl p-4 sm:p-5 border border-border/70 shadow-calm flex flex-col gap-4"
    >
      {/* Topo compacto */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="w-2 h-2 rounded-full bg-[#94DFC8] living-pulse" aria-hidden="true" />
          <h3 className="text-[14px] font-semibold text-text-primary">
            Relatório do Time
          </h3>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#94DFC8]/20 text-[#16483e] dark:text-[#94DFC8] border border-[#94DFC8]/45">
            {completedCount}/{ROADMAP_PHASES.length} fases · 0 tokens
          </span>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="px-2.5 py-1 rounded-xl bg-surface-secondary border border-border/70 hover:border-medusa-primary text-[11.5px] font-medium text-text-primary flex items-center gap-1.5 disabled:opacity-60"
        >
          <span className={`material-symbols-outlined text-[14px] ${refreshing ? 'animate-spin' : ''}`}>
            refresh
          </span>
          <span>Atualizar</span>
        </button>
      </div>

      {/* Mapa das Fases 00–07 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {ROADMAP_PHASES.map((phase) => {
          const badge = STATUS_BADGE[phase.status];
          return (
            <div
              key={phase.code}
              className="p-2.5 rounded-xl bg-surface-secondary/50 border border-border/60 flex flex-col gap-1 min-w-0"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[10.5px] font-mono font-semibold text-text-muted">
                  Fase {phase.code}
                </span>
                <span className={`text-[9.5px] font-mono px-1.5 py-0.5 rounded-full border ${badge.cls}`}>
                  {badge.label}
                </span>
              </div>
              <div className="text-[12px] font-semibold text-text-primary truncate" title={phase.name}>
                {phase.name}
              </div>
              <div className="text-[10.5px] text-text-muted truncate" title={phase.owners}>
                {phase.owners}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quem está fazendo o quê agora */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {agentCards.map((card) => (
          <div
            key={card.id}
            className="p-3 rounded-xl bg-surface-secondary/40 border border-border/60 flex flex-col gap-1.5 min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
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

      {/* Pendências aguardando OK humano + Últimas entregas reais */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1 border-t border-border/50">
        <div className="flex flex-col gap-1.5 min-w-0">
          <span className="text-[10.5px] font-mono uppercase tracking-wider text-text-muted">
            Esperando seu OK ({approvals.length})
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
                  className="p-2.5 rounded-xl bg-[#F2CFA0]/20 border border-[#F2CFA0]/55 flex items-center justify-between gap-2"
                >
                  <span className="text-[12px] font-medium text-text-primary truncate">{ap.title}</span>
                  <span className="text-[10px] font-mono uppercase text-[#6B4E00] dark:text-[#F2CFA0] shrink-0">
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
    </motion.section>
  );
}
