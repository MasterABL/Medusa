/**
 * Fonte única da Dynamic Island (Desktop + Mobile) quando não há notificação/atividade transitória.
 * Regra T4: mostra APENAS dados reais do domínio ativo (zero fixture falsa, zero botão "Concluir" falso).
 */
import type { IslandFixture } from '@/types/shell';
import { getNowBrtParts } from '@/lib/dateBrt';
import type { PersonalOS } from '@/foundation/runtime/personalOS';
import type {
  DueRadarItem,
  FinanceBundle,
  MonthlyCashflowIntelligence,
  RealEquationResult,
} from '@/lib/finance/types';
import type { AgendaItem } from '@/types/agenda';

export interface IslandDomainContext {
  finance?: {
    bundle: FinanceBundle | null;
    equation: RealEquationResult | null;
    cashflow: MonthlyCashflowIntelligence | null;
    radar: DueRadarItem[];
    loading: boolean;
    selectedMonth: string;
    onOpenCards?: () => void;
    onOpenFlow?: () => void;
  };
  agendaItems?: AgendaItem[];
}

export interface ResolvedIslandView extends IslandFixture {
  realAction?: {
    label: string;
    icon?: string;
    variant: 'primary' | 'accent' | 'tertiary' | 'secondary';
    onClick: () => void;
  };
}

function minutesBetween(fromIso: string, toIso: string): number {
  return Math.max(0, Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 60000));
}

