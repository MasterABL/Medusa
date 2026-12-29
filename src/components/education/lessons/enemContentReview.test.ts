import { describe, expect, it } from 'vitest';
import { ENEM_REAL_LESSONS } from './enemRealLessons';

const ids = [
  'enem-mod-ondulatoria', 'enem-mod-1', 'enem-mod-2', 'enem-mod-3',
  'enem-mod-4', 'enem-mod-5', 'enem-mod-6',
];

describe('ENEM — revisão das 7 aulas reais', () => {
  it('preserva o catálogo, sem substituir os identificadores usados no progresso', () => {
    expect(Object.keys(ENEM_REAL_LESSONS)).toEqual(ids);
  });
  it.each(ids)('%s tem conteúdo, exemplos, recuperação ativa e exercícios válidos', id => {
    const lesson = ENEM_REAL_LESSONS[id];
    expect(lesson.moduleId).toBe(id);
    const blocks = lesson.writtenLesson.blocks;
    expect(blocks.length).toBeGreaterThanOrEqual(5);
    expect(new Set(blocks.map(b => b.id)).size).toBe(blocks.length);
    expect(blocks.some(b => b.type === 'example')).toBe(true);
    expect(blocks.some(b => b.items?.length && b.items.length >= 2)).toBe(true);
    expect(lesson.exercises.length).toBeGreaterThanOrEqual(4);
    expect(new Set(lesson.exercises.map(q => q.id)).size).toBe(lesson.exercises.length);
    for (const q of lesson.exercises) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options.map(o => o.id)).size).toBe(4);
      expect(q.options.filter(o => o.id === q.correctOptionId)).toHaveLength(1);
      expect(new Set(q.options.map(o => o.text.trim())).size).toBe(4);
      expect(q.explanation.length).toBeGreaterThan(20);
    }
  });
  it('não repete a resposta correta de probabilidade condicional em outro distrator', () => {
    const q = ENEM_REAL_LESSONS['enem-mod-2'].exercises.find(q => q.id === 2)!;
    expect(q.options.filter(o => o.text.includes('60%'))).toHaveLength(1);
    expect(q.correctOptionId).toBe('em2-q2c');
  });
  it('inclui química, física e ecologia em Natureza', () => {
    const l = ENEM_REAL_LESSONS['enem-mod-5'];
    expect(l.writtenLesson.blocks.some(b => b.title.includes('Química'))).toBe(true);
    expect(l.exercises.some(q => q.topic === 'Funções orgânicas')).toBe(true);
    expect(l.exercises.some(q => q.topic === 'Biomagnificação')).toBe(true);
    expect(l.exercises.some(q => q.topic === 'Resistência equivalente')).toBe(true);
  });
  it('redação não promete pontuação com fórmula ou conectivo', () => {
    const l = ENEM_REAL_LESSONS['enem-mod-6'];
    expect(JSON.stringify(l)).not.toMatch(/gabaritar|garante 400|200\/200|trava em 160|conectivos obrigatórios/i);
    expect(l.writtenLesson.blocks.some(b => b.title.includes('Treino progressivo'))).toBe(true);
  });
});
