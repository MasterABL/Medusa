'use client';

import { useEffect, useState } from 'react';

export type ReactiveBlockId =
  | 'finance-cards'
  | 'finance-fixed'
  | 'finance-variables'
  | 'finance-pluggy'
  | 'hoje-maps'
  | 'hoje-water';

export interface ReactiveHighlight {
  blockId: ReactiveBlockId;
  tone: 'urgent' | 'focus';
  reason?: string;
}

const CHAT_EVENT = 'medusa:docked-chat-toggle';
const HIGHLIGHT_EVENT = 'medusa:reactive-highlight';

export function openDockedAIChat(detail?: { prompt?: string; highlight?: ReactiveHighlight }) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CHAT_EVENT, { detail: { open: true, ...(detail || {}) } }));
  if (detail?.highlight) {
    triggerReactiveHighlight(detail.highlight.blockId, detail.highlight.tone, detail.highlight.reason);
  }
}

export function closeDockedAIChat() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CHAT_EVENT, { detail: { open: false } }));
}

export function triggerReactiveHighlight(
  blockId: ReactiveBlockId,
  tone: 'urgent' | 'focus' = 'urgent',
  reason?: string,
) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(HIGHLIGHT_EVENT, { detail: { blockId, tone, reason } }));
}

export function useDockedAIChatListener(
  onChange: (detail: { open: boolean; prompt?: string }) => void,
) {
  useEffect(() => {
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<{ open: boolean; prompt?: string }>).detail;
      if (detail) onChange(detail);
    };
    window.addEventListener(CHAT_EVENT, handler);
    return () => window.removeEventListener(CHAT_EVENT, handler);
  }, [onChange]);
}

export function useReactiveHighlight(blockId: ReactiveBlockId): ReactiveHighlight | null {
  const [active, setActive] = useState<ReactiveHighlight | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const handler = (ev: Event) => {
      const detail = (ev as CustomEvent<ReactiveHighlight>).detail;
      if (!detail) return;
      if (detail.blockId === blockId) {
        setActive(detail);
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => setActive(null), 9000);
      }
    };
    window.addEventListener(HIGHLIGHT_EVENT, handler);
    return () => {
      window.removeEventListener(HIGHLIGHT_EVENT, handler);
      if (timer) clearTimeout(timer);
    };
  }, [blockId]);

  return active;
}
