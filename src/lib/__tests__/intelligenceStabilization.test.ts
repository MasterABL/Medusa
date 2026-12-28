import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  buildStudyTutorContextKey,
  getModuleTrack,
  INTERRUPTED_BY_TRACK_KEY,
  isModuleInTrack,
  LAST_OPENED_BY_TRACK_KEY,
  LEGACY_LAST_OPENED_KEY,
  loadInterruptedSessionsByTrack,
  loadLastOpenedLessonsByTrack,
  partitionStudyNotes,
  resolveTrackModuleId,
} from '@/lib/education/contextIsolation';
import type { StudyNote } from '@/components/education/types';
import { ADM_TRANSVERSAIS_LESSONS } from '@/components/education/lessons/admTransversaisLessons';
import { ENEM_REAL_LESSONS } from '@/components/education/lessons/enemRealLessons';
import { ENGLISH_REAL_LESSONS } from '@/components/education/lessons/englishRealLessons';
import {
  enforceGuardianExecution,
  evaluateAutonomyGate,
  inferGuardianCategory,
} from '@/lib/guardian/autonomyContract';
import {
  describeFocusLifecycle,
  focusStatus,
  TOPPAN_BLOCK,
} from '@/lib/android/focusStatus';
import {
  classifyEmailTriage,
  classifyEmailWithOverride,
  saveEmailTriageOverride,
  summarizeTriagedEmails,
} from '@/lib/email/triageRules';
import {
  clearMedusaCloudLoadCache,
  fetchMedusaCloudLoad,
} from '@/lib/iahub/clientCloudLoad';
import { deriveCollectionState } from '@/lib/reliability/operationalState';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
}

