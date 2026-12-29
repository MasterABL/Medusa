import { getTodayBrtIso } from '@/lib/dateBrt';
import type { CronogramaBlock, StudyTrack, TrackDefinition } from '@/components/education/types';

export type ScheduleApprovalStatus = 'rascunho' | 'ativo';

export const ENGLISH_MIN_START_DATE = '2027-01-21';

export interface TrackScheduleConfig {
  startDateIso: string; // YYYY-MM-DD (BRT)
  approvalStatus: ScheduleApprovalStatus;
}

export type UnifiedScheduleConfigMap = Record<StudyTrack, TrackScheduleConfig>;

export interface UnifiedStudySession {
  id: string;
  track: StudyTrack;
  trackLabel: string;
  moduleId: string;
  area: string;
  unitLabel: string;
  topic: string;
  subtopic?: string;
  dateIso: string; // YYYY-MM-DD (BRT)
  dateLabel: string; // DD/MM
  weekday: string;
  startTime?: string;
  endTime?: string;
  weekOffset: number;
  isToday: boolean;
  activityType: CronogramaBlock['activityType'];
  durationMinutes: number;
  status: CronogramaBlock['status'];
  approvalStatus: ScheduleApprovalStatus;
  hasVideoResource?: boolean;
  nextAction: string;
}

export const UNIFIED_SCHEDULE_STORAGE_KEY = 'medusa_edu_unified_schedule_config_v1';

const WEEKDAY_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

export const TRACK_LABEL_MAP: Record<StudyTrack, string> = {
  faculdade: 'Faculdade',
  ingles: 'Inglês',
  vestibular: 'ENEM',
};

type FacultyDiscipline = NonNullable<TrackDefinition['disciplines']>[number];

interface DraftPlanEntry {
  id: string;
  dateIso: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  track: StudyTrack;
  moduleId: string;
  area: string;
  unitLabel: string;
  topic: string;
  subtopic?: string;
  activityType: CronogramaBlock['activityType'];
  nextAction: string;
}

/**
 * Cronograma definitivo em rascunho (horizonte 29/12/2026 a 30/01/2027 — BRT)
 * Alinhado com as preferências confirmadas do Abimael:
 * - Hoje (29/12) exclusivamente após 14h: 16:35–17:35 FIN U1 e 18:35–19:35 FIN U2 (se U1 concluída).
 * - Até 2 blocos/dia em dias tranquilos/recesso sem sobreposição de horário.
 * - Domingos e 01/01/2027 livres.
 * - Inglês somente após 20/01/2027 (início em 22/01 com diagnóstico inicial).
 * - Permanece em estado RASCUNHO até aprovação explícita; nunca altera Google Calendar ou produção.
 */
