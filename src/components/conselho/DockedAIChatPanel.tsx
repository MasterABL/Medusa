'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useShell } from '@/context/ShellContext';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';
import { MascotAvatar, speakAsMascot, stopMascotSpeech } from './MascotesIA';
import { useMascotSpeechState } from '@/lib/mascotVoiceEngine';
import { triggerReactiveHighlight } from '@/lib/aiPanelBus';
import { FormattedChatText } from '@/components/ui/FormattedChatText';

interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  meta?: string;
}

interface DockedAIChatPanelProps {
  initialPrompt?: string;
  onBackToPanel: () => void;
  onClosePanel: () => void;
}

export function DockedAIChatPanel({ initialPrompt, onBackToPanel, onClosePanel }: DockedAIChatPanelProps) {
  const { activeRoute } = useShell();
  const { profile, janCardsOpen, activeFixedTotal, metaAguaMl } = useMedusaLiveProfile();
  const speech = useMascotSpeechState();

  const [input, setInput] = useState(initialPrompt || '');
  const [loading, setLoading] = useState(false);
  const [attachment, setAttachment] = useState<{ name: string; mimeType: string; base64: string } | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem('medusa_docked_chat_history_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [];
  });
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const gastosVariaveisTotal = (profile.gastosVariaveis || []).reduce((acc, g) => acc + g.amount, 0);

  useEffect(() => {
    if (messages.length === 0) return;
    try {
      localStorage.setItem('medusa_docked_chat_history_v1', JSON.stringify(messages.slice(-50)));
    } catch {}
  }, [messages]);

  useEffect(() => {
    if (initialPrompt) setInput(initialPrompt);
  }, [initialPrompt]);

  // Auto-redimensiona a caixa de texto conforme você digita (igual ao chat do Antigravity)
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(200, Math.max(42, el.scrollHeight))}px`;
  }, [input]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const reactToText = (text: string) => {
    const low = text.toLowerCase();
    if (low.includes('variáv') || low.includes('variav')) {
      triggerReactiveHighlight('finance-variables', 'urgent', 'Gastos variáveis');
    } else if (low.includes('fatura') || low.includes('cart') || low.includes('picpay') || low.includes('nubank') || low.includes('inter')) {
      triggerReactiveHighlight('finance-cards', 'urgent', 'Faturas');
    } else if (low.includes('fixa') || low.includes('fixo') || low.includes('aluguel') || low.includes('faculdade')) {
      triggerReactiveHighlight('finance-fixed', 'focus', 'Contas fixas');
    } else if (low.includes('pluggy') || low.includes('open finance') || low.includes('banco')) {
      triggerReactiveHighlight('finance-pluggy', 'focus', 'Open Finance');
    } else if (low.includes('ônibus') || low.includes('onibus') || low.includes('trajeto') || low.includes('inapel') || low.includes('mapa')) {
      triggerReactiveHighlight('hoje-maps', 'focus', 'Trajeto');
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setMessages((prev) => [...prev, { id: `err-${Date.now()}`, role: 'ai', text: 'Arquivo acima de 4 MB.' }]);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setAttachment({ name: file.name, mimeType: file.type || 'application/octet-stream', base64 });
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const promptText =
      input.trim() ||
      (attachment ? `Leia e resuma o arquivo anexo (${attachment.name}).` : '');
    if (!promptText || loading) return;

    reactToText(promptText);
    const historyPayload = messages.slice(-14).map((m) => ({
      role: m.role === 'user' ? ('user' as const) : ('assistant' as const),
      content: m.text,
    }));

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: attachment ? `${promptText}\n[Anexo: ${attachment.name}]` : promptText,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    const currentAtt = attachment;
    setAttachment(null);
    setLoading(true);

    try {
      const studySummary =
        Array.isArray(profile.studyTimeline) && profile.studyTimeline.length > 0
          ? ` Estudos hoje: ${profile.studyTimeline.filter((s) => s.done).length}/${profile.studyTimeline.length} concluídos (${profile.studyTimeline.filter((s) => !s.done).map((s) => s.title).slice(0, 3).join(', ') || 'tudo concluído'}).`
          : '';

      const res = await fetch('/api/ia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'auto',
          messages: historyPayload,
          prompt: promptText,
          context: `Guia aberta: ${activeRoute}. Saldo atual: R$ ${profile.saldoAtual.toFixed(2)}. Salário: R$ ${(profile.salarioMensal ?? 1518).toFixed(2)}. Faturas Jan: R$ ${janCardsOpen.toFixed(2)}. Fixos ativos: R$ ${activeFixedTotal.toFixed(2)}. Variáveis: R$ ${gastosVariaveisTotal.toFixed(2)}. Meta água: ${metaAguaMl} ml.${studySummary}`,
          ...(currentAtt ? { attachments: [currentAtt] } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        const detailHint = Array.isArray(data?.details) ? ` (${data.details.slice(0, 2).join(' | ')})` : '';
        setMessages((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: 'ai', text: `${data?.error || 'Não foi possível responder.'}${detailHint}` },
        ]);
      } else {
        const reply = String(data.text);
        reactToText(reply);
        setMessages((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: 'ai', text: reply, meta: `${data.provider} · ${data.model}` },
        ]);
      }
    } catch {
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: 'ai', text: 'Erro de conexão com /api/ia.' }]);
    } finally {
      setLoading(false);
    }
  };

  const lastAiText = [...messages].reverse().find((m) => m.role === 'ai')?.text || '';
  const isSpeaking = speech.sourceInstanceId === 'docked-chat';

  return (
    <div className="flex flex-col h-[calc(100vh-5.5rem)] bg-surface text-text-primary">
      {/* Cabeçalho Unificado — Medusa IA */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/70 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <MascotAvatar id="gemini" instanceId="docked-chat" size={36} speaking={isSpeaking} mood="idle" />
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-text-primary truncate">Medusa IA</div>
            <div className="text-[10.5px] text-text-muted truncate">Assistente unificada</div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                try {
                  localStorage.removeItem('medusa_docked_chat_history_v1');
                } catch {}
              }}
              title="Limpar conversa"
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-secondary"
            >
              <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
            </button>
          )}
          {lastAiText && (
            <button
              type="button"
              onClick={() => (isSpeaking ? stopMascotSpeech() : speakAsMascot('gemini', lastAiText, undefined, 'docked-chat'))}
              title={isSpeaking ? 'Parar fala' : 'Ouvir última resposta'}
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-secondary"
            >
              <span className="material-symbols-outlined text-[16px]">{isSpeaking ? 'stop_circle' : 'volume_up'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToPanel}
            title="Voltar ao Painel"
            className="px-2 py-1 rounded-lg bg-surface-secondary border border-border/60 text-[10.5px] font-medium text-text-secondary hover:text-text-primary"
          >
            Painel
          </button>
          <button
            type="button"
            onClick={onClosePanel}
            aria-label="Recolher painel"
            className="p-1 rounded-full text-text-muted hover:text-text-primary hover:bg-surface-secondary"
          >
            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
          </button>
        </div>
      </div>

      {/* Conversa expandida */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1">
        {messages.length === 0 && (
          <div className="p-3.5 rounded-2xl bg-surface-secondary/50 border border-border/50 text-[12.5px] text-text-secondary">
            Oi, Abimael! Pode conversar comigo sobre qualquer coisa — estudos, finanças, agenda, código ou ideias.
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-3 rounded-2xl text-[12.5px] leading-relaxed ${
              msg.role === 'user'
                ? 'bg-medusa-primary/15 border border-medusa-primary/35 text-text-primary ml-6 whitespace-pre-wrap'
                : 'bg-surface-secondary/75 border border-border/60 text-text-primary mr-2'
            }`}
          >
            {msg.role === 'ai' ? <FormattedChatText text={msg.text} /> : msg.text}
            {msg.meta && <span className="block text-[9.5px] font-mono text-text-muted mt-1.5">{msg.meta}</span>}
          </div>
        ))}
        {loading && (
          <div className="p-3 rounded-2xl bg-surface-secondary/60 border border-border/50 text-[12px] text-text-muted mr-4 flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-medusa-primary border-t-transparent animate-spin" />
            <span>Pensando...</span>
          </div>
        )}
      </div>

      {/* Área de envio auto-expansível (igual ao Antigravity) */}
      <div className="pt-2.5 border-t border-border/70 shrink-0 space-y-2">
        {attachment && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-xl bg-medusa-primary/15 border border-medusa-primary/35 text-[11px]">
            <span className="truncate text-text-primary">Anexo: {attachment.name}</span>
            <button type="button" onClick={() => setAttachment(null)} className="text-text-muted hover:text-text-primary font-bold">
              ×
            </button>
          </div>
        )}
        <form
          onSubmit={handleSend}
          className="flex items-end gap-1.5 bg-surface-secondary/70 border border-border/80 rounded-2xl p-2 focus-within:border-medusa-primary transition-colors"
        >
          <label
            title="Anexar imagem ou arquivo"
            className="cursor-pointer p-1.5 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <input type="file" accept="image/*,.pdf,.csv,.txt" onChange={handleFile} className="hidden" />
          </label>
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder="Converse comigo sobre qualquer coisa..."
            className="flex-1 min-w-0 max-h-[200px] overflow-y-auto bg-transparent text-[12.5px] text-text-primary placeholder:text-text-muted outline-none resize-none leading-snug py-1.5"
          />
          <button
            type="submit"
            disabled={loading || (!input.trim() && !attachment)}
            className="p-2 rounded-xl bg-medusa-primary text-[#1C2420] disabled:opacity-45 shrink-0 flex items-center justify-center"
            aria-label="Enviar mensagem"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </button>
        </form>
      </div>
    </div>
  );
}
