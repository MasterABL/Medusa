/**
 * Medusa Intelligence Core — Camada compartilhada de contexto, rotina, deslocamento e proatividade.
 *
 * Princípios inegociáveis:
 * 1) Regras determinísticas para tudo que é objetivo (zero desperdício de LLM);
 *    reserva IA apenas para interpretação aberta ou raciocínio complexo.
 * 2) NUNCA inventa dados ausentes (se clima/agenda/finanças não vieram, assume ausente).
 * 3) REGRA DO ÔNIBUS: o proprietário sofre enjoo no transporte público — janelas de
 *    deslocamento NUNCA são sugeridas como tempo livre de estudo.
 * 4) Cada recomendação traz motivo, contexto, prioridade, validade, ação sugerida e nível L1/L2/L3.
 */

export type AutonomyLevel = 'L1' | 'L2' | 'L3';
export type RecommendationPriority = 'critical' | 'high' | 'medium' | 'low';

export interface ContextEventItem {
  id: string;
  title: string;
  domain: 'work' | 'education' | 'finance' | 'body' | 'spiritual' | 'personal' | 'commute';
  startMinutes: number; // minutos desde 00:00 BRT
  endMinutes: number;
  requiresCommuteMinutes?: number;
  isBusCommute?: boolean;
  flexible?: boolean;
}

export interface ContextPendingInvoice {
  id: string;
  cardName: string;
  dueDateIso: string; // YYYY-MM-DD BRT
  isOverdue: boolean;
}

export interface ContextUrgentEmail {
  id: string;
  subject: string;
  from: string;
}

export interface ContextIntegrationState {
  id: string;
  label: string;
  status: 'healthy' | 'degraded' | 'action_required' | 'disconnected';
}

export interface IntelligenceContextInput {
  nowBrtIso: string; // YYYY-MM-DDTHH:mm:ss-03:00
  todayBrtIso: string; // YYYY-MM-DD
  nowMinutesBrt: number; // 0..1439
  eventsToday: ContextEventItem[];
  pendingInvoices?: ContextPendingInvoice[];
  urgentEmails?: ContextUrgentEmail[];
  overdueReviewsCount?: number;
  rainProbabilityPct?: number | null;
  waterMlToday?: number | null;
  waterGoalMl?: number;
  integrations?: ContextIntegrationState[];
  quietHours?: { startHour: number; endHour: number };
}

export interface ScheduleConflict {
  eventAId: string;
  eventATitle: string;
  eventBId: string;
  eventBTitle: string;
  overlapMinutes: number;
  isWorkVsStudy: boolean;
}

export interface FreeTimeWindow {
  startMinutes: number;
  endMinutes: number;
  durationMinutes: number;
  suitableForStudy: boolean;
  reason: string;
}

export interface ProactiveRecommendation {
  id: string;
  category:
    | 'commute_departure'
    | 'schedule_conflict'
    | 'overdue_review'
    | 'weather_alert'
    | 'urgent_email'
    | 'invoice_due'
    | 'integration_health'
    | 'free_window'
    | 'hydration';
  title: string;
  reason: string;
  context: string;
  priority: RecommendationPriority;
  validUntilIso: string;
  suggestedAction: {
    label: string;
    route: string;
    actionType: string;
  };
  autonomyLevel: AutonomyLevel;
  requiresApproval: boolean;
  reversible: boolean;
}

export interface IntelligenceDecisionSnapshot {
  evaluatedAtIso: string;
  isQuietHours: boolean;
  happeningNow: ContextEventItem[];
  upNext: ContextEventItem | null;
  conflicts: ScheduleConflict[];
  freeWindows: FreeTimeWindow[];
  needsAttention: ProactiveRecommendation[];
  canDefer: ProactiveRecommendation[];
  requiresApproval: ProactiveRecommendation[];
}

function formatHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function isBusOrCommuteEvent(ev: ContextEventItem): boolean {
  if (ev.isBusCommute || ev.domain === 'commute') return true;
  return /(ônibus|onibus|deslocamento|trajeto|transporte|ida\s+para|volta\s+da|bus)/i.test(ev.title);
}

