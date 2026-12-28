type StartTransition = (update: () => void) => {
  ready?: Promise<void>;
  updateCallbackDone?: Promise<void>;
  finished: Promise<void>;
};

export function transitionOnce(start: StartTransition | undefined, update: () => void) {
  let applied = false;
  const run = () => {
    if (applied) return;
    applied = true;
    update();
  };
  if (!start) return run();
  try {
    const transition = start(run);
    // Chromium rejeita `ready` com AbortError ("Transition was skipped. New ViewTransition started")
    // quando outra transição começa antes de a anterior terminar; silenciar evita unhandledrejection.
    void transition.ready?.catch(() => {});
    void transition.updateCallbackDone?.catch(() => {});
    void transition.finished.catch(run);
  } catch (error) {
    if (applied) throw error;
    run();
  }
}

export function changeView(update: () => void) {
  if (typeof document === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return update();
  }
  transitionOnce(document.startViewTransition?.bind(document), update);
}
