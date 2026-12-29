'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useShell } from '@/context/ShellContext';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';
import { useFinance } from '@/context/FinanceContext';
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
  promptUsed?: string;
  providerName?: string;
  modelName?: string;
  memoryUsed?: number;
  feedbackRating?: 'up' | 'down';
  feedbackMessage?: string;
  createdAt?: string;
  /** Chave de isolamento de contexto (ex.: edu:faculdade:fac-mod-3) para impedir vazamento entre trilhas. */
  contextKey?: string;
}

interface OpenChatOptions {
  prompt?: string;
  autoSend?: boolean;
  extraContext?: string;
  contextKey?: string;
}

export interface StudyChatContext {
  contextKey: string;
  extraContext: string;
  label?: string;
  trackLabel?: string;
}

interface MedusaChatContextValue {
  messages: MedusaChatMessage[];
  loading: boolean;
  isChatOpen: boolean;
  hasUnread: boolean;
  draftInput: string;
  setDraftInput: (value: string) => void;
  activeStudyContext: StudyChatContext | null;
  setActiveStudyContext: (ctx: StudyChatContext | null) => void;
  openChat: (opts?: OpenChatOptions) => void;
  closeChat: () => void;
  sendMessage: (opts: {
    text?: string;
    attachment?: MedusaChatAttachment | null;
    extraContext?: string;
    contextKey?: string;
  }) => Promise<void>;
  submitFeedback: (
    messageId: string,
    rating: 'up' | 'down',
    correctionNote?: string,
  ) => Promise<{ ok: boolean; message: string }>;
  clearHistory: () => void;
}

const LEGACY_STORAGE_KEY = 'medusa_docked_chat_history_v1';
const FINANCE_QUERY_RE =
  /\b(dinheiro|fatura|cart[aã]o|sal[aá]rio|gasto|d[ií]vida|banco|pix|picpay|nubank|inter|sobra|saldo|plano 2027|meta)\b/i;

const MedusaChatContext = createContext<MedusaChatContextValue | undefined>(undefined);

