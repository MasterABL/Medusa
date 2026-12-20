'use client';

import React, { useMemo, useState } from 'react';
import { useShell } from '@/context/ShellContext';
import { useAgenda } from '@/context/AgendaContext';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { useEducationPanel } from '@/context/EducationPanelContext';
import { getReconciledFinanceData } from '@/components/financas/financeBridge';
import { FINANCIAL_ANOMALIES } from '@/components/financas/financeFixtures';
import { TRACK_DEFINITIONS } from '@/components/education/educationFixtures';
import { playFeedback } from '@/lib/audioFeedback';
import { MascotAvatar, CouncilAgentId } from './MascotesIA';
import { summonMascotCompanion } from '@/lib/mascotCompanionBus';

export interface ModulosSnapshot360 {
  financas: {
    livreTotal: number;
    livrePercent: number;
    runwayDays: number;
    obrigacoesCount: number;
    anomaliasAbertas: number;
  };
  educacao: {
    trilhaAtiva: string;
    disciplinaAtiva: string;
    topicoFoco: string;
    sessaoConcluida: boolean;
  };
  corpo: {
    aguaMl: number;
    metaAgua: number;
    pctAgua: number;
    sessoesRegistradas: number;
  };
  agendaHojeCount: number;
  emailsNaoLidos: number;
}

