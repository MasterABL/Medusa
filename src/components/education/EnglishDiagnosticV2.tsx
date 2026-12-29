'use client';
import React,{useState} from 'react';
import { getTodayBrtIso } from '@/lib/dateBrt';
import { diagnosticResult,nextDiagnosticItem,skillLabels } from '@/lib/education/englishDiagnosticV2';

export function EnglishDiagnosticV2(){
 const [started,setStarted]=useState(false);
 const [answers,setAnswers]=useState<Record<string,number>>({});
 const [listened,setListened]=useState(false);
 const [audioError,setAudioError]=useState('');
 const [writing,setWriting]=useState('');
 const [speaking,setSpeaking]=useState('');
 const [ready,setReady]=useState(false);
 const item=nextDiagnosticItem(answers), result=diagnosticResult(answers);
 const unlocked=getTodayBrtIso()>='2027-01-21';
 function playAudio(){
  if(!item?.audio)return;
  if(typeof window==='undefined'||!('speechSynthesis' in window)){setAudioError('Áudio indisponível neste navegador. Tente outro dispositivo.');return;}
  window.speechSynthesis.cancel();
  const utterance=new SpeechSynthesisUtterance(item.audio);utterance.lang='en-US';utterance.rate=.9;
  utterance.onend=()=>setListened(true);utterance.onerror=()=>setAudioError('Não foi possível reproduzir o áudio.');
  window.speechSynthesis.speak(utterance);
 }
 function reset(){setAnswers({});setListened(false);setWriting('');setSpeaking('');setReady(false);setAudioError('');}
 return <section id="english-diagnostic-v2" className="rounded-2xl border border-border/70 bg-surface p-4 sm:p-5 space-y-3">
  <div><h3 className="font-semibold text-text-primary">Diagnóstico de inglês</h3><p className="text-sm text-text-secondary">Gramática, vocabulário, leitura, escuta, fala e escrita. Comece pelo seu nível real.</p></div>
  {!unlocked?<p className="text-sm text-text-muted">Disponível a partir de 21/01/2027. O diagnóstico não altera seu cronograma antecipadamente.</p>:!started?<button type="button" className="rounded-lg bg-medusa-primary text-[#1C2420] px-4 py-2 text-sm font-semibold" onClick={()=>setStarted(true)}>Iniciar diagnóstico</button>:item?<div className="space-y-3">
   <p className="text-xs text-text-muted">{skillLabels[item.skill]} · Etapa {item.level} · {Object.keys(answers).length} respostas</p>
   <p className="text-sm font-medium">{item.prompt}</p>
   {item.audio&&<><button type="button" className="rounded-lg border border-border px-3 py-2 text-sm" onClick={playAudio}>Ouvir em inglês</button>{audioError&&<p role="alert" className="text-sm">{audioError}</p>}</>}
   <div className="grid gap-2">{item.choices.map((choice,i)=><button key={choice} type="button" disabled={!!item.audio&&!listened} className="text-left rounded-lg border border-border py-2 px-3 text-sm hover:bg-surface-secondary disabled:opacity-50" onClick={()=>{setAnswers(a=>({...a,[item.id]:i}));setListened(false);setAudioError('');}}>{choice}</button>)}</div>
  </div>:<div className="space-y-3" aria-live="polite">
   <p className="font-medium">Resultado preliminar: {result.suggested?result.suggested+' (quatro competências objetivas)':'base inicial a revisar'}</p>
   <div className="grid grid-cols-2 gap-2">{Object.entries(result.scores).map(([skill,score])=><div key={skill} className="rounded-lg border border-border p-2 text-sm">{skillLabels[skill as keyof typeof skillLabels]}: {score.correct}/{score.total}</div>)}</div>
   <p className="text-xs text-text-muted">Não é certificação de nível. Fala e escrita precisam de avaliação contextual; não serão avaliadas pela quantidade de palavras.</p>
   <label className="block text-sm">Escrita: escreva uma mensagem em inglês avisando um colega sobre uma nota fiscal que precisa de correção.
    <textarea className="block w-full rounded-lg border border-border bg-surface p-2 mt-1" rows={3} value={writing} onChange={e=>{setWriting(e.target.value);setReady(false);}}/></label>
   <label className="block text-sm">Fala: diga em voz alta como foi seu dia de trabalho e como resolveu um problema. Anote o que conseguiu explicar e onde travou.
    <textarea className="block w-full rounded-lg border border-border bg-surface p-2 mt-1" rows={3} value={speaking} onChange={e=>{setSpeaking(e.target.value);setReady(false);}}/></label>
   <button type="button" disabled={!writing.trim()||!speaking.trim()} className="rounded-lg border border-border px-3 py-2 text-sm disabled:opacity-50" onClick={()=>setReady(true)}>Preparar respostas para revisão</button>
   {ready&&<p role="status" className="text-sm">Respostas preparadas nesta sessão. Copie-as para o Tutor; avaliação e persistência ainda pendentes.</p>}
   <button type="button" onClick={reset} className="block text-sm underline">Refazer diagnóstico</button>
  </div>}
 </section>;
}
