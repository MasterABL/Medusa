import { describe, expect, it } from 'vitest';
import { decodeEmailEntities } from '@/lib/decodeEmailEntities';

describe('decodeEmailEntities CSS/HTML sanitizer', () => {
  it('strips style blocks, raw @media CSS, and HTML tags while preserving readable Portuguese text', () => {
    const raw = `
      <style>.btn { color: #fff; background: red; } @media (max-width: 600px) { .wrap { width: 100%; } }</style>
      <div>Olá Abimael &amp; equipe,<br/>Sua fatura vence em <strong>10/01</strong>.</div>
      body { font-family: Arial; } .footer { opacity: 0.5; }
    `;
    const clean = decodeEmailEntities(raw);
    expect(clean).toContain('Olá Abimael & equipe,');
    expect(clean).toContain('Sua fatura vence em 10/01.');
    expect(clean).not.toContain('@media');
    expect(clean).not.toContain('font-family');
    expect(clean).not.toContain('<style>');
    expect(clean).not.toContain('.btn');
  });

  it('decodes numeric and hex entities safely and handles empty input', () => {
    expect(decodeEmailEntities('')).toBe('');
    expect(decodeEmailEntities('Resumo&nbsp;&#x2014;&nbsp;Aten&#231;&#227;o')).toBe('Resumo — Atenção');
    expect(decodeEmailEntities('<!-- segredo oculto --><script>alert(1)</script><p>Texto limpo</p>')).toBe('Texto limpo');
  });
});
