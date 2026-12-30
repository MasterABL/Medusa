import {describe,it,expect} from 'vitest';
import {advanceFactory} from './FactoryVisualLesson';
const start={minute:0,queue:0,finished:0};
describe('fluxo industrial didático',()=>{
 it('acumula exatamente três peças por minuto quando chegada=6 e prensa=3',()=>expect(advanceFactory(advanceFactory(start,6,3),6,3)).toEqual({minute:2,queue:6,finished:6}));
 it('produção puxada no mesmo ritmo evita acúmulo',()=>expect(advanceFactory(start,3,3)).toEqual({minute:1,queue:0,finished:3}));
 it('consome o estoque restante e respeita acabamento',()=>expect(advanceFactory({minute:2,queue:6,finished:6},0,9)).toEqual({minute:3,queue:0,finished:12}));
 it('não cria produto se não houver entrada nem fila',()=>expect(advanceFactory(start,0,3)).toEqual({minute:1,queue:0,finished:0}));
});
