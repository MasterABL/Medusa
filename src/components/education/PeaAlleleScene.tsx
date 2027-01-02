'use client';
import EnemModelViewer from './EnemModelViewer';
export const peaStages=[
 {label:'Plantação',title:'Da planta à semente',detail:'As plantas de ervilha produzem flores e depois frutos (vagens). Cada semente contém um embrião. A cor que Mendel observou neste exemplo é a dos cotilédones da semente madura.',asset:'field',view:'angle'},
 {label:'Vagem',title:'Uma semente, um novo indivíduo',detail:'A vagem aberta revela sementes. A semente central representa o genótipo que você selecionou; amarelo para AA/Aa, verde para aa. A cor das demais sementes é apenas ilustrativa.',asset:'pod',view:'top'},
 {label:'Célula',title:'O DNA fica no núcleo',detail:'Corte esquemático de uma célula vegetal da semente: parede celular, citoplasma, núcleo e organelas de reserva. Os trechos do DNA estão no núcleo. O modelo não está em escala.',asset:'cell',view:'top'},
 {label:'Alelo',title:'Duas versões do mesmo gene',detail:'Os dois trechos representam a mesma posição em moléculas de DNA de cromossomos homólogos. A cor destaca o alelo selecionado; as cores não são reais nem representam a sequência exata de bases.',asset:'alleles',view:'front'}
] as const;
export default function PeaAlleleScene({stage,genotype}:{stage:number;genotype:string}){
 const item=peaStages[Math.max(0,Math.min(3,stage))];return <div className="relative"><EnemModelViewer asset={'/lessons/enem-genetics-'+item.asset+'-rebuilt.glb.gz'} label={item.label} view={item.view} genotype={genotype}/>{stage===3&&<div className="pointer-events-none absolute inset-x-[26%] bottom-[58px] flex justify-around text-lg font-bold text-white">{Array.from(genotype).map((a,i)=><span key={i} className="rounded-md bg-black/65 px-3 py-1">{a}</span>)}</div>}</div>;
}
