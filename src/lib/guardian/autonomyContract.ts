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
  /** Nível declarado pelo chamador (opcional). Se L1 declarar efeito externo, é bloqueado no executor. */
  declaredLevel?: GuardianAutonomyLevel;
  /** Indica se a execução produz efeito externo (envio de e-mail, push, webhook, escrita financeira/terceiros). */
  hasExternalEffect?: boolean;
  preAuthorizedL2?: boolean;
  explicitHumanApprovalId?: string | null;
}

export interface AutonomyGateDecision {
  allowed: boolean;
  requiredLevel: GuardianAutonomyLevel;
  reason: string;
  auditRecord: GuardianAuditRecord;
}

export interface GuardianExecutionResult<T> {
  executed: boolean;
  decision: AutonomyGateDecision;
  result?: T;
}

export function inferGuardianCategory(domain?: string, actionType?: string): GuardianActionCategory {
  const hay = `${domain || ''} ${actionType || ''}`.toLowerCase();
  if (/financ|pagar|fatura|pix|gasto|expense|cartao|banco|transfer/.test(hay)) return 'finance_write';
  if (/external_send|send|enviar|email|gmail|whatsapp|notify|push|webhook|dispatch|reply|sms|message/.test(hay)) {
    return 'external_send';
  }
  if (/delete|excluir|remover|revoke|revogar|purge/.test(hay)) return 'destructive_delete';
  if (/saude|corpo|exame|medic/.test(hay)) return 'health_sensitive';
  if (/permiss|oauth|token|auth/.test(hay)) return 'permission_change';
  if (/observe|suggest|audit|read|inspect|preview|analis/.test(hay)) return 'observe_suggest';
  return 'internal_safe_organize';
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

export function isGuardianCategoryReversible(category: GuardianActionCategory): boolean {
  return REVERSIBLE_BY_CATEGORY[category];
}

export function evaluateAutonomyGate(req: AutonomyGateRequest, now = new Date()): AutonomyGateDecision {
  const baseRequiredLevel = REQUIRED_LEVEL_BY_CATEGORY[req.actionCategory];
  const hasExternalEffect = Boolean(req.hasExternalEffect || req.actionCategory === 'external_send');
  const requiredLevel: GuardianAutonomyLevel =
    hasExternalEffect && baseRequiredLevel !== 'L3' ? 'L3' : baseRequiredLevel;
  const reversible = hasExternalEffect ? false : isGuardianCategoryReversible(req.actionCategory);

  let allowed = false;
  let authorizationUsed = 'none';
  let reason = '';

  // Bloqueio rígido: L1 NUNCA pode executar efeitos externos (nem sob disfarce de observação)
  if ((req.declaredLevel === 'L1' || req.actionCategory === 'observe_suggest') && hasExternalEffect) {
    allowed = false;
    authorizationUsed = 'blocked_L1_external_side_effect';
    reason =
      'Ação L1 BLOQUEADA no executor: L1 permite apenas observar e sugerir, nunca executar efeitos externos.';
  } else if (requiredLevel === 'L1') {
    allowed = true;
    authorizationUsed = 'L1_observe_only';
    reason = 'Ação L1 (observação/sugestão) liberada sem efeitos colaterais externos.';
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
      : 'Ação L3 BLOQUEADA: exige aprovação humana explícita antes de qualquer alteração financeira, envio externo ou ação sensível.';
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

/**
 * Enforcer de runtime para executores: garante que o callback `executor` NUNCA seja chamado
 * quando o portão de autonomia bloquear a ação (ex.: L1 com efeito externo ou external_send sem L3).
 */
export async function enforceGuardianExecution<T>(
  req: AutonomyGateRequest,
  executor: () => Promise<T> | T,
  now = new Date(),
): Promise<GuardianExecutionResult<T>> {
  const decision = evaluateAutonomyGate(req, now);
  if (!decision.allowed) {
    return { executed: false, decision };
  }
  const result = await executor();
  return { executed: true, decision, result };
}
