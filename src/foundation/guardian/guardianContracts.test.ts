import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as Bus from '../actionBus';
import * as Lifecycle from '../guardianLifecycle';
import * as Policy from './policy';
import * as Trust from './trust';
import * as Approval from './approval';
import * as Audit from './auditLog';

function propose() {
  return Bus.dispatch(Bus.createAction({
    domain: 'finance', type: 'TEST_ACTION', intent: 'Ação sintética',
    payload: {}, riskLevel: 'baixo', reversible: true,
  }));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2027-01-02T12:00:00Z'));
  Bus.__resetActionBusForTests();
  Policy.__resetPolicyForTests();
  Trust.__resetTrustForTests();
  Approval.__resetApprovalsForTests();
  Audit.__resetAuditLogForTests();
});
afterEach(() => vi.useRealTimers());

describe('Contratos Guardian', () => {
  it('exige amostra mínima e confiança da mesma ação mesmo com limiar específico', () => {
    Policy.registerAutonomyRule({
      domain: 'finance', actionType: 'TEST_ACTION', baseRisk: 'baixo',
      reversible: true, ceilingLevel: 'L1', minTrustForL1: 0.8,
    });
    for (let i = 0; i < 5; i++) Trust.recordOutcome({
      domain: 'finance', actionType: 'OTHER', outcome: 'accepted', actionId: `other-${i}`,
    });
    const other = Trust.getTrust('finance', 'OTHER');
    const action = propose().action;
    expect(Policy.classify(action, other).level).toBe('L2');
    for (let i = 0; i < 5; i++) Trust.recordOutcome({
      domain: 'finance', actionType: 'TEST_ACTION', outcome: 'accepted', actionId: `test-${i}`,
    });
    expect(Policy.classify(action, Trust.getTrust('finance', 'TEST_ACTION')).level).toBe('L1');
    const profile = Trust.getTrust('finance', 'TEST_ACTION')!;
    expect(Policy.classify(action, { ...profile, sampleSize: 1 }).level).toBe('L2');
    expect(Policy.classify({ ...action, reversible: false }, profile).level).toBe('L2');
  });

  it('cancela ação vencida antes de resolver, mesmo sem varredura anterior', () => {
    const evaluation = propose();
    vi.advanceTimersByTime(24 * 60 * 60 * 1000);
    expect(() => Lifecycle.resolveApproval(evaluation.approvalRequest!.id, 'approve')).toThrow();
    expect(Approval.getApprovalRequest(evaluation.approvalRequest!.id)?.status).toBe('expired');
    expect(Bus.getAction(evaluation.action.id)?.status).toBe('CANCELLED');
    expect(() => Lifecycle.beginExecution(evaluation.action.id)).toThrow();
    expect(Audit.listForAction(evaluation.action.id).map(e => e.statusAtLog))
      .toEqual(['AWAITING_APPROVAL', 'CANCELLED']);
  });

  it('bloqueia resolução direta após prazo e rejeita prazo inválido', () => {
    const input = { actionId: 'synthetic', domain: 'finance' as const, reason: 'teste', impact: 'teste' };
    expect(() => Approval.createApprovalRequest({ ...input, expiresAt: 'inválido' })).toThrow();
    const request = Approval.createApprovalRequest({ ...input, expiresAt: new Date(Date.now() + 1).toISOString() });
    vi.advanceTimersByTime(1);
    expect(() => Approval.approve(request.id)).toThrow();
    expect(Approval.getApprovalRequest(request.id)?.status).toBe('expired');
  });

  it('preserva auditoria contra alterações nos objetos devolvidos', () => {
    const evaluation = propose();
    evaluation.decision.reason = 'alterado';
    evaluation.auditLogEntry.decision.reason = 'alterado';
    const entry = Audit.listForAction(evaluation.action.id)[0];
    expect(entry.decision.reason).not.toBe('alterado');
    entry.decision.reason = 'alterado';
    expect(Audit.getEntry(entry.id)?.decision.reason).not.toBe('alterado');
  });

  it('não permite elevar regra por mutação de referência ou ignorar irreversibilidade', () => {
    const rule = {
      domain: 'finance' as const, actionType: 'TEST_ACTION', baseRisk: 'baixo' as const,
      reversible: false, ceilingLevel: 'L1' as const, informationalOnly: { reason: 'teste' },
    };
    Policy.registerAutonomyRule(rule);
    rule.reversible = true;
    Policy.getAutonomyRule('finance', 'TEST_ACTION')!.reversible = true;
    expect(Policy.getAutonomyRule('finance', 'TEST_ACTION')?.reversible).toBe(false);
    expect(propose().decision.level).toBe('L2');
  });
});