export function MedusaChatProvider({ children }: { children: React.ReactNode }) {
  const { activeRoute, setContextOpen, setIslandActivity, triggerIslandNotification } = useShell();
  const { profile, metaAguaMl } = useMedusaLiveProfile();
  const {
    bundle: financeBundle,
    equation: financeEquation,
    cashflow: financeCashflow,
    selectedMonth: financeMonth,
    projection2027,
    intelligence: financeIntel,
  } = useFinance();

  const [messages, setMessages] = useState<MedusaChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(false);
  const [draftInput, setDraftInput] = useState('');
  const [activeStudyContext, setActiveStudyContextState] = useState<StudyChatContext | null>(null);
  const activeStudyContextRef = useRef<StudyChatContext | null>(null);
  const setActiveStudyContext = useCallback((ctx: StudyChatContext | null) => {
    activeStudyContextRef.current = ctx;
    setActiveStudyContextState(ctx);
  }, []);

  const isChatOpenRef = useRef(isChatOpen);
  useEffect(() => {
    isChatOpenRef.current = isChatOpen;
    if (isChatOpen) setHasUnread(false);
  }, [isChatOpen]);

  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Zero dados sensíveis no localStorage: limpa qualquer histórico antigo salvo no browser ao montar
  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {}
  }, []);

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
      contextKey,
    }: {
      text?: string;
      attachment?: MedusaChatAttachment | null;
      extraContext?: string;
      contextKey?: string;
    }) => {
      const trimmed = text.trim();
      if (!trimmed && !attachment) return;

      if (trimmed) reactToText(trimmed);

      const effectiveContextKey =
        contextKey ?? (activeRoute === 'educacao' ? activeStudyContextRef.current?.contextKey : undefined);
      const effectiveExtraContext =
        extraContext ?? (activeRoute === 'educacao' ? activeStudyContextRef.current?.extraContext : undefined);

      // Isola histórico do Tutor IA por trilha/aula em Educação para não misturar Faculdade, Inglês e ENEM.
      const scopedHistorySource = effectiveContextKey?.startsWith('edu:')
        ? messagesRef.current.filter((m) => m.contextKey === effectiveContextKey)
        : messagesRef.current;

      const historyPayload = scopedHistorySource.slice(-16).map((m) => ({
        role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
        content: m.attachmentName ? `${m.text}\n[Anexo: ${m.attachmentName}]`.trim() : m.text,
      }));

      const userMsg: MedusaChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
        attachmentName: attachment?.name,
        createdAt: new Date().toISOString(),
        contextKey: effectiveContextKey,
      };
      setMessages((prev) => [...prev, userMsg]);
      setLoading(true);
      setIslandActivity({
        title: attachment ? 'Lendo anexo' : 'Preparando resposta',
        desc: 'Medusa IA',
        badge: 'IA',
        state: 'processing',
        actionLabel: 'Abrir chat',
        onAction: () => {
          setIsChatOpen(true);
          setContextOpen(true);
        },
      }, 'chat');

      try {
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

        const hasAttachment = Boolean(attachment);
        const includeFinanceContext =
          !hasAttachment &&
          (activeRoute === 'financas' || activeRoute === 'hoje' || FINANCE_QUERY_RE.test(trimmed));

        let financeSummary = '';
        if (includeFinanceContext) {
          financeSummary = `Saldo atual: R$ ${profile.saldoAtual.toFixed(2)}.`;
          if (financeBundle && financeEquation) {
            const cardNameById = new Map(financeBundle.creditCards.map((c) => [c.id, c.name]));
            const openInvoicesList = financeBundle.invoices
              .filter((i) => i.status !== 'paga' && i.amount > 0)
              .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''))
              .slice(0, 14)
              .map(
                (i) =>
                  `${cardNameById.get(i.card_id) || 'Cartão'} ${i.reference_month}: R$ ${i.amount.toFixed(2)} (venc ${i.due_date}, ${i.status})`,
              )
              .join('; ');
            const activeDebtsList = financeBundle.debts
              .filter((d) => !d.is_paid_off)
              .map(
                (d) =>
                  `${d.name}: total R$ ${d.total_amount.toFixed(2)}, parcela R$ ${d.monthly_installment.toFixed(2)} (${d.paid_installments}/${d.total_installments} pagas, dia ${d.due_day})`,
              )
              .join('; ');
            const activeFixedList = financeBundle.fixedBills
              .filter((b) => b.is_active)
              .map((b) => `${b.name} R$ ${b.amount.toFixed(2)} (dia ${b.due_day})`)
              .join(', ');
            const goalsList = financeBundle.goals
              .map((g) => `${g.name}: R$ ${g.current_amount.toFixed(2)} / R$ ${g.target_amount.toFixed(2)}`)
              .join('; ');
            const topCats = financeIntel
              ? financeIntel.categories
                  .slice(0, 5)
                  .map((c) => `${c.label}: R$ ${c.total.toFixed(2)} (${c.pct}%)`)
                  .join(', ')
              : '';
            const totalSalary = financeBundle.settings.salary_day_15 + financeBundle.settings.salary_day_30;

            const cashflowNotes = financeCashflow
              ? financeCashflow.insights.map((i) => `${i.title}: ${i.detail}`).join(' | ')
              : '';

            financeSummary = [
              `[FINANÇAS REAIS SUPABASE · mês selecionado ${financeMonth}]`,
              `Virada/Em conta: R$ ${financeBundle.settings.current_balance.toFixed(2)} (isolada somente em ${financeEquation.balanceAnchorMonth} para ${financeBundle.settings.balance_purpose || 'Faculdade, Mãe e Pai'} · neste mês entra R$ ${financeEquation.saldoInicial.toFixed(2)}).`,
              `Salário líquido mensal: R$ ${totalSalary.toFixed(2)} (dia ${financeBundle.settings.payday_1}: R$ ${financeBundle.settings.salary_day_15.toFixed(2)} + dia ${financeBundle.settings.payday_2}: R$ ${financeBundle.settings.salary_day_30.toFixed(2)}).`,
              `Prêmio mensal: R$ ${financeEquation.monthlyPremium.toFixed(2)}. Vale Alimentação: R$ ${financeEquation.vaAmount.toFixed(2)} (${financeEquation.vaPassThroughMother ? 'vai 100% para a mãe — neutro no caixa livre' : 'entra no caixa livre'}).`,
              `Entradas extras só de ${financeMonth}: R$ ${financeEquation.entradasExtras.toFixed(2)}.`,
              `Equação ${financeMonth}: Entradas R$ ${financeEquation.entradas.toFixed(2)} - (Fixos R$ ${financeEquation.fixos.toFixed(2)} + Variáveis R$ ${financeEquation.variaveis.toFixed(2)} + Faturas do mês R$ ${financeEquation.faturas.toFixed(2)} + Parcela dívida R$ ${financeEquation.parcelaDivida.toFixed(2)}) = Saldo Real R$ ${financeEquation.saldoReal.toFixed(2)}.`,
              `Contas fixas ativas: ${activeFixedList || 'nenhuma'}.`,
              `Faturas em aberto (todos os meses; PicPay só consegue pagar dia 30): ${openInvoicesList || 'nenhuma'}.`,
              `Dívidas ativas: ${activeDebtsList || 'nenhuma'}.`,
              `Metas: ${goalsList || 'nenhuma'}.`,
              cashflowNotes ? `Inteligência de Caixa d1→d30: ${cashflowNotes}.` : '',
              projection2027
                ? `Plano 2027: faturas em aberto R$ ${projection2027.totalOpenInvoices.toFixed(2)} + dívidas R$ ${projection2027.totalRemainingDebts.toFixed(2)} = total R$ ${projection2027.totalDebtLoad.toFixed(2)} (aporte configurado R$ ${projection2027.monthlyCommitment.toFixed(2)}/mês).`
                : '',
              topCats
                ? `Raio-X Open Finance (últimos 60d): ${topCats}. Juros/multas detectados: R$ ${(financeIntel?.interestAndFeesTotal || 0).toFixed(2)}.`
                : '',
            ]
              .filter(Boolean)
              .join('\n');
          }
        }

        const baseContext = [
          `Guia aberta: ${activeRoute}.`,
          financeSummary,
          `Meta água: ${metaAguaMl} ml.${studySummary}`,
          effectiveExtraContext ? `Contexto da tela: ${effectiveExtraContext}` : '',
        ]
          .filter(Boolean)
          .join('\n');

        const res = await fetch('/api/ia', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: 'auto',
            activeRoute,
            messages: historyPayload,
            prompt: trimmed,
            context: baseContext,
            ...(attachment ? { attachments: [attachment], untrustedContent: true } : {}),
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
          setIslandActivity(null, 'chat');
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
              promptUsed: trimmed || (attachment ? `Anexo: ${attachment.name}` : ''),
              providerName: String(data.provider || ''),
              modelName: String(data.model || ''),
              memoryUsed: Number(data?.memory?.used || 0),
              createdAt: new Date().toISOString(),
              contextKey: effectiveContextKey,
            },
          ]);
          setIslandActivity(null, 'chat');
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
        setIslandActivity(null, 'chat');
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
    [activeRoute, financeBundle, financeCashflow, financeEquation, financeIntel, financeMonth, metaAguaMl, profile, projection2027, reactToText, setContextOpen, setIslandActivity, triggerIslandNotification],
  );

  const openChat = useCallback(
    (opts?: OpenChatOptions) => {
      setIsChatOpen(true);
      setHasUnread(false);
      setContextOpen(true);
      if (opts?.contextKey && opts?.extraContext) {
        const current = activeStudyContextRef.current;
        setActiveStudyContext({
          contextKey: opts.contextKey,
          extraContext: opts.extraContext,
          label: current?.contextKey === opts.contextKey ? current.label : undefined,
          trackLabel: current?.contextKey === opts.contextKey ? current.trackLabel : undefined,
        });
      }
      if (opts?.prompt) {
        if (opts.autoSend) {
          void sendMessage({
            text: opts.prompt,
            extraContext: opts.extraContext,
            contextKey: opts.contextKey,
          });
        } else {
          setDraftInput(opts.prompt);
        }
      }
    },
    [sendMessage, setActiveStudyContext, setContextOpen],
  );

  const closeChat = useCallback(() => {
    setIsChatOpen(false);
  }, []);

  const submitFeedback = useCallback(
    async (
      messageId: string,
      rating: 'up' | 'down',
      correctionNote?: string,
    ): Promise<{ ok: boolean; message: string }> => {
      const target = messagesRef.current.find((m) => m.id === messageId && m.role === 'ai');
      if (!target) return { ok: false, message: 'Mensagem não encontrada.' };
      try {
        const res = await fetch('/api/ia/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            rating,
            activeRoute,
            userPrompt: target.promptUsed || '',
            aiResponse: target.text,
            correctionNote: correctionNote?.trim() || undefined,
            provider: target.providerName,
            model: target.modelName,
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) {
          return { ok: false, message: data?.error || 'Não foi possível salvar agora.' };
        }
        const msg = String(data.message || (rating === 'up' ? 'Salvo no treino ' : 'Feedback registrado '));
        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId ? { ...m, feedbackRating: rating, feedbackMessage: msg } : m,
          ),
        );
        return { ok: true, message: msg };
      } catch {
        return { ok: false, message: 'Sem conexão para salvar feedback.' };
      }
    },
    [activeRoute],
  );

  const clearHistory = useCallback(() => {
    setMessages([]);
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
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
        activeStudyContext,
        setActiveStudyContext,
        openChat,
        closeChat,
        sendMessage,
        submitFeedback,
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