export function useModulosSnapshot360(aguaMl: number, metaAgua: number): ModulosSnapshot360 {
  const { items: agendaItems } = useAgenda();
  const { os, version, ready } = usePersonalOS();
  const { currentTrack, faculdadeDisciplineCode, isSessionCompleted, facultyExtraDisciplines } =
    useEducationPanel();

  return useMemo(() => {
    const finance = getReconciledFinanceData();
    const anomaliasAbertas = ready
      ? FINANCIAL_ANOMALIES.filter((a) => !os.disputeFor(a.id)).length
      : FINANCIAL_ANOMALIES.length;

    const trackDef = TRACK_DEFINITIONS[currentTrack];
    const allFacDisciplines = [...(trackDef.disciplines ?? []), ...facultyExtraDisciplines];
    const selectedDisc =
      currentTrack === 'faculdade'
        ? allFacDisciplines.find((d) => d.code === faculdadeDisciplineCode) ??
          allFacDisciplines.find((d) => d.isActive)
        : undefined;

    const bodySessions = ready ? os.body.sessions() : [];
    const todayIso = ready ? new Date().toISOString().slice(0, 10) : '';
    const agendaHojeCount = ready
      ? agendaItems.filter((it) => it.date === todayIso && it.status !== 'cancelled').length
      : 0;

    const inbox = ready ? os.emailInbox() : { status: 'loading' as const };
    const emailsNaoLidos = inbox.status === 'ready' ? inbox.data.counts.nao_lidos : 0;

    return {
      financas: {
        livreTotal: finance.livreTotal,
        livrePercent: finance.livrePercent,
        runwayDays: finance.runwayDays,
        obrigacoesCount: finance.obligations.length,
        anomaliasAbertas,
      },
      educacao: {
        trilhaAtiva:
          currentTrack === 'faculdade'
            ? 'Faculdade'
            : currentTrack === 'ingles'
              ? 'Inglês'
              : 'ENEM',
        disciplinaAtiva: selectedDisc?.title ?? trackDef.lesson.discipline,
        topicoFoco: selectedDisc?.focusTopic ?? trackDef.lesson.topic,
        sessaoConcluida: isSessionCompleted,
      },
      corpo: {
        aguaMl,
        metaAgua,
        pctAgua: Math.min(100, Math.round((aguaMl / metaAgua) * 100)),
        sessoesRegistradas: bodySessions.length,
      },
      agendaHojeCount,
      emailsNaoLidos,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    agendaItems,
    os,
    version,
    ready,
    currentTrack,
    faculdadeDisciplineCode,
    isSessionCompleted,
    facultyExtraDisciplines,
    aguaMl,
    metaAgua,
  ]);
}

interface Modulos360PanelProps {
  snapshot: ModulosSnapshot360;
  onScheduleBlock: (opts: {
    id: string;
    time: string;
    title: string;
    tag: string;
    domain: 'personal' | 'education' | 'body' | 'finance';
    sourceType: 'task' | 'finance_deadline' | 'review';
  }) => void;
  onAnalyzeModule: (modulo: 'financas' | 'educacao' | 'corpo', resumo: string) => Promise<string>;
  onCelebrate: (agent: CouncilAgentId, message: string) => void;
}

function formatBRL(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}

export function Modulos360Panel({
  snapshot,
  onScheduleBlock,
  onAnalyzeModule,
  onCelebrate,
}: Modulos360PanelProps) {
  const { setActiveRoute } = useShell();
  const { os } = usePersonalOS();
  const [busyModule, setBusyModule] = useState<'financas' | 'educacao' | 'corpo' | null>(null);
  const [moduleInsight, setModuleInsight] = useState<Record<string, string>>({});

  const runModuleAI = async (
    modulo: 'financas' | 'educacao' | 'corpo',
    agent: CouncilAgentId,
    resumo: string
  ) => {
    setBusyModule(modulo);
    playFeedback('navigation');

    const meta = {
      financas: {
        title: 'Análise Financeira · Raposa',
        loadingText: 'Analisando seu caixa, pendências Smart Fit, TIM → Claro e meta 2027...',
        fallbackSummary:
          'Priorize cancelar a Smart Fit presencialmente em 21/12 para travar cobrança recorrente e decida a portabilidade TIM para Claro antes de configurar o aporte mensal da Reserva 2027.',
        details: [
          `Caixa de referência: ${formatBRL(snapshot.financas.livreTotal)} (${snapshot.financas.livrePercent}% livre).`,
          'Smart Fit: cancelar presencialmente e guardar protocolo + conferir última fatura.',
          'TIM → Claro: comparar Claro Controle (~R$ 59,90 com WhatsApp ilimitado) e checar fidelidade no Meu TIM.',
        ],
        route: 'financas',
        routeLabel: 'Abrir Finanças',
      },
      educacao: {
        title: 'Plano de Estudos · Coruja',
        loadingText: `Montando revisão leve para ${snapshot.educacao.disciplinaAtiva} no NotebookLM...`,
        fallbackSummary: `Para ${snapshot.educacao.disciplinaAtiva}, faça blocos curtos de 20 a 25 minutos no NotebookLM nos dias úteis das férias (24/12 a 04/01), mantendo 24, 25 e 31 livres para descanso real.`,
        details: [
          `Disciplina ativa: ${snapshot.educacao.disciplinaAtiva} (${snapshot.educacao.trilhaAtiva}).`,
          `Foco atual: ${snapshot.educacao.topicoFoco}.`,
          'Sugestão: 5 perguntas ativas no NotebookLM ao final de cada bloco.',
        ],
        route: 'educacao',
        routeLabel: 'Abrir Educação',
      },
      corpo: {
        title: 'Ritmo & Hidratação · Beija-flor',
        loadingText: 'Conferindo sua hidratação de hoje e ritmo da rotina...',
        fallbackSummary:
          snapshot.corpo.aguaMl >= snapshot.corpo.metaAgua
            ? `Você já atingiu ${snapshot.corpo.aguaMl} ml hoje. Excelente consistência — mantenha apenas goles leves até a noite.`
            : `Você registrou ${snapshot.corpo.aguaMl} ml de ${snapshot.corpo.metaAgua} ml hoje (${snapshot.corpo.pctAgua}%). Um copo de 250 ml agora já te deixa no ritmo ideal sem pesar.`,
        details: [
          `Hidratação atual: ${snapshot.corpo.aguaMl} / ${snapshot.corpo.metaAgua} ml.`,
          'Rotina real: acorda 06:20, ônibus 07:05, saída da TOPPAN às 14:00.',
          'Sem fichas de academia inventadas — foco em água, sono e energia reais.',
        ],
        route: 'corpo',
        routeLabel: 'Abrir Corpo',
      },
    }[modulo];

    // Troca imediatamente para o mascote especialista e EXPANDE o painel no canto!
    summonMascotCompanion({
      agentId: agent,
      title: meta.title,
      summary: meta.loadingText,
      loading: true,
      autoSpeak: false,
      mood: 'pensativo',
      actions: [{ label: meta.routeLabel, route: meta.route }],
    });

    try {
      const text = await Promise.race([
        onAnalyzeModule(modulo, resumo),
        new Promise<string>((resolve) => setTimeout(() => resolve(''), 3200)),
      ]);
      const finalSummary =
        text && !/indisponível|fallback|erro/i.test(text) ? text : meta.fallbackSummary;
      setModuleInsight((prev) => ({ ...prev, [modulo]: finalSummary }));
      onCelebrate(agent, `Análise IA concluída para ${modulo}!`);

      summonMascotCompanion({
        agentId: agent,
        title: meta.title,
        summary: finalSummary,
        details: meta.details,
        loading: false,
        autoSpeak: true,
        mood: 'alegre',
        actions: [{ label: meta.routeLabel, route: meta.route }],
      });
    } finally {
      setBusyModule(null);
    }
  };

  return (
    <div className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-[15px] font-semibold text-text-primary">
          Finanças, Educação e Corpo
        </h2>
        <span className="text-[11px] font-mono text-text-muted">
          Agenda: {snapshot.agendaHojeCount} · E-mails: {snapshot.emailsNaoLidos}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* FINANÇAS */}
        <div className="p-4 rounded-2xl bg-surface-secondary/50 border border-border/60 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <MascotAvatar
                id="gpt"
                size={42}
                mood={
                  busyModule === 'financas'
                    ? 'pensativo'
                    : snapshot.financas.anomaliasAbertas > 0
                      ? 'alerta'
                      : 'idle'
                }
              />
              <div>
                <div className="text-[12.5px] font-semibold text-text-primary">Finanças</div>
                <div className="text-[10.5px] font-mono text-text-muted">Raposa · Caixa</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveRoute('financas')}
              className="text-[11px] font-medium text-[#2A7A73] dark:text-medusa-primary hover:underline"
            >
              Abrir
            </button>
          </div>

          <div className="text-[12px] text-text-secondary space-y-1">
            <div>
              Livre: <strong className="text-text-primary tabular-nums">{formatBRL(snapshot.financas.livreTotal)}</strong>{' '}
              ({snapshot.financas.livrePercent}%) · Sustento {snapshot.financas.runwayDays}d
            </div>
            <div className="text-[11px] text-text-muted">
              {snapshot.financas.obrigacoesCount} compromissos · {snapshot.financas.anomaliasAbertas} anomalia(s) pendente(s)
            </div>
          </div>

          {moduleInsight.financas && (
            <div className="summary-item-rise p-2.5 rounded-xl bg-surface border border-border/60 text-[11.5px] text-text-secondary whitespace-pre-line">
              {moduleInsight.financas}
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            <button
              type="button"
              onClick={() => {
                onScheduleBlock({
                  id: `fin-${Date.now()}`,
                  time: '15:30',
                  title: 'Revisar 05-Financas + decidir portabilidade TIM e Smart Fit',
                  tag: 'Finanças',
                  domain: 'finance',
                  sourceType: 'finance_deadline',
                });
                onCelebrate('gpt', 'Revisão financeira agendada na Agenda e na Linha do Tempo!');
              }}
              className="btn-interactive px-2.5 py-1.5 rounded-xl bg-medusa-support/25 border border-medusa-support/50 text-[11px] font-semibold text-text-primary"
            >
              + Agendar revisão
            </button>
            <button
              type="button"
              disabled={busyModule === 'financas'}
              onClick={() =>
                runModuleAI(
                  'financas',
                  'gpt',
                  `Caixa livre ${formatBRL(snapshot.financas.livreTotal)} (${snapshot.financas.livrePercent}%), sustento ${snapshot.financas.runwayDays} dias, ${snapshot.financas.obrigacoesCount} obrigacoes, ${snapshot.financas.anomaliasAbertas} anomalias abertas. Pendencias reais: cancelar Smart Fit presencialmente amanha e decidir portabilidade TIM.`
                )
              }
              className="btn-interactive px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 text-[11px] font-medium text-text-primary disabled:opacity-60"
            >
              {busyModule === 'financas' ? 'Analisando...' : 'IA analisar'}
            </button>
            {snapshot.financas.anomaliasAbertas > 0 && FINANCIAL_ANOMALIES[0] && (
              <button
                type="button"
                onClick={() => {
                  const a = FINANCIAL_ANOMALIES[0];
                  os.disputeCharge({
                    anomalyId: a.id,
                    description: a.title,
                    amount: a.amount,
                    origin: 'fixture',
                  });
                  onCelebrate('claude', 'Proposta enviada ao Guardian para sua aprovação!');
                  summonMascotCompanion({
                    agentId: 'claude',
                    title: 'Proposta no Guardian · Polvo',
                    summary: `Registrei "${a.title}" no Guardian aguardando sua aprovação explícita. Nenhuma cobrança ou contestação externa é disparada sem o seu clique.`,
                    details: [
                      `Item: ${a.title} (R$ ${a.amount.toFixed(2).replace('.', ',')}).`,
                      'Regra aplicada: L2 — aprovação humana obrigatória antes de qualquer ação financeira.',
                    ],
                    loading: false,
                    autoSpeak: true,
                    mood: 'alerta',
                    actions: [{ label: 'Abrir Guardian', route: 'guardian' }],
                  });
                }}
                className="btn-interactive px-2.5 py-1.5 rounded-xl bg-medusa-alert/15 border border-medusa-alert/40 text-[11px] font-medium text-text-primary"
              >
                Propor ao Guardian
              </button>
            )}
          </div>
        </div>

        {/* EDUCAÇÃO */}
        <div className="p-4 rounded-2xl bg-surface-secondary/50 border border-border/60 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <MascotAvatar
                id="gemini"
                size={42}
                mood={
                  busyModule === 'educacao'
                    ? 'pensativo'
                    : snapshot.educacao.sessaoConcluida
                      ? 'comemorando'
                      : 'idle'
                }
              />
              <div>
                <div className="text-[12.5px] font-semibold text-text-primary">Educação</div>
                <div className="text-[10.5px] font-mono text-text-muted">Coruja · {snapshot.educacao.trilhaAtiva}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveRoute('educacao')}
              className="text-[11px] font-medium text-[#2A7A73] dark:text-medusa-primary hover:underline"
            >
              Abrir
            </button>
          </div>

          <div className="text-[12px] text-text-secondary space-y-1">
            <div className="font-medium text-text-primary truncate">{snapshot.educacao.disciplinaAtiva}</div>
            <div className="text-[11px] text-text-muted truncate">Foco: {snapshot.educacao.topicoFoco}</div>
          </div>

          {moduleInsight.educacao && (
            <div className="summary-item-rise p-2.5 rounded-xl bg-surface border border-border/60 text-[11.5px] text-text-secondary whitespace-pre-line">
              {moduleInsight.educacao}
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            <button
              type="button"
              onClick={() => {
                onScheduleBlock({
                  id: `edu-${Date.now()}`,
                  time: '16:30',
                  title: `Revisão ${snapshot.educacao.disciplinaAtiva} no NotebookLM`,
                  tag: 'Educação',
                  domain: 'education',
                  sourceType: 'review',
                });
                onCelebrate('gemini', 'Bloco de revisão criado na Agenda e na Linha do Tempo!');
              }}
              className="btn-interactive px-2.5 py-1.5 rounded-xl bg-medusa-primary/20 border border-medusa-primary/45 text-[11px] font-semibold text-text-primary"
            >
              + Bloco revisão
            </button>
            <button
              type="button"
              disabled={busyModule === 'educacao'}
              onClick={() =>
                runModuleAI(
                  'educacao',
                  'gemini',
                  `Trilha ativa: ${snapshot.educacao.trilhaAtiva}. Disciplina em foco: ${snapshot.educacao.disciplinaAtiva} (${snapshot.educacao.topicoFoco}). Ferias totais de 24/12 a 04/01 com revisao leve no Gemini NotebookLM.`
                )
              }
              className="btn-interactive px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 text-[11px] font-medium text-text-primary disabled:opacity-60"
            >
              {busyModule === 'educacao' ? 'Analisando...' : 'IA planejar'}
            </button>
          </div>
        </div>

        {/* CORPO & HIDRATAÇÃO */}
        <div className="p-4 rounded-2xl bg-surface-secondary/50 border border-border/60 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <MascotAvatar
                id="zapia"
                size={42}
                mood={
                  busyModule === 'corpo'
                    ? 'pensativo'
                    : snapshot.corpo.pctAgua >= 100
                      ? 'comemorando'
                      : snapshot.corpo.pctAgua < 25
                        ? 'alerta'
                        : 'alegre'
                }
              />
              <div>
                <div className="text-[12.5px] font-semibold text-text-primary">Corpo &amp; Ritmo</div>
                <div className="text-[10.5px] font-mono text-text-muted">Beija-flor · Bem-estar</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveRoute('corpo')}
              className="text-[11px] font-medium text-[#2A7A73] dark:text-medusa-primary hover:underline"
            >
              Abrir
            </button>
          </div>

          <div className="text-[12px] text-text-secondary space-y-1">
            <div>
              Hidratação: <strong className="text-text-primary tabular-nums">{snapshot.corpo.aguaMl} ml</strong> ({snapshot.corpo.pctAgua}%)
            </div>
            <div className="text-[11px] text-text-muted">
              {snapshot.corpo.sessoesRegistradas} registro(s) salvos
            </div>
          </div>

          {moduleInsight.corpo && (
            <div className="summary-item-rise p-2.5 rounded-xl bg-surface border border-border/60 text-[11.5px] text-text-secondary whitespace-pre-line">
              {moduleInsight.corpo}
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            <button
              type="button"
              onClick={() => {
                onScheduleBlock({
                  id: `body-${Date.now()}`,
                  time: '18:00',
                  title: 'Pausa de hidratação + alongamento leve (10 min)',
                  tag: 'Corpo',
                  domain: 'body',
                  sourceType: 'task',
                });
                onCelebrate('zapia', 'Pausa leve de hidratação e alongamento adicionada na Agenda!');
              }}
              className="btn-interactive px-2.5 py-1.5 rounded-xl bg-medusa-tertiary/30 border border-medusa-tertiary/60 text-[11px] font-semibold text-text-primary"
            >
              + Pausa leve
            </button>
            <button
              type="button"
              disabled={busyModule === 'corpo'}
              onClick={() =>
                runModuleAI(
                  'corpo',
                  'zapia',
                  `Hidratacao hoje: ${snapshot.corpo.aguaMl}/${snapshot.corpo.metaAgua} ml (${snapshot.corpo.pctAgua}%). Lembretes de agua a cada 2h. Nao faz academia nem usa medicacao. Acorda 06:20, onibus 07:05, sai da TOPPAN 14:00.`
                )
              }
              className="btn-interactive px-2.5 py-1.5 rounded-xl bg-surface border border-border/70 text-[11px] font-medium text-text-primary disabled:opacity-60"
            >
              {busyModule === 'corpo' ? 'Analisando...' : 'IA orientar'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
