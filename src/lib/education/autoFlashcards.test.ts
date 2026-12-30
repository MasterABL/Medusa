import { describe, expect, it } from 'vitest';
import {
  analyzeUploadedStudyDocument,
  evaluateMasteryVerification,
  generateAutomaticFlashcardsForDomain,
} from './autoFlashcards';

describe('autoFlashcards & education v3 helpers', () => {
  it('generates automatic flashcards for faculdade, enem, and ingles without manual forms', () => {
    const fac = generateAutomaticFlashcardsForDomain('faculdade', 'Finanças', 10);
    const enem = generateAutomaticFlashcardsForDomain('enem', 'Biologia', 10);
    const ing = generateAutomaticFlashcardsForDomain('ingles', 'Present Perfect', 10);

    expect(fac.length).toBeGreaterThan(0);
    expect(enem.length).toBeGreaterThan(0);
    expect(ing.length).toBeGreaterThan(0);
    expect(new Set(fac.map((c) => c.cardKey)).size).toBe(fac.length);
  });

  it('requires real mastery verification (>= 2/3 or 2/2) for Ja domino', () => {
    expect(evaluateMasteryVerification(1, 3).passed).toBe(false);
    expect(evaluateMasteryVerification(2, 3).passed).toBe(true);
    expect(evaluateMasteryVerification(1, 2).passed).toBe(false);
    expect(evaluateMasteryVerification(2, 2).passed).toBe(true);
  });

  it('analyzes uploaded documents before suggesting purpose', () => {
    const prova = analyzeUploadedStudyDocument(
      'simulado-enem.pdf',
      'Questão 1: Assinale a alternativa correta sobre eutrofização. Gabarito ao final.',
    );
    expect(prova.category).toBe('prova');
    expect(prova.recommendedAction).toBe('questoes');

    const trabalho = analyzeUploadedStudyDocument(
      'projeto-multidisciplinar.docx',
      'Enunciado do trabalho avaliativo com prazo de entrega em 20/01 e rubrica de avaliação.',
    );
    expect(trabalho.category).toBe('trabalho');
    expect(trabalho.recommendedAction).toBe('aula');

    const apostila = analyzeUploadedStudyDocument(
      'unidade-1-dre.pdf',
      'Unidade 1 - Demonstrações Financeiras\nObjetivo de aprendizagem: compreender o conceito de DRE e Balanço Patrimonial.',
    );
    expect(apostila.category).toBe('apostila');
    expect(apostila.detectedTopics.length).toBeGreaterThan(0);
  });
});
