'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useShell } from '@/context/ShellContext';
import { useAgenda } from '@/context/AgendaContext';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { TRACK_DEFINITIONS } from '@/components/education/educationFixtures';
import {
  COUNCIL_MASCOTS,
  CouncilAgentId,
  MascotAvatar,
  MascotMood,
  speakAsMascot,
  stopMascotSpeech,
  useMascotStyleMode,
} from './MascotesIA';
import { mascotVoiceEngine, useMascotSpeechState } from '@/lib/mascotVoiceEngine';
import {
  MascotSummonPayload,
  subscribeMascotSummon,
} from '@/lib/mascotCompanionBus';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';
import { useMedusaChat } from '@/context/MedusaChatContext';
import { openDockedAIChat, triggerReactiveHighlight } from '@/lib/aiPanelBus';
import { getTodayBrtIso } from '@/lib/dateBrt';

interface LiveEmailAlert {
  id: string;
  from: string;
  subject: string;
}

const CORNER_INSTANCE_ID = 'corner-companion';

/**
 * Mascote Residente Útil no Canto Inferior Direito:
 * - Escuta chamadas de qualquer botão "IA analisar" / "Propor ao Guardian" / "Coruja analisar",
 *   trocando imediatamente para o mascote especialista, EXPANDINDO o painel, exibindo a análise
 *   completa e falando o veredito com boca articulada (5 visemas reais).
 * - Sempre respeita o Painel Lateral Direito (nunca fica atrás dele).
 * - Traz ações rápidas úteis por guia (ex.: +250 ml, Abrir E-mail, Ir para Semana, etc.).
 */
