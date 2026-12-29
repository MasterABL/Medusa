import { useState } from 'react';

// Kept in the shell across tabs. No health or finance signals on disk.
export function useHiddenSuggestions(day: string) {
  const [choice, setChoice] = useState({day, ids: new Set<string>()});
  const hidden = choice.day === day ? choice.ids : new Set<string>();
  return {
    hidden,
    dismiss: (id: string) => setChoice(prev => ({
      day, ids: new Set(prev.day === day ? prev.ids : []).add(id),
    })),
    restore: () => setChoice({day, ids: new Set<string>()}),
  };
}
