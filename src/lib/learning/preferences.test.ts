import {expect,it} from 'vitest';
import {displayRule,parseRule,signalKey,visibleSuggestions} from './preferences';
import {validOrigin} from '../maps/location';

it('uma inferência não se torna regra explícita', () => {
  const choice = displayRule('urgent', null);
  expect(parseRule(JSON.stringify({...choice,source:'inferred'}))).toBeNull();
  expect(parseRule(JSON.stringify(choice))).toEqual(choice);
  expect(displayRule('all',choice).replaces).toBe('urgent');
  expect(parseRule('invalid')).toBeNull();
});
it('prioriza urgência e permite corrigir, ocultar e esquecer', () => {
  const rows = [{id:'a'},{id:'b',urgent:true}];
  const choice = displayRule('urgent',null);
  expect(visibleSuggestions(rows,new Set(),choice)).toEqual([rows[1]]);
  expect(visibleSuggestions(rows,new Set(['b']),choice)).toEqual([]);
  expect(visibleSuggestions(rows,new Set(),null)).toEqual([rows[1],rows[0]]);
});
it('descarta endereço, motivo pessoal e chave desconhecida', () => {
  expect(signalKey('maps','route_start','Rua de teste')).toBe('route');
  expect(signalKey('hoje','dismiss','insight_energia-real')).toBe('insight');
  expect(signalKey('hoje','click','segredo')).toBeNull();
});
it('não sugere GPS antigo ou incompleto como origem atual', () => {
  const point = {latitude:1,longitude:2,updated_at:new Date().toISOString()};
  expect(validOrigin(point)).toBe(true);
  expect(validOrigin({...point, longitude:200})).toBe(false);
  expect(validOrigin({...point,updated_at:new Date(Date.now()-16*60000).toISOString()})).toBe(false);
});
