'use client';

import React from 'react';

function cleanMathExpression(raw: string): string {
  return raw
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1 / $2)')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\\pi/g, 'π')
    .replace(/\\cdot/g, '·')
    .replace(/\\times/g, '×')
    .replace(/\\propto/g, '∝')
    .replace(/\\rightarrow|\\to/g, '→')
    .replace(/\\leftarrow/g, '←')
    .replace(/\\approx/g, '≈')
    .replace(/\\neq/g, '≠')
    .replace(/\\leq/g, '≤')
    .replace(/\\geq/g, '≥')
    .replace(/\\omega/g, 'ω')
    .replace(/\\lambda/g, 'λ')
    .replace(/\\Delta/g, 'Δ')
    .replace(/\\left|\\right/g, '')
    .replace(/\^2/g, '²')
    .replace(/\^3/g, '³')
    .replace(/_\{([^}]+)\}/g, '($1)')
    .trim();
}

function renderInline(line: string): React.ReactNode[] {
  // Converte apenas fórmulas matemáticas reais $...$ (nunca valores monetários como R$ 100,00 ou US$ 50)
  const mathNormalized = line
    .replace(/\$\$([^$]+)\$\$/g, (_, expr) => `\`${cleanMathExpression(expr)}\``)
    .replace(/(^|[^A-Za-z0-9R$])\$(?!\s)([^$\n]{2,120})(?<!\s)\$/g, (full, prefix, expr: string) => {
      // Só converte se realmente parecer fórmula matemática (contém \, =, ^, _, ou letra seguida de operador)
      const looksLikeMath = /[\\=^_]|(?:\b[a-zA-Z]\s*[+\-*/]\s*[a-zA-Z0-9])/.test(expr);
      const startsWithCurrencyNumber = /^\d/.test(expr.trim());
      if (!looksLikeMath || startsWithCurrencyNumber) return full;
      return `${prefix}\`${cleanMathExpression(expr)}\``;
    });

  const tokens = mathNormalized.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return (
        <strong key={i} className="font-semibold text-text-primary">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-surface border border-border/60 font-mono text-[0.92em] text-[#2A7A73] dark:text-medusa-primary"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

export function FormattedChatText({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');

  return (
    <div className="space-y-1.5 leading-relaxed break-words">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (/^---+$/.test(line)) {
          return <hr key={idx} className="border-border/50 my-1.5" />;
        }
        if (line.startsWith('$$') && line.endsWith('$$') && line.length > 4) {
          return (
            <div
              key={idx}
              className="my-1.5 px-3 py-2 rounded-xl bg-surface border border-medusa-primary/35 font-mono text-[12.5px] font-semibold text-[#2A7A73] dark:text-medusa-primary text-center"
            >
              {cleanMathExpression(line.slice(2, -2))}
            </div>
          );
        }
        const headingMatch = line.match(/^#{1,4}\s+(.*)$/);
        if (headingMatch) {
          return (
            <div key={idx} className="font-semibold text-text-primary pt-1 text-[13px]">
              {renderInline(headingMatch[1])}
            </div>
          );
        }
        const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-medusa-primary mt-0.5">•</span>
              <span className="flex-1">{renderInline(bulletMatch[1])}</span>
            </div>
          );
        }
        const numMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className="font-mono text-[11.5px] text-medusa-primary font-semibold shrink-0">{numMatch[1]}</span>
              <span className="flex-1">{renderInline(numMatch[2])}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInline(line)}</p>;
      })}
    </div>
  );
}