export const APPROVED_DRAFT_STUDY_PLAN: DraftPlanEntry[] = [
  { id: 'plan-2026-12-29-fin-u1', dateIso: '2026-12-29', startTime: '16:35', endTime: '17:35', durationMinutes: 60, track: 'faculdade', moduleId: 'fin-mod-1', area: 'Demonstrações Financeiras', unitLabel: 'FIN U1', topic: 'Demonstrações Financeiras — Unidade 1', subtopic: '16:35–17:35 · Aula escrita, exercícios e revisão', activityType: 'aula', nextAction: 'Ler aula escrita, resolver as 3 questões e revisar flashcards' },
  { id: 'plan-2026-12-29-fin-u2', dateIso: '2026-12-29', startTime: '18:35', endTime: '19:35', durationMinutes: 60, track: 'faculdade', moduleId: 'fin-mod-2', area: 'Demonstrações Financeiras', unitLabel: 'FIN U2', topic: 'Demonstrações Financeiras — Unidade 2 (Balanço e DRE)', subtopic: '18:35–19:35 · Avançar só se dominar a U1; senão retomar U1', activityType: 'aula', nextAction: 'Estudar Balanço Patrimonial + DRE e resolver os exercícios de aplicação' },
  { id: 'plan-2026-12-30-fin-u3', dateIso: '2026-12-30', startTime: '10:00', endTime: '10:30', durationMinutes: 30, track: 'faculdade', moduleId: 'fin-mod-3', area: 'Demonstrações Financeiras', unitLabel: 'FIN U3', topic: 'DRA e DFC (Fluxos de Caixa)', subtopic: '10:00–10:30 · Reaproveitar revisão existente', activityType: 'aula', nextAction: 'Diferenciar Método Direto vs. Indireto e fazer exercícios' },
  { id: 'plan-2026-12-30-psic-u1', dateIso: '2026-12-30', startTime: '10:40', endTime: '11:10', durationMinutes: 30, track: 'faculdade', moduleId: 'psic-mod-1', area: 'Psicologia do Trabalho', unitLabel: 'PSIC U1', topic: 'Psicologia U1 — revisão já reservada', subtopic: '10:40–11:10 · Revisão ativa', activityType: 'revisao', nextAction: 'Revisar conceitos-chave da Unidade 1' },
  { id: 'plan-2026-12-30-enem-ond', dateIso: '2026-12-30', startTime: '16:35', endTime: '17:35', durationMinutes: 60, track: 'vestibular', moduleId: 'enem-mod-ondulatoria', area: 'Física', unitLabel: 'ENEM · Física', topic: 'Ondulatória — retomar sessão interrompida', subtopic: '16:35–17:35 · Teoria + questões revisadas', activityType: 'aula', nextAction: 'Concluir simulador de ondas e questões de ondulatória' },
  { id: 'plan-2026-12-31-fin-u4', dateIso: '2026-12-31', startTime: '11:00', endTime: '12:00', durationMinutes: 60, track: 'faculdade', moduleId: 'fin-mod-4', area: 'Demonstrações Financeiras', unitLabel: 'FIN U4', topic: 'DMPL e DVA (Valor Adicionado)', subtopic: '11:00–12:00 · Ou pendência anterior', activityType: 'aula', nextAction: 'Estudar estrutura CPC 09 e resolver questões' },
  { id: 'plan-2026-12-31-enem-mat1', dateIso: '2026-12-31', startTime: '16:35', endTime: '17:35', durationMinutes: 60, track: 'vestibular', moduleId: 'enem-mod-1', area: 'Matemática', unitLabel: 'ENEM · Mat', topic: 'Proporcionalidade e regra de três', subtopic: '16:35–17:35 · Teoria + prática', activityType: 'exercicio', nextAction: 'Resolver bateria de proporcionalidade e escalas' },
  { id: 'plan-2027-01-02-fin-u5', dateIso: '2027-01-02', startTime: '10:35', endTime: '11:35', durationMinutes: 60, track: 'faculdade', moduleId: 'fin-mod-5', area: 'Demonstrações Financeiras', unitLabel: 'FIN U5', topic: 'DOAR e Capital Circulante Líquido (CCL)', subtopic: '10:35–11:35 · Origens vs. Aplicações', activityType: 'aula', nextAction: 'Praticar cálculo de CCL e variação' },
  { id: 'plan-2027-01-02-fin-rev', dateIso: '2027-01-02', startTime: '13:00', endTime: '13:30', durationMinutes: 30, track: 'faculdade', moduleId: 'fin-mod-1', area: 'Demonstrações Financeiras', unitLabel: 'Revisão FIN', topic: 'Revisão de FIN e diagnóstico de lacunas', subtopic: '13:00–13:30 · Recuperação ativa U1–U5', activityType: 'revisao', nextAction: 'Checar erros das unidades anteriores' },
  { id: 'plan-2027-01-02-enem-rev', dateIso: '2027-01-02', startTime: '13:40', endTime: '14:10', durationMinutes: 30, track: 'vestibular', moduleId: 'enem-mod-ondulatoria', area: 'Física', unitLabel: 'Revisão ENEM', topic: 'Ondulatória e proporcionalidade — recuperação de memória', subtopic: '13:40–14:10 · Recordação ativa', activityType: 'revisao', nextAction: 'Revisar flashcards e questões erradas' },
  { id: 'plan-2027-01-04-fin-u6', dateIso: '2027-01-04', startTime: '17:15', endTime: '18:30', durationMinutes: 75, track: 'faculdade', moduleId: 'fin-mod-6', area: 'Demonstrações Financeiras', unitLabel: 'FIN U6', topic: 'DFC/DVA na prática, Notas Explicativas e Auditoria', subtopic: '17:15–18:30 · Inclui revisão U5', activityType: 'aula', nextAction: 'Fechar FIN U6 e consolidar demonstrações' },
  { id: 'plan-2027-01-05-dem-u1', dateIso: '2027-01-05', startTime: '18:35', endTime: '19:50', durationMinutes: 75, track: 'faculdade', moduleId: 'dem-mod-1', area: 'Gestão da Demanda e Estoques', unitLabel: 'DEM U1', topic: 'Demanda/Estoques U1 — CMV e Giro', subtopic: '18:35–19:50 · Cálculos práticos', activityType: 'aula', nextAction: 'Calcular CMV e Giro de Estoque' },
  { id: 'plan-2027-01-06-dem-u2', dateIso: '2027-01-06', startTime: '17:45', endTime: '18:30', durationMinutes: 45, track: 'faculdade', moduleId: 'dem-mod-2', area: 'Gestão da Demanda e Estoques', unitLabel: 'DEM U2', topic: 'Demanda/Estoques U2 — Custos de manutenção e carregamento', subtopic: '17:45–18:30 · Equação de Custo Total', activityType: 'aula', nextAction: 'Resolver exemplos de custo de carregamento' },
  { id: 'plan-2027-01-06-psic-u3', dateIso: '2027-01-06', startTime: '18:40', endTime: '19:10', durationMinutes: 30, track: 'faculdade', moduleId: 'psic-mod-3', area: 'Psicologia do Trabalho', unitLabel: 'PSIC U3', topic: 'Psicologia U3 — reaproveitar revisão reservada', subtopic: '18:40–19:10 · Revisão ativa', activityType: 'revisao', nextAction: 'Revisar pontos da Unidade 3' },
  { id: 'plan-2027-01-07-dem-u3', dateIso: '2027-01-07', startTime: '18:35', endTime: '19:50', durationMinutes: 75, track: 'faculdade', moduleId: 'dem-mod-3', area: 'Gestão da Demanda e Estoques', unitLabel: 'DEM U3', topic: 'Previsão de demanda, suavização exponencial e erros', subtopic: '18:35–19:50 · Métodos qualitativos e quantitativos', activityType: 'aula', nextAction: 'Praticar suavização exponencial' },
  { id: 'plan-2027-01-08-enem-mat1', dateIso: '2027-01-08', startTime: '17:15', endTime: '18:30', durationMinutes: 75, track: 'vestibular', moduleId: 'enem-mod-1', area: 'Matemática', unitLabel: 'ENEM · Mat', topic: 'Escalas, porcentagem e problemas', subtopic: '17:15–18:30 · Prática dirigida', activityType: 'exercicio', nextAction: 'Resolver questões de escala e porcentagem' },
  { id: 'plan-2027-01-09-enem-mat2', dateIso: '2027-01-09', startTime: '10:35', endTime: '11:35', durationMinutes: 60, track: 'vestibular', moduleId: 'enem-mod-2', area: 'Matemática', unitLabel: 'ENEM · Mat', topic: 'Estatística, gráficos e probabilidade', subtopic: '10:35–11:35 · Revisão + questões', activityType: 'aula', nextAction: 'Estudar média, mediana e probabilidade' },
  { id: 'plan-2027-01-09-fac-rev', dateIso: '2027-01-09', startTime: '11:45', endTime: '12:00', durationMinutes: 15, track: 'faculdade', moduleId: 'dem-mod-1', area: 'Gestão da Demanda e Estoques', unitLabel: 'Revisão breve', topic: 'Revisão breve de FIN e Estoques', subtopic: '11:45–12:00 · Recordação rápida', activityType: 'revisao', nextAction: 'Revisar fórmulas de CMV, Giro e DRE' },
  { id: 'plan-2027-01-11-dem-u4', dateIso: '2027-01-11', startTime: '17:15', endTime: '18:30', durationMinutes: 75, track: 'faculdade', moduleId: 'dem-mod-4', area: 'Gestão da Demanda e Estoques', unitLabel: 'DEM U4', topic: 'Ponto de pedido, estoque mínimo, MRP e LEC', subtopic: '17:15–18:30 · Cálculos de reposição', activityType: 'aula', nextAction: 'Resolver exercícios de PP e LEC' },
  { id: 'plan-2027-01-12-dem-u5', dateIso: '2027-01-12', startTime: '18:35', endTime: '19:50', durationMinutes: 75, track: 'faculdade', moduleId: 'dem-mod-5', area: 'Gestão da Demanda e Estoques', unitLabel: 'DEM U5', topic: 'Inventário físico, rotativo e acuracidade', subtopic: '18:35–19:50 · Controle físico', activityType: 'aula', nextAction: 'Calcular acuracidade e revisar inventário cíclico' },
  { id: 'plan-2027-01-13-dem-u6', dateIso: '2027-01-13', startTime: '17:15', endTime: '18:30', durationMinutes: 75, track: 'faculdade', moduleId: 'dem-mod-6', area: 'Gestão da Demanda e Estoques', unitLabel: 'DEM U6', topic: 'Avaliação de estoque (PEPS, UEPS, Custo Médio) e lucro', subtopic: '17:15–18:30 · Impacto contábil e fiscal', activityType: 'aula', nextAction: 'Praticar ficha de custo médio e regra fiscal' },
  { id: 'plan-2027-01-14-dem-prat', dateIso: '2027-01-14', startTime: '18:35', endTime: '19:50', durationMinutes: 75, track: 'faculdade', moduleId: 'dem-mod-6', area: 'Gestão da Demanda e Estoques', unitLabel: 'Prática DEM', topic: 'Exercícios integrados de Estoques', subtopic: '18:35–19:50 · Consolidar U1–U6', activityType: 'exercicio', nextAction: 'Resolver revisão integrada de Demanda e Estoques' },
  { id: 'plan-2027-01-15-enem-qui', dateIso: '2027-01-15', startTime: '17:15', endTime: '18:30', durationMinutes: 75, track: 'vestibular', moduleId: 'enem-v2-organica', area: 'Ciências da Natureza', unitLabel: 'ENEM · Quím', topic: 'Funções Orgânicas (Química)', subtopic: '17:15–18:30 · Aula revisada + questões', activityType: 'aula', nextAction: 'Identificar funções orgânicas e resolver questões' },
  { id: 'plan-2027-01-16-enem-mat2', dateIso: '2027-01-16', startTime: '10:35', endTime: '11:35', durationMinutes: 60, track: 'vestibular', moduleId: 'enem-mod-2', area: 'Matemática', unitLabel: 'ENEM · Mat', topic: 'Estatística e caderno de erros', subtopic: '10:35–11:35 · Remediação de erros', activityType: 'exercicio', nextAction: 'Refazer questões com erro anterior' },
  { id: 'plan-2027-01-16-dem-rev', dateIso: '2027-01-16', startTime: '11:45', endTime: '12:00', durationMinutes: 15, track: 'faculdade', moduleId: 'dem-mod-4', area: 'Gestão da Demanda e Estoques', unitLabel: 'Revisão breve', topic: 'Revisão breve de Estoques', subtopic: '11:45–12:00 · Recordação rápida', activityType: 'revisao', nextAction: 'Revisar Ponto de Pedido e PEPS/Custo Médio' },
  { id: 'plan-2027-01-18-fac-caso', dateIso: '2027-01-18', startTime: '17:15', endTime: '18:30', durationMinutes: 75, track: 'faculdade', moduleId: 'fin-mod-2', area: 'Demonstrações Financeiras', unitLabel: 'Prática FIN', topic: 'Prática integrada FIN + Estoques (ou nova matéria confirmada)', subtopic: '17:15–18:30 · Reserva flexível', activityType: 'exercicio', nextAction: 'Aplicar CMV na DRE e revisar balanço' },
  { id: 'plan-2027-01-19-prod-u1', dateIso: '2027-01-19', startTime: '18:35', endTime: '19:50', durationMinutes: 75, track: 'faculdade', moduleId: 'fac-mod-1', area: 'Administração da Produção', unitLabel: 'PROD U1/U2', topic: 'Produção — diagnóstico U1/U2 e conexão com PPCP', subtopic: '18:35–19:50 · Continuar pela lacuna real', activityType: 'aula', nextAction: 'Avaliar domínio de Produção U1/U2' },
  { id: 'plan-2027-01-20-enem-fis', dateIso: '2027-01-20', startTime: '18:35', endTime: '19:50', durationMinutes: 75, track: 'vestibular', moduleId: 'enem-v2-eletrodinamica', area: 'Ciências da Natureza', unitLabel: 'ENEM · Fís', topic: 'Eletrodinâmica, potência e kWh', subtopic: '18:35–19:50 · Energia elétrica no cotidiano', activityType: 'aula', nextAction: 'Resolver exercícios de potência e kWh' },
  { id: 'plan-2027-01-21-prod-u3', dateIso: '2027-01-21', startTime: '18:35', endTime: '19:50', durationMinutes: 75, track: 'faculdade', moduleId: 'fac-mod-3', area: 'Administração da Produção', unitLabel: 'PROD', topic: 'Produção ou disciplina prioritária confirmada', subtopic: '18:35–19:50 · Avançar conforme diagnóstico', activityType: 'aula', nextAction: 'Estudar próxima unidade prioritária' },
  { id: 'plan-2027-01-22-eng-diag', dateIso: '2027-01-22', startTime: '15:05', endTime: '15:50', durationMinutes: 45, track: 'ingles', moduleId: 'eng-mod-1', area: 'Diagnóstico Inicial', unitLabel: 'ING · Diagnóstico', topic: 'Diagnóstico inicial de inglês (6 competências)', subtopic: '15:05–15:50 · Fala, escuta, leitura, escrita, gramática e vocabulário', activityType: 'simulado', nextAction: 'Executar diagnóstico antes de definir trilha de nível' },
  { id: 'plan-2027-01-22-fac-mem', dateIso: '2027-01-22', startTime: '16:00', endTime: '16:30', durationMinutes: 30, track: 'faculdade', moduleId: 'fin-mod-3', area: 'Demonstrações Financeiras', unitLabel: 'Revisão', topic: 'Recuperação de memória da disciplina mais difícil', subtopic: '16:00–16:30 · Revisão espaçada', activityType: 'revisao', nextAction: 'Revisar pontos mais difíceis de FIN/Estoques' },
  { id: 'plan-2027-01-23-enem-red', dateIso: '2027-01-23', startTime: '10:35', endTime: '11:50', durationMinutes: 75, track: 'vestibular', moduleId: 'enem-mod-6', area: 'Redação', unitLabel: 'ENEM · Redação', topic: 'Redação: estrutura e argumentação + 15 min erros de Natureza', subtopic: '10:35–11:50 · Competências e proposta de intervenção', activityType: 'redacao', nextAction: 'Montar estrutura dissertativo-argumentativa' },
  { id: 'plan-2027-01-25-fac-caso2', dateIso: '2027-01-25', startTime: '18:35', endTime: '19:50', durationMinutes: 75, track: 'faculdade', moduleId: 'fin-mod-4', area: 'Demonstrações Financeiras', unitLabel: 'Caso Prático', topic: 'Caso prático FIN + Estoques (faturamento, custos e inventário)', subtopic: '18:35–19:50 · Ou prazo acadêmico confirmado', activityType: 'exercicio', nextAction: 'Conectar DRE, DVA e avaliação de estoque' },
  { id: 'plan-2027-01-26-prod-next', dateIso: '2027-01-26', startTime: '18:35', endTime: '19:50', durationMinutes: 75, track: 'faculdade', moduleId: 'fac-mod-2', area: 'Administração da Produção', unitLabel: 'PROD', topic: 'Produção: próxima unidade real conforme U1/U2', subtopic: '18:35–19:50 · Substituível por prazo real', activityType: 'aula', nextAction: 'Avançar na unidade seguinte de Produção' },
  { id: 'plan-2027-01-27-eng-mod', dateIso: '2027-01-27', startTime: '18:35', endTime: '19:50', durationMinutes: 75, track: 'ingles', moduleId: 'eng-mod-2', area: 'Escuta & Fala', unitLabel: 'ING · Prática', topic: 'Módulo compatível com diagnóstico + shadowing e conversação', subtopic: '18:35–19:50 · Concluir diagnóstico se necessário', activityType: 'aula', nextAction: 'Praticar shadowing e conversação guiada' },
  { id: 'plan-2027-01-28-fac-res', dateIso: '2027-01-28', startTime: '18:35', endTime: '19:50', durationMinutes: 75, track: 'faculdade', moduleId: 'fac-mod-4', area: 'Administração da Produção', unitLabel: 'Faculdade', topic: 'Continuidade de Produção ou nova disciplina confirmada', subtopic: '18:35–19:50 · Prioridade a prazos reais', activityType: 'aula', nextAction: 'Seguir unidade ativa com foco em exercícios' },
  { id: 'plan-2027-01-29-enem-sim', dateIso: '2027-01-29', startTime: '15:15', endTime: '16:30', durationMinutes: 75, track: 'vestibular', moduleId: 'enem-mod-1', area: 'Matemática', unitLabel: 'ENEM · Prática', topic: 'Matemática e Física — questões adaptadas a erros', subtopic: '15:15–16:30 · Minissimulado apenas se pronto', activityType: 'simulado', nextAction: 'Resolver bateria focada nas lacunas' },
  { id: 'plan-2027-01-30-enem-rev2', dateIso: '2027-01-30', startTime: '10:35', endTime: '11:35', durationMinutes: 60, track: 'vestibular', moduleId: 'enem-mod-6', area: 'Redação', unitLabel: 'ENEM · Revisão', topic: 'Revisão de Matemática/Física/Química e esboço de redação', subtopic: '10:35–11:35 · Fechamento do mês', activityType: 'revisao', nextAction: 'Consolidar caderno de erros e esboço' },
  { id: 'plan-2027-01-30-eng-rev', dateIso: '2027-01-30', startTime: '11:45', endTime: '12:00', durationMinutes: 15, track: 'ingles', moduleId: 'eng-mod-1', area: 'Vocabulário & Frases', unitLabel: 'ING · Revisão', topic: 'Recuperação de vocabulário e frases do diagnóstico/aula', subtopic: '11:45–12:00 · Revisão curta', activityType: 'revisao', nextAction: 'Revisar frases-chave em voz alta' },
];

