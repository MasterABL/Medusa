'use client';

import React, { useState, useEffect, useRef } from 'react';
import { TutorMessage, TrackDefinition } from './types';
import { useEscapeKey } from '@/lib/useEscapeKey';
import { playFeedback } from '@/lib/audioFeedback';
import { speakAsMascot, stopMascotSpeech } from '@/components/conselho/MascotesIA';

interface TutorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  trackDef?: TrackDefinition;
  contextQuestion?: {
    id: number;
    topic: string;
    question: string;
    confusionDiagnosis: string;
  } | null;
  videoTimestamp?: number;
  onVoiceActiveChange?: (active: boolean) => void;
  /**
   * 'drawer' (padrão): overlay fixo à direita, como já existia.
   * 'inline': o Tutor ocupa a região lateral prevista dentro da composição da aula (Modo
   * Dividido de Inglês) — sem overlay, sem `isOpen` controlando montagem (o painel pai decide
   * visibilidade via CSS), para que a conversa persista ao alternar entre Tutor e Resumo.
   */
  variant?: 'drawer' | 'inline';
}

export function TutorDrawer({
  isOpen,
  onClose,
  trackDef,
  contextQuestion,
  videoTimestamp,
  onVoiceActiveChange,
  variant = 'drawer',
}: TutorDrawerProps) {
  const initialGreeting =
    trackDef?.tutorGreeting ||
    'Olá! Estou acompanhando sua sessão de estudo. Posso esclarecer dúvidas sobre a teoria, equações fundamentais ou passos dos exercícios.';

  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      id: 'msg-init',
      sender: 'tutor',
      text: initialGreeting,
      timestamp: 'Agora',
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'listening' | 'speaking'>('idle');
  const [transcription, setTranscription] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  // Restaura histórico salvo da trilha ou inicia saudação
  useEffect(() => {
    const storageKey = `medusa_tutor_msgs_${trackDef?.id || 'default'}`;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
          return;
        }
      }
    } catch {}
    if (trackDef) {
      setMessages([
        {
          id: `msg-init-${trackDef.id}`,
          sender: 'tutor',
          text: trackDef.tutorGreeting,
          timestamp: 'Agora',
        },
      ]);
    }
  }, [trackDef?.id, trackDef?.tutorGreeting]);

  useEffect(() => {
    const storageKey = `medusa_tutor_msgs_${trackDef?.id || 'default'}`;
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.slice(-30)));
    } catch {}
  }, [messages, trackDef?.id]);

  // Auto-scroll ao receber nova mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, voiceStatus]);

  // Encerrar o modo de voz coordenadamente se o drawer for fechado enquanto ativo
  useEffect(() => {
    if (!isOpen && isVoiceActive) {
      setIsVoiceActive(false);
      setVoiceStatus('idle');
      setTranscription('');
      onVoiceActiveChange?.(false);
    }
  }, [isOpen]);

  // Se o usuário solicitou "Entender meu erro" em uma questão, injetamos o contexto pedagógico
  useEffect(() => {
    if (contextQuestion && isOpen) {
      const existingContextMsg = messages.find(
        (m) => m.contextQuestionId === contextQuestion.id
      );
      if (!existingContextMsg) {
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-ctx-${contextQuestion.id}`,
            sender: 'tutor',
            text: `Percebi que você teve dúvida na Questão ${contextQuestion.id} (${contextQuestion.topic}).\n\nDiagnóstico conceitual:\n${contextQuestion.confusionDiagnosis}\n\nQuer que eu explique a dedução passo a passo ou prefere ver outro exemplo prático?`,
            timestamp: 'Agora',
            contextQuestionId: contextQuestion.id,
          },
        ]);
      }
    }
  }, [contextQuestion, isOpen, messages]);

  const updateVoiceActive = (active: boolean) => {
    setIsVoiceActive(active);
    onVoiceActiveChange?.(active);
  };

  const askRealTutorAI = async (promptText: string, speakReply: boolean) => {
    setIsSending(true);
    const isEnglishTrack = trackDef?.id === 'ingles';
    const recentHistory = messages
      .slice(-6)
      .map((m) => `${m.sender === 'user' ? 'Aluno' : 'Tutor'}: ${m.text}`)
      .join('\n');

    try {
      const res = await fetch('/api/ia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'auto',
          system: isEnglishTrack
            ? `Você é o Tutor pessoal de Inglês do Abimael (nível atual A2, meta B2). Tema da aula: ${trackDef?.lesson.topic || 'Conversação'}. Responda de forma natural, calorosa e útil, corrigindo suavemente erros e praticando frases curtas em inglês com tradução quando ajudar.`
            : `Você é o Tutor acadêmico pessoal do Abimael. Disciplina: ${trackDef?.lesson.discipline || 'Estudos'}. Tópico: ${trackDef?.lesson.topic || 'Aula atual'}. Responda de forma clara, didática, direta e sem frases genéricas repetidas.`,
          context: `Histórico recente:\n${recentHistory}`,
          prompt: promptText,
        }),
      });
      const data = await res.json();
      const replyText =
        data?.ok && data.text
          ? String(data.text)
          : 'Não consegui responder agora. Tente novamente em alguns segundos.';

      const tutorReply: TutorMessage = {
        id: `msg-reply-${Date.now()}`,
        sender: 'tutor',
        text: replyText,
        timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        isVoice: speakReply,
      };
      setMessages((prev) => [...prev, tutorReply]);
      playFeedback('notification');

      if (speakReply || autoSpeak || /ouvir|fala|voz|pron[uú]ncia/i.test(promptText)) {
        setVoiceStatus('speaking');
        speakAsMascot('claude', replyText, undefined, 'tutor-drawer');
        setTimeout(() => {
          setVoiceStatus('idle');
          updateVoiceActive(false);
        }, 1200);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-err-${Date.now()}`,
          sender: 'tutor',
          text: 'Falha de conexão com /api/ia. Verifique sua internet e tente novamente.',
          timestamp: 'Agora',
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const toggleVoiceMode = () => {
    if (isVoiceActive) {
      recognitionRef.current?.stop();
      stopMascotSpeech();
      updateVoiceActive(false);
      setVoiceStatus('idle');
      setTranscription('');
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };

    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setAutoSpeak((v) => !v);
      setTranscription('Microfone não suportado neste navegador — modo "Ouvir respostas automaticamente" alternado.');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = trackDef?.id === 'ingles' ? 'en-US' : 'pt-BR';
    rec.interimResults = false;
    recognitionRef.current = rec;
    updateVoiceActive(true);
    setVoiceStatus('listening');
    setTranscription(trackDef?.id === 'ingles' ? 'Ouvindo sua fala (microfone ativo)...' : 'Ouvindo sua pergunta...');

    rec.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript?.trim();
      if (!spoken) return;
      setTranscription(`"${spoken}"`);
      setVoiceStatus('speaking');
      const userMsg: TutorMessage = {
        id: `msg-voice-${Date.now()}`,
        sender: 'user',
        text: spoken,
        timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        isVoice: true,
      };
      setMessages((prev) => [...prev, userMsg]);
      void askRealTutorAI(spoken, true);
    };

    rec.onerror = () => {
      setVoiceStatus('idle');
      updateVoiceActive(false);
      setTranscription('Não consegui captar o áudio. Verifique a permissão do microfone.');
    };

    rec.onend = () => {
      if (voiceStatus === 'listening') {
        setVoiceStatus('idle');
        updateVoiceActive(false);
      }
    };

    try {
      rec.start();
    } catch {
      updateVoiceActive(false);
      setVoiceStatus('idle');
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text || isSending) return;

    const userMsg: TutorMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    void askRealTutorAI(text, autoSpeak);
  };

  // Round 5 §24: o overlay do Tutor (fora do Modo Dividido de Inglês) não tinha Esc nem
  // backdrop — o hook só faz sentido registrado quando o overlay de verdade existe (`isOpen` e
  // não-inline), mesmo padrão já usado em StudyModeView/LessonReviewModal/EnglishContextPanel.
  useEscapeKey(isOpen && variant !== 'inline', onClose);

  if (!isOpen && variant !== 'inline') return null;

  const isInline = variant === 'inline';

  return (
    <>
      {/* Backdrop — Round 5 §24: o Tutor (fora do Modo Dividido) era um painel fixo à direita
          SEM nada escurecendo o resto da tela e sem fechar ao clicar fora, diferente de todo
          outro overlay do app (`CronogramaOverlay`, `ContextPanel` mobile, `Sidebar`, os modais
          de Interromper Aula/Revisão). Mesmo padrão reaproveitado aqui: `bg-black/40
          backdrop-blur-sm` + `modal-backdrop-enter`. */}
      {!isInline && (
        <div
          id="tutor-drawer-backdrop"
          aria-hidden="true"
          onClick={onClose}
          className="modal-backdrop-enter fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
        />
      )}
      <div
        id={isInline ? 'tutor-inline' : 'tutor-drawer'}
        aria-label="Tutor Contextual da Sessão"
        role={isInline ? undefined : 'dialog'}
        aria-modal={isInline ? undefined : true}
        className={
          isInline
            ? 'study-summary-enter h-full w-full bg-surface rounded-xl border border-border/60 overflow-hidden flex flex-col'
            : 'fixed inset-y-0 right-0 w-full sm:w-[420px] bg-surface border-l border-border/80 shadow-2xl z-50 flex flex-col drawer-slide-in'
        }
      >
      {/* Header do Tutor — CABEÇALHO MÍNIMO (Round 6 §24/§25): um único header, sem duplicar o
          título "Professor de Inglês (IA)" que o painel-pai mostrava por cima deste (removido em
          EnglishContextPanel.tsx — este é agora o ÚNICO cabeçalho do Tutor em qualquer variante).
          "Posição 0:00" falsa removida: só mostra a posição quando `videoTimestamp` é passado de
          verdade (dentro de uma aula tocando), nunca um valor inventado quando não há vídeo. */}
      <div className="p-4 border-b border-border/70 flex items-center justify-between bg-surface-secondary/40 flex-shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {isInline && (
            <button
              type="button"
              id="btn-tutor-back"
              onClick={onClose}
              aria-label="Voltar"
              title="Voltar (Esc)"
              className="btn-interactive p-1 -ml-1 rounded-full text-text-muted hover:text-text-primary hover:bg-surface-secondary focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none flex-shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            </button>
          )}
          <div className="w-8 h-8 rounded-full bg-medusa-primary/20 text-[#18534B] dark:text-[#71DBD2] flex items-center justify-center shadow-subtle flex-shrink-0">
            <span className="material-symbols-outlined text-[18px]">
              {trackDef?.id === 'ingles' ? 'record_voice_over' : 'neurology'}
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="text-[13px] font-semibold text-text-primary flex items-center gap-1.5">
              <span className="truncate">Tutor</span>
              <span className="w-1.5 h-1.5 rounded-full bg-medusa-primary living-pulse flex-shrink-0" />
            </h3>
            <span className="text-[10px] font-mono text-text-muted truncate block">
              {trackDef?.lesson.topic || 'Sessão Ativa'}
              {videoTimestamp !== undefined && (
                <> · Posição {Math.floor(videoTimestamp / 60)}:{(videoTimestamp % 60).toString().padStart(2, '0')}</>
              )}
            </span>
          </div>
        </div>

        {!isInline && (
          <button
            type="button"
            id="btn-close-tutor"
            onClick={onClose}
            aria-label="Fechar Tutor"
            className="btn-interactive p-1.5 rounded-full text-text-muted hover:text-text-primary hover:bg-surface-secondary focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        )}
      </div>

      {/* Destaque para Inglês / Prática Oral */}
      {trackDef?.voiceEmphasis && (
        <div className="px-4 py-2 bg-medusa-primary/10 border-b border-medusa-primary/20 flex items-center gap-1.5 text-[11px]">
          <span className="material-symbols-outlined text-[15px] text-medusa-primary">mic</span>
          <span className="font-semibold text-text-primary">Prática Oral &amp; Escuta Ativa</span>
        </div>
      )}

      {/* Banner de Estado de Voz */}
      {isVoiceActive && (
        <div className="p-3 bg-medusa-primary/15 border-b border-medusa-primary/30 flex items-center gap-2 text-[12px]">
          <span className="w-2 h-2 rounded-full bg-medusa-primary living-pulse" />
          <span className="text-text-primary">
            {voiceStatus === 'listening' ? 'Ouvindo...' : 'Preparando resposta...'}
          </span>
        </div>
      )}

      {transcription && (
        <div className="p-2.5 bg-surface-secondary text-[11px] font-mono text-text-secondary border-b border-border/50 italic px-4">
          {transcription}
        </div>
      )}

      {/* Lista de Mensagens */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 text-[13px]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.sender === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[88%] p-3.5 rounded-2xl shadow-subtle ${
                msg.sender === 'user'
                  ? 'bg-medusa-primary text-[#1C2420] rounded-br-none font-medium'
                  : 'bg-surface-secondary text-text-primary rounded-bl-none border border-border/60 whitespace-pre-line'
              }`}
            >
              {msg.text}
            </div>
            <div className="flex items-center gap-2 mt-1 px-1">
              <span className="text-[10px] font-mono text-text-muted">
                {msg.sender === 'user' ? 'Você' : 'Tutor'} · {msg.timestamp}
                {msg.isVoice ? ' (Voz)' : ''}
              </span>
              {msg.sender === 'tutor' && (
                <button
                  type="button"
                  onClick={() => speakAsMascot('claude', msg.text, undefined, 'tutor-drawer')}
                  className="text-[10px] text-medusa-primary hover:underline flex items-center gap-0.5"
                >
                  <span className="material-symbols-outlined text-[12px]">volume_up</span>
                  <span>Ouvir</span>
                </button>
              )}
            </div>
          </div>
        ))}
        {isSending && (
          <div className="text-[12px] text-text-muted flex items-center gap-2 px-1">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-medusa-primary border-t-transparent animate-spin" />
            <span>Tutor pensando...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Rodapé / Input — Round 7 §13: bug real encontrado em produção (não só no sandbox). Os
          dois botões de ícone tinham o tamanho ditado pelo CONTEÚDO (`p-2` + o glifo), sem
          `flex-shrink-0` nem `overflow-hidden`. Isso funciona bem quando a fonte Material Symbols
          carrega normalmente, mas não tem NENHUMA defesa contra o cenário em que ela falha ou
          demora (conexão lenta, bloqueador de anúncios, firewall corporativo barrando fonts do
          Google) — nesse caso o glifo cai pro nome literal do ícone ("mic_none", texto longo), o
          botão incha pra ~90-120px de largura, e o botão Enviar é empurrado pra fora da tela (
          medido em produção: chegava a ~60px além da borda direita em 390px de largura). Corrigido
          com dimensão fixa (`w-9 h-9`) + `flex-shrink-0` + `overflow-hidden` nos dois botões — o
          layout agora nunca depende do glifo carregar pra caber na tela. `min-w-0` no campo de
          texto também é necessário: sem ele, um item `flex-1` ainda recusa encolher abaixo do
          conteúdo intrínseco (comportamento padrão do flexbox), que é a outra metade do mesmo bug. */}
      <form
        onSubmit={handleSendMessage}
        className="p-3.5 border-t border-border/70 bg-surface-secondary/30 flex items-center gap-2"
      >
        <button
          type="button"
          id="btn-tutor-voice-toggle"
          onClick={toggleVoiceMode}
          title={isVoiceActive ? 'Pausar modo de voz' : 'Iniciar modo de voz'}
          className={`btn-interactive w-9 h-9 flex-shrink-0 rounded-full border overflow-hidden transition-all flex items-center justify-center ${
            isVoiceActive
              ? 'bg-medusa-primary border-medusa-primary text-[#1C2420]'
              : 'bg-surface border-border/70 text-text-secondary hover:text-text-primary'
          }`}
        >
          <span className="material-symbols-outlined text-[18px] leading-none">
            {isVoiceActive ? 'mic' : 'mic_none'}
          </span>
        </button>

        <input
          type="text"
          id="tutor-input-field"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={`Tire uma dúvida sobre ${trackDef?.lesson.topic || 'o estudo'}...`}
          className="flex-1 min-w-0 bg-surface border border-border/70 rounded-full px-4 py-2 text-[13px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-medusa-primary/80 focus:ring-1 focus:ring-medusa-primary/60 transition-all"
        />

        <button
          type="submit"
          id="btn-send-tutor-msg"
          disabled={!inputText.trim()}
          aria-label="Enviar mensagem"
          className="btn-interactive w-9 h-9 flex-shrink-0 rounded-full bg-medusa-primary text-[#1C2420] disabled:opacity-40 disabled:pointer-events-none hover:opacity-90 transition-all overflow-hidden flex items-center justify-center"
        >
          <span className="material-symbols-outlined text-[18px] leading-none">arrow_upward</span>
        </button>
      </form>
    </div>
    </>
  );
}
