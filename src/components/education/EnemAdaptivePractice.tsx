'use client';
import React,{useState} from 'react';
import { ENEM_EXPANSION_LESSONS } from './lessons/enemExpansionLessons';
import { assessTopic,selectPractice,type Evidence } from '@/lib/education/learningV2';
import { getTodayBrtIso } from '@/lib/dateBrt';
const bank=Object.values(ENEM_EXPANSION_LESSONS).flatMap(l=>l.exercises.map(q=>({
 id:l.moduleId+'-'+q.id,moduleId:l.moduleId,topic:l.topic,difficulty:1 as const,question:q
})));
export function EnemAdaptivePractice(){
 const [history,setHistory]=useState<Evidence[]>([]);
 const [activeId,setActiveId]=useState<string|null>(null);
 const [chosen,setChosen]=useState<string|null>(null);
 const [started,setStarted]=useState(false);
 const current=bank.find(q=>q.id===activeId);
 const next=()=>{const available=selectPractice(bank,history,1,history.map(x=>x.id))[0];setActiveId(available?.id??null);setChosen(null);setStarted(true);};
 const topics=Array.from(new Set(history.map(x=>x.topic)));
 return <section id="enem-adaptive-practice" className="rounded-2xl border border-border/70 bg-surface p-4 sm:p-5 space-y-3">
  <div><h3 className="font-semibold text-text-primary">Prática adaptativa</h3><p className="text-sm text-text-secondary">Questões autorais. A próxima pergunta prioriza as lacunas observadas nesta sessão.</p></div>
  {!started?<button type="button" onClick={next} className="rounded-lg bg-medusa-primary text-[#1C2420] px-4 py-2 text-sm font-semibold">Começar prática</button>:current?<div className="space-y-3">
   <p className="text-xs text-text-muted">{current.topic} · {history.length}/{bank.length} respondidas</p>
   <p className="text-sm font-medium">{current.question.question}</p>
   <div className="grid gap-2">{current.question.options.map(o=><button type="button" key={o.id} disabled={chosen!==null} className={'rounded-lg border p-2 text-left text-sm '+(chosen&&o.id===current.question.correctOptionId?'border-[#94DFC8] bg-[#94DFC8]/15':chosen===o.id?'border-[#F0A8B0] bg-[#F0A8B0]/15':'border-border hover:bg-surface-secondary')} onClick={()=>{
    if(chosen!==null)return;
    setChosen(o.id);setHistory(h=>[...h,{id:current.id,moduleId:current.moduleId,track:'vestibular',topic:current.topic,correct:o.id===current.question.correctOptionId,difficulty:current.difficulty,dateIso:getTodayBrtIso(),kind:'practice'}]);
   }}>{o.letter}. {o.text}</button>)}</div>
   {chosen!==null&&<div role="status" className="space-y-2"><p className="font-semibold text-sm">{chosen===current.question.correctOptionId?'Resposta correta':'Vamos revisar'}</p><p className="text-sm">{current.question.explanation}</p><button type="button" onClick={next} className="rounded-lg border border-border px-3 py-2 text-sm">Próxima questão</button></div>}
  </div>:<p className="text-sm">Você respondeu todas as questões desta bateria.</p>}
  {topics.length>0&&<div className="space-y-1 border-t border-border pt-3"><p className="font-medium text-sm">Pontos para revisar nesta sessão</p>{topics.map(topic=>{const s=assessTopic(history,topic);return <p key={topic} className="flex justify-between gap-2 text-xs"><span>{topic}</span><span className="shrink-0">{Math.round((s.accuracy??0)*100)}% · {s.attempts} respostas</span></p>;})}<p className="text-xs text-text-muted">Os resultados desta bateria ainda não alteram seu progresso salvo nem o nível de domínio.</p></div>}
 </section>;
}
