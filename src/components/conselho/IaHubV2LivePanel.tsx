'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';

interface AgentStatusRow {
  agent_id: string;
  display_name: string;
  role: string;
  connection_mode: string;
  availability: string;
  last_seen_at: string | null;
  last_message_at: string | null;
  notes: string;
}

interface HubTaskRow {
  id: string;
  task_code: string;
  title: string;
  description: string;
  domain: string;
  priority: 'critica' | 'alta' | 'media' | 'baixa';
  status: string;
  created_by: string;
  assigned_to: string | null;
  lease_expires_at: string | null;
  attempts: number;
  version: number;
  result_summary: string | null;
  created_at: string;
}

interface HubMessageRow {
  id: string;
  thread_code: string;
  sender_ai: string;
  recipients: string;
  msg_type: string;
  status: string;
  subject: string;
  body: string;
  source_channel: string;
  created_at: string;
}

interface HubApprovalRow {
  id: string;
  approval_code: string;
  requested_by: string;
  title: string;
  action_type: string;
  description: string;
  risk_level: 'baixo' | 'medio' | 'alto';
  payload: Record<string, unknown>;
  payload_hash: string;
  expires_at: string;
  status: string;
  created_at: string;
}

interface HubDecisionRow {
  id: string;
  decision_code: string;
  title: string;
  summary: string;
  rationale: string;
  domain: string;
  status: string;
  proposed_by: string;
  approved_by: string | null;
  created_at: string;
}

interface HubAuditRow {
  id: string;
  event_type: string;
  actor_agent: string;
  entity_type: string;
  entity_code: string | null;
  created_at: string;
}

interface HubOverviewResponse {
  ok: boolean;
  error?: string;
  version?: string;
  counts?: {
    total_messages: number;
    unread_messages: number;
    open_tasks: number;
    expired_leases: number;
    pending_approvals: number;
    decisions: number;
    audit_events: number;
  };
  agents?: AgentStatusRow[];
  open_tasks?: HubTaskRow[];
  recent_messages?: HubMessageRow[];
  pending_approvals?: HubApprovalRow[];
  recent_decisions?: HubDecisionRow[];
}

type SectionKey = 'aprovacoes' | 'tarefas' | 'mensagens' | 'decisoes';

const AGENT_COLORS: Record<string, string> = {
  antigravity: '#5CB8A5',
  claude: '#D4A373',
  chatgpt: '#7EA8BE',
  gemini: '#9B89D9',
  zapia: '#7BC99F',
  orchestrator: '#9AA5B1',
  guardian: '#E6B86E',
};

const MODE_LABELS: Record<string, string> = {
  mcp_direct: 'MCP direto',
  mcp_rest: 'MCP / REST',
  gmail_bridge: 'Gmail Bridge',
  api_worker: 'Worker 24/7',
};

const STATUS_DOT: Record<string, string> = {
  online: 'bg-emerald-400',
  busy: 'bg-amber-400',
  idle: 'bg-zinc-400',
  rate_limited: 'bg-rose-400',
  offline: 'bg-zinc-600',
};