export function clampStartDateForTrack(track: StudyTrack, requestedIso: string, todayBrtIso = getTodayBrtIso()): string {
  const validIso = /^\d{4}-\d{2}-\d{2}$/.test(requestedIso) ? requestedIso : todayBrtIso;
  if (track === 'ingles') {
    return validIso < ENGLISH_MIN_START_DATE ? ENGLISH_MIN_START_DATE : validIso;
  }
  return validIso;
}

export function getDefaultUnifiedScheduleConfig(todayBrtIso = getTodayBrtIso()): UnifiedScheduleConfigMap {
  return {
    faculdade: {
      startDateIso: todayBrtIso,
      approvalStatus: 'rascunho',
    },
    ingles: {
      startDateIso: clampStartDateForTrack('ingles', todayBrtIso, todayBrtIso),
      approvalStatus: 'rascunho',
    },
    vestibular: {
      startDateIso: todayBrtIso,
      approvalStatus: 'rascunho',
    },
  };
}

export function loadUnifiedScheduleConfig(todayBrtIso = getTodayBrtIso()): UnifiedScheduleConfigMap {
  const fallback = getDefaultUnifiedScheduleConfig(todayBrtIso);
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(UNIFIED_SCHEDULE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<UnifiedScheduleConfigMap>;
    const normalize = (track: StudyTrack): TrackScheduleConfig => {
      const item = parsed?.[track];
      const approvalStatus: ScheduleApprovalStatus = item?.approvalStatus === 'ativo' ? 'ativo' : 'rascunho';
      const startDateIso = clampStartDateForTrack(track, item?.startDateIso || fallback[track].startDateIso, todayBrtIso);
      return { startDateIso, approvalStatus };
    };
    return {
      faculdade: normalize('faculdade'),
      ingles: normalize('ingles'),
      vestibular: normalize('vestibular'),
    };
  } catch {
    return fallback;
  }
}

