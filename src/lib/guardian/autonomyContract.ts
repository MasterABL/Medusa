/**
 * Guardian Autonomy Contract (L1 / L2 / L3) + Auditoria Explicável.
 *
 * L1: Observar, analisar e sugerir (nunca altera estado externo/sensível).
 * L2: Executar ações seguras previamente autorizadas e reversíveis (ex.: organizar pasta interna, marcar lembrete).
 * L3: Exigir aprovação humana explícita (finanças, pagamentos, envios externos, exclusões definitivas, saúde).
 */

export type GuardianAutonomyLevel = 'L1' | 'L2' | 'L3';

export type GuardianActionCategory =
  | 'observe_suggest'
  | 'internal_safe_organize'
  | 'finance_write'
  | 'external_send'
  | 'destructive_delete'
  | 'health_sensitive'
  | 'permission_change';

export interface AutonomyGateRequest {
  actionCategory: GuardianActionCategory;
  description: string;
  actorAgent: string;
  basis: string;
  preAuthorizedL2?: boolean;
  explicitHumanApprovalId?: string | null;
}

export interface AutonomyGateDecision {
  allowed: boolean;
  requiredLevel: GuardianAutonomyLevel;
  reason: string;
  auditRecord: GuardianAuditRecord;
}

export interface GuardianAuditRecord {
  id: string;
  timestampIso: string;
  what: string;
  why: string;
  evidenceBasis: string;
  actorAgent: string;
  requiredLevel: GuardianAutonomyLevel;
  authorizationUsed: string;
  allowed: boolean;
  reversible: boolean;
  rollbackHint: string | null;
}

const REQUIRED_LEVEL_BY_CATEGORY: Record<GuardianActionCategory, GuardianAutonomyLevel> = {
  observe_suggest: 'L1',
  internal_safe_organize: 'L2',
  finance_write: 'L3',
  external_send: 'L3',
  destructive_delete: 'L3',
  health_sensitive: 'L3',
  permission_change: 'L3',
};

const REVERSIBLE_BY_CATEGORY: Record<GuardianActionCategory, boolean> = {
  observe_suggest: true,
  internal_safe_organize: true,
  finance_write: false,
  external_send: false,
  destructive_delete: false,
  health_sensitive: false,
  permission_change: true,
};

export function evaluateAutonomyGate(req: AutonomyGateRequest, now = new Date()): AutonomyGateDecision {
  const requiredLevel = REQUIRED_LEVEL_BY_CATEGORY[req.actionCategory];
  const reversible = REVERSIBLE_BY_CATEGORY[req.actionCategory];

  let allowed = false;
  let authorizationUsed = 'none';
  let reason = '';

  if (requiredLevel === 'L1') {
    allowed = true;
    authorizationUsed = 'L1_observe_only';
    reason = 'Ação L1 (observação/sugestão) liberada sem efeitos colaterais.';
  } else if (requiredLevel === 'L2') {
    allowed = Boolean(req.preAuthorizedL2 || req.explicitHumanApprovalId);
    authorizationUsed = req.explicitHumanApprovalId
      ? `human_approval:${req.explicitHumanApprovalId}`
      : req.preAuthorizedL2
        ? 'L2_pre_authorized'
        : 'missing_L2_authorization';
    reason = allowed
      ? 'Ação L2 segura autorizada e reversível.'
      : 'Ação L2 bloqueada: requer pré-autorização ou confirmação humana.';
  } else {
    allowed = Boolean(req.explicitHumanApprovalId && req.explicitHumanApprovalId.trim().length > 0);
    authorizationUsed = allowed
      ? `L3_human_approval:${req.explicitHumanApprovalId}`
      : 'blocked_missing_L3_human_approval';
    reason = allowed
      ? 'Ação L3 executável mediante aprovação humana explícita registrada.'
      : 'Ação L3 BLOQUEADA: exige aprovação humana explícita antes de qualquer alteração financeira, externa ou sensível.';
  }

  const auditRecord: GuardianAuditRecord = {
    id: `gaud-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
    timestampIso: now.toISOString(),
    what: req.description.slice(0, 180),
    why: reason,
    evidenceBasis: req.basis.slice(0, 200),
    actorAgent: req.actorAgent,
    requiredLevel,
    authorizationUsed,
    allowed,
    reversible,
    rollbackHint: reversible ? 'Pode ser desfeita pelo histórico de ações ou botão Desfazer.' : null,
  };

  return { allowed, requiredLevel, reason, auditRecord };
}
