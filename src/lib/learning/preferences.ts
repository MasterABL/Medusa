export type Scope = 'all' | 'urgent';
export interface DisplayRule {
  domain: 'hoje';
  context: 'insights';
  source: 'explicit';
  confidence: 'confirmed';
  value: Scope;
  confirmedAt: string;
  replaces: Scope | null;
}

export function displayRule(value: Scope, previous: DisplayRule | null, now = new Date()): DisplayRule {
  return { domain:'hoje', context:'insights', source:'explicit', confidence:'confirmed',
    value, confirmedAt:now.toISOString(), replaces:previous?.value ?? null };
}

export function parseRule(raw: string | null): DisplayRule | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (data?.domain === 'hoje' && data.context === 'insights' && data.source === 'explicit' &&
        data.confidence === 'confirmed' && ['all','urgent'].includes(data.value) &&
        Number.isFinite(Date.parse(data.confirmedAt))) return data;
  } catch { /* Invalid local preferences must not hide reminders. */ }
  return null;
}

export function visibleSuggestions<T extends {id:string;urgent?:boolean}>(rows:T[], hidden:Set<string>, rule:DisplayRule|null) {
  return rows.filter(row => !hidden.has(row.id) && (row.urgent || rule?.value !== 'urgent'))
    .sort((a,b) => Number(!!b.urgent)-Number(!!a.urgent));
}

// Legacy clients used a destination label as the key. Never retain that label or metadata.
export function signalKey(domain:string, event:string, key:string) {
  if (domain === 'maps') return event === 'route_start' ? 'route' : event === 'place_visit' ? 'place' : 'tip';
  if (domain !== 'hoje') return null;
  if (key === 'insight' || /^insight(_action)?_/.test(key)) return 'insight';
  return /^(visao_hoje|google_task_(create|complete|delete)|ouvir_meu_dia|water_add_250|focus_(on|off)|subtab_(visao|conselho|tarefas))$/.test(key) ? key : null;
}
