'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import VargasTimeline from './labs/VargasTimeline';
import { gradeHumanities, humanitiesTopics, urbanTravelMinutes, type HumanitiesTopic } from './humanitiesModel';

const HumanitiesDiorama = dynamic(() => import('./labs/HumanitiesDiorama'), {
  ssr: false,
  loading: () => <p role="status">Preparando a cena 3D…</p>,
});

const styles = `
.humanities-lab{container-type:inline-size;border:1px solid #78958b66;border-radius:18px;padding:clamp(12px,2.5vw,24px);min-width:0}
.humanities-lab h3{font-size:20px;font-weight:700;margin:0 0 8px}
.humanities-lab p{font-size:14px;line-height:1.55;margin:6px 0}
.humanities-lab button{font:inherit;font-size:14px;color:inherit;background:transparent;border:1px solid #78958b88;border-radius:9px;padding:9px 12px;text-align:left;cursor:pointer}
.humanities-lab button[aria-pressed=true]{background:#c5e6d9;color:#163e32;border-color:#619e87;font-weight:700}
.humanities-lab button:focus-visible,.humanities-lab input:focus-visible{outline:2px solid #429e83;outline-offset:3px}
.humanities-lab button:disabled{opacity:.45;cursor:default}
.humanities-lab .hl-tabs,.humanities-lab .hl-actions{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
.humanities-lab .hl-scene{background:#e3eee7;color:#19382e;border-radius:14px;padding:16px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);align-items:center;gap:16px}
.humanities-lab .hl-scene svg{display:block;width:100%;max-height:230px}
.humanities-lab .hl-scene small{font-size:12px;font-weight:700}
.humanities-lab .hl-scene strong{display:block;font-size:20px;margin:4px 0}
.humanities-lab .hl-options{display:grid;gap:7px;margin:10px 0}
.humanities-lab .hl-feedback{border-left:3px solid #70a994;padding:6px 12px}
.humanities-lab .hl-sliders{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:12px 0}
.humanities-lab label{display:grid;gap:5px;font-size:14px}
.humanities-lab input{width:100%;accent-color:#36866c}
@container(max-width:560px){.humanities-lab .hl-scene,.humanities-lab .hl-sliders{grid-template-columns:1fr}.humanities-lab .hl-scene svg{max-height:160px}}
`;

function ContractDiagram({ index }: { index: number }) {
  const labels = [['Segurança', 'Soberano', 'Paz'], ['Direitos', 'Governo', 'Limites'], ['Cidadãos', 'Vontade geral', 'Bem comum']][index];
  return <svg viewBox="0 0 280 168" role="img" aria-label={labels.join(' conduz a ')}>
    {labels.map((label, i) => <g key={label}>
      <rect x={10 + i * 90} y={52} width="80" height="58" rx="10" fill={i === 1 ? '#315e4d' : '#bdd7c8'} />
      <text x={50 + i * 90} y="82" textAnchor="middle" dominantBaseline="middle" fontSize={label.length > 11 ? 10 : 12} fill={i === 1 ? '#fff' : '#19382e'}>{label}</text>
      {i < 2 && <path d={`M${91+i*90} 81 h8 l-4 -4 m4 4 l-4 4`} fill="none" stroke="#315e4d" strokeWidth="2" />}
    </g>)}
  </svg>;
}

function CityDiagram({ index, minutes }: { index: number; minutes: number | null }) {
  return <svg viewBox="0 0 280 168" role="img" aria-label={`Mapa esquemático de moradia e emprego, viagem estimada de ${minutes} minutos`}>
    <path d="M8 112 H272" stroke="#73917e" strokeWidth="3" />
    {[18, 49, 80].map(x => <g key={x}><path d={`M${x} 80 l12 -12 12 12 v30 h-24z`} fill="#a6c9ae" stroke="#527b67" /><rect x={x+8} y="94" width="8" height="16" fill="#527b67" /></g>)}
    {[{x:190,h:55},{x:215,h:77},{x:240,h:42}].map(b => <g key={b.x}><rect x={b.x} y={112-b.h} width="20" height={b.h} rx="2" fill="#527b67" /><path d={`M${b.x+5} ${122-b.h} v${b.h-20} m9 0 v-${b.h-20}`} stroke="#bcd8c7" strokeWidth="3" /></g>)}
    <path d="M90 126 H190" stroke={index===1?'#276c98':'#9a613b'} strokeWidth="4" strokeDasharray="6 4" />
    <text x="50" y="151" fontSize="12" textAnchor="middle" fill="#19382e">Moradia</text>
    <text x="226" y="151" fontSize="12" textAnchor="middle" fill="#19382e">Empregos</text>
    <text x="140" y="145" fontSize="11" textAnchor="middle" fill="#19382e">{minutes} min</text>
  </svg>;
}

