import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { nextConflict } from './agendaConflicts';
import { focusStatus, TOPPAN_BLOCK } from './android/focusStatus';
import { sbRest } from './finance/supabaseRest';
import { POST } from '@/app/api/hoje/water/route';

vi.mock('./finance/supabaseRest', () => ({ FINANCE_OWNER_KEY: 'fixture', sbRest: vi.fn() }));
vi.mock('./security/ownerAuthDb', () => ({ requireOwnerSession: async () => ({ok:true}) }));

describe('Rotina', () => {
  const cmd = { command:'enable_dnd', status:'acked', duration_minutes:1, created_at:new Date(0).toISOString(), reason:null };
  it('não apresenta solicitação como aplicação', () => {
    expect(focusStatus({...cmd, status:'pending'}, 100).state).toBe('pending');
    expect(focusStatus(cmd, 100).state).toBe('applied');
    expect(focusStatus(cmd, 60000).active).toBe(false);
  });
  it('respeita bloqueio confirmado pelo Android e expiração', () => {
    const blocked = {...cmd, reason:TOPPAN_BLOCK};
    expect(focusStatus(blocked, 100)).toEqual({active:false, state:'blocked'});
    expect(focusStatus(blocked, 60000).state).toBe('idle');
    expect(focusStatus({...cmd, status:'failed'}, 100).active).toBe(false);
  });
  const a = {start:1,end:4,title:'A'}, b = {start:3,end:5,title:'B'};
  it('ordena e avisa sobre choque ainda em curso', () => {
    expect(nextConflict([b,a],3)).toEqual({first:'A', second:'B'});
  });
  it('não alerta sobre horários contíguos ou passados', () => {
    expect(nextConflict([a,b],4)).toBeNull();
    expect(nextConflict([a,{...b,start:4}],0)).toBeNull();
  });
  it('não sobrescreve a hidratação quando a leitura falha', async () => {
    vi.mocked(sbRest).mockRejectedValueOnce(new Error('internal'));
    const result = await POST(new NextRequest('https://localhost/api/hoje/water', {method:'POST', body:JSON.stringify({addMl:250})}));
    expect(result.status).toBe(500);
    expect(await result.text()).not.toContain('internal');
    expect(sbRest).toHaveBeenCalledTimes(1);
  });
});
