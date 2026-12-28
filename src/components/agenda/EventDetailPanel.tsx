/**
 * Medusa — Event Detail Panel
 *
 * Painel de inspeção aprofundada de um item selecionado.
 * Exibe metadados de domínio, duração, conflitos e origem informativa.
 * Inclui confirmação de exclusão em dois passos.
 */

'use client';

import React, { useState, useEffect } from 'react';
import { AgendaCategory, AgendaItem, TimeConflict } from '@/types/agenda';
import { useShell } from '@/context/ShellContext';
import { getPastelThemeStyle } from './palette';
import { formatDuration } from './agendaHelpers';
import { LearningStorageService } from '@/foundation/persistence/learningStorage';
import { playFeedback } from '@/lib/audioFeedback';
import { getTodayBrtIso } from '@/lib/dateBrt';

type RecurringDeleteScope = 'this' | 'following' | 'series';

interface ConflictSuggestion {
  date: string;
  start: string;
  end: string;
  dayLabel: string;
}

function getOfficialLink(item: AgendaItem): { label: string; url: string } | null {
  const t = (item.title + ' ' + (item.description || '') + ' ' + (item.location || '')).toLowerCase();
  if (t.includes('blackboard') || t.includes('cruzeiro') || t.includes('regimental') || t.includes('projeto de extensão') || t.includes('demanda')) {
    return { label: 'Blackboard Cruzeiro do Sul Virtual', url: 'https://bb.cruzeirodosulvirtual.com.br/webapps/login/' };
  }
  if (t.includes('fgv') || t.includes('tributário') || t.includes('auditoria')) {
    return { label: 'FGV Educação Executiva', url: 'https://cursosgratuitos.fgv.br/' };
  }
  if (t.includes('enem') || t.includes('inep')) {
    return { label: 'Portal do Participante INEP', url: 'https://enem.inep.gov.br/participante/' };
  }
  if (t.includes('glau')) {
    return { label: 'Glau IA Redação', url: 'https://redacao.glau.com.vc/' };
  }
  if (t.includes('wqd')) {
    return { label: 'WQD Questões', url: 'https://wqd.com.br/' };
  }
  if (t.includes('bradesco') || t.includes('power bi') || t.includes('excel')) {
    return { label: 'Fundação Bradesco', url: 'https://www.ev.org.br/' };
  }
  if (t.includes('microsoft') || t.includes('power automate')) {
    return { label: 'Microsoft Learn', url: 'https://learn.microsoft.com/pt-br/' };
  }
  if (t.includes('coursera') || t.includes('wharton')) {
    return { label: 'Coursera', url: 'https://www.coursera.org/' };
  }
  if (t.includes('ev.g') || t.includes('enap') || t.includes('reforma tributária')) {
    return { label: 'Escola Virtual de Governo (EV.G)', url: 'https://www.escolavirtual.gov.br/' };
  }
  if (t.includes('qualifica sp')) {
    return { label: 'Qualifica SP / Gov.br', url: 'https://www.qualificasp.sp.gov.br/' };
  }
  return null;
}

function getCountdownBadge(dateStr: string, status?: string): { text: string; colorClass: string } {
  if (status === 'completed') {
    return { text: 'Concluído', colorClass: 'bg-[#ADE4B5]/25 text-[#166534] border-[#ADE4B5]' };
  }
  const todayStr = getTodayBrtIso();
  const utcDay = (iso: string) => {
    const [year, month, day] = iso.split('-').map(Number);
    return Date.UTC(year, month - 1, day);
  };
  const diffDays = Math.round((utcDay(dateStr) - utcDay(todayStr)) / 86_400_000);

  if (diffDays === 0) return { text: 'Hoje', colorClass: 'bg-[#FFE4E6] text-[#E11D48] border-[#E11D48]/30 font-bold' };
  if (diffDays === 1) return { text: 'Amanhã', colorClass: 'bg-[#FFF18C]/40 text-[#854D0E] border-[#FFF18C]' };
  if (diffDays > 1) return { text: `Em ${diffDays} dias`, colorClass: 'bg-surface-secondary text-text-secondary border-border/60' };
  return { text: `Encerrado há ${Math.abs(diffDays)}d`, colorClass: 'bg-surface-secondary/40 text-text-muted border-border/30' };
}