export function saveUnifiedScheduleConfig(config: UnifiedScheduleConfigMap, todayBrtIso = getTodayBrtIso()): UnifiedScheduleConfigMap {
  const sanitized: UnifiedScheduleConfigMap = {
    faculdade: {
      startDateIso: clampStartDateForTrack('faculdade', config.faculdade.startDateIso, todayBrtIso),
      approvalStatus: config.faculdade.approvalStatus === 'ativo' ? 'ativo' : 'rascunho',
    },
    ingles: {
      startDateIso: clampStartDateForTrack('ingles', config.ingles.startDateIso, todayBrtIso),
      approvalStatus: config.ingles.approvalStatus === 'ativo' ? 'ativo' : 'rascunho',
    },
    vestibular: {
      startDateIso: clampStartDateForTrack('vestibular', config.vestibular.startDateIso, todayBrtIso),
      approvalStatus: config.vestibular.approvalStatus === 'ativo' ? 'ativo' : 'rascunho',
    },
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(UNIFIED_SCHEDULE_STORAGE_KEY, JSON.stringify(sanitized));
      window.dispatchEvent(new Event('medusa:unified-schedule-updated'));
    } catch {}
  }
  return sanitized;
}

function getWeekdayIndexBrt(isoDate: string): number {
  return new Date(`${isoDate}T12:00:00-03:00`).getUTCDay();
}

