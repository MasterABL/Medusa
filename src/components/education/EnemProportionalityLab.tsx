'use client';
import {useEffect,useRef,useState} from 'react';
import {direct,inverse,scale,successive} from './proportionalityModel';
type Mode='direct'|'inverse'|'scale'|'percent';
const tabs:{id:Mode;label:string}[]=[{id:'direct',label:'Proporção direta'},{id:'inverse',label:'Proporção inversa'},{id:'scale',label:'Escalas'},{id:'percent',label:'Porcentagem'}];
const fmt=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2});
const money=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const mint='#8ce3c6',gold='#f1c58f',ink='#deede9',muted='#91ada8';
function Plot({mode,quantity,k,p1,p2}:{mode:Mode;quantity:number;k:number;p1:number;p2:number}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const el=ref.current;if(!el)return;const ctx=el.getContext('2d');if(!ctx)return;let frame=0;let disposed=false;
  const draw=()=>{if(disposed)return;const W=el.clientWidth,H=el.clientHeight;if(W<1||H<1)return;const ratio=Math.min(devicePixelRatio||1,2);el.width=W*ratio;el.height=H*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);
  const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#162e32');bg.addColorStop(1,'#091a20');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  const t=(s:string,x:number,y:number,color=ink,size=12,align:CanvasTextAlign='left')=>{ctx.fillStyle=color;ctx.font=`600 ${size}px system-ui`;ctx.textAlign=align;ctx.fillText(s,x,y)};
  const line=(x:number,y:number,x2:number,y2:number,color:string,width=1)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()};
  const round=(x:number,y:number,w:number,h:number,r:number,color:string)=>{ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()};
  if(mode==='direct'||mode==='inverse'){
   const left=50,right=W-20,top=58,bottom=H-48, ymax=mode==='direct'?120:24;
   const X=(v:number)=>left+(v/10)*(right-left),Y=(v:number)=>bottom-v/ymax*(bottom-top);
   t(mode==='direct'?'Custo total × quantidade':'Tempo × pessoas',20,27,ink,14);
   for(let n=0;n<=4;n++){const v=Math.round(ymax*n/4);line(left,Y(v),right,Y(v),'#ffffff19');t(fmt.format(v),left-9,Y(v)+4,muted,11,'right')}
   for(let n=0;n<=10;n+=2){line(X(n),top,X(n),bottom,'#ffffff10');t(String(n),X(n),bottom+19,muted,11,'center')}
   line(left,top,left,bottom,'#75928d');line(left,bottom,right,bottom,'#75928d');t(mode==='direct'?'unidades':'pessoas',right,bottom+35,muted,11,'right');
   t(mode==='direct'?'R$':'horas',left,top-12,muted,11);
   ctx.beginPath();for(let n=mode==='direct'?0:1;n<=10.001;n+=.05){const x=X(n),y=Y(mode==='direct'?direct(n):inverse(n));if(n===(mode==='direct'?0:1))ctx.moveTo(x,y);else ctx.lineTo(x,y)}
   ctx.strokeStyle=mint;ctx.lineWidth=3;ctx.stroke();const v=mode==='direct'?direct(quantity):inverse(quantity),x=X(quantity),y=Y(v);
   ctx.save();ctx.setLineDash([4,4]);line(x,y,x,bottom,gold);line(left,y,x,y,gold);ctx.restore();ctx.fillStyle=gold;ctx.shadowBlur=14;ctx.shadowColor=gold;ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
   t(fmt.format(v)+(mode==='direct'?' R$':' h'),Math.min(right-3,Math.max(left+35,x)),Math.max(top-10,y-15),gold,12,'center');
  }else if(mode==='scale'){
   t('O mesmo objeto em duas escalas',20,27,ink,14);
   const unit=Math.max(22,Math.min(55,(W-75)/(k+2), (H-100)/(k+1)));const y=H*.54;
   const square=(cx:number,n:number,color:string)=>{const a=unit*n,x=cx-a/2,yy=y-a/2;round(x,yy,a,a,4,color+'25');for(let j=0;j<=n;j++){line(x+j*unit,yy,x+j*unit,yy+a,color+'75');line(x,yy+j*unit,x+a,yy+j*unit,color+'75')}t(`${n} × ${n}`,cx,yy+a+23,color,12,'center')};
   square(W*.24,1,muted);square(W*.72,k,mint);t('ORIGINAL',W*.24,54,muted,11,'center');t('AMPLIADO',W*.72,54,mint,11,'center');t(`Cada lado × ${k} · área × ${k*k} · volume × ${k*k*k}`,W/2,H-15,ink,W<380?11:13,'center');
  }else{
   t('Variação sobre uma nova base',20,27,ink,14);const d=successive(100,p1,p2),vals=[d.start,d.middle,d.end],labels=['Inicial','Após 1ª mudança','Após 2ª mudança'],max=Math.max(...vals,1)*1.2,base=H-52,bar=Math.min(75,W/5.8);
   vals.forEach((v,i)=>{let x=(i+.5)*W/3-bar/2,h=(base-74)*v/max;round(x,base-h,bar,h,5,i===0?'#507676':i===1?'#cba97a':mint);t(money.format(v),x+bar/2,base-h-12,ink,12,'center');t(labels[i],x+bar/2,base+20,muted,W<400?10:12,'center')});
   line(16,base,W-16,base,'#ffffff42');
  }
 };
 const resize=new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)});resize.observe(el);draw();return()=>{disposed=true;resize.disconnect();cancelAnimationFrame(frame)};
 },[mode,quantity,k,p1,p2]);
 return <canvas ref={ref} role="img" aria-label={mode==='direct'?'Gráfico de custo proporcional à quantidade':mode==='inverse'?'Gráfico de tempo inversamente proporcional ao número de pessoas':mode==='scale'?'Quadrados em diferentes escalas':'Gráfico das três etapas da porcentagem'} style={{width:'100%',height:'100%',display:'block'}}/>;
}
export default function EnemProportionalityLab(){
 const [mode,M]=useState<Mode>('direct'),[quantity,Q]=useState(4),[k,K]=useState(2),[p1,P1]=useState(20),[p2,P2]=useState(-20),[answer,A]=useState<number|null>(null);
 const d=successive(100,p1,p2),s=scale(k);
 const content={direct:{title:'Quanto custa a compra?',description:'Cada unidade custa R$ 12. Ao dobrar a quantidade, o custo dobra: a razão custo ÷ quantidade permanece R$ 12.',values:[['Unidades',String(quantity)],['Custo total',money.format(direct(quantity))],['Preço unitário',money.format(12)]],question:'Se comprar 8 unidades em vez de 4, o custo será…',options:['Metade','O dobro','Quatro vezes maior'],correct:1,why:'O preço por unidade é constante. 8 ÷ 4 = 2.'},inverse:{title:'Dividindo uma tarefa',description:'A tarefa exige 24 pessoas-hora. Com produtividade igual e trabalho perfeitamente divisível, mais pessoas significam menos horas.',values:[['Pessoas',String(quantity)],['Tempo',fmt.format(inverse(quantity))+' h'],['Trabalho total','24 pessoas-hora']],question:'Ao dobrar a equipe, mantendo o trabalho fixo, o tempo será…',options:['Metade','Igual','O dobro'],correct:0,why:'O produto pessoas × horas permanece 24.'},scale:{title:'De uma dimensão para três',description:'Se o lado é multiplicado por k, a área é multiplicada por k² e o volume por k³. O desenho compara áreas; o volume é calculado para um cubo.',values:[['Comprimento','× '+s.length],['Área','× '+s.area],['Volume','× '+s.volume]],question:'Se a escala linear triplica, o volume de um cubo torna-se…',options:['3 vezes','9 vezes','27 vezes'],correct:2,why:'A escala afeta comprimento, largura e altura: 3³ = 27.'},percent:{title:'Descontos e aumentos sucessivos',description:'Cada percentual se aplica ao valor imediatamente anterior. +20% e −20% não se cancelam: 100 × 1,2 × 0,8 = 96.',values:[['Inicial',money.format(d.start)],['Intermediário',money.format(d.middle)],['Final',money.format(d.end)],['Variação total',fmt.format(d.net)+'%']],question:'Um valor sobe 20% e cai 20%. Resultado relativo ao inicial?',options:['−4%','0%','+4%'],correct:0,why:'Os fatores de multiplicação são 1,2 × 0,8 = 0,96.'}}[mode];
 const range=(label:string,val:number,onChange:(n:number)=>void,min:number,max:number,unit='')=><label className="prop-range"><span>{label}<b>{fmt.format(val)}{unit}</b></span><input type="range" aria-label={label} min={min} max={max} step={1} value={val} onChange={e=>onChange(+e.target.value)}/></label>;
 return <section aria-label="Laboratório de proporcionalidade" className="prop-lab">
 <style>{`.prop-lab{container-type:inline-size;background:transparent;color:inherit;border:1px solid #81938e35;border-radius:20px;padding:clamp(12px,2.3vw,24px);min-width:0}.prop-tabs{display:flex;gap:5px;flex-wrap:wrap;margin:12px 0 16px}.prop-tabs button,.prop-reset,.prop-answers button{border:1px solid #81938e55;padding:8px 12px;border-radius:999px;font:inherit;font-size:12px;cursor:pointer}.prop-tabs button[aria-pressed=true]{background:#194c43;color:#fff;border-color:#194c43}.prop-main{display:grid;grid-template-columns:minmax(0,1fr);gap:15px}.prop-stage{height:clamp(255px,39vw,370px);border-radius:14px;overflow:hidden;min-width:0}.prop-controls{min-width:0;display:flex;flex-direction:column;gap:14px}.prop-range{display:flex;flex-direction:column;gap:6px;font-size:13px}.prop-range span{display:flex;justify-content:space-between;gap:8px}.prop-range input{width:100%;accent-color:#28866e}.prop-values{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.prop-values div{border-bottom:1px solid #81938e55;padding-bottom:8px}.prop-values small{display:block;font-size:11px;opacity:.78}.prop-values b{font-size:19px;font-variant-numeric:tabular-nums}.prop-answers{display:flex;flex-wrap:wrap;gap:7px}.prop-answers button[aria-pressed=true]{border:2px solid #37876d}.prop-lab h3{font-size:18px;font-weight:700;margin:0}.prop-lab h4{font-size:14px;font-weight:700;margin:0}.prop-lab p{font-size:13px;line-height:1.5;margin:.3em 0}.prop-lab button:focus-visible,.prop-lab input:focus-visible{outline:2px solid #28866e;outline-offset:3px}.prop-bottom{border-top:1px solid #81938e55;padding-top:14px;margin-top:18px}@container(min-width:700px){.prop-main{grid-template-columns:minmax(0,1fr) minmax(205px,31%);align-items:start}}`}</style>
 <h3>Proporcionalidade interativa</h3>
 <div className="my-4 grid gap-3 sm:grid-cols-2">
   <section className="rounded-xl border border-emerald-700/15 bg-emerald-50 p-3 text-emerald-950 dark:bg-emerald-950/50 dark:text-emerald-50">
     <h4>Compra · preço por unidade fixo</h4>
     <p className="font-semibold tabular-nums">4 unidades → R$ 48<br />8 unidades → R$ 96</p>
     <p>A quantidade dobrou e o preço unitário continua R$ 12. Multiplique o custo por 2.</p>
   </section>
   <section className="rounded-xl border border-sky-700/15 bg-sky-50 p-3 text-sky-950 dark:bg-sky-950/50 dark:text-sky-50">
     <h4>Equipe · mesma tarefa</h4>
     <p className="font-semibold tabular-nums">4 pessoas → 6 horas<br />8 pessoas → 3 horas</p>
     <p>A equipe dobrou e o trabalho continua sendo 24 pessoas-hora. Divida o tempo por 2.</p>
   </section>
 </div>
 <div className="prop-tabs" role="group" aria-label="Experimentos">{tabs.map(t=><button key={t.id} aria-pressed={mode===t.id} onClick={()=>{M(t.id);A(null)}}>{t.label}</button>)}</div>
 <div className="prop-main"><div className="prop-stage"><Plot mode={mode} quantity={quantity} k={k} p1={p1} p2={p2}/></div><div className="prop-controls"><div><h4>{content.title}</h4><p>{content.description}</p></div>
 {(mode==='direct'||mode==='inverse')&&range(mode==='direct'?'Quantidade':'Pessoas',quantity,Q,1,10)}
 {mode==='scale'&&range('Fator de escala',k,K,1,5)}
 {mode==='percent'&&<>{range('Primeira alteração',p1,P1,-50,50,'%')}{range('Segunda alteração',p2,P2,-50,50,'%')}</>}
 <div className="prop-values" aria-live="polite">{content.values.map(([a,b])=><div key={a}><small>{a}</small><b>{b}</b></div>)}</div>
 <button className="prop-reset" onClick={()=>{Q(4);K(2);P1(20);P2(-20);A(null)}}>Restaurar valores</button></div></div>
 <div className="prop-bottom"><h4>{content.question}</h4><div className="prop-answers" style={{marginTop:8}}>{content.options.map((v,i)=><button key={v} aria-pressed={answer===i} onClick={()=>A(i)}>{v}</button>)}</div>{answer!==null&&<p role="status">{answer===content.correct?'Correto. ':'Ainda não. '}{content.why}</p>}</div>
 </section>
}
