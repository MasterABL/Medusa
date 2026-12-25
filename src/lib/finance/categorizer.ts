import type { FinanceBundle, FinancePluggyTransaction } from './types';

export interface SpendingCategorySummary {
  id: string;
  label: string;
  color: string;
  icon: string;
  total: number;
  count: number;
  pct: number;
  topItems: Array<{ description: string; amount: number; date: string }>;
}

export interface RecurringSubscriptionItem {
  merchant: string;
  estimatedMonthly: number;
  occurrences: number;
  lastDate: string;
}

export interface SmartFinanceAdvice {
  id: string;
  severity: 'urgent' | 'warning' | 'tip';
  title: string;
  detail: string;
  impactBrl?: number;
  highlightTarget?: 'finance-cards' | 'finance-fixed' | 'finance-variables' | 'finance-pluggy';
}

export interface SpendingIntelligenceReport {
  totalConsumed: number;
  excludedInternalCount: number;
  interestAndFeesTotal: number;
  categories: SpendingCategorySummary[];
  subscriptions: RecurringSubscriptionItem[];
  advices: SmartFinanceAdvice[];
}

const CATEGORY_META: Record<string, { label: string; color: string; icon: string }> = {
  alimentacao: { label: 'Alimentação & Delivery', color: '#F2CFA0', icon: 'restaurant' },
  transporte: { label: 'Transporte (99/Uber)', color: '#9ACBF5', icon: 'directions_car' },
  assinaturas: { label: 'Assinaturas & Streaming', color: '#C6B7F5', icon: 'subscriptions' },
  educacao: { label: 'Educação & Faculdade', color: '#94DFC8', icon: 'school' },
  compras: { label: 'Compras & Varejo', color: '#F3B3C2', icon: 'shopping_bag' },
  juros_multas: { label: 'Juros, Multas & Taxas', color: '#F0A8A8', icon: 'warning' },
  saude: { label: 'Saúde & Farmácia', color: '#A8E0BC', icon: 'medical_services' },
  lazer: { label: 'Lazer & Games', color: '#AEB8F5', icon: 'sports_esports' },
  outros: { label: 'Outros gastos', color: '#B8C5CE', icon: 'category' },
};

const INTERNAL_OR_NON_CONSUMPTION_RE =
  /same person|transfer|credit card payment|pagamento de fatura|pagamento recebido|pagamento on line|encerramento de d[ií]vida|pix recebido|sal[aá]rio|estorno|resgate|aplica[çc][aã]o/i;

export function isInternalOrNonConsumptionTx(tx: FinancePluggyTransaction): boolean {
  const cat = String(tx.category || '').toLowerCase();
  const desc = String(tx.description || '').toLowerCase();
  if (tx.tx_type === 'CREDIT' && tx.amount > 0) return true;
  if (INTERNAL_OR_NON_CONSUMPTION_RE.test(cat) || INTERNAL_OR_NON_CONSUMPTION_RE.test(desc)) {
    return true;
  }
  return false;
}

export function classifyTransactionCategory(description: string, pluggyCategory?: string | null): string {
  const text = `${description} ${pluggyCategory || ''}`.toLowerCase();

  if (/juros|multa|encargo|iof|interest|late payment|overdraft|atraso/.test(text)) return 'juros_multas';
  if (/amazon prime|hbomax|helphbomax|netflix|spotify|disney|ifood club|youtube|icloud|google one|digital services|assinatura/.test(text)) {
    return 'assinaturas';
  }
  if (/ifood|ifd |rappi|food delivery|restaurante|lanchonete|padaria|eating out|supermercado|mercado|groceries|atacad|assai|carrefour|pizza|burger/.test(text)) {
    return 'alimentacao';
  }
  if (/\b99\b|uber|taxi|ride-hailing|transporte|bilhete|estacionamento|combust|posto /.test(text)) {
    return 'transporte';
  }
  if (/cruzeiro|unicid|faculdade|university|udemy|curso|alura|livraria|bookstore/.test(text)) {
    return 'educacao';
  }
  if (/farmacia|drogaria|droga |medico|clinica|exame|laboratorio|saude|otica|oculos/.test(text)) {
    return 'saude';
  }
  if (/steam|playstation|xbox|roblox|gaming|cinema|ingresso|spotify|show/.test(text)) {
    return 'lazer';
  }
  if (/mercado livre|mercadolivre|shopee|amazon|shein|magalu|americanas|shopping|loja|varejo/.test(text)) {
    return 'compras';
  }
  return 'outros';
}

function normalizeMerchantKey(desc: string): string {
  return desc
    .toLowerCase()
    .replace(/\d+\/\d+/g, '') // strip installment 11/12
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);
}

/**
 * Motor automático de inteligência de gastos sobre transações Pluggy + Variáveis manuais.
 * Exclui transferências internas e pagamento de fatura para refletir 100% consumo real.
 */
