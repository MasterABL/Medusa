import { describe, expect, it } from 'vitest';
import { TRACK_DEFINITIONS } from '@/components/education/educationFixtures';
import { getRealModuleLesson } from '@/components/education/admRealLessons';
import { resolveTrackModuleId } from '@/lib/education/contextIsolation';
import { describeFocusLifecycle } from '@/lib/android/focusStatus';
import { layoutConflictColumns } from '@/components/agenda/agendaHelpers';
import { classifyEmailTriage } from '@/lib/email/triageRules';
import type { AgendaItem } from '@/types/agenda';

describe('Acceptance Hardening · Reprodução & Regressão (base PR #53)', () => {
  it('P1 Educação: recomendação de Inglês deve abrir exatamente o nível/módulo anunciado (nunca anunciar B1 e abrir A2)', () => {
    const heroLesson = TRACK_DEFINITIONS.ingles.lesson;
    const resolvedId = resolveTrackModuleId({ track: 'ingles', activeModuleId: null });
    const resolvedLesson = getRealModuleLesson(resolvedId);

    expect(resolvedLesson).not.toBeNull();
    // Se o herói recomenda B1, a aula aberta TEM que ser B1 (não A2!)
    if (/\bB1\b/i.test(`${heroLesson.trackLabel} ${heroLesson.discipline} ${heroLesson.topic}`)) {
      expect(resolvedLesson!.disciplineCode).toBe('ENG-B1');
      expect(resolvedLesson!.discipline).toMatch(/\bB1\b/i);
    } else if (/\bA2\b/i.test(`${heroLesson.trackLabel} ${heroLesson.discipline} ${heroLesson.topic}`)) {
      expect(resolvedLesson!.disciplineCode).toBe('ENG-A2');
      expect(resolvedLesson!.discipline).toMatch(/\bA2\b/i);
    }
    // O tópico anunciado na recomendação deve corresponder ao módulo realmente aberto
    expect(resolvedLesson!.topic.toLowerCase()).toContain(
      heroLesson.topic.split(':')[0].split('·')[0].trim().toLowerCase(),
    );
  });

  it('P1 Educação: recomendação de Ondulatória no ENEM deve abrir aula específica de Ondulatória (nunca aula agregada de Ecologia/Eletrodinâmica)', () => {
    const heroLesson = TRACK_DEFINITIONS.vestibular.lesson;
    const resolvedId = resolveTrackModuleId({ track: 'vestibular', activeModuleId: null });
    const resolvedLesson = getRealModuleLesson(resolvedId);

    expect(resolvedLesson).not.toBeNull();
    if (/ondulat/i.test(heroLesson.topic)) {
      expect(resolvedLesson!.topic).toMatch(/ondulat/i);
      expect(resolvedLesson!.topic).not.toMatch(/ecologia|fun[çc][õo]es org[âa]nicas|eletrodin[âa]mica/i);
    }
  });

  it('P1 Foco: solicitação pendente órfã sem confirmação do celular expira após 15 min (não fica pendente para sempre)', () => {
    const orphanCmd = {
      command: 'enable_dnd',
      status: 'pending',
      duration_minutes: 45,
      created_at: new Date(0).toISOString(),
      reason: 'Foco em tudo · Hoje',
    };
    // 20 minutos depois sem nenhum ACK do aparelho (ainda dentro dos 45 min, mas órfã!)
    const twentyMinLater = 20 * 60_000;
    const lifecycle = describeFocusLifecycle(orphanCmd, twentyMinLater);
    expect(lifecycle.active).toBe(false);
    expect(lifecycle.phase).toBe('expired');
  });

  it('P2 Agenda: eventos curtos de 5 minutos próximos (09:00-09:05 e 09:10-09:15) na WeekView ficam em colunas separadas sem sobreposição visual', () => {
    const makeShort = (id: string, title: string, startTime: string, endTime: string): AgendaItem => ({
      id,
      title,
      kind: 'event',
      domain: 'education',
      categoryId: 'cat-education',
      colorId: 'teal',
      date: '2026-12-28',
      startTime,
      endTime,
      durationMinutes: 5,
      allDay: false,
      status: 'scheduled',
      source: { sourceType: 'task', sourceId: id, sourceLabel: 'QA' },
      createdAt: '2026-12-28T08:00:00Z',
      updatedAt: '2026-12-28T08:00:00Z',
    });

    const items = [
      makeShort('ev-1', 'Aula âncora', '09:00', '09:05'),
      makeShort('ev-2', 'Foco âncora', '09:10', '09:15'),
      makeShort('ev-3', 'Prazo âncora', '09:20', '09:25'),
    ];

    const cols = layoutConflictColumns(items, 55);
    expect(cols.get('ev-1')?.colCount).toBe(3);
    expect(cols.get('ev-2')?.colCount).toBe(3);
    expect(cols.get('ev-3')?.colCount).toBe(3);
    expect(new Set([cols.get('ev-1')?.colIndex, cols.get('ev-2')?.colIndex, cols.get('ev-3')?.colIndex]).size).toBe(3);
  });

  it('P2 E-mail: alertas de vagas (mesmo citando RH/estágio/entrevista) nunca entram como urgente', () => {
    const jobAlert1 = classifyEmailTriage({
      from: 'LinkedIn Job Alerts <jobalerts-noreply@linkedin.com>',
      subject: 'Novas vagas para Estágio em RH e Administração em Jundiaí',
      snippet: 'Confira 12 novas vagas recomendadas para o seu perfil hoje.',
    });
    expect(jobAlert1.bucket).toBe('excluir');

    const jobAlert2 = classifyEmailTriage({
      from: 'InfoJobs <alertas@infojobs.com.br>',
      subject: 'Auxiliar Administrativo / RH - 5 oportunidades',
      snippet: 'Candidate-se às vagas abertas na sua região.',
    });
    expect(jobAlert2.bucket).toBe('excluir');

    const jobAlert3 = classifyEmailTriage({
      from: 'Noreply <no-reply@solides.com.br>',
      subject: 'Alerta de vaga: Assistente de RH',
      snippet: 'Veja vagas compatíveis com seu currículo.',
    });
    expect(jobAlert3.bucket).toBe('excluir');
  });
});
