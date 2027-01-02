'use client';

import { useState } from 'react';

const milestones = [
  {
    year: '1930', title: 'Governo Provisório', period: '1930–1934',
    change: 'Vargas assume após a ruptura de 1930 e governa provisoriamente, com o Congresso dissolvido.',
    work: 'O Ministério do Trabalho, Indústria e Comércio é criado em 1930. A regulamentação do trabalho urbano ganha espaço.',
    question: 'Qual instituição foi criada nesse início?',
    options: ['O Ministério do Trabalho', 'A CLT', 'O DIP'], correct: 0,
    feedback: 'O Ministério surgiu em 1930. O DIP e a CLT vieram durante o Estado Novo.',
  },
  {
    year: '1934', title: 'Governo Constitucional', period: '1934–1937',
    change: 'A Constituição de 1934 restabelece a ordem constitucional. Vargas é eleito indiretamente pela Assembleia Constituinte.',
    work: 'A Constituição incorpora direitos sociais, como jornada de oito horas e férias remuneradas, com alcance desigual.',
    question: 'Como Vargas foi escolhido presidente em 1934?',
    options: ['Por eleição direta nacional', 'Pela Assembleia Constituinte', 'Por nomeação militar'], correct: 1,
    feedback: 'A Constituinte elegeu Vargas indiretamente após promulgar a Constituição.',
  },
  {
    year: '1937', title: 'Estado Novo', period: '1937–1945',
    change: 'O golpe de 1937 fecha o Congresso e inaugura uma ditadura com censura e concentração de poder.',
    work: 'O Estado amplia o controle sobre sindicatos e relações de trabalho. O DIP, criado em 1939, atua na propaganda e na censura.',
    question: 'O que caracteriza a mudança de 1937?',
    options: ['Eleições presidenciais livres', 'Autonomia sindical plena', 'Fechamento do Congresso'], correct: 2,
    feedback: 'O Estado Novo concentrou poder no Executivo e restringiu a participação política.',
  },
  {
    year: '1943', title: 'CLT no Estado Novo', period: 'Marco trabalhista · 1943',
    change: 'A ditadura continua em vigor. A promulgação da CLT não altera o regime político.',
    work: 'A CLT consolida normas trabalhistas anteriores e acrescenta disposições. Muitos trabalhadores rurais e domésticos ficaram fora de seu alcance inicial.',
    question: 'O que a CLT representa nesse contexto?',
    options: ['O fim da censura', 'A consolidação de normas trabalhistas', 'A volta das eleições presidenciais'], correct: 1,
    feedback: 'Direitos trabalhistas e controle autoritário coexistiram durante o Estado Novo.',
  },
  {
    year: '1945', title: 'Redemocratização', period: 'Transição · 1945',
    change: 'Vargas é deposto em outubro. O Estado Novo termina e ocorrem eleições em dezembro, abrindo a transição democrática.',
    work: 'A CLT permanece em vigor. A Constituição de 1946 reorganiza a ordem constitucional no ano seguinte.',
    question: 'O que aconteceu com a CLT após o fim do Estado Novo?',
    options: ['Foi revogada imediatamente', 'Permaneceu em vigor', 'Foi criada em 1945'], correct: 1,
    feedback: 'A mudança de regime político não extinguiu a legislação trabalhista.',
  },
];

const styles = `
.vt{margin:20px 0;border:1px solid #72958466;border-radius:16px;padding:clamp(12px,2vw,22px);min-width:0}
.vt h4{font-size:18px;font-weight:700;margin:0 0 4px}
.vt .vt-rail{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin:16px 0;position:relative}
.humanities-lab .vt .vt-step{display:flex;flex-direction:column;gap:4px;align-items:flex-start;padding:10px 8px;border-radius:10px;min-width:0;position:relative;border:1px solid #78958b66}
.vt-step b{font-size:17px;line-height:1.2}
.vt-step span{font-size:11px;line-height:1.35}
.humanities-lab .vt .vt-step[aria-pressed=true]{background:#c5e6d9;color:#163e32;border-color:#42856d;box-shadow:inset 0 -3px #42856d}
.vt .vt-panel{background:#e3eee7;color:#19382e;border-radius:12px;padding:clamp(12px,2vw,20px);display:grid;grid-template-columns:minmax(115px,.8fr) minmax(0,1.7fr);gap:16px;align-items:center}
.vt .vt-panel svg{width:100%;display:block;max-height:170px}
.vt .vt-panel h5{font-size:20px;font-weight:700;margin:4px 0 8px}
.vt .vt-panel small{font-weight:700;font-size:12px}
.vt .vt-facts{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
.vt .vt-fact{border-top:2px solid #729584;padding-top:6px}
.vt .vt-fact b{font-size:12px;display:block}
.vt .vt-controls{display:flex;gap:8px;justify-content:space-between;align-items:center;margin:12px 0}
.vt .vt-quiz{border-top:1px solid #78958b66;padding-top:12px;margin-top:12px}
.vt .vt-options{display:grid;gap:6px;margin:10px 0}
@container(max-width:600px){.vt .vt-rail{grid-template-columns:repeat(3,minmax(0,1fr))}.vt .vt-panel,.vt .vt-facts{grid-template-columns:1fr}.vt .vt-panel svg{max-height:115px}}
@media(prefers-reduced-motion:no-preference){.vt .vt-panel{animation:vt-reveal .25s ease-out}@keyframes vt-reveal{from{opacity:.5;transform:translateY(3px)}to{opacity:1;transform:translateY(0)}}}
`;

