/**
 * Medusa — Agenda Context
 *
 * Provedor de Estado Local em Memória para a Agenda / Temporal OS.
 * Compartilha o estado temporal ativo entre o AgendaContainer, o ContextPanel e a aba Hoje,
 * garantindo reatividade instantânea sem persistência falsa no backend.
 */

'use client';

import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import { readDemoMode } from '@/lib/dataMode';
import { fetchMedusaCloudLoad } from '@/lib/iahub/clientCloudLoad';
import {
  AgendaCategory,
  AgendaDomain,
  AgendaItem,
  AgendaViewMode,
} from '@/types/agenda';
import {
  getInitialAgendaItems,
  INITIAL_CATEGORIES,
  formatDateISO,
} from '@/components/agenda/agendaFixtures';
import {
  getNextDate,
  getPrevDate,
} from '@/components/agenda/agendaHelpers';
import { playFeedback } from '@/lib/audioFeedback';
import { getTodayBrtDate } from '@/lib/dateBrt';

interface AgendaContextType {
  items: AgendaItem[];
  categories: AgendaCategory[];
  currentDate: Date;
  viewMode: AgendaViewMode;
  selectedDomainFilter: AgendaDomain | 'all';
  selectedItemId: string | null;
  isDrawerOpen: boolean;
  editingItem: AgendaItem | null;
  isCategoryModalOpen: boolean;
  activeSlotTime: { start: string; end: string } | null;

  // Desfazer (Undo) e Ações em Lote
  lastDeletedItems: AgendaItem[] | null;
  undoLastDelete: () => void;
  clearUndoToast: () => void;
  deleteMultipleItems: (itemIds: string[]) => void;
  duplicateItem: (item: AgendaItem) => void;

  // Reagendamento / Drag & Drop
  rescheduleItem: (itemId: string, newDate: string, newStartTime: string, newEndTime: string) => void;

  // Item vindo de outro motor (Personal OS: recomendação aceita, plano aprovado, e-mail aceito).
  // Preserva o id de origem (dedup) e nunca duplica: se o id já existe, não faz nada.
  addExternalItem: (item: AgendaItem) => void;

  // Reconciliação com Cronograma de Educação
  reconcileEducationBlocks: (
    newBlocks: Array<{ disciplina: string; date: string; durationMinutes: number; startTime?: string; endTime?: string }>
  ) => void;

  // Ações de Estado
  setCurrentDate: (date: Date) => void;
  setViewMode: (mode: AgendaViewMode) => void;
  setSelectedDomainFilter: (domain: AgendaDomain | 'all') => void;
  setSelectedItemId: (id: string | null) => void;
  setDrawerOpen: (open: boolean) => void;
  captureDraft: AgendaCaptureDraft | null;
  openCaptureDraft: (draft: AgendaCaptureDraft) => void;
  setEditingItem: (item: AgendaItem | null) => void;
  setCategoryModalOpen: (open: boolean) => void;

  // Operações de Itens
  createOrUpdateItem: (itemData: Partial<AgendaItem>, recurringScope?: 'this' | 'following' | 'series') => void;
  updateRecurringItem: (item: AgendaItem, changes: Partial<AgendaItem>, scope: 'this' | 'following' | 'series') => void;
  deleteItem: (itemId: string) => void;
  deleteRecurringOccurrence: (item: AgendaItem, scope: 'this' | 'following' | 'series') => void;

  // Operações de Categorias
  saveCategory: (category: AgendaCategory) => void;
  deleteCategory: (categoryId: string) => void;

  // Navegação Temporal
  goToToday: () => void;
  goToPrevDate: () => void;
  goToNextDate: () => void;
  openAddDrawerWithSlot: (startTime: string, endTime: string) => void;
}

export interface AgendaCaptureDraft {
  title: string;
  date: string | null;
  startTime: string | null;
}

const AgendaContext = createContext<AgendaContextType | undefined>(undefined);