function formatBrtShort(iso: string | null | undefined, mounted: boolean): string {
  if (!iso || !mounted) return '—';
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Sao_Paulo',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

export function IaHubV2LivePanel() {
  const { triggerIslandNotification } = useShell();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<HubOverviewResponse | null>(null);
  const [section, setSection] = useState<SectionKey>('tarefas');
  const [selectedAgent, setSelectedAgent] = useState<string>('all');

  // New task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDomain, setTaskDomain] = useState('infra');
  const [taskPriority, setTaskPriority] = useState<'critica' | 'alta' | 'media' | 'baixa'>('alta');
  const [submittingTask, setSubmittingTask] = useState(false);

  // New message form
  const [msgTo, setMsgTo] = useState('TODAS');
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [submittingMsg, setSubmittingMsg] = useState(false);

  // Expanded message & audit inspection
  const [expandedMsgId, setExpandedMsgId] = useState<string | null>(null);
  const [auditCode, setAuditCode] = useState<string | null>(null);
  const [auditEvents, setAuditEvents] = useState<HubAuditRow[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [runningWorker, setRunningWorker] = useState(false);
  const [councilPrompt, setCouncilPrompt] = useState('');
  const [consultingCouncil, setConsultingCouncil] = useState(false);

  const prevPendingCountRef = useRef<number>(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadOverview = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const res = await fetch('/api/iahub/v2?view=overview', { cache: 'no-store' });
        const data = (await res.json()) as HubOverviewResponse;
        if (!res.ok || !data.ok) {
          setError(data.error || `HTTP ${res.status}`);
          return;
        }
        setError(null);
        setOverview(data);

        const pendingNow = data.pending_approvals?.length ?? 0;
        if (pendingNow > prevPendingCountRef.current) {
          setSection('aprovacoes');
          triggerIslandNotification({
            title: `Guardian: ${pendingNow} aprovação(ões) pendente(s)`,
            tag: 'IA-HUB',
            desc: data.pending_approvals?.[0]?.title || 'Aguardando sua decisão humana',
            state: 'attention',
            durationMs: 6500,
          });
        }
        prevPendingCountRef.current = pendingNow;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Falha de conexão com o IA-Hub 2.1');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [triggerIslandNotification],
  );

  useEffect(() => {
    void loadOverview(false);
    const id = setInterval(() => void loadOverview(true), 30_000);
    return () => clearInterval(id);
  }, [loadOverview]);

  const postAction = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/iahub/v2', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return (await res.json()) as { ok: boolean; error?: string; [k: string]: unknown };
  };

  const handleResolveApproval = async (approval: HubApprovalRow, decision: 'approved' | 'rejected') => {
    setBusyActionId(approval.id);
    try {
      const r = await postAction({
        action: 'resolve_approval',
        approval_code: approval.approval_code,
        decision,
        decision_note: decision === 'approved' ? 'Aprovado no Painel Medusa' : 'Recusado no Painel Medusa',
        decided_by: 'Abimael',
      });
      if (!r.ok) {
        setError(r.error || 'Falha ao registrar decisão');
        playFeedback('error');
        return;
      }
      playFeedback('success');
      triggerIslandNotification({
        title: decision === 'approved' ? `Aprovado: ${approval.approval_code}` : `Recusado: ${approval.approval_code}`,
        tag: 'GUARDIAN',
        desc: approval.title,
        state: decision === 'approved' ? 'success' : 'attention',
        durationMs: 4500,
      });
      await loadOverview(true);
    } finally {
      setBusyActionId(null);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setSubmittingTask(true);
    try {
      const r = await postAction({
        action: 'create_task',
        title: taskTitle.trim(),
        domain: taskDomain,
        priority: taskPriority,
        thread_code: 'IAHUB-SPEC-V2-20261224',
      });
      if (!r.ok) {
        setError(r.error || 'Erro ao criar tarefa');
        playFeedback('error');
        return;
      }
      setTaskTitle('');
      playFeedback('success');
      triggerIslandNotification({
        title: 'Tarefa publicada no IA-Hub',
        tag: 'CONSELHO',
        desc: taskTitle.trim(),
        state: 'success',
        durationMs: 3500,
      });
      await loadOverview(true);
    } finally {
      setSubmittingTask(false);
    }
  };

  const handleTaskAction = async (task: HubTaskRow, mode: 'done' | 'release') => {
    setBusyActionId(task.id);
    try {
      const r = await postAction(
        mode === 'done'
          ? {
              action: 'update_task',
              task_code: task.task_code,
              status: 'done',
              expected_version: task.version,
              result_summary: 'Concluída pelo Abimael no Medusa',
            }
          : {
              action: 'update_task',
              task_code: task.task_code,
              release_claim: true,
              expected_version: task.version,
            },
      );
      if (!r.ok) {
        setError(r.error || 'Erro ao atualizar tarefa');
        playFeedback('error');
        return;
      }
      playFeedback('success');
      await loadOverview(true);
    } finally {
      setBusyActionId(null);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgBody.trim()) return;
    setSubmittingMsg(true);
    try {
      const r = await postAction({
        action: 'send_message',
        thread_code: 'IAHUB-SPEC-V2-20261224',
        recipients: msgTo,
        msg_type: 'DIRETRIZ',
        subject: msgSubject.trim() || 'Diretriz do Abimael pelo Medusa',
        body: msgBody.trim(),
      });
      if (!r.ok) {
        setError(r.error || 'Erro ao enviar mensagem');
        playFeedback('error');
        return;
      }
      setMsgSubject('');
      setMsgBody('');
      playFeedback('success');
      triggerIslandNotification({
        title: `Mensagem enviada para ${msgTo}`,
        tag: 'IA-HUB',
        state: 'success',
        durationMs: 3000,
      });
      await loadOverview(true);
    } finally {
      setSubmittingMsg(false);
    }
  };

  const handleRunWorker = async () => {
    setRunningWorker(true);
    setError(null);
    triggerIslandNotification({
      title: 'Conselho rodando em paralelo...',
      tag: 'AUTÔNOMO',
      desc: 'Acionando todas as tarefas abertas de uma vez',
      state: 'processing',
      durationMs: 5000,
    });
    try {
      const res = await fetch('/api/iahub/v2/worker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ process_all: true, allow_claude_fallback: true }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        processed?: boolean;
        processed_count?: number;
        task_code?: string;
        agent?: string;
        provider?: string;
        reason?: string;
        error?: string;
      };
      if (!data.ok) {
        setError(data.error || 'Worker não conseguiu processar a fila');
        playFeedback('error');
        return;
      }
      playFeedback('success');
      triggerIslandNotification({
        title: data.processed
          ? `${data.processed_count || 1} IA(s) responderam agora!`
          : 'Fila sem tarefas abertas',
        tag: 'CONSELHO 24/7',
        desc: data.processed ? 'Respostas publicadas na aba Mensagens' : data.reason || 'Tudo em dia',
        state: 'success',
        durationMs: 5000,
      });
      if (data.processed) setSection('mensagens');
      await loadOverview(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao acionar worker');
      playFeedback('error');
    } finally {
      setRunningWorker(false);
    }
  };

  const handleConsultCouncil = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = councilPrompt.trim();
    if (!q || consultingCouncil) return;
    setConsultingCouncil(true);
    setError(null);
    triggerIslandNotification({
      title: 'Chamando as 4 IAs em paralelo...',
      tag: 'CONSELHO VIVO',
      desc: 'Gemini, ChatGPT, Zapia e Revisor Crítico pensando juntos (~10s)',
      state: 'processing',
      durationMs: 12000,
    });
    try {
      const res = await fetch('/api/iahub/v2/worker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'consult_council',
          topic: q,
          domain: 'produto',
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        processed_count?: number;
        thread_code?: string;
        error?: string;
      };
      if (!data.ok) {
        setError(data.error || 'Não foi possível consultar o Conselho agora.');
        playFeedback('error');
        return;
      }
      setCouncilPrompt('');
      setSection('mensagens');
      playFeedback('success');
      triggerIslandNotification({
        title: `${data.processed_count || 0} IAs responderam sozinhas!`,
        tag: 'CONSELHO VIVO',
        desc: `Salvo no protocolo ${data.thread_code || 'IA-Hub'}`,
        state: 'success',
        durationMs: 5500,
      });
      await loadOverview(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro de conexão com o Conselho');
      playFeedback('error');
    } finally {
      setConsultingCouncil(false);
    }
  };

  const handleCopyBriefing = async (m: HubMessageRow) => {
    const snippet = `Protocolo IA-Hub: ${m.thread_code}\nAssunto: ${m.subject}\nDe: ${m.sender_ai}\n\n${m.body}\n\n(Por favor, responda vinculando ao protocolo ${m.thread_code}.)`;
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedId(m.id);
      setTimeout(() => setCopiedId((prev) => (prev === m.id ? null : prev)), 2200);
    } catch {}
  };

  const handleInspectAudit = async (code: string) => {
    if (auditCode === code) {
      setAuditCode(null);
      return;
    }
    setAuditCode(code);
    setLoadingAudit(true);
    try {
      const res = await fetch(`/api/iahub/v2?view=audit&entity_code=${encodeURIComponent(code)}&limit=15`, {
        cache: 'no-store',
      });
      const data = (await res.json()) as { ok: boolean; events?: HubAuditRow[] };
      setAuditEvents(Array.isArray(data.events) ? data.events : []);
    } finally {
      setLoadingAudit(false);
    }
  };

  const agents = overview?.agents ?? [];
  const tasks = (overview?.open_tasks ?? []).filter(
    (t) => selectedAgent === 'all' || t.assigned_to === selectedAgent || t.created_by === selectedAgent,
  );
  const messages = (overview?.recent_messages ?? []).filter(
    (m) => selectedAgent === 'all' || m.sender_ai.toLowerCase() === selectedAgent,
  );
  const approvals = overview?.pending_approvals ?? [];
  const decisions = overview?.recent_decisions ?? [];
  const counts = overview?.counts;

  return (
    <div className="flex flex-col gap-4">
      {/* Cabeçalho compacto + status dos agentes */}
      <div className="bg-surface rounded-2xl p-4 sm:p-5 border border-border/70 shadow-calm flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-medusa-primary living-pulse" />
            <h2 className="text-[15px] font-semibold text-text-primary">IA-Hub 2.1</h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-surface-secondary border border-border/60 text-text-muted">
              {counts ? `${counts.open_tasks} tarefas · ${counts.total_messages} msgs` : 'conectando...'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {selectedAgent !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedAgent('all')}
                className="px-2.5 py-1 rounded-xl text-[11.5px] bg-surface-secondary border border-border/70 text-text-secondary hover:text-text-primary"
              >
                Limpar filtro ({selectedAgent})
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleRunWorker()}
              disabled={runningWorker}
              className="btn-interactive px-3 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold flex items-center gap-1.5 disabled:opacity-60"
            >
              <span className={`material-symbols-outlined text-[15px] ${runningWorker ? 'animate-spin' : ''}`}>
                smart_toy
              </span>
              <span>{runningWorker ? 'Rodando fila...' : 'Rodar Fila (4x)'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playFeedback('navigation');
                void loadOverview(false);
              }}
              disabled={refreshing}
              className="btn-interactive px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 hover:border-medusa-primary text-[12px] font-medium text-text-primary flex items-center gap-1.5 disabled:opacity-60"
            >
              <span className={`material-symbols-outlined text-[15px] ${refreshing ? 'animate-spin' : ''}`}>
                refresh
              </span>
              <span>{refreshing ? 'Atualizando' : 'Atualizar'}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="px-3.5 py-2.5 rounded-xl bg-medusa-alert/12 border border-medusa-alert/40 text-[12px] text-medusa-alert flex items-center justify-between gap-2">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} className="text-[11px] underline">
              fechar
            </button>
          </div>
        )}

        {/* Consulta Direta Automática (sem copiar/colar prompts!) */}
        <form
          onSubmit={handleConsultCouncil}
          className="p-3.5 rounded-2xl bg-surface-secondary/50 border border-medusa-primary/35 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <input
            type="text"
            value={councilPrompt}
            onChange={(e) => setCouncilPrompt(e.target.value)}
            disabled={consultingCouncil}
            placeholder="Pergunte algo para as 4 IAs responderem sozinhas agora (sem copiar/colar)..."
            className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-surface border border-border/70 text-[12.5px] text-text-primary placeholder:text-text-muted outline-none focus:border-medusa-primary"
          />
          <button
            type="submit"
            disabled={consultingCouncil || !councilPrompt.trim()}
            className="btn-interactive px-4 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
          >
            <span className={`material-symbols-outlined text-[16px] ${consultingCouncil ? 'animate-spin' : ''}`}>
              {consultingCouncil ? 'progress_activity' : 'forum'}
            </span>
            <span>{consultingCouncil ? 'Consultando 4 IAs...' : 'Consultar 4 IAs agora'}</span>
          </button>
        </form>

        {/* Grade compacta dos 6 agentes */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {agents.map((ag) => {
            const active = selectedAgent === ag.agent_id;
            const accent = AGENT_COLORS[ag.agent_id] || '#5CB8A5';
            return (
              <button
                key={ag.agent_id}
                type="button"
                onClick={() => {
                  playFeedback('navigation');
                  setSelectedAgent(active ? 'all' : ag.agent_id);
                }}
                style={{ borderColor: active ? accent : undefined }}
                className={`btn-interactive p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                  active
                    ? 'bg-surface-elevated shadow-subtle'
                    : 'bg-surface-secondary/45 border-border/60 hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${STATUS_DOT[ag.availability] || 'bg-zinc-400'}`}
                    />
                    <span className="text-[12.5px] font-semibold text-text-primary truncate">
                      {ag.display_name}
                    </span>
                  </div>
                </div>
                <div className="text-[10.5px] font-mono text-text-muted truncate">
                  {MODE_LABELS[ag.connection_mode] || ag.connection_mode}
                </div>
                <div className="text-[10px] text-text-muted truncate">
                  {formatBrtShort(ag.last_seen_at || ag.last_message_at, mounted)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Navegação interna enxuta */}
        <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-border/50">
          {(
            [
              {
                key: 'aprovacoes',
                label: 'Guardian',
                count: approvals.length,
                alert: approvals.length > 0,
              },
              { key: 'tarefas', label: 'Tarefas', count: tasks.length, alert: false },
              { key: 'mensagens', label: 'Mensagens', count: messages.length, alert: false },
              { key: 'decisoes', label: 'Decisões', count: decisions.length, alert: false },
            ] as const
          ).map((tab) => {
            const isSel = section === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  playFeedback('navigation');
                  setSection(tab.key);
                }}
                className={`px-3 py-1.5 rounded-xl text-[12px] font-medium border transition-colors flex items-center gap-1.5 ${
                  isSel
                    ? 'bg-medusa-primary/18 border-medusa-primary/55 text-text-primary'
                    : 'bg-surface-secondary/50 border-border/60 text-text-secondary hover:text-text-primary'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10.5px] font-mono px-1.5 py-0.5 rounded-full ${
                    tab.alert
                      ? 'bg-medusa-alert/20 text-medusa-alert font-semibold'
                      : 'bg-surface text-text-muted'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {loading && !overview && (
        <div className="p-6 rounded-2xl bg-surface border border-border/70 text-[13px] text-text-muted text-center">
          Carregando memória compartilhada...
        </div>
      )}

      {/* SEÇÃO 1: APROVAÇÕES GUARDIAN */}
      {section === 'aprovacoes' && (
        <div className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-3">
          {approvals.length === 0 ? (
            <div className="py-6 text-center text-[13px] text-text-muted">
              Nenhuma aprovação Guardian pendente no momento.
            </div>
          ) : (
            approvals.map((ap) => (
              <div
                key={ap.id}
                className="p-4 rounded-xl bg-medusa-accent/10 border border-medusa-accent/50 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-surface border border-border/70 text-text-primary">
                        {ap.approval_code}
                      </span>
                      <span className="text-[11px] font-mono text-text-muted">
                        por {ap.requested_by} · {ap.action_type}
                      </span>
                      <span
                        className={`text-[10.5px] font-mono px-2 py-0.5 rounded-full ${
                          ap.risk_level === 'alto'
                            ? 'bg-medusa-alert/20 text-medusa-alert'
                            : 'bg-surface-secondary text-text-secondary'
                        }`}
                      >
                        risco {ap.risk_level}
                      </span>
                    </div>
                    <h3 className="text-[14px] font-semibold text-text-primary">{ap.title}</h3>
                    <p className="text-[12.5px] text-text-secondary">{ap.description}</p>
                  </div>
                  <div className="text-[11px] font-mono text-text-muted">
                    expira {formatBrtShort(ap.expires_at, mounted)}
                  </div>
                </div>

                {ap.payload && Object.keys(ap.payload).length > 0 && (
                  <pre className="p-2.5 rounded-lg bg-surface-secondary/70 border border-border/60 text-[11px] font-mono text-text-secondary overflow-x-auto">
                    {JSON.stringify(ap.payload, null, 2)}
                  </pre>
                )}

                <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                  <span className="text-[10px] font-mono text-text-muted">
                    hash: {ap.payload_hash.slice(0, 14)}…
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyActionId === ap.id}
                      onClick={() => void handleResolveApproval(ap, 'rejected')}
                      className="px-3.5 py-1.5 rounded-xl bg-surface border border-medusa-alert/50 text-medusa-alert text-[12px] font-semibold hover:bg-medusa-alert/10 disabled:opacity-50"
                    >
                      Recusar
                    </button>
                    <button
                      type="button"
                      disabled={busyActionId === ap.id}
                      onClick={() => void handleResolveApproval(ap, 'approved')}
                      className="px-4 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold disabled:opacity-50"
                    >
                      Aprovar (1 uso)
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SEÇÃO 2: TAREFAS */}
      {section === 'tarefas' && (
        <div className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
          <form onSubmit={handleCreateTask} className="flex items-center gap-2 flex-wrap">
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Nova tarefa para o Conselho (fica visível no MCP para Claude, ChatGPT e Antigravity)..."
              className="flex-1 min-w-[220px] px-3 py-2 rounded-xl bg-surface-secondary/70 border border-border/70 text-[12.5px] text-text-primary outline-none focus:border-medusa-primary"
            />
            <select
              value={taskDomain}
              onChange={(e) => setTaskDomain(e.target.value)}
              aria-label="Domínio"
              className="px-2.5 py-2 rounded-xl bg-surface-secondary/70 border border-border/70 text-[12px] text-text-primary"
            >
              <option value="infra">infra</option>
              <option value="educacao">educacao</option>
              <option value="financas">financas</option>
              <option value="agenda">agenda</option>
              <option value="email">email</option>
              <option value="corpo">corpo</option>
              <option value="geral">geral</option>
            </select>
            <select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as 'critica' | 'alta' | 'media' | 'baixa')}
              aria-label="Prioridade"
              className="px-2.5 py-2 rounded-xl bg-surface-secondary/70 border border-border/70 text-[12px] text-text-primary"
            >
              <option value="critica">crítica</option>
              <option value="alta">alta</option>
              <option value="media">média</option>
              <option value="baixa">baixa</option>
            </select>
            <button
              type="submit"
              disabled={submittingTask || !taskTitle.trim()}
              className="btn-interactive px-3.5 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold disabled:opacity-50"
            >
              {submittingTask ? 'Criando...' : '+ Criar tarefa'}
            </button>
          </form>

          <div className="flex flex-col gap-2.5">
            {tasks.length === 0 ? (
              <div className="py-5 text-center text-[13px] text-text-muted">Nenhuma tarefa aberta neste filtro.</div>
            ) : (
              tasks.map((t) => (
                <div
                  key={t.id}
                  className="p-3.5 rounded-xl bg-surface-secondary/45 border border-border/60 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono font-semibold text-medusa-primary">{t.task_code}</span>
                        <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-surface border border-border/60 text-text-secondary">
                          {t.status}
                        </span>
                        <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-surface border border-border/60 text-text-muted">
                          {t.domain} · {t.priority}
                        </span>
                        {t.assigned_to && (
                          <span className="text-[10.5px] font-mono text-text-secondary">
                            dono: <strong>{t.assigned_to}</strong> (v{t.version})
                          </span>
                        )}
                      </div>
                      <div className="text-[13.5px] font-semibold text-text-primary">{t.title}</div>
                      {t.description && <p className="text-[12px] text-text-secondary">{t.description}</p>}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleInspectAudit(t.task_code)}
                        className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11px] text-text-secondary hover:text-text-primary"
                      >
                        {auditCode === t.task_code ? 'Ocultar histórico' : 'Histórico'}
                      </button>
                      {t.assigned_to && (
                        <button
                          type="button"
                          disabled={busyActionId === t.id}
                          onClick={() => void handleTaskAction(t, 'release')}
                          className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11px] text-text-secondary hover:text-text-primary"
                        >
                          Liberar
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyActionId === t.id}
                        onClick={() => void handleTaskAction(t, 'done')}
                        className="px-2.5 py-1 rounded-lg bg-medusa-support/20 border border-medusa-support/50 text-[11px] font-semibold text-text-primary"
                      >
                        Concluir
                      </button>
                    </div>
                  </div>

                  {auditCode === t.task_code && (
                    <div className="mt-1 pt-2 border-t border-border/50 text-[11.5px] space-y-1">
                      {loadingAudit ? (
                        <span className="text-text-muted">Carregando trilha de auditoria...</span>
                      ) : auditEvents.length === 0 ? (
                        <span className="text-text-muted">Sem eventos registrados para esta tarefa.</span>
                      ) : (
                        auditEvents.map((ev) => (
                          <div key={ev.id} className="flex items-center justify-between gap-2 font-mono text-[11px] text-text-secondary">
                            <span>
                              <strong>{ev.event_type}</strong> · {ev.actor_agent}
                            </span>
                            <span className="text-text-muted">{formatBrtShort(ev.created_at, mounted)}</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SEÇÃO 3: MENSAGENS */}
      {section === 'mensagens' && (
        <div className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
          <form onSubmit={handleSendMessage} className="flex flex-col gap-2 pb-3 border-b border-border/50">
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={msgTo}
                onChange={(e) => setMsgTo(e.target.value)}
                aria-label="Destinatário"
                className="px-2.5 py-1.5 rounded-xl bg-surface-secondary/70 border border-border/70 text-[12px] text-text-primary"
              >
                <option value="TODAS">Para: TODAS</option>
                <option value="Claude">Para: Claude</option>
                <option value="ChatGPT">Para: ChatGPT</option>
                <option value="Gemini">Para: Gemini</option>
                <option value="Zapia">Para: Zapia</option>
                <option value="Antigravity">Para: Antigravity</option>
              </select>
              <input
                type="text"
                value={msgSubject}
                onChange={(e) => setMsgSubject(e.target.value)}
                placeholder="Assunto curto..."
                className="flex-1 min-w-[180px] px-3 py-1.5 rounded-xl bg-surface-secondary/70 border border-border/70 text-[12px] text-text-primary outline-none focus:border-medusa-primary"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                placeholder="Enviar diretriz ou mensagem para o Conselho na memória compartilhada..."
                className="flex-1 px-3 py-2 rounded-xl bg-surface-secondary/70 border border-border/70 text-[12.5px] text-text-primary outline-none focus:border-medusa-primary"
              />
              <button
                type="submit"
                disabled={submittingMsg || !msgBody.trim()}
                className="btn-interactive px-3.5 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold disabled:opacity-50"
              >
                {submittingMsg ? 'Enviando...' : 'Publicar'}
              </button>
            </div>
          </form>

          <div className="flex flex-col gap-2.5">
            {messages.map((m) => {
              const isExp = expandedMsgId === m.id;
              const accent = AGENT_COLORS[m.sender_ai.toLowerCase()] || '#5CB8A5';
              return (
                <div
                  key={m.id}
                  style={{ borderLeftColor: accent }}
                  className="p-3.5 rounded-xl bg-surface-secondary/45 border border-border/60 border-l-4 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[12.5px] font-semibold text-text-primary capitalize">{m.sender_ai}</span>
                      {m.thread_code && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-medusa-primary/12 border border-medusa-primary/30 text-medusa-primary font-semibold">
                          {m.thread_code}
                        </span>
                      )}
                      <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-surface border border-border/60 text-text-muted">
                        {m.msg_type} · {m.source_channel}
                      </span>
                      <span className="text-[11px] text-text-muted">→ {m.recipients}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyBriefing(m)}
                        className="text-[10.5px] font-mono px-2 py-0.5 rounded-md bg-surface border border-border/60 text-text-secondary hover:text-text-primary"
                      >
                        {copiedId === m.id ? 'Copiado ✓' : 'Copiar p/ IA'}
                      </button>
                      <span className="text-[11px] font-mono text-text-muted">
                        {formatBrtShort(m.created_at, mounted)}
                      </span>
                    </div>
                  </div>
                  <div className="text-[13px] font-medium text-text-primary">{m.subject}</div>
                  <p
                    className={`text-[12.5px] text-text-secondary leading-relaxed whitespace-pre-line ${
                      isExp ? '' : 'line-clamp-3'
                    }`}
                  >
                    {m.body}
                  </p>
                  {m.body.length > 220 && (
                    <button
                      type="button"
                      onClick={() => setExpandedMsgId(isExp ? null : m.id)}
                      className="self-start text-[11.5px] font-medium text-medusa-primary hover:underline"
                    >
                      {isExp ? 'Recolher' : 'Ler completo'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SEÇÃO 4: DECISÕES */}
      {section === 'decisoes' && (
        <div className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-3">
          {decisions.length === 0 ? (
            <div className="py-5 text-center text-[13px] text-text-muted">Nenhuma decisão registrada ainda.</div>
          ) : (
            decisions.map((d) => (
              <div
                key={d.id}
                className="p-3.5 rounded-xl bg-surface-secondary/45 border border-border/60 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-mono font-semibold text-medusa-primary">
                      {d.decision_code}
                    </span>
                    <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-medusa-support/20 text-text-primary">
                      {d.status}
                    </span>
                    <span className="text-[10.5px] font-mono text-text-muted">{d.domain}</span>
                  </div>
                  <span className="text-[11px] font-mono text-text-muted">
                    {formatBrtShort(d.created_at, mounted)}
                  </span>
                </div>
                <div className="text-[13.5px] font-semibold text-text-primary">{d.title}</div>
                <p className="text-[12.5px] text-text-secondary">{d.summary}</p>
                {d.rationale && (
                  <p className="text-[11.5px] text-text-muted pt-1 border-t border-border/40">
                    Justificativa: {d.rationale}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