export function detectScheduleConflicts(events: ContextEventItem[]): ScheduleConflict[] {
  const sorted = [...events].sort((a, b) => a.startMinutes - b.startMinutes);
  const conflicts: ScheduleConflict[] = [];

  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i];
      const b = sorted[j];
      if (b.startMinutes >= a.endMinutes) break;
      const overlap = Math.min(a.endMinutes, b.endMinutes) - Math.max(a.startMinutes, b.startMinutes);
      if (overlap > 0) {
        const domains = new Set([a.domain, b.domain]);
        conflicts.push({
          eventAId: a.id,
          eventATitle: a.title,
          eventBId: b.id,
          eventBTitle: b.title,
          overlapMinutes: overlap,
          isWorkVsStudy: domains.has('work') && domains.has('education'),
        });
      }
    }
  }
  return conflicts;
}

/**
 * Calcula janelas livres reais entre agora e 22:00 BRT.
 * Bloqueia automaticamente compromissos + tempo de deslocamento necessário antes de cada compromisso.
 * REGRA DO ÔNIBUS: períodos de deslocamento/ônibus NUNCA entram como janela livre para estudo.
 */
export function computeRealFreeWindows(
  events: ContextEventItem[],
  nowMinutesBrt: number,
  dayEndMinutes = 22 * 60,
  minWindowMinutes = 25,
): FreeTimeWindow[] {
  const startFloor = Math.max(7 * 60, nowMinutesBrt);
  if (startFloor >= dayEndMinutes) return [];

  const busyIntervals: Array<{ start: number; end: number }> = [];
  for (const ev of events) {
    const commuteLead = Math.max(0, ev.requiresCommuteMinutes || 0);
    const s = Math.max(startFloor, ev.startMinutes - commuteLead);
    const e = Math.min(dayEndMinutes, ev.endMinutes);
    if (e > s) busyIntervals.push({ start: s, end: e });
  }

  busyIntervals.sort((a, b) => a.start - b.start);
  const merged: Array<{ start: number; end: number }> = [];
  for (const cur of busyIntervals) {
    const prev = merged[merged.length - 1];
    if (prev && cur.start <= prev.end) {
      prev.end = Math.max(prev.end, cur.end);
    } else {
      merged.push({ ...cur });
    }
  }

  const windows: FreeTimeWindow[] = [];
  let cursor = startFloor;
  for (const block of merged) {
    if (block.start - cursor >= minWindowMinutes) {
      windows.push({
        startMinutes: cursor,
        endMinutes: block.start,
        durationMinutes: block.start - cursor,
        suitableForStudy: true,
        reason: `Janela livre real fora de deslocamento (${formatHHMM(cursor)}–${formatHHMM(block.start)}).`,
      });
    }
    cursor = Math.max(cursor, block.end);
  }
  if (dayEndMinutes - cursor >= minWindowMinutes) {
    windows.push({
      startMinutes: cursor,
      endMinutes: dayEndMinutes,
      durationMinutes: dayEndMinutes - cursor,
      suitableForStudy: true,
      reason: `Janela livre real até o horário de descanso (${formatHHMM(cursor)}–${formatHHMM(dayEndMinutes)}).`,
    });
  }

  return windows;
}

