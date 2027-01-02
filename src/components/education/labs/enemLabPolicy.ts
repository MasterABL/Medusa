type EnemLab = 'spring' | 'curve' | 'ecology' | 'waves' | 'spectrum'
  | 'proportionality' | 'statistics' | 'language' | 'circuit' | 'geometry' | 'genetics'
  | 'fisiologia' | 'citologia' | 'imunologia' | 'solucoes' | 'termoquimica' | 'interacoes' | 'organica' | 'estequiometria'
  | 'contratualismo' | 'era-vargas' | 'urbanizacao' | 'cartografia';

const labsByModule: Readonly<Partial<Record<string, readonly EnemLab[]>>> = {
  'enem-mod-1': ['proportionality'],
  'enem-mod-2': ['statistics'],
  'enem-mod-3': ['language'],
  'enem-mod-ondulatoria': ['waves', 'spectrum'],
  'enem-v2-mecanica': ['spring'],
  'enem-v2-funcoes': ['curve'],
  'enem-v2-ecologia': ['ecology'],
  'enem-v2-eletrodinamica': ['circuit'],
  'enem-v2-geometria-plana': ['geometry'],
  'enem-v2-genetica': ['genetics'],
  'enem-v2-fisiologia': ['fisiologia'],
  'enem-v2-citologia': ['citologia'],
  'enem-v2-imunologia': ['imunologia'],
  'enem-v2-solucoes': ['solucoes'],
  'enem-v2-termoquimica': ['termoquimica'],
  'enem-v2-interacoes': ['interacoes'],
  'enem-v2-organica': ['organica'],
  'enem-v2-estequiometria': ['estequiometria'],
  'enem-v2-contratualismo': ['contratualismo'],
  'enem-v2-era-vargas': ['era-vargas'],
  'enem-v2-urbanizacao': ['urbanizacao'],
  'enem-v2-cartografia-curvas': ['cartografia'],
};

// Key labs by their exact lesson so broad subject categories cannot add unrelated labs.
export function enemLessonLabs(moduleId: string | null | undefined): readonly EnemLab[] {
  return moduleId && Object.hasOwn(labsByModule, moduleId) ? labsByModule[moduleId] ?? [] : [];
}

// Editorial readiness is separate from the existence of a draft lesson or the student's progress.
const lessonsInReview = new Set([
  'enem-v2-geometria-plana',
  'enem-v2-eletrodinamica',
  'enem-v2-mecanica',
  'enem-v2-funcoes',
  'enem-mod-3',
]);

export function enemLessonReadiness(moduleId: string | null | undefined) {
  if (!moduleId || enemLessonLabs(moduleId).length === 0) return 'pending';
  return lessonsInReview.has(moduleId) ? 'needs-improvement' : 'available';
}