export default function EnemHumanitiesLab({ topic }: { topic: HumanitiesTopic }) {
  if (topic === 'era-vargas') return <VargasLesson />;
  return <HumanitiesSession key={topic} topic={topic} />;
}

function VargasLesson() {
  const data = humanitiesTopics['era-vargas'];
  return <section className="humanities-lab" aria-label={data.title}>
    <style>{styles}</style>
    <h3>{data.title}</h3><p>{data.context}</p>
    <HumanitiesDiorama scene="era-vargas" />
    <VargasTimeline />
    <RelatedProcess scene="industrializacao" label="Explorar industrialização e cidade" source="https://www.loc.gov/classroom-materials/maps-from-the-world-digital-library/" />
    <p>Referências · <a href="https://jk.cpdoc.fgv.br/biografias/getulio-vargas" target="_blank" rel="noreferrer">FGV CPDOC</a> · <a href="https://www.senado.gov.br/noticias/especiais/constituicao25anos/historia-das-constituicoes.htm" target="_blank" rel="noreferrer">Senado, constituições</a> · <a href="https://planalto.gov.br/ccivil_03/decreto-lei/del5452.htm" target="_blank" rel="noreferrer">CLT de 1943</a>.</p>
  </section>;
}

function HumanitiesSession({ topic }: { topic: HumanitiesTopic }) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [distance, setDistance] = useState(12);
  const [speed, setSpeed] = useState(24);
  const [wait, setWait] = useState(10);
  const [transfer, setTransfer] = useState(5);
  const data = humanitiesTopics[topic];
  const item = data.cases[index];
  const minutes = urbanTravelMinutes(distance, speed, wait, transfer);
  return <section className="humanities-lab" aria-label={data.title}>
    <style>{styles}</style>
    <h3>{data.title}</h3><p>{data.context}</p>
    <HumanitiesDiorama scene={topic} />
    {topic === 'urbanizacao' && <RelatedProcess scene="tectonica" label="Explorar convergência de placas" source="https://pubs.usgs.gov/pdf/planet.pdf" />}
    {topic === 'era-vargas' && <RelatedProcess scene="industrializacao" label="Explorar industrialização e cidade" source="https://www.loc.gov/classroom-materials/maps-from-the-world-digital-library/" />}
    {topic === 'urbanizacao' && <p><a href="https://www.youtube.com/watch?v=Eh5wskUcEpg" target="_blank" rel="noreferrer">Vídeo complementar · FGV Ensino Médio sobre segregação socioespacial</a></p>}
    <div className="hl-tabs">{data.cases.map((c,i) => <button key={c.title} aria-pressed={i===index} onClick={()=>{setIndex(i);setAnswer(null);}}>{c.title}</button>)}</div>
    <div className="hl-scene">
      {topic==='contratualismo'?<ContractDiagram index={index}/>:<CityDiagram index={index} minutes={minutes}/>}
      <div><small>{item.period}</small><strong>{item.title}</strong><p>{item.claim}</p></div>
    </div>
    {topic==='urbanizacao' && <div>
      <h4>Experimente o deslocamento</h4>
      <div className="hl-sliders">
        {([
          ['Distância',distance,setDistance,1,40,'km'],['Velocidade média',speed,setSpeed,5,60,'km/h'],
          ['Espera',wait,setWait,0,30,'min'],['Conexões',transfer,setTransfer,0,30,'min'],
        ] as const).map(([label,value,set,min,max,unit]) => <label key={label}>{label} · {value} {unit}
          <input type="range" min={min} max={max} value={value} onChange={e=>set(Number(e.target.value))}/>
        </label>)}
      </div>
      <p role="status">Tempo de ida estimado <strong>{minutes} min</strong> · 60 × distância (km) ÷ velocidade (km/h) + espera + conexões. Cenário hipotético, sem trânsito variável ou tarifa.</p>
    </div>}
    <h4>Verifique sua leitura</h4><p>{item.question}</p>
    <div className="hl-options">{item.options.map((option,i)=><button key={option} aria-pressed={answer===i} onClick={()=>setAnswer(i)}>{option}</button>)}</div>
    {answer!==null && <p className="hl-feedback" role="status"><strong>{gradeHumanities(topic,index,answer)?'Correto. ':'Reveja o cenário. '}</strong>{item.explanation}</p>}
    <div className="hl-actions">
      <button disabled={index===0} onClick={()=>{setIndex(index-1);setAnswer(null);}}>Anterior</button>
      <button disabled={index===data.cases.length-1 || answer===null} onClick={()=>{setIndex(index+1);setAnswer(null);}}>Próximo cenário</button>
      <button onClick={()=>{setIndex(0);setAnswer(null);setDistance(12);setSpeed(24);setWait(10);setTransfer(5);}}>Reiniciar</button>
    </div>
    <p>Diagramas didáticos esquemáticos. As relações resumem o tema e devem ser lidas junto ao texto da aula.</p>
    <p>Referências {topic==='contratualismo'
      ? 'Hobbes, Leviatã · Locke, Segundo tratado sobre o governo · Rousseau, Do contrato social.'
      : topic==='era-vargas'
        ? <><a href="https://jk.cpdoc.fgv.br/biografias/getulio-vargas" target="_blank" rel="noreferrer">FGV CPDOC, Getúlio Vargas</a> · <a href="https://planalto.gov.br/ccivil_03/decreto-lei/del5452.htm" target="_blank" rel="noreferrer">Decreto-Lei 5.452/1943</a>.</>
        : <><a href="https://www.ibge.gov.br/geociencias/atlas/nacional/2402-np-atlas-geografico-escolar/16633-.html" target="_blank" rel="noreferrer">Atlas Geográfico Escolar do IBGE</a> · Cenários autorais de segregação e acessibilidade.</>}</p>
    {topic === 'era-vargas' && <p><a href="https://cpdoc.fgv.br/biografias/getulio-vargas" target="_blank" rel="noreferrer">FGV CPDOC · Getúlio Vargas</a></p>}
    {topic === 'contratualismo' && <SociologyStudy />}
  </section>;
}

