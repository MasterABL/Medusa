import { describe, expect, it } from 'vitest';
import { parseQuickCapture } from '../quickCaptureParser';

const now = new Date('2026-12-31T23:15:00-03:00');

describe('parseQuickCapture', () => {
  it.each(['', '   ', 'Tarefa:', 'ideia '])('ignora captura vazia (%j)', (input) => {
    expect(parseQuickCapture(input, now)).toBeNull();
  });

  it('preserva o título de tarefas sem prazo', () => {
    expect(parseQuickCapture('   Revisar   a redação  ', now)).toEqual({
      kind: 'task', title: 'Revisar a redação', dueDate: null,
    });
  });

  it('interpreta um prazo relativo pelo dia de Brasília', () => {
    expect(parseQuickCapture('Tarefa: entregar o relatório para hoje', now)).toEqual({
      kind: 'task', title: 'entregar o relatório', dueDate: '2026-12-31',
    });
  });

  it('preserva horário no título de uma tarefa marcada explicitamente', () => {
    expect(parseQuickCapture('Tarefa: enviar material às 18h30', now)).toEqual({
      kind: 'task', title: 'enviar material às 18h30', dueDate: null,
    });
  });

  it('distingue uma duração explícita de um horário', () => {
    expect(parseQuickCapture('Estudar por 2h', now)).toEqual({
      kind: 'task', title: 'Estudar por 2h', dueDate: null,
    });
  });

  it('preserva anotações temporais como texto em ideias', () => {
    expect(parseQuickCapture('IDEIA: Clube de leitura amanhã às 18h30', now)).toEqual({
      kind: 'idea', title: 'Clube de leitura amanhã às 18h30',
    });
  });

  it.each([
    ['Consulta às 18h30', 'Consulta', null, '18:30'],
    ['18h30', '', null, '18:30'],
    ['amanha 14h', '', '2027-01-01', '14:00'],
    ['amanhã às 14h, consulta', 'consulta', '2027-01-01', '14:00'],
    ['Amanhã, consulta às 14h', 'consulta', '2027-01-01', '14:00'],
    ['Consulta depois de amanhã às 9:05', 'Consulta', '2027-01-02', '09:05'],
    ['Consulta 03/01/2027 09h', 'Consulta', '2027-01-03', '09:00'],
    ['Reunião 2027-01-03 18 horas e 30 minutos.', 'Reunião', '2027-01-03', '18:30'],
  ])('extrai o que foi informado em %j', (input, title, date, startTime) => {
    expect(parseQuickCapture(input, now)).toEqual({ kind: 'appointment', title, date, startTime });
  });

  it('mantém em branco o início de um compromisso sem horário', () => {
    expect(parseQuickCapture('Compromisso: consulta amanhã', now)).toEqual({
      kind: 'appointment', title: 'consulta', date: '2027-01-01', startTime: null,
    });
  });

  it.each(['Consulta 24h', 'Consulta 18h60', 'Consulta 31/02/2027 às 14h'])(
    'mantém a entrada com data ou hora inválida (%j)',
    (input) => {
      expect(parseQuickCapture(input, now)).toEqual({ kind: 'task', title: input, dueDate: null });
    },
  );
});
