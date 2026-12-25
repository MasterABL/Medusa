import type {
  CashflowDayEvent,
  DueRadarItem,
  ExtractedFinanceDocument,
  FinanceBundle,
  FinanceCopilotAction,
  MonthlyCashflowIntelligence,
  Plan2027Projection,
  RealEquationResult,
  UploadDiffPreview,
} from './types';

function round2(n: number): number {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function clampDayInMonth(year: number, month1Based: number, day: number): string {
  const lastDay = new Date(year, month1Based, 0).getDate();
  const safeDay = Math.max(1, Math.min(lastDay, Math.round(day || 1)));
  return `${year}-${String(month1Based).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

export function parseIsoDateParts(iso: string): { year: number; month: number; day: number } {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const a = parseIsoDateParts(fromIso);
  const b = parseIsoDateParts(toIso);
  const utcA = Date.UTC(a.year, a.month - 1, a.day);
  const utcB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((utcB - utcA) / 86400000);
}

export function addMonthsYm(ym: string, offset: number): string {
  const [yStr, mStr] = ym.split('-');
  const y = Number(yStr) || 2027;
  const m = (Number(mStr) || 1) - 1;
  const d = new Date(Date.UTC(y, m + offset, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function formatYmLabel(ym: string): string {
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const [y, m] = ym.split('-');
  const idx = Number(m) - 1;
  if (idx < 0 || idx > 11) return ym;
  return `${months[idx]}/${String(y).slice(-2)}`;
}

/**
 * A Equação Viva (Fonte Única de Verdade):
 * SALDO REAL = (Salário dia 15 + Salário dia 30)
 *            − Fixos (ativos)
 *            − Variáveis (comprometidas no mês)
 *            − Faturas (vencendo no mês com status != paga)
 *            − Parcela mensal das dívidas ativas
 * Metas (óculos / reserva) e Plano 2027 ficam FORA da subtração.
 */
export function computeRealEquation(bundle: FinanceBundle, referenceMonth: string): RealEquationResult {
  const balanceAnchorMonth = bundle.settings.balance_anchor_month || '2027-01';
  const includeInitial = bundle.settings.include_current_balance_in_equation !== false;
  // Saldo inicial / virada entra SOMENTE no mês âncora (nunca vaza para meses futuros)
  const balanceAppliedThisMonth = includeInitial && referenceMonth === balanceAnchorMonth;
  const saldoInicial = balanceAppliedThisMonth ? round2(bundle.settings.current_balance) : 0;

  const salaryDay15 = round2(bundle.settings.salary_day_15);
  const salaryDay30 = round2(bundle.settings.salary_day_30);
  const monthlyPremium = round2(bundle.settings.monthly_premium_amount ?? 0);
  const vaAmount = round2(bundle.settings.va_amount ?? 0);
  const vaPassThroughMother = bundle.settings.va_pass_through_mother !== false;
  const vaFreeCash = vaPassThroughMother ? 0 : vaAmount;

  // Isolamento estrito de mês: bônus/extra pertence EXCLUSIVAMENTE ao seu reference_month
  const entradasExtras = round2(
    (bundle.extraIncomes || [])
      .filter((e) => (e.reference_month || e.received_date.slice(0, 7)) === referenceMonth)
      .reduce((acc, e) => acc + (Number(e.amount) || 0), 0),
  );
  const entradas = round2(saldoInicial + salaryDay15 + salaryDay30 + monthlyPremium + vaFreeCash + entradasExtras);

  const fixos = round2(
    bundle.fixedBills
      .filter((b) => b.is_active)
      .reduce((acc, b) => acc + (Number(b.amount) || 0), 0),
  );

  // Isolamento estrito de mês para gastos variáveis
  const variaveis = round2(
    bundle.variableExpenses
      .filter((v) => (v.reference_month || v.committed_date.slice(0, 7)) === referenceMonth)
      .reduce((acc, v) => acc + (Number(v.amount) || 0), 0),
  );

  const faturas = round2(
    bundle.invoices
      .filter((inv) => inv.reference_month === referenceMonth && inv.status !== 'paga')
      .reduce((acc, inv) => acc + (Number(inv.amount) || 0), 0),
  );

  const parcelaDivida = round2(
    bundle.debts
      .filter((d) => !d.is_paid_off && d.paid_installments < d.total_installments)
      .reduce((acc, d) => {
        const remaining = Math.max(0, d.total_amount - d.paid_installments * d.monthly_installment);
        const installment = d.monthly_installment > 0 ? Math.min(d.monthly_installment, remaining) : 0;
        return acc + installment;
      }, 0),
  );

  const totalSaidas = round2(fixos + variaveis + faturas + parcelaDivida);
  const saldoReal = round2(entradas - totalSaidas);

  return {
    referenceMonth,
    saldoInicial,
    balanceAppliedThisMonth,
    balanceAnchorMonth,
    monthlyPremium,
    vaAmount,
    vaPassThroughMother,
    entradasExtras,
    entradas,
    salaryDay15,
    salaryDay30,
    fixos,
    variaveis,
    faturas,
    parcelaDivida,
    totalSaidas,
    saldoReal,
    isNegative: saldoReal < 0,
  };
}

/**
 * Inteligência Cronológica do Mês (d01 -> d30):
 * Lê TODAS as entidades da guia (Virada isolada, Salário d15/d30, Prêmio, VA, Extras, Fixos, Variáveis,
 * Faturas com dia planejado de pagamento, Dívidas e Open Finance) para mostrar o saldo dia a dia,
 * o momento de maior aperto e alertas objetivos.
 */
export function computeMonthlyCashflowIntelligence(
  bundle: FinanceBundle,
  referenceMonth: string,
): MonthlyCashflowIntelligence {
  const eq = computeRealEquation(bundle, referenceMonth);
  const rawEvents: Array<Omit<CashflowDayEvent, 'runningBalance'>> = [];
  const cardById = new Map(bundle.creditCards.map((c) => [c.id, c]));

  if (eq.saldoInicial > 0) {
    rawEvents.push({
      id: 'virada-saldo',
      day: 1,
      label: `Virada de ${formatYmLabel(referenceMonth)}`,
      kind: 'in',
      category: 'virada',
      amount: eq.saldoInicial,
      note: bundle.settings.balance_purpose || 'Faculdade, Mãe e Pai',
    });
  }

  if (eq.salaryDay15 > 0) {
    rawEvents.push({
      id: 'sal-1',
      day: bundle.settings.payday_1 || 15,
      label: '1ª parcela salário',
      kind: 'in',
      category: 'salario',
      amount: eq.salaryDay15,
    });
  }

  if (eq.monthlyPremium > 0) {
    rawEvents.push({
      id: 'premio-mensal',
      day: bundle.settings.payday_1 || 15,
      label: 'Prêmio mensal',
      kind: 'in',
      category: 'premio',
      amount: eq.monthlyPremium,
    });
  }

  if (eq.vaAmount > 0) {
    rawEvents.push({
      id: 'va-beneficio',
      day: bundle.settings.payday_1 || 15,
      label: eq.vaPassThroughMother ? 'VA (repasse integral → Mãe)' : 'Vale Alimentação',
      kind: eq.vaPassThroughMother ? 'info' : 'in',
      category: 'va',
      amount: eq.vaAmount,
      note: eq.vaPassThroughMother ? 'Neutro no caixa livre' : 'Soma no caixa livre',
    });
  }

  if (eq.salaryDay30 > 0) {
    rawEvents.push({
      id: 'sal-2',
      day: bundle.settings.payday_2 || 30,
      label: '2ª parcela salário',
      kind: 'in',
      category: 'salario',
      amount: eq.salaryDay30,
    });
  }

  for (const ex of bundle.extraIncomes || []) {
    if ((ex.reference_month || ex.received_date.slice(0, 7)) !== referenceMonth || ex.amount <= 0) continue;
    const day = parseIsoDateParts(ex.received_date).day;
    rawEvents.push({
      id: `ex-${ex.id}`,
      day,
      label: ex.name,
      kind: 'in',
      category: 'extra',
      amount: round2(ex.amount),
      note: 'Entrada só deste mês',
    });
  }

  for (const b of bundle.fixedBills) {
    if (!b.is_active || b.amount <= 0) continue;
    rawEvents.push({
      id: `fix-${b.id}`,
      day: b.due_day,
      label: b.name,
      kind: 'out',
      category: 'fixo',
      amount: round2(b.amount),
    });
  }

  for (const v of bundle.variableExpenses) {
    if ((v.reference_month || v.committed_date.slice(0, 7)) !== referenceMonth || v.amount <= 0) continue;
    rawEvents.push({
      id: `var-${v.id}`,
      day: parseIsoDateParts(v.committed_date).day,
      label: v.name,
      kind: 'out',
      category: 'variavel',
      amount: round2(v.amount),
    });
  }

  for (const inv of bundle.invoices) {
    if (inv.reference_month !== referenceMonth || inv.status === 'paga' || inv.amount <= 0) continue;
    const card = cardById.get(inv.card_id);
    const officialDay = inv.due_date ? parseIsoDateParts(inv.due_date).day : card?.due_day || 25;
    const payDay = card?.planned_pay_day || officialDay;
    rawEvents.push({
      id: `inv-${inv.id}`,
      day: payDay,
      label: `Fatura ${card?.name || 'Cartão'}`,
      kind: 'out',
      category: 'fatura',
      amount: round2(inv.amount),
      note:
        card?.planned_pay_day && card.planned_pay_day !== officialDay
          ? `Vence d${officialDay} · pago d${card.planned_pay_day}`
          : `Vence d${officialDay}`,
    });
  }

  for (const d of bundle.debts) {
    if (d.is_paid_off || d.monthly_installment <= 0 || d.paid_installments >= d.total_installments) continue;
    rawEvents.push({
      id: `debt-${d.id}`,
      day: d.due_day || 30,
      label: `${d.name} (${d.paid_installments + 1}/${d.total_installments})`,
      kind: 'out',
      category: 'divida',
      amount: round2(d.monthly_installment),
    });
  }

  // Entradas do mesmo dia caem antes das saídas do mesmo dia
  const kindRank = (k: 'in' | 'out' | 'info') => (k === 'in' ? 0 : k === 'info' ? 1 : 2);
  rawEvents.sort((a, b) => a.day - b.day || kindRank(a.kind) - kindRank(b.kind) || b.amount - a.amount);

  let running = 0;
  let lowestBalance = Number.POSITIVE_INFINITY;
  let tightestDay: number | null = null;
  const events: CashflowDayEvent[] = rawEvents.map((ev) => {
    if (ev.kind === 'in') running = round2(running + ev.amount);
    else if (ev.kind === 'out') running = round2(running - ev.amount);
    if (ev.kind !== 'info' && running < lowestBalance) {
      lowestBalance = running;
      tightestDay = ev.day;
    }
    return { ...ev, runningBalance: running };
  });

  if (!Number.isFinite(lowestBalance)) lowestBalance = eq.saldoReal;

  const openFinanceLiquidTotal = round2(
    bundle.pluggyAccounts
      .filter((a) => a.account_type !== 'CREDIT')
      .reduce((acc, a) => acc + (Number(a.balance) || 0), 0),
  );

  const insights: MonthlyCashflowIntelligence['insights'] = [];
  const copilotActions: FinanceCopilotAction[] = [];

  // 1. Alocação inteligente da Virada (R$ 736,60 -> Faculdade + Pai + Mãe)
  if (eq.balanceAppliedThisMonth && eq.saldoInicial > 0) {
    const faculdade = bundle.fixedBills.find((b) => b.is_active && /facul/i.test(b.name))?.amount ?? 0;
    const aluguelMae = bundle.fixedBills.find((b) => b.is_active && /aluguel|m[aã]e/i.test(b.name))?.amount ?? 0;
    const pai = eq.parcelaDivida;
    const priorityCore = round2(faculdade + aluguelMae + pai);
    const leftover = round2(eq.saldoInicial - priorityCore);
    insights.push({
      id: 'ins-virada',
      tone: leftover >= 0 ? 'good' : 'warning',
      title: `Virada de ${formatYmLabel(referenceMonth)} é alocação carimbada (não vaza p/ outros meses)`,
      detail:
        leftover >= 0
          ? `R$ ${eq.saldoInicial.toFixed(2).replace('.', ',')} cobrem Faculdade + Aluguel/Mãe + Pai (R$ ${priorityCore.toFixed(2).replace('.', ',')}) e liberam R$ ${leftover.toFixed(2).replace('.', ',')} para abater a fatura mais próxima.`
          : `R$ ${eq.saldoInicial.toFixed(2).replace('.', ',')} cobrem quase tudo de Faculdade + Mãe + Pai (faltam R$ ${Math.abs(leftover).toFixed(2).replace('.', ',')}).`,
      because: `Âncora exclusiva em ${formatYmLabel(referenceMonth)} · Faculdade R$ ${faculdade.toFixed(2).replace('.', ',')} + Mãe/Aluguel R$ ${aluguelMae.toFixed(2).replace('.', ',')} + Pai R$ ${pai.toFixed(2).replace('.', ',')}`,
    });

    if (leftover > 0) {
      copilotActions.push({
        id: 'cop-virada',
        severity: 'focus',
        icon: 'savings',
        title: `Destinar sobra da virada (${formatBrlStr(leftover)})`,
        detail: `Após pagar Faculdade, Mãe e Pai, sobram ${formatBrlStr(leftover)} da virada de ${formatYmLabel(referenceMonth)} para aliviar faturas.`,
        because: `Virada ${formatBrlStr(eq.saldoInicial)} − núcleo prioritário ${formatBrlStr(priorityCore)}`,
        ctaLabel: 'Ver distribuição na IA',
        actionKind: 'ai_prompt',
        aiPrompt: `Com a virada de ${formatYmLabel(referenceMonth)} (${formatBrlStr(eq.saldoInicial)}), depois de separar Faculdade + Aluguel/Mãe + Pai (${formatBrlStr(priorityCore)}), sobram ${formatBrlStr(leftover)}. Qual fatura devo amortizar primeiro neste mês e em qual dia?`,
      });
    }
  } else if (bundle.settings.current_balance > 0) {
    insights.push({
      id: 'ins-isolamento',
      tone: 'info',
      title: `Mês limpo: saldo de virada ficou só em ${formatYmLabel(eq.balanceAnchorMonth)}`,
      detail: `Aqui entram apenas Salário (${formatBrlStr(eq.salaryDay15 + eq.salaryDay30)}) + Prêmio (${formatBrlStr(eq.monthlyPremium)}) + extras exclusivos de ${formatYmLabel(referenceMonth)}.`,
      because: `Isolamento estrito de mês ativo (âncora em ${formatYmLabel(eq.balanceAnchorMonth)})`,
    });
  }

  // 2. PicPay d25 -> pagamento planejado d30 (risco estrutural de 5 dias de multa/juros)
  const picpayCard = bundle.creditCards.find((c) => c.slug === 'picpay');
  const picpayInv = picpayCard
    ? bundle.invoices.find((i) => i.card_id === picpayCard.id && i.reference_month === referenceMonth && i.status !== 'paga')
    : null;
  if (picpayCard && picpayInv && picpayCard.planned_pay_day && picpayCard.planned_pay_day > picpayCard.due_day) {
    const gapDays = picpayCard.planned_pay_day - picpayCard.due_day;
    insights.push({
      id: 'ins-picpay-d30',
      tone: 'warning',
      title: `PicPay: vence d${picpayCard.due_day}, pagamento no d${picpayCard.planned_pay_day} (janela de +${gapDays} dias)`,
      detail: `Pagar ${gapDays} dias depois do vencimento é a fonte estrutural de multas/juros. Trocar a data de vencimento no app PicPay para dia 01 ou 05 elimina esse vazamento todo mês.`,
      because: `Vencimento oficial dia ${picpayCard.due_day} vs pagamento viável dia ${picpayCard.planned_pay_day} (${formatBrlStr(picpayInv.amount)})`,
    });
    copilotActions.push({
      id: 'cop-picpay',
      severity: 'urgent',
      icon: 'bolt',
      title: `Otimizar fluxo PicPay (${formatBrlStr(picpayInv.amount)})`,
      detail: `Vence d${picpayCard.due_day}, mas seu caixa fecha no d${picpayCard.planned_pay_day}. Ajustar vencimento para d01/d05 zera multa.`,
      because: `Janela de ${gapDays} dias entre vencimento oficial e 2ª parcela do salário`,
      ctaLabel: 'Montar plano PicPay',
      actionKind: 'ai_prompt',
      aiPrompt: `Minha fatura PicPay de ${formatYmLabel(referenceMonth)} é ${formatBrlStr(picpayInv.amount)}, vence dia ${picpayCard.due_day}, mas só consigo pagar no dia ${picpayCard.planned_pay_day} quando cai o 2º salário (${formatBrlStr(eq.salaryDay30)}). Como evitar multa/juros este mês e qual a melhor nova data de vencimento?`,
    });
  }

  // 3. Dia de maior aperto do caixa no mês
  if (tightestDay !== null && lowestBalance < 0) {
    insights.push({
      id: 'ins-vale',
      tone: 'warning',
      title: `Maior aperto do mês acontece no dia ${String(tightestDay).padStart(2, '0')} (${lowestBalance < 0 ? '−' : ''}${formatBrlStr(Math.abs(lowestBalance))})`,
      detail: `Entre o pagamento dos cartões e a 2ª parcela do salário (dia ${bundle.settings.payday_2 || 30}), o caixa fica descoberto. Segure gastos variáveis até o dia 30.`,
      because: `Simulação cronológica d01→d30 com entradas d${bundle.settings.payday_1 || 15}/d${bundle.settings.payday_2 || 30}`,
    });
  }

  // 4. Cruzamento com Open Finance ao vivo
  if (bundle.pluggyAccounts.length > 0 && eq.balanceAppliedThisMonth) {
    const diff = round2(eq.saldoInicial - openFinanceLiquidTotal);
    if (Math.abs(diff) >= 20) {
      insights.push({
        id: 'ins-openfinance-delta',
        tone: 'info',
        title: `Open Finance hoje: ${formatBrlStr(openFinanceLiquidTotal)} vs. Virada planejada ${formatBrlStr(eq.saldoInicial)}`,
        detail:
          diff > 0
            ? `Faltam entrar ${formatBrlStr(diff)} na conta bancária para bater com sua virada planejada.`
            : `Você já tem ${formatBrlStr(Math.abs(diff))} a mais no banco do que o planejado.`,
        because: `Soma das contas correntes Inter + Nubank + PicPay sincronizadas via Pluggy`,
      });
    }
  }

  // 5. Teto seguro de variáveis + Contagem regressiva Dívida Pai + Meta Óculos (Kimi FININT4)
  const variableSafeCeiling = round2(Math.max(0, eq.saldoReal));
  const activeDebt = bundle.debts.find((d) => !d.is_paid_off && d.paid_installments < d.total_installments);
  const debtRemainingInstallments = activeDebt
    ? Math.max(0, activeDebt.total_installments - activeDebt.paid_installments)
    : 0;
  const debtCountdownText = activeDebt
    ? `Faltam ${debtRemainingInstallments} parcela(s) de ${formatBrlStr(activeDebt.monthly_installment)} — livre em ${formatYmLabel(addMonthsYm(referenceMonth, Math.max(0, debtRemainingInstallments - 1)))}`
    : null;

  const oculosGoal = bundle.goals.find((g) => g.slug === 'meta-oculos') || bundle.goals[0];
  let goalOculosProjectionText: string | null = null;
  if (oculosGoal && !oculosGoal.is_completed) {
    const missing = round2(Math.max(0, oculosGoal.target_amount - oculosGoal.current_amount));
    const monthsWithCut = Math.max(1, Math.ceil(missing / 250));
    goalOculosProjectionText =
      missing <= 0
        ? 'Meta atingida ✓'
        : `Faltam ${formatBrlStr(missing)} · com corte de R$ 250/mês fecha em ~${monthsWithCut} ${monthsWithCut === 1 ? 'mês' : 'meses'}`;
  }

  // 6. Ação Co-pilot para Variáveis / Juros
  copilotActions.push({
    id: 'cop-variaveis',
    severity: variableSafeCeiling <= 50 ? 'urgent' : 'tip',
    icon: 'tune',
    title:
      variableSafeCeiling > 0
        ? `Teto livre de variáveis: ${formatBrlStr(variableSafeCeiling)}`
        : 'Teto de variáveis zerado no mês',
    detail:
      variableSafeCeiling > 0
        ? `Você ainda pode comprometer até ${formatBrlStr(variableSafeCeiling)} em ${formatYmLabel(referenceMonth)} sem fechar no vermelho.`
        : `Déficit de ${formatBrlStr(Math.abs(eq.saldoReal))} no mês — evitar novos gastos variáveis até dia 30.`,
    because: `Saldo Real atual ${formatBrlStr(eq.saldoReal)} já descontando fixos, faturas e dívida`,
    ctaLabel: 'Abrir Entradas & Gastos',
    actionKind: 'open_tab',
    targetTab: 'fluxo',
  });

  if (oculosGoal && !oculosGoal.is_completed) {
    copilotActions.push({
      id: 'cop-juros-oculos',
      severity: 'tip',
      icon: 'auto_awesome',
      title: 'Acelerar Meta Óculos + Plano 2027',
      detail: goalOculosProjectionText || 'Acompanhe seu plano de corte para liberar R$ 250+/mês.',
      because: `Alvo ${formatBrlStr(oculosGoal.target_amount)} · acumulado ${formatBrlStr(oculosGoal.current_amount)}`,
      ctaLabel: 'Simular corte na IA',
      actionKind: 'ai_prompt',
      aiPrompt: `Com meus dados reais de ${formatYmLabel(referenceMonth)} (Saldo Real ${formatBrlStr(eq.saldoReal)}, teto livre ${formatBrlStr(variableSafeCeiling)}), monte um plano prático para eu zerar juros e fechar a Meta Óculos (${formatBrlStr(oculosGoal.target_amount)}) o mais rápido possível.`,
    });
  }

  const headlineVerdict = eq.isNegative
    ? `Aperto no mês (${formatBrlStr(eq.saldoReal)}): priorize cobrir as faturas abertas e segure variáveis até o salário do dia ${bundle.settings.payday_2 || 30}.`
    : tightestDay !== null && lowestBalance < 0
      ? `Mês fecha positivo (${formatBrlStr(eq.saldoReal)}), mas há um vale de caixa no dia ${String(tightestDay).padStart(2, '0')} antes do 2º salário.`
      : `Fluxo equilibrado em ${formatYmLabel(referenceMonth)}: saldo livre de ${formatBrlStr(eq.saldoReal)} com teto seguro de variáveis de ${formatBrlStr(variableSafeCeiling)}.`;

  return {
    referenceMonth,
    events,
    lowestBalance,
    tightestDay,
    openFinanceLiquidTotal,
    variableSafeCeiling,
    debtCountdownText,
    goalOculosProjectionText,
    headlineVerdict,
    copilotActions: copilotActions.slice(0, 3),
    insights,
  };
}

function formatBrlStr(val: number): string {
  const neg = val < 0;
  const formatted = Math.abs(val).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${neg ? '-' : ''}R$ ${formatted}`;
}

/**
 * Radar de vencimentos dos próximos N dias (default 15 dias).
 * Itens vencendo em <= 5 dias ganham isUrgent = true (borda pulsante suave 2.4s).
 */
export function buildDueRadar(
  bundle: FinanceBundle,
  todayIso: string,
  horizonDays = 15,
): DueRadarItem[] {
  const today = parseIsoDateParts(todayIso);
  const items: DueRadarItem[] = [];
  const cardById = new Map(bundle.creditCards.map((c) => [c.id, c]));

  const nextOccurrenceForDay = (day: number): string => {
    const thisMonth = clampDayInMonth(today.year, today.month, day);
    if (diffDaysIso(todayIso, thisMonth) >= -1) return thisMonth;
    const nextYm = addMonthsYm(`${today.year}-${String(today.month).padStart(2, '0')}`, 1);
    const [ny, nm] = nextYm.split('-').map(Number);
    return clampDayInMonth(ny, nm, day);
  };

  // 1. Fixos ativos
  for (const bill of bundle.fixedBills) {
    if (!bill.is_active || bill.amount <= 0) continue;
    const dueDate = nextOccurrenceForDay(bill.due_day);
    const days = diffDaysIso(todayIso, dueDate);
    if (days >= 0 && days <= horizonDays) {
      items.push({
        id: `fixed-${bill.id}`,
        kind: 'fixed',
        title: bill.name,
        subtitle: `Fixo · dia ${bill.due_day}`,
        amount: round2(bill.amount),
        dueDate,
        daysUntilDue: days,
        isUrgent: days <= 5,
        isTomorrowOrToday: days <= 1,
        targetSection: 'fixos',
      });
    }
  }

  // 2. Variáveis comprometidas nos próximos dias
  for (const v of bundle.variableExpenses) {
    if (v.amount <= 0 || !v.committed_date) continue;
    const days = diffDaysIso(todayIso, v.committed_date);
    if (days >= 0 && days <= horizonDays) {
      items.push({
        id: `var-${v.id}`,
        kind: 'variable',
        title: v.name,
        subtitle: 'Variável agendada',
        amount: round2(v.amount),
        dueDate: v.committed_date,
        daysUntilDue: days,
        isUrgent: days <= 5,
        isTomorrowOrToday: days <= 1,
        targetSection: 'variaveis',
      });
    }
  }

  // 3. Faturas não pagas com vencimento dentro do horizonte
  for (const inv of bundle.invoices) {
    if (inv.status === 'paga' || inv.amount <= 0) continue;
    const card = cardById.get(inv.card_id);
    const [y, m] = inv.reference_month.split('-').map(Number);
    const dueDate = inv.due_date || clampDayInMonth(y || today.year, m || today.month, card?.due_day || 25);
    const days = diffDaysIso(todayIso, dueDate);
    if (days >= 0 && days <= horizonDays) {
      items.push({
        id: `inv-${inv.id}`,
        kind: 'invoice',
        title: `Fatura ${card?.name || 'Cartão'}`,
        subtitle: `${inv.status === 'fechada' ? 'Fechada' : 'Aberta'} · ${formatYmLabel(inv.reference_month)}`,
        amount: round2(inv.amount),
        dueDate,
        daysUntilDue: days,
        isUrgent: days <= 5,
        isTomorrowOrToday: days <= 1,
        accentColor: card?.brand_color,
        targetSection: 'cartoes',
      });
    }
  }

  // 4. Parcelas de dívidas ativas
  for (const debt of bundle.debts) {
    if (debt.is_paid_off || debt.monthly_installment <= 0 || debt.paid_installments >= debt.total_installments) {
      continue;
    }
    const dueDate = nextOccurrenceForDay(debt.due_day);
    const days = diffDaysIso(todayIso, dueDate);
    if (days >= 0 && days <= horizonDays) {
      items.push({
        id: `debt-${debt.id}`,
        kind: 'debt',
        title: debt.name,
        subtitle: `Parcela ${debt.paid_installments + 1}/${debt.total_installments}`,
        amount: round2(debt.monthly_installment),
        dueDate,
        daysUntilDue: days,
        isUrgent: days <= 5,
        isTomorrowOrToday: days <= 1,
        targetSection: 'dividas',
      });
    }
  }

  return items.sort((a, b) => a.daysUntilDue - b.daysUntilDue || b.amount - a.amount);
}

/**
 * Calcula a barra de ciclo do cartão (fechamento -> vencimento) e posição de "hoje".
 */
export function computeInvoiceCycleProgress(
  closingDay: number,
  dueDay: number,
  referenceMonth: string,
  todayIso: string,
): { closingDate: string; dueDate: string; progressPct: number; phase: 'antes_fechamento' | 'entre_fechamento_vencimento' | 'vencida' } {
  const [y, m] = referenceMonth.split('-').map(Number);
  const dueDate = clampDayInMonth(y, m, dueDay);
  let closingDate: string;
  if (closingDay < dueDay) {
    closingDate = clampDayInMonth(y, m, closingDay);
  } else {
    const prev = addMonthsYm(referenceMonth, -1);
    const [py, pm] = prev.split('-').map(Number);
    closingDate = clampDayInMonth(py, pm, closingDay);
  }

  const cycleStart = addMonthsYm(closingDate.slice(0, 7), -1) + closingDate.slice(7);
  const totalSpan = Math.max(1, diffDaysIso(cycleStart, dueDate));
  const elapsed = diffDaysIso(cycleStart, todayIso);
  const progressPct = Math.max(0, Math.min(100, Math.round((elapsed / totalSpan) * 100)));

  const daysToClose = diffDaysIso(todayIso, closingDate);
  const daysToDue = diffDaysIso(todayIso, dueDate);
  const phase =
    daysToDue < 0
      ? 'vencida'
      : daysToClose <= 0
        ? 'entre_fechamento_vencimento'
        : 'antes_fechamento';

  return { closingDate, dueDate, progressPct, phase };
}

/**
 * Projeção do Plano "Zerar dívidas 2027":
 * Responde: mantendo comprometimento mensal de R$ X/mês a partir do mês de início,
 * em qual mês a soma (faturas em aberto + saldo devedor das dívidas) chega a zero?
 */
export function computePlan2027Projection(bundle: FinanceBundle): Plan2027Projection {
  const totalOpenInvoices = round2(
    bundle.invoices
      .filter((i) => i.status !== 'paga')
      .reduce((acc, i) => acc + (Number(i.amount) || 0), 0),
  );

  const totalRemainingDebts = round2(
    bundle.debts
      .filter((d) => !d.is_paid_off)
      .reduce((acc, d) => {
        const paidVal = d.paid_installments * d.monthly_installment;
        return acc + Math.max(0, d.total_amount - paidVal);
      }, 0),
  );

  const totalDebtLoad = round2(totalOpenInvoices + totalRemainingDebts);
  const monthlyCommitment = round2(bundle.settings.plan_2027_monthly_commitment);
  const startMonth = /^\d{4}-\d{2}$/.test(bundle.settings.plan_2027_start_month || '')
    ? bundle.settings.plan_2027_start_month
    : '2027-01';

  if (totalDebtLoad <= 0) {
    return {
      totalOpenInvoices: 0,
      totalRemainingDebts: 0,
      totalDebtLoad: 0,
      monthlyCommitment,
      startMonth,
      monthsToZero: 0,
      estimatedZeroMonth: startMonth,
      timeline: [{ month: startMonth, remaining: 0 }],
    };
  }

  if (monthlyCommitment <= 0) {
    return {
      totalOpenInvoices,
      totalRemainingDebts,
      totalDebtLoad,
      monthlyCommitment,
      startMonth,
      monthsToZero: null,
      estimatedZeroMonth: null,
      timeline: [{ month: startMonth, remaining: totalDebtLoad }],
    };
  }

  const timeline: Array<{ month: string; remaining: number }> = [];
  let remaining = totalDebtLoad;
  let step = 0;
  while (remaining > 0 && step < 36) {
    remaining = round2(Math.max(0, remaining - monthlyCommitment));
    timeline.push({ month: addMonthsYm(startMonth, step), remaining });
    step += 1;
  }

  const reachedZero = remaining <= 0;
  return {
    totalOpenInvoices,
    totalRemainingDebts,
    totalDebtLoad,
    monthlyCommitment,
    startMonth,
    monthsToZero: reachedZero ? step : null,
    estimatedZeroMonth: reachedZero ? addMonthsYm(startMonth, step - 1) : null,
    timeline,
  };
}

/**
 * Parser robusto de valores monetários BR e US:
 * Aceita "R$ 1.234,56", "1.234,56", "1234,56", "1234.56", "309", etc.
 */
export function parseBrazilianMoney(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0 ? round2(raw) : null;
  }
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.replace(/R\$/gi, '').replace(/\s+/g, '').trim();
  if (!cleaned) return null;

  // Format BR with thousands dot + decimal comma: 1.234,56 or 12.345,67
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(cleaned)) {
    const n = Number(cleaned.replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(n) ? round2(n) : null;
  }
  // Format BR decimal comma without thousands dot: 547,86
  if (/^\d+,\d{1,2}$/.test(cleaned)) {
    const n = Number(cleaned.replace(',', '.'));
    return Number.isFinite(n) ? round2(n) : null;
  }
  // Format US with thousands comma + decimal dot: 1,234.56
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(cleaned)) {
    const n = Number(cleaned.replace(/,/g, ''));
    return Number.isFinite(n) ? round2(n) : null;
  }
  // Plain decimal dot or integer: 1234.56 or 309
  if (/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    const n = Number(cleaned);
    return Number.isFinite(n) ? round2(n) : null;
  }
  return null;
}

