import { describe, expect, it } from 'vitest';
import { advanceFactory } from './FactoryVisualLesson';
const start = { minute: 0, queue: 0, finished: 0 };
describe('factory capacity simulation', () => {
  it('accumulates 3 pieces per minute with input 6 and press 3', () => {
    expect(advanceFactory(advanceFactory(start, 6, 3), 6, 3)).toEqual({ minute: 2, queue: 6, finished: 6 });
  });
  it('keeps queue clear when input follows press capacity', () => {
    expect(advanceFactory(start, 3, 3)).toEqual({ minute: 1, queue: 0, finished: 3 });
  });
  it('draws down accumulated queue and respects finishing capacity', () => {
    expect(advanceFactory({ minute: 2, queue: 6, finished: 6 }, 0, 9)).toEqual({ minute: 3, queue: 0, finished: 12 });
  });
});
