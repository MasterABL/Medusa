'use client';
import { useRef, useState } from 'react';
import { contourLevels } from './contourModel';
export default function CartographyLab() {
  const video=useRef<HTMLVideoElement>(null);
  const [interval,setInterval]=useState(1);
  const [stage,setStage]=useState(0);
  const [answer,setAnswer]=useState<number|null>(null);
  return <section className="cart-lab" aria-label="Laboratório de curvas de nível">
    <style>{`
      .cart-lab{border:1px solid #78958b66;border-radius:18px;padding:clamp(12px,2vw,24px);min-width:0}
      .cart-lab h3{font-size:20px;font-weight:700;margin-bottom:12px}
      .cart-lab video,.cart-lab svg{display:block;width:100%;border-radius:12px}
      .cart-lab p{font-size:14px;line-height:1.55;margin:8px 0}
      .cart-lab .cart-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
      .cart-lab button{border:1px solid #78958b88;border-radius:9px;padding:8px 12px;font:inherit;font-size:14px;cursor:pointer;color:inherit}
      .cart-lab button[aria-pressed=true]{background:#c5e6d9;color:#163e32}
      .cart-lab button:focus-visible{outline:2px solid #429e83;outline-offset:3px}
    `}</style>
    <h3>Do morro ao mapa topográfico</h3>
    <video ref={video} controls playsInline preload="metadata" poster="/lessons/curvas-nivel.jpg">
      <source src="/lessons/curvas-nivel.mp4" type="video/mp4" />
    </video>
    <div className="cart-actions">{['Relevo','Corte horizontal','Vista do mapa'].map((s,i)=><button key={s} aria-pressed={stage===i} onClick={()=>{
      setStage(i); if(video.current){video.current.currentTime=[0,2,4][i];video.current.pause();}
    }}>{s}</button>)}</div>
    <p aria-live="polite">{['A câmera percorre o morro representativo.','Um plano horizontal cruza a superfície em uma altitude constante.','A projeção superior dos contornos mostra a forma do relevo.'][stage]}</p>
    <h4>Explore a equidistância</h4>
    <div className="cart-actions">{[.5,1,2].map(v=><button key={v} aria-pressed={interval===v} onClick={()=>setInterval(v)}>Intervalo {v*100} m</button>)}</div>
    <svg viewBox="0 0 360 230" role="img" aria-label="Mapa esquemático de curvas de nível do morro">
      <rect width="360" height="230" rx="12" fill="#e5ead5"/>
      {contourLevels(interval).map(({elevation,radius})=><g key={elevation}>
        <ellipse cx="180" cy="115" rx={radius*73} ry={radius*50} fill="none" stroke="#805027" strokeWidth="1.8"/>
        <text x="180" y={115-radius*50-3} textAnchor="middle" fontSize="10" fill="#513517" stroke="#e5ead5" strokeWidth="3" paintOrder="stroke">{Math.round(elevation*100)} m</text>
      </g>)}
      <circle cx="180" cy="115" r="3" fill="#513517"/>
    </svg>
    <p>Equidistância vertical de {interval*100} m. Curvas próximas indicam maior inclinação quando a equidistância é a mesma.</p>
    <h4>Verifique sua leitura</h4><p>Um desnível de 20 m ocorre em 100 m horizontais. Qual é a declividade média?</p>
    <div className="cart-actions">{['20%','5%','120%'].map((v,i)=><button key={v} aria-pressed={answer===i} onClick={()=>setAnswer(i)}>{v}</button>)}</div>
    {answer!==null&&<p role="status">{answer===0?'Correto. ':'Recalcule. '}20 ÷ 100 × 100 = 20%.</p>}
    <p>Modelo analítico de um morro. A escala vertical é exagerada na cena 3D.</p>
  </section>;
}