/**
 * Extração determinística de apoio (fallback e cross-check do LLM).
 * Prioriza "total da fatura" / "valor total" sobre "total de parcelas".
 */
export function extractFinancialCandidateFromText(
  text: string,
  fileName = 'documento',
): ExtractedFinanceDocument {
  const low = `${fileName}\n${text}`.toLowerCase();

  let matchedCardSlug: string | null = null;
  let issuerName = fileName.replace(/\.[^.]+$/, '').slice(0, 40) || 'Documento financeiro';
  if (/nubank|nu pagamentos/.test(low)) {
    matchedCardSlug = 'nubank';
    issuerName = 'Nubank';
  } else if (/banco inter|\binter\b/.test(low)) {
    matchedCardSlug = 'inter';
    issuerName = 'Banco Inter';
  } else if (/picpay/.test(low)) {
    matchedCardSlug = 'picpay';
    issuerName = 'PicPay';
  } else if (/cruzeiro do sul|unicid|mensalidade|faculdade/.test(low)) {
    issuerName = 'Faculdade (ADM)';
  }

  // Prioritize explicit invoice total lines, deliberately skipping "total de parcelas"
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let amount: number | null = null;
  let amountConfidence = 0.5;

  const priorityPatterns = [
    /total\s+da\s+fatura[^\d]{0,20}(?:r\$\s*)?([\d.,]+)/i,
    /valor\s+(?:total\s+)?(?:da\s+fatura|do\s+documento|a\s+pagar)[^\d]{0,20}(?:r\$\s*)?([\d.,]+)/i,
    /total\s+a\s+pagar[^\d]{0,20}(?:r\$\s*)?([\d.,]+)/i,
  ];

  for (const pat of priorityPatterns) {
    for (const line of lines) {
      if (/parcela|parcelamento|m[ií]nimo/i.test(line)) continue;
      const m = line.match(pat);
      if (m?.[1]) {
        const parsed = parseBrazilianMoney(m[1]);
        if (parsed !== null && parsed > 0) {
          amount = parsed;
          amountConfidence = 0.9;
          break;
        }
      }
    }
    if (amount !== null) break;
  }

  if (amount === null) {
    const fallbackMatch = text.match(/R\$\s*([\d.,]+)/i);
    if (fallbackMatch?.[1]) {
      amount = parseBrazilianMoney(fallbackMatch[1]);
      amountConfidence = 0.6;
    }
  }

  // Due date extraction (DD/MM/YYYY)
  let dueDate: string | null = null;
  const dueLine = lines.find((l) => /vencimento|vence\s+em|data\s+de\s+venc/i.test(l)) || text;
  const brDate = dueLine.match(/(\d{2})\/(\d{2})\/(20\d{2})/);
  if (brDate) {
    dueDate = `${brDate[3]}-${brDate[2]}-${brDate[1]}`;
  }

  const referenceMonth = dueDate ? dueDate.slice(0, 7) : null;
  const isCardDoc = Boolean(matchedCardSlug) || /fatura|cart[aã]o\s+de\s+cr[eé]dito/i.test(low);
  const documentType: ExtractedFinanceDocument['documentType'] = isCardDoc
    ? 'fatura_cartao'
    : /boleto|mensalidade|internet|aluguel/i.test(low)
      ? 'conta_fixa'
      : 'gasto_variavel';

  const needsReviewFields: string[] = [];
  if (amount === null || amountConfidence < 0.75) needsReviewFields.push('amount');
  if (!dueDate) needsReviewFields.push('dueDate');
  if (!matchedCardSlug && documentType === 'fatura_cartao') needsReviewFields.push('issuerName');

  const confidence =
    amount !== null && dueDate
      ? Math.min(0.95, amountConfidence)
      : amount !== null
        ? 0.65
        : 0.35;

  return {
    documentType,
    issuerName,
    matchedCardSlug,
    amount,
    dueDate,
    referenceMonth,
    confidence,
    needsReviewFields,
    summary: `Extraído de ${fileName}: ${issuerName}${amount !== null ? ` · R$ ${amount.toFixed(2)}` : ''}${dueDate ? ` · vencimento ${dueDate}` : ''}`,
    lineItems: [],
  };
}

