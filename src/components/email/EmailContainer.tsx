'use client';

import React, { useState } from 'react';
import { useEmailWorkspace } from '@/lib/useEmailWorkspace';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';
import { EmailImportModal } from './EmailImportModal';
import { GmailLiveRadarPanel } from './GmailLiveRadarPanel';

export function EmailContainer() {
  const {
    proposals,
    importLocal,
    approve,
    reject,
  } = useEmailWorkspace();

  const { triggerIslandNotification } = useShell();
  const [isImportModalOpen, setImportModalOpen] = useState(false);

  const pendingProposals = proposals.filter(
    (p) => !p.view?.state || p.view.state === 'aguardando_aprovacao',
  );

  const handleImport = (content: string) => {
    const result = importLocal(content);
    if (result) {
      setImportModalOpen(false);
      triggerIslandNotification({
        title: result.duplicate ? 'E-mail já registrado' : 'E-mail importado',
        tag: 'E-MAIL',
        description: result.duplicate
          ? 'Conteúdo idêntico identificado.'
          : `${result.proposals} ação(ões) sugerida(s).`,
        badge: 'OK',
        state: 'active',
        durationMs: 4500,
      });
    }
  };

  return (
    <main
      id="email-main"
      className="w-full pb-20 px-4 sm:px-8 max-w-[1360px] mx-auto flex flex-col gap-6 pt-6 flex-1 min-w-0"
    >
      {/* Cabeçalho único e limpo: sem subguias superiores, apenas Importar / Anexar */}
      <header className="flex items-center justify-between gap-4 border-b border-border/60 pb-4 flex-wrap">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
          E-mail
        </h1>

        <button
          type="button"
          onClick={() => {
            playFeedback('open');
            setImportModalOpen(true);
          }}
          className="px-3.5 py-2 rounded-2xl bg-medusa-primary text-[#1C2420] font-semibold text-xs shadow-subtle hover:opacity-90 flex items-center gap-1.5 whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[16px]">attach_file</span>
          <span>Importar / Anexar</span>
        </button>
      </header>

      {/* Ações sugeridas de e-mails importados manualmente (aparece só quando houver) */}
      {pendingProposals.length > 0 && (
        <section className="rounded-2xl bg-surface border border-medusa-primary/35 p-4 shadow-subtle flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[13px] font-semibold text-text-primary">
              Ações de e-mails importados ({pendingProposals.length})
            </h2>
          </div>
          <div className="flex flex-col gap-2">
            {pendingProposals.slice(0, 5).map((p) => (
              <div
                key={p.actionId}
                className="p-3 rounded-xl bg-surface-secondary/50 border border-border/60 flex items-center justify-between gap-3 flex-wrap"
              >
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold text-text-primary">
                    {p.view?.intent || 'Ação sugerida do e-mail importado'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      approve(p.actionId);
                      playFeedback('success');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#94DFC8] text-[#14221E] text-[11px] font-semibold"
                  >
                    Aprovar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      reject(p.actionId);
                      playFeedback('close');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11px] text-text-secondary"
                  >
                    Dispensar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Visualização única integrada do Gmail */}
      <GmailLiveRadarPanel />

      <EmailImportModal
        isOpen={isImportModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImport={handleImport}
      />
    </main>
  );
}