export function GuiaMascotCompanion() {
  const { activeRoute, setActiveRoute, islandState, geometry, breakpoint, mode } = useShell();
  const { items: agendaItems } = useAgenda();
  const { os, version, ready } = usePersonalOS();
  const { currentTrack, faculdadeDisciplineCode } = useEducationPanel();
  const { janCardsOpen, activeFixedTotal, smartFitActive, metaAguaMl, profile } = useMedusaLiveProfile();
  const { isChatOpen, loading: chatLoading, hasUnread: chatHasUnread } = useMedusaChat();
  const speech = useMascotSpeechState();

  const [open, setOpen] = useState(false);
  const [liveEmail, setLiveEmail] = useState<LiveEmailAlert | null>(null);
  const [dismissedEmailId, setDismissedEmailId] = useState<string | null>(null);
  const [styleMode, setStyleMode] = useMascotStyleMode();
  const [aguaMlToday, setAguaMlToday] = useState<number>(0);
  const [summoned, setSummoned] = useState<MascotSummonPayload | null>(null);
  const [financeAlertOpened, setFinanceAlertOpened] = useState(false);

  const hasUrgentFinanceAlert = activeRoute === 'financas' && janCardsOpen > 0;

  useEffect(() => {
    if (hasUrgentFinanceAlert && !financeAlertOpened) {
      setFinanceAlertOpened(true);
      triggerReactiveHighlight('finance-cards', 'urgent', 'Faturas de Janeiro em aberto');
      openDockedAIChat();
    }
  }, [hasUrgentFinanceAlert, financeAlertOpened]);

  // Escuta invocações diretas ("IA analisar", "Propor ao Guardian", etc.)
  useEffect(() => {
    return subscribeMascotSummon((payload) => {
      setSummoned(payload);
      setOpen(true);
      if (payload.autoSpeak && !mascotVoiceEngine.getSnapshot().muted) {
        speakAsMascot(payload.agentId, payload.summary, undefined, CORNER_INSTANCE_ID);
      }
    });
  }, []);

  // Lê água atual da fonte oficial (/api/hoje/water) em horário de Brasília
  useEffect(() => {
    let alive = true;
    const readWater = () => {
      fetch('/api/hoje/water', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (alive && d?.ok && typeof d.waterMl === 'number') setAguaMlToday(d.waterMl);
        })
        .catch(() => null);
    };
    readWater();
    window.addEventListener('medusa:water-updated', readWater);
    return () => {
      alive = false;
      window.removeEventListener('medusa:water-updated', readWater);
    };
  }, []);

  // Checa silenciosamente se há e-mail real (pausado quando aba está oculta)
  useEffect(() => {
    let alive = true;
    const checkGmail = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      try {
        const res = await fetch('/api/iahub', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'estado' }),
        });
        const r = await res.json();
        if (!alive) return;
        if (r?.ok && Array.isArray(r.emailsAcionaveis) && r.emailsAcionaveis.length > 0) {
          const top = r.emailsAcionaveis[0];
          setLiveEmail({
            id: String(top.id || top.threadId || 'mail-1'),
            from: String(top.from || 'Remetente').replace(/<.*>/, '').trim(),
            subject: String(top.subject || 'Nova mensagem'),
          });
        }
      } catch {}
    };
    void checkGmail();
    const timer = setInterval(checkGmail, 5 * 60_000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  // Cancela fala e limpa invocação temporária ao trocar de guia
  useEffect(() => {
    stopMascotSpeech();
    setSummoned(null);
  }, [activeRoute]);

  useEffect(() => {
    if (islandState === 'processing' || islandState === 'error' || islandState === 'attention') {
      stopMascotSpeech();
    }
  }, [islandState]);

  const addQuickWater = () => {
    const today = getTodayBrtIso();
    const next = Math.min(8000, aguaMlToday + 250);
    setAguaMlToday(next);
    void fetch('/api/hoje/water', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ addMl: 250, date: today }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.ok && typeof d.waterMl === 'number') setAguaMlToday(d.waterMl);
        window.dispatchEvent(new Event('medusa:water-updated'));
      })
      .catch(() => null);
  };

  const hasFreshEmailAlert = Boolean(liveEmail && liveEmail.id !== dismissedEmailId);

  const contextNote = useMemo<{
    agentId: CouncilAgentId;
    title?: string;
    text: string;
    details?: string[];
    actions?: Array<{ label: string; route?: string; href?: string; onClick?: () => void }>;
    isAlert?: boolean;
    mood?: MascotMood;
    loading?: boolean;
  }>(() => {
    if (summoned) {
      return {
        agentId: summoned.agentId,
        title: summoned.title,
        text: summoned.summary,
        details: summoned.details,
        actions: summoned.actions,
        mood: summoned.mood || 'alegre',
        loading: summoned.loading,
      };
    }

    if (hasFreshEmailAlert && liveEmail && activeRoute !== 'email') {
      return {
        agentId: 'qwen',
        title: 'Novo e-mail na caixa',
        text: `Chegou e-mail de ${liveEmail.from} sobre "${liveEmail.subject}". Quer abrir o dashboard de prioridades?`,
        actions: [
          {
            label: 'Abrir E-mail',
            onClick: () => {
              setDismissedEmailId(liveEmail.id);
              setActiveRoute('email');
              setOpen(false);
            },
          },
        ],
        isAlert: true,
        mood: 'alerta',
      };
    }

    if (activeRoute === 'agenda') {
      const todayIso = ready ? new Date().toISOString().slice(0, 10) : '';
      const todayEvents = ready
        ? agendaItems
            .filter((it) => it.date === todayIso && it.status !== 'cancelled')
            .sort((a, b) => (a.startTime || '99:99').localeCompare(b.startTime || '99:99'))
        : [];
      if (todayEvents.length > 0) {
        const first = todayEvents[0];
        return {
          agentId: 'zapia',
          text: `Você tem ${todayEvents.length} compromisso${todayEvents.length > 1 ? 's' : ''} hoje. Próximo: ${first.title}${first.startTime ? ` às ${first.startTime}` : ''}. Dica: arraste a semana para o lado para avançar ou voltar.`,
        };
      }
      return {
        agentId: 'zapia',
        text: 'Nenhum compromisso restante hoje. Dica: clique e arraste na grade da semana para ir para a próxima ou voltar.',
      };
    }

    if (activeRoute === 'financas') {
      return {
        agentId: 'gpt',
        text: `Janeiro soma R$ ${janCardsOpen.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} em cartões + R$ ${activeFixedTotal} de fixos. ${
          smartFitActive
            ? 'Cancelar a Smart Fit economiza R$ 150/mês.'
            : 'Smart Fit já cancelada — foco em segurar novas parcelas até abril.'
        }${profile.dividaPaiPaid ? '' : ` Dívida pai: R$ ${profile.dividaPai}.`}`,
      };
    }

    if (activeRoute === 'email') {
      return {
        agentId: 'qwen',
        text: liveEmail
          ? `Mais recente: ${liveEmail.from} — "${liveEmail.subject}". Resolva primeiro os cartões Urgente e Precisa de ação.`
          : 'Use o Dashboard de Prioridades para focar só no urgente e limpar o resto em lote.',
      };
    }

    if (activeRoute === 'educacao') {
      return {
        agentId: 'gemini',
        text: 'As matérias do 3º semestre de ADM só liberam em 10/01 ao pagar os R$ 270. Nas férias (10h–15h), foque em Power Query, tópicos do ENEM e Inglês A2 para B2.',
        actions: [{ label: 'Abrir NotebookLM', href: 'https://notebooklm.google.com/' }],
      };
    }

    if (activeRoute === 'corpo') {
      const falta = Math.max(0, metaAguaMl - aguaMlToday);
      return {
        agentId: 'zapia',
        text:
          falta > 0
            ? `Para seus ${profile.pesoKg} kg, sua meta é ${metaAguaMl} ml. Você já bebeu ${aguaMlToday} ml (faltam ${falta} ml).`
            : `Meta de ${metaAguaMl} ml batida hoje! Tente desacelerar antes das ${profile.dormirMeta} para melhorar seu sono.`,
        actions: falta > 0 ? [{ label: '+250 ml', onClick: addQuickWater }] : undefined,
      };
    }

    if (activeRoute === 'guardian') {
      const pending = ready
        ? os.actionViews(50).filter((a) => a.state === 'aguardando_aprovacao').length
        : 0;
      return {
        agentId: 'claude',
        text:
          pending > 0
            ? `Há ${pending} ação${pending > 1 ? 'ões' : ''} aguardando sua aprovação explícita.`
            : 'Nenhuma aprovação pendente agora. Sync por registro e proteções de API ativos.',
      };
    }

    if (activeRoute === 'espiritual' || activeRoute === 'progresso') {
      return {
        agentId: 'antigravity',
        text: 'Seu estudo diário de 15 minutos em Apocalipse já está pronto com versículo, contexto e explicação prática.',
      };
    }

    const osTasks = ready ? os.taskViews() : [];
    const overdue = osTasks.filter((t) => t.overdue).length;
    return {
      agentId: 'gemini',
      text:
        overdue > 0
          ? `Você tem ${overdue} tarefa${overdue > 1 ? 's' : ''} atrasada${overdue > 1 ? 's' : ''}. Resolva uma de cada vez sem pressa.`
          : `Tudo organizado em Hoje (${aguaMlToday} ml de água registrados). Clique em "IA analisar" em qualquer módulo para eu chamar o especialista aqui.`,
      actions: [
        { label: '+250 ml água', onClick: addQuickWater },
        { label: 'Ver Agenda', route: 'agenda' },
      ],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    summoned,
    activeRoute,
    agendaItems,
    ready,
    version,
    currentTrack,
    faculdadeDisciplineCode,
    liveEmail,
    hasFreshEmailAlert,
    aguaMlToday,
    janCardsOpen,
    activeFixedTotal,
    smartFitActive,
    metaAguaMl,
    profile,
  ]);

  const resident = COUNCIL_MASCOTS[contextNote.agentId];

  useEffect(() => {
    if (!ready || contextNote.loading) return;
    mascotVoiceEngine.preload({
      agentId: contextNote.agentId,
      text: contextNote.text,
    });
  }, [contextNote.agentId, contextNote.text, contextNote.loading, ready]);

  const isTalkingHere =
    speech.sourceInstanceId === CORNER_INSTANCE_ID && speech.speakingAgentId === contextNote.agentId;

  const rightOffsetPx =
    breakpoint !== 'mobile' && geometry.isContextVisible
      ? geometry.effectiveContextWidth + 16
      : 16;

  // Quando o Painel Lateral já está visível no desktop (exceto na Agenda, que não tem o botão
  // "Medusa IA" no topo), evita duplicar o botão flutuante "Chat IA" colidindo com a borda.
  const panelHasOwnChatButton =
    breakpoint !== 'mobile' && geometry.isContextVisible && activeRoute !== 'agenda';
  const showFloatingLauncher = !isChatOpen && !panelHasOwnChatButton;

  if (!open && !showFloatingLauncher) return null;

  return (
    <div
      style={{ right: `${rightOffsetPx}px` }}
      className="fixed bottom-[24px] z-40 flex flex-col items-end gap-2.5 pointer-events-none transition-[right] duration-300"
    >
      {open && (
        <section
          aria-label={`Assistente ${resident.animal}`}
          className="pointer-events-auto w-[min(360px,calc(100vw-24px))] rounded-2xl bg-surface/95 backdrop-blur-xl border border-medusa-primary/45 shadow-island p-4 flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-2 duration-150"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <MascotAvatar
                id={contextNote.agentId}
                instanceId={CORNER_INSTANCE_ID}
                size={46}
                speaking={isTalkingHere}
                mood={contextNote.mood || (contextNote.isAlert ? 'alerta' : 'idle')}
                enableCursorTrack
                expandOnSpeak
              />
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-text-primary leading-tight truncate">
                  {contextNote.title || `${resident.animal} (${resident.name})`}
                </div>
                <div className="text-[11px] text-text-muted truncate">
                  {resident.animal} · {resident.role}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setStyleMode(styleMode === 'vivo' ? '3d' : 'vivo')}
                title={styleMode === 'vivo' ? 'Trocar para retrato 3D' : 'Trocar para mascote Vivo com boca articulada'}
                className="px-2 py-1 rounded-lg bg-surface-secondary/70 border border-border/60 text-[10.5px] font-medium text-text-secondary hover:text-text-primary transition-colors"
              >
                {styleMode === 'vivo' ? 'Vivo' : '3D'}
              </button>
              <button
                type="button"
                onClick={() => mascotVoiceEngine.toggleMuted()}
                aria-label={speech.muted ? 'Ativar voz' : 'Silenciar voz'}
                title={speech.muted ? 'Ativar voz' : 'Silenciar voz'}
                className={`p-1.5 rounded-full transition-colors ${
                  speech.muted
                    ? 'bg-medusa-alert/15 text-medusa-alert'
                    : 'text-text-muted hover:text-text-primary hover:bg-surface-secondary/70'
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">
                  {speech.muted ? 'volume_off' : 'volume_up'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopMascotSpeech();
                  setSummoned(null);
                  setOpen(false);
                }}
                aria-label="Fechar"
                className="p-1.5 rounded-full text-text-muted hover:text-text-primary hover:bg-surface-secondary/70"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
          </div>

          <div aria-live="polite" className="space-y-2">
            <p className="text-[12.5px] text-text-primary leading-relaxed flex items-start gap-2">
              {contextNote.loading && (
                <span className="mt-1 w-3.5 h-3.5 rounded-full border-2 border-medusa-primary border-t-transparent animate-spin shrink-0" />
              )}
              <span>{contextNote.text}</span>
            </p>

            {contextNote.details && contextNote.details.length > 0 && (
              <ul className="space-y-1 pl-4 list-disc text-[11.5px] text-text-secondary bg-surface-secondary/45 rounded-xl p-2.5 border border-border/50">
                {contextNote.details.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {!contextNote.loading &&
              (isTalkingHere ? (
                <button
                  type="button"
                  onClick={() => stopMascotSpeech()}
                  className="btn-interactive min-h-[34px] px-3 py-1 rounded-xl bg-medusa-alert/15 border border-medusa-alert/40 text-[12px] font-medium text-text-primary flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[15px]">stop_circle</span>
                  <span>Parar</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={speech.muted}
                  onClick={() =>
                    speakAsMascot(contextNote.agentId, contextNote.text, undefined, CORNER_INSTANCE_ID)
                  }
                  className="btn-interactive min-h-[34px] px-3 py-1 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold flex items-center gap-1.5 disabled:opacity-45"
                >
                  <span className="material-symbols-outlined text-[15px]">volume_up</span>
                  <span>Ouvir</span>
                </button>
              ))}

            {contextNote.actions?.map((act) =>
              act.href ? (
                <a
                  key={act.label}
                  href={act.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-interactive min-h-[34px] px-3 py-1 rounded-xl bg-surface-secondary border border-border/70 text-[12px] font-medium text-text-primary flex items-center"
                >
                  {act.label}
                </a>
              ) : (
                <button
                  key={act.label}
                  type="button"
                  onClick={() => {
                    if (act.onClick) act.onClick();
                    if (act.route) {
                      setActiveRoute(act.route);
                      setOpen(false);
                    }
                  }}
                  className="btn-interactive min-h-[34px] px-3 py-1 rounded-xl bg-surface-secondary border border-border/70 text-[12px] font-medium text-text-primary"
                >
                  {act.label}
                </button>
              )
            )}

            {hasFreshEmailAlert && liveEmail && !summoned && (
              <button
                type="button"
                onClick={() => setDismissedEmailId(liveEmail.id)}
                className="text-[11.5px] text-text-muted hover:text-text-primary px-2 py-1 ml-auto"
              >
                Dispensar
              </button>
            )}
          </div>
        </section>
      )}

      {/* Botão flutuante Chat IA — apenas no mobile fora do modo foco/aula (onde já existe botão Medusa IA no topo!) */}
      {showFloatingLauncher && mode !== 'foco' && (
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            openDockedAIChat();
          }}
          aria-label="Abrir Medusa IA"
          className={`sm:hidden pointer-events-auto relative rounded-full p-1.5 bg-surface shadow-island hover:scale-105 active:scale-95 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring flex items-center gap-2 ${
            hasUrgentFinanceAlert
              ? 'border-2 border-rose-500/80'
              : 'border border-border/80'
          }`}
        >
          <MascotAvatar
            id={contextNote.agentId}
            instanceId={open ? 'launcher-idle' : CORNER_INSTANCE_ID}
            size={36}
            speaking={!open && isTalkingHere}
            mood={contextNote.mood || (contextNote.isAlert ? 'alerta' : 'idle')}
          />
          <span className="text-[11.5px] font-semibold text-text-primary hidden sm:inline">
            {chatLoading ? 'Respondendo...' : 'Medusa IA'}
          </span>
          {(hasFreshEmailAlert || Boolean(summoned) || hasUrgentFinanceAlert || chatHasUnread || chatLoading) && (
            <span
              aria-label="Aviso ativo"
              className={`absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-surface ${
                chatHasUnread || chatLoading ? 'bg-medusa-primary animate-pulse' : 'bg-rose-500'
              }`}
            />
          )}
        </button>
      )}
    </div>
  );
}
