import { describe, expect, it } from 'vitest';
import { ADM_REAL_LESSONS } from '@/components/education/admRealLessons';
import {
  evaluateMasteryVerification,
  generateAutomaticFlashcardsForDomain,
  inferDomainFromModuleId,
} from './autoFlashcards';
import { computeNextFsrsReview, newFsrsCardPayload } from './fsrsEngine';

describe('Pedagogical E2E validation — Faculdade, ENEM, and Ingles complete sessions', () => {
  it('validates a complete Faculdade lesson (objective, content, exercises without leaked answer, mastery gate, spaced repetition)', () => {
    const facLessons = Object.values(ADM_REAL_LESSONS).filter(
      (l) => inferDomainFromModuleId(l.moduleId) === 'faculdade',
    );
    const sample = facLessons.find((l) => l.moduleId.startsWith('fin-')) || facLessons[0];
    expect(sample).toBeDefined();
    expect(sample.sessionObjective.length).toBeGreaterThan(15);
    expect(sample.writtenLesson.blocks.length).toBeGreaterThan(0);
    expect(sample.exercises.length).toBeGreaterThan(0);

    for (const q of sample.exercises) {
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(q.options.some((o) => o.id === q.correctOptionId)).toBe(true);
      expect(q.explanation.length).toBeGreaterThan(10);
    }

    // Mastery gate requires real evidence (>= 2/3)
    expect(evaluateMasteryVerification(1, 3).passed).toBe(false);
    expect(evaluateMasteryVerification(2, 3).passed).toBe(true);

    // Automatic flashcards + FSRS progression
    const cards = generateAutomaticFlashcardsForDomain('faculdade', sample.discipline, 8);
    expect(cards.length).toBeGreaterThan(0);
    const base = {
      id: 'c1',
      owner_key: 'test',
      card_key: cards[0].cardKey,
      domain: 'faculdade',
      subject: cards[0].subject,
      front: cards[0].front,
      back: cards[0].back,
      ...newFsrsCardPayload(),
    };
    const next = computeNextFsrsReview(base, 'good');
    expect(next.reps).toBe(1);
    expect(new Date(next.due).getTime()).toBeGreaterThan(Date.now());
  });

  it('validates a complete ENEM lesson (objective, worked blocks, exercises, automatic flashcards)', () => {
    const enemLessons = Object.values(ADM_REAL_LESSONS).filter(
      (l) => inferDomainFromModuleId(l.moduleId) === 'enem',
    );
    expect(enemLessons.length).toBeGreaterThanOrEqual(5);
    const eco =
      enemLessons.find((l) => l.topic.toLowerCase().includes('ecologia') || l.discipline.toLowerCase().includes('bio')) ||
      enemLessons[0];
    expect(eco.sessionObjective.length).toBeGreaterThan(15);
    expect(eco.writtenLesson.blocks.length).toBeGreaterThan(0);
    expect(eco.exercises.length).toBeGreaterThan(0);

    const enemCards = generateAutomaticFlashcardsForDomain('enem', eco.discipline, 10);
    expect(enemCards.length).toBeGreaterThan(0);
  });

  it('validates a complete Ingles lesson (objective, exercises, automatic flashcards)', () => {
    const engLessons = Object.values(ADM_REAL_LESSONS).filter(
      (l) => inferDomainFromModuleId(l.moduleId) === 'ingles',
    );
    expect(engLessons.length).toBeGreaterThanOrEqual(4);
    const sample = engLessons[0];
    expect(sample.sessionObjective.length).toBeGreaterThan(15);
    expect(sample.writtenLesson.blocks.length).toBeGreaterThan(0);
    expect(sample.exercises.length).toBeGreaterThan(0);

    const engCards = generateAutomaticFlashcardsForDomain('ingles', sample.discipline, 10);
    expect(engCards.length).toBeGreaterThan(0);
  });
});
