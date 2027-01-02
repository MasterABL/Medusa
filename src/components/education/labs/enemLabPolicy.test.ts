import { describe, expect, it } from 'vitest';
import { enemLessonLabs, enemLessonReadiness } from './enemLabPolicy';
describe('ENEM — laboratórios isolados por aula',()=>{
 it('proporcionalidade is isolated',()=>expect(enemLessonLabs('enem-mod-1')).toEqual(['proportionality']));
 it('language is isolated',()=>expect(enemLessonLabs('enem-mod-3')).toEqual(['language']));
 it('statistics is isolated',()=>expect(enemLessonLabs('enem-mod-2')).toEqual(['statistics']));
 it('ecologia never renders a physics lab',()=>expect(enemLessonLabs('enem-v2-ecologia')).toEqual(['ecology']));
 it('Ondulatória only shows its matching wave and electromagnetic experiments',()=>expect(enemLessonLabs('enem-mod-ondulatoria')).toEqual(['waves','spectrum']));
 it('genetics is isolated',()=>expect(enemLessonLabs('enem-v2-genetica')).toEqual(['genetics']));
 it('geometry is isolated',()=>expect(enemLessonLabs('enem-v2-geometria-plana')).toEqual(['geometry']));
 it('electrodynamics is isolated',()=>expect(enemLessonLabs('enem-v2-eletrodinamica')).toEqual(['circuit']));
 it('chemistry lessons render their own visual models',()=>{
  expect(enemLessonLabs('enem-v2-organica')).toEqual(['organica']);
  expect(enemLessonLabs('enem-v2-estequiometria')).toEqual(['estequiometria']);
  expect(enemLessonLabs('enem-v2-solucoes')).toEqual(['solucoes']);
  for(const id of ['enem-mod-5','enem-mod-4',null]) expect(enemLessonLabs(id)).toEqual([]);
 });
 it('the spring and curve experiments are independent',()=>{
  expect(enemLessonLabs('enem-v2-mecanica')).toEqual(['spring']);
  expect(enemLessonLabs('enem-v2-funcoes')).toEqual(['curve']);
 });
});

it('distinguishes available lessons, revisions and drafts in the ENEM catalog', () => {
  expect(enemLessonReadiness('enem-v2-contratualismo')).toBe('available');
  expect(enemLessonReadiness('enem-v2-estequiometria')).toBe('available');
  expect(enemLessonReadiness('enem-v2-organica')).toBe('available');
  expect(enemLessonReadiness('enem-v2-eletrodinamica')).toBe('needs-improvement');
  expect(enemLessonReadiness('enem-v2-geometria-plana')).toBe('needs-improvement');
  expect(enemLessonReadiness('enem-v2-genetica')).toBe('available');
  expect(enemLessonReadiness('enem-v2-ecologia')).toBe('available');
});
