import {describe,it,expect} from 'vitest';
import {advanceEcology,initialEcology,energyLevels} from './ecologyModel';
const run=(o:number,n:number,steps:number)=>Array.from({length:steps}).reduce<ReturnType<typeof advanceEcology>>(s=>advanceEcology(s,o,n),initialEcology);
describe('aquatic ecological lab',()=>{
it('clean water does not kill fish',()=>expect(run(0,0,80).alive).toBe(12));
it('oil exposure progressively causes mortality, not instant death',()=>{expect(run(100,0,1).alive).toBe(12);expect(run(100,0,8).alive).toBeLessThan(12);expect(run(100,0,20).alive).toBe(0)});
it('nutrients first increase algae then deplete oxygen',()=>{const s=run(0,100,24);expect(s.algae).toBeGreaterThan(80);expect(s.oxygen).toBeLessThan(30);expect(s.alive).toBeLessThan(12)});
it('cleanup does not revive fish',()=>{let s=run(90,0,10);let n=s.alive;for(let i=0;i<40;i++)s=advanceEcology(s,0,0);expect(s.alive).toBeLessThanOrEqual(n)});
it('illustrative energy transfer follows a decreasing pyramid',()=>expect(energyLevels().map(Math.round)).toEqual([10000,1000,100,10]));
});
