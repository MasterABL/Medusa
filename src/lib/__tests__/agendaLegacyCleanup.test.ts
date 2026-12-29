import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('Auditoria funcional: Agenda sem marcos financeiros hardcoded + Medusa Vivo fail-closed', () => {
  it('AgendaContext não injeta mais marcos financeiros fixos desconectados do Supabase e purga IDs legados', () => {
    const src = readFileSync(resolve(process.cwd(), 'src/context/AgendaContext.tsx'), 'utf8');
    expect(src).not.toContain("title: 'Pagar PicPay (R$ 309) + Aluguel (R$ 150)'");
    expect(src).not.toContain("title: 'Pagar Faculdade (R$ 270) e liberar ADM 3º sem'");
    expect(src).toContain('medusa_agenda_purge_legacy_finance_v1');
    expect(src).toContain("LEGACY_HARDCODED_FINANCE_IDS = new Set(['marco-picpay-30-12', 'marco-facul-10-01'])");
  });

  it('Medusa Living Pulse falha fechado se CRON_SECRET estiver ausente e valida resposta ok=true', () => {
    const yml = readFileSync(resolve(process.cwd(), '.github/workflows/medusa-living-pulse.yml'), 'utf8');
    expect(yml).toContain('if [ -z "$CRON_SECRET" ]');
    expect(yml).toContain('exit 1');
    expect(yml).toContain('select(.ok == true)');
  });
});
