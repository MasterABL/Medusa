import {describe,it,expect} from 'vitest';
import {functions,variations,scenarios,gradeLanguage} from './languageModel';
describe('Linguagens visual',()=>{
 it('seis funções e focos diferentes',()=>{expect(new Set(functions.map(x=>x.id)).size).toBe(6);expect(new Set(functions.map(x=>x.focus)).size).toBe(6)});
 it('quatro variedades',()=>expect(variations).toHaveLength(4));
 it('as pistas estão contidas no texto original',()=>scenarios.forEach(s=>expect(s.text).toContain(s.clue)));
 it('avalia sem aceitar alternativa errada',()=>{expect(gradeLanguage(0,'ref')).toBe(true);expect(gradeLanguage(0,'con')).toBe(false);expect(gradeLanguage(3,'irony')).toBe(true);expect(gradeLanguage(4,'ref')).toBe(false)});
});