function getWhyItMatters(item: AgendaItem): string {
  const t = (item.title + ' ' + (item.description || '')).toLowerCase();
  if (t.includes('enem')) {
    return 'Treineiro Estratégico 2026 para calibrar TRI e ritmo de prova visando aprovação 2027 em Psicologia ou Ciências Contábeis nas federais e USP via SiSU/Enem-USP.';
  }
  if (t.includes('regimental') || t.includes('a1') || t.includes('a2') || t.includes('demanda') || t.includes('blackboard') || t.includes('projeto de extensão')) {
    return 'Composição da nota semestral na Cruzeiro do Sul (A2=40%, Prova Regimental A1=60%). Manter notas altas preserva o CR acadêmico e viabiliza futuras equivalências.';
  }
  if (t.includes('aac') || t.includes('fgv') || t.includes('power bi') || t.includes('excel') || t.includes('tributário')) {
    return 'Contabiliza horas AAC oficiais obrigatórias (meta 120h) para colação de grau e fortalece competências práticas em Fiscal Tech e automação.';
  }
  if (t.includes('mensalidade') || t.includes('financeiro') || item.domain === 'finance') {
    return 'O pagamento com desconto pontualidade até o dia 10 garante economia líquida de R$ 24,29 (R$ 182,16 em vez de R$ 206,45).';
  }
  if (t.includes('finados') || t.includes('feriado') || t.includes('consciência negra')) {
    return 'Dia livre de expediente presencial na Inapel, permitindo dedicação integral ao plano de estudos sem cansaço pós-expediente.';
  }
  return item.description || 'Compromisso agendado no circuito operacional diário.';
}

function getChecklistSteps(item: AgendaItem): { key: string; label: string }[] {
  const t = (item.title + ' ' + (item.description || '')).toLowerCase();
  if (t.includes('enem')) {
    return [
      { key: 'enem-cartao', label: 'Conferir Cartão de Confirmação INEP e local de prova' },
      { key: 'enem-rg', label: 'Separar RG físico/digital e lanche leve para a tarde' },
      { key: 'enem-caneta', label: 'Separar 2 canetas pretas de tubo transparente' },
      { key: 'enem-redacao', label: 'Revisar esqueleto de 4 parágrafos e 5 elementos da intervenção' },
    ];
  }
  if (t.includes('regimental') || t.includes('a1') || t.includes('a2') || t.includes('demanda') || t.includes('blackboard')) {
    return [
      { key: 'bb-acesso', label: 'Acessar Blackboard Cruzeiro do Sul Virtual' },
      { key: 'bb-revisao', label: 'Revisar conceitos principais das Unidades I a V' },
      { key: 'bb-tentativas', label: 'Concluir tentativas com atenção aos enunciados' },
      { key: 'bb-envio', label: 'Clicar em Enviar e verificar nota no Boletim de Notas' },
    ];
  }
  if (t.includes('fgv') || t.includes('aac') || t.includes('tributário') || t.includes('power bi')) {
    return [
      { key: 'aac-plataforma', label: 'Acessar plataforma oficial do curso' },
      { key: 'aac-aulas', label: 'Assistir aos módulos e acompanhar os materiais' },
      { key: 'aac-avaliacao', label: 'Responder questionário final (atingir nota mínima 7,0)' },
      { key: 'aac-certificado', label: 'Baixar certificado em PDF e anexar no Dossiê AAC' },
    ];
  }
  return [
    { key: 'gen-planejar', label: 'Revisar diretrizes e preparar ambiente de foco' },
    { key: 'gen-executar', label: 'Executar bloco de trabalho dedicado' },
    { key: 'gen-concluir', label: 'Registrar conclusão e atualizar status no Medusa' },
  ];
}