describe('Intelligence Stabilization · P1 Educação (isolamento entre trilhas, sessões, notas e tutor)', () => {
  it('impede que Inglês abra conteúdo de Faculdade ou ENEM retome aulas de Inglês', () => {
    // Sem sessão anterior
    const facDefault = resolveTrackModuleId({ track: 'faculdade', activeModuleId: null });
    const engDefault = resolveTrackModuleId({ track: 'ingles', activeModuleId: null });
    const enemDefault = resolveTrackModuleId({ track: 'vestibular', activeModuleId: null });

    expect(getModuleTrack(facDefault)).toBe('faculdade');
    expect(getModuleTrack(engDefault)).toBe('ingles');
    expect(getModuleTrack(enemDefault)).toBe('vestibular');

    // Com sessão anterior de outra trilha: deve rejeitar e resolver módulo da trilha ativa
    const engAfterFac = resolveTrackModuleId({ track: 'ingles', activeModuleId: 'fac-mod-3' });
    expect(isModuleInTrack(engAfterFac, 'ingles')).toBe(true);
    expect(engAfterFac).not.toBe('fac-mod-3');

    const enemAfterEng = resolveTrackModuleId({ track: 'vestibular', activeModuleId: 'eng-mod-1' });
    expect(isModuleInTrack(enemAfterEng, 'vestibular')).toBe(true);
    expect(enemAfterEng).not.toBe('eng-mod-1');

    const facAfterEnem = resolveTrackModuleId({ track: 'faculdade', activeModuleId: 'enem-mod-5' });
    expect(isModuleInTrack(facAfterEnem, 'faculdade')).toBe(true);
    expect(facAfterEnem).not.toBe('enem-mod-5');
  });

  it('isola "Último estudo" e sessões interrompidas por trilha e repara contaminação legada', () => {
    const corruptedLegacy = createMemoryStorage({
      // Cenário legado corrompido: trilha declarada 'vestibular', mas moduleId de Inglês
      [LEGACY_LAST_OPENED_KEY]: JSON.stringify({
        track: 'vestibular',
        moduleId: 'eng-mod-2',
        discipline: 'Inglês · A2',
        topic: 'Past Simple',
        viewMode: 'resumo',
      }),
    });

    const loaded = loadLastOpenedLessonsByTrack(corruptedLegacy);
    expect(loaded.vestibular).toBeUndefined();
    expect(loaded.ingles?.moduleId).toBe('eng-mod-2');

    // Per-track preservado independentemente
    const multiTrack = createMemoryStorage({
      [LAST_OPENED_BY_TRACK_KEY]: JSON.stringify({
        faculdade: { track: 'faculdade', moduleId: 'fac-mod-3', discipline: 'Adm', topic: 'Produção', viewMode: 'aula-resumo' },
        ingles: { track: 'ingles', moduleId: 'eng-mod-1', discipline: 'Inglês', topic: 'Present', viewMode: 'resumo' },
        vestibular: { track: 'vestibular', moduleId: 'enem-mod-5', discipline: 'ENEM', topic: 'Ecologia', viewMode: 'aula' },
      }),
      [INTERRUPTED_BY_TRACK_KEY]: JSON.stringify({
        faculdade: { track: 'faculdade', moduleId: 'fac-mod-3', currentTimeSeconds: 180, viewMode: 'aula-resumo' },
      }),
    });

    const byTrack = loadLastOpenedLessonsByTrack(multiTrack);
    expect(byTrack.faculdade?.moduleId).toBe('fac-mod-3');
    expect(byTrack.ingles?.moduleId).toBe('eng-mod-1');
    expect(byTrack.vestibular?.moduleId).toBe('enem-mod-5');

    const interrupted = loadInterruptedSessionsByTrack(multiTrack);
    expect(interrupted.faculdade?.currentTimeSeconds).toBe(180);
    expect(interrupted.ingles).toBeUndefined();
    expect(interrupted.vestibular).toBeUndefined();
  });

  it('isola anotações por aula/disciplina e preserva 100% das notas legadas como globais', () => {
    const notes: StudyNote[] = [
      // Nota legada sem track/moduleId/scope -> deve ser preservada como global
      { id: 'legacy-1', timestamp: 45, formattedTime: '00:45', text: 'Revisar fórmulas antes da prova', createdAt: '10:00' },
      // Nota específica de Faculdade
      { id: 'fac-1', timestamp: 120, formattedTime: '02:00', text: 'Eficiência vs Utilização', createdAt: '10:05', scope: 'lesson', track: 'faculdade', moduleId: 'fac-mod-3', discipline: 'Administração da Produção' },
      // Nota específica de Inglês
      { id: 'eng-1', timestamp: 90, formattedTime: '01:30', text: 'State verbs não usam -ing', createdAt: '10:10', scope: 'lesson', track: 'ingles', moduleId: 'eng-mod-1', discipline: 'Inglês · A2 (Unidade 1/5)' },
      // Nota explicitamente global
      { id: 'glob-1', timestamp: 0, formattedTime: '00:00', text: 'Meta: 25 min por dia', createdAt: '10:15', scope: 'global' },
    ];

    const inFaculdade = partitionStudyNotes(notes, {
      track: 'faculdade',
      moduleId: 'fac-mod-3',
      discipline: 'Administração da Produção',
    });
    expect(inFaculdade.lessonNotes.map((n) => n.id)).toEqual(['fac-1']);
    expect(inFaculdade.globalNotes.map((n) => n.id)).toEqual(['legacy-1', 'glob-1']);

    const inIngles = partitionStudyNotes(notes, {
      track: 'ingles',
      moduleId: 'eng-mod-1',
      discipline: 'Inglês · A2 (Unidade 1/5)',
    });
    expect(inIngles.lessonNotes.map((n) => n.id)).toEqual(['eng-1']);
    expect(inIngles.globalNotes.map((n) => n.id)).toEqual(['legacy-1', 'glob-1']);

    const inEnem = partitionStudyNotes(notes, {
      track: 'vestibular',
      moduleId: 'enem-mod-5',
      discipline: 'Ciências da Natureza',
    });
    expect(inEnem.lessonNotes).toHaveLength(0);
    expect(inEnem.globalNotes.map((n) => n.id)).toEqual(['legacy-1', 'glob-1']);
  });

  it('gera chaves distintas de contexto do Tutor IA para impedir mistura entre trilhas', () => {
    const kFac = buildStudyTutorContextKey('faculdade', 'fac-mod-3');
    const kEng = buildStudyTutorContextKey('ingles', 'eng-mod-1');
    const kEnem = buildStudyTutorContextKey('vestibular', 'enem-mod-5');
    expect(new Set([kFac, kEng, kEnem]).size).toBe(3);
  });
});

