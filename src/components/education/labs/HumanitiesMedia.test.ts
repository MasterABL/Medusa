import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const scenes = ['urbanizacao', 'era-vargas', 'socializacao', 'tectonica', 'industrializacao', 'contratualismo', 'estratificacao'];

describe('Mídia das aulas de Ciências Humanas', () => {
  it.each(scenes)('%s inclui vídeo e capa locais', scene => {
    const base = join(process.cwd(), 'public', 'lessons', 'humanas', scene);
    const video = readFileSync(`${base}.mp4`);
    const cover = readFileSync(`${base}.jpg`);
    expect(statSync(`${base}.mp4`).size).toBeGreaterThan(10_000);
    expect(video.toString('ascii', 4, 8)).toBe('ftyp');
    expect(cover.subarray(0, 3).toString('hex')).toBe('ffd8ff');
  });
});
