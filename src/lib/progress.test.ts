import {it,expect} from 'vitest';
import {progressIndex,activeWindow,studyFields} from './progress';

it('não dá crédito por ausência de faturas nem inventa índice sem leituras',()=>{
  expect(progressIndex(null,null,null,null)).toBeNull();
  expect(progressIndex(0,0,0,null)).toBe(0);
  expect(progressIndex(100,100,100,null)).toBe(100);
  expect(progressIndex(0,0,0,100)).toBe(20);
});
it('conta exatamente uma vez cada dia da janela de 28 dias',()=>{
  expect(activeWindow(['2026-12-01','2026-12-02','2026-12-02','2026-12-30','2026-12-29'],'2026-12-29'))
    .toEqual(['2026-12-02','2026-12-29']);
});
it('mantém só campos de estudo para uso local',()=>{
  const data=studyFields({pesoKg:1, alturaM:2, dormirMeta:'x', exames:['a'], saldo:3, aacHoras:10});
  expect(JSON.stringify(data)).toEqual('{"aacHoras":10}');
});