function InstitutionIllustration({ index }: { index: number }) {
  return <svg viewBox="0 0 200 142" role="img" aria-label={['Ministério do Trabalho', 'Constituição e Assembleia', 'Congresso fechado', 'Documento da CLT', 'Urna eleitoral'][index]}>
    <rect x="4" y="4" width="192" height="134" rx="15" fill="#c8dfd2"/>
    {index === 3 ? <g>
      <path d="M63 20 H119 L140 41 V119 H63Z" fill="#f8f3df" stroke="#527b67" strokeWidth="2"/>
      <path d="M119 20 V41 H140" fill="#a8c7b4"/>
      <text x="101" y="65" textAnchor="middle" fill="#315e4d" fontSize="17" fontWeight="bold">CLT</text>
      {[77,86,95,104].map(y => <path key={y} d={`M75 ${y} H128`} stroke="#8aa794" strokeWidth="3"/>)}
    </g> : index === 4 ? <g stroke="#315e4d" strokeWidth="2">
      <path d="M49 72 L69 55 H135 L153 72 V115 H49Z" fill="#83ac96"/>
      <path d="M49 72 H153 M77 63 H124" fill="none"/>
      <path d="M84 25 L120 32 L113 59 L78 52Z" fill="#f8f3df"/>
      <path d="M66 90 H136" stroke="#527b67"/>
    </g> : <g>
      <path d="M28 53 L100 20 L172 53Z" fill="#527b67"/>
      <rect x="35" y="53" width="130" height="8" fill="#315e4d"/>
      <rect x="42" y="61" width="116" height="48" fill={index === 2 ? '#9a8060' : '#f2ead4'}/>
      {[46,72,98,124,150].map(x => <rect key={x} x={x} y="61" width="7" height="48" fill="#739782"/>)}
      <path d="M32 109 H168 V116 H32Z M25 116 H175 V123 H25Z" fill="#527b67"/>
      {index === 2 && <g stroke="#6d5037" strokeWidth="3"><path d="M42 72 H158 M42 87 H158 M42 101 H158"/></g>}
      {index === 1 && <path d="M85 76 L97 72 L100 76 L104 72 L116 76 V94 L104 90 L100 94 L97 90 L85 94Z" fill="#d9a05b" stroke="#84633e"/>}
    </g>}
  </svg>;
}

export default function VargasTimeline() {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const item = milestones[index];
  function select(next: number) { setIndex(next); setAnswer(null); }
  return <section className="vt" aria-label="Linha do tempo política e trabalhista">
    <style>{styles}</style>
    <h4>Compare as mudanças políticas e trabalhistas</h4>
    <p>O vídeo mostra a transformação urbana. Nesta linha do tempo, selecione um marco para comparar o regime político e os direitos trabalhistas.</p>
    <div className="vt-rail" aria-label="Marcos históricos">
      {milestones.map((m, i) => <button type="button" className="vt-step" key={m.year} aria-pressed={i === index} onClick={() => select(i)}>
        <b>{m.year}</b><span>{m.title}</span>
      </button>)}
    </div>
    <div className="vt-panel" key={item.year} aria-live="polite">
      <InstitutionIllustration index={index}/>
      <div>
        <small>{item.period}</small><h5>{item.title}</h5>
        <div className="vt-facts">
          <div className="vt-fact"><b>Regime e poder</b><p>{item.change}</p></div>
          <div className="vt-fact"><b>Trabalho e direitos</b><p>{item.work}</p></div>
        </div>
      </div>
    </div>
    <div className="vt-controls">
      <button type="button" disabled={index === 0} onClick={() => select(index-1)}>Anterior</button>
      <span>{index+1} de {milestones.length}</span>
      <button type="button" disabled={index === milestones.length-1} onClick={() => select(index+1)}>Próximo</button>
    </div>
    <div className="vt-quiz">
      <h4>Verifique sua leitura</h4><p>{item.question}</p>
      <div className="vt-options">{item.options.map((option,i) => <button type="button" key={option} aria-pressed={answer === i} onClick={() => setAnswer(i)}>{option}</button>)}</div>
      {answer !== null && <p className="hl-feedback" role="status"><strong>{answer === item.correct ? 'Correto. ' : 'Tente novamente. '}</strong>{answer === item.correct ? item.feedback : 'Compare o marco com as informações acima.'}</p>}
    </div>
  </section>;
}
