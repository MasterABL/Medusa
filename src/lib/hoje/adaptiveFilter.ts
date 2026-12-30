// Keys describe card actions only. Source IDs, titles and notes never enter browser storage.
export const BRIEFING_SUGGESTIONS = ['agenda', 'pending', 'study'] as const;
export type BriefingSuggestion = (typeof BRIEFING_SUGGESTIONS)[number];
export type SuggestionResponse = 'keep' | 'edit' | 'dismiss';

export const DISMISS_TTL_MS = 24 * 60 * 60 * 1000;

type Feedback = { response: SuggestionResponse; at: number };
export type AdaptiveFeedback = Partial<Record<BriefingSuggestion, Feedback>>;

export function parseAdaptiveFeedback(raw: string | null): AdaptiveFeedback {
  try {
    const data = JSON.parse(raw ?? 'null');
    const feedback: AdaptiveFeedback = {};
    for (const key of BRIEFING_SUGGESTIONS) {
      const entry = data?.[key];
      if (
        (entry?.response === 'keep' || entry?.response === 'edit' || entry?.response === 'dismiss')
        && typeof entry.at === 'number' && Number.isFinite(entry.at) && entry.at >= 0
      ) {
        feedback[key] = { response: entry.response, at: entry.at };
      }
    }
    return feedback;
  } catch {
    return {};
  }
}

export function recordSuggestionResponse(
  feedback: AdaptiveFeedback,
  suggestion: BriefingSuggestion,
  response: SuggestionResponse,
  nowMs: number,
): AdaptiveFeedback {
  return { ...feedback, [suggestion]: { response, at: nowMs } };
}

export function filterSuggestions<T extends { key: BriefingSuggestion }>(
  suggestions: readonly T[],
  feedback: AdaptiveFeedback,
  nowMs: number,
  ttlMs = DISMISS_TTL_MS,
): T[] {
  const priority = (key: BriefingSuggestion) => {
    const response = feedback[key]?.response;
    return Number(response === 'keep' || response === 'edit');
  };

  return suggestions.filter(({ key }) => {
    const entry = feedback[key];
    return entry?.response !== 'dismiss' || nowMs >= entry.at + ttlMs;
  }).sort((a, b) => priority(b.key) - priority(a.key));
}
