import {describe,it,expect} from 'vitest';
import {describeSample,weightedMean,classProbability} from './statisticsModel';
describe('Estatística ENEM',()=>{
 it('sorts even lists and preserves the correct median and mode',()=>{const d=describeSample([12,8,20,10,15,10]);expect(d.ordered).toEqual([8,10,10,12,15,20]);expect(d.median).toBe(11);expect(d.modes).toEqual([10]);expect(d.mean).toBe(12.5)});
 it('outlier moves mean and not median in this dataset',()=>{const a=describeSample([12,8,20,10,15,10]),b=describeSample([12,8,40,10,15,10]);expect(a.median).toBe(b.median);expect(b.mean).toBeGreaterThan(a.mean)});
 it('weighted mean changes with weight',()=>{expect(weightedMean([6,9],[1,2])).toBe(8);expect(weightedMean([6,9],[2,1])).toBe(7)});
 it('condition restricts both numerator and denominator',()=>{expect(classProbability(24,16,6,12,true)).toEqual({num:12,den:16,p:.75,complement:.25});expect(classProbability(24,16,6,12,false).p).toBe(.45)});
 it('rejects impossible numbers and empty sample',()=>{expect(()=>describeSample([])).toThrow();expect(()=>classProbability(24,16,6,17,false)).toThrow()});
});
import {distributeEvenly,amplitude,drawStudent} from './statisticsModel';
describe('Simulação de vendas e amostragem',()=>{
 it('conserva as caixas inteiras ao redistribuir',()=>{const a=[12,8,20,10,15,10],b=distributeEvenly(a);expect(b).toEqual([13,13,13,12,12,12]);expect(describeSample(b).mean).toBe(12.5);expect(amplitude(a)).toBe(12);expect(amplitude(b)).toBe(1)});
 it('sorteia o universo correto e identifica a participação',()=>{expect(drawStudent(24,16,6,12,true,0)).toEqual({night:true,seat:0,participant:true});expect(drawStudent(24,16,6,12,true,.99)).toEqual({night:true,seat:15,participant:false});expect(drawStudent(24,16,6,12,false,0)).toEqual({night:false,seat:0,participant:true})});
});
