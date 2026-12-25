import type {
  DueRadarItem,
  ExtractedFinanceDocument,
  FinanceBundle,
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
  const includeInitial = bundle.settings.include_current_balance_in_equation !== false;
  const saldoInicial = includeInitial ? round2(bundle.settings.current_balance) : 0;
  const salaryDay15 = round2(bundle.settings.salary_day_15);
  const salaryDay30 = round2(bundle.settings.salary_day_30);
  const entradasExtras = round2(
    (bundle.extraIncomes || [])
      .filter((e) => e.reference_month === referenceMonth || e.received_date.startsWith(referenceMonth))
      .reduce((acc, e) => acc + (Number(e.amount) || 0), 0),
  );
  const entradas = round2(saldoInicial + salaryDay15 + salaryDay30 + entradasExtras);

  const fixos = round2(
    bundle.fixedBills
      .filter((b) => b.is_active)
      .reduce((acc, b) => acc + (Number(b.amount) || 0), 0),
  );

  const variaveis = round2(
    bundle.variableExpenses
      .filter((v) => v.reference_month === referenceMonth || v.committed_date.startsWith(referenceMonth))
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