function normalizeAgendaKey(it: AgendaItem): string {
  const cleanTitle = (it.title || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return `${it.date || ''}|${it.startTime || ''}|${cleanTitle}`;
}

function stripHtmlDescription(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw
    .replace(/<head[\s\S]*?<\/head>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || undefined;
}

function deduplicateAgendaItems(list: AgendaItem[]): AgendaItem[] {
  const seenIds = new Set<string>();
  const seenKeys = new Set<string>();
  const out: AgendaItem[] = [];
  for (const it of list) {
    if (!it || !it.id) continue;
    const key = normalizeAgendaKey(it);
    if (seenIds.has(it.id) || seenKeys.has(key)) continue;
    seenIds.add(it.id);
    seenKeys.add(key);
    out.push(it.description && /<[a-z!/]/i.test(it.description) ? { ...it, description: stripHtmlDescription(it.description) } : it);
  }
  return out;
}

export function AgendaProvider({ children }: { children: React.ReactNode }) {
  // O servidor não conhece o armazenamento do navegador. Leitura e persistência são
  // coordenadas após a montagem para evitar hidratação divergente e perda de dados.
  const [items, setItems] = useState<AgendaItem[]>([]);
  const [categories, setCategories] = useState<AgendaCategory[]>(INITIAL_CATEGORIES);
  const [currentDate, setCurrentDate] = useState<Date>(() => getTodayBrtDate());
  const [viewMode, setViewModeState] = useState<AgendaViewMode>('semana');
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    try {
      const savedItems = localStorage.getItem('medusa-agenda-items');
      const parsedItems = savedItems ? JSON.parse(savedItems) : null;
      setItems(Array.isArray(parsedItems)
        ? deduplicateAgendaItems(parsedItems)
        : readDemoMode() ? deduplicateAgendaItems(getInitialAgendaItems()) : []);
      const savedCategories = localStorage.getItem('medusa-agenda-categories');
      const parsedCategories = savedCategories ? JSON.parse(savedCategories) : null;
      if (Array.isArray(parsedCategories) && parsedCategories.length > 0) setCategories(parsedCategories);
      const savedView = localStorage.getItem('medusa-agenda-view-mode-v3') as AgendaViewMode | null;
      if (savedView && ['dia', 'semana', 'mes', 'lista'].includes(savedView)) setViewModeState(savedView);
    } catch {
      // Storage restrito ou JSON antigo inválido mantém a base vazia e funcional.
    } finally {
      setStorageReady(true);
    }
  }, []);

  const setViewMode = useCallback((mode: AgendaViewMode) => {
    setViewModeState(mode);
    try {
      localStorage.setItem('medusa-agenda-view-mode-v3', mode);
    } catch {}
  }, []);

  // Garante lembrete real até sábado (26/12/2026) + cronograma semanal do Conselho (21/12 a 27/12/2026)
  useEffect(() => {
    if (!storageReady) return;
    try {
      const nowIso = new Date().toISOString();
      const additions: AgendaItem[] = [];

      if (localStorage.getItem('medusa_rive_reminder_seeded_v1') !== '1') {
        additions.push({
          id: 'medusa-rive-sabado-2026-12-26',
          title: 'Decidir mascotes Rive (.riv) nível Duolingo',
          date: '2026-12-26',
          startTime: '10:00',
          endTime: '10:30',
          durationMinutes: 30,
          allDay: false,
          kind: 'event',
          domain: 'personal',
          categoryId: 'cat-personal',
          colorId: 'violet',
          status: 'scheduled',
          source: {
            sourceType: 'task',
            sourceId: 'medusa-rive-sabado-2026-12-26',
            sourceLabel: 'Lembrete Medusa',
          },
          description:
            'Avaliar se vale desenhar/exportar os 6 mascotes em Rive (.riv) com State Machine + lip-sync por fonemas (suporte @rive-app/react-canvas já plugado em MascotesIA.tsx).',
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        localStorage.setItem('medusa_rive_reminder_seeded_v1', '1');
      }

      if (localStorage.getItem('medusa_week_2026_12_21_seeded_v2') !== '1') {
        const weekPlan: Array<{
          id: string;
          date: string;
          start: string;
          end: string;
          dur: number;
          title: string;
          domain: AgendaDomain;
          color: string;
          desc: string;
        }> = [
          // Segunda 21/12
          { id: 'w52-seg-toppan', date: '2026-12-21', start: '08:00', end: '14:00', dur: 360, title: 'Expediente TOPPAN (saída 14h)', domain: 'work', color: 'sky', desc: 'Acorda 06:20 · ônibus 07:05.' },
          { id: 'w52-seg-smartfit', date: '2026-12-21', start: '15:00', end: '15:45', dur: 45, title: 'Cancelar Smart Fit (direto da TOPPAN)', domain: 'finance', color: 'amber', desc: 'Ir direto da TOPPAN para cancelar presencialmente e guardar protocolo.' },
          { id: 'w52-seg-saude16', date: '2026-12-21', start: '16:00', end: '16:20', dur: 20, title: 'Conversar sobre exames, consultas e saúde', domain: 'body', color: 'mint', desc: 'Lembrete pedido por você às 16:00 para registrar exames e consultas reais no Medusa.' },
          { id: 'w52-seg-cide', date: '2026-12-21', start: '16:30', end: '16:50', dur: 20, title: 'Fiscal: CIDE-Digital (Lei 15.588/26)', domain: 'education', color: 'violet', desc: 'Ler arts. 1º–10º: base, alíquota 5% e vigência 01/04/2027.' },
          { id: 'w52-seg-pq1', date: '2026-12-21', start: '17:00', end: '17:45', dur: 45, title: 'Power Query: importar base fictícia', domain: 'education', color: 'violet', desc: 'Meta Dezembro — etapa 1.' },
          // Terça 22/12
          { id: 'w52-ter-toppan', date: '2026-12-22', start: '08:00', end: '14:00', dur: 360, title: 'Expediente TOPPAN (saída 14h)', domain: 'work', color: 'sky', desc: 'Acorda 06:20 · ônibus 07:05.' },
          { id: 'w52-ter-puc', date: '2026-12-22', start: '15:30', end: '15:50', dur: 20, title: 'Fiscal: PUC PIS/Cofins na CBS', domain: 'education', color: 'violet', desc: 'Saldo credor 31/12/2026 + EFD-Contribuições + PER/DCOMP.' },
          { id: 'w52-ter-pq2', date: '2026-12-22', start: '16:15', end: '17:00', dur: 45, title: 'Power Query: padronizar CNPJ e CFOP', domain: 'education', color: 'violet', desc: 'Meta Dezembro — etapa 2.' },
          // Quarta 23/12
          { id: 'w52-qua-toppan', date: '2026-12-23', start: '08:00', end: '14:00', dur: 360, title: 'Expediente TOPPAN (último dia pré-férias)', domain: 'work', color: 'sky', desc: 'Saída 14:00 · início das férias em 24/12.' },
          { id: 'w52-qua-tim', date: '2026-12-23', start: '15:30', end: '16:00', dur: 30, title: 'Decidir portabilidade TIM → Claro', domain: 'finance', color: 'amber', desc: 'Checar fidelidade no Meu TIM antes de portar.' },
          // Quinta 24/12 & Sexta 25/12 (Natal protegido)
          { id: 'w52-qui-natal', date: '2026-12-24', start: '10:00', end: '11:00', dur: 60, title: 'Férias · Véspera de Natal (Descanso)', domain: 'personal', color: 'mint', desc: 'Início das férias (24/12–04/01). Janela normal 10h–15h começa após o Natal.' },
          { id: 'w52-sex-natal', date: '2026-12-25', start: '10:00', end: '11:00', dur: 60, title: 'Natal · Descanso completo', domain: 'personal', color: 'mint', desc: 'Sexta de Natal protegida — descanso com família.' },
          // Sábado 26/12 (Fim de semana = descanso + Rive)
          { id: 'w52-sab-eng', date: '2026-12-26', start: '11:00', end: '11:30', dur: 30, title: 'Descanso FDS · Inglês (A2 → B2 opcional)', domain: 'personal', color: 'mint', desc: 'Fim de semana reservado para descanso.' },
          // Domingo 27/12 (Descanso)
          { id: 'w52-dom-desc', date: '2026-12-27', start: '11:00', end: '11:30', dur: 30, title: 'Descanso · Preparar janela 10h–15h de segunda', domain: 'personal', color: 'mint', desc: 'Fim de semana de descanso; estudos fortes retomam segunda 10h–15h.' },
        ];

        for (const p of weekPlan) {
          additions.push({
            id: p.id,
            title: p.title,
            date: p.date,
            startTime: p.start,
            endTime: p.end,
            durationMinutes: p.dur,
            allDay: false,
            kind: 'event',
            domain: p.domain,
            categoryId: `cat-${p.domain}`,
            colorId: p.color,
            status: 'scheduled',
            source: { sourceType: 'task', sourceId: p.id, sourceLabel: 'Conselho IA-Hub' },
            description: p.desc,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }
        localStorage.setItem('medusa_week_2026_12_21_seeded_v2', '1');
      }

      if (localStorage.getItem('medusa_exams_2026_12_seeded_v1') !== '1') {
        const examEvents: AgendaItem[] = [
          {
            id: 'exam-seios-2026-12-23',
            title: 'Retirar Raio-X Seios da Face',
            date: '2026-12-23',
            startTime: '14:50',
            endTime: '15:25',
            durationMinutes: 35,
            allDay: false,
            kind: 'event',
            domain: 'body',
            categoryId: 'cat-body',
            colorId: 'mint',
            status: 'scheduled',
            source: { sourceType: 'task', sourceId: 'exam-seios-2026-12-23', sourceLabel: 'Saúde Medusa' },
            description: 'Resultado do exame de seios da face fica pronto dia 23/12.',
            createdAt: nowIso,
            updatedAt: nowIso,
          },
          {
            id: 'exam-torax-2027-01-06',
            title: 'Exame de Tórax (chegar 15:50)',
            date: '2027-01-06',
            startTime: '15:50',
            endTime: '16:45',
            durationMinutes: 55,
            allDay: false,
            kind: 'event',
            domain: 'body',
            categoryId: 'cat-body',
            colorId: 'mint',
            status: 'scheduled',
            source: { sourceType: 'task', sourceId: 'exam-torax-2027-01-06', sourceLabel: 'Saúde Medusa' },
            description: 'Exame marcado para 06/01 às 16:00 — chegar às 15:50.',
            createdAt: nowIso,
            updatedAt: nowIso,
          },
        ];
        additions.push(...examEvents);
        localStorage.setItem('medusa_exams_2026_12_seeded_v1', '1');
      }

      const LEGACY_HARDCODED_FINANCE_IDS = new Set(['marco-picpay-30-12', 'marco-facul-10-01']);
      const shouldPurgeLegacyFinance = localStorage.getItem('medusa_agenda_purge_legacy_finance_v1') !== '1';
      if (shouldPurgeLegacyFinance) {
        localStorage.setItem('medusa_agenda_purge_legacy_finance_v1', '1');
      }

      if (additions.length > 0 || shouldPurgeLegacyFinance) {
        setItems((prev) => {
          const cleaned = shouldPurgeLegacyFinance
            ? prev.filter((item) => !LEGACY_HARDCODED_FINANCE_IDS.has(item.id))
            : prev;
          return additions.length > 0 ? deduplicateAgendaItems([...cleaned, ...additions]) : cleaned;
        });
      }
    } catch {}
  }, [storageReady]);

  // Sincroniza automaticamente eventos reais da Google Agenda (Fase 4 OAuth direto + fallback legado)
  useEffect(() => {
    if (!storageReady) return;
    let alive = true;
    (async () => {
      try {
        // 1. Google Calendar via OAuth direto (Supabase google_synced_events)
        const gRes = await fetch('/api/google/sync', { cache: 'no-store' }).catch(() => null);
        const gData = gRes && gRes.ok ? await gRes.json().catch(() => null) : null;
        if (alive && gData?.ok && gData.connected && Array.isArray(gData.events) && gData.events.length > 0) {
          const nowIso = new Date().toISOString();
          const oauthEvents: AgendaItem[] = gData.events.map(
            (ev: {
              id: string;
              title: string;
              start_iso: string;
              end_iso?: string | null;
              all_day?: boolean;
              location?: string | null;
              description?: string | null;
            }) => {
              const date = String(ev.start_iso || '').slice(0, 10) || formatDateISO(new Date());
              const startTime = !ev.all_day && ev.start_iso?.includes('T') ? ev.start_iso.slice(11, 16) : undefined;
              const endTime = !ev.all_day && ev.end_iso?.includes('T') ? ev.end_iso.slice(11, 16) : undefined;
              return {
                id: ev.id,
                title: ev.title || 'Compromisso Google Agenda',
                date,
                startTime,
                endTime,
                allDay: Boolean(ev.all_day),
                kind: 'event',
                domain: 'personal' as AgendaDomain,
                categoryId: 'cat-personal',
                colorId: 'sky',
                status: 'scheduled' as const,
                location: ev.location || undefined,
                description: stripHtmlDescription(ev.description),
                source: {
                  sourceType: 'external' as const,
                  sourceId: ev.id,
                  sourceLabel: 'Google Agenda',
                },
                createdAt: nowIso,
                updatedAt: nowIso,
              };
            },
          );
          if (oauthEvents.length > 0) {
            setItems((prev) => deduplicateAgendaItems([...prev, ...oauthEvents]));
          }
          // Google OAuth já conectado: evita POST legado redundante para /api/iahub
          return;
        }

        // 2. Fallback legado compartilhado via singleflight (evita POST duplicado com MedusaLiveProfileContext)
        const data = await fetchMedusaCloudLoad();
        if (!alive || !data?.ok || !Array.isArray(data.googleCalendarEvents)) return;
        const incoming: AgendaItem[] = data.googleCalendarEvents.map(
          (ev: {
            id?: string;
            title?: string;
            date?: string;
            startTime?: string;
            endTime?: string;
            allDay?: boolean;
            location?: string;
            description?: string;
            domain?: AgendaDomain;
          }) => {
            const domain: AgendaDomain =
              ev.domain && ['education', 'work', 'finance', 'body', 'personal'].includes(ev.domain)
                ? ev.domain
                : 'personal';
            const colorByDomain: Partial<Record<AgendaDomain, string>> = {
              work: 'sky',
              education: 'violet',
              finance: 'amber',
              body: 'mint',
              personal: 'peach',
              spiritual: 'lavender',
            };
            const nowIso = new Date().toISOString();
            return {
              id: ev.id || `gcal-${ev.date}-${ev.startTime || 'allday'}`,
              title: ev.title || 'Compromisso Google Agenda',
              date: ev.date || formatDateISO(new Date()),
              startTime: ev.allDay ? undefined : ev.startTime || undefined,
              endTime: ev.allDay ? undefined : ev.endTime || undefined,
              allDay: Boolean(ev.allDay),
              kind: 'event',
              domain,
              categoryId: `cat-${domain}`,
              colorId: colorByDomain[domain] || 'peach',
              status: 'scheduled',
              location: ev.location || undefined,
              description: stripHtmlDescription(ev.description) || 'Sincronizado da sua Google Agenda',
              createdAt: nowIso,
              updatedAt: nowIso,
            } as AgendaItem;
          }
        );
        if (incoming.length > 0) {
          setItems((prev) => deduplicateAgendaItems([...prev, ...incoming]));
        }
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, [storageReady]);

  useEffect(() => {
    if (!storageReady) return;
    try {
      localStorage.setItem('medusa-agenda-items', JSON.stringify(items));
    } catch {}
  }, [items, storageReady]);

  useEffect(() => {
    if (!storageReady) return;
    try {
      localStorage.setItem('medusa-agenda-categories', JSON.stringify(categories));
    } catch {}
  }, [categories, storageReady]);

  const [selectedDomainFilter, setSelectedDomainFilter] = useState<AgendaDomain | 'all'>('all');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [captureDraft, setCaptureDraft] = useState<AgendaCaptureDraft | null>(null);
  const [editingItem, setEditingItem] = useState<AgendaItem | null>(null);
  const [isCategoryModalOpen, setCategoryModalOpen] = useState(false);
  const [activeSlotTime, setActiveSlotTime] = useState<{ start: string; end: string } | null>(null);
  const [lastDeletedItems, setLastDeletedItems] = useState<AgendaItem[] | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<AgendaItem[] | null>(null);


  const setDrawerOpen = useCallback((open: boolean) => {
    setCaptureDraft(null);
    setIsDrawerOpen(open);
  }, []);

  const openCaptureDraft = useCallback((draft: AgendaCaptureDraft) => {
    setEditingItem(null);
    setCaptureDraft(draft);
    setIsDrawerOpen(true);
  }, []);

  // Lembretes: o motor v2 do Personal OS (PersonalOSProvider) lê estes itens e agenda
  // T-30/T-15/T-5/horário exato por importância, com dedup entre fontes. O orquestrador v1
  // que rodava aqui foi desligado para não existirem dois conjuntos de avisos.

  // Expiração do Toast de Desfazer (7 segundos)
  useEffect(() => {
    if (!lastDeletedItems || lastDeletedItems.length === 0) return;
    const timer = setTimeout(() => {
      setLastDeletedItems(null);
      setUndoSnapshot(null);
    }, 7000);
    return () => clearTimeout(timer);
  }, [lastDeletedItems]);

  const clearUndoToast = useCallback(() => {
    setLastDeletedItems(null);
    setUndoSnapshot(null);
  }, []);

  const extractGoogleEventId = useCallback((item: AgendaItem | undefined | null): string | undefined => {
    if (!item) return undefined;
    if (item.id.startsWith('gcal-')) return item.id.replace(/^gcal-/, '').trim() || undefined;
    if (item.source?.sourceId?.startsWith('gcal:')) {
      return item.source.sourceId.replace(/^gcal:/, '').trim() || undefined;
    }
    return undefined;
  }, []);

  const undoLastDelete = useCallback(() => {
    const toRestore = lastDeletedItems ?? [];
    if (undoSnapshot) {
      setItems(undoSnapshot);
      try {
        localStorage.setItem('medusa-agenda-items', JSON.stringify(undoSnapshot));
      } catch {}
      setUndoSnapshot(null);
      setLastDeletedItems(null);
      playFeedback('action');
    } else if (toRestore.length > 0) {
      setItems((prev) => [...toRestore, ...prev]);
      setLastDeletedItems(null);
      playFeedback('action');
    } else {
      return;
    }

    // Recria no Google Calendar os eventos que haviam sido excluídos (Undo bidirecional)
    for (const restored of toRestore) {
      if (!extractGoogleEventId(restored)) continue;
      void fetch('/api/google/calendar/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          op: 'create',
          title: restored.title,
          description: restored.description,
          date: restored.date,
          startTime: restored.startTime,
          endTime: restored.endTime,
          allDay: restored.allDay,
          location: restored.location,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { ok?: boolean; googleEventId?: string } | null) => {
          if (data?.ok && data.googleEventId) {
            setItems((prev) =>
              prev.map((it) =>
                it.id === restored.id
                  ? {
                      ...it,
                      source: {
                        ...it.source,
                        sourceType: it.source?.sourceType || 'manual',
                        sourceId: `gcal:${data.googleEventId}`,
                        sourceLabel: 'Medusa ↔ Google Calendar',
                      },
                    }
                  : it,
              ),
            );
          }
        })
        .catch(() => null);
    }
  }, [extractGoogleEventId, undoSnapshot, lastDeletedItems]);

  // Navegação
  const goToToday = useCallback(() => {
    setCurrentDate(getTodayBrtDate());
  }, []);

  const goToPrevDate = useCallback(() => {
    setCurrentDate((prev) => getPrevDate(prev, viewMode));
  }, [viewMode]);

  const goToNextDate = useCallback(() => {
    setCurrentDate((prev) => getNextDate(prev, viewMode));
  }, [viewMode]);

  const openAddDrawerWithSlot = useCallback((startTime: string, endTime: string) => {
    setActiveSlotTime({ start: startTime, end: endTime });
    setEditingItem(null);
    setDrawerOpen(true);
  }, [setDrawerOpen]);

  // Edição com escopo de eventos recorrentes ('this' | 'following' | 'series')
  const updateRecurringItem = useCallback(
    (item: AgendaItem, changes: Partial<AgendaItem>, scope: 'this' | 'following' | 'series') => {
      const baseId = item.id.includes('-virt-') ? item.id.split('-virt-')[0] : item.id;
      const occurrenceDate = item.date;
      const nowISO = new Date().toISOString();

      if (scope === 'series') {
        setItems((prev) =>
          prev.map((it) => {
            if (it.id === baseId || it.id === item.id) {
              return {
                ...it,
                ...changes,
                id: it.id, // Preserva o ID original canônico da série
                colorId: changes.colorId || it.colorId,
                updatedAt: nowISO,
              } as AgendaItem;
            }
            return it;
          })
        );
        playFeedback('ready');
        return;
      }

      if (scope === 'this') {
        // Marca exceção na série original e cria um evento avulso com os novos atributos
        setItems((prev) => {
          const target = prev.find((it) => it.id === baseId);
          const updatedSeries = prev.map((it) => {
            if (it.id === baseId) {
              return {
                ...it,
                recurrenceExceptions: [...(it.recurrenceExceptions || []), occurrenceDate],
                updatedAt: nowISO,
              };
            }
            return it;
          });

          const singleItem: AgendaItem = {
            id: `item-single-${Date.now()}`,
            title: changes.title || target?.title || item.title,
            kind: (changes.kind === 'routine' ? 'event' : changes.kind) || 'event',
            domain: changes.domain || target?.domain || item.domain,
            categoryId: changes.categoryId || target?.categoryId || item.categoryId,
            colorId: changes.colorId || target?.colorId || item.colorId,
            date: changes.date || occurrenceDate,
            startTime: changes.startTime ?? target?.startTime ?? item.startTime,
            endTime: changes.endTime ?? target?.endTime ?? item.endTime,
            durationMinutes: changes.durationMinutes ?? target?.durationMinutes ?? item.durationMinutes,
            allDay: changes.allDay ?? target?.allDay ?? item.allDay,
            isFlexible: changes.isFlexible ?? target?.isFlexible ?? item.isFlexible,
            recurrence: undefined,
            location: changes.location ?? target?.location ?? item.location,
            description: changes.description ?? target?.description ?? item.description,
            source: target?.source || item.source,
            status: target?.status || 'scheduled',
            createdAt: nowISO,
            updatedAt: nowISO,
          };

          return [singleItem, ...updatedSeries];
        });
        playFeedback('ready');
        return;
      }

      if (scope === 'following') {
        // Encerra a série anterior no dia anterior e inicia uma nova série a partir desta data
        const untilDate = new Date(`${occurrenceDate}T00:00:00`);
        untilDate.setDate(untilDate.getDate() - 1);
        const untilStr = formatDateISO(untilDate);

        setItems((prev) => {
          const target = prev.find((it) => it.id === baseId);
          const truncated = prev.map((it) => {
            if (it.id === baseId) {
              return {
                ...it,
                recurrence: {
                  ...(it.recurrence || { frequency: 'weekly' }),
                  until: untilStr,
                },
                updatedAt: nowISO,
              };
            }
            return it;
          });

          const newSeriesItem: AgendaItem = {
            id: `item-series-${Date.now()}`,
            title: changes.title || target?.title || item.title,
            kind: changes.kind || target?.kind || item.kind,
            domain: changes.domain || target?.domain || item.domain,
            categoryId: changes.categoryId || target?.categoryId || item.categoryId,
            colorId: changes.colorId || target?.colorId || item.colorId,
            date: changes.date || occurrenceDate,
            startTime: changes.startTime ?? target?.startTime ?? item.startTime,
            endTime: changes.endTime ?? target?.endTime ?? item.endTime,
            durationMinutes: changes.durationMinutes ?? target?.durationMinutes ?? item.durationMinutes,
            allDay: changes.allDay ?? target?.allDay ?? item.allDay,
            isFlexible: changes.isFlexible ?? target?.isFlexible ?? item.isFlexible,
            recurrence: changes.recurrence || target?.recurrence || { frequency: 'weekly' },
            location: changes.location ?? target?.location ?? item.location,
            description: changes.description ?? target?.description ?? item.description,
            source: target?.source || item.source,
            status: target?.status || 'scheduled',
            createdAt: nowISO,
            updatedAt: nowISO,
          };

          return [newSeriesItem, ...truncated];
        });
        playFeedback('ready');
        return;
      }
    },
    []
  );

  // Criação ou Edição
  const createOrUpdateItem = useCallback(
    (itemData: Partial<AgendaItem>, recurringScope?: 'this' | 'following' | 'series') => {
      const nowISO = new Date().toISOString();

      if (itemData.id) {
        const baseId = itemData.id.includes('-virt-') ? itemData.id.split('-virt-')[0] : itemData.id;
        const target = items.find((it) => it.id === baseId || it.id === itemData.id);

        if (target && (target.recurrence || target.kind === 'routine' || itemData.id.includes('-virt-')) && recurringScope) {
          const pseudoItem: AgendaItem = {
            ...target,
            id: itemData.id,
            date: itemData.date || target.date,
          };
          updateRecurringItem(pseudoItem, itemData, recurringScope);
          return;
        }

        // Atualização direta preservando ID e cor + sync bidirecional com Google Calendar
        const updatedPayload: AgendaItem | null = target
          ? ({
              ...target,
              ...itemData,
              id: target.id,
              colorId: itemData.colorId || target.colorId,
              updatedAt: nowISO,
            } as AgendaItem)
          : null;

        setItems((prev) =>
          prev.map((it) => {
            if (it.id === itemData.id || it.id === baseId) {
              return {
                ...it,
                ...itemData,
                id: it.id, // Preserva o ID real
                colorId: itemData.colorId || it.colorId,
                updatedAt: nowISO,
              } as AgendaItem;
            }
            return it;
          })
        );
        playFeedback('ready');

        if (updatedPayload) {
          const gcalId = updatedPayload.id.startsWith('gcal-')
            ? updatedPayload.id.replace(/^gcal-/, '')
            : updatedPayload.source?.sourceId?.startsWith('gcal:')
              ? updatedPayload.source.sourceId.replace(/^gcal:/, '')
              : undefined;
          void fetch('/api/google/calendar/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              op: gcalId ? 'update' : 'create',
              googleEventId: gcalId,
              title: updatedPayload.title,
              description: updatedPayload.description,
              date: updatedPayload.date,
              startTime: updatedPayload.startTime,
              endTime: updatedPayload.endTime,
              allDay: updatedPayload.allDay,
              location: updatedPayload.location,
            }),
          }).catch(() => null);
        }
      } else {
        // Criação de novo item + sync bidirecional com Google Calendar do celular
        const localId = `item-local-${Date.now()}`;
        const newItem: AgendaItem = {
          id: localId,
          title: itemData.title || 'Sem Título',
          kind: itemData.kind || 'event',
          domain: itemData.domain || 'personal',
          categoryId: itemData.categoryId || categories[0]?.id || 'cat-pessoal',
          colorId: itemData.colorId || 'azul_lavanda',
          date: itemData.date || formatDateISO(currentDate),
          startTime: itemData.startTime,
          endTime: itemData.endTime,
          durationMinutes: itemData.durationMinutes,
          allDay: itemData.allDay,
          isFlexible: itemData.isFlexible,
          recurrence: itemData.recurrence,
          location: itemData.location,
          description: itemData.description,
          source: itemData.source || {
            sourceType: 'manual',
            sourceLabel: 'Entrada Manual',
          },
          status: 'scheduled',
          createdAt: nowISO,
          updatedAt: nowISO,
        };

        setItems((prev) => [newItem, ...prev]);
        playFeedback('success');

        void fetch('/api/google/calendar/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            op: 'create',
            title: newItem.title,
            description: newItem.description,
            date: newItem.date,
            startTime: newItem.startTime,
            endTime: newItem.endTime,
            allDay: newItem.allDay,
            location: newItem.location,
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data: { ok?: boolean; googleEventId?: string } | null) => {
            if (data?.ok && data.googleEventId) {
              setItems((prev) =>
                prev.map((it) =>
                  it.id === localId
                    ? {
                        ...it,
                        source: {
                          ...it.source,
                          sourceType: 'manual',
                          sourceId: `gcal:${data.googleEventId}`,
                          sourceLabel: 'Medusa ↔ Google Calendar',
                        },
                      }
                    : it,
                ),
              );
            }
          })
          .catch(() => null);
      }
    },
    [categories, currentDate, items, updateRecurringItem]
  );

  // Exclusão com suporte a Desfazer (Undo)
  const deleteItem = useCallback(
    (itemId: string) => {
      const baseId = itemId.includes('-virt-') ? itemId.split('-virt-')[0] : itemId;
      const target = items.find((it) => it.id === baseId);
      if (target) {
        setUndoSnapshot(items);
        setLastDeletedItems([target]);
        const gcalId = target.id.startsWith('gcal-')
          ? target.id.replace(/^gcal-/, '')
          : target.source?.sourceId?.startsWith('gcal:')
            ? target.source.sourceId.replace(/^gcal:/, '')
            : undefined;
        if (gcalId) {
          void fetch('/api/google/calendar/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ op: 'delete', googleEventId: gcalId }),
          }).catch(() => null);
        }
      }
      setItems((prev) => prev.filter((it) => it.id !== baseId));
      playFeedback('delete');
      if (selectedItemId === itemId || selectedItemId === baseId) {
        setSelectedItemId(null);
      }
    },
    [items, selectedItemId]
  );

  // Exclusão em Lote (bidirecional com Google Calendar)
  const deleteMultipleItems = useCallback(
    (itemIds: string[]) => {
      const baseIds = new Set(itemIds.map((id) => (id.includes('-virt-') ? id.split('-virt-')[0] : id)));
      const deleted = items.filter((it) => baseIds.has(it.id));
      if (deleted.length > 0) {
        setUndoSnapshot(items);
        setLastDeletedItems(deleted);
        const gcalIds = deleted
          .map((it) => extractGoogleEventId(it))
          .filter((id): id is string => Boolean(id));
        if (gcalIds.length > 0) {
          void fetch('/api/google/calendar/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ op: 'batch_delete', googleEventIds: gcalIds }),
          }).catch(() => null);
        }
      }
      setItems((prev) => prev.filter((it) => !baseIds.has(it.id)));
      playFeedback('delete');
      if (selectedItemId && baseIds.has(selectedItemId)) {
        setSelectedItemId(null);
      }
    },
    [extractGoogleEventId, items, selectedItemId]
  );

  // Duplicação de Evento
  const duplicateItem = useCallback(
    (item: AgendaItem) => {
      const nowISO = new Date().toISOString();
      const baseId = item.id.includes('-virt-') ? item.id.split('-virt-')[0] : item.id;
      const target = items.find((it) => it.id === baseId) || item;
      const newItem: AgendaItem = {
        ...target,
        id: `item-dup-${Date.now()}`,
        title: `${target.title} (Cópia)`,
        createdAt: nowISO,
        updatedAt: nowISO,
      };
      setItems((prev) => [newItem, ...prev]);
      playFeedback('success');
      setSelectedItemId(newItem.id);
    },
    [items]
  );

  // Reagendamento direto / Drag & Drop (bidirecional com Google Calendar)
  const rescheduleItem = useCallback(
    (itemId: string, newDate: string, newStartTime: string, newEndTime: string) => {
      const nowISO = new Date().toISOString();
      const baseId = itemId.includes('-virt-') ? itemId.split('-virt-')[0] : itemId;
      const existing = items.find((it) => it.id === baseId);
      setItems((prev) =>
        prev.map((it) => {
          if (it.id === baseId) {
            return {
              ...it,
              date: newDate,
              startTime: newStartTime,
              endTime: newEndTime,
              updatedAt: nowISO,
            };
          }
          return it;
        })
      );
      const gcalId = extractGoogleEventId(existing);
      if (existing && gcalId) {
        void fetch('/api/google/calendar/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            op: 'update',
            googleEventId: gcalId,
            title: existing.title,
            description: existing.description,
            date: newDate,
            startTime: newStartTime,
            endTime: newEndTime,
            allDay: existing.allDay,
            location: existing.location,
          }),
        }).catch(() => null);
      }
      playFeedback('ready');
    },
    [extractGoogleEventId, items]
  );

  // Reconciliação dos blocos de estudo do Cronograma (ZERO duplicações)
  const reconcileEducationBlocks = useCallback(
    (newBlocks: Array<{ disciplina: string; date: string; durationMinutes: number; startTime?: string; endTime?: string }>) => {
      const nowISO = new Date().toISOString();
      setItems((prev) => {
        // Remove quaisquer blocos de educação anteriores para garantir reconciliação limpa
        const nonEducationItems = prev.filter((it) => it.source?.sourceType !== 'education_session');
        const generatedItems: AgendaItem[] = newBlocks.map((b) => {
          const safeSlug = b.disciplina.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          return {
            id: `cronograma-block-${safeSlug}-${b.date}`,
            title: `Estudo: ${b.disciplina} (ENEM)`,
            kind: 'time_block',
            domain: 'education',
            categoryId: 'cat-enem',
            colorId: 'amarelo_baunilha',
            date: b.date,
            startTime: b.startTime || '14:00',
            endTime: b.endTime || '15:30',
            durationMinutes: b.durationMinutes,
            isFlexible: true,
            description: 'Bloco gerado a partir do seu plano do Cronograma do ENEM — horário flexível, ajuste como preferir.',
            source: { sourceType: 'education_session', sourceLabel: 'Cronograma ENEM' },
            status: 'scheduled',
            createdAt: nowISO,
            updatedAt: nowISO,
          };
        });
        return [...generatedItems, ...nonEducationItems];
      });
      playFeedback('ready');
    },
    []
  );

  // Exclusão recorrente com escopo e suporte a Desfazer (Undo)
  const deleteRecurringOccurrence = useCallback(
    (item: AgendaItem, scope: 'this' | 'following' | 'series') => {
      const baseId = item.id.includes('-virt-') ? item.id.split('-virt-')[0] : item.id;
      setUndoSnapshot(items);

      if (scope === 'series') {
        const target = items.find((it) => it.id === baseId);
        setLastDeletedItems([target || item]);
        const gcalId = extractGoogleEventId(target || item);
        if (gcalId) {
          void fetch('/api/google/calendar/action', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ op: 'delete', googleEventId: gcalId }),
          }).catch(() => null);
        }
        setItems((prev) => prev.filter((it) => it.id !== baseId));
        playFeedback('delete');
        setSelectedItemId(null);
        return;
      }

      if (scope === 'this') {
        setLastDeletedItems([{ ...item, title: `${item.title} (${item.date})` }]);
      } else {
        setLastDeletedItems([{ ...item, title: `${item.title} (a partir de ${item.date})` }]);
      }

      const nowISO = new Date().toISOString();
      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== baseId) return it;
          if (scope === 'this') {
            return {
              ...it,
              recurrenceExceptions: [...(it.recurrenceExceptions || []), item.date],
              updatedAt: nowISO,
            };
          }
          // scope === 'following'
          const untilDate = new Date(`${item.date}T00:00:00`);
          untilDate.setDate(untilDate.getDate() - 1);
          return {
            ...it,
            recurrence: {
              ...(it.recurrence || { frequency: 'weekly' }),
              until: formatDateISO(untilDate),
            },
            updatedAt: nowISO,
          };
        })
      );
      playFeedback('delete');
      setSelectedItemId(null);
    },
    [items]
  );

  // Categorias
  const saveCategory = useCallback((category: AgendaCategory) => {
    setCategories((prev) => {
      const exists = prev.some((c) => c.id === category.id);
      if (exists) {
        return prev.map((c) => (c.id === category.id ? category : c));
      }
      return [...prev, category];
    });
    playFeedback('ready');
  }, []);

  const deleteCategory = useCallback((categoryId: string) => {
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    playFeedback('delete');
  }, []);

  const addExternalItem = useCallback(
    (item: AgendaItem) => {
      setItems((prev) => {
        const key = normalizeAgendaKey(item);
        if (prev.some((it) => it.id === item.id || normalizeAgendaKey(it) === key)) {
          return prev;
        }
        const category = categories.find((c) => c.id === item.categoryId) ?? categories.find((c) => c.domain === item.domain) ?? categories[0];
        return [{ ...item, categoryId: category?.id ?? item.categoryId, colorId: category?.colorId ?? item.colorId }, ...prev];
      });
      playFeedback('success');
    },
    [categories]
  );

  const contextValue = useMemo(
    () => ({
      items,
      categories,
      currentDate,
      viewMode,
      selectedDomainFilter,
      selectedItemId,
      isDrawerOpen,
      editingItem,
      captureDraft,
      openCaptureDraft,
      isCategoryModalOpen,
      activeSlotTime,
      lastDeletedItems,
      undoLastDelete,
      clearUndoToast,
      deleteMultipleItems,
      duplicateItem,
      rescheduleItem,
      addExternalItem,
      reconcileEducationBlocks,
      setCurrentDate,
      setViewMode,
      setSelectedDomainFilter,
      setSelectedItemId,
      setDrawerOpen,
      setEditingItem,
      setCategoryModalOpen,
      createOrUpdateItem,
      updateRecurringItem,
      deleteItem,
      deleteRecurringOccurrence,
      saveCategory,
      deleteCategory,
      goToToday,
      goToPrevDate,
      goToNextDate,
      openAddDrawerWithSlot,
    }),
    [
      items,
      categories,
      currentDate,
      viewMode,
      setViewMode,
      selectedDomainFilter,
      selectedItemId,
      isDrawerOpen,
      editingItem,
      captureDraft,
      openCaptureDraft,
      isCategoryModalOpen,
      activeSlotTime,
      lastDeletedItems,
      undoLastDelete,
      clearUndoToast,
      deleteMultipleItems,
      duplicateItem,
      rescheduleItem,
      addExternalItem,
      reconcileEducationBlocks,
      goToToday,
      goToPrevDate,
      goToNextDate,
      openAddDrawerWithSlot,
      setDrawerOpen,
      createOrUpdateItem,
      updateRecurringItem,
      deleteItem,
      deleteRecurringOccurrence,
      saveCategory,
      deleteCategory,
    ]
  );

  return (
    <AgendaContext.Provider value={contextValue}>
      {children}
    </AgendaContext.Provider>
  );
}

export function useAgenda() {
  const context = useContext(AgendaContext);
  if (!context) {
    throw new Error('useAgenda must be used within an AgendaProvider');
  }
  return context;
}
