import {afterEach, expect, it, vi} from 'vitest';
import {NextRequest} from 'next/server';
import {classifyGmailPriorityBucket, syncGoogleCalendar, syncGoogleTasks, syncGoogleGmail} from './googleClient';
import {sbRest} from '../finance/supabaseRest';
import {POST} from '@/app/api/guardian/approvals/route';

vi.mock('../finance/supabaseRest', () => ({ FINANCE_OWNER_KEY:'fixture', sbRest:vi.fn() }));
vi.mock('../security/ownerAuthDb', () => ({requireOwnerSession: async () => ({ok:true})}));

afterEach(() => {vi.unstubAllGlobals(); vi.clearAllMocks();});
function pages(...data: unknown[]) {
  const fn = vi.fn(async (_url:string) => {
    const value = data.shift();
    return typeof value === 'number' ? new Response(null,{status:value}) : Response.json(value);
  });
  vi.stubGlobal('fetch',fn);
  return (index:number) => new URL(fn.mock.calls[index][0]).searchParams;
}
const meeting = {id:'one',summary:'A', start:{date:'2026-01-01'},end:{date:'2026-01-02'}};

it('descarta o cursor expirado e mantém a janela em todas as páginas',async () => {
  const query = pages(410,{items:[meeting],nextPageToken:'two'},
    {items:[meeting,{...meeting,id:'other'}],nextSyncToken:'done'});
  expect(await syncGoogleCalendar('fixture','test','old')).toEqual({synced:2,nextSyncToken:'done'});
  expect(query(0).get('syncToken')).toBe('old');
  expect(query(1).has('syncToken')).toBe(false);
  expect(query(1).get('timeMin')).toBe(query(2).get('timeMin'));
  expect(query(2).get('pageToken')).toBe('two');
  expect(sbRest).toHaveBeenCalledTimes(1);
});
it('não reutiliza cursor expirado quando não há substituto',async () => {
  pages(410,{items:[]});
  expect((await syncGoogleCalendar('fixture','test','old')).nextSyncToken).toBeNull();
});
it('não publica página incompleta ou entra em ciclo',async () => {
  pages({items:[meeting],nextPageToken:'x'},{nextPageToken:'x'});
  await expect(syncGoogleCalendar('fixture','test')).rejects.toThrow('Paginação');
  expect(sbRest).not.toHaveBeenCalled();
});
it('busca tarefas após uma página vazia',async () => {
  pages({nextPageToken:'y'},{items:[{id:'y',title:'B'}]});
  expect(await syncGoogleTasks('fixture','test')).toEqual({synced:1});
});
it('propaga indisponibilidade de metadados do Gmail',async () => {
  pages({messages:[{id:'test'}]},503);
  await expect(syncGoogleGmail('fixture','test')).rejects.toThrow('503');
});
it('preserva a precisão do histórico do Gmail',async () => {
  pages({messages:[{id:'a'},{id:'b'}]},{id:'a',historyId:'9007199254740992'},{id:'b',historyId:'9007199254740993'});
  expect((await syncGoogleGmail('fixture','test')).historyId).toBe('9007199254740993');
});
it('não classifica documento fiscal como lixo pelo rodapé', () => {
  const mail = {from:'exemplo',subject:'NFS-e emitida',snippet:'Descadastrar'};
  expect(classifyGmailPriorityBucket(mail)).toBe('acao');
  expect(classifyGmailPriorityBucket({...mail,subject:'Fatura vencida'})).toBe('urgente');
});
it('sinaliza decisão concorrente e não repete o pedido', async () => {
  vi.mocked(sbRest).mockResolvedValueOnce([]);
  const response = await POST(new NextRequest('https://localhost/api/guardian/approvals',
    {method:'POST',body:JSON.stringify({id:'a',action:'reject'})}));
  expect(response.status).toBe(409);
  expect(sbRest).toHaveBeenCalledTimes(1);
});
