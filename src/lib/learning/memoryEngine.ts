/**
 * Medusa Memory & Adaptive Learning Engine.
 *
 * Regras obrigatórias:
 * - Preferência EXPLICITAMENTE confirmada pelo proprietário NUNCA pode ser sobrescrita por inferência.
 * - Suporta recuperação contextual, deduplicação, expiração, revisão, correção e esquecimento.
 * - Evita reapresentar recomendações rejeitadas sem justificativa relevante (ex.: urgência crítica).
 * - NUNCA armazena dados financeiros/médicos/PII (CPF, cartão, senha, laudo) na memória de preferências.
 */

export type MemorySourceKind = 'explicit' | 'inferred';
export type MemoryDomain = 'hoje' | 'agenda' | 'educacao' | 'financas' | 'corpo' | 'email' | 'rotina' | 'global';

export interface MemoryEntry {
  id: string;
  key: string;
  domain: MemoryDomain;
  context: string;
  value: string;
  source: MemorySourceKind;
  confidence: number; // 0..1 (explicit = 1.0)
  createdAtIso: string;
  updatedAtIso: string;
  expiresAtIso: string | null;
  replacedEntryId: string | null;
  originNote?: string;
}

export interface RejectedSuggestionRecord {
  recommendationId: string;
  category: string;
  rejectedAtIso: string;
  suppressUntilIso: string;
  reason?: string;
}

const SENSITIVE_MEMORY_RE =
  /(\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b|\b(?:\d[ -]*?){13,19}\b|senha|password|token|bearer\s+|r\$\s*\d|exame.*resultado|laudo.*cl[íi]nico)/i;

export function containsSensitiveDataForMemory(text: string): boolean {
  return SENSITIVE_MEMORY_RE.test(String(text || ''));
}

export interface UpsertMemoryInput {
  key: string;
  domain: MemoryDomain;
  context: string;
  value: string;
  source: MemorySourceKind;
  confidence?: number;
  ttlDays?: number | null;
  originNote?: string;
  now?: Date;
}

export interface UpsertMemoryResult {
  entries: MemoryEntry[];
  applied: boolean;
  blockedReason?: 'sensitive_data_blocked' | 'explicit_preference_protected';
  entry?: MemoryEntry;
}

/**
 * Insere ou atualiza uma entrada de memória com deduplicação por (domain + key).
 * Protege preferências explícitas contra sobrescrita por inferências automáticas.
 */
export function upsertMemoryEntry(
  current: MemoryEntry[],
  input: UpsertMemoryInput,
): UpsertMemoryResult {
  const now = input.now ?? new Date();
  const nowIso = now.toISOString();
  const combined = `${input.key} ${input.context} ${input.value} ${input.originNote || ''}`;

  if (containsSensitiveDataForMemory(combined)) {
    return { entries: current, applied: false, blockedReason: 'sensitive_data_blocked' };
  }

  const normalizedKey = input.key.trim().toLowerCase();
  const existing = current.find(
    (e) => e.domain === input.domain && e.key.toLowerCase() === normalizedKey,
  );

  // REGRA DE OURO: inferência NUNCA sobrescreve preferência explícita!
  if (existing && existing.source === 'explicit' && input.source === 'inferred') {
    return { entries: current, applied: false, blockedReason: 'explicit_preference_protected' };
  }

  const expiresAtIso =
    typeof input.ttlDays === 'number' && input.ttlDays > 0
      ? new Date(now.getTime() + input.ttlDays * 86_400_000).toISOString()
      : null;

  const nextEntry: MemoryEntry = {
    id: `mem-${input.domain}-${normalizedKey}-${now.getTime()}`,
    key: normalizedKey,
    domain: input.domain,
    context: input.context.trim().slice(0, 120),
    value: input.value.trim().slice(0, 240),
    source: input.source,
    confidence: input.source === 'explicit' ? 1 : Math.max(0.1, Math.min(0.95, input.confidence ?? 0.6)),
    createdAtIso: existing ? existing.createdAtIso : nowIso,
    updatedAtIso: nowIso,
    expiresAtIso,
    replacedEntryId: existing ? existing.id : null,
    originNote: input.originNote?.slice(0, 140),
  };

  const filtered = current.filter(
    (e) => !(e.domain === input.domain && e.key.toLowerCase() === normalizedKey),
  );
  return { entries: [nextEntry, ...filtered], applied: true, entry: nextEntry };
}

export function pruneExpiredMemory(entries: MemoryEntry[], now = new Date()): MemoryEntry[] {
  const nowMs = now.getTime();
  return entries.filter((e) => !e.expiresAtIso || Date.parse(e.expiresAtIso) > nowMs);
}

export function forgetMemoryEntry(entries: MemoryEntry[], domain: MemoryDomain, key: string): MemoryEntry[] {
  const norm = key.trim().toLowerCase();
  return entries.filter((e) => !(e.domain === domain && e.key.toLowerCase() === norm));
}

export function queryContextualMemory(
  entries: MemoryEntry[],
  domain: MemoryDomain,
  now = new Date(),
): MemoryEntry[] {
  return pruneExpiredMemory(entries, now)
    .filter((e) => e.domain === domain || e.domain === 'global')
    .sort((a, b) => {
      if (a.source !== b.source) return a.source === 'explicit' ? -1 : 1;
      return b.confidence - a.confidence;
    });
}

/**
 * Evita reapresentar recomendações rejeitadas, salvo se a nova recomendação for crítica
 * ou a janela de supressão já tiver expirado.
 */
export function shouldSuppressRecommendation(
  recommendationId: string,
  category: string,
  priority: 'critical' | 'high' | 'medium' | 'low',
  rejections: RejectedSuggestionRecord[],
  now = new Date(),
): boolean {
  if (priority === 'critical') return false;
  const nowMs = now.getTime();
  return rejections.some(
    (r) =>
      (r.recommendationId === recommendationId || r.category === category) &&
      Date.parse(r.suppressUntilIso) > nowMs,
  );
}

export interface AdaptiveHojeTask {
  id: string;
  title: string;
  category: string;
  urgent?: boolean;
}

export interface TaskInteractionSignal {
  category: string;
  action: 'complete' | 'keep' | 'edit' | 'delete';
}

/**
 * Filtro adaptável da guia Hoje:
 * Aprende com ações de excluir (reduz peso da categoria), manter/editar/concluir (aumenta relevância),
 * preservando sempre itens urgentes no topo.
 */
export function rankHojeItemsWithMemory<T extends AdaptiveHojeTask>(
  items: T[],
  signals: TaskInteractionSignal[],
): Array<T & { adaptiveScore: number }> {
  const categoryWeight = new Map<string, number>();
  for (const sig of signals) {
    const cur = categoryWeight.get(sig.category) || 0;
    const delta =
      sig.action === 'complete' ? 2 : sig.action === 'keep' || sig.action === 'edit' ? 1 : -2;
    categoryWeight.set(sig.category, Math.max(-6, Math.min(10, cur + delta)));
  }

  return items
    .map((item) => {
      const base = item.urgent ? 100 : 10;
      const learned = categoryWeight.get(item.category) || 0;
      return { ...item, adaptiveScore: base + learned };
    })
    .sort((a, b) => b.adaptiveScore - a.adaptiveScore);
}