describe('Intelligence Stabilization · Precisão Educacional', () => {
  it('corrige generalização jurídica sobre tortura vs. trabalho análogo à escravidão', () => {
    const text = ADM_TRANSVERSAIS_LESSONS['transv-mod-1'].summaryPoints.map((p) => p.text).join(' ');
    expect(text).not.toMatch(/trabalho análogo à escravidão são crimes graves e inafiançáveis na Constituição/i);
    expect(text).toContain('Art. 5º, XLIII');
    expect(text).toContain('Art. 149');
  });

  it('não classifica DDT como metal pesado em Ecologia ENEM', () => {
    const text = ENEM_REAL_LESSONS['enem-mod-5'].summaryPoints.map((p) => p.text).join(' ');
    expect(text).not.toMatch(/metais pesados \(mercúrio\/DDT\)/i);
    expect(text).toMatch(/inseticida organoclorado DDT/i);
  });

  it('garante justificativas consistentes e sem distratores ambíguos nos checkpoints de Inglês', () => {
    const mod4Q1 = ENGLISH_REAL_LESSONS['eng-mod-4'].exercises[0];
    expect(mod4Q1.options.some((o) => /money enough/i.test(o.text))).toBe(false);
    const mod8Q1 = ENGLISH_REAL_LESSONS['eng-mod-8'].exercises[0];
    expect(mod8Q1.explanation).toMatch(/preposi[çc][ãa]o/i);
  });
});

describe('Intelligence Stabilization · Guardian (bloqueio efetivo no executor)', () => {
  it('bloqueia L1 com efeito externo no runtime sem executar o callback', async () => {
    const executor = vi.fn(async () => 'should-not-run');
    const res = await enforceGuardianExecution(
      {
        actionCategory: 'observe_suggest',
        declaredLevel: 'L1',
        hasExternalEffect: true,
        description: 'Tentativa indevida de disparo sob L1',
        actorAgent: 'test_agent',
        basis: 'auditoria',
      },
      executor,
    );
    expect(res.executed).toBe(false);
    expect(res.decision.allowed).toBe(false);
    expect(executor).not.toHaveBeenCalled();
  });

  it('exige L3 com aprovação humana explícita para external_send mesmo com preAuthorizedL2', async () => {
    const executor = vi.fn(async () => 'sent');
    const blocked = await enforceGuardianExecution(
      {
        actionCategory: inferGuardianCategory('email', 'external_send'),
        description: 'Enviar e-mail externo',
        actorAgent: 'test_agent',
        basis: 'teste',
        preAuthorizedL2: true,
        explicitHumanApprovalId: null,
      },
      executor,
    );
    expect(blocked.executed).toBe(false);
    expect(blocked.decision.requiredLevel).toBe('L3');
    expect(executor).not.toHaveBeenCalled();

    const allowed = await enforceGuardianExecution(
      {
        actionCategory: 'external_send',
        description: 'Enviar e-mail externo aprovado',
        actorAgent: 'owner_session',
        basis: 'aprovado pelo proprietário',
        explicitHumanApprovalId: 'appr-123',
      },
      executor,
    );
    expect(allowed.executed).toBe(true);
    expect(allowed.decision.allowed).toBe(true);
    expect(executor).toHaveBeenCalledTimes(1);
  });

  it('permite L1 puramente observacional sem efeitos externos', () => {
    const gate = evaluateAutonomyGate({
      actionCategory: 'observe_suggest',
      declaredLevel: 'L1',
      hasExternalEffect: false,
      description: 'Sugerir revisão',
      actorAgent: 'intelligence_core',
      basis: 'contexto',
    });
    expect(gate.allowed).toBe(true);
    expect(gate.requiredLevel).toBe('L1');
  });
});

describe('Intelligence Stabilization · Hoje & Foco (ciclo real no celular)', () => {
  const baseCmd = {
    command: 'enable_dnd',
    created_at: new Date(0).toISOString(),
    duration_minutes: 30,
    reason: 'Foco em tudo · Hoje',
  };

  it('nunca apresenta foco ativo antes da confirmação real do celular', () => {
    const requested = describeFocusLifecycle({ ...baseCmd, status: 'pending' }, 1000);
    expect(requested.active).toBe(false);
    expect(requested.phase).toBe('requested');
    expect(requested.requested).toBe(true);
    expect(requested.received).toBe(false);
    expect(requested.executed).toBe(false);

    const received = describeFocusLifecycle({ ...baseCmd, status: 'received' }, 2000);
    expect(received.active).toBe(false);
    expect(received.phase).toBe('received');
    expect(received.received).toBe(true);
    expect(received.executed).toBe(false);

    const applied = describeFocusLifecycle({ ...baseCmd, status: 'acked' }, 3000);
    expect(applied.active).toBe(true);
    expect(applied.phase).toBe('applied');
    expect(applied.executed).toBe(true);
    expect(focusStatus({ ...baseCmd, status: 'pending' }, 1000).active).toBe(false);
    expect(focusStatus({ ...baseCmd, status: 'acked' }, 3000).active).toBe(true);
  });

  it('trata bloqueio, expiração, cancelamento e indisponibilidade', () => {
    expect(describeFocusLifecycle({ ...baseCmd, status: 'acked', reason: TOPPAN_BLOCK }, 1000).phase).toBe('blocked');
    expect(describeFocusLifecycle({ ...baseCmd, status: 'acked' }, 31 * 60_000).phase).toBe('expired');
    expect(describeFocusLifecycle({ ...baseCmd, status: 'cancelled' }, 1000).phase).toBe('cancelled');
    expect(describeFocusLifecycle(null, 1000, { deviceAvailable: false }).phase).toBe('unavailable');
  });
});

