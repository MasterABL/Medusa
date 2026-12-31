import {describe,it,expect} from 'vitest';
import {direct,inverse,scale,successive} from './proportionalityModel';
describe('proporcionalidade e escalas',()=>{
 it('direct ratio remains constant',()=>expect(direct(8)/8).toBe(direct(2)/2));
 it('inverse constant workload',()=>expect(inverse(6)*6).toBe(inverse(3)*3));
 it('scales by dimension',()=>expect(scale(3)).toEqual({length:3,area:9,volume:27}));
 it('successive percent acts on new base',()=>{const x=successive(100,25,-20);expect(x.middle).toBe(125);expect(x.end).toBe(100);expect(x.net).toBe(0)});
 it('opposite equal percentages do not cancel',()=>expect(successive(100,20,-20).end).toBe(96));
});
