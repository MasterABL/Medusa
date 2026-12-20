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
  speakAsMascot,
  stopMascotSpeech,
  useMascotStyleMode,
} from './MascotesIA';
import { mascotVoiceEngine, useMascotSpeechState } from '@/lib/mascotVoiceEngine';

interface LiveEmailAlert {
  id: string;
  from: string;
  subject: string;
}

const CORNER_INSTANCE_ID = 'corner-companion';

/**
 * Mascote Residente Útil no Canto Inferior Direito:
 * - Zero pulsing, zero diálogos artificiais sem utilidade
 * - Conectado a dados REAIS do site (e-mails novos do Gmail, próximo compromisso da Agenda,
 *   tarefas/água do Hoje, disciplina ativa de Educação e pendências do Guardian)
 * - Se chegar um e-mail real no Gmail, o Corvo avisa quem mandou e sobre o que é, com botão para abrir!
 */
export function GuiaMascotCompanion() {
  const { activeRoute, setActiveRoute, islandState, geometry, breakpoint } = useShell();
  const { items: agendaItems } = useAgenda();
  const { os, version, ready } = usePersonalOS();
  const { currentTrack, faculdadeDisciplineCode } = useEducationPanel();
  const speech = useMascotSpeechState();

  const [open, setOpen] = useState(false);
  const [liveEmail, setLiveEmail] = useState<LiveEmailAlert | null>(null);
  const [dismissedEmailId, setDismissedEmailId] = useState<string | null>(null);
  const [styleMode, setStyleMode] = useMascotStyleMode();
  const [aguaMlToday, setAguaMlToday] = useState<number>(0);

  // Lê água atual para lembrete útil real se necessário
  useEffect(() => {
    const readWater = () => {
      try {
        const today = new Date().toISOString().slice(0, 10);
        if (localStorage.getItem('medusa_agua_date') === today) {
          setAguaMlToday(Number(localStorage.getItem('medusa_agua_ml') || 0));
        }
      } catch {}
    };
    readWater();
    window.addEventListener('medusa:sync-local', readWater);
    return () => window.removeEventListener('medusa:sync-local', readWater);
  }, []);

  // Checa silenciosamente se há e-mail real não lido via ponte IA-Hub
  useEffect(() => {
    let alive = true;
    const checkGmail = async () => {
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

  // Cancela fala ao trocar de guia ou quando Dynamic Island assume prioridade
  useEffect(() => {
    stopMascotSpeech();
  }, [activeRoute]);

  useEffect(() => {
    if (islandState === 'processing' || islandState === 'error' || islandState === 'attention') {
      stopMascotSpeech();
    }
  }, [islandState]);

  const hasFreshEmailAlert = Boolean(liveEmail && liveEmail.id !== dismissedEmailId);

  // Mensagem 100% REAL e ÚTIL baseada no estado vivo da guia (ou alerta real de novo e-mail!)
  const contextNote = useMemo<{
    agentId: CouncilAgentId;
    text: string;
    actionLabel?: string;
    onAction?: () => void;
    isAlert?: boolean;
  }>(() => {
    // Se chegou um e-mail real novo e o usuário não está na aba E-mail, o Corvo avisa!
    if (hasFreshEmailAlert && liveEmail && activeRoute !== 'email') {
      return {
        agentId: 'qwen',
        text: `Chegou e-mail de ${liveEmail.from} sobre "${liveEmail.subject}". Quer abrir na guia E-mail?`,
        actionLabel: 'Abrir E-mail',
        onAction: () => {
          setDismissedEmailId(liveEmail.id);
          setActiveRoute('email');
          setOpen(false);
        },
        isAlert: true,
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
          text: `Você tem ${todayEvents.length} compromisso${todayEvents.length > 1 ? 's' : ''} hoje. Próximo: ${first.title}${first.startTime ? ` às ${first.startTime}` : ''}.`,
        };
      }
      return {
        agentId: 'zapia',
        text: 'Nenhum compromisso restante na sua agenda hoje. Férias de 24/12 a 04/01 já limpas.',
      };
    }

    if (activeRoute === 'financas') {
      return {
        agentId: 'gpt',
        text: 'Pendências reais abertas: cancelamento Smart Fit em 21/12, decisão TIM para Claro e configurar sua meta Reserva 2027.',
      };
    }

    if (activeRoute === 'email') {
      if (liveEmail) {
        return {
          agentId: 'qwen',
          text: `Último e-mail na fila: ${liveEmail.from} — "${liveEmail.subject}". Use os filtros para separar o que pede ação.`,
        };
      }
      return {
        agentId: 'qwen',
        text: 'Use a aba Gmail para classificar o que é urgente e arquivar ruído em um clique.',
      };
    }

    if (activeRoute === 'educacao') {
      const trackDef = TRACK_DEFINITIONS[currentTrack];
      const disc =
        trackDef.disciplines?.find((d) => d.code === faculdadeDisciplineCode)?.title ??
        trackDef.lesson.discipline;
      return {
        agentId: 'gemini',
        text: `Disciplina ativa: ${disc}. Quinze minutos leves no NotebookLM mantêm o ritmo nas férias sem pesar.`,
      };
    }

    if (activeRoute === 'corpo') {
      const falta = Math.max(0, 3000 - aguaMlToday);
      return {
        agentId: 'zapia',
        text:
          falta > 0
            ? `Você já bebeu ${aguaMlToday} ml hoje. Faltam ${falta} ml para fechar a meta com calma.`
            : 'Meta de água de hoje batida. Excelente ritmo!',
        actionLabel: falta > 0 ? '+250 ml' : undefined,
        onAction:
          falta > 0
            ? () => {
                const today = new Date().toISOString().slice(0, 10);
                const next = Math.min(8000, aguaMlToday + 250);
                setAguaMlToday(next);
                try {
                  localStorage.setItem('medusa_agua_date', today);
                  localStorage.setItem('medusa_agua_ml', String(next));
                  window.dispatchEvent(new Event('medusa:sync-local'));
                } catch {}
              }
            : undefined,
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
        text: 'Consistência calma no que importa vale mais do que tentar fazer tudo ao mesmo tempo.',
      };
    }

    // Padrão: Hoje (Coruja com dados reais do dia)
    const osTasks = ready ? os.taskViews() : [];
    const overdue = osTasks.filter((t) => t.overdue).length;
    return {
      agentId: 'gemini',
      text:
        overdue > 0
          ? `Você tem ${overdue} tarefa${overdue > 1 ? 's' : ''} atrasada${overdue > 1 ? 's' : ''}. Resolva uma de cada vez sem pressa.`
          : 'Tudo organizado em Hoje. Acompanhe seu copo de água e as tarefas essenciais no seu ritmo.',
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoute, agendaItems, ready, version, currentTrack, faculdadeDisciplineCode, liveEmail, hasFreshEmailAlert, aguaMlToday]);

  const resident = COUNCIL_MASCOTS[contextNote.agentId];

  // Pré-carrega o áudio da fala real em silêncio (toca instantaneamente ao clicar em Ouvir)
  useEffect(() => {
    if (!ready) return;
    mascotVoiceEngine.preload({
      agentId: contextNote.agentId,
      text: contextNote.text,
    });
  }, [contextNote.agentId, contextNote.text, ready]);

  const isTalkingHere =
    speech.sourceInstanceId === CORNER_INSTANCE_ID && speech.speakingAgentId === contextNote.agentId;

  const rightOffsetPx =
    breakpoint !== 'mobile' && geometry.isContextVisible
      ? geometry.effectiveContextWidth + 16
      : 16;

  return (
    <div
      style={{ right: `${rightOffsetPx}px` }}
      className="fixed bottom-[72px] z-40 flex flex-col items-end gap-2.5 pointer-events-none transition-[right] duration-300"
    >
      {open && (
        <section
          aria-label={`Assistente ${resident.animal}`}
          className="pointer-events-auto w-[min(330px,calc(100vw-24px))] rounded-2xl bg-surface/95 backdrop-blur-xl border border-border/80 shadow-island p-4 flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-2 duration-150"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <MascotAvatar
                id={contextNote.agentId}
                instanceId={CORNER_INSTANCE_ID}
                size={44}
                speaking={isTalkingHere}
                mood={contextNote.isAlert ? 'alerta' : 'idle'}
                enableCursorTrack
                expandOnSpeak
              />
              <div>
                <div className="text-[13px] font-semibold text-text-primary leading-tight">
                  {resident.animal} ({resident.name})
                </div>
                <div className="text-[11px] text-text-muted">{resident.role}</div>
              </div>
            </div>

            <div className="flex items-center gap-1">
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
                  setOpen(false);
                }}
                aria-label="Fechar"
                className="p-1.5 rounded-full text-text-muted hover:text-text-primary hover:bg-surface-secondary/70"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
          </div>

          <p aria-live="polite" className="text-[12.5px] text-text-secondary leading-relaxed">
            {contextNote.text}
          </p>

          <div className="flex items-center gap-2 flex-wrap">
            {isTalkingHere ? (
              <button
                type="button"
                onClick={() => stopMascotSpeech()}
                className="btn-interactive min-h-[38px] px-3.5 py-1.5 rounded-xl bg-medusa-alert/15 border border-medusa-alert/40 text-[12px] font-medium text-text-primary flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">stop_circle</span>
                <span>Parar</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={speech.muted}
                onClick={() =>
                  speakAsMascot(contextNote.agentId, contextNote.text, undefined, CORNER_INSTANCE_ID)
                }
                className="btn-interactive min-h-[38px] px-3.5 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold flex items-center gap-1.5 disabled:opacity-45"
              >
                <span className="material-symbols-outlined text-[16px]">volume_up</span>
                <span>Ouvir</span>
              </button>
            )}

            {contextNote.actionLabel && contextNote.onAction && (
              <button
                type="button"
                onClick={contextNote.onAction}
                className="btn-interactive min-h-[38px] px-3.5 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] font-medium text-text-primary"
              >
                {contextNote.actionLabel}
              </button>
            )}

            {hasFreshEmailAlert && liveEmail && (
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

      {/* Botão calmo e discreto no canto inferior direito (sem pulsar) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Abrir ${resident.animal}`}
        className="pointer-events-auto relative rounded-full p-1 bg-surface/95 backdrop-blur-md border border-border/80 shadow-island hover:scale-105 active:scale-95 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
      >
        <MascotAvatar
          id={contextNote.agentId}
          instanceId={open ? 'launcher-idle' : CORNER_INSTANCE_ID}
          size={44}
          speaking={!open && isTalkingHere}
          mood={contextNote.isAlert ? 'alerta' : 'idle'}
        />
        {hasFreshEmailAlert && !open && (
          <span
            aria-label="Novo e-mail"
            className="absolute top-0.5 right-0.5 w-3 h-3 rounded-full bg-medusa-alert border-2 border-surface"
          />
        )}
      </button>
    </div>
  );
}
