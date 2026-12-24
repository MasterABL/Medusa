'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useShell } from '@/context/ShellContext';
import { useAgenda } from '@/context/AgendaContext';
import { usePersonalOS } from '@/context/PersonalOSContext';
import { playFeedback } from '@/lib/audioFeedback';
import {
  COUNCIL_MASCOTS,
  CouncilAgentId,
  MascotAvatar,
  MascotMood,
  speakAsMascot,
  stopMascotSpeech,
} from './MascotesIA';
import { CopoAguaAnimado } from './CopoAguaAnimado';
import { MapaTrajetoHojeCard } from '@/components/hoje/MapaTrajetoHojeCard';
import { Modulos360Panel, useModulosSnapshot360 } from './Modulos360Panel';
import { IaHubV2LivePanel } from './IaHubV2LivePanel';
import { getSmartActionsForNow } from '@/lib/medusaIntelligence';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';

type HubTab = 'fluxo' | 'conselho' | 'ferias';

const TAB_ORDER: Record<HubTab, number> = {
  fluxo: 0,
  conselho: 1,
  ferias: 2,
};

interface TimelineTask {
  id: string;
  time: string;
  title: string;
  tag: string;
  done: boolean;
  autoByTime?: boolean;
  autoCompleted?: boolean;
  manualOverride?: boolean;
  updatedAt?: string;
  deviceId?: string;
  deleted?: boolean;
}

/**
 * Regra explícita do Abimael:
 * Só preenche automaticamente por horário blocos de rotina automática (Acordar/Ônibus, Expediente TOPPAN).
 * NUNCA marca sozinho pendências (Smart Fit), estudos/materiais (NotebookLM) nem hábitos (momento com Deus).
 */
function isAutoTimeEligible(task: TimelineTask): boolean {
  if (task.autoByTime === false) return false;
  const hay = `${task.tag} ${task.title}`.toLowerCase();
  if (/(pend[êe]ncia|smart\s?fit|cancelar|h[áa]bito|deus|f[ée]rias|notebooklm|separar|preparar|revisar|estudo|finan)/.test(hay)) {
    return false;
  }
  return task.autoByTime === true || /^(rotina|trabalho)$/i.test(task.tag.trim());
}

