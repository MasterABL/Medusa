'use client';

import { useEffect, useRef, useState } from 'react';
import { claimMedusaVoiceChannel, releaseMedusaVoiceChannel } from '@/lib/voice/globalAudioCoordinator';

export function LocalPronunciation({text}: {text:string}) {
  const stop = useRef<(() => void) | null>(null);
  const [status,setStatus] = useState<'idle' | 'unavailable' | 'playing'>('idle');
  useEffect(() => () => stop.current?.(), [text]);

  function listen() {
    if (stop.current) return stop.current();
    const synth = window.speechSynthesis;
    const voice = synth?.getVoices().find(v => v.localService && /^en[-_]/i.test(v.lang));
    if (!voice || !window.SpeechSynthesisUtterance) return setStatus('unavailable');
    const item = new SpeechSynthesisUtterance(text);
    item.voice = voice;
    item.lang = voice.lang;
    item.rate = 0.85;
    const token = claimMedusaVoiceChannel(() => stop.current?.());
    const timer = setTimeout(() => finish(true), 30000);
    function finish(failed = false) {
      if (!stop.current) return;
      clearTimeout(timer);
      stop.current = null;
      item.onend = item.onerror = null;
      synth.cancel();
      releaseMedusaVoiceChannel(token);
      setStatus(failed ? 'unavailable' : 'idle');
    }
    stop.current = () => finish();
    item.onend = () => finish();
    item.onerror = () => finish(true);
    setStatus('playing');
    try { synth.speak(item); } catch { finish(true); }
  }
  return <div className="text-xs">
    <button type="button" className="py-2 font-semibold underline" onClick={listen}>
      {status==='playing' ? 'Parar áudio' : 'Ouvir em inglês'}
    </button>
    {status==='unavailable' && <p role="status">Voz local em inglês indisponível neste dispositivo.</p>}
  </div>;
}