/**
 * Monta o DIFF de prévia comparando a extração da IA com o estado real no Supabase.
 * Nunca escreve no banco — retorna exatamente o que será criado ou atualizado (antes -> depois).
 */
export function buildUploadDiffPreview(
  extracted: ExtractedFinanceDocument,
  bundle: FinanceBundle,
): UploadDiffPreview {
  const refMonth =
    extracted.referenceMonth ||
    (extracted.dueDate ? extracted.dueDate.slice(0, 7) : new Date().toISOString().slice(0, 7));

  if (extracted.documentType === 'fatura_cartao' || extracted.matchedCardSlug) {
    const slug = (extracted.matchedCardSlug || '').toLowerCase();
    const card =
      bundle.creditCards.find((c) => c.slug.toLowerCase() === slug) ||
      bundle.creditCards.find((c) =>
        extracted.issuerName.toLowerCase().includes(c.name.toLowerCase()) ||
        c.name.toLowerCase().includes(extracted.issuerName.toLowerCase()),
      );

    if (card) {
      const existingInv = bundle.invoices.find(
        (i) => i.card_id === card.id && i.reference_month === refMonth,
      );
      return {
        operation: existingInv ? 'update_invoice' : 'create_invoice',
        targetLabel: `Fatura ${card.name} (${formatYmLabel(refMonth)})`,
        targetId: existingInv?.id || null,
        cardId: card.id,
        referenceMonth: refMonth,
        dueDate: extracted.dueDate || existingInv?.due_date || null,
        issuerName: card.name,
        previousAmount: existingInv ? round2(existingInv.amount) : null,
        nextAmount: extracted.amount,
        confidence: extracted.confidence,
        needsReview: extracted.confidence < 0.75 || extracted.needsReviewFields.length > 0,
        needsReviewFields: extracted.needsReviewFields,
        summary: extracted.summary,
        lineItems: extracted.lineItems,
      };
    }
  }

  if (extracted.documentType === 'conta_fixa') {
    const existingFixed = bundle.fixedBills.find(
      (b) =>
        b.name.toLowerCase().includes(extracted.issuerName.toLowerCase()) ||
        extracted.issuerName.toLowerCase().includes(b.name.toLowerCase().split(' ')[0]),
    );
    if (existingFixed) {
      return {
        operation: 'update_fixed',
        targetLabel: `Conta fixa · ${existingFixed.name}`,
        targetId: existingFixed.id,
        cardId: null,
        referenceMonth: refMonth,
        dueDate: extracted.dueDate,
        issuerName: existingFixed.name,
        previousAmount: round2(existingFixed.amount),
        nextAmount: extracted.amount,
        confidence: extracted.confidence,
        needsReview: extracted.confidence < 0.75 || extracted.needsReviewFields.length > 0,
        needsReviewFields: extracted.needsReviewFields,
        summary: extracted.summary,
        lineItems: extracted.lineItems,
      };
    }
  }

  return {
    operation: 'create_variable',
    targetLabel: `Novo gasto variável · ${extracted.issuerName}`,
    targetId: null,
    cardId: null,
    referenceMonth: refMonth,
    dueDate: extracted.dueDate || new Date().toISOString().slice(0, 10),
    issuerName: extracted.issuerName,
    previousAmount: null,
    nextAmount: extracted.amount,
    confidence: extracted.confidence,
    needsReview: extracted.confidence < 0.75 || extracted.needsReviewFields.length > 0,
    needsReviewFields: extracted.needsReviewFields,
    summary: extracted.summary,
    lineItems: extracted.lineItems,
  };
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const cols: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cols.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur.trim());
  return cols;
}

