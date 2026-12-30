'use client';
import dynamic from 'next/dynamic';
import {useEffect,useRef,useState} from 'react';
import {advanceEcology,initialEcology,energyLevels,FISH_COUNT} from './ecologyModel';
import type {EcoFocus} from './EcologyLiveViewer';
const Lake=dynamic(()=>import('./EcologyLiveViewer'),{ssr:false,loading:()=> <div style={{height:300,background:'#274e52'}}/>});
const info:Record<EcoFocus,{label:string;title:string;desc:string}> = {
 overview:{label:'Visão geral',title:'Um lago em equilíbrio',desc:'A luz alimenta os produtores. Consumidores obtêm energia pela alimentação; decompositores reciclam a matéria. Explore os organismos ou experimente mudar as condições da água.'},
 surface:{label:'Superfície',title:'Óleo e trocas com o ambiente',desc:'O filme de óleo impede parte das trocas e da passagem de luz; compostos tóxicos podem atingir organismos. O risco depende do tipo de óleo, exposição e condições do local.'},
 producers:{label:'Produtores',title:'Algas e plantas aquáticas',desc:'Produzem matéria orgânica pela fotossíntese. Nutrientes em excesso favorecem a proliferação. Quando a biomassa morre, sua decomposição pode consumir oxigênio.'},
 consumers:{label:'Consumidores',title:'Peixes e outros consumidores',desc:'Peixes pequenos podem consumir zooplâncton e outros organismos. Predadores maiores obtêm energia pela alimentação. Poluição e hipoxia podem reduzir a população.'},
 decomposers:{label:'Decompositores',title:'Reciclagem de matéria',desc:'Fungos e bactérias degradam restos orgânicos, devolvendo nutrientes ao sistema. Os pontos dourados ampliam didaticamente microrganismos que normalmente não são visíveis.'}
};
const levels=[{name:'Predador de topo',examples:'Peixe predador maior',role:'Consumidor terciário',color:'#b66a56',width:30},{name:'Peixe pequeno',examples:'Peixe que come zooplâncton',role:'Consumidor secundário',color:'#3a86a0',width:53},{name:'Zooplâncton',examples:'Consumidor de fitoplâncton',role:'Consumidor primário',color:'#448773',width:76},{name:'Fitoplâncton',examples:'Algas microscópicas',role:'Produtor',color:'#638a47',width:100}];
const fmt=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1});
export default function EcologyVisualLesson(){
 const [oil,setOil]=useState(0),[nutrients,setNutrients]=useState(0),[state,setState]=useState(initialEcology),[running,setRunning]=useState(false),[visible,setVisible]=useState(false),[focus,setFocus]=useState<EcoFocus>('overview'),[focusVersion,setFocusVersion]=useState(0),[tier,setTier]=useState(3),[eff,setEff]=useState(10),[question,setQuestion]=useState<number|null>(null),[reduced,setReduced]=useState(false);
 const ref=useRef<HTMLElement>(null);
 function go(f:EcoFocus){setFocus(f);setFocusVersion(v=>v+1)}
 useEffect(()=>{const io=new IntersectionObserver(([e])=>setVisible(!!e?.isIntersecting),{threshold:.05});if(ref.current)io.observe(ref.current);const q=matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>{setReduced(q.matches);if(q.matches)setRunning(false)};sync();q.addEventListener('change',sync);return()=>{io.disconnect();q.removeEventListener('change',sync)}},[]);
 useEffect(()=>{if(!running||!visible||reduced)return;const timer=setInterval(()=>{if(!document.hidden)setState(s=>advanceEcology(s,oil,nutrients))},1300);return()=>clearInterval(timer)},[running,oil,nutrients,visible,reduced]);
 const reset=()=>{setRunning(false);setOil(0);setNutrients(0);setState(initialEcology);go('overview');setQuestion(null)};
 const energy=energyLevels(10000,eff/100);const selected=info[focus];
 const button='rounded-full px-4 py-2 text-sm font-semibold transition-colors border border-border';
 const active='bg-[#174b42] text-white border-transparent';
 return <section ref={ref} aria-label="Laboratório de Ecologia" className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface">
  <div className="p-4 sm:p-6"><h3 className="text-xl font-bold text-text-primary">Ecossistema aquático</h3><p className="mt-1 text-sm text-text-secondary">Investigue como um lago reage à poluição e ao excesso de nutrientes.</p></div>
  <Lake oil={oil} nutrients={nutrients} state={state} running={running&&visible} focus={focus} focusVersion={focusVersion} onFocus={go}/>
  <div className="p-4 sm:p-6">
  <div className="flex flex-wrap gap-2">{(Object.keys(info) as EcoFocus[]).map(f=><button key={f} className={button+' '+(f===focus?active:'text-text-primary')} onClick={()=>go(f)} aria-pressed={focus===f}>{info[f].label}</button>)}</div>
  <div className="mt-4" aria-live="polite"><h4 className="font-bold text-text-primary">{selected.title}</h4><p className="mt-1 text-sm leading-relaxed text-text-secondary">{selected.desc}</p></div>
  <div className="mt-5 border-t border-border/60 pt-5"><div className="flex flex-wrap justify-between items-center gap-3"><h4 className="text-lg font-bold text-text-primary">Experimento</h4><div className="flex flex-wrap gap-2"><button className={button+' '+active} disabled={reduced} onClick={()=>setRunning(v=>!v)}>{running?'Pausar':'Iniciar simulação'}</button><button className={button} onClick={()=>setState(s=>advanceEcology(s,oil,nutrients))}>Avançar etapa</button><button className={button} onClick={reset}>Reiniciar</button></div></div>
    <div className="mt-4 flex gap-2 flex-wrap"><button className={button} onClick={()=>{setOil(85);setNutrients(0);go('surface')}}>Derramamento de óleo</button><button className={button} onClick={()=>{setOil(0);setNutrients(95);go('producers')}}>Excesso de nutrientes</button><button className={button} onClick={()=>{setOil(0);setNutrients(0)}}>Remover fonte da poluição</button></div>
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
    <label className="text-sm font-semibold text-text-primary">Óleo na superfície: {oil}%<input aria-label="Óleo na superfície" type="range" min="0" max="100" value={oil} onChange={e=>setOil(+e.target.value)} className="mt-2 block w-full accent-[#997b58]"/></label>
    <label className="text-sm font-semibold text-text-primary">Excesso de nutrientes: {nutrients}%<input aria-label="Excesso de nutrientes" type="range" min="0" max="100" value={nutrients} onChange={e=>setNutrients(+e.target.value)} className="mt-2 block w-full accent-[#638a47]"/></label></div>
    <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center" aria-live="polite">
    {[['Peixes vivos',state.alive+'/'+FISH_COUNT,'#2d8c73'],['Oxigênio (índice)',Math.round(state.oxygen)+'%','#3a86a0'],['Algas (índice)',Math.round(state.algae)+'%','#638a47'],['Etapas',state.step,'#8e7662']].map(([label,value,color])=><div key={label} className="px-2 py-3 border-b border-border"><div className="text-2xl font-bold tabular-nums" style={{color:String(color)}}>{value}</div><div className="text-xs text-text-secondary">{label}</div></div>)}</div>
    <p className="mt-3 text-sm text-text-secondary" role="status">{state.alive===0?'A população inicial não sobreviveu à exposição simulada. Remover o poluente não ressuscita os peixes.':state.alive<FISH_COUNT?'A exposição acumulada causou mortalidade. Observe os peixes que param de nadar e sobem à superfície.':state.oxygen<45?'A água perdeu oxigênio. A decomposição de matéria orgânica pode causar hipóxia.':oil>0?'A mancha de óleo se espalha. A mortalidade depende da exposição acumulada; avance a simulação.':nutrients>0?'As algas crescem primeiro, e o oxigênio cai gradualmente.':'Água em equilíbrio no cenário inicial.'}</p>
    <p className="mt-2 text-xs text-text-muted">Simulação didática acelerada: índices e etapas ilustrativos, não concentrações, prazos ou previsões reais. Peixes mortos não retornam sem reiniciar.</p>
   </div>
   <div className="mt-7 border-t border-border/60 pt-5"><h4 className="text-lg font-bold text-text-primary">Pirâmide de energia</h4><p className="mt-1 text-sm text-text-secondary">Clique em cada nível trófico. A largura é esquemática; os valores mostram a transferência de energia em kJ.</p>
    <div className="mt-4 flex flex-col items-center gap-1" aria-label="Pirâmide ecológica de energia">
     {levels.map((l,i)=><button key={l.name} aria-pressed={tier===i} onClick={()=>{setTier(i);go(i===3?'producers':'consumers')}} style={{width:l.width+'%',minWidth:'min(100%, 150px)',background:l.color,outline:tier===i?'3px solid #e3ba84':'none',outlineOffset:1,clipPath:'polygon(7% 0,93% 0,100% 100%,0 100%)',color:'#fff',padding:'13px 8px'}}><span className="block text-xs font-semibold">{l.name}</span><strong className="block text-sm">{fmt.format(energy[3-i])} kJ</strong></button>)}
    </div>
    <div className="mt-4 text-sm leading-relaxed text-text-secondary" aria-live="polite"><strong className="text-text-primary">{levels[tier].role}</strong> · {levels[tier].examples}. {tier===3?'Captura energia inicialmente pela fotossíntese.':'Recebe parte da energia do nível anterior; o restante é usado no metabolismo, dissipado como calor ou permanece na matéria não consumida.'}</div>
    <label className="mt-4 block text-sm font-semibold text-text-primary">Transferência ilustrativa: {eff}%<input aria-label="Transferência de energia" type="range" min="5" max="20" value={eff} onChange={e=>setEff(+e.target.value)} className="mt-2 block w-full accent-[#448773]"/></label>
    <p className="mt-2 text-xs text-text-muted">A regra dos 10% é uma aproximação didática, não uma constante universal. Decompositores reciclam matéria de todos os níveis; energia não é reciclada.</p>
   </div>
   <div className="mt-6 border-t border-border/60 pt-5"><h4 className="font-bold text-text-primary">Teste o que entendeu</h4><p className="mt-2 text-sm text-text-secondary">Após um excesso de nutrientes, as algas morrem. Por que o oxigênio dissolvido pode cair?</p><div className="mt-3 flex flex-col gap-2">{['A água evapora porque as algas morrem.','Microrganismos consomem oxigênio ao decompor a matéria.','A energia retorna integralmente aos produtores.'].map((x,i)=><button key={x} className="text-left px-4 py-3 rounded-xl border border-border text-sm" style={question===i?{borderColor:i===1?'#2d8c73':'#c57b63',background:i===1?'#2d8c7318':'#c57b6318'}:{}} onClick={()=>setQuestion(i)}>{x}</button>)}</div>{question!==null&&<p role="status" className="mt-2 text-sm">{question===1?'Correto. O consumo de oxigênio durante a decomposição pode provocar hipóxia.':'Revise a relação entre matéria orgânica, decompositores e oxigênio.'}</p>}</div>
   <p className="mt-5 text-xs text-text-muted">Referências: <a className="underline" target="_blank" rel="noreferrer" href="https://oceanservice.noaa.gov/facts/oilimpacts.html">NOAA — impactos do óleo</a> · <a className="underline" target="_blank" rel="noreferrer" href="https://www.epa.gov/nutrientpollution/effects-environment">EPA — excesso de nutrientes</a>.</p>
  </div>
 </section>
}
