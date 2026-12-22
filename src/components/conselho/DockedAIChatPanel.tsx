'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useShell } from '@/context/ShellContext';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';
import { COUNCIL_MASCOTS, CouncilAgentId, MascotAvatar, speakAsMascot, stopMascotSpeech } from './MascotesIA';
import { useMascotSpeechState } from '@/lib/mascotVoiceEngine';
import { triggerReactiveHighlight } from '@/lib/aiPanelBus';

interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  meta?: string;
}

const ROUTE_AGENT: Record<string, CouncilAgentId> = {
  hoje: 'gemini',
  agenda: 'zapia',
  email: 'qwen',
  educacao: 'claude',
  financas: 'gpt',
  corpo: 'gemini',
  guardian: 'antigravity',
  espiritual: 'claude',
  progresso: 'gemini',
};

interface DockedAIChatPanelProps {
  initialPrompt?: string;
  onBackToPanel: () => void;
  onClosePanel: () => void;
}

export function DockedAIChatPanel({ initialPrompt, onBackToPanel, onClosePanel }: DockedAIChatPanelProps) {
  const { activeRoute } = useShell();
  const { profile, janCardsOpen, activeFixedTotal, metaAguaMl } = useMedusaLiveProfile();
  const speech = useMascotSpeechState();

  const agentId = ROUTE_AGENT[activeRoute] || 'gemini';
  const mascot = COUNCIL_MASCOTS[agentId];

  const [provider, setProvider] = useState<'auto' | 'openrouter' | 'gemini' | 'groq' | 'openai'>('auto');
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

  useEffect(() => {
    if (messages.length === 0) return;
    try {
      localStorage.setItem('medusa_docked_chat_history_v1', JSON.stringify(messages.slice(-40)));
    } catch {}
  }, [messages]);

  const gastosVariaveisTotal = (profile.gastosVariaveis || []).reduce((acc, g) => acc + g.amount, 0);

  // Mensagem contextual proativa quando entra em Finanças ou abre o chat
  useEffect(() => {
    if (messages.length > 0) return;
    if (activeRoute === 'financas' && janCardsOpen > 0) {
      triggerReactiveHighlight('finance-cards', 'urgent', 'Faturas de Janeiro em aberto');
      setMessages([
        {
          id: 'welcome-fin',
          role: 'ai',
          text: `Você tem R$ ${janCardsOpen.toFixed(2).replace('.', ',')} em cartões abertos para Janeiro (destacado na tela). Fixos ativos: R$ ${activeFixedTotal.toFixed(2).replace('.', ',')}, variáveis: R$ ${gastosVariaveisTotal.toFixed(2).replace('.', ',')}. Pode perguntar algo ou anexar uma fatura/boleto aqui.`,
          meta: `${mascot.animal} · ${mascot.name}`,
        },
      ]);
    } else {
      setMessages([
        {
          id: 'welcome-gen',
          role: 'ai',
          text: `Sou ${mascot.animal} (${mascot.name}). Como posso ajudar agora na guia ${activeRoute}? Você pode anexar PDFs, fotos ou pedir análises diretas.`,
          meta: mascot.role,
        },
      ]);
    }
  }, [activeRoute, janCardsOpen, activeFixedTotal, gastosVariaveisTotal, mascot.animal, mascot.name, mascot.role, messages.length]);

  useEffect(() => {
    if (initialPrompt) setInput(initialPrompt);
  }, [initialPrompt]);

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
      (attachment ? `Leia e resuma os pontos principais do arquivo anexo (${attachment.name}).` : '');
    if (!promptText || loading) return;

    reactToText(promptText);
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
      const studySummary = Array.isArray(profile.studyTimeline) && profile.studyTimeline.length > 0
        ? ` Estudos hoje: ${profile.studyTimeline.filter((s) => s.done).length}/${profile.studyTimeline.length} concluídos (${profile.studyTimeline.filter((s) => !s.done).map((s) => s.title).slice(0, 3).join(', ') || 'tudo concluído'}).`
        : '';
      const res = await fetch('/api/ia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          prompt: promptText,
          context: `Aba atual: ${activeRoute}. Saldo atual: R$ ${profile.saldoAtual.toFixed(2)}. Salário: R$ ${(profile.salarioMensal ?? 1518).toFixed(2)}. Faturas Jan: R$ ${janCardsOpen.toFixed(2)}. Fixos ativos: R$ ${activeFixedTotal.toFixed(2)}. Variáveis: R$ ${gastosVariaveisTotal.toFixed(2)}. Meta água: ${metaAguaMl} ml.${studySummary}`,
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
  const isSpeaking = speech.sourceInstanceId === 'docked-chat' && speech.speakingAgentId === agentId;

  return (
    <div className="flex flex-col h-[calc(100vh-5.5rem)] bg-surface text-text-primary">
      {/* Cabeçalho integrado ao painel lateral */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/70 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <MascotAvatar id={agentId} instanceId="docked-chat" size={38} speaking={isSpeaking} mood="idle" />
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-text-primary truncate">
              {mascot.animal} · Chat IA
            </div>
            <div className="text-[10.5px] text-text-muted truncate">{mascot.role}</div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {lastAiText && (
            <button
              type="button"
              onClick={() => (isSpeaking ? stopMascotSpeech() : speakAsMascot(agentId, lastAiText, undefined, 'docked-chat'))}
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

      {/* Seletor de motor IA */}
      <div className="flex items-center gap-1 flex-wrap py-2.5 border-b border-border/50 shrink-0">
        {(
          [
            { id: 'auto', label: 'Auto' },
            { id: 'openrouter', label: 'OpenRouter' },
            { id: 'gemini', label: 'Gemini' },
            { id: 'groq', label: 'Groq' },
            { id: 'openai', label: 'OpenAI' },
          ] as const
        ).map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setProvider(p.id)}
            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-medium border transition-colors ${
              provider === p.id
                ? 'bg-medusa-primary text-[#1C2420] border-medusa-primary font-semibold'
                : 'bg-surface-secondary/70 border-border/60 text-text-muted hover:text-text-primary'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Conversa expandida */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-3 rounded-2xl text-[12.5px] leading-relaxed ${
              msg.role === 'user'
                ? 'bg-medusa-primary/15 border border-medusa-primary/35 text-text-primary ml-6'
                : 'bg-surface-secondary/75 border border-border/60 text-text-primary mr-2'
            }`}
          >
            <p className="whitespace-pre-wrap">{msg.text}</p>
            {msg.meta && <span className="block text-[10px] font-mono text-text-muted mt-1.5">{msg.meta}</span>}
          </div>
        ))}
        {loading && (
          <div className="p-3 rounded-2xl bg-surface-secondary/60 border border-border/50 text-[12px] text-text-muted mr-4 flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-medusa-primary border-t-transparent animate-spin" />
            <span>Pensando...</span>
          </div>
        )}
      </div>

      {/* Área de envio com anexo (estilo chat normal) */}
      <div className="pt-2.5 border-t border-border/70 shrink-0 space-y-2">
        {attachment && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-xl bg-medusa-primary/15 border border-medusa-primary/35 text-[11px]">
            <span className="truncate text-text-primary">Anexo: {attachment.name}</span>
            <button type="button" onClick={() => setAttachment(null)} className="text-text-muted hover:text-text-primary font-bold">
              ×
            </button>
          </div>
        )}
        <form onSubmit={handleSend} className="flex items-end gap-1.5 bg-surface-secondary/70 border border-border/80 rounded-2xl p-2 focus-within:border-medusa-primary transition-colors">
          <label
            title="Anexar fatura, PDF ou imagem"
            className="cursor-pointer p-1.5 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <input type="file" accept="image/*,.pdf,.csv,.txt" onChange={handleFile} className="hidden" />
          </label>
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder="Pergunte qualquer coisa ou anexe um arquivo..."
            className="flex-1 min-w-0 bg-transparent text-[12.5px] text-text-primary placeholder:text-text-muted outline-none resize-none leading-snug py-1"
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
