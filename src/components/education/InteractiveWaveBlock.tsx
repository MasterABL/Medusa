'use client';

import React, { useState, useEffect, useRef } from 'react';
import { playFeedback } from '@/lib/audioFeedback';

export function InteractiveWaveBlock() {
  const [frequency, setFrequency] = useState<number>(2.0); // Hz (0.5 a 4.0) — determinada pela fonte
  const [velocityMetersPerSec, setVelocityMetersPerSec] = useState<number>(0.4); // m/s (0.2 a 1.0) — determinada pelo meio
  const [amplitude,setAmplitude] = useState<number>(0.06); // m
  const [refraction,setRefraction] = useState(false);
  const [secondVelocity,setSecondVelocity] = useState(0.25);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [checkpointAnswer, setCheckpointAnswer] = useState<string | null>(null);
  const [checkpointStatus, setCheckpointStatus] = useState<'idle' | 'correct' | 'error'>('idle');

  useEffect(()=>{const q=window.matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>{if(q.matches)setIsPaused(true)};sync();q.addEventListener('change',sync);return()=>q.removeEventListener('change',sync)},[]);

  // Hipótese física correta: em um meio dado (v fixo pelo meio) e fonte de frequência f,
  // o comprimento de onda é consequência direta de λ = v / f.
  const wavelengthMeters = velocityMetersPerSec / frequency;
  const wavelengthCm = Math.round(wavelengthMeters * 1000) / 10; // precisão de 0,1 cm
  const pixelsPerMeter=300;
  const visualWavelengthPx = wavelengthMeters*pixelsPerMeter;
  const visualAmplitude=amplitude*pixelsPerMeter;

  // Animação de onda senoidal progressiva
  const animRef = useRef<number | null>(null);
  const phaseRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const [phase, setPhase] = useState<number>(0);

  useEffect(() => {
    if (isPaused) {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      return;
    }

    lastTimeRef.current=performance.now();
    const loop = (now: number) => {
      const dt = Math.min(.05,(now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;
      // Velocidade angular omega = 2 * pi * f
      if(document.hidden){animRef.current=requestAnimationFrame(loop);return;}
      phaseRef.current = (phaseRef.current + 2 * Math.PI * frequency * dt) % (2 * Math.PI * 100);
      setPhase(phaseRef.current);
      animRef.current = requestAnimationFrame(loop);
    };

    animRef.current = requestAnimationFrame(loop);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [frequency, isPaused]);

  const handleCheckpoint = (opt: string) => {
    setCheckpointAnswer(opt);
    if (opt === 'A') {
      setCheckpointStatus('correct');
      playFeedback('learning_correct');
    } else {
      setCheckpointStatus('error');
      playFeedback('learning_error');
    }
  };

  // Gerar curva senoidal SVG para largura 640px
  const width = 640;
  const centerY = 90;
  const kWaveNumber = (2 * Math.PI) / visualWavelengthPx;
  const kSecond=2*Math.PI/(secondVelocity/frequency*pixelsPerMeter);
  const boundary=320;
  const displacement=(x:number)=>centerY-visualAmplitude*Math.sin((refraction&&x>boundary?kWaveNumber*boundary+kSecond*(x-boundary):kWaveNumber*x)-phase);
  const crestX=((phase+Math.PI/2)%(Math.PI*2))/(Math.PI*2)*visualWavelengthPx;

  const points: [number, number][] = [];
  for (let x = 0; x <= width; x += 4) {
    const y = displacement(x);
    points.push([x, y]);
  }
  const pathD = points.reduce((acc, [px, py], i) => (i === 0 ? `M ${px} ${py}` : `${acc} L ${px} ${py}`), '');

  return (
    <div className="w-full flex flex-col gap-5 my-2">
      <details className="rounded-2xl border border-border p-4">
        <summary className="cursor-pointer font-semibold text-text-primary">Assistir à onda transversal em 3D</summary>
        <p className="my-2 text-sm text-text-secondary">Os marcadores dourados oscilam verticalmente em posições fixas enquanto a perturbação avança. A cena usa movimento desacelerado para observação.</p>
        <video className="w-full rounded-xl" controls playsInline preload="none" poster="/lessons/onda-transversal.jpg" aria-label="Animação 3D de uma onda transversal">
          <source src="/lessons/onda-transversal.mp4" type="video/mp4" />
          Seu navegador não oferece reprodução de vídeo.
        </video>
      </details>
      <section aria-labelledby="wave-reading-title" className="overflow-hidden rounded-2xl border border-sky-800/20 bg-[#eef6fb] text-[#193144] dark:bg-[#142635] dark:text-sky-50">
        <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <figure className="min-w-0">
            <h3 id="wave-reading-title" className="text-xl font-bold tracking-tight">Como ler o desenho de uma onda</h3>
            <svg viewBox="0 0 420 145" className="mt-3 w-full rounded-xl bg-white p-2 text-[#195985] dark:bg-[#0c1c28] dark:text-sky-200" role="img" aria-label="Dois picos sucessivos marcam o comprimento de onda, e a altura de um pico em relação à linha de equilíbrio marca a amplitude.">
              <path d="M14 88H406" stroke="currentColor" opacity=".4" strokeDasharray="4 4" />
              <path d="M24 88 C56 29 72 29 104 88 S152 147 184 88 S232 29 264 88 S312 147 344 88 S382 32 402 50" fill="none" stroke="currentColor" strokeWidth="3" />
              <path d="M64 43V19H224V43 M224 44H256V88H224" fill="none" stroke="currentColor" strokeWidth="1.4" />
              <circle cx="64" cy="44" r="4" fill="currentColor" /><circle cx="224" cy="44" r="4" fill="currentColor" />
              <g fill="currentColor" fontSize="12">
                <text x="144" y="14" textAnchor="middle">λ · crista a crista</text>
                <text x="263" y="69">amplitude</text>
                <text x="17" y="106">equilíbrio</text>
              </g>
            </svg>
            <figcaption className="mt-2 text-sm">O desenho mostra a corda em um instante. A distância entre cristas é medida em metros.</figcaption>
          </figure>
          <div className="grid content-start gap-3">
            <div className="rounded-xl bg-white/75 p-3 dark:bg-white/10">
              <h4 className="font-semibold">Conte em um ponto fixo</h4>
              <p className="mt-1 text-sm">Se passam duas cristas por segundo, a frequência é 2 Hz. Entre elas, passam 0,5 s. Esse intervalo é o período.</p>
            </div>
            <div className="rounded-xl bg-[#d8ebf6] p-3 dark:bg-sky-900/50">
              <h4 className="font-semibold">Calcule a distância entre cristas</h4>
              <p className="mt-1 text-sm">A 0,4 m/s, com dois ciclos por segundo, cada ciclo ocupa 0,4 ÷ 2 = <strong>0,20 m</strong>. Se o segundo meio reduz a velocidade para 0,2 m/s, a mesma fonte produz cristas a <strong>0,10 m</strong> de distância.</p>
            </div>
          </div>
        </div>
      </section>
      <div className="w-full rounded-2xl bg-[#0B1218] dark:bg-[#060B10] border border-[#8FB4E0]/30 p-5 sm:p-7 shadow-calm flex flex-col gap-6 text-white relative overflow-hidden">
        {/* Glow */}
        <div
          className="absolute -top-20 -right-20 w-72 h-72 rounded-full blur-3xl pointer-events-none opacity-20"
          style={{ background: 'radial-gradient(circle, #8FB4E0 0%, transparent 70%)' }}
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4 relative z-10">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#8FB4E0]/20 border border-[#8FB4E0]/40 text-[#8FB4E0] flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[18px]">waves</span>
            </span>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#8FB4E0] block font-semibold">
                Simulação de Fenômenos Ondulatórios (ENEM)
              </span>
              <h3 className="text-[16px] font-bold tracking-tight text-white">
                Propagação Harmônica: Equação Fundamental v = λ · f
              </h3>
            </div>
          </div>

          <button
            type="button"
            id="btn-toggle-wave-pause"
            onClick={() => {
              setIsPaused(!isPaused);
              playFeedback('action');
            }}
            className="px-3 py-1.5 rounded-full text-[12px] font-semibold bg-[#8FB4E0] text-[#0A121A] hover:bg-[#A9C8EE] flex items-center gap-1.5 self-start sm:self-auto transition-all shadow-subtle"
          >
            <span className="material-symbols-outlined text-[16px]">{isPaused ? 'play_arrow' : 'pause'}</span>
            <span>{isPaused ? 'Animar Onda' : 'Congelar Propagação'}</span>
          </button>
        </div>

        {/* Palco SVG da Onda */}
        <div className="w-full bg-[#060D12] rounded-xl border border-white/10 p-3 sm:p-5 relative select-none">
          <div className="mb-3 flex flex-wrap gap-2"><button type="button" aria-pressed={!refraction} className="rounded-full border border-white/20 px-3 py-2 text-xs" onClick={()=>setRefraction(false)}>Propagação na corda</button><button type="button" aria-pressed={refraction} className="rounded-full border border-white/20 px-3 py-2 text-xs" onClick={()=>setRefraction(true)}>Mudança de meio</button></div>
          <svg viewBox="0 0 640 180" className="w-full h-auto overflow-visible" fill="none">
            {/* Eixo de Equilíbrio */}
            <line x1={0} y1={centerY} x2={640} y2={centerY} stroke="#8FB4E0" strokeWidth="1" strokeDasharray="3 3" opacity="0.4" />
            <text x={20} y={centerY - 8} fill="#8FB4E0" fontSize="9" opacity="0.7" fontFamily="monospace">
              Eixo de Equilíbrio
            </text>

            {/* Onda Senoidal */}
            <path d={pathD} stroke="#71DBD2" strokeWidth="3.5" strokeLinecap="round" />

            {refraction&&<g><rect x={320} y={0} width={320} height={180} fill="#5da6c2" opacity=".12"/><line x1={320} y1={0} x2={320} y2={180} stroke="#9bcbee" strokeDasharray="5 5"/><text x={330} y={18} fill="#9bcbee" fontSize="12">Meio 2</text><text x={12} y={18} fill="#9bcbee" fontSize="12">Meio 1</text></g>}
            {/* Fixed horizontal particle positions, vertical displacement only. */}
            {Array.from({length:41},(_,i)=>i*16).map(x=><circle key={x} cx={x} cy={displacement(x)} r={x===160?5:2.8} fill={x===160?'#ffde81':'#9de5da'}/>)}
            <line x1={160} y1={centerY-visualAmplitude-8} x2={160} y2={centerY+visualAmplitude+8} stroke="#ffde81" strokeDasharray="3 3"/>
            <text x={160} y={centerY+visualAmplitude+21} textAnchor="middle" fontSize="11" fill="#ffde81">Partícula marcada</text>
            {!refraction&&crestX+visualWavelengthPx<=width&&<g>
            <line x1={crestX} x2={crestX+visualWavelengthPx} y1={centerY-visualAmplitude-13} y2={centerY-visualAmplitude-13} stroke="#FFF18C" strokeWidth="1.5"/>
            {[crestX,crestX+visualWavelengthPx].map(x=><line key={x} x1={x} x2={x} y1={centerY-visualAmplitude} y2={centerY-visualAmplitude-17} stroke="#FFF18C"/>)}</g>}
            <text x={width/2} y={165} textAnchor="middle" fill="#8FB4E0" fontSize="12">Escala horizontal: 1 m = 300 unidades</text>
          </svg>
          <p className="text-xs text-white/80 mt-2">{refraction?'Na fronteira, a frequência é mantida; só a velocidade e o comprimento de onda mudam. Mostramos a onda transmitida, sem modelar reflexão.':'A partícula amarela oscila no mesmo ponto: a energia se propaga, mas a matéria não viaja com a onda.'}</p>
          {refraction&&<label className="block mt-3 text-xs">Velocidade do segundo meio: {secondVelocity.toFixed(2)} m/s · λ = {(secondVelocity/frequency).toFixed(3)} m<input type="range" min={.2} max={1} step={.05} value={secondVelocity} onChange={e=>setSecondVelocity(+e.target.value)} className="block w-full accent-[#8FB4E0]"/></label>}
        </div>

        {/* Controles & Velocidade Calculada */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
          <div className="flex flex-col gap-4 bg-white/[0.03] p-4 rounded-xl border border-white/10">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-semibold text-white/90">Frequência da Fonte (f)</span>
                <span className="font-mono text-[#8FB4E0] font-bold">{frequency.toFixed(1)} Hz</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={4.0}
                step={0.1}
                value={frequency}
                onChange={(e) => setFrequency(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#8FB4E0]"
                aria-label="Ajustar Frequência"
              />
            </div>

            <label className="text-xs text-white">Amplitude: {(amplitude*100).toFixed(0)} cm<input className="block w-full accent-[#ADE4B5]" type="range" min={.02} max={.14} step={.01} value={amplitude} onChange={e=>setAmplitude(+e.target.value)}/></label>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-semibold text-white/90">Velocidade do Meio (v)</span>
                <span className="font-mono text-[#ADE4B5] font-bold">{velocityMetersPerSec.toFixed(2)} m/s</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1.0}
                step={0.05}
                value={velocityMetersPerSec}
                onChange={(e) => setVelocityMetersPerSec(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#ADE4B5]"
                aria-label="Ajustar Velocidade do Meio"
              />
              <span className="text-[10.5px] text-white/60">
                Alterar o meio muda <strong>v</strong> e ajusta <strong>λ</strong>; a frequência <strong>f</strong> da fonte permanece constante.
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 bg-white/[0.03] p-4 rounded-xl border border-white/10">
            <span className="text-[11px] font-mono uppercase text-[#8FB4E0] font-semibold tracking-wider">
              Relação Fundamental da Ondulatória (meio não-dispersivo)
            </span>
            <div className="p-3 rounded-lg bg-black/40 border border-white/10 font-mono text-[14px] flex items-center justify-between flex-wrap gap-2">
              <span className="text-white/80">λ = v / f</span>
              <span className="font-bold text-[#ADE4B5]">
                λ = ({velocityMetersPerSec.toFixed(2)} m/s) ÷ ({frequency.toFixed(1)} Hz) ={' '}
                <span className="text-[#FFF18C] underline">{wavelengthMeters.toFixed(3)} m ({wavelengthCm.toFixed(1)} cm)</span>
              </span>
            </div>
            <p className="text-[11.5px] text-white/70 leading-relaxed">
              Pegadinha clássica do ENEM: em um meio homogêneo não-dispersivo, a <strong>velocidade (v)</strong> depende do meio e a <strong>frequência (f)</strong> depende da fonte. Por isso, dobrar <strong>f</strong> no mesmo meio reduz <strong>λ</strong> pela metade sem mudar <strong>v</strong>.
            </p>
          </div>
        </div>

        {/* Checkpoint ENEM */}
        <div className="p-4 rounded-xl bg-white/[0.04] border border-[#8FB4E0]/30 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-[#8FB4E0]/20 text-[#8FB4E0] flex items-center justify-center text-[12px] font-bold">
              ?
            </span>
            <span className="text-[12px] font-bold text-white tracking-tight">
              Questão de Interpretação ENEM: Refração e Frequência
            </span>
          </div>

          <p className="text-[12.5px] text-white/85 leading-relaxed">
            Quando uma onda luminosa ou sonora passa de um meio para outro com refração (mudando sua velocidade de propagação), o que acontece com a sua frequência?
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              id="btn-wave-checkpoint-a"
              onClick={() => handleCheckpoint('A')}
              className={`p-3 rounded-xl border text-left text-[12px] transition-all flex items-start gap-2 focus:outline-none ${
                checkpointAnswer === 'A'
                  ? 'border-[#ADE4B5] bg-[#ADE4B5]/25 text-white spring-success font-medium shadow-subtle'
                  : 'border-white/15 bg-white/[0.02] text-white/80 hover:bg-white/[0.06]'
              }`}
            >
              <span className="font-mono font-bold text-[#ADE4B5]">A)</span>
              <span>Permanece constante, pois a frequência é determinada exclusivamente pela fonte.</span>
            </button>

            <button
              type="button"
              id="btn-wave-checkpoint-b"
              onClick={() => handleCheckpoint('B')}
              className={`p-3 rounded-xl border text-left text-[12px] transition-all flex items-start gap-2 focus:outline-none ${
                checkpointAnswer === 'B'
                  ? 'border-[#C45B5B] bg-[#C45B5B]/20 text-white shake-error'
                  : 'border-white/15 bg-white/[0.02] text-white/80 hover:bg-white/[0.06]'
              }`}
            >
              <span className="font-mono font-bold text-white/60">B)</span>
              <span>Aumenta ou diminui na mesma proporção em que a velocidade varia.</span>
            </button>
          </div>

          {checkpointStatus === 'correct' && (
            <div className="p-3 rounded-lg bg-[#ADE4B5]/15 border border-[#ADE4B5]/40 text-[12px] text-[#ADE4B5] flex items-center gap-2 animate-fadeRise">
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              <span>
                <strong>Excelente!</strong> A frequência é invariante na refração. Quando v muda, é o comprimento de onda (λ) que se ajusta para manter a relação v = λ · f satisfeita.
              </span>
            </div>
          )}

          {checkpointStatus === 'error' && (
            <div className="p-3 rounded-lg bg-[#C45B5B]/15 border border-[#C45B5B]/40 text-[12px] text-[#FFA3A3] flex items-center gap-2 animate-fadeRise">
              <span className="material-symbols-outlined text-[18px]">info</span>
              <span>
                Cuidado com o distrator! A frequência depende da fonte emissora e permanece constante ao atravessar uma interface estacionária. Tente novamente!
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

