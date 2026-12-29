'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { getTodayBrtIso } from '@/lib/dateBrt';
import { useLocalWorkspace } from '@/lib/personalOs/useLocalWorkspace';
import {
  EMPTY_BODY_ROUTINE, WEEKDAYS, BODY_SOURCE_LABEL, createCareEntry, createWorkoutPlanEntry, nextCareDate,
  numberInRange, restRemaining, startRest, type BodyRoutine,
} from '@/lib/corpo/bodyModules';

const formatNumber = new Intl.NumberFormat('pt-BR');
const shortDate = (date: string) => date.slice(5).split('-').reverse().join('/');
const field = (data: FormData, name: string) => String(data.get(name) ?? '');

function RestTimer() {
  const [clock, setClock] = useState<{ deadline: number; now: number } | null>(null);
  const remaining = clock ? restRemaining(clock.deadline, clock.now) : null;
  const deadline = clock?.deadline;

  useEffect(() => {
    if (deadline === undefined) return;
    const tick = () => {
      const now = Date.now();
      setClock({ deadline, now });
      if (now >= deadline) window.clearInterval(interval);
    };
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [deadline]);

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const now = Date.now();
    const duration = numberInRange(field(new FormData(event.currentTarget), 'duration'), 1, 3600);
    const end = duration === null ? null : startRest(duration, now);
    if (end !== null) setClock({ deadline: end, now });
  }

  return (
    <div className="orbita-tool-group">
      <h3>Descanso entre séries</h3>
      <form className="orbita-tool-actions" onSubmit={start}>
        <label>Segundos<input name="duration" type="number" min="1" max="3600" step="1" required /></label>
        <button type="submit">{remaining !== null && remaining > 0 ? 'Reiniciar' : 'Iniciar'}</button>
        {remaining !== null && remaining > 0 && <button type="button" onClick={() => setClock(null)}>Parar</button>}
      </form>
      {remaining !== null && remaining > 0 && (
        <div role="timer" className="font-mono tabular-nums">
          {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
        </div>
      )}
      <div role="status">{remaining === 0 ? 'Descanso concluído.' : ''}</div>
    </div>
  );
}

export function BodySource({ source }: { source: keyof typeof BODY_SOURCE_LABEL }) {
  return <span className="orbita-tool-source" data-source={source}>{BODY_SOURCE_LABEL[source]}</span>;
}

export function CorpoModulesGrid({ hydration, recovery }: { hydration: ReactNode; recovery: ReactNode }) {
  const { value, update, ready, saving, error } = useLocalWorkspace('corpo:routines:v1', EMPTY_BODY_ROUTINE);
  const reduced = useReducedMotion();
  const [invalid, setInvalid] = useState(false);
  const today = getTodayBrtIso();
  const [mealDate, setMealDate] = useState('');
  const meals = value.meals.filter((meal) => meal.date === (mealDate || today));
  const pastMealDates = Array.from(new Set(value.meals.map((meal) => meal.date)))
    .filter((date) => date !== today).sort().reverse();
  const motionProps = {
    initial: reduced ? false as const : { opacity: 0, y: 5 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduced ? 0 : 0.2 },
  };

  function submit(makeChange: (data: FormData) => ((current: BodyRoutine) => BodyRoutine) | null) {
    return async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const form = event.currentTarget;
      const change = makeChange(new FormData(form));
      setInvalid(change === null);
      if (change && await update(change)) form.reset();
    };
  }

  return (
    <>
      {error && <p role="alert">Armazenamento local indisponível para treino, cuidados e refeições.</p>}
      {invalid && <p role="alert">Confira os campos do registro.</p>}
      <div className="orbita-body-detail orbita-tool-grid">
        <motion.section {...motionProps} className="orbita-tool-card" aria-labelledby="corpo-treino">
          <h2 id="corpo-treino">Treino</h2>
          <div className="orbita-tool-group">
            <h3>Planejamento semanal</h3>
            {ready && !value.workouts.length && <p>Nenhum exercício planejado.</p>}
            {WEEKDAYS.map((day) => {
              const workouts = value.workouts.filter((workout) => workout.day === day);
              if (!workouts.length) return null;
              return (
                <div key={day} className="orbita-tool-group">
                  <strong>{day}</strong>
                  <ul className="orbita-tool-list">
                    {workouts.map(({ id, exercise, sets, reps, loadKg }) => (
                      <li key={id}>
                        <div><strong>{exercise}</strong><p>{sets} séries × {reps} repetições · {loadKg === null ? 'Sem carga informada' : formatNumber.format(loadKg) + ' kg'}</p></div>
                        <button type="button" disabled={saving} aria-label={'Remover ' + exercise} onClick={() => void update((current) => ({
                          ...current, workouts: current.workouts.filter((item) => item.id !== id),
                        }))}>Remover</button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
            <details>
              <summary>Adicionar exercício</summary>
              <form onSubmit={submit((data) => {
                const entry = createWorkoutPlanEntry(crypto.randomUUID(), field(data, 'day'), field(data, 'exercise'),
                  field(data, 'sets'), field(data, 'reps'), field(data, 'load'));
                return entry && ((current) => ({ ...current, workouts: [...current.workouts, entry] }));
              })}>
                <fieldset disabled={!ready || saving} className="orbita-tool-fields">
                  <label>Dia<select name="day">{WEEKDAYS.map((day) => <option key={day}>{day}</option>)}</select></label>
                  <label>Exercício<input name="exercise" required maxLength={80} /></label>
                  <label>Séries<input name="sets" type="number" min="1" max="99" required /></label>
                  <label>Repetições<input name="reps" type="number" min="1" max="999" required /></label>
                  <label>Carga (kg)<input name="load" type="number" min="0" max="9999" step="any" /></label>
                  <button type="submit">Salvar exercício</button>
                </fieldset>
              </form>
            </details>
          </div>
          <RestTimer />
        </motion.section>

        <motion.section {...motionProps} className="orbita-tool-card" aria-labelledby="corpo-cuidados">
          <h2 id="corpo-cuidados">Cuidados</h2>
          {ready && !value.care.length && <p>Nenhuma rotina cadastrada.</p>}
          <ul className="orbita-tool-list">
            {value.care.map(({ id, category, name, everyDays, lastDone }) => {
              const next = nextCareDate(lastDone, everyDays);
              return (
                <li key={id}>
                  <div>
                    <strong>{name}</strong>
                    <p>{category} · {everyDays === 1 ? 'Diário' : 'A cada ' + everyDays + ' dias'}</p>
                    {lastDone && next && <p>Feito em {shortDate(lastDone)} · Próximo em {shortDate(next)}</p>}
                  </div>
                  <div className="orbita-tool-actions">
                    <button type="button" disabled={saving || lastDone === today} aria-label={'Registrar ' + name + ' hoje'} onClick={() => void update((current) => ({
                      ...current, care: current.care.map((item) => item.id === id ? { ...item, lastDone: today } : item),
                    }))}>{lastDone === today ? 'Feito hoje' : 'Registrar hoje'}</button>
                    <button type="button" disabled={saving} aria-label={'Remover ' + name} onClick={() => void update((current) => ({
                      ...current, care: current.care.filter((item) => item.id !== id),
                    }))}>Remover</button>
                  </div>
                </li>
              );
            })}
          </ul>
          <details>
            <summary>Adicionar cuidado</summary>
            <form onSubmit={submit((data) => {
              const entry = createCareEntry(crypto.randomUUID(), field(data, 'category'), field(data, 'name'), field(data, 'frequency'));
              return entry && ((current) => ({ ...current, care: [...current.care, entry] }));
            })}>
              <fieldset disabled={!ready || saving} className="orbita-tool-fields">
                <label>Tipo<select name="category"><option>Capilar</option><option>Pessoal</option></select></label>
                <label>Cuidado<input name="name" required maxLength={80} /></label>
                <label>Frequência (dias)<input name="frequency" type="number" min="1" max="365" required /></label>
                <button type="submit">Salvar cuidado</button>
              </fieldset>
            </form>
          </details>
        </motion.section>

        <motion.section {...motionProps} className="orbita-tool-card" aria-labelledby="corpo-alimentacao">
          <h2 id="corpo-alimentacao">Alimentação</h2>
          {hydration}
          <div className="orbita-tool-group">
            <h3>Refeições</h3>
            {(pastMealDates.length > 0 || mealDate) && <label>Dia das refeições
              <select value={mealDate} onChange={(event) => setMealDate(event.target.value)}>
                <option value="">Hoje</option>
                {mealDate && !pastMealDates.includes(mealDate) && <option value={mealDate}>{shortDate(mealDate)}</option>}
                {pastMealDates.map((date) => <option key={date} value={date}>{date.split('-').reverse().join('/')}</option>)}
              </select>
            </label>}
            {ready && !meals.length && <p>Nenhuma refeição registrada.</p>}
            <ul className="orbita-tool-list">
              {meals.map(({ id, description }) => <li key={id}>
                <span>{description}</span>
                <button type="button" disabled={saving} aria-label={'Remover refeição: ' + description} onClick={() => void update((current) => ({
                  ...current, meals: current.meals.filter((item) => item.id !== id),
                }))}>Remover</button>
              </li>)}
            </ul>
            {!mealDate && <form onSubmit={submit((data) => {
              const description = field(data, 'meal').trim();
              if (!description) return null;
              const id = crypto.randomUUID();
              return (current) => ({ ...current, meals: [...current.meals, { id, date: today, description }] });
            })}>
              <fieldset disabled={!ready || saving} className="orbita-tool-fields">
                <label>Refeição<input name="meal" required maxLength={160} /></label>
                <button type="submit">Registrar refeição</button>
              </fieldset>
            </form>}
          </div>
        </motion.section>

        <motion.section {...motionProps} className="orbita-tool-card" aria-labelledby="corpo-recuperacao">
          <h2 id="corpo-recuperacao">Recuperação</h2>
          {recovery}
        </motion.section>
      </div>
    </>
  );
}
