/**
 * Decodifica entidades HTML e sanitiza CSS cru / tags HTML que frequentemente vazam
 * em previews e corpos de e-mails marketing/transacionais do Gmail.
 */
export function decodeEmailEntities(text: string): string {
  if (!text) return '';
  const named: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
  };

  let cleaned = text
    // Remove blocos inteiros de <style>, <script>, <head> e comentários HTML
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    // Converte quebras HTML em espaço/nova linha e remove tags restantes
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  // Decodifica entidades HTML
  cleaned = cleaned.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, code: string) => {
    if (code[0] !== '#') return named[code.toLowerCase()] ?? entity;
    const point =
      code[1]?.toLowerCase() === 'x'
        ? Number.parseInt(code.slice(2), 16)
        : Number.parseInt(code.slice(1), 10);
    return Number.isFinite(point) && point >= 0 && point <= 0x10ffff
      ? String.fromCodePoint(point)
      : entity;
  });

  // Remove blocos de CSS cru vazados em texto puro (ex.: "@media ... { ... }", ".cls { color: ... }")
  cleaned = cleaned
    .replace(/@media[^{]*\{(?:[^{}]|\{[^{}]*\})*\}/gi, ' ')
    .replace(/(?:^|[\s;}])(?:body|html|table|td|tr|img|a|p|h[1-6]|\.[a-z0-9_-]+|#[a-z0-9_-]+)\s*(?:,[^{]+)?\{[^{}]{0,600}\}/gi, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+([.,;:!?])/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return cleaned;
}