function parseFlexibleDate(raw: string): string | null {
  const s = raw.trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const br = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  return null;
}

/**
 * Parser determinístico de faturas e extratos bancários brasileiros em CSV
 * (suporta Nubank `,`, Inter/PicPay `;`, BOM UTF-8, valores BR e US, e ignora linhas de pagamento recebido).
 */
export function parseBrazilianBankCsv(csvText: string, fileName: string): ExtractedFinanceDocument {
  const cleanText = csvText.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const lines = cleanText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const lowerAll = `${fileName} ${lines.slice(0, 10).join(' ')}`.toLowerCase();
  const matchedCardSlug = lowerAll.includes('nubank')
    ? 'nubank'
    : lowerAll.includes('inter')
      ? 'inter'
      : lowerAll.includes('picpay') || lowerAll.includes('pic pay')
        ? 'picpay'
        : null;

  const issuerName =
    matchedCardSlug === 'nubank'
      ? 'Nubank'
      : matchedCardSlug === 'inter'
        ? 'Banco Inter'
        : matchedCardSlug === 'picpay'
          ? 'PicPay'
          : fileName.replace(/\.csv$/i, '').slice(0, 60) || 'Fatura CSV';

  if (lines.length < 2) {
    return {
      documentType: matchedCardSlug ? 'fatura_cartao' : 'gasto_variavel',
      issuerName,
      matchedCardSlug,
      amount: null,
      dueDate: null,
      referenceMonth: null,
      confidence: 0.3,
      needsReviewFields: ['amount', 'dueDate'],
      summary: 'Arquivo CSV sem linhas suficientes para leitura automática.',
      lineItems: [],
    };
  }

  // Detect delimiter from header/data lines
  const sampleLine = lines.find((l) => l.includes(';') || l.includes(',')) || lines[0];
  const semiCount = (sampleLine.match(/;/g) || []).length;
  const commaCount = (sampleLine.match(/,/g) || []).length;
  const delimiter = semiCount >= commaCount && semiCount > 0 ? ';' : ',';

  // Find header row (banks like Inter often put metadata lines before the actual CSV table header)
  let headerIdx = 0;
  for (let i = 0; i < Math.min(12, lines.length); i += 1) {
    const low = lines[i].toLowerCase();
    if (
      (low.includes('data') || low.includes('date')) &&
      (low.includes('valor') || low.includes('amount') || low.includes('title') || low.includes('lançamento') || low.includes('descri'))
    ) {
      headerIdx = i;
      break;
    }
  }

  const headers = splitCsvLine(lines[headerIdx], delimiter).map((h) => h.toLowerCase());
  const dateCol = headers.findIndex((h) => /data|date/.test(h));
  const valCol = headers.findIndex((h) => /valor|amount|pre[çc]o|total/.test(h));
  const descCol = headers.findIndex((h) => /title|descri|lan[çc]amento|hist[oó]rico|estabelecimento|memo/.test(h));

  const parsedItems: Array<{ description: string; amount: number; date?: string }> = [];
  const IGNORE_RE = /pagamento\s+(recebido|de\s+fatura|efetuado)|cr[eé]dito\s+de\s+fatura|estorno/i;
  let totalCharges = 0;
  let latestDate: string | null = null;
  let skippedPayments = 0;

  for (let i = headerIdx + 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i], delimiter);
    if (cols.length < 2) continue;

    const rawDate = dateCol >= 0 ? cols[dateCol] || '' : cols[0] || '';
    const dateIso = parseFlexibleDate(rawDate);
    const rawDesc =
      descCol >= 0
        ? cols[descCol] || ''
        : cols.find((c, idx) => idx !== dateCol && idx !== valCol && c.length > 1) || 'Lançamento CSV';

    const rawVal = valCol >= 0 ? cols[valCol] || '' : cols[cols.length - 1] || '';
    const isExplicitNegative = rawVal.trim().startsWith('-') || rawVal.includes('-R$');
    const numericVal = parseBrazilianMoney(rawVal);

    if (numericVal === null || numericVal <= 0) continue;
    if (IGNORE_RE.test(rawDesc)) {
      skippedPayments += 1;
      continue;
    }
    // Em CSV de fatura do Nubank, pagamentos/estornos vêm com sinal negativo enquanto compras são positivas
    if (matchedCardSlug === 'nubank' && isExplicitNegative) {
      skippedPayments += 1;
      continue;
    }

    totalCharges = round2(totalCharges + numericVal);
    if (dateIso && (!latestDate || dateIso > latestDate)) {
      latestDate = dateIso;
    }
    parsedItems.push({
      description: rawDesc.slice(0, 90),
      amount: round2(numericVal),
      date: dateIso || undefined,
    });
  }

  // Detect month from filename (e.g., Nubank_2027-01-20.csv) or latest transaction date
  const fileMonthMatch = fileName.match(/(20\d{2})[-_](\d{2})/);
  const referenceMonth = fileMonthMatch
    ? `${fileMonthMatch[1]}-${fileMonthMatch[2]}`
    : latestDate
      ? latestDate.slice(0, 7)
      : null;

  const fileDateMatch = fileName.match(/(20\d{2})[-_](\d{2})[-_](\d{2})/);
  const dueDate = fileDateMatch ? `${fileDateMatch[1]}-${fileDateMatch[2]}-${fileDateMatch[3]}` : latestDate;

  const needsReviewFields: string[] = [];
  if (totalCharges <= 0) needsReviewFields.push('amount');
  if (!dueDate) needsReviewFields.push('dueDate');

  return {
    documentType: matchedCardSlug || parsedItems.length >= 3 ? 'fatura_cartao' : 'gasto_variavel',
    issuerName,
    matchedCardSlug,
    amount: totalCharges > 0 ? totalCharges : null,
    dueDate,
    referenceMonth,
    confidence: totalCharges > 0 ? 0.92 : 0.35,
    needsReviewFields,
    summary:
      totalCharges > 0
        ? `CSV ${issuerName} lido com precisão: ${parsedItems.length} lançamento(s) somando R$ ${totalCharges.toFixed(2).replace('.', ',')}${skippedPayments > 0 ? ` (${skippedPayments} pagamento(s)/estorno(s) ignorado(s))` : ''}.`
        : 'Não foi possível localizar coluna de valores no CSV.',
    lineItems: parsedItems.sort((a, b) => b.amount - a.amount).slice(0, 8),
  };
}
