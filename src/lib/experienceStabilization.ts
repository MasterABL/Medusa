export type GuardianUiStatus = 'pending' | 'approved' | 'rejected' | 'executed' | 'undone';

export function mapGuardianActionState(state: string): { status: GuardianUiStatus; label: string; known: boolean } {
  const normalized = state.trim().toLowerCase();
  if (['aguardando_aprovacao', 'pending'].includes(normalized)) return { status: 'pending', label: 'Aguardando aprovação', known: true };
  if (['aprovada', 'approved', 'autorizada'].includes(normalized)) return { status: 'approved', label: 'Aprovada', known: true };
  if (['executada', 'executed'].includes(normalized)) return { status: 'executed', label: 'Executada', known: true };
  if (['desfeita', 'cancelada', 'cancelled'].includes(normalized)) return { status: 'undone', label: normalized === 'desfeita' ? 'Desfeita' : 'Cancelada', known: true };
  if (['rejeitada', 'rejected'].includes(normalized)) return { status: 'rejected', label: 'Rejeitada', known: true };
  if (['falhou', 'failed'].includes(normalized)) return { status: 'rejected', label: 'Falhou', known: true };
  return { status: 'pending', label: 'Estado indisponível', known: false };
}

export function focusStatusLabel(state: string | null | undefined, active: boolean | undefined, loading: boolean, toggling: boolean): string {
  if (toggling) return 'Solicitando foco…';
  if (!state) return loading ? 'Verificando foco…' : 'Foco indisponível';
  if (state === 'pending') return 'Foco solicitado';
  if (state === 'blocked' || state === 'unavailable' || state === 'not_configured') return 'Foco indisponível';
  if (state === 'cancelled' || state === 'canceled') return 'Foco cancelado';
  if (state === 'applied' && active) return 'Foco confirmado';
  return active ? 'Foco confirmado' : 'Foco desativado';
}

export function isModuleInSelection(moduleId: string | null, selectedModuleIds: readonly string[]): boolean {
  return moduleId !== null && selectedModuleIds.includes(moduleId);
}

export function knownPercent(value: number | null | undefined, goal: number): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  return Math.min(100, Math.max(0, Math.round((value / Math.max(1, goal)) * 100)));
}
