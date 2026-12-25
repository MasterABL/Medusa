/**
 * Motor de Diff Visual (estilo GenOffice/WordCraft) + Correção Gramatical LanguageTool (PT-BR / EN-US)
 * para Redação 900+ e prática de escrita em Inglês (Frente 2 Educação).
 */
import { diffWords } from 'diff';

export interface EssayDiffSegment {
  type: 'equal' | 'added' | 'removed';
  value: string;
}

export interface GrammarIssue {
  message: string;
  shortMessage: string;
  offset: number;
  length: number;
  replacements: string[];
  ruleCategory: string;
  contextText: string;
}

export function computeEssayWordDiff(originalText: string, revisedText: string): {
  segments: EssayDiffSegment[];
  addedWords: number;
  removedWords: number;
  changeRatioPct: number;
} {
  const parts = diffWords(originalText || '', revisedText || '');
  let addedWords = 0;
  let removedWords = 0;
  let totalWords = 0;

  const segments: EssayDiffSegment[] = parts.map((p) => {
    const words = p.value.trim() ? p.value.trim().split(/\s+/).length : 0;
    if (p.added) {
      addedWords += words;
      return { type: 'added', value: p.value };
    }
    if (p.removed) {
      removedWords += words;
      totalWords += words;
      return { type: 'removed', value: p.value };
    }
    totalWords += words;
    return { type: 'equal', value: p.value };
  });

  const denom = Math.max(1, totalWords);
  const changeRatioPct = Math.min(100, Math.round(((addedWords + removedWords) / denom) * 100));
  return { segments, addedWords, removedWords, changeRatioPct };
}

export async function checkGrammarWithLanguageTool(
  text: string,
  language: 'pt-BR' | 'en-US' = 'pt-BR',
): Promise<{ ok: boolean; issues: GrammarIssue[]; source: string }> {
  const trimmed = String(text || '').trim().slice(0, 15000);
  if (!trimmed) return { ok: true, issues: [], source: 'empty' };

  try {
    const form = new URLSearchParams({
      text: trimmed,
      language,
    });
    const res = await fetch('https://api.languagetool.org/v2/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) {
      return { ok: false, issues: [], source: `http-${res.status}` };
    }
    const data = (await res.json()) as {
      matches?: Array<{
        message?: string;
        shortMessage?: string;
        offset?: number;
        length?: number;
        replacements?: Array<{ value?: string }>;
        rule?: { category?: { name?: string } };
        context?: { text?: string };
      }>;
    };
    const issues: GrammarIssue[] = (data.matches || []).slice(0, 25).map((m) => ({
      message: String(m.message || ''),
      shortMessage: String(m.shortMessage || ''),
      offset: Number(m.offset || 0),
      length: Number(m.length || 0),
      replacements: (m.replacements || [])
        .slice(0, 4)
        .map((r) => String(r.value || ''))
        .filter(Boolean),
      ruleCategory: String(m.rule?.category?.name || 'Gramática'),
      contextText: String(m.context?.text || ''),
    }));
    return { ok: true, issues, source: 'languagetool' };
  } catch {
    return { ok: false, issues: [], source: 'timeout' };
  }
}
