'use client';

import React, { useEffect } from 'react';
import { TrackDefinition } from './types';

interface StudyLoadingStateProps {
  trackDef?: TrackDefinition;
  onCancel: () => void;
  onComplete: () => void;
  simulateFailure?: boolean;
  onSimulatedError?: () => void;
}

export function StudyLoadingState({
  trackDef,
  onCancel,
  onComplete,
  simulateFailure = false,
  onSimulatedError,
}: StudyLoadingStateProps) {
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (simulateFailure) onSimulatedError?.();
      else onComplete();
    }, simulateFailure ? 2200 : 3400);
    return () => clearTimeout(timeout);
  }, [simulateFailure, onComplete, onSimulatedError]);

  return (
    <section id="study-loading-state" className="orbita-edu-state orbita-reveal mx-auto my-8 w-full max-w-xl">
      <div role="status" className="flex flex-col items-center gap-3">
        <span className="orbita-edu-state-icon material-symbols-outlined" aria-hidden="true">hourglass_top</span>
        <h2 className="text-xl text-text-primary">Preparando aula</h2>
        {trackDef && <p className="text-sm">{trackDef.lesson.topic}</p>}
      </div>
      <button
        type="button"
        id="btn-cancel-loading"
        onClick={onCancel}
        className="btn-interactive mt-4 min-h-10 rounded-lg border border-border px-4 text-sm font-medium text-text-primary"
      >
        Cancelar
      </button>
    </section>
  );
}
