import { it, expect, vi } from 'vitest';
import { transitionOnce } from '../viewTransition';

it('aplica uma vez quando a transição falha antes do callback', () => {
  const update = vi.fn();
  transitionOnce(() => { throw new Error('interrupted'); }, update);
  expect(update).toHaveBeenCalledOnce();
});
it('não duplica a atualização quando o navegador cancela a animação', async () => {
  const update = vi.fn();
  transitionOnce(run => { run(); return { finished: Promise.reject(new DOMException('', 'AbortError')) }; }, update);
  await Promise.resolve();
  expect(update).toHaveBeenCalledOnce();
});
