'use client';

import React from 'react';
import { useShell } from '@/context/ShellContext';

export function FaculdadeBlackboardView({ onStartStudy }: { onStartStudy?: () => void }) {
  const { setActiveRoute } = useShell();

  const semesterDisciplines = [
    {
      id: 'disc-demanda-estoques',
      code: 'ADM-DEMANDA',
      title: 'Gestão da Demanda e dos Estoques',
      statusA2: 'concluida',
      a2Details: '✅ Concluída em 01/11/2026 (Unidades I a V no Blackboard com 3 tentativas)',
      statusA1: 'aberta_em_breve',
      a1Details: 'Prova Regimental A1 (60% da nota) aberta de 06/11 a 09/11/2026 às 23h59',
      weight: 'A2 (40%) + A1 (60%)',
      nextAction: 'Revisar caderno de fórmulas para a A1 de 06 a 09/11',
    },
    {
      id: 'disc-projeto-extensao-2',
      code: 'ADM-EXT-II',
      title: 'Projeto de Extensão — Integração de Competências II',
      statusA2: 'em_andamento',
      a2Details: 'Prazo final improrrogável: 17/11/2026 às 23h59',
      statusA1: 'concomitante',
      a1Details: 'Exige atividade presencial documentada, relatório executivo, fotos e geolocalização',
      weight: 'Projeto Único (10,0 pts)',
      nextAction: 'Finalizar relatório fotográfico da ação presencial e postar no Blackboard',
    },
    {
      id: 'disc-projeto-multi-3',
      code: 'ADM-MULTI-III',
      title: 'Projeto Multidisciplinar III',
      statusA2: 'em_andamento',
      a2Details: 'Prazo final da janela: 17/11/2026 às 23h59',
      statusA1: 'concomitante',
      a1Details: 'Entrega de estudo de caso prático integrado em Administração',
      weight: 'Projeto Multidisciplinar (10,0 pts)',
      nextAction: 'Revisar bibliografia e enviar arquivo final no Blackboard',
    },
    {
      id: 'disc-psicologia-trabalho',
      code: 'ADM-PSIC-TRAB',
      title: 'Psicologia do Trabalho',
      statusA2: 'em_andamento',
      a2Details: 'Atividades A2 (6 Unidades completas) com prazo final até 01/12/2026 às 23h59',
      statusA1: 'prevista',
      a1Details: 'Prova Regimental A1 em Dezembro/2026',
      weight: 'A2 (40%) + A1 (60%)',
      nextAction: 'Realizar leituras das Unidades III e IV e 1ª tentativa da A2',
    },
    {
      id: 'disc-demonstracoes-financeiras',
      code: 'ADM-DEMONST-FIN',
      title: 'Estrutura das Demonstrações Financeiras',
      statusA2: 'em_andamento',
      a2Details: 'Atividades A2 até 01/12/2026 às 23h59',
      statusA1: 'prevista',
      a1Details: 'Ciclo de Revisões Programadas (01/12 a 20/12): Balanço Patrimonial, DRE, DRA, DFC, DMPL, DVA e DOAR',
      weight: 'A2 (40%) + A1 (60%)',
      nextAction: 'Concluir mapas mentais de Balanço Patrimonial e DRE para gabaritar a A2',
    },
    {
      id: 'disc-carreira-publica-3',
      code: 'ADM-CARREIRA-III',
      title: 'Plano de Acompanhamento de Carreira em Administração Pública III',
      statusA2: 'em_andamento',
      a2Details: 'Entrega da Avaliação Curricular (10 pontos) até 10/12/2026 às 23h59',
      statusA1: 'prevista',
      a1Details: 'Avaliação semestral unificada de carreira pública',
      weight: 'Avaliação Final (10,0 pts)',
      nextAction: 'Redigir síntese das competências adquiridas no módulo',
    },
    {
      id: 'disc-temas-transversais',
      code: 'ADM-TRANSVERSAIS',
      title: 'Temas Transversais — Direitos Humanos e Diversidade',
      statusA2: 'em_andamento',
      a2Details: 'Entrega da Atividade de Sistematização I (2,5 pontos) até 10/12/2026 às 23h59',
      statusA1: 'prevista',
      a1Details: 'Sistematização de Direitos Humanos, Relações Étnico-Raciais e Diversidade',
      weight: 'Atividades Continuadas (10,0 pts)',
      nextAction: 'Completar questionário de sistematização I no Blackboard',
    },
  ];

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-300">
      {/* 1. CABEÇALHO DO SEMESTRE & REGRA DE PESOS */}
      <section
        aria-label="Faculdade Administração"
        className="bg-surface rounded-2xl border border-border/80 p-5 sm:p-6 shadow-calm space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 border-b border-border/60 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0284C7] living-pulse" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-text-muted font-bold">
                Pilar 2 · Faculdade de Administração · Cruzeiro do Sul Virtual / Blackboard
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              Painel Semestral de Disciplinas e Avaliações
            </h2>
            <p className="text-[12px] text-text-secondary leading-relaxed">
              Sistema de notas oficial: <strong>Atividades A2 = 40% da média</strong> (até 3 tentativas no Blackboard) + <strong>Prova Regimental A1 = 60% da média</strong>.
            </p>
          </div>

          <a
            href="https://cruzeirodosul.blackboard.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-interactive py-2 px-3.5 rounded-full bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-[12px] font-semibold flex items-center gap-1.5 shadow-subtle border border-[#0284C7]/30 self-start sm:self-auto"
          >
            <span>Acessar Blackboard</span>
            <span className="material-symbols-outlined text-[15px]">open_in_new</span>
          </a>
        </div>

        {/* ALERTA DE INTEGRAÇÃO COM FINANÇAS: MENSALIDADE DIA 10 */}
        <div className="bg-[#FFF18C]/25 rounded-xl p-4 border border-[#FFF18C]/60 flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-[20px] text-amber-700 dark:text-amber-300 mt-0.5">
              payments
            </span>
            <div className="space-y-0.5">
              <div className="text-[13px] font-bold text-amber-900 dark:text-amber-200">
                Alerta de Mensalidade: Desconto de Pontualidade até o dia 10
              </div>
              <p className="text-[12px] text-amber-800 dark:text-amber-300/90 leading-relaxed">
                Mensalidade Cruzeiro do Sul: <strong>R$ 182,16</strong> até o dia 10 de cada mês (10/11 e 10/12). Após o dia 10, o boleto perde o desconto e sobe para <strong>R$ 206,45</strong>.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveRoute('financas')}
            className="btn-interactive px-3 py-1.5 rounded-lg bg-surface border border-amber-400/50 text-[11px] font-mono font-semibold text-amber-900 dark:text-amber-200 hover:bg-surface-secondary shadow-subtle flex-shrink-0"
          >
            Conferir em Finanças ↗
          </button>
        </div>
      </section>

      {/* 2. GRID DAS DISCIPLINAS DO SEMESTRE */}
      <section aria-label="Disciplinas do Semestre" className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h3 className="text-lg font-bold text-text-primary tracking-tight">
              Disciplinas Regulares &amp; Projetos ({semesterDisciplines.length})
            </h3>
            <p className="text-[12px] text-text-muted">
              Status das tentativas A2 e janelas de Prova Regimental A1.
            </p>
          </div>
          {onStartStudy && (
            <button
              type="button"
              onClick={onStartStudy}
              className="btn-interactive py-2 px-3.5 rounded-full bg-medusa-primary hover:opacity-95 text-[#1C2420] text-[12px] font-semibold flex items-center gap-1.5 shadow-subtle"
            >
              <span className="material-symbols-outlined text-[15px]">play_circle</span>
              <span>Iniciar Sessão de Estudo</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {semesterDisciplines.map((d) => (
            <div
              key={d.id}
              className="bg-surface rounded-2xl border border-border/70 p-4 shadow-subtle flex flex-col justify-between gap-3 hover:border-border transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-secondary border border-border/60 text-text-muted uppercase">
                    {d.code}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E0F2FE] text-[#0369A1] border border-[#0284C7]/20 font-bold">
                    {d.weight}
                  </span>
                </div>

                <h4 className="text-[14px] font-bold text-text-primary leading-snug">
                  {d.title}
                </h4>

                <div className="space-y-1.5 pt-1 text-[11.5px]">
                  <div className="p-2 rounded-lg bg-surface-secondary/50 border border-border/50 space-y-0.5">
                    <span className="text-[10px] font-mono text-text-muted uppercase font-bold block">
                      Atividade A2 (40%):
                    </span>
                    <p className="text-text-primary leading-relaxed">{d.a2Details}</p>
                  </div>

                  <div className="p-2 rounded-lg bg-surface-secondary/50 border border-border/50 space-y-0.5">
                    <span className="text-[10px] font-mono text-text-muted uppercase font-bold block">
                      Prova A1 / Entregas Finais:
                    </span>
                    <p className="text-text-secondary leading-relaxed">{d.a1Details}</p>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-medusa-primary font-semibold flex items-center gap-1 truncate">
                  <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
                  <span className="truncate">{d.nextAction}</span>
                </span>
                <a
                  href="https://cruzeirodosul.blackboard.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-mono text-text-muted hover:text-text-primary flex items-center gap-0.5 flex-shrink-0"
                >
                  <span>Blackboard</span>
                  <span>↗</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
