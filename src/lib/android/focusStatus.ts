export const TOPPAN_BLOCK = 'blocked_by_toppan_rule';
/** Solicitação pendente sem qualquer recebimento/ACK do aparelho após 15 min é considerada expirada (órfã). */
export const ORPHAN_PENDING_MS = 15 * 60_000;

export interface FocusCommandRecord {
  command: string;
  created_at: string;
  duration_minutes: number | null;
  reason: string | null;
  status: string;
  acked_at?: string | null;
}

export type FocusLifecyclePhase =
  | 'idle'
  | 'requested'
  | 'received'
  | 'applied'
  | 'blocked'
  | 'expired'
  | 'cancelled'
  | 'unavailable';

export interface FocusLifecycleSnapshot {
  /** Compatibilidade: somente true quando confirmado e aplicado no aparelho (nunca em pending/requested). */
  active: boolean;
  /** Estado detalhado diferenciando solicitação, recebimento, execução, expiração, cancelamento e indisponibilidade. */
  phase: FocusLifecyclePhase;
  /** Estado compacto legado ('idle' | 'pending' | 'applied' | 'blocked'). */
  state: 'idle' | 'pending' | 'applied' | 'blocked';
  requested: boolean;
  received: boolean;
  executed: boolean;
  expired: boolean;
  cancelled: boolean;
  statusLabel: string;
}

/**
 * Avalia o estado compacto do foco.
 * REGRA DE VERDADE: `active` só é `true` após confirmação real do celular (`status === 'acked'` ou `'applied'`).
 * Uma solicitação pendente (`pending` / `received`) NUNCA aparece como foco ativo confirmado.
 */
export function focusStatus(cmd: FocusCommandRecord | null, now = Date.now()) {
  const createdMs = cmd ? Date.parse(cmd.created_at) : NaN;
  const expires = Number.isFinite(createdMs) ? createdMs + (cmd!.duration_minutes || 45) * 60000 : NaN;
  const withinWindow = Number.isFinite(expires) && now < expires;
  const orphanPending =
    cmd?.status === 'pending' && Number.isFinite(createdMs) && now - createdMs >= ORPHAN_PENDING_MS;
  const blocked = withinWindow && cmd?.status === 'acked' && cmd.reason === TOPPAN_BLOCK;
  const confirmedApplied =
    withinWindow &&
    !blocked &&
    cmd?.command === 'enable_dnd' &&
    (cmd.status === 'acked' || cmd.status === 'applied');
  const isPendingCommand =
    !orphanPending &&
    (cmd?.status === 'pending' || cmd?.status === 'received') &&
    ((cmd.command === 'enable_dnd' && withinWindow) || cmd.command === 'disable_dnd');

  const active = confirmedApplied;
  const state = blocked
    ? 'blocked'
    : isPendingCommand
      ? 'pending'
      : confirmedApplied
        ? 'applied'
        : 'idle';
  return { active, state } as const;
}

/**
 * Descreve o ciclo completo do foco no celular:
 * solicitação (requested) → recebimento (received) → execução confirmada (applied)
 * além de blocked, expired, cancelled e unavailable.
 */
export function describeFocusLifecycle(
  cmd: FocusCommandRecord | null,
  now = Date.now(),
  opts?: { deviceAvailable?: boolean },
): FocusLifecycleSnapshot {
  if (opts?.deviceAvailable === false) {
    return {
      active: false,
      phase: 'unavailable',
      state: 'idle',
      requested: false,
      received: false,
      executed: false,
      expired: false,
      cancelled: false,
      statusLabel: 'Celular indisponível para confirmar o foco',
    };
  }

  if (!cmd) {
    return {
      active: false,
      phase: 'idle',
      state: 'idle',
      requested: false,
      received: false,
      executed: false,
      expired: false,
      cancelled: false,
      statusLabel: 'Foco inativo',
    };
  }

  const createdMs = Date.parse(cmd.created_at);
  const expires = createdMs + (cmd.duration_minutes || 45) * 60000;
  const withinWindow = Number.isFinite(expires) && now < expires;
  const orphanPending =
    cmd.status === 'pending' && Number.isFinite(createdMs) && now - createdMs >= ORPHAN_PENDING_MS;
  const compact = focusStatus(cmd, now);

  if (cmd.status === 'cancelled' || (cmd.command === 'disable_dnd' && cmd.status === 'acked')) {
    return {
      active: false,
      phase: 'cancelled',
      state: 'idle',
      requested: true,
      received: true,
      executed: false,
      expired: false,
      cancelled: true,
      statusLabel: 'Foco cancelado',
    };
  }

  if (compact.state === 'blocked') {
    return {
      active: false,
      phase: 'blocked',
      state: 'blocked',
      requested: true,
      received: true,
      executed: false,
      expired: false,
      cancelled: false,
      statusLabel: 'Bloqueado pela regra de trabalho no celular',
    };
  }

  if ((cmd.command === 'enable_dnd' && !withinWindow) || orphanPending) {
    return {
      active: false,
      phase: 'expired',
      state: 'idle',
      requested: true,
      received: cmd.status === 'received' || cmd.status === 'acked' || cmd.status === 'applied',
      executed: false,
      expired: true,
      cancelled: false,
      statusLabel: orphanPending
        ? 'Solicitação expirada sem resposta do celular'
        : 'Bloco de foco expirado',
    };
  }

  if (cmd.status === 'failed' || cmd.status === 'unavailable') {
    return {
      active: false,
      phase: 'unavailable',
      state: 'idle',
      requested: true,
      received: false,
      executed: false,
      expired: false,
      cancelled: false,
      statusLabel: 'Celular não conseguiu aplicar o foco',
    };
  }

  if (cmd.status === 'received' && withinWindow) {
    return {
      active: false,
      phase: 'received',
      state: 'pending',
      requested: true,
      received: true,
      executed: false,
      expired: false,
      cancelled: false,
      statusLabel: 'Recebido pelo celular · aguardando ativação',
    };
  }

  if (compact.state === 'pending') {
    return {
      active: false,
      phase: 'requested',
      state: 'pending',
      requested: true,
      received: false,
      executed: false,
      expired: false,
      cancelled: false,
      statusLabel:
        cmd.command === 'disable_dnd'
          ? 'Cancelamento solicitado · aguardando celular'
          : 'Solicitado · aguardando confirmação do celular',
    };
  }

  if (compact.state === 'applied') {
    return {
      active: true,
      phase: 'applied',
      state: 'applied',
      requested: true,
      received: true,
      executed: true,
      expired: false,
      cancelled: false,
      statusLabel: 'Foco ativo e confirmado no celular',
    };
  }

  return {
    active: false,
    phase: 'idle',
    state: 'idle',
    requested: false,
    received: false,
    executed: false,
    expired: false,
    cancelled: false,
    statusLabel: 'Foco inativo',
  };
}
