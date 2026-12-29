/**
 * Medusa — Agenda Container
 *
 * Orquestrador principal da camada temporal (Temporal OS).
 * Conecta as visualizações (Dia, Semana, Mês, Lista), filtros por domínio,
 * seleção, painel de detalhes, drawer de criação/edição e modal de categorias.
 */

'use client';

import React, { useCallback, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';
import { useMedusaChat } from '@/context/MedusaChatContext';
import './orbita-agenda.css';
import { AgendaItem } from '@/types/agenda';
import { useAgenda } from '@/context/AgendaContext';
import { useShell } from '@/context/ShellContext';
import { IslandState } from '@/types/shell';
import { playFeedback } from '@/lib/audioFeedback';
import { AgendaHeader } from './AgendaHeader';
import { AgendaFilters } from './AgendaFilters';
import { DayView } from './DayView';
import { WeekView } from './WeekView';
import { MonthView } from './MonthView';
import { ListView } from './ListView';
import { EventDetailPanel } from './EventDetailPanel';
import { AgendaContextSummary } from './AgendaContextSummary';
import { DayOverviewView } from '@/components/hoje/DayOverviewView';
import { EventFormDrawer } from './EventFormDrawer';
import { CategoryModal } from './CategoryModal';
import {
  calculateDurationMinutes,
  detectTimeConflicts,
  expandRecurringItems,
  findCompatibleTimeSlots,
  getWeekDays,
} from './agendaHelpers';
import { formatDateISO } from './agendaFixtures';

export function AgendaContainer() {
  const {
    items,
    categories,
    currentDate,
    viewMode,
    selectedDomainFilter,
    selectedItemId,
    isDrawerOpen,
    editingItem,
    captureDraft,
    isCategoryModalOpen,
    activeSlotTime,
    lastDeletedItems,
    setCurrentDate,
    setViewMode,
    setSelectedDomainFilter,
    setSelectedItemId,
    setDrawerOpen,
    setEditingItem,
    setCategoryModalOpen,
    createOrUpdateItem,
    deleteItem,
    deleteRecurringOccurrence,
    deleteMultipleItems,
    duplicateItem,
    undoLastDelete,
    clearUndoToast,
    rescheduleItem,
    saveCategory,
    deleteCategory,
    goToToday,
    goToPrevDate,
    goToNextDate,
    openAddDrawerWithSlot,
  } = useAgenda();

  const { triggerIslandNotification, geometry, breakpoint } = useShell();
  const { isChatOpen } = useMedusaChat();
  const reduced = useSystemReducedMotion();
  const [detailTarget, setDetailTarget] = React.useState<HTMLElement | null>(null);
  useEffect(() => {
    setDetailTarget(breakpoint === 'desktop' && geometry.isContextVisible && !isChatOpen
      ? document.querySelector<HTMLElement>('#context-panel #orbita-agenda-detail-target') : null);
  }, [breakpoint, geometry.isContextVisible, isChatOpen]);
  const [daySubMode, setDaySubMode] = React.useState<'visao_do_dia' | 'grade'>('grade');
  const [filtersOpen, setFiltersOpen] = React.useState(true);
  const selectedFilterLabel = selectedDomainFilter === 'all' ? undefined : ({ education: 'Educação', body: 'Corpo', finance: 'Finanças', personal: 'Pessoal', work: 'Trabalho', external: 'Integrações', spiritual: 'Espiritual', guardian: 'Guardian' } as const)[selectedDomainFilter];
  const detailPanelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!selectedItemId || !detailPanelRef.current || (!detailTarget && breakpoint === 'desktop')) return;
    detailPanelRef.current.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'nearest' });
    detailPanelRef.current.focus({ preventScroll: true });
  }, [selectedItemId, detailTarget, breakpoint, reduced]);

  // Auto-dismiss do Toast de Desfazer após 6 segundos
  useEffect(() => {
    if (!lastDeletedItems || lastDeletedItems.length === 0) return;
    const timer = setTimeout(() => {
      clearUndoToast();
    }, 6000);
    return () => clearTimeout(timer);
  }, [lastDeletedItems, clearUndoToast]);

  const handleChangeViewMode = useCallback(
    (mode: typeof viewMode) => {
      if (mode === viewMode) return;
      setViewMode(mode);
      playFeedback('navigation');
    },
    [viewMode, setViewMode]
  );

  const handleSaveItem = useCallback(
    (itemData: Parameters<typeof createOrUpdateItem>[0], scope?: 'this' | 'following' | 'series') => {
      createOrUpdateItem(itemData, scope);
      triggerIslandNotification({
        title: itemData.id ? 'Evento atualizado' : 'Evento criado',
        desc:
          scope === 'this'
            ? 'Alteração aplicada somente a este evento'
            : scope === 'following'
            ? 'Alteração aplicada a este e futuros eventos'
            : scope === 'series'
            ? 'Alteração aplicada a toda a série'
            : 'Sincronizado na Agenda',
        badge: scope ? 'Recorrência' : 'Agenda',
        state: 'success',
        durationMs: 1600,
      });
      playFeedback('success');
    },
    [createOrUpdateItem, triggerIslandNotification]
  );

  const handleDeleteItem = useCallback(
    (itemId: string) => {
      deleteItem(itemId);
      triggerIslandNotification({
        title: 'Evento excluído',
        desc: 'Pode ser desfeito em instantes',
        badge: 'Excluído',
        state: 'attention',
        durationMs: 1800,
      });
      playFeedback('delete');
    },
    [deleteItem, triggerIslandNotification]
  );

  const handleDeleteMultipleItems = useCallback(
    (itemIds: string[]) => {
      deleteMultipleItems(itemIds);
      triggerIslandNotification({
        title: `${itemIds.length} eventos excluídos`,
        desc: 'Desfazer disponível no rodapé',
        badge: 'Excluído',
        state: 'attention',
        durationMs: 2000,
      });
      playFeedback('delete');
    },
    [deleteMultipleItems, triggerIslandNotification]
  );

  const handleDeleteRecurringOccurrence = useCallback(
    (item: AgendaItem, scope: 'this' | 'following' | 'series') => {
      deleteRecurringOccurrence(item, scope);
      triggerIslandNotification({
        title: scope === 'series' ? 'Série inteira excluída' : 'Ocorrência excluída',
        desc: 'Desfazer disponível no rodapé',
        badge: 'Recorrente',
        state: 'attention',
        durationMs: 1800,
      });
      playFeedback('delete');
    },
    [deleteRecurringOccurrence, triggerIslandNotification]
  );

  const handleUndo = useCallback(() => {
    undoLastDelete();
    triggerIslandNotification({
      title: 'Evento restaurado',
      desc: 'Retornado à sua linha do tempo',
      badge: 'Restaurado',
      state: 'success',
      durationMs: 1600,
    });
    playFeedback('ready');
  }, [undoLastDelete, triggerIslandNotification]);

  const handleReschedule = useCallback(
    (itemId: string, date: string, startTime: string, endTime: string) => {
      rescheduleItem(itemId, date, startTime, endTime);
      triggerIslandNotification({
        title: 'Horário ajustado',
        desc: `${startTime}–${endTime}`,
        badge: 'Agenda',
        state: 'success',
        durationMs: 1500,
      });
      playFeedback('action');
    },
    [rescheduleItem, triggerIslandNotification]
  );

  // Expansão virtual de rotinas recorrentes para o horizonte visual atual
  const expandedItems = useMemo(() => {
    const week = getWeekDays(currentDate);
    const startDate = new Date(week[0]);
    startDate.setDate(startDate.getDate() - 14); // 2 semanas antes
    const endDate = new Date(week[6]);
    endDate.setDate(endDate.getDate() + 35); // 5 semanas depois
    return expandRecurringItems(items, startDate, endDate);
  }, [items, currentDate]);

  // Contagem de itens por domínio para os filtros
  const countsByDomain = useMemo(() => {
    const counts: Record<string, number> = { all: expandedItems.length };
    expandedItems.forEach((it) => {
      counts[it.domain] = (counts[it.domain] || 0) + 1;
    });
    return counts;
  }, [expandedItems]);

  // Itens filtrados pelo domínio selecionado
  const filteredItems = useMemo(() => {
    if (selectedDomainFilter === 'all') return expandedItems;
    return expandedItems.filter((it) => it.domain === selectedDomainFilter);
  }, [expandedItems, selectedDomainFilter]);

  // Item selecionado para o painel de detalhes
  const selectedItem = useMemo(() => {
    if (!selectedItemId) return null;
    return expandedItems.find((it) => it.id === selectedItemId) || null;
  }, [selectedItemId, expandedItems]);

  const selectedCategory = useMemo(() => {
    if (!selectedItem) return undefined;
    return categories.find((c) => c.id === selectedItem.categoryId);
  }, [selectedItem, categories]);

  // Detecção de conflito para o item selecionado
  const selectedItemConflict = useMemo(() => {
    if (!selectedItem) return undefined;
    const dayItems = expandedItems.filter((it) => it.date === selectedItem.date);
    const conflicts = detectTimeConflicts(dayItems);
    return conflicts.find(
      (c) => c.itemA.id === selectedItem.id || c.itemB.id === selectedItem.id
    );
  }, [selectedItem, expandedItems]);

  const handleOpenEdit = (itemToEdit: typeof selectedItem) => {
    if (!itemToEdit) return;
    setEditingItem(itemToEdit);
    setDrawerOpen(true);
  };

  // Sugestões de "próximo horário compatível" (seções 5/6) — busca lacunas REALMENTE livres
  // (reaproveita calculateFreeTimeSlots via findCompatibleTimeSlots), não um motor de
  // otimização definitivo. Só calculado quando o item selecionado tem um conflito real.
  const conflictSuggestions = useMemo(() => {
    if (!selectedItem || !selectedItemConflict || !selectedItem.startTime || !selectedItem.endTime) {
      return [];
    }
    // Reagendar uma ocorrência de rotina exigiria o mesmo modelo de exceção por data usado em
    // deleteRecurringOccurrence — fora de escopo desta função; sugestões só para itens simples.
    if (selectedItem.kind === 'routine') return [];
    const duration =
      selectedItem.durationMinutes || calculateDurationMinutes(selectedItem.startTime, selectedItem.endTime);
    return findCompatibleTimeSlots(expandedItems, duration, new Date(`${selectedItem.date}T00:00:00`), 3);
  }, [selectedItem, selectedItemConflict, expandedItems]);

  const handleApplySuggestion = useCallback(
    (item: AgendaItem, suggestion: { date: string; start: string; end: string }) => {
      createOrUpdateItem({
        id: item.id,
        date: suggestion.date,
        startTime: suggestion.start,
        endTime: suggestion.end,
      });
      triggerIslandNotification({
        title: 'Horário reagendado',
        desc: 'Encaixe inteligente aplicado',
        badge: 'Smart Fit',
        state: 'success',
        durationMs: 1600,
      });
      playFeedback('success');
    },
    [createOrUpdateItem, triggerIslandNotification]
  );

  return (
    <main
      id="agenda-main"
      className="orbita-agenda w-full pb-20 px-3 sm:px-5 max-w-[1440px] mx-auto flex flex-col gap-3 pt-4 flex-1"
    >
      {/* 1. Cabeçalho de Navegação, Modos e botão Filtros integrado (zero linha vazia) */}
      <AgendaHeader
        currentDate={currentDate}
        viewMode={viewMode}
        onChangeViewMode={handleChangeViewMode}
        onPrevDate={goToPrevDate}
        onNextDate={goToNextDate}
        onToday={goToToday}
        onOpenAddDrawer={() => {
          setEditingItem(null);
          setDrawerOpen(true);
        }}
        onOpenCategoryModal={() => setCategoryModalOpen(true)}
        filtersOpen={filtersOpen}
        onToggleFilters={() => setFiltersOpen((v) => !v)}
        selectedDomain={selectedDomainFilter}
      />

      {filtersOpen && (
        <AgendaFilters
          selectedDomain={selectedDomainFilter}
          onSelectDomain={setSelectedDomainFilter}
          countsByDomain={countsByDomain}
        />
      )}

      {/* 2. Área Principal de Visualização + Painel Lateral (Ritmo de Hoje na Semana e Mês) */}
      <div className="orbita-agenda-workspace flex flex-col gap-3 items-start w-full">
        <div key={viewMode} data-agenda-view={viewMode} className="orbita-agenda-calendar motion-local-enter flex-1 w-full min-w-0 flex flex-col gap-3">
          {viewMode === 'dia' && (
            <div className="flex items-center gap-1 p-1 bg-surface-secondary/70 border border-border/70 rounded-2xl shadow-subtle w-fit">
              <button
                type="button"
                id="btn-day-submode-overview"
                onClick={() => setDaySubMode('visao_do_dia')}
                className={`px-3 py-1 rounded-xl text-[12px] font-medium transition-colors duration-75 flex items-center gap-1.5 ${
                  daySubMode === 'visao_do_dia'
                    ? 'bg-surface-elevated text-text-primary font-semibold shadow-subtle border border-border/60'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">wb_sunny</span>
                <span>Resumo</span>
              </button>
              <button
                type="button"
                id="btn-day-submode-grid"
                onClick={() => setDaySubMode('grade')}
                className={`px-3 py-1 rounded-xl text-[12px] font-medium transition-colors duration-75 flex items-center gap-1.5 ${
                  daySubMode === 'grade'
                    ? 'bg-surface-elevated text-text-primary font-semibold shadow-subtle border border-border/60'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">view_timeline</span>
                <span>Grade</span>
              </button>
            </div>
          )}

          {viewMode === 'dia' && (
            <div className="flex flex-col gap-4">
              {daySubMode === 'visao_do_dia' ? (
                <DayOverviewView
                  initialDateStr={formatDateISO(currentDate)}
                  onSelectDate={(newDateStr) => {
                    const [y, m, d] = newDateStr.split('-').map(Number);
                    setCurrentDate(new Date(y, m - 1, d));
                  }}
                  onOpenItemDetail={(item) => setSelectedItemId(item.id)}
                />
              ) : (
                <DayView
                  currentDate={currentDate}
                  items={filteredItems}
                  categories={categories}
                  selectedItemId={selectedItemId}
                  onSelectItem={(it) => setSelectedItemId(it.id)}
                  onDoubleClickItem={handleOpenEdit}
                  onContextMenu={(it) => setSelectedItemId(it.id)}
                  onRescheduleItem={handleReschedule}
                  onSelectSlot={openAddDrawerWithSlot}
                />
              )}
            </div>
          )}

          {viewMode === 'semana' && (
            <WeekView
              currentDate={currentDate}
              items={filteredItems}
              categories={categories}
              selectedItemId={selectedItemId}
              onSelectItem={(it) => setSelectedItemId(it.id)}
              onDoubleClickItem={handleOpenEdit}
              onContextMenu={(it) => setSelectedItemId(it.id)}
              onRescheduleItem={handleReschedule}
              onSelectSlot={openAddDrawerWithSlot}
              onSelectDayDate={(date) => setCurrentDate(date)}
              onPrevWeek={goToPrevDate}
              onNextWeek={goToNextDate}
            />
          )}

          {viewMode === 'mes' && (
            <MonthView
              currentDate={currentDate}
              items={filteredItems}
              categories={categories}
              onSelectDate={(date) => {
                setCurrentDate(date);
                setSelectedItemId(null);
              }}
              onSelectItem={(it) => setSelectedItemId(it.id)}
            />
          )}

          {viewMode === 'lista' && (
            <ListView
              currentDate={currentDate}
              items={filteredItems}
              categories={categories}
              selectedItemId={selectedItemId}
              onSelectItem={(it) => setSelectedItemId(it.id)}
              onEditItem={handleOpenEdit}
              onDeleteItem={handleDeleteItem}
              onDeleteMultiple={handleDeleteMultipleItems}
              filterLabel={selectedFilterLabel}
            />
          )}
        </div>

        {/* Painel de Detalhes do Item Selecionado (o Ritmo de Hoje fica apenas no ContextPanel direito) */}
        {selectedItem && !detailTarget && (
          <div ref={detailPanelRef} tabIndex={-1} role="region" aria-label={`Detalhes de ${selectedItem.title}`} className="orbita-agenda-detail-wrap w-full scroll-mt-4 focus:outline-none">
            <EventDetailPanel
              item={selectedItem}
              category={selectedCategory}
              conflict={selectedItemConflict}
              onClose={() => setSelectedItemId(null)}
              onEdit={handleOpenEdit}
              onDelete={handleDeleteItem}
              onDeleteRecurring={handleDeleteRecurringOccurrence}
              onReschedule={handleReschedule}
              onDuplicate={duplicateItem}
              suggestions={conflictSuggestions}
              onApplySuggestion={handleApplySuggestion}
            />
          </div>
        )}
      </div>

        {selectedItem && detailTarget && createPortal(
          <div ref={detailPanelRef} tabIndex={-1} role="region" aria-label={`Detalhes de ${selectedItem.title}`} className="orbita-agenda-detail-wrap w-full scroll-mt-4 focus:outline-none">
            <EventDetailPanel
              item={selectedItem}
              category={selectedCategory}
              conflict={selectedItemConflict}
              onClose={() => setSelectedItemId(null)}
              onEdit={handleOpenEdit}
              onDelete={handleDeleteItem}
              onDeleteRecurring={handleDeleteRecurringOccurrence}
              onReschedule={handleReschedule}
              onDuplicate={duplicateItem}
              suggestions={conflictSuggestions}
              onApplySuggestion={handleApplySuggestion}
            />
          </div>, detailTarget
        )}

      {/* 4. Drawer de Criação e Edição */}
      <EventFormDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
        initialItem={editingItem}
        captureDraft={captureDraft}
        categories={categories}
        defaultDate={formatDateISO(currentDate)}
        defaultStartTime={activeSlotTime?.start || '10:00'}
        defaultEndTime={activeSlotTime?.end || '11:00'}
      />

      {/* 5. Modal de Gerenciamento de Categorias & 24 Cores */}
      <CategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        categories={categories}
        onSaveCategory={saveCategory}
        onDeleteCategory={deleteCategory}
      />

      {/* 6. Toast Flutuante de Desfazer Exclusão (Fase 5 §Recuperação / Undo) */}
      {lastDeletedItems && lastDeletedItems.length > 0 && (
        <aside
          role="status"
          aria-live="polite"
          id="agenda-undo-toast"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-surface border border-medusa-primary/40 shadow-calm animate-in slide-in-from-bottom-4 duration-200"
        >
          <span className="w-2 h-2 rounded-full bg-medusa-primary living-pulse" />
          <span className="text-[12px] font-medium text-text-primary">
            {lastDeletedItems.length === 1
              ? `"${lastDeletedItems[0].title}" removido`
              : `${lastDeletedItems.length} itens removidos`}
          </span>
          <button
            type="button"
            id="btn-agenda-undo"
            onClick={handleUndo}
            className="btn-interactive ml-2 px-3 py-1 rounded-lg bg-medusa-primary hover:opacity-95 text-[#1C2420] text-[11px] font-semibold flex items-center gap-1 shadow-subtle transition-all"
          >
            <span className="material-symbols-outlined text-[14px]">undo</span>
            <span>Desfazer</span>
          </button>
          <button
            type="button"
            id="btn-agenda-dismiss-undo"
            onClick={clearUndoToast}
            aria-label="Dispensar aviso"
            className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-secondary text-[14px]"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </aside>
      )}
    </main>
  );
}
