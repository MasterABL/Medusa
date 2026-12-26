'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';

interface AndroidExpenseRow {
  id: string;
  bank_name: string;
  merchant: string;
  amount: number;
  status: 'pending' | 'confirmed' | 'ignored' | 'auto_recorded' | 'undone';
  detected_at: string;
}

function brl(v: number) {
  return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatShortBrt(iso: string) {
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return '';
  }
}

/**
 * Opção B (aprovada pelo Abimael em 26/12/2026):
 * Compras detectadas pelo celular entram automaticamente com filtro rígido,
 * e aparecem nesta lista compacta para conferir em 1 toque ("Tudo certo ✓") ou remover ("Desfazer").
 */
export function AndroidPurchaseReviewStrip({ onChanged }: { onChanged?: () => void }) {
  const [items, setItems] = useState<AndroidExpenseRow[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/android/expense-detect', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok && Array.isArray(data.items)) {
        const reviewable = (data.items as AndroidExpenseRow[]).filter(
          (it) => it.status === 'auto_recorded' || it.status === 'pending',
        );
        setItems(reviewable.slice(0, 8));
      }
    } catch {}
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAction = async (item: AndroidExpenseRow, action: 'confirm' | 'undo') => {
    setBusyId(item.id);
    setNotice(null);
    try {
      const res = await fetch('/api/android/expense-confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pendingId: item.id, action }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        playFeedback(action === 'confirm' ? 'success' : 'action');
        setItems((prev) => prev.filter((x) => x.id !== item.id));
        setNotice(
          action === 'undo'
            ? `"${item.merchant}" removido das Finanças.`
            : `"${item.merchant}" conferido.`,
        );
        onChanged?.();
      } else {
        setNotice(data?.error || 'Não foi possível atualizar agora.');
      }
    } catch {
      setNotice('Sem conexão agora.');
    } finally {
      setBusyId(null);
    }
  };

  if (items.length === 0 && !notice) return null;

  return (
    <section
      aria-label="Compras detectadas pelo celular"
      className="rounded-2xl border border-[#9ACBF5]/50 bg-[#9ACBF5]/10 dark:bg-[#9ACBF5]/8 p-4 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px] text-[#3B74A6] dark:text-[#9ACBF5]">
            smartphone
          </span>
          <h3 className="text-[13px] font-semibold text-text-primary">
            Compras do celular para conferir ({items.length})
          </h3>
        </div>
        {notice && (
          <span className="text-[11px] font-medium text-[#2E7D6A] dark:text-[#94DFC8]">
            {notice}
          </span>
        )}
      </div>

      {items.length > 0 && (
        <div className="space-y-1.5">
          {items.map((it) => {
            const isBusy = busyId === it.id;
            const isPending = it.status === 'pending';
            return (
              <div
                key={it.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-surface px-3 py-2 text-[12px]"
              >
                <div className="min-w-0">
                  <div className="font-medium text-text-primary truncate">
                    {it.merchant}{' '}
                    <span className="text-text-muted font-normal">· {it.bank_name}</span>
                  </div>
                  <div className="text-[11px] text-text-muted">
                    {brl(it.amount)} · {formatShortBrt(it.detected_at)} ·{' '}
                    {isPending ? 'aguardando entrar' : 'já lançado automaticamente'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAction(it, 'confirm')}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#94DFC8]/25 text-[#2E7D6A] dark:text-[#94DFC8] hover:bg-[#94DFC8]/35 transition-colors disabled:opacity-50"
                  >
                    {isPending ? 'Lançar ✓' : 'Tudo certo ✓'}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAction(it, 'undo')}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#F0A8B0]/20 text-[#B95C68] dark:text-[#F0A8B0] hover:bg-[#F0A8B0]/30 transition-colors disabled:opacity-50"
                  >
                    Desfazer
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