function formatDateBrShort(isoDate: string): string {
  const [, mm, dd] = isoDate.split('-');
  return `${dd}/${mm}`;
}

function computeWeekOffset(startAnchorIso: string, itemIso: string): number {
  const startMs = Date.parse(`${startAnchorIso}T12:00:00-03:00`);
  const itemMs = Date.parse(`${itemIso}T12:00:00-03:00`);
  const diffDays = Math.floor((itemMs - startMs) / 86400000);
  if (diffDays <= 0) return 0;
  return Math.floor(diffDays / 7);
}

export interface BuildUnifiedScheduleParams {
  config: UnifiedScheduleConfigMap;
  completedModules?: string[];
  facultyExtraDisciplines?: FacultyDiscipline[];
  todayBrtIso?: string;
}

/**
 * Fonte única canônica das sessões de cronograma das 3 trilhas (Faculdade, ENEM, Inglês).
 * Regras garantidas:
 * - Zero duplicidade de IDs e zero sobreposição de horário no mesmo dia.
 * - Permite até 2 blocos principais por dia em dias tranquilos/recesso (ex.: hoje 29/12: 16:35 FIN U1 + 18:35 FIN U2).
 * - Domingos e 01/01/2027 sempre livres.
 * - Inglês nunca antes de 21/01/2027.
 * - Estado explícito de rascunho vs. ativo por trilha (sem mutar Agenda/Google Calendar).
 */