export function buildSpendingIntelligence(bundle: FinanceBundle): SpendingIntelligenceReport {
  const buckets = new Map<string, { total: number; count: number; items: Array<{ description: string; amount: number; date: string }> }>();
  const merchantGroups = new Map<string, { display: string; amounts: number[]; dates: string[] }>();
  let excludedInternalCount = 0;

  const ingest = (description: string, amount: number, date: string, pluggyCategory?: string | null) => {
    const abs = Math.abs(Number(amount) || 0);
    if (abs <= 0) return;
    const catId = classifyTransactionCategory(description, pluggyCategory);
    const b = buckets.get(catId) || { total: 0, count: 0, items: [] };
    b.total = Math.round((b.total + abs) * 100) / 100;
    b.count += 1;
    b.items.push({ description, amount: abs, date });
    buckets.set(catId, b);

    const mKey = normalizeMerchantKey(description);
    if (mKey.length >= 4) {
      const mg = merchantGroups.get(mKey) || { display: description.replace(/\s*\d+\/\d+\s*/g, '').trim(), amounts: [], dates: [] };
      mg.amounts.push(abs);
      mg.dates.push(date);
      merchantGroups.set(mKey, mg);
    }
  };

  for (const tx of bundle.pluggyTransactions) {
    if (isInternalOrNonConsumptionTx(tx)) {
      excludedInternalCount += 1;
      continue;
    }
    ingest(tx.description, tx.amount, tx.tx_date, tx.category);
  }

  for (const v of bundle.variableExpenses) {
    ingest(v.name, v.amount, v.committed_date, v.category);
  }

  const totalConsumed = Math.round(Array.from(buckets.values()).reduce((s, b) => s + b.total, 0) * 100) / 100;

  const categories: SpendingCategorySummary[] = Array.from(buckets.entries())
    .map(([id, b]) => {
      const meta = CATEGORY_META[id] || CATEGORY_META.outros;
      return {
        id,
        label: meta.label,
        color: meta.color,
        icon: meta.icon,
        total: b.total,
        count: b.count,
        pct: totalConsumed > 0 ? Math.round((b.total / totalConsumed) * 1000) / 10 : 0,
        topItems: b.items.sort((a, c) => c.amount - a.amount).slice(0, 4),
      };
    })
    .sort((a, b) => b.total - a.total);

  // Detect recurring subscriptions (2+ occurrences of similar amount or known subscription merchants)
  const subscriptions: RecurringSubscriptionItem[] = [];
  for (const [, mg] of Array.from(merchantGroups.entries())) {
    const isKnownSub = /prime|hbomax|helphbomax|netflix|spotify|ifood club|disney|icloud|youtube/i.test(mg.display);
    if (mg.amounts.length >= 2 || isKnownSub) {
      const avg = Math.round((mg.amounts.reduce((a, b) => a + b, 0) / mg.amounts.length) * 100) / 100;
      if (avg > 0 && avg <= 250) {
        subscriptions.push({
          merchant: mg.display.slice(0, 36),
          estimatedMonthly: avg,
          occurrences: mg.amounts.length,
          lastDate: mg.dates.sort().slice(-1)[0] || '',
        });
      }
    }
  }
  subscriptions.sort((a, b) => b.estimatedMonthly - a.estimatedMonthly);

  const interestAndFeesTotal = buckets.get('juros_multas')?.total || 0;
  const foodTotal = buckets.get('alimentacao')?.total || 0;
  const transportTotal = buckets.get('transporte')?.total || 0;
  const subsTotal = buckets.get('assinaturas')?.total || 0;
  const monthlySalary = (bundle.settings.salary_day_15 || 0) + (bundle.settings.salary_day_30 || 0);

  const advices: SmartFinanceAdvice[] = [];

  if (interestAndFeesTotal >= 15) {
    advices.push({
      id: 'adv-juros',
      severity: 'urgent',
      title: `Vazamento detectado: R$ ${interestAndFeesTotal.toFixed(2).replace('.', ',')} em juros e multas`,
      detail:
        'Suas transações mostram encargos por atraso/juros. Pagar a fatura 1 dia antes do vencimento elimina 100% desse custo e acelera a meta dos óculos.',
      impactBrl: interestAndFeesTotal,
      highlightTarget: 'finance-cards',
    });
  }

  if (foodTotal + transportTotal >= 250) {
    const combined = Math.round((foodTotal + transportTotal) * 100) / 100;
    const pctSal = monthlySalary > 0 ? Math.round((combined / monthlySalary) * 100) : 0;
    advices.push({
      id: 'adv-delivery-transporte',
      severity: 'warning',
      title: `Delivery + Transporte somam R$ ${combined.toFixed(2).replace('.', ',')} (${pctSal}% do salário)`,
      detail:
        'Reduzir 30% em iFood e 99/Uber já libera cerca de R$ ' +
        Math.round(combined * 0.3) +
        ' por mês para o plano Zerar Dívidas 2027.',
      impactBrl: Math.round(combined * 0.3),
      highlightTarget: 'finance-variables',
    });
  }

  if (subscriptions.length >= 2 || subsTotal >= 40) {
    advices.push({
      id: 'adv-assinaturas',
      severity: 'tip',
      title: `${subscriptions.length} cobrança(s) recorrente(s) detectada(s)`,
      detail: `Serviços como ${subscriptions
        .slice(0, 3)
        .map((s) => s.merchant)
        .join(', ')} aparecem repetidamente. Pausar 1 ou 2 durante Jan–Mar alivia o aperto das faturas.`,
      impactBrl: subsTotal,
      highlightTarget: 'finance-fixed',
    });
  }

  if (advices.length === 0 && totalConsumed > 0) {
    advices.push({
      id: 'adv-ok',
      severity: 'tip',
      title: 'Consumo sob controle nos lançamentos analisados',
      detail: 'Continue acompanhando o Radar de Vencimentos para manter zero juros e acelerar sua reserva 2027.',
    });
  }

  return {
    totalConsumed,
    excludedInternalCount,
    interestAndFeesTotal,
    categories,
    subscriptions: subscriptions.slice(0, 6),
    advices,
  };
}
