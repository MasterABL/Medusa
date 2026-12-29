import {recent} from '@/lib/maps/location';
import { focusStatus } from '@/lib/android/focusStatus';
import { nextConflict } from '@/lib/agendaConflicts';
import { NextRequest, NextResponse } from 'next/server';
import { getDefaultFinanceReferenceMonth, getNowBrtParts, getTodayBrtIso } from '@/lib/dateBrt';
import { getBriefingPeriod } from '@/lib/hoje/dailyBriefing';
import { FINANCE_OWNER_KEY, loadFinanceBundle, sbRest } from '@/lib/finance/supabaseRest';
import { computeRealEquation, diffDaysIso } from '@/lib/finance/engine';
import { requireOwnerSession } from '@/lib/security/ownerAuthDb';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = { 'Cache-Control': 'no-store' };

interface GoogleEventRow {
  id: string;
  title: string;
  start_iso: string;
  end_iso: string | null;
  location: string | null;
  all_day: boolean;
}

interface GoogleTaskRow {
  id: string;
  title: string;
  notes: string | null;
  due_iso: string | null;
  status: string;
  tasklist_id: string | null;
}

interface HealthRow {
  snapshot_date: string;
  steps_count: number;
  sleep_minutes: number;
  active_calories: number;
  avg_heart_rate: number | null;
  updated_at: string;
}

interface LocationRow {
  place_label: string | null;
  battery_pct: number | null;
  is_charging: boolean;
  updated_at: string;
}

interface ScreenTimeRow {
  usage_date: string;
  tiktok_minutes: number;
  instagram_minutes: number;
  youtube_minutes: number;
  limit_minutes: number;
  shield_active: boolean;
  updated_at: string;
}

interface DailyMetricsRow {
  water_ml: number;
  water_goal_ml: number;
  focus_minutes: number;
  updated_at: string;
}

interface ExpenseRow {
  id: string;
  bank_name: string;
  merchant: string;
  amount: number;
  remaining_free_cash: number | null;
  status: string;
  detected_at: string;
}

interface FocusCmdRow {
  id: string;
  command: string;
  duration_minutes: number | null;
  reason: string | null;
  status: string;
  created_at: string;
  acked_at: string | null;
}

/**
 * Cockpit unificado da Nova Guia HOJE (Consenso Gemini + ChatGPT + Claude + Kimi):
 * 100% dados reais do Supabase (Agenda, Tarefas, Finanças, Relógio, GPS, Tempo de Tela, Água, Foco)
 * + Regras de Inteligência Cruzada (Modo Energia Real, Fadiga de Tela, Caixa & Faturas, Ritmo CIEE/TOPPAN).
 */
