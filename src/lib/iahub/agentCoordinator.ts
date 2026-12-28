/**
 * IA-Hub 2.1 Agent Coordinator — Registro honesto de capacidades, heartbeat,
 * deduplicação de tarefas, detecção de tarefas abandonadas, prevenção de loops
 * e protocolo de handoff estruturado entre Codex e Antigravity.
 */

export type CoordinatedAgentId =
  | 'antigravity'
  | 'codex'
  | 'chatgpt'
  | 'claude'
  | 'gemini'
  | 'zapia'
  | 'orchestrator';

export type AgentLiveAvailability = 'available' | 'busy' | 'stale' | 'unavailable';

export interface AgentCapabilityProfile {
  agentId: CoordinatedAgentId;
  front: string;
  capabilities: string[];
  transport: 'mcp_direct' | 'github_handoff' | 'api_worker' | 'gmail_bridge';
  ownedPaths: string[];
}

export const AGENT_CAPABILITY_REGISTRY: Record<CoordinatedAgentId, AgentCapabilityProfile> = {
  antigravity: {
    agentId: 'antigravity',
    front: 'Intelligence, Reliability, Integrations & Android Diagnostics',
    capabilities: ['backend', 'reliability', 'intelligence_core', 'memory', 'supabase_audit', 'android_audit', 'e2e'],
    transport: 'mcp_direct',
    ownedPaths: ['src/lib/reliability/*', 'src/lib/intelligence/*', 'src/lib/guardian/*', 'src/lib/iahub/*', 'src/app/api/health/system/*'],
  },
  codex: {
    agentId: 'codex',
    front: 'Medusa Motion Experience (UI/UX, Figma, Dynamic Island, Mascotes)',
    capabilities: ['ui', 'ux', 'motion', 'figma', 'frontend_tests', 'prs'],
    transport: 'github_handoff',
    ownedPaths: ['src/app/dev/identidade/*', 'src/components/shell/*', 'src/components/conselho/Mascote*'],
  },
  chatgpt: {
    agentId: 'chatgpt',
    front: 'Product Architecture & Independent Review',
    capabilities: ['architecture', 'review', 'planning', 'iahub_mcp'],
    transport: 'mcp_direct',
    ownedPaths: [],
  },
  claude: {
    agentId: 'claude',
    front: 'Critical Security & Architecture Review',
    capabilities: ['security_review', 'architecture_critique'],
    transport: 'mcp_direct',
    ownedPaths: [],
  },
  gemini: {
    agentId: 'gemini',
    front: 'Research & Google Ecosystem',
    capabilities: ['research', 'google_ecosystem'],
    transport: 'gmail_bridge',
    ownedPaths: [],
  },
  zapia: {
    agentId: 'zapia',
    front: 'Daily Routine & Habit Support',
    capabilities: ['routine', 'reminders'],
    transport: 'gmail_bridge',
    ownedPaths: [],
  },
  orchestrator: {
    agentId: 'orchestrator',
    front: 'Scheduled Worker & Queue Dispatch',
    capabilities: ['queue_dispatch', 'heartbeat'],
    transport: 'api_worker',
    ownedPaths: [],
  },
};

export function evaluateAgentHeartbeat(
  reportedState: string | null | undefined,
  lastSeenAtIso: string | null | undefined,
  now = new Date(),
  staleThresholdMinutes = 45,
): AgentLiveAvailability {
  if (!lastSeenAtIso) return 'unavailable';
  const parsed = Date.parse(lastSeenAtIso);
  if (!Number.isFinite(parsed)) return 'unavailable';
  const ageMin = (now.getTime() - parsed) / 60_000;
  if (ageMin > staleThresholdMinutes) return 'stale';
  if (reportedState === 'busy') return 'busy';
  if (reportedState === 'offline' || reportedState === 'rate_limited') return 'unavailable';
  return 'available';
}

export interface CoordinatedTask {
  id: string;
  taskCode: string;
  title: string;
  domain: string;
  status: 'open' | 'in_progress' | 'blocked' | 'done' | 'cancelled';
  assignedTo: string | null;
  leaseExpiresAt: string | null;
  attempts: number;
}

function normalizeTaskTitle(title: string): string {
  return title
    .replace(/^\[(antigravity|codex|chatgpt|claude|gemini|zapia)\]\s*/i, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findDuplicateTask(
  candidateTitle: string,
  candidateDomain: string,
  existingTasks: CoordinatedTask[],
): CoordinatedTask | null {
  const norm = normalizeTaskTitle(candidateTitle);
  if (!norm) return null;
  return (
    existingTasks.find(
      (t) =>
        (t.status === 'open' || t.status === 'in_progress') &&
        t.domain === candidateDomain &&
        normalizeTaskTitle(t.title) === norm,
    ) || null
  );
}

export function findAbandonedTasks(tasks: CoordinatedTask[], now = new Date()): CoordinatedTask[] {
  const nowMs = now.getTime();
  return tasks.filter(
    (t) =>
      t.status === 'in_progress' &&
      Boolean(t.leaseExpiresAt) &&
      Date.parse(t.leaseExpiresAt!) < nowMs,
  );
}

export function detectTaskLoop(task: CoordinatedTask, maxAttempts = 3): { isLooping: boolean; reason: string | null } {
  if (task.attempts >= maxAttempts && task.status !== 'done' && task.status !== 'cancelled') {
    return {
      isLooping: true,
      reason: `Tarefa ${task.taskCode} atingiu ${task.attempts} tentativas sem concluir — pausar para revisão humana.`,
    };
  }
  return { isLooping: false, reason: null };
}

export interface StructuredAgentHandoff {
  handoffId: string;
  createdAtIso: string;
  fromAgent: CoordinatedAgentId;
  toAgent: CoordinatedAgentId;
  branch: string;
  baseCommit: string;
  summary: string;
  touchedFiles: string[];
  contractsChanged: string[];
  pendingHumanActions: string[];
  verificationCommands: string[];
}

export function createStructuredHandoff(
  input: Omit<StructuredAgentHandoff, 'handoffId' | 'createdAtIso'>,
  now = new Date(),
): StructuredAgentHandoff {
  return {
    handoffId: `HO-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    createdAtIso: now.toISOString(),
    ...input,
  };
}