describe('Intelligence Stabilization · E-mail (urgência contextual + override do proprietário)', () => {
  it('evita falsos positivos por palavras isoladas', () => {
    const waterproof = classifyEmailTriage({
      from: 'Loja Outdoor <contato@outdoor.com>',
      subject: 'Jaqueta à prova d\'água para trilha',
      snippet: 'Consulte o regulamento de troca',
    });
    expect(waterproof.bucket).not.toBe('urgente');

    const magazine = classifyEmailTriage({
      from: 'Revista Exame <news@exame.com>',
      subject: 'Resumo da semana na economia',
      snippet: 'Leia os destaques',
    });
    expect(magazine.bucket).not.toBe('urgente');

    const football = classifyEmailTriage({
      from: 'Esportes <news@esportes.com>',
      subject: 'Inter de Milão vence fora de casa',
      snippet: 'Veja os melhores momentos',
    });
    expect(football.bucket).not.toBe('acao');
    expect(football.bucket).not.toBe('urgente');
  });

  it('mantém urgência real contextual e permite correção pelo proprietário', () => {
    const realExam = {
      id: 'mail-sobam-1',
      from: 'SOBAM <atendimento@sobam.com.br>',
      subject: 'Resultado de exame disponível',
      snippet: 'Seu laudo médico já está pronto no portal.',
    };
    expect(classifyEmailTriage(realExam).bucket).toBe('urgente');

    const storage = createMemoryStorage();
    const overrides = saveEmailTriageOverride('mail-sobam-1', 'arquivar', storage);
    const overridden = classifyEmailWithOverride(realExam, overrides);
    expect(overridden.bucket).toBe('arquivar');
    expect(overridden.overriddenByOwner).toBe(true);

    const summary = summarizeTriagedEmails([realExam], overrides);
    expect(summary.urgente).toBe(0);
    expect(summary.arquivar).toBe(1);
  });
});

describe('Intelligence Stabilization · Consistência Operacional & IA-Hub singleflight', () => {
  beforeEach(() => {
    clearMedusaCloudLoadCache();
  });

  it('coalesce POSTs simultâneos de medusa_cloud_load em 1 única requisição e respeita isolamento por escopo', async () => {
    const mockFetch = vi.fn(async () =>
      new Response(JSON.stringify({ ok: true, liveProfile: { pesoKg: 70 }, googleCalendarEvents: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const [a, b] = await Promise.all([
      fetchMedusaCloudLoad({ fetcher: mockFetch as unknown as typeof fetch, scopeKey: 'user-a' }),
      fetchMedusaCloudLoad({ fetcher: mockFetch as unknown as typeof fetch, scopeKey: 'user-a' }),
    ]);
    expect(a?.ok).toBe(true);
    expect(b?.ok).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    // Escopo diferente (outro usuário) não reaproveita cache de user-a
    await fetchMedusaCloudLoad({ fetcher: mockFetch as unknown as typeof fetch, scopeKey: 'user-b' });
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('diferencia estados unknown, loading, empty, ready e unavailable', () => {
    expect(deriveCollectionState({ initialized: false, loading: false, items: null }).status).toBe('unknown');
    expect(deriveCollectionState({ initialized: false, loading: true, items: null }).status).toBe('loading');
    expect(deriveCollectionState({ initialized: true, loading: false, items: [] }).status).toBe('empty');
    expect(deriveCollectionState({ initialized: true, loading: false, items: ['x'] }).status).toBe('ready');
    expect(deriveCollectionState({ initialized: true, loading: false, error: 'timeout', items: null }).status).toBe('unavailable');
  });
});
