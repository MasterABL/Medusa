'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  GUARDIAN_CASES,
  GUARDIAN_RADAR_ITEMS,
  GUARDIAN_ACTION_ITEMS,
  GUARDIAN_TRUST_POLICIES,
  GUARDIAN_AUDIT_LOGS,
  DecisionChainCase,
  DecisionStepId,
  GuardianRadarItem,
  GuardianActionItem,
  GuardianTrustPolicy,
  GuardianAuditLogEntry,
} from './guardianFixtures';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { useDemoMode } from '@/lib/dataMode';
import { ProvenanceBadge } from '@/components/ui/ProvenanceBadge';
import { mapGuardianActionState } from '@/lib/experienceStabilization';
import './orbita-guardian.css';

type GuardianSubView = 'cadeia' | 'radar' | 'actions' | 'autonomia' | 'historico';

export function GuardianContainer() {
  const [subView, setSubView] = useState<GuardianSubView>('actions');

  // Estados da Cadeia de Decisão Causal
  const [selectedCaseId, setSelectedCaseId] = useState<string>('telemedicina-t5');
  const [activeStepId, setActiveStepId] = useState<DecisionStepId>('evento');
  const [isSimulatingFlow, setIsSimulatingFlow] = useState<boolean>(false);
  const [approvedCases, setApprovedCases] = useState<Set<string>>(new Set());

  // Estados do Action Center
  const [actionsList, setActionsList] = useState<GuardianActionItem[]>(GUARDIAN_ACTION_ITEMS);

  // Estados da Matriz de Autonomia e Trust
  const [trustPolicies, setTrustPolicies] = useState<GuardianTrustPolicy[]>(GUARDIAN_TRUST_POLICIES);

  // Estados do Radar
  const [radarItems, setRadarItems] = useState<GuardianRadarItem[]>(GUARDIAN_RADAR_ITEMS);

  // Fila REAL de aprovações persistida no Supabase (/api/guardian/approvals) — ZERO lista local fake!
  interface LiveGuardianProposal {
    id: string;
    domain: string;
    title: string;
    detail: string;
    status: 'pending' | 'approved' | 'rejected' | 'executed' | 'unavailable';
    createdAt: string;
    riskNote?: string;
  }

  const [liveQueue, setLiveQueue] = useState<LiveGuardianProposal[]>([]);
  const [loadingLiveQueue, setLoadingLiveQueue] = useState(true);
  const [riskLoadingId, setRiskLoadingId] = useState<string | null>(null);

  const [queueError,setQueueError] = useState('');
  const [deciding,setDeciding] = useState(false);
  const lock = React.useRef(false);
  const latest = React.useRef(0);
  const loadRealGuardianQueue = useCallback(async () => {
    const version = ++latest.current;
    setLoadingLiveQueue(true);
    setQueueError('');
    try {
      const res = await fetch('/api/guardian/approvals', { cache: 'no-store', signal: AbortSignal.timeout(12000) });
      const data = (await res.json()) as {
        ok?: boolean;
        approvals?: Array<{
          id: string;
          domain?: string;
          title?: string;
          payload?: Record<string, unknown>;
          status?: string;
          created_at?: string;
        }>;
      };
      if (version !== latest.current) return;
      if (res.ok && data.ok && Array.isArray(data.approvals)) {
        setLiveQueue(
          data.approvals.map((row) => {
            const p = row.payload || {};
            const detail = String(p.reason || p.detail || p.from || 'Aguardando sua decisão');
            const dt = row.created_at ? new Date(row.created_at) : null;
            const createdAt =
              dt && !Number.isNaN(dt.getTime())
                ? dt.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
                : 'Recente';
            const st = row.status === 'approved' || row.status === 'rejected' || row.status === 'executed' || row.status === 'pending' ? row.status : 'unavailable';
            return {
              id: row.id,
              domain: row.domain || 'Geral',
              title: row.title || 'Ação pendente',
              detail,
              status: st,
              createdAt,
            };
          }),
        );
      } else throw new Error();
    } catch {
      if (version === latest.current) setQueueError('Fila indisponível. Atualize antes de decidir.');
    } finally {
      if (version === latest.current) setLoadingLiveQueue(false);
    }
  }, []);

  useEffect(() => {
    void loadRealGuardianQueue();
  }, [loadRealGuardianQueue]);

  const handleResolveLiveProposal = async (id: string, decision: 'approve' | 'reject') => {
    if (lock.current || loadingLiveQueue || queueError) return;
    lock.current = true;
    setDeciding(true);
    try {
      const res = await fetch('/api/guardian/approvals', {
        method: 'POST', signal: AbortSignal.timeout(12000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: decision, id }),
      });
      if (res.status === 409) {
        setQueueError('Esta decisão mudou em outra sessão. Atualize a fila.');
        return;
      }
      const result = await res.json();
      const status = decision === 'approve' ? 'approved' : 'rejected';
      if (!res.ok || !result?.ok || result.approval?.id !== id || result.approval.status !== status) throw new Error();
      setLiveQueue(prev => prev.map(q => q.id === id ? {...q,status} : q));
      playFeedback(decision === 'approve' ? 'success' : 'press');
    } catch {
      setQueueError('Decisão sem confirmação. Confira a fila antes de tentar novamente.');
    } finally {
      lock.current = false;
      setDeciding(false);
    }
  };

  const handleDevilAdvocate = async (item: LiveGuardianProposal) => {
    setRiskLoadingId(item.id);
    playFeedback('action');
    try {
      const res = await fetch('/api/ia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'auto',
          prompt: `Liste dois cuidados gerais antes de autorizar uma ação na área de ${['E-mail','Agenda','Finanças','Corpo'].includes(item.domain) ? item.domain : 'rotina'}. Não presuma detalhes.`,
        }),
      });
      const data = await res.json();
      if (data?.ok && data.text) {
        setLiveQueue((prev) => prev.map((q) => (q.id === item.id ? { ...q, riskNote: String(data.text) } : q)));
      } else throw new Error();
    } catch {
      setLiveQueue(prev => prev.map(q => q.id === item.id ? {...q,riskNote:'Análise indisponível.'} : q));
    } finally {
      setRiskLoadingId(null);
    }
  };

  const { triggerIslandNotification } = useShell();
  const { os, version } = usePersonalOS();
  const demo = useDemoMode();

  // ---- Action Center REAL (Personal OS · Guardian) ----
  const DOMAIN_UI: Record<string, { domain: GuardianActionItem['domain']; label: string; icon: string }> = {
    finance: { domain: 'financas', label: 'Finanças', icon: 'credit_card' },
    financas: { domain: 'financas', label: 'Finanças', icon: 'credit_card' },
    agenda: { domain: 'agenda', label: 'Agenda', icon: 'schedule' },
    email: { domain: 'agenda', label: 'E-mail', icon: 'mail' },
    education: { domain: 'educacao', label: 'Educação', icon: 'school' },
    educacao: { domain: 'educacao', label: 'Educação', icon: 'school' },
    body: { domain: 'corpo', label: 'Corpo', icon: 'fitness_center' },
    spiritual: { domain: 'espiritual', label: 'Espiritual', icon: 'self_improvement' },
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const realViews = useMemo(() => os.actionViews(100), [os, version]);
  const realActions: GuardianActionItem[] = useMemo(
    () =>
      realViews
        .filter((a) => a.type !== 'CREATE_REMINDER' && a.type !== 'CLASSIFY_EMAIL')
        .map((a) => {
          const ui = DOMAIN_UI[a.domain] ?? { domain: 'agenda' as const, label: a.domain, icon: 'shield' };
          const mappedState = mapGuardianActionState(a.state);
          const status: GuardianActionItem['status'] = mappedState.status;
          return {
            id: `real:${a.id}`,
            realId: a.id,
            domain: ui.domain,
            domainLabel: ui.label,
            domainIcon: ui.icon,
            title: a.intent,
            intent: `${a.type}${a.outcome?.evidence ? ` · ${a.outcome.evidence}` : ''}`,
            autonomyLevel: (a.autonomy as GuardianActionItem['autonomyLevel']) ?? 'L2',
            status,
            reversible: false,
            reason: a.reason ?? '',
            requestedAt: `${a.createdAt.slice(8, 10)}/${a.createdAt.slice(5, 7)} ${a.createdAt.slice(11, 16)}`,
            stateLabel: mappedState.known ? mappedState.label : `Estado não reconhecido: ${a.state}`,
            isExample: a.example,
          };
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [realViews]
  );
  const displayedActions: GuardianActionItem[] = useMemo(
    () => [...realActions, ...(demo ? actionsList.map((a) => ({ ...a, isExample: true })) : [])],
    [realActions, actionsList, demo]
  );
  const realAudit: GuardianAuditLogEntry[] = useMemo(() => {
    const intents = new Map(realViews.map((a) => [a.id, a.intent]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
    return os.auditTrail(200).map((e) => ({
      id: e.id,
      timestamp: `${e.createdAt.slice(8, 10)}/${e.createdAt.slice(5, 7)} ${e.createdAt.slice(11, 19)}`,
      domain: (DOMAIN_UI[e.domain]?.label ?? e.domain) as string,
      actionTitle: intents.get(e.actionId) ?? e.actionType,
      autonomyApplied: e.autonomyLevel,
      policyUsed: `${e.domain}/${e.actionType}`,
      verdict: e.statusAtLog === 'REJECTED' ? 'RECUSADO_USUARIO' : e.statusAtLog === 'SUCCESS' && e.autonomyLevel === 'L1' ? 'EXECUTADO_AUTONOMO' : e.statusAtLog === 'AUTHORIZED' && e.autonomyLevel !== 'L1' ? 'APROVADO_USUARIO' : 'BLOQUEADO_SEGURANCA',
      statusLabel: e.statusAtLog,
      correlationId: e.actionId,
      details: e.decision.reason,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [os, version, realViews]);
  const displayedAudit: GuardianAuditLogEntry[] = useMemo(
    () => [...realAudit, ...(demo ? GUARDIAN_AUDIT_LOGS.map((l) => ({ ...l, isExample: true })) : [])],
    [realAudit, demo]
  );

  const currentCase: DecisionChainCase = useMemo(() => {
    return GUARDIAN_CASES.find((c) => c.id === selectedCaseId) || GUARDIAN_CASES[0];
  }, [selectedCaseId]);

  const activeStep = useMemo(() => {
    return currentCase.steps.find((s) => s.id === activeStepId) || currentCase.steps[0];
  }, [currentCase, activeStepId]);

  const isCaseApproved = approvedCases.has(currentCase.id) || currentCase.status === 'concluido';

  // Simular animação do evento percorrendo a cadeia
  const handleSimulateFlow = useCallback(() => {
    if (isSimulatingFlow) return;
    setIsSimulatingFlow(true);
    playFeedback('action');

    const steps: DecisionStepId[] = ['evento', 'contexto', 'decisao', 'acao', 'resultado'];
    let index = 0;

    const interval = setInterval(() => {
      index++;
      if (index < steps.length) {
        setActiveStepId(steps[index]);
        playFeedback('press');
      } else {
        clearInterval(interval);
        setIsSimulatingFlow(false);
        playFeedback('success');
      }
    }, 600);
  }, [isSimulatingFlow]);

  const handleApproveCaseAction = useCallback(() => {
    if (!currentCase.actionPrompt) return;
    setApprovedCases((prev) => {
      const next = new Set(prev);
      next.add(currentCase.id);
      return next;
    });
    playFeedback('success');
    triggerIslandNotification({
      title: 'Caso de exemplo',
      tag: 'DADOS DE EXEMPLO',
      description: 'Demonstração da cadeia causal — nenhuma ação real foi executada.',
      badge: 'EXEMPLO',
      state: 'active',
      durationMs: 4000,
    });
  }, [currentCase, triggerIslandNotification]);

  // Ações do Action Center: reais passam pelo Guardian; exemplos só mudam a tela e dizem isso
  const handleApproveAction = useCallback(
    (actionId: string) => {
      const item = displayedActions.find((a) => a.id === actionId);
      if (item?.realId) {
        try {
          const r = os.approve(item.realId);
          playFeedback(r.state === 'executada' ? 'success' : 'action');
          triggerIslandNotification({
            title: item.stateLabel && r.state !== 'executada' ? 'Ação aprovada' : 'Ação executada',
            tag: 'ACTION CENTER',
            description: r.state === 'aprovada_sem_executor' ? 'Aprovação registrada na auditoria. Nada foi executado: não há executor conectado para esta ação.' : r.report?.evidence ?? r.report?.error ?? 'Decisão registrada na auditoria.',
            badge: r.state === 'executada' ? 'EXECUTADO' : r.state === 'aprovada_sem_executor' ? 'SEM EXECUTOR' : 'REGISTRADO',
            state: r.state === 'falhou' ? 'error' : 'active',
            durationMs: 4500,
          });
        } catch (err) {
          triggerIslandNotification({ title: 'Não foi possível aprovar', tag: 'ACTION CENTER', description: err instanceof Error ? err.message : String(err), state: 'error', durationMs: 4000 });
        }
        return;
      }
      setActionsList((prev) => prev.map((a) => (a.id === actionId ? { ...a, status: 'approved' as const, executedAt: 'Agora' } : a)));
      playFeedback('press');
      triggerIslandNotification({ title: 'Exemplo', tag: 'DADOS DE EXEMPLO', description: 'Ação de demonstração — nada foi executado.', badge: 'EXEMPLO', state: 'active', durationMs: 3000 });
    },
    [displayedActions, os, triggerIslandNotification]
  );

  const handleRejectAction = useCallback(
    (actionId: string) => {
      const item = displayedActions.find((a) => a.id === actionId);
      if (item?.realId) {
        try {
          os.reject(item.realId);
        } catch (err) {
          triggerIslandNotification({ title: 'Não foi possível recusar', tag: 'ACTION CENTER', description: err instanceof Error ? err.message : String(err), state: 'error', durationMs: 4000 });
          return;
        }
      } else {
        setActionsList((prev) => prev.map((a) => (a.id === actionId ? { ...a, status: 'rejected' as const } : a)));
      }
      playFeedback('press');
      triggerIslandNotification({ title: 'Ação Recusada', tag: 'ACTION CENTER', description: item?.realId ? 'Recusa registrada na auditoria. Nada foi executado.' : 'Exemplo recusado — nada foi executado.', badge: 'RECUSADO', state: 'active', durationMs: 3000 });
    },
    [displayedActions, os, triggerIslandNotification]
  );

  const handleUndoAction = useCallback(
    (actionId: string) => {
      setActionsList((prev) => prev.map((a) => (a.id === actionId ? { ...a, status: 'undone' as const } : a)));
      playFeedback('action');
      triggerIslandNotification({ title: 'Exemplo', tag: 'DADOS DE EXEMPLO', description: 'Desfazer de demonstração — nada real foi alterado.', badge: 'EXEMPLO', state: 'active', durationMs: 3000 });
    },
    [triggerIslandNotification]
  );

  // Alterar nível de autonomia na Matriz de Confiança
  const handleCycleAutonomyLevel = useCallback(
    (policyId: string) => {
      setTrustPolicies((prev) =>
        prev.map((p) => {
          if (p.id !== policyId || !p.humanOverrideAllowed) return p;
          const nextLevel: 'L1' | 'L2' | 'L3' =
            p.currentLevel === 'L1' ? 'L2' : p.currentLevel === 'L2' ? 'L3' : 'L1';
          playFeedback('press');
          return { ...p, currentLevel: nextLevel };
        })
      );
    },
    []
  );

  // Contadores unificados (separam explicitamente propostas reais na nuvem/sessão de exemplos de demonstração)
  const livePendingCount = useMemo(
    () => liveQueue.filter((q) => q.status === 'pending').length,
    [liveQueue]
  );
  const localRealPendingCount = useMemo(
    () => realActions.filter((a) => a.status === 'pending').length,
    [realActions]
  );
  const pendingActionsCount = livePendingCount + localRealPendingCount;
  const effectiveRadarItems = useMemo(
    () => (demo ? radarItems : []),
    [demo, radarItems]
  );
  const criticalRadarCount = useMemo(
    () => effectiveRadarItems.filter((r) => r.severity === 'critico').length,
    [effectiveRadarItems]
  );

  return (
    <main
      className="orbita-guardian w-full pb-20 px-4 sm:px-8 max-w-[1360px] mx-auto flex flex-col gap-8 pt-6 flex-1 study-stage-enter min-w-0"
      aria-label="Guardian · Autonomia & Proteção Pessoal"
    >
      {/* 1. CABEÇALHO CONTEXTUAL + NAVEGAÇÃO INTERNA DO DOMÍNIO */}
      {/* Cabeçalho limpo + subnav que adapta sem cortar em 720px/390px */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/60 pb-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
          {subView === 'actions'
            ? 'Guardian'
            : subView === 'cadeia'
            ? 'Decisões'
            : subView === 'radar'
            ? 'Radar'
            : subView === 'autonomia'
            ? 'Autonomia'
            : 'Auditoria'}
        </h1>

        <div className="flex items-center gap-1 p-1 rounded-2xl bg-surface border border-border/70 shadow-subtle flex-wrap">
          <button
            type="button"
            onClick={() => {
              setSubView('actions');
              playFeedback('press');
            }}
            className={`px-3 py-1.5 rounded-xl text-[12px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              subView === 'actions'
                ? 'bg-surface-elevated font-semibold text-text-primary shadow-subtle border border-border/60'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">bolt</span>
            <span>Ações</span>
            {pendingActionsCount > 0 && (
              <span className="px-1.5 rounded-full bg-[#FFF18C] text-[#1C2420] text-[10px] font-bold">
                {pendingActionsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setSubView('radar');
              playFeedback('press');
            }}
            className={`px-3 py-1.5 rounded-xl text-[12px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              subView === 'radar'
                ? 'bg-surface-elevated font-semibold text-text-primary shadow-subtle border border-border/60'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">radar</span>
            <span>Radar</span>
            {criticalRadarCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-[#C45B5B]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setSubView('cadeia');
              playFeedback('press');
            }}
            className={`px-3 py-1.5 rounded-xl text-[12px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              subView === 'cadeia'
                ? 'bg-surface-elevated font-semibold text-text-primary shadow-subtle border border-border/60'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">account_tree</span>
            <span>Fluxo</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubView('autonomia');
              playFeedback('press');
            }}
            className={`px-3 py-1.5 rounded-xl text-[12px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              subView === 'autonomia'
                ? 'bg-surface-elevated font-semibold text-text-primary shadow-subtle border border-border/60'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">verified_user</span>
            <span>Autonomia</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubView('historico');
              playFeedback('press');
            }}
            className={`px-3 py-1.5 rounded-xl text-[12px] font-mono font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
              subView === 'historico'
                ? 'bg-surface-elevated font-semibold text-text-primary shadow-subtle border border-border/60'
                : 'text-text-muted hover:text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">history</span>
            <span>Auditoria</span>
          </button>
        </div>
      </header>

      {/* ========================================================= */}
      {/* SUBVIEW 1: CADEIA CAUSAL VIVA (SEM FIXTURES FORA DE DEMO) */}
      {/* ========================================================= */}
      {subView === 'cadeia' && !demo && (
        <section
          aria-label="Fluxo Causal Real do Guardian"
          className="p-6 sm:p-8 rounded-2xl bg-surface border border-border/70 shadow-calm flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-text-muted block">
                Fluxo Causal Real
              </span>
              <h2 className="text-[16px] font-bold text-text-primary mt-0.5">
                {pendingActionsCount > 0
                  ? `${pendingActionsCount} proposta(s) real(is) aguardando sua decisão`
                  : 'Nenhuma proposta real em andamento'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSubView('actions')}
              className="px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] font-semibold text-text-primary hover:border-[#71DBD2]"
            >
              Ver fila de Ações
            </button>
          </div>
          {liveQueue.length === 0 && realActions.length === 0 ? (
            <p className="text-[12.5px] text-text-muted leading-relaxed">
              A fila real do Guardian está zerada. Nenhuma proposta fictícia de estorno ou simulação é exibida fora do modo demonstração.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {liveQueue.slice(0, 5).map((item) => (
                <div key={item.id} className="p-3 rounded-xl bg-surface-secondary/50 border border-border/60 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-semibold text-text-primary truncate">{item.title}</div>
                    <div className="text-[11px] text-text-muted truncate">{item.domain} · {item.detail}</div>
                  </div>
                  <span className="text-[10.5px] font-mono uppercase px-2 py-0.5 rounded bg-surface border border-border/60 text-text-secondary shrink-0">
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {subView === 'cadeia' && demo && (
        <div className="flex flex-col gap-8 animate-in fade-in duration-200">
          <ProvenanceBadge kind="fixture" detail="casos ilustrativos da cadeia causal (modo demonstração)" />
          {/* Seletor de Casos */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {GUARDIAN_CASES.map((c) => {
              const isSelected = c.id === selectedCaseId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCaseId(c.id);
                    setActiveStepId('evento');
                    playFeedback('press');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-[12px] font-mono transition-all flex items-center gap-1.5 whitespace-nowrap border shadow-subtle ${
                    isSelected
                      ? 'bg-surface-elevated border-[#71DBD2] text-text-primary font-bold ring-1 ring-[#71DBD2]/40'
                      : 'bg-surface border-border/70 text-text-muted hover:text-text-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">{c.domainIcon}</span>
                  <span>{c.domainLabel.split(' ')[0]}</span>
                  <span className="text-[10px] opacity-70">({c.autonomyLevel})</span>
                </button>
              );
            })}
          </div>

          {/* Seção Central: Cadeia dos 5 Nós com Motion Causal */}
          <section
            aria-label="Cadeia de Decisão Causal"
            className="p-6 sm:p-8 rounded-2xl bg-surface border border-border/70 shadow-calm flex flex-col gap-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-text-muted">
                  Fluxo Causal Interativo
                </span>
                <span className="text-text-muted/40">•</span>
                <span className="text-[11px] font-mono text-[#71DBD2]">
                  {currentCase.autonomyLabel}
                </span>
              </div>

              <button
                type="button"
                onClick={handleSimulateFlow}
                disabled={isSimulatingFlow}
                className="px-3.5 py-1.5 rounded-xl bg-surface border border-border/70 hover:border-[#71DBD2] text-[12px] font-mono font-medium text-text-secondary hover:text-text-primary transition-colors flex items-center gap-1.5 shadow-subtle disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[16px] text-[#71DBD2]">
                  {isSimulatingFlow ? 'sync' : 'play_arrow'}
                </span>
                <span>{isSimulatingFlow ? 'Percorrendo...' : 'Percorrer Cadeia'}</span>
              </button>
            </div>

            {/* Linha da Cadeia e Nós */}
            <div className="relative py-4">
              <div className="motion-cadence absolute top-[38px] left-6 right-6" aria-hidden="true">
                <span style={{ transform: `scaleX(${Math.max(0, currentCase.steps.findIndex((step) => step.id === activeStepId)) / Math.max(1, currentCase.steps.length - 1)})` }} />
              </div>

              <div className="relative flex items-center justify-between z-10">
                {currentCase.steps.map((step) => {
                  const isActive = step.id === activeStepId;
                  const stepOrder = ['evento', 'contexto', 'decisao', 'acao', 'resultado'];
                  const isPassed = stepOrder.indexOf(step.id) <= stepOrder.indexOf(activeStepId);

                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => {
                        setActiveStepId(step.id);
                        playFeedback('press');
                      }}
                      aria-pressed={isActive}
                      className="motion-guardian-node group flex flex-col items-center gap-2 rounded-xl"
                    >
                      <div
                        className={`h-9 w-9 sm:w-11 sm:h-11 rounded-2xl flex items-center justify-center transition-colors duration-200 shadow-subtle border ${
                          isActive
                            ? 'ring-2 ring-[#2E7D6A]/60 dark:ring-[#94DFC8]/65 shadow-calm z-20'
                            : isPassed
                            ? 'scale-100 opacity-90'
                            : 'opacity-65 bg-surface border-border/60'
                        }`}
                        style={{
                          backgroundColor: isActive ? step.highlightColor : isPassed ? step.highlightColor : undefined,
                          borderColor: isActive ? '#1C2420' : '#DDD8C9',
                          color: '#1C2420',
                        }}
                      >
                        <span className="material-symbols-outlined text-[20px]">
                          {step.icon}
                        </span>
                      </div>

                      <div className="text-center">
                        <span
                          className={`text-[11px] font-mono transition-colors block ${
                            isActive
                              ? 'font-bold text-text-primary'
                              : 'text-text-muted group-hover:text-text-secondary'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Painel do Nó Ativo Selecionado */}
            <div key={activeStepId} className="motion-local-enter p-4 sm:p-6 rounded-2xl bg-surface-secondary/40 border border-border/60 flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/50 pb-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-[#1C2420] shadow-subtle"
                    style={{ backgroundColor: activeStep.highlightColor }}
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {activeStep.icon}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono uppercase text-text-muted block">
                      Etapa: {activeStep.label}
                    </span>
                    <h3 className="text-base font-bold text-text-primary tracking-tight">
                      {activeStep.headline}
                    </h3>
                  </div>
                </div>

                <span className="text-[11px] font-mono text-text-muted bg-surface px-2.5 py-1 rounded-lg border border-border/50 self-start sm:self-auto">
                  Evidências Verificadas
                </span>
              </div>

              <p className="text-[13px] text-text-secondary leading-relaxed">
                {activeStep.summary}
              </p>

              {/* Tabela de Evidências */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {activeStep.evidence.map((ev, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-surface border border-border/50 shadow-subtle flex flex-col gap-0.5"
                  >
                    <span className="text-[10px] font-mono text-text-muted uppercase">
                      {ev.label}
                    </span>
                    <span className="text-[12px] font-semibold text-text-primary truncate">
                      {ev.value}
                    </span>
                  </div>
                ))}
              </div>

              {/* Ação Pendente L2 quando o caso exige aprovação */}
              {currentCase.actionPrompt && !isCaseApproved && (
                <div className="mt-2 p-4 rounded-xl bg-[#FFF18C]/20 border border-[#FFF18C]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-mono uppercase font-bold text-amber-800">
                      Confirmação Humana L2 Requerida
                    </span>
                    <p className="text-[12px] text-text-primary">
                      {currentCase.actionPrompt.confirmMessage}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleApproveCaseAction}
                    className="px-4 py-2 rounded-xl bg-[#71DBD2] hover:bg-[#71DBD2]/90 text-[#1C2420] text-[12px] font-bold transition-transform active:scale-95 shadow-subtle flex items-center gap-1.5 self-end sm:self-auto"
                  >
                    <span className="material-symbols-outlined text-[16px]">check_circle</span>
                    <span>{currentCase.actionPrompt.label}</span>
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBVIEW 2: RADAR DE RISCOS & INTERVENÇÕES                 */}
      {/* ========================================================= */}
      {subView === 'radar' && (
        <div className="flex flex-col gap-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-border/50 pb-4">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-text-muted block">
                Monitoramento Ativo Transversal
              </span>
              <p className="text-[13px] text-text-secondary">
                O Guardian monitora anomalias financeiras, conflitos temporais e integridade biológica.
              </p>
            </div>
            <span className="text-[12px] font-mono text-text-muted">
              {radarItems.length} alertas monitorados
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {radarItems.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-2xl bg-surface border border-border/70 shadow-calm flex flex-col justify-between gap-4 transition-all hover:border-[#71DBD2]/60"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-subtle ${
                      item.severity === 'critico'
                        ? 'bg-[#C45B5B]/15 text-[#C45B5B]'
                        : item.severity === 'atencao'
                        ? 'bg-[#FFF18C]/40 text-amber-900'
                        : 'bg-[#71DBD2]/20 text-[#1C2420]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {item.domainIcon}
                    </span>
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-surface-secondary text-text-secondary">
                        {item.domainLabel}
                      </span>
                      <span className="text-[10px] font-mono text-text-muted">
                        {item.detectedAt}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-[#71DBD2]">
                        {item.autonomyLevel}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-text-primary">
                      {item.headline}
                    </h3>
                    <p className="text-[12px] text-text-secondary leading-snug">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-surface-secondary/40 border border-border/50 flex items-center justify-between gap-3 text-[11px]">
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-mono uppercase text-text-muted block">
                      Intervenção Proposta
                    </span>
                    <span className="font-semibold text-text-primary">
                      {item.interventionProposal}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSubView('actions');
                      playFeedback('press');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-surface border border-border/60 hover:border-[#71DBD2] text-text-primary font-mono text-[10px] transition-colors flex-shrink-0"
                  >
                    Ver no Centro
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBVIEW 3: CENTRO DE AÇÕES (ACTION CENTER)                */}
      {/* ========================================================= */}
      {subView === 'actions' && (
        <div className="flex flex-col gap-6 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/50 pb-4">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-text-muted block">
                Controle Operacional de Ações
              </span>
              <p className="text-[13px] text-text-secondary">
                Aprovações reais que aguardam sua confirmação e histórico recente de decisões.
              </p>
            </div>
            <span className="text-[12px] font-mono text-text-muted whitespace-nowrap shrink-0">
              {liveQueue.filter((q) => q.status === 'pending').length +
                displayedActions.filter((a) => a.status === 'pending').length}{' '}
              aguardando decisão
            </span>
          </div>

          <div className="flex flex-col gap-3.5">
            {queueError && <div role="alert">{queueError} <button className="underline" onClick={() => void loadRealGuardianQueue()}>Atualizar fila</button></div>}
            {loadingLiveQueue && liveQueue.length === 0 && (
              <div className="p-4 rounded-2xl bg-surface border border-border/60 text-[12px] text-text-muted">
                Verificando fila de aprovações...
              </div>
            )}
            {/* Fila Real do Medusa persistida no Supabase (/api/guardian/approvals) */}
            {liveQueue.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border flex flex-col gap-2.5 ${
                  item.status === 'pending'
                    ? 'bg-surface-elevated border-medusa-primary/50 shadow-calm'
                    : 'bg-surface border-border/60 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-medusa-primary/15 text-[#2A7A73] dark:text-medusa-primary font-semibold">
                        {item.domain}
                      </span>
                      <span className="text-[10.5px] font-mono text-text-muted">{item.createdAt}</span>
                      {item.status !== 'pending' && (
                        <span className="text-[10.5px] font-semibold text-text-secondary">
                          {item.status === 'approved' ? '✓ Aprovada' : item.status === 'executed' ? 'Executada' : item.status === 'rejected' ? '× Recusada' : 'Indisponível'}
                        </span>
                      )}
                    </div>
                    <h4 className="text-[13.5px] font-semibold text-text-primary">{item.title}</h4>
                    <p className="text-[12px] text-text-secondary">{item.detail}</p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    <button
                      type="button"
                      disabled={riskLoadingId === item.id}
                      onClick={() => handleDevilAdvocate(item)}
                      className="px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary"
                    >
                      {riskLoadingId === item.id ? 'Analisando...' : 'Cuidados gerais (IA)'}
                    </button>
                    {item.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          disabled={deciding || loadingLiveQueue || !!queueError}
                          onClick={() => void handleResolveLiveProposal(item.id, 'approve')}
                          className="px-3 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[11.5px] font-semibold"
                        >
                          Aprovar
                        </button>
                        <button
                          type="button"
                          disabled={deciding || loadingLiveQueue || !!queueError}
                          onClick={() => void handleResolveLiveProposal(item.id, 'reject')}
                          className="px-2.5 py-1.5 rounded-xl bg-medusa-alert/15 border border-medusa-alert/35 text-medusa-alert text-[11.5px] font-medium"
                        >
                          Recusar
                        </button>
                      </>
                    ) : (
                      <span className="px-2.5 py-1.5 rounded-xl bg-surface border border-border/60 text-[11px] text-text-muted">
                        {item.status === 'unavailable' ? 'Consulte o histórico' : 'Decisão registrada'}
                      </span>
                    )}
                  </div>
                </div>
                {item.riskNote && (
                  <div className="p-2.5 rounded-xl bg-surface-secondary/70 border border-border/60 text-[11.5px] text-text-primary whitespace-pre-wrap">
                    {item.riskNote}
                  </div>
                )}
              </div>
            ))}

            {!queueError && !loadingLiveQueue && displayedActions.length === 0 && liveQueue.length === 0 && (
              <div className="p-8 rounded-2xl bg-surface border border-border/60 text-center text-[13px] text-text-secondary">
                Nenhuma ação proposta ainda. Contestações, planos e recomendações aceitas aparecem aqui para sua decisão.
              </div>
            )}

            {/* Proteções ativas do Medusa (elimina vazio inferior com transparência útil) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div className="p-4 rounded-2xl bg-surface border border-[#94DFC8]/40 space-y-1">
                <div className="text-[12px] font-semibold text-text-primary">Blindagem do banco</div>
                <p className="text-[11.5px] text-text-secondary leading-relaxed">
                  Todas as 57 tabelas protegidas na nuvem e aprovações em portão exclusivo da sua conta.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-surface border border-[#9ACBF5]/40 space-y-1">
                <div className="text-[12px] font-semibold text-text-primary">E-mail e compras blindados</div>
                <p className="text-[11.5px] text-text-secondary leading-relaxed">
                  Códigos de segurança ocultados automaticamente; compras bancárias filtradas contra duplicidade e estorno.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-surface border border-[#C6B7F5]/40 space-y-1">
                <div className="text-[12px] font-semibold text-text-primary">Regra TOPPAN ativa</div>
                <p className="text-[11.5px] text-text-secondary leading-relaxed">
                  O celular nunca ativa Não Perturbe enquanto você estiver no turno da TOPPAN.
                </p>
              </div>
            </div>
            {displayedActions.map((action) => {
              const isPending = action.status === 'pending';
              const isApproved = action.status === 'approved' || action.status === 'executed';
              const isRejected = action.status === 'rejected';
              const isUndone = action.status === 'undone';

              return (
                <div
                  key={action.id}
                  className={`p-5 rounded-2xl border transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    isPending
                      ? 'bg-surface-elevated border-[#FFF18C]/70 ring-1 ring-[#FFF18C]/30 shadow-calm'
                      : 'bg-surface border-border/70 shadow-calm'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-surface-secondary/70 flex items-center justify-center text-text-primary flex-shrink-0 shadow-subtle">
                      <span className="material-symbols-outlined text-[20px]">
                        {action.domainIcon}
                      </span>
                    </div>

                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-surface-secondary text-text-secondary">
                          {action.domainLabel}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-[#71DBD2]">
                          {action.autonomyLevel}
                        </span>
                        <span className="text-[10px] font-mono text-text-muted">
                          {action.requestedAt}
                        </span>
                        <span
                          className={`text-[9px] font-mono uppercase px-1.5 py-0.2 rounded font-bold ${
                            isPending
                              ? 'bg-[#FFF18C] text-amber-900'
                              : isApproved
                              ? 'bg-[#ADE4B5] text-[#1C2420]'
                              : isRejected
                              ? 'bg-[#C45B5B]/20 text-[#C45B5B]'
                              : 'bg-surface-secondary text-text-muted'
                          }`}
                        >
                          {action.stateLabel ??
                            (isPending
                              ? 'Pendente L2'
                              : isApproved
                              ? 'Aprovado (exemplo)'
                              : isRejected
                              ? 'Recusado'
                              : 'Desfeito')}
                        </span>
                        {action.isExample && <ProvenanceBadge kind="fixture" />}
                      </div>

                      <h3 className="text-base font-bold text-text-primary">
                        {action.title}
                      </h3>
                      <p className="text-[12px] text-text-secondary leading-snug">
                        {action.intent}
                      </p>
                      <p className="text-[11px] text-text-muted font-mono pt-1">
                        {action.reason}
                      </p>
                    </div>
                  </div>

                  {/* Ações interativas */}
                  <div className="flex items-center gap-2 self-end sm:self-auto flex-shrink-0">
                    {isPending ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleRejectAction(action.id)}
                          className="px-3 py-1.5 rounded-xl border border-border/70 hover:border-[#C45B5B] text-[12px] font-mono text-text-secondary hover:text-[#C45B5B] transition-colors"
                        >
                          Recusar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApproveAction(action.id)}
                          className="px-4 py-1.5 rounded-xl bg-[#71DBD2] hover:bg-[#71DBD2]/90 text-[#1C2420] text-[12px] font-bold transition-transform active:scale-95 shadow-subtle flex items-center gap-1"
                        >
                          <span className="material-symbols-outlined text-[16px]">check</span>
                          <span>Aprovar</span>
                        </button>
                      </>
                    ) : action.reversible && !isUndone ? (
                      <button
                        type="button"
                        onClick={() => handleUndoAction(action.id)}
                        className="px-3 py-1.5 rounded-xl bg-surface border border-border/70 hover:border-border text-[11px] font-mono text-text-muted hover:text-text-primary transition-colors flex items-center gap-1 shadow-subtle"
                      >
                        <span className="material-symbols-outlined text-[14px]">undo</span>
                        <span>Desfazer</span>
                      </button>
                    ) : (
                      <span className="text-[11px] font-mono text-text-muted">
                        Auditado
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBVIEW 4: MATRIZ DE AUTONOMIA & CONFIANÇA HUMANA         */}
      {/* ========================================================= */}
      {subView === 'autonomia' && (
        <div className="flex flex-col gap-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-border/50 pb-4">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-text-muted block">
                Níveis de Autonomia &amp; Governança
              </span>
              <p className="text-[13px] text-text-secondary">
                O Medusa nunca eleva a autonomia de uma ação sem você. Você define os limites de cada domínio.
              </p>
            </div>
          </div>

          {/* Cards Explicativos dos Níveis */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-2xl bg-[#ADE4B5]/25 border border-[#ADE4B5]/60 flex flex-col gap-1.5">
              <span className="text-[11px] font-mono font-bold text-[#1C2420] uppercase">
                L1 · Autonomia Fluida
              </span>
              <h4 className="text-[14px] font-bold text-text-primary">Faz Sozinho</h4>
              <p className="text-[12px] text-text-secondary leading-relaxed">
                Ações de baixo risco e impacto imediato: criar lembretes, registrar histórico e sugerir planejamentos.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FFF18C]/25 border border-[#FFF18C]/60 flex flex-col gap-1.5">
              <span className="text-[11px] font-mono font-bold text-amber-900 uppercase">
                L2 · Confirmação Humana
              </span>
              <h4 className="text-[14px] font-bold text-text-primary">Pede Confirmação</h4>
              <p className="text-[12px] text-text-secondary leading-relaxed">
                Ações de médio impacto: contestar duplicidades financeiras, reagendar consultas e enviar comunicações.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#C45B5B]/15 border border-[#C45B5B]/40 flex flex-col gap-1.5">
              <span className="text-[11px] font-mono font-bold text-[#C45B5B] uppercase">
                L3 · Bloqueio de Soberania
              </span>
              <h4 className="text-[14px] font-bold text-text-primary">Bloqueia por Padrão</h4>
              <p className="text-[12px] text-text-secondary leading-relaxed">
                Ações irreversíveis ou dados íntimos: diários espirituais, exclusão de histórico e transferências financeiras.
              </p>
            </div>
          </div>

          {/* Tabela Interativa de Políticas por Domínio */}
          <div className="p-5 rounded-2xl bg-surface border border-border/70 shadow-calm flex flex-col gap-4">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-text-muted">
              Políticas de Confiança por Domínio (Clique no Nível para Alternar)
            </span>

            <div className="space-y-3">
              {trustPolicies.map((policy) => (
                <div
                  key={policy.id}
                  className="p-3.5 rounded-xl bg-surface-secondary/40 border border-border/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center flex-shrink-0 text-text-primary shadow-subtle">
                      <span className="material-symbols-outlined text-[17px]">
                        {policy.domainIcon}
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono uppercase text-text-muted">
                          {policy.domainLabel}
                        </span>
                        <span className="text-text-muted/40">•</span>
                        <span className="text-[10px] font-mono text-[#71DBD2]">
                          Score de Confiança: {policy.trustScorePercent}%
                        </span>
                      </div>
                      <h4 className="text-[13px] font-bold text-text-primary">
                        {policy.actionCategory}
                      </h4>
                      <p className="text-[11px] text-text-secondary">
                        {policy.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    {policy.humanOverrideAllowed ? (
                      <button
                        type="button"
                        onClick={() => handleCycleAutonomyLevel(policy.id)}
                        className="px-3 py-1 rounded-lg bg-surface border border-border/70 hover:border-[#71DBD2] text-[12px] font-mono font-bold text-text-primary shadow-subtle transition-all flex items-center gap-1.5"
                        title="Alternar nível de autonomia"
                      >
                        <span className="text-[#71DBD2]">●</span>
                        <span>{policy.currentLevel}</span>
                        <span className="material-symbols-outlined text-[14px] text-text-muted">swap_horiz</span>
                      </button>
                    ) : (
                      <span className="px-3 py-1 rounded-lg bg-[#C45B5B]/10 border border-[#C45B5B]/30 text-[#C45B5B] text-[12px] font-mono font-bold">
                        {policy.currentLevel} (Fixo)
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUBVIEW 5: AUDITORIA COMPLETA & TRILHA CAUSAL             */}
      {/* ========================================================= */}
      {subView === 'historico' && (
        <div className="flex flex-col gap-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-border/50 pb-4">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-text-muted block">
                Trilha de Auditoria (Audit Log)
              </span>
              <p className="text-[13px] text-text-secondary">
                Histórico imutável de todas as decisões tomadas pelo Guardian com justificativa e correlação.
              </p>
            </div>
            <span className="text-[12px] font-mono text-text-muted">
              {displayedAudit.length} registros auditados
            </span>
          </div>

          <div className="space-y-3">
            {displayedAudit.length === 0 && (
              <div className="p-8 rounded-2xl bg-surface border border-border/60 text-center text-[13px] text-text-secondary">
                A trilha de auditoria está vazia: nenhuma decisão foi registrada ainda.
              </div>
            )}
            {displayedAudit.map((log) => (
              <div
                key={log.id}
                className="p-4 rounded-2xl bg-surface border border-border/70 shadow-calm flex flex-col gap-2"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/40 pb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-surface-secondary text-text-secondary">
                      {log.domain}
                    </span>
                    <span className="text-[10px] font-mono text-text-muted">
                      {log.timestamp}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-[#71DBD2]">
                      {log.autonomyApplied}
                    </span>
                  </div>

                  <span
                    className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded font-bold self-start sm:self-auto ${
                      log.verdict === 'EXECUTADO_AUTONOMO'
                        ? 'bg-[#ADE4B5]/40 text-[#1C2420]'
                        : log.verdict === 'APROVADO_USUARIO'
                        ? 'bg-[#71DBD2]/30 text-[#1C2420]'
                        : 'bg-[#C45B5B]/20 text-[#C45B5B]'
                    }`}
                  >
                    {log.statusLabel ?? log.verdict}
                  </span>
                  {log.isExample && <ProvenanceBadge kind="fixture" />}
                </div>

                <div className="space-y-1">
                  <h4 className="text-[14px] font-bold text-text-primary">
                    {log.actionTitle}
                  </h4>
                  <p className="text-[12px] text-text-secondary">
                    {log.details}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[10px] font-mono text-text-muted pt-1">
                  <span>Política: {log.policyUsed}</span>
                  <span>ID: {log.correlationId}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
