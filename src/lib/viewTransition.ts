type StartTransition = (update: () => void) => { finished: Promise<void> };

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
