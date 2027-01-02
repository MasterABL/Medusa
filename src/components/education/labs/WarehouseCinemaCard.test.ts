import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('WarehouseCinemaCard media assets (Faculdade Logística/Estoque)', () => {
  const base = path.join(process.cwd(), 'public', 'lessons', 'faculdade');

  it('has non-empty MP4 and poster JPG within mobile-friendly budget', () => {
    const mp4 = path.join(base, 'estoque-fluxo.mp4');
    const jpg = path.join(base, 'estoque-fluxo.jpg');
    expect(fs.existsSync(mp4)).toBe(true);
    expect(fs.existsSync(jpg)).toBe(true);
    const mp4Bytes = fs.statSync(mp4).size;
    const jpgBytes = fs.statSync(jpg).size;
    expect(mp4Bytes).toBeGreaterThan(20_000);
    expect(mp4Bytes).toBeLessThan(2_500_000);
    expect(jpgBytes).toBeGreaterThan(5_000);
    expect(jpgBytes).toBeLessThan(400_000);
  });
});
