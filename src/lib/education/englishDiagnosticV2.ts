// Original, low-stakes placement items; not an official CEFR exam.
export type Skill = 'grammar'|'vocabulary'|'reading'|'listening'|'speaking'|'writing';
export type Level = 'A1'|'A2'|'B1'|'B2';
export type DiagnosticItem={id:string;skill:Exclude<Skill,'speaking'|'writing'>;level:Level;prompt:string;choices:string[];correct:number;audio?:string};
export const diagnosticItems:DiagnosticItem[]=[
 {id:'g-a1',skill:'grammar',level:'A1',prompt:'She ___ at a factory.',choices:['works','work','working'],correct:0},
 {id:'v-a1',skill:'vocabulary',level:'A1',prompt:'What does "receipt" mean in a shop?',choices:['uma janela','um comprovante','uma cadeira'],correct:1},
 {id:'r-a1',skill:'reading',level:'A1',prompt:'"The office opens at eight and closes at five." When does it close?',choices:['8 pm','8 am','5 pm'],correct:2},
 {id:'l-a1',skill:'listening',level:'A1',prompt:'Ouça e escolha o horário mencionado.',audio:'The bus leaves at half past two.',choices:['2:30','2:00','3:30'],correct:0},
 {id:'g-a2',skill:'grammar',level:'A2',prompt:'Yesterday I ___ the invoice to my manager.',choices:['send','sent','have send'],correct:1},
 {id:'v-a2',skill:'vocabulary',level:'A2',prompt:'"Could you check the amount?" Which action is requested?',choices:['Change the address','Pay immediately','Verify the value'],correct:2},
 {id:'r-a2',skill:'reading',level:'A2',prompt:'"Please send the report by Friday. If it is not ready, contact me on Thursday." What should you do if it will be late?',choices:['Contact the sender on Thursday','Wait until Monday','Send nothing'],correct:0},
 {id:'l-a2',skill:'listening',level:'A2',prompt:'Ouça. Por que a reunião mudou?',audio:'We moved the meeting to Thursday because the manager is away on Wednesday.',choices:['The room is too small','The manager is away','The report is finished'],correct:1},
 {id:'g-b1',skill:'grammar',level:'B1',prompt:'I ___ this software since January.',choices:['use','used yesterday','have used'],correct:2},
 {id:'v-b1',skill:'vocabulary',level:'B1',prompt:'"We need to follow up on the missing invoice." Follow up means:',choices:['Check progress or contact again','Throw it away','Create a duplicate'],correct:0},
 {id:'r-b1',skill:'reading',level:'B1',prompt:'"Although sales increased, costs rose faster, so the profit margin fell." What explains the fall?',choices:['Sales stopped','Costs grew more quickly than sales','Prices never changed'],correct:1},
 {id:'l-b1',skill:'listening',level:'B1',prompt:'Ouça e identifique a condição para entrega.',audio:'The supplier can deliver on Monday provided that we confirm the order by Friday.',choices:['Pay on Monday','Cancel the order','Confirm by Friday'],correct:2},
 {id:'g-b2',skill:'grammar',level:'B2',prompt:'If we had checked the document earlier, we ___ the error.',choices:['would have avoided','will avoid','would avoid yesterday'],correct:0},
 {id:'v-b2',skill:'vocabulary',level:'B2',prompt:'"The evidence is inconclusive." What is implied?',choices:['The evidence proves the claim','The evidence does not settle the question','The evidence was deleted'],correct:1},
 {id:'r-b2',skill:'reading',level:'B2',prompt:'"The proposal could reduce costs, yet its benefits depend on reliable implementation." Which conclusion is warranted?',choices:['Savings are guaranteed','The proposal must be rejected','Savings are possible but conditional'],correct:2},
 {id:'l-b2',skill:'listening',level:'B2',prompt:'Ouça e escolha a conclusão mais precisa.',audio:'Despite the initial delay, the project remains feasible, although the budget leaves little room for further changes.',choices:['It is feasible with limited budget flexibility','It was cancelled','No delay occurred'],correct:0},
];
export const diagnosticLevels:Level[]=['A1','A2','B1','B2'];
export const skillLabels:Record<Skill,string>={grammar:'Gramática',vocabulary:'Vocabulário',reading:'Leitura',listening:'Escuta',speaking:'Fala',writing:'Escrita'};
export function nextDiagnosticItem(answers:Record<string,number>){
 for(const level of diagnosticLevels){
  const stage=diagnosticItems.filter(x=>x.level===level), unanswered=stage.find(x=>answers[x.id]===undefined);
  if(unanswered)return unanswered;
  if(stage.filter(x=>answers[x.id]===x.correct).length<3)return null;
 }
 return null;
}
export function diagnosticResult(answers:Record<string,number>){
 const stages=diagnosticLevels.map(level=>{const items=diagnosticItems.filter(x=>x.level===level);return {level,answered:items.filter(x=>answers[x.id]!==undefined).length,correct:items.filter(x=>answers[x.id]===x.correct).length};});
 let suggested:Level|null=null;
 for(const stage of stages){if(stage.answered!==4||stage.correct<3)break;suggested=stage.level;}
 const scores=Object.fromEntries((['grammar','vocabulary','reading','listening'] as const).map(skill=>{const qs=diagnosticItems.filter(x=>x.skill===skill&&answers[x.id]!==undefined);return [skill,{correct:qs.filter(x=>answers[x.id]===x.correct).length,total:qs.length}];}));
 return {suggested,complete:!nextDiagnosticItem(answers),stages,scores,productiveSkills:'pending' as const};
}
