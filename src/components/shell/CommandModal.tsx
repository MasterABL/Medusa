'use client';

import { useEffect, useRef, useState } from 'react';
import { useShell } from '@/context/ShellContext';

const routes = [
  ['hoje', 'Hoje', 'home'], ['agenda', 'Agenda', 'calendar_month'],
  ['educacao', 'Educação e estudo', 'school'], ['financas', 'Finanças', 'wallet'],
  ['corpo', 'Corpo', 'favorite'], ['guardian', 'Guardian', 'shield'],
  ['espiritual', 'Espiritual', 'spa'], ['email', 'E-mail', 'mail'],
  ['progresso', 'Progresso', 'show_chart'],
] as const;

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function CommandModal() {
  const { isCommandOpen, closeCommand, setActiveRoute, mode, setMode, theme, setTheme } = useShell();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isCommandOpen) return;
    setQuery('');
    dialog.showModal();
    inputRef.current?.focus();
    return () => dialog.close();
  }, [isCommandOpen]);

  const commands = [
    ...routes.map(([id, title, icon]) => ({ id, title, icon, run: () => setActiveRoute(id) })),
    { id: 'focus', title: mode === 'foco' ? 'Sair do modo foco' : 'Ativar modo foco', icon: 'center_focus_strong', run: () => setMode(mode === 'foco' ? 'amplo' : 'foco') },
    { id: 'theme', title: theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro', icon: theme === 'dark' ? 'wb_sunny' : 'dark_mode', run: () => setTheme(theme === 'dark' ? 'light' : 'dark') },
  ].filter(({ title }) => normalize(title).includes(normalize(query)));

  function execute(command: (typeof commands)[number]) {
    closeCommand();
    command.run();
  }

  return (
    <dialog
      id="command-modal"
      ref={dialogRef}
      aria-label="Central de Comandos"
      onCancel={(event) => { event.preventDefault(); closeCommand(); }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeCommand();
      }}
      className="motion-command border-0 bg-transparent text-text-primary"
    >
      <div className="motion-command-card w-full max-w-lg self-start rounded-2xl border border-border bg-surface shadow-2xl">
        <form className="flex items-center gap-3 border-b border-border p-4" onSubmit={(event) => {
          event.preventDefault();
          if (commands[0]) execute(commands[0]);
        }}>
          <span className="material-symbols-outlined text-[20px] text-text-muted" aria-hidden="true">search</span>
          <input
            ref={inputRef}
            type="search"
            id="command-input"
            aria-label="Buscar guias e comandos"
            placeholder="Buscar guias e comandos"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            className="w-full min-w-0 bg-transparent text-[15px] text-text-primary placeholder:text-text-muted"
          />
          <button
            type="button"
            onClick={closeCommand}
            aria-label="Fechar central de comandos"
            className="rounded border border-border bg-surface-secondary px-2 py-1 font-mono text-[11px] text-text-muted"
          >
            Esc
          </button>
        </form>

        <div className="max-h-[min(55vh,360px)] overflow-y-auto p-2">
          {commands.map((command) => (
            <button
              key={command.id}
              type="button"
              onClick={() => execute(command)}
              className="btn-interactive flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[13px] text-text-primary hover:bg-surface-secondary"
            >
              <span className="material-symbols-outlined text-[18px] text-text-muted" aria-hidden="true">{command.icon}</span>
              {command.title}
            </button>
          ))}
          {commands.length === 0 && <p role="status" className="px-3 py-3 text-sm text-text-muted">Nenhum comando encontrado.</p>}
        </div>
      </div>
    </dialog>
  );
}