export async function GET(req: NextRequest) {
  const owner = await requireOwnerSession(req, { checkCsrf: false, checkDbVersion: true });
  if (!owner.ok) {
    return NextResponse.json({ ok: false, error: 'Não autorizado.' }, { status: 401, headers: NO_STORE });
  }

  const ownerKey = FINANCE_OWNER_KEY;
  const nowUtc = new Date();
  const brt = getNowBrtParts(nowUtc);
  const todayIso = brt.todayIso;
  const briefingDate = getBriefingPeriod(nowUtc).date;
  const tomorrowIso = getTodayBrtIso(new Date(Date.UTC(brt.year, brt.month - 1, brt.day + 1, 12, 0, 0)));
  const currentMonth = getDefaultFinanceReferenceMonth(nowUtc);
  const brtHour = brt.hour;
  const brtDow = brt.dayOfWeek; // 0=Dom, 1=Seg ... 5=Sex, 6=Sab

  const [
    bundle,
    events,
    tasks,
    healthRows,
    locRows,
    screenRows,
    metricsRows,
    expenseRows,
    focusRows,
    dueCards,
  ] = await Promise.all([
    loadFinanceBundle().catch(() => null),
    sbRest<GoogleEventRow[]>(
      `google_synced_events?owner_key=eq.${encodeURIComponent(ownerKey)}&status=neq.cancelled&start_iso=gte.${briefingDate}&start_iso=lte.${tomorrowIso}T03:00:00Z&order=start_iso.asc&select=id,title,start_iso,end_iso,location,all_day&limit=${briefingDate === todayIso ? 50 : 100}`,
    ).catch(() => null),
    sbRest<GoogleTaskRow[]>(
      `google_synced_tasks?owner_key=eq.${encodeURIComponent(ownerKey)}&status=neq.completed&order=due_iso.asc.nullslast&select=id,title,notes,due_iso,status,tasklist_id&limit=60`,
    ).catch(() => null),
    sbRest<HealthRow[]>(
      `android_health_snapshots?owner_key=eq.${encodeURIComponent(ownerKey)}&order=snapshot_date.desc&select=snapshot_date,steps_count,sleep_minutes,active_calories,avg_heart_rate,updated_at&limit=1`,
    ).catch(() => []),
    sbRest<LocationRow[]>(
      `android_device_locations?owner_key=eq.${encodeURIComponent(ownerKey)}&order=updated_at.desc&select=place_label,battery_pct,is_charging,updated_at&limit=1`,
    ).catch(() => []),
    sbRest<ScreenTimeRow[]>(
      `android_screen_time?owner_key=eq.${encodeURIComponent(ownerKey)}&usage_date=eq.${todayIso}&select=usage_date,tiktok_minutes,instagram_minutes,youtube_minutes,limit_minutes,shield_active,updated_at&limit=1`,
    ).catch(() => []),
    sbRest<DailyMetricsRow[]>(
      `hoje_daily_metrics?owner_key=eq.${encodeURIComponent(ownerKey)}&metric_date=eq.${todayIso}&select=water_ml,water_goal_ml,focus_minutes,updated_at&limit=1`,
    ).catch(() => null),
    sbRest<ExpenseRow[]>(
      `android_pending_expenses?owner_key=eq.${encodeURIComponent(ownerKey)}&status=in.(pending,auto_recorded)&order=detected_at.desc&select=id,bank_name,merchant,amount,remaining_free_cash,status,detected_at&limit=5`,
    ).catch(() => []),
    sbRest<FocusCmdRow[]>(
      `android_focus_commands?owner_key=eq.${encodeURIComponent(ownerKey)}&command=in.(enable_dnd,disable_dnd)&order=created_at.desc&select=id,command,duration_minutes,reason,status,created_at,acked_at&limit=1`,
    ).catch(() => []),
    sbRest<Array<{ id: string }>>(
      `edu_fsrs_cards?owner_key=eq.${encodeURIComponent(ownerKey)}&due=lte.${encodeURIComponent(nowUtc.toISOString())}&select=id&limit=30`,
    ).catch(() => []),
  ]);

  // 1. Turno inteligente real do Abimael
  const isVacation = todayIso >= '2026-12-24' && todayIso <= '2027-01-04';
  const greeting = brtHour < 12 ? 'Bom dia' : brtHour < 18 ? 'Boa tarde' : 'Boa noite';
  let dayContextLabel = 'Rotina livre';
  if (isVacation) {
    dayContextLabel = 'Férias · ritmo leve';
  } else if (brtDow === 5) {
    dayContextLabel = brtHour < 12 ? 'Sexta · CIEE até 12h' : 'Sexta · tarde livre pra fechar a semana';
  } else if (brtDow === 0 || brtDow === 6) {
    dayContextLabel = brtDow === 0 ? 'Domingo · descanso e preparo' : 'Sábado · descanso leve';
  } else {
    dayContextLabel = brtHour < 14 ? 'TOPPAN · saída às 14h' : 'Pós-TOPPAN · foco na faculdade e metas';
  }

  // 2. Agenda real em BRT (${todayIso}T00:00:00-03:00 .. ${todayIso}T23:59:59-03:00 + all_day de hoje)
  // google_synced_events pode salvar timestamps BRT sem sufixo de fuso (ex.: "2026-12-27T06:30:00"):
  // na Vercel (UTC), Date.parse sem sufixo leria como UTC e subtrairia 3h. Anexamos "-03:00" quando sem fuso!
  const nowHHMM = brt.hhmm;
  const brtDayStartMs = Date.parse(`${todayIso}T00:00:00-03:00`);
  const brtDayEndMs = Date.parse(`${todayIso}T23:59:59.999-03:00`);
  const brtTimeFmt = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const normalizeIsoBrt = (raw: string): string => {
    const trimmed = String(raw || '').trim();
    if (!trimmed.includes('T')) return trimmed;
    return /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed) ? trimmed : `${trimmed}-03:00`;
  };

  const eventsForDay = (date: string) => (Array.isArray(events) ? events : [])
    .filter((ev) => {
      if (ev.all_day || !ev.start_iso?.includes('T')) {
        return String(ev.start_iso || '').slice(0, 10) === date;
      }
      const start = new Date(normalizeIsoBrt(ev.start_iso));
      return Number.isFinite(start.getTime()) && getTodayBrtIso(start) === date;
    })
    .map((ev) => {
      let timeLabel = 'Hoje';
      if (ev.all_day) {
        timeLabel = 'Dia todo';
      } else if (ev.start_iso) {
        const d = new Date(normalizeIsoBrt(ev.start_iso));
        if (!Number.isNaN(d.getTime())) {
          timeLabel = brtTimeFmt.format(d);
        }
      }
      return {
        id: ev.id,
        title: ev.title,
        timeLabel,
        location: ev.location || null,
        allDay: Boolean(ev.all_day),
      };
    })
    .sort((a, b) => {
      if (a.allDay !== b.allDay) return a.allDay ? 1 : -1;
      return a.timeLabel.localeCompare(b.timeLabel);
    });
  const cleanEvents = eventsForDay(todayIso);
  const nextTimed = cleanEvents.find((ev) => !ev.allDay && ev.timeLabel >= nowHHMM) || null;
  const nextAllDay = cleanEvents.find((ev) => ev.allDay) || null;
  const nextEvent = nextTimed || nextAllDay || null;

  // 3. Finanças reais + faturas ≤ 5 dias (alinhado 100% com buildDueRadar: valor > 0 e janela de -30d a +5d)
  const eq = bundle ? computeRealEquation(bundle, currentMonth) : null;
  const urgentInvoices = (bundle?.invoices || [])
    .filter(
      (inv): inv is typeof inv & { due_date: string } =>
        !['paga', 'paid'].includes(inv.status) &&
        Number(inv.amount || 0) > 0 &&
        typeof inv.due_date === 'string' &&
        inv.due_date.length >= 10,
    )
    .map((inv) => {
      const daysLeft = diffDaysIso(todayIso, inv.due_date);
      const card = bundle?.creditCards.find((c) => c.id === inv.card_id);
      return {
        id: inv.id,
        cardName: card?.name || 'Cartão',
        amount: Number(inv.amount || 0),
        dueDate: inv.due_date,
        daysLeft,
      };
    })
    .filter((inv) => inv.daysLeft >= -30 && inv.daysLeft <= 5)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const recentPhoneExpenses = Array.isArray(expenseRows) ? expenseRows : [];

  // 4. Saúde do Relógio + Celular
  const health = Array.isArray(healthRows) && healthRows.length > 0 ? healthRows[0] : null;
  const location = Array.isArray(locRows) && locRows.length > 0 ? locRows[0] : null;
  const screen = Array.isArray(screenRows) && screenRows.length > 0 ? screenRows[0] : null;
  const metrics = Array.isArray(metricsRows) && metricsRows.length > 0 ? metricsRows[0] : null;

  // 5. Foco real com ACK honesto
  const lastFocus = Array.isArray(focusRows) && focusRows.length > 0 ? focusRows[0] : null;
  const {active: focusActive, state: focusState} = focusStatus(lastFocus);
  const conflict = nextConflict((events || []).filter(e => !e.all_day && e.end_iso).map(e => ({
    start: Date.parse(normalizeIsoBrt(e.start_iso)), end: Date.parse(normalizeIsoBrt(e.end_iso!)), title: e.title,
  })).filter(e => e.start >= brtDayStartMs && e.start <= brtDayEndMs), nowUtc.getTime());

  // 6. Cruzamentos Inteligentes (Consenso das 4 IAs!)
  const insights: Array<{
    id: string;
    tone: 'mint' | 'peach' | 'blush' | 'lavender' | 'sky';
    urgent?: boolean;
    title: string;
    detail: string;
  }> = [];
  if (conflict) insights.push({
    id: 'agenda-conflito', urgent: true, tone: 'peach', title: 'Horários sobrepostos',
    detail: `${conflict.first} e ${conflict.second} coincidem. Confira os horários na Agenda.`,
  });


  const sleepMin = health?.sleep_minutes ?? 0;
  const shortSleep = sleepMin > 0 && sleepMin < 360; // < 6h
  if (shortSleep) {
    const h = Math.floor(sleepMin / 60);
    const m = sleepMin % 60;
    insights.push({
      id: 'energia-real',
      tone: 'lavender',
      title: `Noite curta (${h}h${String(m).padStart(2, '0')}m) — Modo Manutenção ativo`,
      detail: 'Hoje vale trocar estudo pesado por 20 minutos leves de revisão e ir descansar 30 minutos mais cedo.',
    });
  }

  if (eq && (eq.saldoReal < 0 || urgentInvoices.length > 0)) {
    const firstInv = urgentInvoices[0];
    const overdueCount = urgentInvoices.filter((i) => i.daysLeft < 0).length;
    const absDays = firstInv ? Math.abs(firstInv.daysLeft) : 0;
    const duePhrase = firstInv
      ? firstInv.daysLeft < 0
        ? `está atrasada há ${absDays} ${absDays === 1 ? 'dia' : 'dias'}`
        : firstInv.daysLeft === 0
          ? 'vence hoje'
          : `vence em ${absDays} ${absDays === 1 ? 'dia' : 'dias'}`
      : '';
    insights.push({
      id: 'caixa-faturas',
      tone: eq.saldoReal < 0 || overdueCount > 0 ? 'blush' : 'peach',
      urgent: eq.saldoReal < 0 || !!firstInv && firstInv.daysLeft <= 0,
      title:
        overdueCount > 0
          ? `${overdueCount} ${overdueCount === 1 ? 'fatura atrasada' : 'faturas atrasadas'} — conferir agora`
          : eq.saldoReal < 0
            ? `Atenção no mês: faltam R$ ${Math.abs(eq.saldoReal).toFixed(2).replace('.', ',')}`
            : `${urgentInvoices.length} ${urgentInvoices.length === 1 ? 'fatura vencendo' : 'faturas vencendo'} nos próximos dias`,
      detail: firstInv
        ? `${firstInv.cardName} ${duePhrase}. Segure extras até o próximo salário.`
        : 'Revise seus gastos variáveis antes de novas compras.',
    });
  }

  const tiktokMin = screen?.tiktok_minutes ?? 0;
  const instaMin = screen?.instagram_minutes ?? 0;
  const ytMin = screen?.youtube_minutes ?? 0;
  const limitMin = screen?.limit_minutes ?? 60;
  const maxSocial = Math.max(tiktokMin, instaMin, ytMin);

  if (screen && maxSocial >= Math.round(limitMin * 0.8)) {
    insights.push({
      id: 'fadiga-tela',
      tone: 'blush',
      title: `Redes perto ou acima da meta (${maxSocial}m / ${limitMin}m)`,
      detail: 'Reserve 45 minutos de foco para reduzir distrações.',
    });
  }

  if (brtDow === 5 && !isVacation && brtHour >= 12) {
    insights.push({
      id: 'sexta-ciee',
      tone: 'mint',
      title: 'Tarde livre da Sexta (CIEE encerrado)',
      detail: 'Melhor janela da semana para fechar suas finanças e matar a matéria mais pesada antes do fim de semana.',
    });
  }

  const dueReviewCount = Array.isArray(dueCards) ? dueCards.length : 0;
  const studyMission = shortSleep
    ? {
        title: 'Revisão leve de manutenção',
        durationLabel: '20 min · ritmo calmo',
        subtitle: dueReviewCount > 0 ? `${dueReviewCount} cartões prontos pra revisar sem peso` : '15–20 min no NotebookLM da faculdade',
      }
    : {
        title: dueReviewCount > 0 ? `Revisão de hoje (${dueReviewCount} itens)` : 'Próximo bloco · Administração',
        durationLabel: '25 min · foco total',
        subtitle: isVacation ? 'Férias: 1 bloco curto no NotebookLM mantém o ritmo' : 'Cruzeiro do Sul / AVA ou revisão ativa',
      };

  return NextResponse.json(
    {
      ok: true,
      now: {
        greeting,
        dayContextLabel,
        todayIso,
        brtHour,
        isFridayCiee: brtDow === 5 && !isVacation,
      },
      agenda: {
        nextEvent,
        briefingDate,
        briefingEvents: Array.isArray(events) ? (briefingDate === todayIso ? cleanEvents : eventsForDay(briefingDate)) : null,
        tasksAvailable: Array.isArray(tasks),
        todayEvents: cleanEvents,
        openTasks: Array.isArray(tasks) ? tasks : [],
      },
      money: {
        freeCash: eq ? eq.saldoReal : null,
        urgentInvoices,
        recentPhoneExpenses,
        referenceMonth: currentMonth,
      },
      energy: {
        hasWatchData: Boolean(health),
        isTodayWatchData: Boolean(health && health.snapshot_date === todayIso),
        watchDate: health?.snapshot_date || null,
        steps: health?.steps_count ?? 0,
        sleepMinutes: health?.sleep_minutes ?? 0,
        activeCalories: health?.active_calories ?? 0,
        avgHeartRate: health?.avg_heart_rate ?? null,
        watchUpdatedAt: health?.updated_at ?? null,
        waterMl: metricsRows === null ? null : metrics?.water_ml ?? 0,
        waterGoalMl: metrics?.water_goal_ml ?? 2000,
      },
      phone: {
        connected: recent(location?.updated_at),
        placeLabel: location?.place_label || null,
        batteryPct: location?.battery_pct ?? null,
        isCharging: Boolean(location?.is_charging),
        lastSeenAt: location?.updated_at || null,
      },
      attention: {
        studyMission,
        focus: {
          active: focusActive,
          state: focusState,
          reason: lastFocus?.reason || null,
          ackedAt: lastFocus?.acked_at || null,
        },
        screenTime: {
          hasData: Boolean(screen),
          tiktokMinutes: tiktokMin,
          instagramMinutes: instaMin,
          youtubeMinutes: ytMin,
          limitMinutes: limitMin,
          shieldActive: Boolean(screen?.shield_active),
          updatedAt: screen?.updated_at || null,
        },
      },
      insights,
    },
    { headers: NO_STORE },
  );
}
