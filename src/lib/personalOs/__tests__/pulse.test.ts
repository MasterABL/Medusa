import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {NextRequest} from 'next/server';
import {GET} from '@/app/api/personal-os/jobs/run/route';
import {requireOwnerSession} from '@/lib/security/ownerAuthDb';
import {sbRest} from '@/lib/finance/supabaseRest';

vi.mock('@/lib/security/ownerAuthDb',()=>({requireOwnerSession:vi.fn()}));
vi.mock('@/lib/finance/supabaseRest',()=>({sbRest:vi.fn(),FINANCE_OWNER_KEY:'test'}));
vi.mock('@/lib/google/googleClient',()=>({getGoogleConnection:async()=>null}));
vi.mock('@/lib/iaHubV2',()=>({callIaHubRpc:async()=>({tasks:[]})}));
const live = (mode='live') => GET(new NextRequest('http://localhost/api/personal-os/jobs/run?mode='+mode,
  {headers:{authorization:'Bearer fixture'}}));

let start = '2027-01-05T15:20:00Z';
const jobs = new Map<string,string>();
beforeEach(()=>{
  vi.clearAllMocks();
  jobs.clear();
  vi.stubEnv('CRON_SECRET','fixture');
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2027-01-05T15:00:00Z'));
  vi.stubGlobal('fetch',vi.fn(async () => Response.json({current:{temperature_2m:20},daily:{precipitation_probability_max:[60]}})));
  vi.mocked(sbRest).mockImplementation(async(path,opts)=>{
    if(path.includes('finance_invoices')) return [{id:'bill',due_date:'2027-01-01'}] as never;
    if(path.includes('edu_fsrs_cards')) return [{id:'review'}] as never;
    if(path.includes('google_synced_events')) return [{id:'e',external_id:'event',start_iso:start}] as never;
    if(path.includes('google_synced_emails')) return [{id:'m',subject:'RH TOPPAN prazo crítico privado',is_unread:true}] as never;
    if(path.includes('on_conflict=idempotency_key')) {
      const row = opts?.body as {idempotency_key:string;title:string;body:string};
      if(jobs.has(row.idempotency_key)) return [] as never;
      jobs.set(row.idempotency_key,row.title+' '+row.body);
      return [{id:row.idempotency_key}] as never;
    }
    return [] as never;
  });
});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();vi.useRealTimers();});

it('exige origem válida antes de consultar dados ou agendar',async()=>{
  vi.mocked(requireOwnerSession).mockResolvedValueOnce({ok:false,status:403,error:'origem'});
  const res=await GET(new NextRequest('http://localhost/api/personal-os/jobs/run'));
  expect(res.ok).toBe(false);
  expect(requireOwnerSession).toHaveBeenCalledWith(expect.anything(),expect.objectContaining({checkCsrf:true}));
  expect(sbRest).not.toHaveBeenCalled();
});
it('conta apenas inserções de fatura, e-mail, compromisso e chuva e detecta horário alterado',async()=>{
  expect(await (await live()).json()).toMatchObject({queued:4,processed:0});
  expect(Array.from(jobs.values()).join(' ')).not.toMatch(/privado|TOPPAN/);
  expect(await (await live()).json()).toMatchObject({queued:0});
  start='2027-01-05T15:25:00Z';
  expect(await (await live()).json()).toMatchObject({queued:1});
});
it('inclui revisão pendente no resumo',async()=>{
  expect((await live('daily')).ok).toBe(true);
  expect(Array.from(jobs.values())[0]).toContain('revisão');
});
it('pula coleta durante o silêncio e mantém a fila de lembretes críticos',async()=>{
  vi.setSystemTime(new Date('2027-01-06T01:00:00Z'));
  expect(await (await live()).json()).toMatchObject({quiet:true,processed:0});
  expect(sbRest).toHaveBeenCalledTimes(1);
  expect(sbRest).toHaveBeenCalledWith('/rest/v1/rpc/claim_personal_os_jobs', expect.anything());
  expect(fetch).not.toHaveBeenCalled();
});
it('sinaliza falha de gravação sem retornar detalhes internos',async()=>{
  vi.mocked(sbRest).mockImplementation(async path=>{
    if(path.includes('on_conflict=')) throw new Error('internal');
    return [] as never;
  });
  const response=await live();
  expect(response.status).toBe(503);
  expect(await response.text()).not.toContain('internal');
});
