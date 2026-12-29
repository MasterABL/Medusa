import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it, vi } from 'vitest';

// Run the real service worker against an isolated, in-memory browser surface.
function worker() {
  const listeners:Record<string,(event:unknown)=>void> = {};
  const origin = 'https://medusa.test';
  const showNotification = vi.fn();
  const openWindow = vi.fn();
  const caches = {match:vi.fn(async () => 'offline'), keys:async()=>['medusa-shell-v1','other'],delete:vi.fn()};
  runInNewContext(readFileSync('public/sw.js','utf8'), {
    URL, caches, fetch:vi.fn().mockRejectedValue(new Error('offline')),
    self:{location:{origin},registration:{showNotification},clients:{openWindow,matchAll:async()=>[],claim:vi.fn()},
      addEventListener:(key:string,fn:()=>void)=>{listeners[key]=fn;}},
  });
  return {listeners,origin,caches,openWindow,showNotification};
}

it('mantém APIs e login fora do cache e oferece só a página pública sem rede',async()=>{
  const {listeners,origin,caches} = worker();
  const respondWith = vi.fn();
  for (const path of ['/api/financas','/login','/']) {
    listeners.fetch({request:{method:'GET',mode:'navigate',url:origin+path},respondWith});
  }
  expect(respondWith).toHaveBeenCalledTimes(1);
  expect(await respondWith.mock.calls[0][0]).toBe('offline');
  expect(caches.match).toHaveBeenCalledWith('/offline.html');
});
it('limpa apenas versões antigas do próprio shell',async()=>{
  const {listeners,caches} = worker();
  const waitUntil = vi.fn();
  listeners.activate({waitUntil});
  await waitUntil.mock.calls[0][0];
  expect(caches.delete.mock.calls).toEqual([['medusa-shell-v1']]);
});
it('passa identificador de substituição e abre apenas caminho local',async()=>{
  const {listeners,showNotification,openWindow} = worker();
  const waitUntil = vi.fn();
  listeners.push({data:{json:()=>({tag:'medusa-fixture'})},waitUntil});
  expect(showNotification).toHaveBeenCalledWith('Medusa',expect.objectContaining({tag:'medusa-fixture'}));
  for (const url of ['/#agenda','https://other.test']) {
    listeners.notificationclick({notification:{close:vi.fn(),data:{url}},waitUntil});
    await waitUntil.mock.calls.at(-1)?.[0];
  }
  expect(openWindow.mock.calls).toEqual([['/#agenda'],['/']]);
});
