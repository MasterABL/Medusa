'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { parseQuickCapture, type QuickCapture } from '@/lib/hoje/quickCaptureParser';
import { claimMedusaVoiceChannel, releaseMedusaVoiceChannel } from '@/lib/voice/globalAudioCoordinator';

interface VoiceRecognition {
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}

function getRecognition() {
  const browser = window as Window & {
    SpeechRecognition?: new () => VoiceRecognition;
    webkitSpeechRecognition?: new () => VoiceRecognition;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

interface Idea {
  id: string;
  title: string;
}

const IDEAS_KEY = 'medusa:hoje:quick-capture-ideas:v1';
const ICON_BUTTON = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg focus-visible:outline focus-visible:outline-2 disabled:opacity-45';

function readIdeas(): Idea[] {
  const data: unknown = JSON.parse(localStorage.getItem(IDEAS_KEY) ?? '[]');
  return Array.isArray(data) ? data.filter((item): item is Idea =>
    typeof item?.id === 'string' && typeof item?.title === 'string',
  ) : [];
}

interface QuickCaptureBarProps {
  onCapture: (capture: Exclude<QuickCapture, { kind: 'idea' }>) => Promise<boolean>;
}

export function QuickCaptureBar({ onCapture }: QuickCaptureBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const stopVoiceRef = useRef<(() => void) | null>(null);
  const submitting = useRef(false);
  const [text, setText] = useState('');
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setVoiceSupported(Boolean(getRecognition()));
    try {
      setIdeas(readIdeas());
    } catch { /* The text and Agenda/Tasks flows still work. */ }
    return () => stopVoiceRef.current?.();
  }, []);

  function changeIdeas(update: (current: Idea[]) => Idea[]) {
    try {
      const next = update(readIdeas());
      localStorage.setItem(IDEAS_KEY, JSON.stringify(next));
      setIdeas(next);
      setError('');
      return true;
    } catch {
      setError('Ideias indisponíveis.');
      return false;
    }
  }

  function toggleVoice() {
    if (stopVoiceRef.current) {
      stopVoiceRef.current();
      return;
    }
    const Recognition = getRecognition();
    if (!Recognition) return;

    setError('');
    let recognition: VoiceRecognition;
    try {
      recognition = new Recognition();
    } catch {
      setError('Voz indisponível.');
      inputRef.current?.focus();
      return;
    }
    recognition.lang = 'pt-BR';
    const token = claimMedusaVoiceChannel(stop);
    stopVoiceRef.current = stop;

    function finish() {
      stopVoiceRef.current = null;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      releaseMedusaVoiceChannel(token);
      setListening(false);
    }

    function stop() {
      finish();
      recognition.abort();
    }

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript.trim();
      if (transcript) setText((previous) => [previous.trim(), transcript].filter(Boolean).join(' ').slice(0, 200));
      inputRef.current?.focus();
    };
    recognition.onerror = () => {
      finish();
      setError('Voz indisponível.');
      inputRef.current?.focus();
    };
    recognition.onend = finish;

    try {
      recognition.start();
      setListening(true);
    } catch {
      finish();
      setError('Voz indisponível.');
      inputRef.current?.focus();
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || stopVoiceRef.current) return;
    const capture = parseQuickCapture(text, new Date());
    if (!capture) {
      setError('Digite uma captura.');
      return;
    }
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      const saved = capture.kind === 'idea'
        ? changeIdeas((current) => [{ id: crypto.randomUUID(), title: capture.title }, ...current])
        : await onCapture(capture);
      if (saved) setText('');
    } catch {
      setError('Não foi possível salvar.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <section aria-label="Captura rápida" className="orbita-capture">
      <form onSubmit={submit} aria-busy={busy}
        className="orbita-capture-form flex items-center gap-1.5 rounded-xl border p-1.5">
        <input ref={inputRef} aria-label="Captura rápida" placeholder="Captura rápida"
          value={text} maxLength={200} readOnly={busy}
          onChange={(event) => { setText(event.target.value); setError(''); }}
          className="min-h-9 min-w-0 flex-1 rounded-lg bg-surface/70 px-2.5 text-sm text-text-primary focus-visible:outline focus-visible:outline-2" />
        {voiceSupported && (
          <button type="button" onClick={toggleVoice} disabled={busy} aria-pressed={listening}
            aria-label={listening ? 'Parar ditado' : 'Ditar captura'}
            className={ICON_BUTTON + (listening ? ' bg-[#C6B7F5] text-[#392A60]' : ' bg-surface/70 text-text-primary')}>
            <span aria-hidden="true" className="material-symbols-outlined text-lg">{listening ? 'stop' : 'mic'}</span>
          </button>
        )}
        <button type="submit" aria-label="Adicionar captura" disabled={busy || listening || !text.trim()}
          className={ICON_BUTTON + ' orbita-capture-submit'}>
          <span aria-hidden="true" className="material-symbols-outlined text-lg">{busy ? 'hourglass_top' : 'add'}</span>
        </button>
      </form>
      {error && <p role="status" className="mt-1 px-2 text-xs text-text-secondary">{error}</p>}
      {ideas.length > 0 && (
        <details className="mt-1 rounded-xl bg-surface px-3 py-2 text-sm text-text-primary">
          <summary className="cursor-pointer font-medium">Ideias ({ideas.length})</summary>
          <ul className="mt-1 divide-y divide-border/60">
            {ideas.map(({ id, title }) => (
              <li key={id} className="flex items-center justify-between gap-2">
                <span className="min-w-0 break-words">{title}</span>
                <button type="button" aria-label={'Remover ideia: ' + title} className={ICON_BUTTON}
                  onClick={() => changeIdeas((current) => current.filter((item) => item.id !== id))}>
                  <span aria-hidden="true" className="material-symbols-outlined text-base">close</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
