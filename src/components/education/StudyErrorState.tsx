'use client';

import React from 'react';

interface StudyErrorStateProps {
  onRetry: () => void;
  onReturnToDashboard: () => void;
}

export function StudyErrorState({ onRetry, onReturnToDashboard }: StudyErrorStateProps) {
  return (
    <div
      id="study-error-state"
      className="orbita-edu-state orbita-reveal w-full max-w-xl mx-auto my-8 flex flex-col items-center gap-4"
    >
      <div role="alert" className="flex flex-col items-center gap-3">
        <span className="orbita-edu-state-icon material-symbols-outlined" aria-hidden="true">error_outline</span>
        <h2 className="text-xl text-text-primary">Não foi possível preparar a aula</h2>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto pt-2">
        <button
          type="button"
          id="btn-retry-study"
          onClick={onRetry}
          className="btn-interactive w-full sm:w-auto bg-medusa-primary hover:opacity-95 text-[#1C2420] px-6 py-2.5 rounded-full text-[13px] font-semibold transition-all shadow-subtle flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
        >
          <span className="material-symbols-outlined text-[18px]">refresh</span>
          <span>Tentar novamente</span>
        </button>

        <button
          type="button"
          id="btn-return-dashboard-from-error"
          onClick={onReturnToDashboard}
          className="btn-interactive w-full sm:w-auto bg-surface hover:bg-surface-secondary border border-border/70 text-text-secondary hover:text-text-primary px-5 py-2.5 rounded-full text-[13px] font-medium transition-all shadow-subtle flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
        >
          <span>Voltar para Educação</span>
        </button>
      </div>
    </div>
  );
}