function parseHHMMToMinutes(hhmm: string): number | null {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function applyClockAutoCompletion(list: TimelineTask[]): TimelineTask[] {
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  let changed = false;
  const next = list.map((t) => {
    if (t.deleted || t.done || t.manualOverride) return t;
    if (!isAutoTimeEligible(t)) return t;
    const startMin = parseHHMMToMinutes(t.time);
    if (startMin !== null && nowMin >= startMin) {
      changed = true;
      return { ...t, done: true, autoCompleted: true };
    }
    return t;
  });
  return changed ? next : list;
}

interface ConflitosLimpezaState {
  limpo: boolean;
  origem?: string;
  removidos?: string[];
  totalRemovidos?: number;
  em?: string;
}

const ZAPIA_VACATION_CONFLICTS = [
  {
    id: 'conf-trabalho',
    title: 'Trabalho (08:00–15:30) durante férias',
    detail: '24/12, 28/12 a 31/12 e 04/01 · férias confirmadas 24/12–04/01',
    severity: 'alta' as const,
  },
  {
    id: 'conf-ciee',
    title: 'CIEE Anhanguera nos feriados (25/12 e 01/01)',
    detail: 'Comunicado CIEE (08/12) confirma recesso sem atividades no Natal e Ano Novo',
    severity: 'alta' as const,
  },
  {
    id: 'conf-estudo',
    title: 'Blocos pessoais "Estudo - Faculdade" em 24/12, 29/12 e 31/12',
    detail: 'Opcional manter ou pausar nos dias de férias',
    severity: 'media' as const,
  },
];

function getDeviceId(): string {
  if (typeof window === 'undefined') return 'ssr';
  let id = localStorage.getItem('medusa_device_id');
  if (!id) {
    id = `dev-${Math.random().toString(36).slice(2, 10)}`;
    try {
      localStorage.setItem('medusa_device_id', id);
    } catch {}
  }
  return id;
}

interface CouncilMessage {
  id: string;
  agentId: CouncilAgentId;
  author: string;
  role: string;
  stage: 'Estágio 1' | 'Estágio 2' | 'Estágio 3';
  text: string;
}

interface VacationPlan {
  id: 'leve' | 'equilibrado' | 'sprint';
  title: string;
  subtitle: string;
  badge: string;
  accentBg: string;
  accentBorder: string;
  tasks: Array<{ time: string; title: string; tag: string }>;
}

const VACATION_PLANS: VacationPlan[] = [
  {
    id: 'leve',
    title: 'Modo Leve · Recarregar',
    subtitle: 'Descanso real + 1 bloco curto de 1h no NotebookLM sem peso.',
    badge: '1h / dia',
    accentBg: 'bg-medusa-primary/12',
    accentBorder: 'border-medusa-primary/45',
    tasks: [
      { time: '09:30', title: 'Revisão leve (1h) no NotebookLM: Psicologia do Trabalho', tag: 'NotebookLM' },
      { time: '14:30', title: 'Tempo livre · descanso / lazer sem telas pesadas', tag: 'Férias' },
      { time: '20:00', title: 'Momento breve com Deus e fechamento calmo', tag: 'Hábito' },
    ],
  },
  {
    id: 'equilibrado',
    title: 'Modo Equilibrado · Recomendado',
    subtitle: '2h/dia de revisão inteligente no NotebookLM + organizar finanças/TIM.',
    badge: '2h / dia',
    accentBg: 'bg-medusa-support/15',
    accentBorder: 'border-medusa-support/50',
    tasks: [
      { time: '09:00', title: 'Bloco 1 NotebookLM: Administração da Produção (Un. I–IV)', tag: 'NotebookLM' },
      { time: '11:00', title: 'Triagem rápida de 05-Financas + decidir portabilidade TIM', tag: 'Finanças' },
      { time: '15:00', title: 'Bloco 2 NotebookLM: Gestão de Estoques / OSM', tag: 'NotebookLM' },
      { time: '19:30', title: 'Descanso livre + momento com Deus à noite', tag: 'Férias' },
    ],
  },
  {
    id: 'sprint',
    title: 'Modo Sprint · Revisão Completa',
    subtitle: '3h/dia cobrindo as 6 disciplinas-chave + preparação Fiscal/Dados.',
    badge: '3h / dia',
    accentBg: 'bg-medusa-accent/20',
    accentBorder: 'border-medusa-accent/60',
    tasks: [
      { time: '08:30', title: 'Bloco 1 NotebookLM: Estratégia de Negócio + Resumo ativo', tag: 'NotebookLM' },
      { time: '10:30', title: 'Bloco 2 NotebookLM: Fiscal Tech & Reforma Tributária (IBS/CBS)', tag: 'Carreira' },
      { time: '14:30', title: 'Prática curta de Excel / Power Query com base fictícia', tag: 'Dados' },
      { time: '17:00', title: 'Revisão do AVA Cruzeiro do Sul + descanso completo à noite', tag: 'Faculdade' },
    ],
  },
];

const NOTEBOOKS_FERIAS = [
  {
    title: 'Psicologia do Trabalho: Motivação e Teorias',
    disciplina: 'Psicologia do Trabalho',
    foco: 'Revisão leve de comportamento organizacional e motivação',
    topicos: ['Teorias motivacionais', 'Clima e cultura', 'Liderança de equipes'],
    min: 20,
    url: 'https://gemini.google.com/notebook/92cdcffb-7194-40c9-91da-2da7fe5a1e66',
  },
  {
    title: 'Administração da Produção e Sistemas Produtivos',
    disciplina: 'Adm. da Produção',
    foco: 'Processos produtivos e indicadores operacionais',
    topicos: ['Sistemas de produção', 'PCP', 'Eficiência e capacidade'],
    min: 25,
    url: 'https://gemini.google.com/notebook/5a7f4789-4869-4c07-934d-aedaa22f499c',
  },
  {
    title: 'Gestão e Avaliação de Estoques',
    disciplina: 'Logística e Operações',
    foco: 'Métodos de estoque aplicáveis ao contexto industrial',
    topicos: ['Curva ABC', 'Ponto de pedido', 'PEPS, UEPS e custo médio'],
    min: 20,
    url: 'https://gemini.google.com/notebook/4e1f8023-31f2-45b8-870a-56b1eb287d2f',
  },
  {
    title: 'Processo Produtivo e Adm. da Produção',
    disciplina: 'Adm. da Produção',
    foco: 'Leitura complementar rápida sobre fluxo produtivo e qualidade',
    topicos: ['Fluxograma', 'Gargalos e balanceamento', 'Qualidade total'],
    min: 15,
    url: 'https://gemini.google.com/notebook/5a7f4789-4869-4c07-934d-aedaa22f499c',
  },
  {
    title: 'Organização, Sistemas e Métodos',
    disciplina: 'OSM',
    foco: 'Padronização e automação de rotinas administrativas',
    topicos: ['Modelagem de processos', 'Organogramas', 'Melhoria contínua'],
    min: 15,
    url: 'https://gemini.google.com/notebook/074d0eb0-6f4d-47c6-8be0-b7de2b952fb9',
  },
  {
    title: 'Fiscal Tech, Reforma Tributária e Vestibulares',
    disciplina: 'Fiscal & Carreira',
    foco: 'Reforma Tributária voltada para efetivação na TOPPAN',
    topicos: ['IBS e CBS', 'Automação fiscal e dados', 'Atualidades'],
    min: 25,
    url: 'https://gemini.google.com/notebook/8e4344c5-0552-427b-84ca-893e45ccc9f1',
  },
  {
    title: 'Estratégia de Negócio: Da Oportunidade ao Mercado',
    disciplina: 'Estratégia Empresarial',
    foco: 'Visão executiva leve para repertório de negócio',
    topicos: ['Proposta de valor', 'Segmentação', 'Vantagem competitiva'],
    min: 15,
    url: 'https://gemini.google.com/notebook/eb5d26b5-2333-4ede-861a-ede3236fe89b',
  },
  {
    title: 'Gestão de Marketing',
    disciplina: 'Marketing',
    foco: 'Fundamentos de marca e relacionamento',
    topicos: ['4 Ps', 'Comportamento do consumidor', 'Posicionamento'],
    min: 15,
    url: 'https://notebooklm.google.com/',
  },
  {
    title: 'Business Model Canvas: Channels & Relationships',
    disciplina: 'Modelagem de Negócios',
    foco: 'Referência rápida de estrutura de valor e canais',
    topicos: ['Canais', 'Relacionamento', 'Integração Canvas'],
    min: 15,
    url: 'https://notebooklm.google.com/',
  },
  {
    title: 'Estudo - Vestibular',
    disciplina: 'ENEM 2027',
    foco: 'Manutenção opcional sem pressão',
    topicos: ['Interpretação', 'Plano 2027', 'Questões base'],
    min: 15,
    url: 'https://notebooklm.google.com/',
  },
];

const QUICK_SHORTCUTS = [
  { label: 'Faculdade AVA', icon: 'school', url: 'https://novoportal.cruzeirodosul.edu.br/' },
  { label: 'NotebookLM', icon: 'auto_stories', url: 'https://notebooklm.google.com/' },
  { label: 'Gmail IA-Hub', icon: 'mail', url: 'https://mail.google.com/mail/u/0/#label/IA-Hub' },
  { label: 'Google Drive', icon: 'folder', url: 'https://drive.google.com/' },
  { label: 'ChatGPT', icon: 'forum', url: 'https://chatgpt.com/' },
  { label: 'Claude', icon: 'psychology', url: 'https://claude.ai/' },
  { label: 'Gemini', icon: 'auto_awesome', url: 'https://gemini.google.com/' },
];

const DEFAULT_TIMELINE: TimelineTask[] = [
  { id: 't1', time: '06:20', title: 'Acordar e se arrumar (30–40 min) · saída 07:05', tag: 'Rotina', done: false, autoByTime: true },
  { id: 't2', time: '08:00', title: 'Expediente TOPPAN (saída às 14:00)', tag: 'Trabalho', done: false, autoByTime: true },
  { id: 't3', time: '14:50', title: 'Chegada do ônibus + cancelar Smart Fit presencialmente (21/12)', tag: 'Pendência', done: false, autoByTime: false },
  { id: 't4', time: '16:30', title: 'Separar matérias prioritárias no NotebookLM (férias 24/12–04/01)', tag: 'Férias', done: false, autoByTime: false },
  { id: 't5', time: '21:30', title: 'Momento calmo com Deus e fechar o dia', tag: 'Hábito', done: false, autoByTime: false },
];

async function callIaHub(payload: Record<string, unknown>) {
  const res = await fetch('/api/iahub', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

function addOneHour(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h)) return '17:00';
  const nextH = Math.min(23, h + 1);
  return `${String(nextH).padStart(2, '0')}:${String(Number.isNaN(m) ? 0 : m).padStart(2, '0')}`;
}

export function ConselhoHubContainer({
  externalTab,
}: {
  externalTab?: HubTab;
} = {}) {
  const { setIslandState, setActiveRoute } = useShell();
  const { items: agendaItems, addExternalItem } = useAgenda();
  const { os } = usePersonalOS();
  const { metaAguaMl, smartFitActive, councilTop3 } = useMedusaLiveProfile();

  const [internalTab, setInternalTab] = useState<HubTab>('fluxo');
  const activeTab = externalTab ?? internalTab;
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [transitionPhase, setTransitionPhase] = useState<'idle' | 'exiting' | 'entering'>('idle');
  const [transitionDir, setTransitionDir] = useState<'forward' | 'backward'>('forward');
  const transitionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Hidratação com Copo Animado + quantidade personalizada (hidratação segura pós-mount para evitar mismatch SSR)
  const [aguaMl, setAguaMl] = useState<number>(0);
  const [customMl, setCustomMl] = useState('250');
  const [splashKey, setSplashKey] = useState(0);
  const [tightDayMode, setTightDayMode] = useState(false);
  const [nightNote, setNightNote] = useState('');
  const [nightSaved, setNightSaved] = useState(false);
  const metaAgua = metaAguaMl;
  const [clima, setClima] = useState<{
    temp: number;
    min: number;
    max: number;
    rainProb: number;
    wind: number;
    label: string;
    isAlert: boolean;
  } | null>(null);

  useEffect(() => {
    fetch('/api/clima')
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok) setClima(d);
      })
      .catch(() => {});
  }, []);

  // Linha do Tempo conectada à Agenda do Medusa (hidratação segura pós-mount)
  const [tasks, setTasks] = useState<TimelineTask[]>(DEFAULT_TIMELINE);
  const localHydratedRef = useRef(false);
  const [newTaskTime, setNewTaskTime] = useState('16:00');
  const [newTaskTitle, setNewTaskTitle] = useState('');

  // Sugestão inteligente executável
  const [smartSuggestion, setSmartSuggestion] = useState(
    'Montar roteiro leve de férias (24/12 a 04/01) revisando Adm. da Produção e Psicologia do Trabalho no Gemini NotebookLM.'
  );
  const [executingSuggestion, setExecutingSuggestion] = useState(false);
  const [suggestionResult, setSuggestionResult] = useState<string | null>(null);

  // Sala do Conselho + Mascotes + Voz + Filtros
  const [councilTopic, setCouncilTopic] = useState('');
  const [councilFilterAgent, setCouncilFilterAgent] = useState<CouncilAgentId | 'all'>('all');
  const [councilFilterStage, setCouncilFilterStage] = useState<'all' | 'Estágio 1' | 'Estágio 2' | 'Estágio 3'>('all');
  const [councilMessages, setCouncilMessages] = useState<CouncilMessage[]>([
    {
      id: 'init-gemini',
      agentId: 'gemini',
      author: 'Gemini',
      role: 'A Estrategista · Coruja',
      stage: 'Estágio 1',
      text: 'Agora estou conectada ao seu Medusa inteiro: vejo suas tarefas do Hoje, a Agenda e os demais domínios. Recomendo o Modo Equilibrado nas férias (24/12 a 04/01).',
    },
    {
      id: 'init-qwen',
      agentId: 'qwen',
      author: 'Qwen-3.8',
      role: 'Advogado do Diabo · Corvo',
      stage: 'Estágio 2',
      text: 'Se você tentar estudar no Natal ou Ano Novo vai se frustrar. Proteja 24, 25 e 31 como descanso total e concentre o NotebookLM nos dias livres.',
    },
  ]);
  const [thinkingAgent, setThinkingAgent] = useState<CouncilAgentId | null>(null);
  const [thinkingLabel, setThinkingLabel] = useState('');
  const [debateRunning, setDebateRunning] = useState(false);

  // Reação emocional dinâmica da Coruja (alegre, pensativo, alerta, comemorando, falando)
  const [heroMood, setHeroMood] = useState<MascotMood>('idle');
  const heroMoodTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggerHeroMood = (nextMood: MascotMood, durationMs = 2600) => {
    if (heroMoodTimer.current) clearTimeout(heroMoodTimer.current);
    setHeroMood(nextMood);
    if (nextMood !== 'idle') {
      heroMoodTimer.current = setTimeout(() => setHeroMood('idle'), durationMs);
    }
  };

  // Snapshot 360° vivo de Finanças, Educação, Corpo, Agenda e E-mail
  const modulosSnapshot = useModulosSnapshot360(aguaMl, metaAgua);
  const cloudHydratedRef = useRef(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [conflitosLimpeza, setConflitosLimpeza] = useState<ConflitosLimpezaState | null>(null);
  const [dismissedConflicts, setDismissedConflicts] = useState(false);
  const [cleaningConflicts, setCleaningConflicts] = useState(false);

  // Férias: 3 modelos de foco
  const [selectedVacationId, setSelectedVacationId] = useState<'leve' | 'equilibrado' | 'sprint' | null>(null);
  const [applyingCal, setApplyingCal] = useState(false);

  // Hidrata localStorage somente após o mount no cliente e escuta mudanças de outras abas (Agenda/Corpo)
  useEffect(() => {
    const syncLocal = () => {
      try {
        const savedDate = localStorage.getItem('medusa_agua_date');
        const today = new Date().toISOString().slice(0, 10);
        if (savedDate === today) {
          const ml = Number(localStorage.getItem('medusa_agua_ml') || 0);
          if (!Number.isNaN(ml) && ml >= 0) setAguaMl(ml);
        }
        const raw = localStorage.getItem('medusa_iahub_timeline_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setTasks(applyClockAutoCompletion(parsed));
          }
        } else {
          setTasks((prev) => applyClockAutoCompletion(prev));
        }
      } catch {}
      localHydratedRef.current = true;
    };
    syncLocal();
    const clockInterval = setInterval(() => {
      setTasks((prev) => applyClockAutoCompletion(prev));
    }, 60_000);
    window.addEventListener('medusa:sync-local', syncLocal);
    return () => {
      clearInterval(clockInterval);
      window.removeEventListener('medusa:sync-local', syncLocal);
    };
  }, []);

  useEffect(() => {
    if (!localHydratedRef.current) return;
    try {
      localStorage.setItem('medusa_iahub_timeline_v1', JSON.stringify(tasks));
    } catch {}
  }, [tasks]);

  useEffect(() => {
    if (!localHydratedRef.current) return;
    try {
      localStorage.setItem('medusa_agua_date', new Date().toISOString().slice(0, 10));
      localStorage.setItem('medusa_agua_ml', String(aguaMl));
    } catch {}
  }, [aguaMl]);

  // Sincronização inicial com Cloudflare D1 (PC + celular espelhados)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const r = await callIaHub({ action: 'medusa_cloud_load' });
        if (!active) return;
        if (r?.ok) {
          if (r.conflitosLimpeza) setConflitosLimpeza(r.conflitosLimpeza);
          if (r.cloudState) {
            const cs = r.cloudState;
            const today = new Date().toISOString().slice(0, 10);
            if (cs.aguaDate === today && typeof cs.aguaMl === 'number') {
              setAguaMl((prev) => Math.max(prev, cs.aguaMl));
            }
            if (Array.isArray(cs.tasks) && cs.tasks.length > 0) {
              setTasks(applyClockAutoCompletion(cs.tasks));
            }
            if (cs.selectedVacationId) {
              setSelectedVacationId(cs.selectedVacationId);
            }
          }
          setCloudSynced(true);
        }
      } catch {}
      finally {
        cloudHydratedRef.current = true;
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Auto-sync debounced (800ms) para Cloudflare D1 sempre que água, tarefas ou férias mudam
  useEffect(() => {
    if (!cloudHydratedRef.current) return;
    const timer = setTimeout(async () => {
      try {
        const res = await callIaHub({
          action: 'medusa_cloud_save',
          aguaDate: new Date().toISOString().slice(0, 10),
          aguaMl,
          tasks,
          selectedVacationId,
          modulesSnapshot: modulosSnapshot,
          updatedAt: new Date().toISOString(),
        });
        if (res?.ok) setCloudSynced(true);
      } catch {}
    }, 800);
    return () => clearTimeout(timer);
  }, [aguaMl, tasks, selectedVacationId, modulosSnapshot]);

  const showNotice = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner((cur) => (cur === msg ? null : cur)), 3800);
  };

  // Snapshot vivo de TODOS os domínios do Medusa para o Conselho realmente saber de tudo!
  const buildSiteWideContext = () => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const todayAgenda = agendaItems
      .filter((it) => it.date === todayIso && it.status !== 'cancelled')
      .slice(0, 6)
      .map((it) => `${it.startTime || 'dia'} ${it.title}`)
      .join('; ');
    const openTimeline = tasks
      .filter((t) => !t.done)
      .slice(0, 6)
      .map((t) => `${t.time} ${t.title}`)
      .join('; ');
    const osTasks = os.taskViews();
    const overdue = osTasks.filter((t) => t.overdue).length;

    return [
      `Hidratacao/Corpo: ${modulosSnapshot.corpo.aguaMl}/${modulosSnapshot.corpo.metaAgua}ml (${modulosSnapshot.corpo.pctAgua}%), ${modulosSnapshot.corpo.sessoesRegistradas} sessoes`,
      `Financas: Livre R$${modulosSnapshot.financas.livreTotal} (${modulosSnapshot.financas.livrePercent}%), sustento ${modulosSnapshot.financas.runwayDays}d, ${modulosSnapshot.financas.anomaliasAbertas} anomalias`,
      `Educacao: ${modulosSnapshot.educacao.trilhaAtiva} - ${modulosSnapshot.educacao.disciplinaAtiva} (${modulosSnapshot.educacao.topicoFoco})`,
      `Linha do Tempo aberta: ${openTimeline || 'nenhuma'}`,
      `Agenda Medusa hoje (${modulosSnapshot.agendaHojeCount}): ${todayAgenda || 'sem blocos extras'}`,
      `Tarefas PersonalOS: ${osTasks.length} total (${overdue} atrasadas)`,
      `E-mails nao lidos no Medusa: ${modulosSnapshot.emailsNaoLidos}`,
    ].join(' | ');
  };

  // Envia uma tarefa adicionada também para a aba Agenda do Medusa!
  const syncTaskToMedusaAgenda = (
    id: string,
    time: string,
    title: string,
    domain: 'personal' | 'education' | 'body' | 'finance' = 'personal',
    sourceType: 'task' | 'finance_deadline' | 'review' = 'task'
  ) => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const start = /^\d{2}:\d{2}$/.test(time) ? time : '16:00';
    const nowIso = new Date().toISOString();
    const categoryByDomain = {
      personal: { cat: 'cat-pessoal', color: 'primary' },
      education: { cat: 'cat-estudo', color: 'primary' },
      body: { cat: 'cat-saude', color: 'support' },
      finance: { cat: 'cat-financas', color: 'accent' },
    }[domain];

    addExternalItem({
      id: `iahub-${id}`,
      title,
      kind: 'time_block',
      domain,
      categoryId: categoryByDomain.cat,
      colorId: categoryByDomain.color,
      date: todayIso,
      startTime: start,
      endTime: addOneHour(start),
      durationMinutes: 60,
      source: { sourceType, sourceId: id, sourceLabel: 'Conselho IA' },
      status: 'scheduled',
      description: 'Adicionado pelo Conselho IA no Hoje (sincronizado com a nuvem).',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  };

  const handleSelectTab = (next: HubTab) => {
    if (next === activeTab) return;
    if (transitionTimer.current) clearTimeout(transitionTimer.current);
    const dir: 'forward' | 'backward' = TAB_ORDER[next] > TAB_ORDER[activeTab] ? 'forward' : 'backward';
    setTransitionDir(dir);
    setTransitionPhase('exiting');
    setIslandState('processing');
    playFeedback('navigation');
    transitionTimer.current = setTimeout(() => {
      setInternalTab(next);
      setTransitionPhase('entering');
      transitionTimer.current = setTimeout(() => {
        setTransitionPhase('idle');
        setIslandState('idle');
      }, 260);
    }, 100);
  };

  const tabMotionClass =
    transitionPhase === 'exiting'
      ? transitionDir === 'forward'
        ? 'track-exit-left'
        : 'track-exit-right'
      : transitionPhase === 'entering'
        ? transitionDir === 'forward'
          ? 'track-enter-from-right'
          : 'track-enter-from-left'
        : '';

  const handleAddWater = async (ml: number) => {
    const amount = Math.max(10, Math.min(3000, Math.round(ml)));
    const nextTotal = aguaMl + amount;
    setAguaMl(nextTotal);
    setSplashKey((k) => k + 1);
    playFeedback('success');
    setIslandState('success');
    setTimeout(() => setIslandState('idle'), 900);
    if (nextTotal >= metaAgua) {
      triggerHeroMood('comemorando', 3800);
      showNotice(`Meta de ${metaAgua} ml batida! A Coruja está comemorando!`);
    } else {
      triggerHeroMood('alegre', 2200);
      showNotice(`+${amount} ml adicionados ao copo!`);
    }
    try {
      const r = await callIaHub({ action: 'agua', ml: amount });
      if (r?.ok && typeof r.agua === 'number') setAguaMl((prev) => Math.max(prev, r.agua));
    } catch {}
  };

  const toggleTask = (id: string) => {
    const now = new Date().toISOString();
    const deviceId = getDeviceId();
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextDone = !t.done;
        playFeedback(nextDone ? 'checkpoint' : 'toggle');
        if (nextDone) triggerHeroMood('comemorando', 2800);
        return {
          ...t,
          done: nextDone,
          autoCompleted: false,
          manualOverride: !nextDone && isAutoTimeEligible(t),
          updatedAt: now,
          deviceId,
        };
      })
    );
  };

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTaskTitle.trim();
    if (!clean) return;
    const id = `u-${Date.now()}`;
    const timeVal = newTaskTime || '16:00';
    const now = new Date().toISOString();
    setTasks((prev) => [
      ...prev,
      { id, time: timeVal, title: clean, tag: 'Agenda', done: false, updatedAt: now, deviceId: getDeviceId(), deleted: false },
    ]);
    syncTaskToMedusaAgenda(id, timeVal, clean);
    setNewTaskTitle('');
    playFeedback('success');
    showNotice('Tarefa adicionada em Hoje e na Agenda.');
  };

  const removeTask = (id: string) => {
    const now = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, deleted: true, updatedAt: now, deviceId: getDeviceId() } : t))
    );
    playFeedback('navigation');
  };

  const handleCleanVacationConflicts = async () => {
    setCleaningConflicts(true);
    setIslandState('processing');
    try {
      const r = await callIaHub({ action: 'limpar_conflitos_ferias' });
      if (r?.ok && r.limpo) {
        setConflitosLimpeza(r);
        triggerHeroMood('comemorando', 3200);
        playFeedback('success');
        showNotice(`Conflitos de férias limpos na Google Agenda (${r.totalRemovidos ?? 0} eventos removidos).`);
      } else {
        showNotice('Para limpar direto no Google Calendar, clique em Executar -> limparConflitosFeriasAgendaIAHub no Apps Script.');
      }
    } finally {
      setCleaningConflicts(false);
      setIslandState('idle');
    }
  };

  const handleExecuteSuggestion = async () => {
    setExecutingSuggestion(true);
    setIslandState('processing');
    try {
      const r = await callIaHub({ action: 'executar_sugestao', texto: smartSuggestion });
      const resText =
        r?.ok && r.resultado
          ? r.resultado
          : '1) Abra Adm. da Produção no NotebookLM e gere 5 perguntas-chave.\n2) Revise Psicologia do Trabalho por 30 min sem distrações.\n3) Conclua o bloco na Linha do Tempo.';
      setSuggestionResult(resText);
      const id = `ai-${Date.now()}`;
      setTasks((prev) => [
        ...prev,
        { id, time: '16:00', title: smartSuggestion.slice(0, 90), tag: 'IA Executou', done: false },
      ]);
      syncTaskToMedusaAgenda(id, '16:00', smartSuggestion.slice(0, 90));
      playFeedback('success');
      setIslandState('success');
      showNotice('Sugestão executada e sincronizada com a Agenda!');
    } finally {
      setExecutingSuggestion(false);
      setTimeout(() => setIslandState('idle'), 900);
    }
  };

  const handleStartLiveDebate = async () => {
    const baseTopic =
      councilTopic.trim() ||
      'Analisar meu dia e minhas férias (24/12 a 04/01) considerando tudo que está no Medusa';
    const fullTopic = `${baseTopic} | Contexto vivo do Medusa: ${buildSiteWideContext()}`;
    setDebateRunning(true);
    setCouncilFilterAgent('all');
    setCouncilFilterStage('all');
    setCouncilMessages([]);
    setIslandState('processing');
    playFeedback('navigation');

    const pushMsg = (agentId: CouncilAgentId, stage: 'Estágio 1' | 'Estágio 2' | 'Estágio 3', text: string) => {
      const m = COUNCIL_MASCOTS[agentId];
      setCouncilMessages((prev) => [
        ...prev,
        {
          id: `${agentId}-${stage}-${Date.now()}`,
          agentId,
          author: m.name,
          role: `${m.role} · ${m.animal}`,
          stage,
          text,
        },
      ]);
    };

    try {
      setThinkingAgent('gemini');
      setThinkingLabel('Coruja (Gemini) está lendo todo o seu Medusa...');
      const rA = await callIaHub({ action: 'conselho_passo', passo: 'r1_gemini', payload: { topico: fullTopic } });
      const txtA = rA?.ok ? rA.texto : 'Li suas tarefas e agenda no Medusa. Recomendo manter 1 a 2 blocos leves no NotebookLM nas férias e preservar o descanso.';
      pushMsg('gemini', 'Estágio 1', txtA);

      setThinkingAgent('gpt');
      setThinkingLabel('Raposa (GPT-OSS) está avaliando prazos, finanças e estudos...');
      const rB = await callIaHub({ action: 'conselho_passo', passo: 'r1_gpt', payload: { topico: fullTopic } });
      const txtB = rB?.ok ? rB.texto : 'Priorize cancelar a Smart Fit amanhã, revisar 05-Financas em 20 min e focar em Adm. da Produção e Fiscal Tech.';
      pushMsg('gpt', 'Estágio 1', txtB);

      setThinkingAgent('qwen');
      setThinkingLabel('Corvo (Qwen · Advogado do Diabo) está caçando furos...');
      const rC = await callIaHub({ action: 'conselho_passo', passo: 'r1_qwen', payload: { topico: fullTopic } });
      const txtC = rC?.ok ? rC.texto : 'Não encha os dias 24, 25 e 31 de tarefas. Férias lotadas viram frustração em dois dias.';
      pushMsg('qwen', 'Estágio 1', txtC);

      setThinkingAgent('qwen');
      setThinkingLabel('Estágio 2 (Karpathy): Revisão Anonimizada das propostas A, B e C...');
      const rCrit = await callIaHub({
        action: 'conselho_passo',
        passo: 'r2_anon',
        payload: { topico: fullTopic, a: txtA, b: txtB, c: txtC },
      });
      const txtCrit = rCrit?.ok ? rCrit.texto : 'Combine o corte de excessos da Proposta C com a revisão leve da Proposta A.';
      pushMsg('qwen', 'Estágio 2', txtCrit);

      setThinkingAgent('gemini');
      setThinkingLabel('Estágio 3 (Chairman): Consolidando decisão final...');
      const rSin = await callIaHub({
        action: 'conselho_passo',
        passo: 'r3_sintese',
        payload: { topico: fullTopic, a: txtA, b: txtB, c: txtC, critica: txtCrit },
      });
      const txtSin = rSin?.ok ? rSin.texto : '1) Feriados livres.\n2) 1–2 blocos curtos no NotebookLM nos dias úteis das férias.\n3) Claude mantido poupado.';
      pushMsg('gemini', 'Estágio 3', txtSin);

      playFeedback('success');
      setIslandState('success');
      showNotice('Debate concluído com visão de todos os domínios do Medusa!');
    } finally {
      setThinkingAgent(null);
      setThinkingLabel('');
      setDebateRunning(false);
      setTimeout(() => setIslandState('idle'), 1000);
    }
  };

  const handleSelectVacationPlan = (plan: VacationPlan) => {
    setSelectedVacationId(plan.id);
    const mapped: TimelineTask[] = plan.tasks.map((t, idx) => {
      const id = `vac-${plan.id}-${idx}-${Date.now()}`;
      syncTaskToMedusaAgenda(id, t.time, t.title);
      return { id, time: t.time, title: t.title, tag: t.tag, done: false };
    });
    setTasks(mapped);
    playFeedback('success');
    setIslandState('success');
    setTimeout(() => setIslandState('idle'), 900);
    showNotice(`${plan.title} aplicado na Linha do Tempo e na Agenda do Medusa!`);
  };

  const handleApplyVacationToCalendar = async () => {
    const chosen = VACATION_PLANS.find((p) => p.id === selectedVacationId) || VACATION_PLANS[1];
    setApplyingCal(true);
    setIslandState('processing');
    try {
      const amanha = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10);
      const blocos = chosen.tasks.map((t) => ({
        data: amanha,
        inicio: t.time,
        fim: addOneHour(t.time),
        titulo: t.title,
      }));
      const r = await callIaHub({ action: 'aplicar_agenda', blocos });
      showNotice(r?.mensagem || 'Blocos sincronizados com a Google Agenda!');
      playFeedback('success');
    } finally {
      setApplyingCal(false);
      setIslandState('idle');
    }
  };

  const visibleTasks = useMemo(() => tasks.filter((t) => !t.deleted), [tasks]);
  const pctAgua = Math.min(100, Math.round((aguaMl / metaAgua) * 100));
  const doneCount = visibleTasks.filter((t) => t.done).length;
  const pctDay = visibleTasks.length > 0 ? Math.round((doneCount / visibleTasks.length) * 100) : 0;

  const filteredCouncilMessages = useMemo(() => {
    return councilMessages.filter((m) => {
      if (councilFilterAgent !== 'all' && m.agentId !== councilFilterAgent) return false;
      if (councilFilterStage !== 'all' && m.stage !== councilFilterStage) return false;
      return true;
    });
  }, [councilMessages, councilFilterAgent, councilFilterStage]);

  return (
    <div className="study-stage-enter w-full flex flex-col gap-5">
      {statusBanner && (
        <div className="summary-item-rise px-4 py-2.5 rounded-xl bg-medusa-primary/15 border border-medusa-primary/35 text-[12.5px] text-text-primary flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px] text-[#2A7A73] dark:text-medusa-primary">check_circle</span>
            <span>{statusBanner}</span>
          </span>
          <button type="button" onClick={() => setStatusBanner(null)} className="text-[11px] text-text-muted hover:text-text-primary">
            Fechar
          </button>
        </div>
      )}

      <div className={tabMotionClass}>
        {/* ================= ABA 1: FLUXO & COPO ================= */}
        {activeTab === 'fluxo' && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Copo de Água Animado + quantidade personalizada */}
              <div className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-text-primary">
                    Água
                  </span>
                  <span className="text-[11px] font-mono font-semibold text-[#2A7A73] dark:text-medusa-primary tabular-nums">
                    {pctAgua}%
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <CopoAguaAnimado ml={aguaMl} meta={metaAgua} splashKey={splashKey} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xl font-bold text-text-primary tabular-nums">{aguaMl} ml</div>
                    <div className="text-[12px] text-text-muted">Meta diária: {metaAgua} ml</div>
                    <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
                      {[200, 300, 500].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => handleAddWater(val)}
                          className="btn-interactive px-2.5 py-1 rounded-lg bg-medusa-primary/15 hover:bg-medusa-primary/25 border border-medusa-primary/35 text-[11.5px] font-semibold text-text-primary"
                        >
                          +{val} ml
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const parsed = Number(customMl);
                    if (parsed > 0) handleAddWater(parsed);
                  }}
                  className="flex items-center gap-2 pt-2 border-t border-border/50"
                >
                  <input
                    type="number"
                    min={10}
                    max={3000}
                    step={10}
                    value={customMl}
                    onChange={(e) => setCustomMl(e.target.value)}
                    aria-label="Quantidade personalizada de água em ml"
                    placeholder="ml"
                    className="w-24 px-3 py-1.5 rounded-xl bg-surface-secondary/70 border border-border/70 text-[12.5px] text-text-primary tabular-nums focus:outline-none focus:border-medusa-primary"
                  />
                  <button
                    type="submit"
                    className="btn-interactive px-3 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold shadow-subtle"
                  >
                    Encher copo
                  </button>
                </form>
              </div>

              {/* Sugestão Inteligente Executável com Mascote Coruja */}
              <div className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <MascotAvatar
                      id="gemini"
                      instanceId="hoje-suggestion"
                      size={56}
                      speaking={executingSuggestion}
                      mood={executingSuggestion ? 'pensativo' : heroMood}
                      expandOnSpeak
                      interactive
                    />
                    <div>
                      <div className="text-[14px] font-semibold text-text-primary">Coruja (Gemini)</div>
                      <span className="text-[11px] text-text-muted">Sugestão do dia</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakAsMascot('gemini', smartSuggestion, undefined, 'hoje-suggestion')}
                    title="Ouvir a Coruja"
                    className="p-2 rounded-xl bg-surface-secondary/70 border border-border/60 text-text-muted hover:text-text-primary"
                  >
                    <span className="material-symbols-outlined text-[16px]">volume_up</span>
                  </button>
                </div>

                <p className="text-[13px] text-text-secondary leading-relaxed">{smartSuggestion}</p>

                {suggestionResult && (
                  <div className="summary-item-rise p-3 rounded-xl bg-surface-secondary/60 border border-border/60 text-[12px] text-text-primary whitespace-pre-line">
                    {suggestionResult}
                  </div>
                )}

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={executingSuggestion}
                    onClick={handleExecuteSuggestion}
                    className="btn-interactive px-4 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold shadow-subtle flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                    <span>{executingSuggestion ? 'Executando...' : 'Executar agora'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('ferias')}
                    className="btn-interactive px-3.5 py-2 rounded-xl bg-surface-secondary/70 border border-border/70 text-[12px] font-medium text-text-primary"
                  >
                    3 modos de férias
                  </button>
                </div>
              </div>
              {councilTop3.length > 0 && (
                <div className="pt-2 border-t border-border/50 flex items-center gap-2 flex-wrap text-[11.5px] text-text-secondary">
                  <span className="font-semibold text-text-primary">Conselho na nuvem:</span>
                  {councilTop3.map((t, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-lg bg-surface-secondary border border-border/60">
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Alerta de conflitos nas férias (oculta automaticamente quando já limpo) */}
            {!dismissedConflicts && !conflitosLimpeza?.limpo && (
              <div className="summary-item-rise rounded-2xl p-4 border shadow-subtle flex flex-col gap-3 bg-medusa-accent/12 border-medusa-accent/45">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <MascotAvatar id="zapia" size={38} mood="alerta" />
                    <div>
                      <div className="text-[13.5px] font-semibold text-text-primary">
                        Conflitos nas férias (24/12 a 04/01)
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={cleaningConflicts}
                      onClick={handleCleanVacationConflicts}
                      className="btn-interactive px-3 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold disabled:opacity-60"
                    >
                      {cleaningConflicts ? 'Limpando...' : 'Limpar na Agenda'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDismissedConflicts(true)}
                      className="text-[11.5px] text-text-muted hover:text-text-primary px-2 py-1"
                    >
                      Ocultar
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {ZAPIA_VACATION_CONFLICTS.map((c) => (
                    <div
                      key={c.id}
                      className="p-2.5 rounded-xl bg-surface/80 border border-border/60 text-[11.5px]"
                    >
                      <div className="font-medium text-text-primary flex items-center gap-1.5">
                        <span
                          className={`material-symbols-outlined text-[14px] ${
                            conflitosLimpeza?.limpo && c.severity === 'alta'
                              ? 'text-[#2E6F40] dark:text-medusa-support'
                              : 'text-medusa-alert'
                          }`}
                        >
                          {conflitosLimpeza?.limpo && c.severity === 'alta' ? 'check_circle' : 'event_busy'}
                        </span>
                        <span className={conflitosLimpeza?.limpo && c.severity === 'alta' ? 'line-through text-text-muted' : ''}>
                          {c.title}
                        </span>
                      </div>
                      <div className="text-[11px] text-text-muted mt-1">{c.detail}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Card compacto de Clima Real · Jundiaí (sempre ativo) */}
            {clima && (
              <div
                className={`rounded-2xl px-4 py-3 border flex items-center justify-between gap-3 flex-wrap ${
                  clima.isAlert
                    ? 'bg-medusa-accent/15 border-medusa-accent/55'
                    : 'bg-surface border-border/70'
                }`}
              >
                <div className="flex items-center gap-2.5 text-[12.5px]">
                  <span className="material-symbols-outlined text-[18px] text-medusa-primary">
                    {clima.isAlert ? 'thunderstorm' : 'partly_cloudy_day'}
                  </span>
                  <span className="font-semibold text-text-primary">Jundiaí · {clima.temp}°C</span>
                  <span className="text-text-secondary">
                    {clima.label} ({clima.min}°–{clima.max}°C)
                  </span>
                </div>
                <div className="text-[11.5px] font-mono text-text-muted flex items-center gap-3">
                  <span>Chuva: {clima.rainProb}%</span>
                  <span>Vento: {clima.wind} km/h</span>
                  {clima.isAlert && (
                    <span className="px-2 py-0.5 rounded-full bg-medusa-alert/15 text-medusa-alert font-semibold">
                      Atenção no trajeto
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Mapa visual e trajeto com GPS na guia Hoje */}
            <MapaTrajetoHojeCard />

            {/* Prioridades de hoje */}
            <div className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-[15px] font-semibold text-text-primary">
                  Prioridades de hoje
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    playFeedback('action');
                    setTightDayMode((v) => !v);
                  }}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition-colors ${
                    tightDayMode
                      ? 'bg-medusa-primary text-[#1C2420] border-medusa-primary'
                      : 'bg-surface-secondary border-border/70 text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {tightDayMode ? 'Dia apertado: ativo (só essencial)' : 'Modo dia apertado'}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {getSmartActionsForNow({
                  aguaMl,
                  rainProb: clima?.rainProb,
                  smartFitCancelled: !smartFitActive,
                })
                  .slice(0, tightDayMode ? 2 : 4)
                  .map((act) => (
                  <div
                    key={act.id}
                    className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                      act.priority === 'alta'
                        ? 'bg-medusa-primary/10 border-medusa-primary/45'
                        : 'bg-surface-secondary/45 border-border/60'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="text-[13px] font-semibold text-text-primary">{act.title}</div>
                      <p className="text-[12px] text-text-secondary leading-snug">{act.reason}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveRoute(act.route)}
                      className="self-start px-3 py-1 rounded-lg bg-surface border border-border/70 hover:border-medusa-primary text-[11.5px] font-medium text-text-primary"
                    >
                      {act.actionLabel}
                    </button>
                  </div>
                ))}
              </div>
              {councilTop3.length > 0 && (
                <div className="pt-2 border-t border-border/50 flex items-center gap-2 flex-wrap text-[11.5px] text-text-secondary">
                  <span className="font-semibold text-text-primary">Conselho na nuvem:</span>
                  {councilTop3.map((t, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-lg bg-surface-secondary border border-border/60">
                      {t}
                    </span>
                  ))}
                </div>
              )}

              {/* Fechamento rápido do dia (30s) */}
              <div className="pt-2 border-t border-border/50 flex items-center gap-2 flex-wrap">
                <input
                  type="text"
                  value={nightNote}
                  onChange={(e) => {
                    setNightNote(e.target.value);
                    setNightSaved(false);
                  }}
                  placeholder="Fechamento do dia (ex.: o que deu certo hoje / hora que vou dormir)..."
                  className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/70 text-[12px] text-text-primary outline-none focus:border-medusa-primary"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!nightNote.trim()) return;
                    try {
                      const key = 'medusa_night_checkins_v1';
                      const raw = localStorage.getItem(key);
                      const arr = raw ? JSON.parse(raw) : [];
                      const todayIso = new Date().toISOString().slice(0, 10);
                      const next = [
                        { date: todayIso, note: nightNote.trim(), aguaMl, doneCount },
                        ...(Array.isArray(arr) ? arr.filter((x: { date: string }) => x.date !== todayIso) : []),
                      ].slice(0, 90);
                      localStorage.setItem(key, JSON.stringify(next));
                      setNightSaved(true);
                      playFeedback('success');
                    } catch {}
                  }}
                  className="px-3 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[11.5px] font-semibold shrink-0"
                >
                  {nightSaved ? 'Salvo ✓' : 'Salvar fechamento'}
                </button>
              </div>
            </div>

            {/* Linha do Tempo Interativa */}
            <div className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[15px] font-semibold text-text-primary">
                  Ritmo de Hoje ({doneCount}/{visibleTasks.length} · {pctDay}%)
                </h2>
                <div className="w-28 h-2 rounded-full bg-surface-secondary overflow-hidden">
                  <div
                    className="h-full bg-medusa-support rounded-full transition-all duration-500"
                    style={{ width: `${pctDay}%` }}
                  />
                </div>
              </div>

              <div className="relative pl-7 flex flex-col gap-3">
                <div className="absolute left-[11px] top-3 bottom-3 w-[2px] bg-border/80 rounded-full" aria-hidden="true" />
                {visibleTasks.map((task) => (
                  <div
                    key={task.id}
                    className={`summary-item-rise relative flex items-center justify-between gap-3 p-3 rounded-xl border transition-all ${
                      task.done
                        ? 'bg-medusa-support/12 border-medusa-support/40'
                        : 'bg-surface-secondary/50 border-border/60 hover:border-medusa-primary/45'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleTask(task.id)}
                      aria-label={`Marcar "${task.title}"`}
                      className={`absolute -left-7 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                        task.done
                          ? 'bg-medusa-support border-medusa-support scale-110 text-[#1C2420]'
                          : 'bg-surface border-border-strong hover:border-medusa-primary hover:scale-105'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-[14px] transition-all duration-300 ${
                          task.done ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
                        }`}
                      >
                        check
                      </span>
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono text-text-muted tabular-nums">{task.time}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface border border-border/60 text-text-secondary">
                          {task.tag}
                        </span>
                        {task.done && task.autoCompleted && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-medusa-primary/15 text-[#2A7A73] dark:text-medusa-primary">
                            Auto · horário
                          </span>
                        )}
                        {!task.done && !isAutoTimeEligible(task) && (
                          <span className="text-[10px] font-mono text-text-muted">
                            · exige confirmação
                          </span>
                        )}
                      </div>
                      <p className={`text-[13px] mt-1 transition-all ${task.done ? 'line-through text-text-muted' : 'text-text-primary font-medium'}`}>
                        {task.title}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeTask(task.id)}
                      title="Remover tarefa"
                      className="p-1.5 rounded-lg text-text-muted hover:text-medusa-alert hover:bg-medusa-alert/10 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={addTask} className="flex items-center gap-2 pt-2 border-t border-border/50 flex-wrap">
                <input
                  type="time"
                  value={newTaskTime}
                  onChange={(e) => setNewTaskTime(e.target.value)}
                  aria-label="Horário da tarefa"
                  className="px-2.5 py-1.5 rounded-xl bg-surface-secondary/70 border border-border/70 text-[12px] text-text-primary focus:outline-none focus:border-medusa-primary"
                />
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Nova tarefa (entra na Agenda e fica visível para as IAs)..."
                  className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-surface-secondary/70 border border-border/70 text-[12.5px] text-text-primary focus:outline-none focus:border-medusa-primary"
                />
                <button
                  type="submit"
                  className="btn-interactive px-3.5 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold"
                >
                  + Adicionar
                </button>
              </form>
            </div>

            {/* Conexão 360° — Finanças, Educação e Corpo com leitura e ação direta */}
            <Modulos360Panel
              snapshot={modulosSnapshot}
              onScheduleBlock={({ id, time, title, tag, domain, sourceType }) => {
                setTasks((prev) => [...prev, { id, time, title, tag, done: false }]);
                syncTaskToMedusaAgenda(id, time, title, domain, sourceType);
                playFeedback('success');
              }}
              onAnalyzeModule={async (modulo, resumo) => {
                triggerHeroMood('pensativo', 4000);
                const r = await callIaHub({ action: 'modulo_acao_ia', modulo, resumo });
                if (r?.ok && r.analise) return r.analise;
                if (modulo === 'financas') {
                  return '1) Caixa controlado, mas Smart Fit e portabilidade TIM precisam de decisão imediata.\n2) Cancele a Smart Fit pessoalmente amanhã (21/12) e revise 05-Financas em 15 min.';
                }
                if (modulo === 'educacao') {
                  return '1) Disciplina ativa pronta para revisão leve no NotebookLM nas férias (24/12 a 04/01).\n2) Agende 1 bloco de 50 min nos dias úteis das férias mantendo Natal e Ano Novo livres.';
                }
                return '1) Hidratação acompanhada a cada 2h e ritmo leve respeitando saída às 14:00.\n2) Mantenha 1 copo ao acordar (06:20) e 1 pausa curta de alongamento no fim da tarde.';
              }}
              onCelebrate={(_agent, message) => {
                triggerHeroMood('comemorando', 3000);
                showNotice(message);
              }}
            />
          </div>
        )}

        {/* ================= ABA 2: SALA DO CONSELHO (IA-HUB 2.1 AO VIVO) ================= */}
        {activeTab === 'conselho' && (
          <div className="flex flex-col gap-5">
            <IaHubV2LivePanel />

            <details className="bg-surface rounded-2xl border border-border/70 shadow-calm overflow-hidden">
              <summary className="px-5 py-3.5 cursor-pointer text-[13px] font-semibold text-text-secondary hover:text-text-primary flex items-center justify-between">
                <span>Mascotes & Debate Rápido Local</span>
                <span className="text-[11px] font-mono text-text-muted">expandir</span>
              </summary>
              <div className="p-5 pt-2 flex flex-col gap-4 border-t border-border/50">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-[15px] font-semibold text-text-primary">
                  Conselho de IAs
                </h2>
                <button
                  type="button"
                  onClick={() => setCouncilFilterAgent('all')}
                  className={`px-3 py-1 rounded-full text-[11.5px] font-medium border ${
                    councilFilterAgent === 'all'
                      ? 'bg-medusa-primary/20 border-medusa-primary/50 text-text-primary'
                      : 'bg-surface-secondary/60 border-border/60 text-text-muted'
                  }`}
                >
                  Todas as IAs
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {(Object.keys(COUNCIL_MASCOTS) as CouncilAgentId[]).map((id) => {
                  const m = COUNCIL_MASCOTS[id];
                  const selected = councilFilterAgent === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setCouncilFilterAgent(selected ? 'all' : id);
                        playFeedback('navigation');
                      }}
                      className={`btn-interactive p-3 rounded-2xl border text-left flex flex-col gap-2 transition-all ${
                        selected
                          ? 'bg-surface-elevated border-medusa-primary shadow-subtle -translate-y-0.5'
                          : 'bg-surface-secondary/45 border-border/60 hover:border-border-strong'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <MascotAvatar
                          id={id}
                          size={50}
                          speaking={thinkingAgent === id}
                          mood={
                            thinkingAgent === id
                              ? 'pensativo'
                              : selected
                                ? 'alegre'
                                : id === 'qwen'
                                  ? 'alerta'
                                  : 'idle'
                          }
                        />
                        <span className="text-[10px] font-mono text-text-muted">{m.animal}</span>
                      </div>
                      <div>
                        <div className="text-[12.5px] font-semibold text-text-primary truncate">{m.name}</div>
                        <div className="text-[11px] text-text-muted truncate">{m.role}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {councilFilterAgent !== 'all' && (
                <div className="summary-item-rise p-3.5 rounded-xl bg-surface-secondary/60 border border-border/60 flex items-center justify-between gap-4 flex-wrap">
                  <div className="text-[12.5px] text-text-secondary">
                    <strong className="text-text-primary">{COUNCIL_MASCOTS[councilFilterAgent].name} ({COUNCIL_MASCOTS[councilFilterAgent].tier}):</strong>{' '}
                    {COUNCIL_MASCOTS[councilFilterAgent].strength} <em>Limite: {COUNCIL_MASCOTS[councilFilterAgent].limit}</em>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      speakAsMascot(
                        councilFilterAgent,
                        `Olá Abimael, eu sou ${COUNCIL_MASCOTS[councilFilterAgent].name}, seu mascote ${COUNCIL_MASCOTS[councilFilterAgent].animal}. ${COUNCIL_MASCOTS[councilFilterAgent].strength}`
                      )
                    }
                    className="btn-interactive px-3 py-1.5 rounded-xl bg-surface border border-border/70 text-[11.5px] font-medium text-text-primary flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[15px]">volume_up</span>
                    <span>Testar voz</span>
                  </button>
                </div>
              )}

              <div className="flex flex-col gap-3 pt-2 border-t border-border/60">
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="text"
                    value={councilTopic}
                    onChange={(e) => setCouncilTopic(e.target.value)}
                    placeholder="Escreva um tema para o Conselho debater usando todos os dados do Medusa..."
                    className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl bg-surface-secondary/70 border border-border/70 text-[13px] text-text-primary focus:outline-none focus:border-medusa-primary"
                  />
                  <button
                    type="button"
                    disabled={debateRunning}
                    onClick={handleStartLiveDebate}
                    className="btn-interactive px-4 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12.5px] font-semibold shadow-subtle flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-[16px]">forum</span>
                    <span>{debateRunning ? 'Debatendo...' : 'Iniciar Debate Ao Vivo'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(['all', 'Estágio 1', 'Estágio 2', 'Estágio 3'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setCouncilFilterStage(st)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-mono border transition-colors ${
                          councilFilterStage === st
                            ? 'bg-medusa-primary/20 border-medusa-primary/50 text-text-primary font-semibold'
                            : 'bg-surface-secondary/50 border-border/60 text-text-muted'
                        }`}
                      >
                        {st === 'all' ? 'Todos estágios' : st}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => stopMascotSpeech()}
                    className="text-[11px] text-text-muted hover:text-text-primary flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[14px]">volume_off</span>
                    <span>Silenciar voz</span>
                  </button>
                </div>
              </div>
              {councilTop3.length > 0 && (
                <div className="pt-2 border-t border-border/50 flex items-center gap-2 flex-wrap text-[11.5px] text-text-secondary">
                  <span className="font-semibold text-text-primary">Conselho na nuvem:</span>
                  {councilTop3.map((t, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-lg bg-surface-secondary border border-border/60">
                      {t}
                    </span>
                  ))}
                </div>
              )}

            {thinkingAgent && (
              <div className="summary-item-rise p-4 rounded-2xl bg-medusa-primary/12 border border-medusa-primary/40 flex items-center gap-3">
                <MascotAvatar id={thinkingAgent} size={46} speaking />
                <div className="text-[13px] font-medium text-text-primary">{thinkingLabel}</div>
              </div>
            )}

            <div className="flex flex-col gap-3">
              {filteredCouncilMessages.map((msg) => {
                const m = COUNCIL_MASCOTS[msg.agentId];
                return (
                  <div
                    key={msg.id}
                    style={{ borderLeftColor: m.pastelBorder }}
                    className="summary-item-rise p-4 rounded-2xl bg-surface border border-border/70 border-l-4 shadow-subtle flex items-start gap-3.5"
                  >
                    <MascotAvatar id={msg.agentId} size={48} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold text-text-primary">{msg.author}</span>
                          <span className="text-[11px] text-text-muted">{msg.role}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-secondary border border-border/60 text-text-muted">
                            {msg.stage}
                          </span>
                          <button
                            type="button"
                            onClick={() => speakAsMascot(msg.agentId, msg.text)}
                            title="Ouvir este mascote"
                            className="p-1 rounded-lg hover:bg-surface-secondary text-text-muted hover:text-text-primary transition-colors"
                          >
                            <span className="material-symbols-outlined text-[16px]">volume_up</span>
                          </button>
                        </div>
                      </div>
                      <p className="text-[13px] text-text-secondary leading-relaxed mt-1.5 whitespace-pre-line">
                        {msg.text}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
              </div>
            </details>
          </div>
        )}

        {/* ================= ABA 3: FÉRIAS & NOTEBOOKLM ================= */}
        {activeTab === 'ferias' && (
          <div className="flex flex-col gap-5">
            <div className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-text-muted">
                    Férias de Tudo · 24/12/2026 até 04/01/2027
                  </span>
                  <h2 className="text-[15px] font-semibold text-text-primary mt-0.5">
                    3 modelos de foco preparados pelo Conselho — qual você quer escolher?
                  </h2>
                </div>
                <button
                  type="button"
                  disabled={applyingCal}
                  onClick={handleApplyVacationToCalendar}
                  className="btn-interactive px-3.5 py-1.5 rounded-xl bg-medusa-support/25 border border-medusa-support/55 text-[12px] font-semibold text-text-primary flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[15px]">event_available</span>
                  <span>{applyingCal ? 'Sincronizando...' : 'Aplicar na Google Agenda'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {VACATION_PLANS.map((plan) => {
                  const isChosen = selectedVacationId === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => handleSelectVacationPlan(plan)}
                      className={`btn-interactive p-4 rounded-2xl border text-left flex flex-col justify-between gap-3 transition-all hover:-translate-y-0.5 ${
                        isChosen
                          ? `${plan.accentBg} ${plan.accentBorder} shadow-subtle`
                          : 'bg-surface-secondary/50 border-border/60 hover:border-border-strong'
                      }`}
                    >
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13.5px] font-semibold text-text-primary">{plan.title}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface border border-border/60 text-text-secondary">
                            {plan.badge}
                          </span>
                        </div>
                        <p className="text-[12px] text-text-secondary leading-relaxed">{plan.subtitle}</p>
                      </div>
                      <ul className="space-y-1 text-[11.5px] text-text-muted pt-2 border-t border-border/50">
                        {plan.tasks.map((t) => (
                          <li key={t.title} className="truncate">
                            <span className="font-mono">{t.time}</span> · {t.title}
                          </li>
                        ))}
                      </ul>
                      <div className="text-[11.5px] font-semibold text-[#2A7A73] dark:text-medusa-primary">
                        {isChosen ? 'Ativo na Linha do Tempo & Agenda' : 'Escolher este modelo'}
                      </div>
                    </button>
                  );
                })}
              </div>
              {councilTop3.length > 0 && (
                <div className="pt-2 border-t border-border/50 flex items-center gap-2 flex-wrap text-[11.5px] text-text-secondary">
                  <span className="font-semibold text-text-primary">Conselho na nuvem:</span>
                  {councilTop3.map((t, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-lg bg-surface-secondary border border-border/60">
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="text-[14px] font-semibold text-text-primary">
                  Cadernos no Gemini NotebookLM ({NOTEBOOKS_FERIAS.length})
                </h3>
                <span className="text-[11px] text-text-muted">Revisões leves de 15 a 25 min</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {NOTEBOOKS_FERIAS.map((nb) => (
                  <a
                    key={nb.title}
                    href={nb.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-interactive p-3.5 rounded-xl bg-surface-secondary/55 hover:bg-medusa-primary/12 border border-border/60 hover:border-medusa-primary/45 transition-all hover:-translate-y-0.5 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-text-primary leading-snug">{nb.title}</div>
                        <div className="text-[11px] text-text-muted mt-0.5">{nb.disciplina} · {nb.min} min</div>
                      </div>
                      <span className="material-symbols-outlined text-[17px] text-text-muted shrink-0">open_in_new</span>
                    </div>
                    <p className="text-[11.5px] text-text-secondary line-clamp-2">{nb.foco}</p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {nb.topicos.map((tp) => (
                        <span
                          key={tp}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-surface border border-border/60 text-text-muted"
                        >
                          {tp}
                        </span>
                      ))}
                    </div>
                  </a>
                ))}
              </div>
              {councilTop3.length > 0 && (
                <div className="pt-2 border-t border-border/50 flex items-center gap-2 flex-wrap text-[11.5px] text-text-secondary">
                  <span className="font-semibold text-text-primary">Conselho na nuvem:</span>
                  {councilTop3.map((t, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-lg bg-surface-secondary border border-border/60">
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
