import { describe,it,expect } from 'vitest';
import { assessTopic,selectPractice,targetMix,proposeMissedSession,summarizeLearning,resolveEnemTopic,type Evidence } from './learningV2';
import { diagnosticItems,nextDiagnosticItem,diagnosticResult } from './englishDiagnosticV2';
import { ENEM_EXPANSION_LESSONS,ENEM_EXPANSION_MODULES } from '../../components/education/lessons/enemExpansionLessons';
import { ENEM_REAL_LESSONS } from '../../components/education/lessons/enemRealLessons';
const evidence=(i:number,correct=true,kind:Evidence['kind']='practice',dateIso='2027-01-22'):Evidence=>({id:String(i),moduleId:'m',track:'vestibular',topic:'Física',correct,kind,dateIso,difficulty:1});
describe('Learning OS v2',()=>{
 it('never invents mastery without evidence or treats duplicate events as new evidence',()=>{
  expect(assessTopic([],'Física').accuracy).toBeNull();
  expect(assessTopic([evidence(1),evidence(1)],'Física').attempts).toBe(1);
  expect(assessTopic([1,2,3,4,5].map(i=>evidence(i)),'Física').mastery).not.toBe('dominio');
 });
 it('requires successful recall on separate days for mastery and lowers difficulty after errors',()=>{
  const h=[evidence(1),evidence(2),evidence(3),evidence(4,true,'recall','2027-01-23'),evidence(5,true,'recall','2027-01-24')];
  expect(assessTopic(h,'Física').mastery).toBe('dominio');
  expect(assessTopic([...h,evidence(6,false,'recall','2027-01-25')],'Física').mastery).not.toBe('dominio');
 });
 it('prioritizes errors, avoids repeated questions, leaves difficulty at evidenced level',()=>{
  const bank=[{id:'easy',topic:'Física',difficulty:1 as const},{id:'hard',topic:'Física',difficulty:3 as const},{id:'other',topic:'Matemática',difficulty:1 as const}];
  expect(selectPractice(bank,[evidence(1,false)],1)[0].id).toBe('easy');
  expect(selectPractice(bank,[evidence(1,false)],3,['easy']).map(x=>x.id)).not.toContain('easy');
 });
 it('preserves approved mix and does not schedule English before 21 Jan or on Sunday',()=>{
  expect(targetMix('2027-01-20')).toEqual({faculdade:70,vestibular:30,ingles:0});
  expect(targetMix('2027-01-21')).toEqual({faculdade:50,vestibular:30,ingles:20});
  const w={startMinute:960,endMinute:1080,workday:true,alreadyPlannedMinutes:60,alreadyPlannedBlocks:1};
  expect(proposeMissedSession('ingles',60,[{...w,dateIso:'2027-01-20'},{...w,dateIso:'2027-01-24'},{...w,dateIso:'2027-01-25'}],'2027-01-20')).toMatchObject({dateIso:'2027-01-25',minutes:30,remainingMinutes:30});
 });
 it('reports absent measured time as unknown, not fake zero',()=>{
  expect(summarizeLearning([{id:'a',track:'faculdade',dateIso:'2027-01-22',plannedMinutes:60,actualMinutes:null,status:'missed'}],'2027-01-22','2027-01-23').faculdade).toMatchObject({plannedMinutes:60,actualMinutes:null,missed:1});
 });
 it('keeps exact ENEM mappings and marks unavailable topics',()=>{
  expect(resolveEnemTopic('fis',2)).toBe('enem-mod-ondulatoria');
  expect(resolveEnemTopic('fis',0)).toBe('enem-v2-eletrodinamica');
  expect(resolveEnemTopic('qui',1)).toBe('enem-v2-estequiometria');
  expect(resolveEnemTopic('bio',1)).toBe('enem-v2-fisiologia');
  expect(resolveEnemTopic('bio',4)).toBe('enem-v2-imunologia');
  expect(resolveEnemTopic('qui',4)).toBe('enem-v2-interacoes');
  expect(resolveEnemTopic('hist',0)).toBe('enem-v2-era-vargas');
  expect(resolveEnemTopic('geo',0)).toBe('enem-v2-urbanizacao');
  expect(resolveEnemTopic('fil',0)).toBe('enem-v2-contratualismo');
  expect(resolveEnemTopic('unknown',0)).toBeNull();
 });
 it('adds seventeen valid modules with three explained original questions each and unique IDs',()=>{
  expect(ENEM_EXPANSION_MODULES).toHaveLength(17);
  for(const m of ENEM_EXPANSION_MODULES){const l=ENEM_EXPANSION_LESSONS[m.id];expect(l).toBeTruthy();expect(ENEM_REAL_LESSONS[m.id]).toBeUndefined();expect(l.writtenLesson.blocks).toHaveLength(5);expect(l.exercises).toHaveLength(3);for(const q of l.exercises){expect(new Set(q.options.map(o=>o.id)).size).toBe(4);expect(q.options.filter(o=>o.id===q.correctOptionId)).toHaveLength(1);expect(q.explanation.length).toBeGreaterThan(10);}}
 });
 it('advances English diagnostic only on actual answers and does not claim speaking/writing grade',()=>{
  const a:Record<string,number>={};expect(diagnosticResult(a).suggested).toBeNull();
  for(const q of diagnosticItems.filter(q=>q.level==='A1'))a[q.id]=q.correct;
  expect(nextDiagnosticItem(a)?.level).toBe('A2');
  for(const q of diagnosticItems.filter(q=>q.level==='A2'))a[q.id]=(q.correct+1)%3;
  expect(nextDiagnosticItem(a)).toBeNull();expect(diagnosticResult(a)).toMatchObject({suggested:'A1',productiveSkills:'pending',complete:true});
 });
});
