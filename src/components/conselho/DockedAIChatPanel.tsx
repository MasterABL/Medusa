'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MascotAvatar, speakAsMascot, stopMascotSpeech } from './MascotesIA';
import { useMascotSpeechState } from '@/lib/mascotVoiceEngine';
import { FormattedChatText } from '@/components/ui/FormattedChatText';
import { MedusaChatAttachment, useMedusaChat } from '@/context/MedusaChatContext';

interface DockedAIChatPanelProps {
  onBackToPanel: () => void;
  onClosePanel: () => void;
}

export function DockedAIChatPanel({ onBackToPanel, onClosePanel }: DockedAIChatPanelProps) {
  const speech = useMascotSpeechState();
  const {
    messages,
    loading,
    draftInput,
    setDraftInput,
    activeStudyContext,
    sendMessage,
    submitFeedback,
    clearHistory,
  } = useMedusaChat();

  const [attachment, setAttachment] = useState<MedusaChatAttachment | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [improvingMsgId, setImprovingMsgId] = useState<string | null>(null);
  const [improveDraft, setImproveDraft] = useState('');
  const [savingFeedbackId, setSavingFeedbackId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-redimensiona a caixa de texto conforme você digita
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(200, Math.max(42, el.scrollHeight))}px`;
  }, [draftInput]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setFileError('Arquivo acima de 6 MB.');
      return;
    }
    setFileError(null);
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
    if (loading) return;
    if (!draftInput.trim() && !attachment) return;

    const textToSend = draftInput;
    const attToSend = attachment;
    setDraftInput('');
    setAttachment(null);
    setFileError(null);

    await sendMessage({ text: textToSend, attachment: attToSend });
  };

  const lastAiText = [...messages].reverse().find((m) => m.role === 'ai')?.text || '';
  const isSpeaking = speech.sourceInstanceId === 'docked-chat';

  return (
    <div className="flex flex-col h-[calc(100vh-5.5rem)] bg-surface text-text-primary">
      {/* Cabeçalho Unificado — Medusa IA */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/70 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <MascotAvatar id="gemini" instanceId="docked-chat" size={34} speaking={isSpeaking} mood="idle" />
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-text-primary truncate">Medusa IA</div>
            <div className="text-[10.5px] text-text-muted truncate" title={activeStudyContext?.label || undefined}>
              {loading
                ? 'Respondendo...'
                : activeStudyContext?.label
                  ? `Tutor · ${activeStudyContext.label}`
                  : 'Memória ativa'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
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
          <div className="p-3 rounded-2xl bg-surface-secondary/50 border border-border/50 text-[12px] text-text-secondary">
            {activeStudyContext?.label
              ? 'Contexto da aula ativo. Pergunte ou anexe um material.'
              : 'Pergunte ou anexe um arquivo.'}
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
            {msg.attachmentName && (
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 mb-1.5 rounded-lg bg-surface/70 border border-border/60 text-[11px] font-mono text-text-secondary">
                <span className="material-symbols-outlined text-[13px] text-medusa-primary">attach_file</span>
                <span className="truncate max-w-[200px]">{msg.attachmentName}</span>
              </div>
            )}
            {msg.role === 'ai' ? (
              <FormattedChatText text={msg.text} />
            ) : (
              msg.text && <div>{msg.text}</div>
            )}
            <div className="flex items-center justify-between gap-2 mt-1.5 flex-wrap">
              <div className="flex items-center gap-1.5 min-w-0">
                {msg.meta ? (
                  <span className="text-[9.5px] font-mono text-text-muted truncate">{msg.meta}</span>
                ) : (
                  <span />
                )}
                {msg.role === 'ai' && (msg.memoryUsed || 0) > 0 && (
                  <span
                    title="A Medusa consultou sua memória pessoal para responder melhor"
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#C6B7F5]/20 border border-[#C6B7F5]/40 text-[9.5px] font-medium text-[#5D499E] dark:text-[#C6B7F5]"
                  >
                    Memória pessoal
                  </span>
                )}
              </div>
              {msg.role === 'ai' && msg.text && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={savingFeedbackId === msg.id}
                    onClick={async () => {
                      setSavingFeedbackId(msg.id);
                      setImprovingMsgId(null);
                      await submitFeedback(msg.id, 'up');
                      setSavingFeedbackId(null);
                    }}
                    title="Resposta boa — manter esse estilo"
                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] transition-colors ${
                      msg.feedbackRating === 'up'
                        ? 'bg-[#94DFC8]/25 text-[#246657] dark:text-[#94DFC8] font-semibold'
                        : 'text-text-muted hover:text-[#246657] dark:hover:text-[#94DFC8] hover:bg-surface/80'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[12.5px]">thumb_up</span>
                    <span>Útil</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingFeedbackId === msg.id}
                    onClick={() => {
                      if (improvingMsgId === msg.id) {
                        setImprovingMsgId(null);
                      } else {
                        setImprovingMsgId(msg.id);
                        setImproveDraft('');
                      }
                    }}
                    title="Ensinar a Medusa a responder melhor da próxima vez"
                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] transition-colors ${
                      msg.feedbackRating === 'down' || improvingMsgId === msg.id
                        ? 'bg-[#F2CFA0]/30 text-[#8A5D24] dark:text-[#F2CFA0] font-semibold'
                        : 'text-text-muted hover:text-[#8A5D24] dark:hover:text-[#F2CFA0] hover:bg-surface/80'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[12.5px]">tune</span>
                    <span>Melhorar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const msgKey = `docked-msg-${msg.id}`;
                      if (speech.sourceInstanceId === msgKey) {
                        stopMascotSpeech();
                      } else {
                        speakAsMascot('gemini', msg.text, undefined, msgKey);
                      }
                    }}
                    title="Ouvir esta resposta na voz natural do Medusa"
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] text-text-muted hover:text-text-primary hover:bg-surface/80 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[13px]">
                      {speech.sourceInstanceId === `docked-msg-${msg.id}` ? 'stop_circle' : 'volume_up'}
                    </span>
                    <span>{speech.sourceInstanceId === `docked-msg-${msg.id}` ? 'Parar' : 'Ouvir'}</span>
                  </button>
                </div>
              )}
            </div>
            {msg.role === 'ai' && msg.feedbackMessage && improvingMsgId !== msg.id && (
              <div className="mt-1.5 text-[10.5px] text-[#2E7D6A] dark:text-[#94DFC8] font-medium">
                {msg.feedbackMessage}
              </div>
            )}
            {msg.role === 'ai' && improvingMsgId === msg.id && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSavingFeedbackId(msg.id);
                  await submitFeedback(msg.id, 'down', improveDraft);
                  setSavingFeedbackId(null);
                  setImprovingMsgId(null);
                  setImproveDraft('');
                }}
                className="mt-2 flex items-center gap-1.5 pt-2 border-t border-border/50"
              >
                <input
                  type="text"
                  value={improveDraft}
                  onChange={(e) => setImproveDraft(e.target.value)}
                  placeholder="Como deveria responder? (ensina a memória)"
                  className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11px] text-text-primary placeholder:text-text-muted outline-none focus:border-[#94DFC8]"
                />
                <button
                  type="submit"
                  disabled={savingFeedbackId === msg.id}
                  className="px-2.5 py-1 rounded-lg bg-[#94DFC8] text-[#10201B] text-[10.5px] font-semibold shrink-0 disabled:opacity-50"
                >
                  {savingFeedbackId === msg.id ? '...' : 'Ensinar'}
                </button>
              </form>
            )}
          </div>
        ))}
        {loading && (
          <div className="p-3 rounded-2xl bg-surface-secondary/60 border border-border/50 text-[12px] text-text-muted mr-4 flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-medusa-primary border-t-transparent animate-spin" />
            <span>Pensando... (continua mesmo se você fechar o painel)</span>
          </div>
        )}
      </div>

      {/* Área de envio auto-expansível */}
      <div className="pt-2.5 border-t border-border/70 shrink-0 space-y-2">
        {fileError && (
          <div className="px-2.5 py-1 rounded-xl bg-rose-500/15 border border-rose-500/35 text-[11px] text-rose-400">
            {fileError}
          </div>
        )}
        {attachment && (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-xl bg-medusa-primary/15 border border-medusa-primary/35 text-[11px]">
            <span className="truncate text-text-primary flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[14px] text-medusa-primary">description</span>
              {attachment.name}
            </span>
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
            title="Anexar PDF, imagem ou texto"
            className="cursor-pointer p-1.5 rounded-xl text-text-secondary hover:text-text-primary hover:bg-surface shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <input type="file" accept="image/*,.pdf,.csv,.txt,.md,.json" onChange={handleFile} className="hidden" />
          </label>
          <textarea
            ref={textareaRef}
            rows={1}
            value={draftInput}
            onChange={(e) => setDraftInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder={attachment ? 'Digite o que deseja fazer com o arquivo (opcional)...' : 'Converse comigo sobre qualquer coisa...'}
            className="flex-1 min-w-0 max-h-[200px] overflow-y-auto bg-transparent text-[12.5px] text-text-primary placeholder:text-text-muted outline-none resize-none leading-snug py-1.5"
          />
          <button
            type="submit"
            disabled={loading || (!draftInput.trim() && !attachment)}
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
