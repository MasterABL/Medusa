'use client';

import { useState } from 'react';
import { curveY, stretchCm } from './model';

function Slider({name, value, min, max, step = 1, set}: {
  name:string; value:number; min:number; max:number; step?:number; set:(v:number)=>void;
}) {
  return <label className="flex flex-col gap-2 text-sm">
    <span className="flex justify-between">{name} <b>{value.toLocaleString('pt-BR')}</b></span>
    <input className="w-full accent-[#12665e] h-6" type="range" value={value} aria-label={name}
      min={min} max={max} step={step} onChange={e => set(e.target.valueAsNumber)} />
  </label>;
}

const fmt = (v:number) => v.toLocaleString('pt-BR',{maximumFractionDigits:2});

export default function Explore({initial = 'spring'}: {initial?: 'spring' | 'curve'}) {
  const [mode,setMode] = useState(initial);
  const [force,setForce] = useState(4);
  const [k,setK] = useState(100);
  const [a,setA] = useState(1);
  const [h,setH] = useState(0);
  const [x,setX] = useState(1);
  const stretch = stretchCm(force,k);
  const end = 91 + stretch * 6;
  const y = curveY(a,x,h);
  const spring = mode === 'spring';
  // Map x ∈ [-3,3] and y ∈ [-8,8] to one coordinate frame.
  const px = (v:number) => 160 + 47 * v;
  const py = (v:number) => 120 - 13 * v;
  const path = Array.from({length:121},(_,i) => {
    const u = i/20 - 3;
    return (i ? 'L' : 'M') + px(u) + ' ' + py(curveY(a,u,h));
  }).join(' ');
  return <section aria-label="Laboratório de exatas" className="rounded-3xl text-[#183a38] bg-[#eef7f3] p-5">
    <div className="flex items-center gap-2 flex-wrap">
      {(['spring','curve'] as const).map(m => <button key={m} type="button" aria-pressed={mode===m}
        className={`px-4 py-2 text-sm rounded-full ${mode===m ? 'bg-[#154741] text-white' : 'bg-white'}`}
        onClick={()=>setMode(m)}>{m==='spring'?'Lei de Hooke':'Parábola'}</button>)}
    </div>
    <div className="grid gap-5 mt-4 items-center [grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))]">
      <svg className="w-full max-h-72 bg-white rounded-2xl" viewBox="0 0 320 240" role="img"
        aria-label={spring ? 'Mola ideal sob tração em equilíbrio' : 'Gráfico cartesiano com vértice e ponto de leitura'}>
        {spring ? <>
          <path d="M85 22H235M160 22V35" stroke="#153c39" strokeWidth="4"/>
          <path d="M44 91H260" stroke="#789990" strokeDasharray="4 4"/>
          <text x="17" y="82" fontSize="12" fill="#40635c">Repouso</text>
          <polyline fill="none" stroke="#117569" strokeWidth="3" strokeLinejoin="round"
            points={Array.from({length:19},(_,i) => [i===0||i===18?160:i%2?140:180,35+i*(end-35)/18].join(',')).join(' ')}/>
          <rect x="132" y={end} width="56" height="20" rx="7" fill="#183a38"/>
          <path d={`M220 91V${end}`} stroke="#94421c" strokeWidth="2"/>
          <text x="230" y={end+10} fontSize="13" fill="#94421c">{fmt(stretch)} cm</text>
        </> : <>
          {Array.from({length:7},(_,i)=><g key={i}>
            <path stroke="#d7e9e5" d={`M${px(i-3)} 10V230 M10 ${py(2*i-6)}H310`}/>
            <text x={px(i-3)} y="135" fontSize="11" textAnchor="middle" fill="#344c51">{i-3}</text>
          </g>)}
          <path d="M10 120H310 M160 10V230" stroke="#5e827b"/>
          <text x="306" y="113" fontSize="12">x</text><text x="169" y="16" fontSize="12">y</text>
          <path d={path} fill="none" stroke="#117569" strokeWidth="3"/>
          <circle cx={px(h)} cy={120} r="5" fill="#117569"/>
          <path d={`M${px(x)} 120V${py(y)}H160`} stroke="#94421c" strokeDasharray="3 3"/>
          <circle cx={px(x)} cy={py(y)} r="6" fill="#b74d28"/>
        </>}
      </svg>
      <div className="flex flex-col gap-3">
        <p className="text-sm">{spring ? 'Se a força dobrar, o que muda no alongamento da mola ideal?' :
          'Desloque o vértice. Experimente inverter o sinal de a e observe a concavidade.'}</p>
        {spring ? <>
          <Slider name="Força aplicada (N)" value={force} set={setForce} min={0} max={10}/>
          <Slider name="Rigidez (N/m)" value={k} set={setK} min={50} max={250} step={10}/>
        </> : <>
          <Slider name="Coeficiente a" value={a} set={setA} min={-2} max={2} step={0.5}/>
          <Slider name="Vértice h" value={h} set={setH} min={-1} max={1} step={0.5}/>
          <Slider name="Posição x" value={x} set={setX} min={-1} max={1} step={0.1}/>
        </>}
        <output className="text-sm rounded-xl bg-[#d4eee3] p-3 font-mono">
          {spring ? `Δx = F/k = ${force}/${k} m ≈ ${fmt(stretch)} cm` :
            a === 0 ? 'a = 0 · Reta horizontal em y = 0' :
              `y = a(x − h)² · P(${fmt(x)}, ${fmt(y)})`}
        </output>
      </div>
    </div>
  </section>;
}