const PRIORITY_RANK: Record<RecommendationPriority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export function evaluateIntelligenceContext(input: IntelligenceContextInput): IntelligenceDecisionSnapshot {
  const quietStart = input.quietHours?.startHour ?? 22;
  const quietEnd = input.quietHours?.endHour ?? 7;
  const currentHour = Math.floor(input.nowMinutesBrt / 60);
  const isQuietHours = currentHour >= quietStart || currentHour < quietEnd;

  const events = Array.isArray(input.eventsToday) ? input.eventsToday : [];
  const happeningNow = events.filter(
    (e) => e.startMinutes <= input.nowMinutesBrt && e.endMinutes > input.nowMinutesBrt,
  );
  const upcoming = events
    .filter((e) => e.startMinutes > input.nowMinutesBrt)
    .sort((a, b) => a.startMinutes - b.startMinutes);
  const upNext = upcoming[0] || null;

  const conflicts = detectScheduleConflicts(events);
  const freeWindows = computeRealFreeWindows(events, input.nowMinutesBrt);
  const inBusRightNow = happeningNow.some(isBusOrCommuteEvent);

  const endOfDayIso = `${input.todayBrtIso}T23:59:59-03:00`;
  const recs: ProactiveRecommendation[] = [];

  // 1) Faturas atrasadas ou vencendo
  for (const inv of input.pendingInvoices || []) {
    recs.push({
      id: `inv-${inv.id}-${input.todayBrtIso}`,
      category: 'invoice_due',
      title: inv.isOverdue ? `Fatura ${inv.cardName} em atraso` : `Fatura ${inv.cardName} próxima do vencimento`,
      reason: inv.isOverdue
        ? `A fatura do ${inv.cardName} venceu em ${inv.dueDateIso} e segue em aberto.`
        : `A fatura do ${inv.cardName} vence em ${inv.dueDateIso}.`,
      context: 'Finanças · vencimento real no Supabase',
      priority: inv.isOverdue ? 'critical' : 'high',
      validUntilIso: endOfDayIso,
      suggestedAction: { label: 'Conferir em Finanças', route: 'financas', actionType: 'open_finance_invoice' },
      autonomyLevel: 'L3',
      requiresApproval: true,
      reversible: false,
    });
  }

  // 2) Compromisso próximo com tempo de deslocamento
  if (upNext) {
    const commute = Math.max(0, upNext.requiresCommuteMinutes || 0);
    const leaveAt = upNext.startMinutes - commute;
    const minsUntilLeave = leaveAt - input.nowMinutesBrt;
    if (minsUntilLeave >= 0 && minsUntilLeave <= 45) {
      recs.push({
        id: `commute-${upNext.id}-${input.todayBrtIso}`,
        category: 'commute_departure',
        title: commute > 0 ? `Saia às ${formatHHMM(leaveAt)} para ${upNext.title}` : `Próximo compromisso: ${upNext.title}`,
        reason:
          commute > 0
            ? `${upNext.title} começa às ${formatHHMM(upNext.startMinutes)} e exige ~${commute} min de deslocamento.`
            : `${upNext.title} começa em ${minsUntilLeave} min (${formatHHMM(upNext.startMinutes)}).`,
        context: 'Agenda + deslocamento real',
        priority: minsUntilLeave <= 15 ? 'critical' : 'high',
        validUntilIso: endOfDayIso,
        suggestedAction: { label: 'Abrir Agenda', route: 'agenda', actionType: 'open_agenda' },
        autonomyLevel: 'L1',
        requiresApproval: false,
        reversible: true,
      });
    }
  }

  // 3) Conflito de agenda (especialmente Trabalho vs. Estudo)
  for (const c of conflicts.slice(0, 2)) {
    recs.push({
      id: `conflict-${c.eventAId}-${c.eventBId}`,
      category: 'schedule_conflict',
      title: c.isWorkVsStudy
        ? `Conflito entre Trabalho e Estudo (${c.overlapMinutes} min)`
        : `Conflito de horário: ${c.eventATitle} × ${c.eventBTitle}`,
      reason: `Os dois blocos se sobrepõem por ${c.overlapMinutes} min hoje.`,
      context: 'Agenda · detecção determinística de sobreposição',
      priority: c.isWorkVsStudy ? 'high' : 'medium',
      validUntilIso: endOfDayIso,
      suggestedAction: { label: 'Reorganizar na Agenda', route: 'agenda', actionType: 'resolve_conflict' },
      autonomyLevel: 'L1',
      requiresApproval: false,
      reversible: true,
    });
  }

  // 4) E-mails urgentes
  if ((input.urgentEmails?.length || 0) > 0) {
    const first = input.urgentEmails![0];
    recs.push({
      id: `email-${first.id}`,
      category: 'urgent_email',
      title:
        input.urgentEmails!.length === 1
          ? `E-mail urgente: ${first.subject.slice(0, 56)}`
          : `${input.urgentEmails!.length} e-mails urgentes aguardando`,
      reason: `Classificado como urgente pela triagem limpa (remetente: ${first.from.slice(0, 40)}).`,
      context: 'E-mail · triagem determinística',
      priority: 'high',
      validUntilIso: endOfDayIso,
      suggestedAction: { label: 'Abrir E-mail', route: 'email', actionType: 'open_email' },
      autonomyLevel: 'L1',
      requiresApproval: false,
      reversible: true,
    });
  }

  // 5) Clima relevante (chuva >= 60%)
  if (typeof input.rainProbabilityPct === 'number' && input.rainProbabilityPct >= 60) {
    recs.push({
      id: `weather-rain-${input.todayBrtIso}`,
      category: 'weather_alert',
      title: `Chance de chuva de ${input.rainProbabilityPct}% hoje`,
      reason: 'Pode afetar deslocamento de ônibus e saída do trabalho/faculdade.',
      context: 'Clima Jundiaí · previsão real',
      priority: input.rainProbabilityPct >= 75 ? 'high' : 'medium',
      validUntilIso: endOfDayIso,
      suggestedAction: { label: 'Ver trajeto no Hoje', route: 'hoje', actionType: 'open_route' },
      autonomyLevel: 'L1',
      requiresApproval: false,
      reversible: true,
    });
  }

  // 6) Integração desconectada ou exigindo ação humana
  for (const integ of (input.integrations || []).filter((i) => i.status === 'action_required' || i.status === 'disconnected')) {
    recs.push({
      id: `integ-${integ.id}-${input.todayBrtIso}`,
      category: 'integration_health',
      title: `${integ.label} precisa de reconexão`,
      reason: 'A integração está desconectada ou sem permissão ativa; os dados dessa fonte podem ficar defasados.',
      context: 'Saúde do sistema',
      priority: 'medium',
      validUntilIso: endOfDayIso,
      suggestedAction: { label: 'Abrir Guardian / Ajustes', route: 'guardian', actionType: 'reconnect_integration' },
      autonomyLevel: 'L3',
      requiresApproval: true,
      reversible: true,
    });
  }

  // 7) Revisão acadêmica atrasada + Janela livre real (NUNCA durante deslocamento de ônibus!)
  if ((input.overdueReviewsCount || 0) > 0 && !inBusRightNow && !isQuietHours) {
    const studyWindow = freeWindows.find((w) => w.suitableForStudy && w.durationMinutes >= 25);
    recs.push({
      id: `review-overdue-${input.todayBrtIso}`,
      category: 'overdue_review',
      title: `${input.overdueReviewsCount} revisão(ões) acadêmica(s) pendente(s)`,
      reason: studyWindow
        ? `Você tem uma janela livre fora de deslocamento (${formatHHMM(studyWindow.startMinutes)}–${formatHHMM(studyWindow.endMinutes)}).`
        : 'Revisões vencidas acumulando na trilha de Educação.',
      context: 'Educação + janelas livres (sem estudo no ônibus)',
      priority: 'medium',
      validUntilIso: endOfDayIso,
      suggestedAction: { label: 'Abrir Educação', route: 'educacao', actionType: 'open_review' },
      autonomyLevel: 'L1',
      requiresApproval: false,
      reversible: true,
    });
  }

  // 8) Hidratação (somente se dado real foi informado e estiver abaixo da meta)
  if (
    typeof input.waterMlToday === 'number' &&
    input.waterMlToday < (input.waterGoalMl ?? 2000) &&
    !isQuietHours
  ) {
    const remaining = (input.waterGoalMl ?? 2000) - input.waterMlToday;
    recs.push({
      id: `water-${input.todayBrtIso}`,
      category: 'hydration',
      title: `Faltam ${remaining} ml de água hoje`,
      reason: `Registrado ${input.waterMlToday} ml de ${input.waterGoalMl ?? 2000} ml.`,
      context: 'Corpo · leitura real',
      priority: currentHour >= 19 ? 'medium' : 'low',
      validUntilIso: endOfDayIso,
      suggestedAction: { label: 'Registrar copo', route: 'corpo', actionType: 'add_water' },
      autonomyLevel: 'L2',
      requiresApproval: false,
      reversible: true,
    });
  }

  recs.sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);

  return {
    evaluatedAtIso: input.nowBrtIso,
    isQuietHours,
    happeningNow,
    upNext,
    conflicts,
    freeWindows,
    needsAttention: recs.filter((r) => r.priority === 'critical' || r.priority === 'high'),
    canDefer: recs.filter((r) => r.priority === 'medium' || r.priority === 'low'),
    requiresApproval: recs.filter((r) => r.requiresApproval || r.autonomyLevel === 'L3'),
  };
}

/**
 * Decide objetivamente se uma tarefa exige chamada de LLM ou pode ser resolvida por regra determinística.
 * Economiza cota e reduz latência nos bastidores.
 */
export function shouldInvokeLlm(task: {
  kind: 'triage_rule' | 'schedule_conflict' | 'free_window' | 'open_question' | 'essay_feedback' | 'document_reasoning';
  hasDeterministicMatch?: boolean;
}): { invokeLlm: boolean; reason: string } {
  if (task.kind === 'triage_rule' || task.kind === 'schedule_conflict' || task.kind === 'free_window') {
    return { invokeLlm: false, reason: 'Resolvido por regra determinística (custo zero de IA).' };
  }
  if (task.hasDeterministicMatch) {
    return { invokeLlm: false, reason: 'Já respondido por cache ou regra exata.' };
  }
  return { invokeLlm: true, reason: 'Exige interpretação semântica ou raciocínio aberto.' };
}
