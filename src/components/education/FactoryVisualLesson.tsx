'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import type { FactoryMode, FactoryFocus } from './FactoryLiveViewer';

const FactoryLiveViewer = dynamic(() => import('./FactoryLiveViewer'), { ssr: false, loading: () => <div className="aspect-video bg-[#344b53]" /> });
const eras: Record<FactoryMode, { title:string; lead:string; facts:string[] }> = {
  artesanal: { title:'Artesanal', lead:'O artesão acompanha a peça do início ao fim. A produção sob encomenda favorece a personalização; cada unidade exige mais tempo e trabalho.', facts:['Baixo volume','Alta personalização','Custo unitário normalmente maior'] },
  massa: { title:'Massa · Taylor e Ford', lead:'A linha divide o trabalho em etapas padronizadas. Com grande volume e repetição, o custo unitário tende a cair; empurrar mais peças que a capacidade seguinte gera estoque em processo.', facts:['Alto volume','Padronização','Risco de estoque em excesso'] },
  enxuta: { title:'Enxuta · Toyota', lead:'A produção é puxada pela necessidade real da etapa seguinte. Reduzir desperdício e estoques desnecessários não é o mesmo que eliminar todo estoque: é produzir no ritmo necessário.', facts:['Fluxo puxado','Menos desperdício','Melhoria contínua (kaizen)'] },
};
const stationData = {
  artesanal: [
    { focus:'preparation', title:'Madeira', detail:'O artesão escolhe, mede e prepara a matéria-prima conforme a encomenda.' },
    { focus:'press', title:'Bancada', detail:'Uma bancada concentra as operações de corte, montagem e acabamento. As ferramentas servem a várias etapas.' },
    { focus:'finishing', title:'Peça final', detail:'Uma cadeira sob medida: alta variedade e controle direto, mas menor capacidade de produção por hora.' },
  ],
  industrial: [
    { focus:'preparation', title:'Preparação', detail:'Prepara peças para a próxima estação, com capacidade de chegada ajustável.' },
    { focus:'press', title:'Prensa', detail:'A capacidade desta estação determina quanto da fila pode seguir por minuto. Quando a chegada supera a capacidade, a fila cresce.' },
    { focus:'finishing', title:'Acabamento', detail:'Capacidade de 6 peças/min. Mesmo com capacidade disponível, recebe apenas o que conseguiu passar pela prensa.' },
  ],
} as const;
type Result = { minute:number; queue:number; finished:number };
const initial: Result = { minute:0, queue:0, finished:0 };
export function advanceFactory(r:Result,incoming:number,press:number):Result {
  const available=r.queue+incoming;
  const finished=Math.min(available,press,6);
  return { minute:r.minute+1,queue:available-finished,finished:r.finished+finished };
}