function SociologyStudy() {
  const [answer, setAnswer] = useState<number | null>(null);
  return <section aria-label="Sociologia da socialização" style={{ marginTop: 24 }}>
    <h3>Sociologia · Socialização e instituições</h3>
    <p>Observe como normas e papéis são aprendidos em diferentes grupos. Compare as experiências de uma pessoa na família, na escola e no trabalho.</p>
    <HumanitiesDiorama scene="socializacao" />
    <RelatedProcess scene="estratificacao" label="Explorar estratificação e acesso" source="https://openstax.org/books/introduction-sociology-3e/pages/9-introduction-to-social-stratification-in-the-us" />
    <h4>Analise uma situação</h4>
    <p>Uma estudante aprende regras de participação na escola e depois adapta sua atuação ao entrar em uma equipe de trabalho. O que o exemplo mostra?</p>
    <div className="hl-options">{[
      'A socialização continua em novos contextos ao longo da vida.',
      'As regras sociais são idênticas em todas as instituições.',
      'A socialização termina na infância.',
    ].map((option, i) => <button type="button" key={option} aria-pressed={answer === i} onClick={() => setAnswer(i)}>{option}</button>)}</div>
    {answer !== null && <p className="hl-feedback" role="status"><strong>{answer === 0 ? 'Correto. ' : 'Reveja o exemplo. '}</strong>Novos grupos trazem expectativas próprias. A pessoa aprende e negocia papéis em diferentes momentos da vida.</p>}
    <p>Referência <a href="https://openstax.org/books/introduction-sociology-3e/pages/5-section-summary" target="_blank" rel="noreferrer">OpenStax · Socialização</a>.</p>
    <p><a href="https://www.youtube.com/watch?v=cviIadjfEAY" target="_blank" rel="noreferrer">Vídeo complementar · Socialização e controle social</a></p>
  </section>;
}

function RelatedProcess({ scene, label, source }: {
  scene: 'tectonica' | 'industrializacao' | 'estratificacao'; label: string; source: string;
}) {
  const [open, setOpen] = useState(false);
  return <section>
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Fechar exploração' : label}</button>
    {open && <><HumanitiesDiorama scene={scene} /><p><a href={source} target="_blank" rel="noreferrer">Referência para aprofundamento</a></p></>}
  </section>;
}