function brlShort(val: number, showSign = false): string {
  const neg = val < 0;
  const abs = Math.abs(val);
  const formatted = abs.toLocaleString('pt-BR', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  const sign = neg ? '-' : showSign && val > 0 ? '+' : '';
  return `${sign}R$ ${formatted}`;
}

export function routeIslandDefault(
  base: IslandFixture,
  route: string,
  os: PersonalOS,
  ctx?: IslandDomainContext,
): ResolvedIslandView {
  // Limpa ações genéricas falsas de fixture ("Concluir" / "Pausar") por padrão
  const cleanBase: ResolvedIslandView = {
    ...base,
    primaryAction: undefined,
    secondaryAction: undefined,
  };

  switch (route) {
    case 'financas': {
      const fin = ctx?.finance;
      if (!fin || fin.loading || !fin.bundle || !fin.equation) {
        return {
          ...cleanBase,
          tag: 'Finanças',
          desc: 'Carregando...',
          timerBadge: '...',
          badgeType: 'muted',
        };
      }

      const { bundle, equation, cashflow, radar, selectedMonth, onOpenCards, onOpenFlow } = fin;
      const cardById = new Map(bundle.creditCards.map((c) => [c.id, c]));

      // Calcula faturas descobertas do mês atual
      const availableForInvoices = Math.max(
        0,
        Math.round((equation.entradas - equation.fixos - equation.variaveis - equation.parcelaDivida) * 100) / 100,
      );
      const openInvoices = bundle.invoices
        .filter((i) => i.reference_month === selectedMonth && i.status !== 'paga' && i.amount > 0)
        .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''));

      let running = 0;
      const uncoveredInvoices = openInvoices.filter((inv) => {
        running = Math.round((running + inv.amount) * 100) / 100;
        return running > availableForInvoices;
      });

      const urgentInvoice = uncoveredInvoices[0] || openInvoices[0];
      if (urgentInvoice) {
        const card = cardById.get(urgentInvoice.card_id);
        const isUncovered = uncoveredInvoices.some((u) => u.id === urgentInvoice.id);
        const dueDay = urgentInvoice.due_date ? Number(urgentInvoice.due_date.slice(8, 10)) : card?.due_day || 25;
        const payNote =
          card?.planned_pay_day && card.planned_pay_day !== dueDay
            ? `vence dia ${dueDay} → paga dia ${card.planned_pay_day}`
            : `vence dia ${dueDay}`;

        return {
          ...cleanBase,
          tag: `${card?.name || 'Fatura'} ${brlShort(urgentInvoice.amount)}`,
          desc: `${payNote} · Saldo ${brlShort(equation.saldoReal, true)}`,
          timerBadge: isUncovered ? 'SEM CAIXA' : equation.isNegative ? 'ATENÇÃO' : 'COBERTA',
          badgeType: isUncovered ? 'tertiary' : equation.isNegative ? 'accent' : 'primary',
          realAction: onOpenCards
            ? { label: 'Faturas', icon: 'credit_card', variant: isUncovered ? 'tertiary' : 'secondary', onClick: onOpenCards }
            : undefined,
        };
      }

      const nextRadar = radar[0];
      if (nextRadar) {
        return {
          ...cleanBase,
          tag: `Saldo ${brlShort(equation.saldoReal, true)}`,
          desc: `Próximo: ${nextRadar.title} (${brlShort(nextRadar.amount)})`,
          timerBadge: nextRadar.daysUntilDue === 0 ? 'HOJE' : `EM ${nextRadar.daysUntilDue}D`,
          badgeType: nextRadar.isUrgent ? 'accent' : 'primary',
          realAction: onOpenFlow
            ? { label: 'Fluxo', icon: 'timeline', variant: 'secondary', onClick: onOpenFlow }
            : undefined,
        };
      }

      return {
        ...cleanBase,
        tag: `Saldo ${brlShort(equation.saldoReal, true)}`,
        desc:
          cashflow?.tightestDay != null && cashflow.lowestBalance < 0
            ? `Menor saldo dia ${String(cashflow.tightestDay).padStart(2, '0')} (${brlShort(cashflow.lowestBalance)})`
            : 'Faturas do mês em dia',
        timerBadge: equation.isNegative ? 'DÉFICIT' : 'EM DIA',
        badgeType: equation.isNegative ? 'tertiary' : 'primary',
      };
    }

    case 'corpo': {
      const sessions = os.body.sessions();
      return {
        ...cleanBase,
        tag: 'Corpo',
        desc: sessions.length
          ? sessions.length === 1
            ? '1 treino registrado'
            : `${sessions.length} treinos registrados`
          : 'Nenhum treino registrado ainda',
        timerBadge: sessions.length ? `${sessions[0].startedAt.slice(8, 10)}/${sessions[0].startedAt.slice(5, 7)}` : 'SEM REGISTRO',
        badgeType: 'secondary',
      };
    }

    case 'guardian': {
      const pending = os.actionViews(100).filter((a) => a.state === 'aguardando_aprovacao').length;
      return {
        ...cleanBase,
        tag: 'Guardian',
        desc: pending
          ? pending === 1
            ? '1 ação aguardando aprovação'
            : `${pending} ações aguardando aprovação`
          : 'Cofre protegido · sem pendências',
        timerBadge: pending ? `${pending} PENDENTE${pending > 1 ? 'S' : ''}` : 'EM DIA',
        badgeType: pending ? 'accent' : 'primary',
      };
    }

    case 'espiritual': {
      const presence = os.spiritual.presence();
      return {
        ...cleanBase,
        tag: 'Espiritual',
        desc: presence.message,
        timerBadge: presence.presentToday ? 'PRESENTE' : 'HOJE',
        badgeType: 'accent',
      };
    }

    case 'educacao': {
      return {
        ...cleanBase,
        tag: 'Educação',
        desc: 'ADM · ENEM · Inglês A2–B1 prontos',
        timerBadge: 'ESTUDO',
        badgeType: 'primary',
      };
    }

    case 'email': {
      return {
        ...cleanBase,
        tag: 'E-mail',
        desc: 'Triagem de prioridades ativa',
        timerBadge: 'Caixa de entrada',
        badgeType: 'secondary',
      };
    }

    default: {
      // Hoje, Agenda, Progresso: lê primeiro a Agenda real do dia em horário de Brasília (inclui Radar de Finanças!)
      const brt = getNowBrtParts();
      const todayIso = brt.todayIso;
      const nowHHMM = brt.hhmm;
      const liveToday = (ctx?.agendaItems || [])
        .filter((it) => it.date === todayIso && it.status !== 'cancelled' && it.status !== 'completed')
        .sort((a, b) => (a.startTime || '99:99').localeCompare(b.startTime || '99:99'));

      if (liveToday.length > 0) {
        const upcoming =
          liveToday.find((it) => !it.allDay && (it.endTime ? it.endTime >= nowHHMM : (it.startTime || '00:00') >= nowHHMM)) ||
          liveToday.find((it) => it.allDay) ||
          null;

        if (upcoming) {
          const remainingCount = liveToday.filter(
            (it) => it.allDay || (it.endTime ? it.endTime >= nowHHMM : (it.startTime || '00:00') >= nowHHMM),
          ).length;
          return {
            ...cleanBase,
            tag: upcoming.title.length > 26 ? `${upcoming.title.slice(0, 26)}…` : upcoming.title,
            desc:
              remainingCount === 1
                ? '1 compromisso restante hoje'
                : `${remainingCount} compromissos restantes hoje`,
            timerBadge: upcoming.startTime || 'HOJE',
            badgeType: upcoming.domain === 'finance' ? 'accent' : 'primary',
          };
        }
      }

      const today = os.todayContext();
      const data = today.status === 'ready' || today.status === 'partial' ? today.data : undefined;
      const now = os.now();
      if (data?.agora) {
        const left = data.agora.endIso ? minutesBetween(now, data.agora.endIso) : undefined;
        return {
          ...cleanBase,
          tag: data.agora.title,
          desc: 'Em andamento agora',
          timerBadge: left !== undefined ? `${left} min` : 'AGORA',
          badgeType: 'primary',
        };
      }
      if (data?.proximo) {
        const m = data.proximo.minutesUntilStart;
        return {
          ...cleanBase,
          tag: data.proximo.title,
          desc: 'Próximo na fila',
          timerBadge: m !== undefined ? `em ${m} min` : 'HOJE',
          badgeType: 'secondary',
        };
      }
      return {
        ...cleanBase,
        tag: route === 'agenda' ? 'Agenda' : 'Hoje',
        desc: 'Nenhum compromisso pendente hoje',
        timerBadge: 'LIVRE',
        badgeType: 'secondary',
      };
    }
  }
}