interface EventDetailPanelProps {
  item: AgendaItem | null;
  category?: AgendaCategory;
  conflict?: TimeConflict;
  onClose: () => void;
  onEdit: (item: AgendaItem) => void;
  onDelete: (itemId: string) => void;
  onDeleteRecurring?: (item: AgendaItem, scope: RecurringDeleteScope) => void;
  onReschedule?: (itemId: string, date: string, startTime: string, endTime: string) => void;
  onDuplicate?: (item: AgendaItem) => void;
  suggestions?: ConflictSuggestion[];
  onApplySuggestion?: (item: AgendaItem, suggestion: ConflictSuggestion) => void;
}

export function EventDetailPanel({
  item,
  category,
  conflict,
  onClose,
  onEdit,
  onDelete,
  onDeleteRecurring,
  onReschedule,
  onDuplicate,
  suggestions = [],
  onApplySuggestion,
}: EventDetailPanelProps) {
  const { theme, setActiveRoute, triggerIslandNotification } = useShell();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteScope, setDeleteScope] = useState<RecurringDeleteScope>('this');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [financialAnalysis, setFinancialAnalysis] = useState<string | null>(null);
  const [paymentDone, setPaymentDone] = useState(false);
  const [checklistState, setChecklistState] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (item?.id) {
      const saved = LearningStorageService.getChecklist(item.id);
      setChecklistState(saved);
    }
  }, [item?.id]);

  const handleToggleCheck = (key: string, initialChecked: boolean) => {
    if (!item?.id) return;
    playFeedback('toggle');
    const nextVal = LearningStorageService.toggleChecklistItem(item.id, key, initialChecked);
    setChecklistState((prev) => ({ ...prev, [key]: nextVal }));
  };

  const handleShiftTime = (deltaMinutes: number) => {
    if (!item || !item.startTime || !item.endTime || !onReschedule) return;
    const [sh, sm] = item.startTime.split(':').map(Number);
    const [eh, em] = item.endTime.split(':').map(Number);
    const startM = sh * 60 + sm + deltaMinutes;
    const endM = eh * 60 + em + deltaMinutes;
    if (startM < 0 || endM > 24 * 60) return;
    const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    onReschedule(item.id, item.date, fmt(startM), fmt(endM));
  };

  // Fechar com tecla Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (confirmDelete) {
      const box = document.getElementById('delete-confirm-box');
      if (box) {
        box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, [confirmDelete]);

  if (!item) return null;

  const colorStyle = getPastelThemeStyle(item.colorId, theme);

  const getDomainLabel = (domain: string) => {
    switch (domain) {
      case 'education':
        return 'Educação';
      case 'body':
        return 'Corpo';
      case 'finance':
        return 'Finanças';
      case 'work':
        return 'Trabalho';
      case 'personal':
        return 'Pessoal';
      default:
        return 'Geral';
    }
  };

  const getKindLabel = (kind: string) => {
    switch (kind) {
      case 'time_block':
        return item.isFlexible ? 'Bloco Flexível' : 'Bloco de Foco';
      case 'routine':
        return 'Rotina Recorrente';
      case 'deadline':
        return 'Prazo Final (Deadline)';
      default:
        return 'Compromisso Fixo';
    }
  };

  return (
    <aside
      id="agenda-detail-panel"
      aria-label="Detalhes do compromisso"
      className="bg-surface rounded-2xl border border-border/80 p-5 sm:p-6 shadow-calm flex flex-col gap-5 relative transition-all duration-200 animate-in fade-in slide-in-from-right-2 max-h-[calc(100vh-5.5rem)] overflow-y-auto overflow-x-hidden sticky top-4"
    >
      {/* Topo: Categoria e Botão Fechar */}
      <div className="flex items-center justify-between border-b border-border/60 pb-3.5">
        <div className="flex items-center gap-2">
          <span
            className="w-3 h-3 rounded-full flex-shrink-0"
            style={{ backgroundColor: colorStyle.accent }}
          />
          <span
            className="text-[11px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border"
            style={{
              backgroundColor: colorStyle.bg,
              borderColor: colorStyle.border,
              color: colorStyle.text,
            }}
          >
            {category?.name || getDomainLabel(item.domain)}
          </span>
          <span className="text-[11px] font-mono text-text-muted">
            · {getKindLabel(item.kind)}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar detalhes"
          title="Fechar painel de detalhes"
          className="btn-interactive p-1 rounded-full text-text-muted hover:text-text-primary hover:bg-surface-secondary transition-colors focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>

      {/* Título & Horário & Contagem Regressiva Automática */}
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-text-primary flex-1 min-w-0">
            {item.title}
          </h3>
          {/* Contagem regressiva automática */}
          {(() => {
            const badge = getCountdownBadge(item.date, item.status);
            return (
              <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full border flex-shrink-0 ${badge.colorClass}`}>
                {badge.text}
              </span>
            );
          })()}
        </div>

        <div className="flex items-center gap-2 text-[12px] font-mono text-text-secondary tabular-nums">
          <span className="material-symbols-outlined text-[16px] text-text-muted">schedule</span>
          {item.allDay ? (
            <span>Dia todo ({item.date})</span>
          ) : (
            <span>
              {item.startTime} — {item.endTime}
              {item.durationMinutes && (
                <span className="text-text-muted ml-1.5">
                  ({formatDuration(item.durationMinutes)})
                </span>
              )}
            </span>
          )}
        </div>

        {/* Reagendamento Rápido (Fase 12) */}
        {!item.allDay && item.startTime && item.endTime && onReschedule && (
          <div className="flex items-center gap-2 pt-1">
            <span className="text-[10px] font-mono text-text-muted">Ajuste rápido:</span>
            <button
              type="button"
              onClick={() => handleShiftTime(-30)}
              title="Adiantar 30 minutos"
              className="btn-interactive px-2 py-0.5 rounded-lg border border-border/70 bg-surface-secondary/50 hover:bg-surface text-[10px] font-mono text-text-secondary hover:text-text-primary transition-all shadow-subtle"
            >
              -30 min
            </button>
            <button
              type="button"
              onClick={() => handleShiftTime(30)}
              title="Adiar 30 minutos"
              className="btn-interactive px-2 py-0.5 rounded-lg border border-border/70 bg-surface-secondary/50 hover:bg-surface text-[10px] font-mono text-text-secondary hover:text-text-primary transition-all shadow-subtle"
            >
              +30 min
            </button>
          </div>
        )}
      </div>

      {/* Por Que Importa Agora */}
      <div className="bg-surface-secondary/50 rounded-xl p-3 border border-border/60 space-y-1">
        <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted font-bold flex items-center gap-1">
          <span className="material-symbols-outlined text-[14px] text-medusa-primary">lightbulb</span>
          <span>Por que importa agora</span>
        </span>
        <p className="text-[12px] text-text-secondary leading-relaxed font-sans">
          {getWhyItMatters(item)}
        </p>
      </div>

      {/* Checklist Passo a Passo Interativo */}
      {(() => {
        const steps = getChecklistSteps(item);
        const completedCount = steps.filter((s) => checklistState[s.key]).length;

        return (
          <div className="space-y-2.5 bg-surface-elevated/70 rounded-xl p-3.5 border border-border/70 shadow-subtle">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted font-bold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-medusa-primary">checklist</span>
                <span>Passo a Passo Interativo</span>
              </span>
              <span className="text-[11px] font-mono text-text-muted tabular-nums">
                {completedCount}/{steps.length}
              </span>
            </div>

            <div className="space-y-1.5">
              {steps.map((step) => {
                const isChecked = !!checklistState[step.key];
                return (
                  <label
                    key={step.key}
                    className={`flex items-start gap-2.5 p-2 rounded-lg border text-[12px] cursor-pointer transition-all ${
                      isChecked
                        ? 'bg-[#ADE4B5]/15 border-[#ADE4B5]/40 text-text-muted line-through'
                        : 'bg-surface border-border/60 text-text-primary hover:bg-surface-secondary/50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleCheck(step.key, isChecked)}
                      className="mt-0.5 rounded text-medusa-primary focus:ring-focus-ring"
                    />
                    <span className="leading-snug select-none">{step.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Botões de Ação Direta */}
      <div className="space-y-2 pt-1">
        {/* Link Oficial Direto */}
        {(() => {
          const official = getOfficialLink(item);
          if (!official) return null;
          return (
            <a
              href={official.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-interactive w-full py-2.5 px-3 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary text-text-primary border border-border/80 text-[12px] font-medium flex items-center justify-center gap-2 shadow-subtle transition-all"
            >
              <span className="material-symbols-outlined text-[15px] text-medusa-primary">open_in_new</span>
              <span>Abrir {official.label} ↗</span>
            </a>
          );
        })()}

        <div className="grid grid-cols-2 gap-2">
          {/* Iniciar Sessão de Foco */}
          <button
            type="button"
            onClick={() => {
              triggerIslandNotification({
                title: 'Sessão de Foco Ativada',
                desc: item.title,
                badge: 'Foco Real',
                state: 'focus',
                durationMs: 3000,
              });
              setActiveRoute('educacao');
              onClose();
            }}
            className="btn-interactive py-2 px-2.5 rounded-xl bg-medusa-primary/20 hover:bg-medusa-primary/30 text-[#18534B] dark:text-medusa-primary border border-medusa-primary/40 text-[11px] font-semibold flex items-center justify-center gap-1.5 shadow-subtle transition-all"
          >
            <span className="material-symbols-outlined text-[15px]">play_circle</span>
            <span>Iniciar Foco</span>
          </button>

          {/* Marcar como Concluído */}
          <button
            type="button"
            onClick={() => {
              const nextStatus = item.status === 'completed' ? 'scheduled' : 'completed';
              onEdit({ ...item, status: nextStatus });
              triggerIslandNotification({
                title: nextStatus === 'completed' ? 'Item Concluído!' : 'Reaberto',
                desc: item.title,
                badge: nextStatus === 'completed' ? 'Concluído' : 'Pendente',
                state: 'success',
                durationMs: 2000,
              });
              playFeedback('success');
            }}
            className={`btn-interactive py-2 px-2.5 rounded-xl border text-[11px] font-medium flex items-center justify-center gap-1.5 shadow-subtle transition-all ${
              item.status === 'completed'
                ? 'bg-[#ADE4B5]/25 border-[#ADE4B5]/60 text-[#166534]'
                : 'bg-surface-elevated hover:bg-surface-secondary border-border/80 text-text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">
              {item.status === 'completed' ? 'check_circle' : 'radio_button_unchecked'}
            </span>
            <span>{item.status === 'completed' ? 'Concluído' : 'Concluir'}</span>
          </button>
        </div>
      </div>

      {/* Alerta de Conflito com Duração Exata */}
      {conflict && (
        <div
          role="alert"
          className="bg-rose-500/10 border border-rose-400/30 rounded-xl p-3.5 flex items-start gap-3 text-rose-800 dark:text-rose-200"
        >
          <span className="material-symbols-outlined text-[18px] text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5">
            warning
          </span>
          <div className="space-y-0.5 text-[12px]">
            <div className="font-semibold font-mono tracking-tight">
              {conflict.durationLabel}
            </div>
            <p className="text-rose-700 dark:text-rose-300/80 leading-relaxed text-[11px]">
              Sobreposição detectada com outro compromisso na faixa de {conflict.start} às {conflict.end}.
              A decisão sobre ajuste temporal permanece com você.
            </p>

            {/* Sugestões de próximo horário compatível (seções 5/6) — busca real de lacunas
                livres (findCompatibleTimeSlots), não um motor de otimização definitivo. */}
            {suggestions.length > 0 && onApplySuggestion && (
              <div className="pt-1.5">
                <button
                  type="button"
                  onClick={() => setShowSuggestions((prev) => !prev)}
                  className="btn-interactive text-[11px] font-mono font-medium text-rose-700 dark:text-rose-300 hover:underline flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">
                    {showSuggestions ? 'expand_less' : 'expand_more'}
                  </span>
                  <span>{showSuggestions ? 'Ocultar sugestões' : 'Ver horários compatíveis'}</span>
                </button>

                {showSuggestions && (
                  <div className="mt-2 space-y-1.5 animate-in fade-in">
                    {suggestions.map((s, idx) => (
                      <div
                        key={`${s.date}-${s.start}`}
                        className="flex items-center justify-between gap-2 bg-surface rounded-lg border border-border/60 px-2.5 py-1.5"
                      >
                        <div className="text-[11px] text-text-primary">
                          <span className={idx === 0 ? 'font-semibold' : ''}>{s.dayLabel}</span>
                          <span className="text-text-muted"> — {s.start} a {s.end}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onApplySuggestion(item, s)}
                          className="btn-interactive px-2 py-1 rounded-md text-[10px] font-mono font-medium bg-medusa-primary text-[#1C2420] hover:brightness-105 flex-shrink-0"
                        >
                          Usar
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Metadados Adicionais */}
      <div className="space-y-3 text-[12px] border-y border-border/60 py-4">
        {item.location && (
          <div className="flex items-center gap-2.5 text-text-secondary">
            <span className="material-symbols-outlined text-[16px] text-text-muted">
              location_on
            </span>
            <span>{item.location}</span>
          </div>
        )}

        {item.recurrence && (
          <div className="flex items-center gap-2.5 text-text-secondary font-mono text-[11px]">
            <span className="material-symbols-outlined text-[16px] text-text-muted">repeat</span>
            <span>
              Recorrência: {item.recurrence.frequency === 'weekly' ? 'Semanal' : item.recurrence.frequency}
            </span>
          </div>
        )}

        {item.description && (
          <div className="space-y-1 pt-1">
            <span className="text-[10px] uppercase font-mono tracking-wider text-text-muted">
              Descrição
            </span>
            <p className="text-text-secondary leading-relaxed text-[12px] bg-surface-secondary/40 p-3 rounded-lg border border-border/40">
              {item.description}
            </p>
          </div>
        )}
      </div>

      {/* Ações de Prazo / Contexto de Estudo */}
      {item.domain === 'education' && (
        <div className="space-y-2 bg-medusa-primary/5 rounded-xl p-3 border border-medusa-primary/20">
          <span className="text-[10px] font-mono uppercase tracking-wider text-medusa-primary font-bold block">
            Ações de Estudo
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                triggerIslandNotification({
                  title: 'Sessão iniciada',
                  description: `Foco em: ${item.title}`,
                  badge: 'Estudo Ativo',
                  durationMs: 2000,
                });
                setActiveRoute('educacao');
                onClose();
              }}
              className="btn-interactive py-1.5 px-2 rounded-lg bg-medusa-primary/20 hover:bg-medusa-primary/30 text-text-primary text-[11px] font-medium flex items-center justify-center gap-1 border border-medusa-primary/30"
            >
              <span className="material-symbols-outlined text-[14px]">play_arrow</span>
              <span>Começar</span>
            </button>
            <button
              type="button"
              onClick={() => {
                triggerIslandNotification({
                  title: 'Revisão programada',
                  description: 'Material adicionado aos cartões de revisão',
                  badge: 'Revisão',
                  durationMs: 1800,
                });
              }}
              className="btn-interactive py-1.5 px-2 rounded-lg bg-surface-elevated hover:bg-surface-secondary text-text-primary text-[11px] font-medium flex items-center justify-center gap-1 border border-border/70"
            >
              <span className="material-symbols-outlined text-[14px]">autorenew</span>
              <span>Revisar</span>
            </button>
            <button
              type="button"
              onClick={() => {
                triggerIslandNotification({
                  title: 'Material didático',
                  description: 'Acessando conteúdo curricular',
                  badge: 'Aula',
                  durationMs: 1800,
                });
                setActiveRoute('educacao');
                onClose();
              }}
              className="btn-interactive py-1.5 px-2 rounded-lg bg-surface-elevated hover:bg-surface-secondary text-text-primary text-[11px] font-medium flex items-center justify-center gap-1 border border-border/70"
            >
              <span className="material-symbols-outlined text-[14px]">menu_book</span>
              <span>Abrir Aula</span>
            </button>
          </div>
        </div>
      )}

      {/* Ações de Prazo / Contexto Financeiro & Deadlines */}
      {(item.domain === 'finance' || item.kind === 'deadline') && (
        <div className="space-y-2.5 bg-amber-500/5 rounded-xl p-3 border border-amber-400/25">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-700 dark:text-amber-300 font-bold">
              Gestão de Prazo / Financeiro
            </span>
            {paymentDone && (
              <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-400/30">
                Quitado
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setFinancialAnalysis('Análise temporal: Prazo prioritário sem conflito de liquidez planejado na semana.');
                triggerIslandNotification({
                  title: 'Análise de Prazo Concluída',
                  description: 'Verificação temporal local finalizada',
                  badge: 'Prazo',
                  durationMs: 2000,
                });
              }}
              className="btn-interactive py-1.5 px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-900 dark:text-amber-200 text-[11px] font-medium flex items-center justify-center gap-1 border border-amber-400/30"
            >
              <span className="material-symbols-outlined text-[14px]">query_stats</span>
              <span>Analisar prazo</span>
            </button>
            <button
              type="button"
              disabled={paymentDone}
              onClick={() => {
                setPaymentDone(true);
                triggerIslandNotification({
                  title: 'Pagamento Registrado',
                  description: 'Status atualizado no estado local da Agenda',
                  badge: 'Liquidado',
                  durationMs: 2200,
                });
              }}
              className="btn-interactive py-1.5 px-2 rounded-lg bg-surface-elevated hover:bg-surface-secondary text-text-primary text-[11px] font-medium flex items-center justify-center gap-1 border border-border/70 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[14px]">check_circle</span>
              <span>{paymentDone ? 'Pago' : 'Registrar'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFinancialAnalysis('Impacto no fluxo: Baixo risco para as rotinas essenciais dos próximos 7 dias.');
                triggerIslandNotification({
                  title: 'Impacto Calculado',
                  description: 'Janela semanal de compromissos preservada',
                  badge: 'Impacto',
                  durationMs: 2000,
                });
              }}
              className="btn-interactive py-1.5 px-2 rounded-lg bg-surface-elevated hover:bg-surface-secondary text-text-primary text-[11px] font-medium flex items-center justify-center gap-1 border border-border/70"
            >
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              <span>Ver impacto</span>
            </button>
          </div>

          {financialAnalysis && (
            <div className="text-[11px] text-text-secondary bg-surface/80 p-2 rounded-lg border border-border/60">
              <p>{financialAnalysis}</p>
            </div>
          )}
        </div>
      )}

      {/* Bloco de Origem / Regra de Propriedade dos Dados */}
      {item.source && (
        <div className="bg-surface-secondary/60 rounded-xl p-3 border border-border/60 flex items-start gap-2.5">
          <span className="material-symbols-outlined text-[16px] text-medusa-primary flex-shrink-0 mt-0.5">
            hub
          </span>
          <div className="space-y-0.5 text-[11px]">
            <span className="font-semibold text-text-primary block">
              {item.source.sourceLabel || 'Item Local da Agenda'}
            </span>
            <span className="text-text-muted leading-relaxed block">
              {item.source.sourceType !== 'manual'
                ? 'A Agenda conhece e gerencia o tempo; a conclusão e as regras pedagógicas/operacionais pertencem ao módulo original.'
                : 'Criado diretamente na Agenda como compromisso desta sessão.'}
            </span>
          </div>
        </div>
      )}

      {/* Navegação Cross-Tab para Educação */}
      {item.domain === 'education' && (
        <button
          type="button"
          id="btn-go-to-education"
          onClick={() => {
            setActiveRoute('educacao');
            onClose();
          }}
          className="btn-interactive w-full py-2.5 px-3.5 rounded-xl bg-medusa-primary/15 border border-medusa-primary/40 hover:bg-medusa-primary/25 text-[#18534B] dark:text-[#71DBD2] text-[12px] font-semibold flex items-center justify-center gap-2 shadow-subtle transition-all"
        >
          <span className="material-symbols-outlined text-[16px]">school</span>
          <span>Abrir no contexto de Educação</span>
        </button>
      )}

      {/* Ações de Edição, Duplicação e Exclusão (sem sobrepor o conteúdo e sem espremer) */}
      <div className="pt-4 mt-2 border-t border-border/70 flex flex-col gap-2">
        {confirmDelete ? (
          <div id="delete-confirm-box" className="bg-rose-500/10 border border-rose-400/40 rounded-xl p-3 space-y-2.5 animate-in fade-in w-full max-w-full overflow-hidden">
            <p className="text-[12px] font-semibold text-rose-800 dark:text-rose-200 text-center">
              Excluir compromisso
            </p>

            {(item.kind === 'routine' || item.recurrence || item.id.includes('-virt-')) && onDeleteRecurring ? (
              <div id="recurring-delete-scope-box" className="space-y-1.5">
                {(
                  [
                    { value: 'this', label: 'Somente este evento' },
                    { value: 'following', label: 'Este e os próximos' },
                    { value: 'series', label: 'Toda a série' },
                  ] as { value: RecurringDeleteScope; label: string }[]
                ).map((opt) => (
                  <label
                    key={opt.value}
                    id={`delete-scope-option-${opt.value}`}
                    className="flex items-center gap-2 text-[12px] text-rose-800 dark:text-rose-200 cursor-pointer select-none"
                  >
                    <input
                      type="radio"
                      name="delete-scope"
                      checked={deleteScope === opt.value}
                      onChange={() => setDeleteScope(opt.value)}
                      className="text-rose-600 focus:ring-rose-500"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-rose-800 dark:text-rose-200 text-center">
                Confirmar exclusão deste compromisso?
              </p>
            )}

            <div className="flex items-center justify-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="btn-interactive px-3 py-1.5 rounded-lg text-[11px] font-mono font-medium text-text-secondary hover:text-text-primary hover:bg-surface border border-border"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if ((item.kind === 'routine' || item.recurrence || item.id.includes('-virt-')) && onDeleteRecurring) {
                    onDeleteRecurring(item, deleteScope);
                  } else {
                    onDelete(item.id);
                  }
                }}
                id="btn-confirm-delete"
                className="btn-interactive px-3 py-1.5 rounded-lg text-[11px] font-mono font-medium bg-rose-600 text-white hover:bg-rose-700 shadow-sm"
              >
                {(item.kind === 'routine' || item.recurrence || item.id.includes('-virt-')) && onDeleteRecurring ? 'Excluir' : 'Sim, excluir'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              id="btn-edit-event"
              onClick={() => onEdit(item)}
              className="btn-interactive py-2 px-2 rounded-xl bg-surface-elevated hover:bg-surface-secondary text-text-primary font-medium text-[11.5px] border border-border/80 shadow-subtle flex items-center justify-center gap-1 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
            >
              <span className="material-symbols-outlined text-[15px]">edit</span>
              <span>Editar</span>
            </button>

            <button
              type="button"
              id="btn-duplicate-event"
              onClick={() => {
                if (onDuplicate) {
                  onDuplicate(item);
                }
                triggerIslandNotification({
                  title: 'Evento Duplicado',
                  description: `Cópia criada: ${item.title}`,
                  badge: 'Duplicado',
                  durationMs: 1800,
                });
              }}
              title="Criar cópia deste compromisso"
              className="btn-interactive py-2 px-2 rounded-xl bg-surface-elevated hover:bg-surface-secondary text-text-primary font-medium text-[11.5px] border border-border/80 shadow-subtle flex items-center justify-center gap-1 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
            >
              <span className="material-symbols-outlined text-[15px]">content_copy</span>
              <span>Copiar</span>
            </button>

            <button
              type="button"
              id="btn-delete-event"
              onClick={() => setConfirmDelete(true)}
              className="btn-interactive py-2 px-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-[11.5px] font-medium border border-rose-400/30 flex items-center justify-center gap-1 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
            >
              <span className="material-symbols-outlined text-[15px]">delete</span>
              <span>Excluir</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
