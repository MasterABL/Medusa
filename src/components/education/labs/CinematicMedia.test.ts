import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Filmes didáticos', () => {
  it.each(['ecologia-cinematica', 'onda-transversal'])('%s contém vídeo MP4 local', name => {
    const path = join(process.cwd(), 'public', 'lessons', name + '.mp4');
    expect(statSync(path).size).toBeGreaterThan(10_000);
    expect(readFileSync(path).toString('ascii', 4, 8)).toBe('ftyp');
  });
  it('onda transversal inclui capa JPEG', () => {
    const path = join(process.cwd(), 'public', 'lessons', 'onda-transversal.jpg');
    expect(readFileSync(path).subarray(0, 3).toString('hex')).toBe('ffd8ff');
  });
});
