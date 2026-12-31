/** Pure policy functions. Callers own storage, approval and actual event writes. */
export type Track = 'faculdade' | 'vestibular' | 'ingles';
export type Evidence = { id:string; moduleId:string; track:Track; topic:string; correct:boolean; difficulty:1|2|3; dateIso:string; kind:'practice'|'recall' };
export type Mastery = 'sem-evidencia'|'em-aprendizagem'|'em-consolidacao'|'dominio';
export function uniqueEvidence(input:readonly Evidence[]) {
 return Array.from(new Map(input.map(x=>[x.id,x])).values()).sort((a,b)=>a.dateIso.localeCompare(b.dateIso));
}
export function assessTopic(input:readonly Evidence[],topic:string, moduleId?:string) {
 const evidence=uniqueEvidence(input.filter(x=>x.topic===topic && (!moduleId || x.moduleId===moduleId)));
 const recent=evidence.slice(-8), correct=recent.filter(x=>x.correct).length;
 const accuracy=recent.length?correct/recent.length:null;
 const recall=recent.filter(x=>x.kind==='recall');
 const recallDays=new Set(recall.filter(x=>x.correct).map(x=>x.dateIso));
 const mastery:Mastery=!recent.length?'sem-evidencia':recent.length>=5 && accuracy!>=.8 && recallDays.size>=2 && recall.slice(-1)[0]?.correct?'dominio':recent.length>=3 && accuracy!>=.6?'em-consolidacao':'em-aprendizagem';
 const difficulty:1|2|3=mastery==='dominio'?3:mastery==='em-consolidacao'?2:1;
 return {attempts:recent.length,accuracy,mastery,difficulty,recallDays:recallDays.size};
}
export function selectPractice<T extends {id:string;topic:string;difficulty:1|2|3;moduleId?:string}>(bank:readonly T[], history:readonly Evidence[], count:number, excludedIds:readonly string[]=[]):T[] {
 const excluded=new Set(excludedIds);
 const seen=new Set<string>();
 return bank.filter(q=>!excluded.has(q.id)&&!seen.has(q.id)&&(seen.add(q.id),true))
 .map(q=>{const s=assessTopic(history,q.topic,q.moduleId);return {q,score:(s.accuracy===null?0.8:1-s.accuracy)*10-Math.abs(q.difficulty-s.difficulty)};})
 .sort((a,b)=>b.score-a.score||a.q.id.localeCompare(b.q.id)).slice(0,Math.max(0,Math.floor(count))).map(x=>x.q);
}
export function targetMix(dateIso:string):Record<Track,number>{
 return dateIso<'2027-01-21'?{faculdade:70,vestibular:30,ingles:0}:{faculdade:50,vestibular:30,ingles:20};
}
export type MeasuredSession={id:string;track:Track;dateIso:string;plannedMinutes:number;actualMinutes:number|null;status:'planned'|'completed'|'missed'};
export function summarizeLearning(sessions:readonly MeasuredSession[],from:string,to:string) {
 const rows=Array.from(new Map(sessions.filter(x=>x.dateIso>=from&&x.dateIso<=to).map(x=>[x.id,x])).values());
 return Object.fromEntries((['faculdade','vestibular','ingles'] as const).map(track=>{
  const scoped=rows.filter(x=>x.track===track), measured=scoped.filter(x=>x.actualMinutes!==null&&Number.isFinite(x.actualMinutes)&&x.actualMinutes>=0);
  return [track,{plannedMinutes:scoped.reduce((sum,x)=>sum+Math.max(0,x.plannedMinutes),0),actualMinutes:measured.length?measured.reduce((sum,x)=>sum+x.actualMinutes!,0):null,completed:scoped.filter(x=>x.status==='completed').length,missed:scoped.filter(x=>x.status==='missed').length}];
 }));
}
export type StudyWindow={dateIso:string;startMinute:number;endMinute:number;workday:boolean;alreadyPlannedMinutes:number;alreadyPlannedBlocks:number};
export function proposeMissedSession(track:Track,minutes:number,windows:readonly StudyWindow[],startDate:string){
 if(!Number.isFinite(minutes)||minutes<=0) return null;
 for(const w of [...windows].sort((a,b)=>a.dateIso.localeCompare(b.dateIso)||a.startMinute-b.startMinute)){
  if(w.dateIso<startDate || w.dateIso==='2027-01-01' || new Date(w.dateIso+'T12:00:00Z').getUTCDay()===0 || (track==='ingles'&&w.dateIso<'2027-01-21') || w.alreadyPlannedBlocks>=2) continue;
  const cap=w.workday?90:180;
  const duration=Math.min(60,Math.floor(minutes),cap-w.alreadyPlannedMinutes,w.endMinute-w.startMinute);
  if(duration<Math.min(30,minutes)) continue;
  return {track,dateIso:w.dateIso,startMinute:w.startMinute,endMinute:w.startMinute+duration,minutes:duration,remainingMinutes:minutes-duration};
 }
 return null;
}
export const ENEM_TOPIC_MODULES:Record<string,readonly (string|null)[]>={
 mat:['enem-mod-1','enem-mod-2','enem-v2-geometria-plana',null,'enem-v2-funcoes'],
 bio:['enem-v2-ecologia','enem-v2-fisiologia','enem-v2-genetica','enem-v2-citologia','enem-v2-imunologia'],
 fis:['enem-v2-eletrodinamica','enem-v2-mecanica','enem-mod-ondulatoria',null,null],
 qui:['enem-v2-organica','enem-v2-estequiometria','enem-v2-solucoes','enem-v2-termoquimica','enem-v2-interacoes'],
 ling:['enem-mod-3','enem-mod-3','enem-mod-3',null,null],
 hist:['enem-v2-era-vargas',null,null,null,null],
 geo:['enem-v2-urbanizacao',null,null,null,null],
 fil:['enem-v2-contratualismo',null,null,null,null],
 red:['enem-mod-6','enem-mod-6','enem-mod-6','enem-mod-6','enem-mod-6'],
};
export function resolveEnemTopic(subject:string,index:number){return ENEM_TOPIC_MODULES[subject]?.[index]??null;}
