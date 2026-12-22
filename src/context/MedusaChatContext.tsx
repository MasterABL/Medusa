'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useShell } from '@/context/ShellContext';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';
import { triggerReactiveHighlight, useDockedAIChatListener } from '@/lib/aiPanelBus';

export interface MedusaChatAttachment {
  name: string;
  mimeType: string;
  base64: string;
}

export interface MedusaChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  attachmentName?: string;
  meta?: string;
  createdAt?: string;
}

interface OpenChatOptions {
  prompt?: string;
  autoSend?: boolean;
  extraContext?: string;
}

interface MedusaChatContextValue {
  messages: MedusaChatMessage[];
  loading: boolean;
  isChatOpen: boolean;
  hasUnread: boolean;
  draftInput: string;
  setDraftInput: (value: string) => void;
  openChat: (opts?: OpenChatOptions) => void;
  closeChat: () => void;
  sendMessage: (opts: {
    text?: string;
    attachment?: MedusaChatAttachment | null;
    extraContext?: string;
  }) => Promise<void>;
  clearHistory: () => void;
}

const STORAGE_KEY = 'medusa_docked_chat_history_v1';

const MedusaChatContext = createContext<MedusaChatContextValue | undefined>(undefined);

export function MedusaChatProvider({ children }: { children: React.ReactNode }) {
  const { activeRoute, setContextOpen, setIslandActivity, triggerIslandNotification } = useShell();
  const { profile, janCardsOpen, activeFixedTotal, metaAguaMl } = useMedusaLiveProfile();

  const [messages, setMessages] = useState<MedusaChatMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [draftInput, setDraftInput] = useState('');

  const isChatOpenRef = useRef(isChatOpen);
  useEffect(() => {
    isChatOpenRef.current = isChatOpen;
    if (isChatOpen) setHasUnread(false);
  }, [isChatOpen]);

  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Hidratação segura client-only para nunca dar mismatch SSR/Client
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setMessages(parsed);
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-60)));
    } catch {}
  }, [messages, hydrated]);

  const reactToText = useCallback((text: string) => {
    const low = text.toLowerCase();
    if (low.includes('variáv') || low.includes('variav')) {
      triggerReactiveHighlight('finance-variables', 'urgent', 'Gastos variáveis');
    } else if (
      low.includes('fatura') ||
      low.includes('cart') ||
      low.includes('picpay') ||
      low.includes('nubank') ||
      low.includes('inter')
    ) {
      triggerReactiveHighlight('finance-cards', 'urgent', 'Faturas');
    } else if (low.includes('fixa') || low.includes('fixo') || low.includes('aluguel') || low.includes('faculdade')) {
      triggerReactiveHighlight('finance-fixed', 'focus', 'Contas fixas');
    } else if (low.includes('pluggy') || low.includes('open finance') || low.includes('banco')) {
      triggerReactiveHighlight('finance-pluggy', 'focus', 'Open Finance');
    } else if (
      low.includes('ônibus') ||
      low.includes('onibus') ||
      low.includes('trajeto') ||
      low.includes('inapel') ||
      low.includes('mapa')
    ) {
      triggerReactiveHighlight('hoje-maps', 'focus', 'Trajeto');
    }
  }, []);

  const sendMessage = useCallback(
    async ({
      text = '',
      attachment = null,
      extraContext,
    }: {
      text?: string;
      attachment?: MedusaChatAttachment | null;
      extraContext?: string;
    }) => {
      const trimmed = text.trim();
      if (!trimmed && !attachment) return;

      if (trimmed) reactToText(trimmed);

      const historyPayload = messagesRef.current.slice(-16).map((m) => ({
        role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
        content: m.attachmentName ? `${m.text}\n[Anexo: ${m.attachmentName}]`.trim() : m.text,
      }));

      const userMsg: MedusaChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
        attachmentName: attachment?.name,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setLoading(true);
      setIslandActivity({
        title: attachment ? `Lendo ${attachment.name}` : 'Medusa IA preparando resposta...',
        desc: trimmed ? trimmed.slice(0, 48) : 'Processando em segundo plano',
        badge: 'IA',
        state: 'processing',
        actionLabel: 'Abrir chat',
        onAction: () => {
          setIsChatOpen(true);
          setContextOpen(true);
        },
      });

      try {
        const gastosVariaveisTotal = (profile.gastosVariaveis || []).reduce((acc, g) => acc + g.amount, 0);
        const studySummary =
          Array.isArray(profile.studyTimeline) && profile.studyTimeline.length > 0
            ? ` Estudos hoje: ${profile.studyTimeline.filter((s) => s.done).length}/${profile.studyTimeline.length} concluídos (${
                profile.studyTimeline
                  .filter((s) => !s.done)
                  .map((s) => s.title)
                  .slice(0, 3)
                  .join(', ') || 'tudo concluído'
              }).`
            : '';

        const baseContext = `Guia aberta: ${activeRoute}. Saldo atual: R$ ${profile.saldoAtual.toFixed(
          2,
        )}. Salário: R$ ${(profile.salarioMensal ?? 1518).toFixed(2)}. Faturas Jan: R$ ${janCardsOpen.toFixed(
          2,
        )}. Fixos ativos: R$ ${activeFixedTotal.toFixed(2)}. Variáveis: R$ ${gastosVariaveisTotal.toFixed(
          2,
        )}. Meta água: ${metaAguaMl} ml.${studySummary}${extraContext ? `\nContexto da tela: ${extraContext}` : ''}`;

        const res = await fetch('/api/ia', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: 'auto',
            messages: historyPayload,
            prompt: trimmed,
            context: baseContext,
            ...(attachment ? { attachments: [attachment] } : {}),
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.ok) {
          const detailHint = Array.isArray(data?.details) ? ` (${data.details.slice(0, 2).join(' | ')})` : '';
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: 'ai',
              text: `${data?.error || 'Não foi possível responder.'}${detailHint}`,
              createdAt: new Date().toISOString(),
            },
          ]);
          setIslandActivity(null);
          triggerIslandNotification({
            title: 'Erro na Medusa IA',
            desc: 'Clique para tentar novamente',
            badge: 'Erro',
            state: 'error',
            durationMs: 6000,
            actionLabel: 'Abrir',
            onAction: () => {
              setIsChatOpen(true);
              setContextOpen(true);
            },
          });
        } else {
          const reply = String(data.text);
          reactToText(reply);
          setMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              role: 'ai',
              text: reply,
              meta: `${data.provider} · ${data.model}`,
              createdAt: new Date().toISOString(),
            },
          ]);
          setIslandActivity(null);
          if (!isChatOpenRef.current) {
            setHasUnread(true);
            triggerIslandNotification({
              title: 'Medusa IA respondeu',
              desc: reply.replace(/\s+/g, ' ').slice(0, 46),
              badge: 'Pronto',
              state: 'success',
              durationMs: 7000,
              actionLabel: 'Ver',
              onAction: () => {
                setIsChatOpen(true);
                setContextOpen(true);
              },
            });
          } else {
            triggerIslandNotification({
              title: 'Resposta pronta',
              desc: `${data.provider}`,
              badge: 'IA',
              state: 'success',
              durationMs: 2400,
            });
          }
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'ai',
            text: 'Erro de conexão com /api/ia.',
            createdAt: new Date().toISOString(),
          },
        ]);
        setIslandActivity(null);
        triggerIslandNotification({
          title: 'Falha de conexão na IA',
          desc: 'Verifique a rede e tente de novo',
          badge: 'Erro',
          state: 'error',
          durationMs: 6000,
          actionLabel: 'Abrir',
          onAction: () => {
            setIsChatOpen(true);
            setContextOpen(true);
          },
        });
      } finally {
        setLoading(false);
      }
    },
    [activeFixedTotal, activeRoute, janCardsOpen, metaAguaMl, profile, reactToText, setContextOpen, setIslandActivity, triggerIslandNotification],
  );

  const openChat = useCallback(
    (opts?: OpenChatOptions) => {
      setIsChatOpen(true);
      setHasUnread(false);
      setContextOpen(true);
      if (opts?.prompt) {
        if (opts.autoSend) {
          void sendMessage({ text: opts.prompt, extraContext: opts.extraContext });
        } else {
          setDraftInput(opts.prompt);
        }
      }
    },
    [sendMessage, setContextOpen],
  );

  const closeChat = useCallback(() => {
    setIsChatOpen(false);
  }, []);

  const clearHistory = useCallback(() => {
    setMessages([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }, []);

  // Mantém compatibilidade total com todos os callers de openDockedAIChat() no site inteiro
  useDockedAIChatListener(
    useCallback(
      (detail) => {
        if (detail.open) {
          openChat({ prompt: detail.prompt });
        } else {
          closeChat();
        }
      },
      [closeChat, openChat],
    ),
  );

  return (
    <MedusaChatContext.Provider
      value={{
        messages,
        loading,
        isChatOpen,
        hasUnread,
        draftInput,
        setDraftInput,
        openChat,
        closeChat,
        sendMessage,
        clearHistory,
      }}
    >
      {children}
    </MedusaChatContext.Provider>
  );
}

export function useMedusaChat() {
  const ctx = useContext(MedusaChatContext);
  if (!ctx) {
    throw new Error('useMedusaChat must be used within a MedusaChatProvider');
  }
  return ctx;
}
