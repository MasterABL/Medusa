export const TOPPAN_BLOCK = 'blocked_by_toppan_rule';

interface Command {
  command: string;
  created_at: string;
  duration_minutes: number | null;
  reason: string | null;
  status: string;
}

export function focusStatus(cmd: Command | null, now = Date.now()) {
  const expires = cmd ? Date.parse(cmd.created_at) + (cmd.duration_minutes || 45) * 60000 : NaN;
  const blocked = now < expires && cmd?.status === 'acked' && cmd.reason === TOPPAN_BLOCK;
  const active = (cmd?.status === 'pending' || cmd?.status === 'acked') && !blocked && cmd?.command === 'enable_dnd' && now < expires;
  const state = blocked ? 'blocked' : cmd?.status === 'pending' && (active || cmd.command === 'disable_dnd')
    ? 'pending' : active && cmd?.status === 'acked' ? 'applied' : 'idle';
  return { active, state } as const;
}
