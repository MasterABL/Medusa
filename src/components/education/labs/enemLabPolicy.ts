// Explicit lesson ownership. Never infer a lab from the broad Natureza category.
export function enemLessonLabs(moduleId: string | null | undefined): readonly ('spring'|'curve'|'ecology'|'waves'|'spectrum'|'proportionality'|'statistics'|'language'|'circuit')[] {
 switch(moduleId){
  case 'enem-mod-1': return ['proportionality'];
  case 'enem-mod-2': return ['statistics'];
  case 'enem-mod-3': return ['language'];
  case 'enem-v2-mecanica': return ['spring'];
  case 'enem-v2-funcoes': return ['curve'];
  case 'enem-v2-ecologia': return ['ecology'];
  case 'enem-v2-eletrodinamica': return ['circuit'];
  case 'enem-mod-ondulatoria': return ['waves','spectrum'];
  default: return [];
 }
}
