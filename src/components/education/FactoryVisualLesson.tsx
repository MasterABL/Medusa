'use client';

import { useEffect, useRef, useState } from 'react';

const stations = [
  { title: 'Preparação', info: 'Transforma a matéria-prima em peças para a próxima etapa. Capacidade: 6 peças por minuto.', left: '29%' },
  { title: 'Prensa', info: 'A etapa mais lenta limita a produção de toda a linha. As peças que chegam mais rápido do que a prensa consegue processar ficam esperando.', left: '50%' },
  { title: 'Acabamento', info: 'Mesmo podendo produzir 6 peças por minuto, só recebe o que a prensa consegue entregar.', left: '73%' },
] as const;

type Result = { minute: number; queue: number; finished: number };
export function advanceFactory(r: Result, incoming: number, press: number): Result {
  const available = r.queue + incoming;
  const finished = Math.min(available, press, 6);
  return { minute: r.minute + 1, queue: available - finished, finished: r.finished + finished };
}

const initial: Result = { minute: 0, queue: 0, finished: 0 };
const picture = '/lessons/medusa-fabrica-gargalo.webp';

export default function FactoryVisualLesson() {
  const [station, setStation] = useState(1);
  const [incoming, setIncoming] = useState(6);
  const [press, setPress] = useState(3);
  const [result, setResult] = useState(initial);
  const [sound, setSound] = useState(false);
  const [showMotion, setShowMotion] = useState(false);
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => () => { void audio.current?.close().catch(() => undefined); }, []);

  async function mechanicalCue() {
    if (!sound || typeof AudioContext === 'undefined') return;
    try {
      const ctx = audio.current ?? (audio.current = new AudioContext());
      await ctx.resume();
      if (ctx.state !== 'running') return;
      const t = ctx.currentTime;
      // Mechanical press SFX: low motor pulse and short damped metallic impact.
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.22), ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const time = i / ctx.sampleRate;
        samples[i] = Math.exp(-time * 20) * ((Math.random() * 2 - 1) * .45 + Math.sin(time * 2 * Math.PI * 84) * .35);
      }
      const source = ctx.createBufferSource(); source.buffer = buffer;
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 1500;
      const gain = ctx.createGain(); gain.gain.setValueAtTime(.12, t); gain.gain.exponentialRampToValueAtTime(.001, t + .22);
      source.connect(filter).connect(gain).connect(ctx.destination); source.start(t);
    } catch { /* Sound remains optional; it cannot block the experiment. */ }
  }

  function nextMinute() {
    setResult(previous => advanceFactory(previous, incoming, press));
    void mechanicalCue();
  }

  return (
    <section aria-label="Experimento de fluxo de produção" className="my-4 overflow-hidden rounded-3xl border border-border/60 bg-surface">
      <div className="relative overflow-hidden bg-[#102a34]">
        {showMotion ? (
          <video className="block h-auto w-full" controls playsInline preload="none" poster={picture} aria-label="Animação 3D ilustrativa da linha industrial">
            <source src="/lessons/medusa-fabrica-gargalo.webm" type="video/webm" />
          </video>
        ) : (
        <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={picture} alt="Miniatura 3D de fábrica: preparação, prensa laranja com fila de caixas e acabamento." className="block h-auto w-full" loading="lazy" />
        <div className="absolute bottom-2 left-2 right-2 flex justify-between gap-1 sm:bottom-4 sm:left-5 sm:right-5">
          {stations.map((s, index) => (
            <button key={s.title} type="button" onClick={() => setStation(index)} aria-pressed={station === index}
              className={'rounded-full px-2 py-2 text-[11px] font-semibold shadow-md ring-1 ring-inset transition-colors sm:px-4 sm:text-sm ' + (station === index ? 'bg-[#a2ecd8] text-[#102a34] ring-[#a2ecd8]' : 'bg-[#102a34]/95 text-white ring-white/35')}>
              {s.title}
            </button>
          ))}
        </div>
        </>
        )}
      </div>
      <div className="space-y-4 px-4 py-5 sm:px-6">
        <button type="button" onClick={() => setShowMotion(v => !v)} aria-pressed={showMotion} className="rounded-full border border-border px-3 py-2 text-sm">{showMotion ? 'Explorar a cena' : 'Ver linha em movimento'}</button>
        <div aria-live="polite">
          <h3 className="font-bold text-text-primary">{stations[station].title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-text-secondary">{stations[station].info}</p>
        </div>
        <div className="border-t border-border/60 pt-4">
          <h3 className="text-lg font-bold text-text-primary">Produção empurrada ou puxada?</h3>
          <p className="mt-1 text-sm text-text-secondary">Ajuste a chegada das peças e a capacidade da prensa. Observe a fila a cada minuto simulado. O acabamento tem capacidade fixa de 6 peças/min.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-text-primary">Chegada: {incoming} peças/min
              <input className="mt-2 block w-full accent-[#278d77]" type="range" min="0" max="6" step="1" value={incoming} onChange={e => setIncoming(Number(e.target.value))} />
            </label>
            <label className="text-sm font-medium text-text-primary">Prensa: {press} peças/min
              <input className="mt-2 block w-full accent-[#d28546]" type="range" min="1" max="6" step="1" value={press} onChange={e => setPress(Number(e.target.value))} />
            </label>
          </div>
          <div className="my-4 flex flex-wrap items-center gap-2">
            <button type="button" className="rounded-full border border-border px-3 py-2 text-sm" onClick={() => { setIncoming(6); setPress(3); setResult(initial); }}>Empurrar: 6 → 3</button>
            <button type="button" className="rounded-full border border-border px-3 py-2 text-sm" onClick={() => { setIncoming(3); setPress(3); setResult(initial); }}>Puxar: 3 → 3</button>
          </div>
          <div className="rounded-2xl bg-surface-secondary/60 px-4 py-3">
            <div aria-live="polite" className="grid grid-cols-3 gap-2 text-center text-xs text-text-secondary">
              <div><p className="text-xl font-bold tabular-nums text-text-primary">{result.minute}</p>Minutos</div>
              <div><p className="text-xl font-bold tabular-nums text-text-primary">{result.queue}</p>Na fila</div>
              <div><p className="text-xl font-bold tabular-nums text-text-primary">{result.finished}</p>Concluídas</div>
            </div>
            <div aria-hidden="true" className="mt-3 flex min-h-8 flex-wrap items-center gap-1">
              {Array.from({length: Math.min(result.queue, 18)}, (_, i) => <span key={i} className="h-5 w-6 rounded-[3px] border border-[#a46b30] bg-[#e5b16e] transition-all motion-reduce:transition-none" />)}
              {result.queue > 18 && <span className="text-xs text-text-secondary">+{result.queue - 18}</span>}
              {result.queue === 0 && <span className="text-xs text-text-secondary">Sem peças aguardando.</span>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={nextMinute} className="rounded-full bg-[#143f37] px-4 py-2.5 text-sm font-semibold text-white">Simular 1 minuto</button>
            <button type="button" onClick={() => setResult(initial)} className="rounded-full border border-border px-3 py-2.5 text-sm">Reiniciar</button>
            <button type="button" aria-pressed={sound} onClick={() => setSound(v => !v)} className="rounded-full border border-border px-3 py-2.5 text-sm">Som {sound ? 'ligado' : 'desligado'}</button>
          </div>
          <p className="mt-3 text-xs text-text-muted">Modelo didático simplificado: a preparação, a prensa e o acabamento ocorrem no mesmo minuto simulado; a fila representa as peças que aguardam processamento.</p>
        </div>
      </div>
    </section>
  );
}
