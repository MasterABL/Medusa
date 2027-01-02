'use client';

import { useRef, useState } from 'react';
import { rainfallPartition } from './hydrologyModel';

const stages = [
  { label: 'Chuva', time: 0, text: 'A precipitação alcança as vertentes da bacia.' },
  { label: 'Infiltração', time: 3, text: 'Parte da água entra no solo. A recarga depende das condições locais.' },
  { label: 'Escoamento', time: 6, text: 'A água superficial converge para os afluentes e o canal principal.' },
];

export default function HydrologyLab() {
  const video = useRef<HTMLVideoElement>(null);
  const [stage, setStage] = useState(0);
  const [rain, setRain] = useState(40);
  const [capacity, setCapacity] = useState(25);
  const [answer, setAnswer] = useState<number | null>(null);
  const result = rainfallPartition(rain, capacity)!;
  function seek(index: number) {
    setStage(index);
    if (video.current) { video.current.currentTime = stages[index].time; video.current.pause(); }
  }
  return <section aria-label="Laboratório de bacias hidrográficas" className="hydrology-lab">
    <style>{`
      .hydrology-lab{border:1px solid #78958b66;border-radius:18px;padding:clamp(12px,2vw,24px);min-width:0}
      .hydrology-lab video{display:block;width:100%;border-radius:12px;background:#163d35}
      .hydrology-lab h3{font-size:20px;font-weight:700;margin-bottom:12px}
      .hydrology-lab p{font-size:14px;line-height:1.55;margin:8px 0}
      .hydrology-lab .hyd-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
      .hydrology-lab button{border:1px solid #78958b88;border-radius:9px;padding:8px 12px;font:inherit;font-size:14px;cursor:pointer;color:inherit}
      .hydrology-lab button[aria-pressed=true]{background:#c5e6d9;color:#163e32}
      .hydrology-lab button:focus-visible,.hydrology-lab input:focus-visible{outline:2px solid #429e83;outline-offset:3px}
      .hydrology-lab label{display:grid;gap:5px;margin:10px 0;font-size:14px}
      .hydrology-lab input{width:100%;accent-color:#36866c}
      .hydrology-lab .hyd-bar{display:flex;height:16px;border-radius:8px;overflow:hidden;background:#a8cbbb}
    `}</style>
    <h3>Água em uma bacia hidrográfica</h3>
    <video ref={video} controls preload="metadata" poster="/lessons/hidrologia-bacia.jpg" playsInline>
      <source src="/lessons/hidrologia-bacia.mp4" type="video/mp4" />
      Seu navegador não suporta vídeo. Consulte as etapas descritas abaixo.
    </video>
    <div className="hyd-actions">{stages.map((s,i)=><button key={s.label} aria-pressed={stage===i} onClick={()=>seek(i)}>{s.label}</button>)}</div>
    <p aria-live="polite">{stages[stage].text}</p>
    <h4>Distribua a chuva</h4>
    <label>Chuva acumulada · {rain} mm<input type="range" min="0" max="100" value={rain} onChange={e=>setRain(+e.target.value)}/></label>
    <label>Capacidade de infiltração no evento · {capacity} mm<input type="range" min="0" max="100" value={capacity} onChange={e=>setCapacity(+e.target.value)}/></label>
    <div className="hyd-bar" aria-hidden="true"><span style={{width:(rain?result.infiltration/rain*100:0)+'%',background:'#438d69'}}/><span style={{flex:1,background:rain?'#438eb3':'transparent'}}/></div>
    <p role="status">Infiltração {result.infiltration} mm · Escoamento {result.runoff} mm</p>
    <p>Modelo simplificado de chuva curta. Desconsidera evaporação, interceptação e armazenamento superficial.</p>
    <h4>Verifique sua leitura</h4>
    <p>Com a mesma chuva, o que tende a ocorrer ao impermeabilizar o solo?</p>
    <div className="hyd-actions">{['Aumenta o escoamento','Aumenta a infiltração local','A chuva deixa de cair'].map((a,i)=><button key={a} aria-pressed={answer===i} onClick={()=>setAnswer(i)}>{a}</button>)}</div>
    {answer!==null&&<p role="status">{answer===0?'Correto. ':'Reveja o balanço. '}O pavimento reduz a entrada de água no solo e favorece o escoamento superficial.</p>}
  </section>;
}