export function buildUnifiedStudySchedule({
  config,
  completedModules = [],
  todayBrtIso = getTodayBrtIso(),
}: BuildUnifiedScheduleParams): UnifiedStudySession[] {
  const completedSet = new Set(completedModules);
  const seenIds = new Set<string>();
  const sessions: UnifiedStudySession[] = [];

  for (const entry of APPROVED_DRAFT_STUDY_PLAN) {
    if (seenIds.has(entry.id)) continue;
    const minStart = clampStartDateForTrack(entry.track, config[entry.track].startDateIso, todayBrtIso);
    if (entry.dateIso < minStart) continue;
    if (entry.track === 'ingles' && entry.dateIso < ENGLISH_MIN_START_DATE) continue;
    const weekdayIdx = getWeekdayIndexBrt(entry.dateIso);
    if (weekdayIdx === 0 || entry.dateIso === '2027-01-01') continue;

    seenIds.add(entry.id);
    const isDone = completedSet.has(entry.moduleId);
    sessions.push({
      id: entry.id,
      track: entry.track,
      trackLabel: TRACK_LABEL_MAP[entry.track],
      moduleId: entry.moduleId,
      area: entry.area,
      unitLabel: entry.unitLabel,
      topic: entry.topic,
      subtopic: entry.subtopic,
      dateIso: entry.dateIso,
      dateLabel: formatDateBrShort(entry.dateIso),
      weekday: WEEKDAY_PT[weekdayIdx],
      startTime: entry.startTime,
      endTime: entry.endTime,
      weekOffset: computeWeekOffset(todayBrtIso, entry.dateIso),
      isToday: entry.dateIso === todayBrtIso,
      activityType: entry.activityType,
      durationMinutes: entry.durationMinutes,
      status: isDone ? 'concluido' : entry.dateIso < todayBrtIso ? 'atrasado' : 'planejado',
      approvalStatus: config[entry.track].approvalStatus,
      hasVideoResource: false,
      nextAction: entry.nextAction,
    });
  }

  return sessions.sort((a, b) =>
    a.dateIso === b.dateIso
      ? (a.startTime || '').localeCompare(b.startTime || '')
      : a.dateIso.localeCompare(b.dateIso),
  );
}

export function filterScheduleByTrack(
  sessions: UnifiedStudySession[],
  track: StudyTrack | 'todas',
): UnifiedStudySession[] {
  if (track === 'todas') return sessions;
  return sessions.filter((s) => s.track === track);
}
