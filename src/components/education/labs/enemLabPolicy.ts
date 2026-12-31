type EnemLab = 'spring' | 'curve' | 'ecology' | 'waves' | 'spectrum'
  | 'proportionality' | 'statistics' | 'language' | 'circuit' | 'geometry' | 'genetics';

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
};

// Key labs by their exact lesson so broad subject categories cannot add unrelated labs.
export function enemLessonLabs(moduleId: string | null | undefined): readonly EnemLab[] {
  return moduleId && Object.hasOwn(labsByModule, moduleId) ? labsByModule[moduleId] ?? [] : [];
}