export default function FactoryVisualLesson() {
  const [mode,setMode]=useState<FactoryMode>('massa');
  const [focus,setFocus]=useState<FactoryFocus>('overview');
  const [focusVersion,setFocusVersion]=useState(0);
  function zoomTo(next:FactoryFocus){setFocus(next);setFocusVersion(v=>v+1);}
  const [incoming,setIncoming]=useState(6);
  const [press,setPress]=useState(3);
  const [result,setResult]=useState(initial);
  const [running,setRunning]=useState(false);
  const [craftStage,setCraftStage]=useState(0); const [defect,setDefect]=useState(false);
  const [visible,setVisible]=useState(false);
  const [sound,setSound]=useState(false);
  const [reduced,setReduced]=useState(false);
  const [speed,setSpeed]=useState(1);
  const section=useRef<HTMLElement>(null);
  const audio=useRef<AudioContext|null>(null);
  const soundRef=useRef(sound);soundRef.current=sound;
  const workshop=mode==='artesanal';
  const stations=workshop?stationData.artesanal:stationData.industrial;
  const selected=stations.find(s=>s.focus===focus);
  useEffect(()=>{
    const q=window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync=()=>{setReduced(q.matches);if(q.matches)setRunning(false);};sync();
    q.addEventListener('change',sync);
    const io=new IntersectionObserver(([entry])=>setVisible(!!entry?.isIntersecting),{threshold:.1});
    if(section.current)io.observe(section.current);
    return ()=>{q.removeEventListener('change',sync);io.disconnect();void audio.current?.close().catch(()=>undefined);};
  },[]);
  async function mechanicalCue() {
    if(!soundRef.current || document.hidden || typeof AudioContext==='undefined')return;
    try{
      const ctx=audio.current??(audio.current=new AudioContext());
      if(ctx.state!=='running')await ctx.resume();
      if(ctx.state!=='running')return;
      const clip=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.22),ctx.sampleRate);
      const a=clip.getChannelData(0);
      for(let i=0;i<a.length;i++){const t=i/ctx.sampleRate;a[i]=Math.exp(-t*20)*((Math.random()*2-1)*.45+Math.sin(t*2*Math.PI*84)*.35);}
      const src=ctx.createBufferSource();src.buffer=clip;
      const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1500;
      const gain=ctx.createGain();gain.gain.value=.10;
      src.connect(filter).connect(gain).connect(ctx.destination);src.start();
    }catch{/* sound is optional */}
  }
  useEffect(()=>{
    if(!running||!visible||reduced||defect)return;
    const timer=window.setInterval(()=>{
      if(document.hidden)return;
      if(workshop)setCraftStage(v=>(v+1)%4);else setResult(previous=>advanceFactory(previous,mode==='enxuta'?Math.min(incoming,press):incoming,press));void mechanicalCue();
    },5000/speed);
    return ()=>window.clearInterval(timer);
  },[running,visible,reduced,workshop,incoming,press,speed,mode,defect]);
  function selectMode(next:FactoryMode) {
    setMode(next);zoomTo('overview');setResult(initial);
    setIncoming(next==='enxuta'?3:6);setPress(3);setRunning(false);setCraftStage(0);setDefect(false);
  }
  function nextMinute(){if(defect)return;setResult(previous=>advanceFactory(previous,mode==='enxuta'?Math.min(incoming,press):incoming,press));void mechanicalCue();}
  return (
    <section ref={section} aria-label="Evolução dos sistemas de produção" className="w-full overflow-hidden rounded-3xl bg-surface border border-border/60">
      <div className="flex flex-wrap gap-2 p-3 sm:p-4">
        {(Object.keys(eras) as FactoryMode[]).map(id=><button key={id} type="button" aria-pressed={mode===id} onClick={()=>selectMode(id)} className={'rounded-full px-4 py-2.5 text-sm font-semibold transition-colors '+(mode===id?'bg-[#143f37] text-white':'bg-surface-secondary text-text-secondary hover:text-text-primary')}>{eras[id].title}</button>)}
      </div>
      <FactoryLiveViewer mode={mode} focus={focus} focusVersion={focusVersion} running={running&&visible&&!defect} incoming={mode==='enxuta'?Math.min(incoming,press):incoming} craftStage={craftStage} stopped={defect} press={press} queue={result.queue} speed={speed}/>
      <div className="px-4 py-4 sm:px-6 sm:py-5">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-pressed={focus==='overview'} onClick={()=>zoomTo('overview')} className={'rounded-full px-3 py-2 text-sm border border-border '+(focus==='overview'?'bg-[#143f37] text-white':'')}>Visão geral</button>
          {stations.map(s=><button key={s.focus} type="button" aria-pressed={focus===s.focus} onClick={()=>zoomTo(s.focus)} className={'rounded-full px-3 py-2 text-sm border border-border '+(focus===s.focus?'bg-[#143f37] text-white':'')}>{s.title}</button>)}
        </div>
        <p className="mt-2 text-xs text-text-muted">Arraste para girar · role para aproximar · toque nos controles para focar</p>
        <div aria-live="polite" className="mt-4">
          <h3 className="text-lg font-bold text-text-primary">{selected?.title??eras[mode].title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-text-secondary">{selected?.detail??eras[mode].lead}</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-text-secondary">{eras[mode].facts.map(f=><span key={f} className="rounded-full bg-surface-secondary px-3 py-1.5">{f}</span>)}</div>
        {workshop&&<div className="mt-5 border-t border-border/60 pt-4"><h3 className="font-bold">Uma peça por vez</h3><div className="mt-3 flex flex-wrap gap-2">{['Selecionar madeira','Cortar e preparar','Montar e ajustar','Entregar cadeira'].map((label,i)=><button key={label} aria-pressed={i===craftStage} onClick={()=>{setCraftStage(i);zoomTo(i===0?'preparation':i===3?'finishing':'press')}} className={'rounded-full border px-3 py-2 text-sm '+(i===craftStage?'bg-[#143f37] text-white':'')}>{label}</button>)}</div><p className="mt-3 text-sm">{['A madeira é escolhida conforme as medidas da encomenda.','A serra corta a peça manualmente na bancada.','As partes são ajustadas e unidas, respeitando as medidas do cliente.','A cadeira acabada é conferida e entregue; só então se inicia a próxima.'][craftStage]}</p><button type="button" onClick={()=>setRunning(v=>!v)} disabled={reduced} className="mt-3 rounded-full bg-[#143f37] px-4 py-2 text-sm text-white">{running?'Pausar':'Demonstrar processo'}</button></div>}
        {!workshop&&<div className="mt-5 border-t border-border/60 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-text-primary">Experimente o fluxo</h3>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={()=>setRunning(v=>!v)} disabled={reduced} aria-pressed={running} className="rounded-full bg-[#143f37] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{running?'Pausar':'Rodar esteira'}</button>
              <button type="button" onClick={()=>setSpeed(v=>v===1?2:1)} className="rounded-full border border-border px-3 py-2 text-xs">{speed}×</button>
              <button type="button" aria-pressed={sound} onClick={()=>{setSound(v=>!v);if(!sound&&typeof AudioContext!=='undefined'){try{const ctx=audio.current??(audio.current=new AudioContext());void ctx.resume().catch(()=>undefined);}catch{}}}} className="rounded-full border border-border px-3 py-2 text-xs">Som {sound?'ligado':'desligado'}</button>
            </div>
          </div>
          {reduced&&<p className="mt-2 text-xs text-text-muted">Movimento automático desativado pela preferência do sistema. O controle por minuto permanece disponível.</p>}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-sm text-text-primary">{mode==='enxuta'?'Demanda':'Chegada'}: {incoming} peças/min<input type="range" min="0" max="6" value={incoming} onChange={e=>setIncoming(Number(e.target.value))} className="mt-2 block w-full accent-[#278d77]"/></label>
            <label className="text-sm text-text-primary">Prensa: {press} peças/min<input type="range" min="1" max="6" value={press} onChange={e=>setPress(Number(e.target.value))} className="mt-2 block w-full accent-[#d28546]"/></label>
          </div>
          {mode==='enxuta'&&<div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" onClick={()=>setDefect(v=>!v)} className="rounded-full border px-3 py-2 text-sm">{defect?'Resolver defeito e liberar':'Detectar defeito (jidoka)'}</button><p className="text-xs">{defect?'Linha interrompida: nenhum avanço até resolver.':'Kanban limita a liberação ao ritmo da demanda e da capacidade.'}</p></div>}
          <div aria-live="polite" className="my-4 grid grid-cols-3 gap-2 rounded-2xl bg-surface-secondary/60 p-4 text-center text-xs text-text-secondary">
            <div><p className="text-2xl font-bold tabular-nums text-text-primary">{result.minute}</p>Minutos</div>
            <div><p className="text-2xl font-bold tabular-nums text-text-primary">{result.queue}</p>Na fila</div>
            <div><p className="text-2xl font-bold tabular-nums text-text-primary">{result.finished}</p>Concluídas</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={nextMinute} className="rounded-full border border-border px-3 py-2 text-sm">Simular 1 minuto</button>
            <button type="button" onClick={()=>setResult(initial)} className="rounded-full border border-border px-3 py-2 text-sm">Reiniciar</button>
          </div>
          <p className="mt-3 text-xs text-text-muted">Um minuto simulado a cada cinco segundos (1×). Modelo simplificado: fila e produção são calculadas pela capacidade; a animação 3D representa o fluxo e mostra até cinco peças em espera.</p>
        </div>}
      </div>
    </section>
  );
}
