'use client';

import { useState, type FormEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { getTodayBrtIso } from '@/lib/dateBrt';
import { createPrayerRequest, organizePrayers, PRAYER_CATEGORIES, type PrayerRequest, type StudyContinuity } from '@/lib/espiritual/studyContinuity';

interface Props {
  requests: PrayerRequest[];
  writable: boolean;
  update: (change: (state: StudyContinuity) => StudyContinuity) => Promise<boolean>;
}

export function PrayerRequests({ requests, writable, update }: Props) {
  const reduced = useReducedMotion();
  const [invalid, setInvalid] = useState(false);
  const { open, answered, reminders } = organizePrayers(requests, getTodayBrtIso());

  async function addPrayer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const request = createPrayerRequest(crypto.randomUUID(), String(data.get('request') ?? ''),
      String(data.get('category') ?? ''), String(data.get('reminder') ?? ''));
    setInvalid(request === null);
    if (request && await update((state) => ({ ...state, prayers: [request, ...state.prayers] }))) form.reset();
  }

  function renderRequests(items: PrayerRequest[]) {
    return (
      <ul className="orbita-tool-list">
        {items.map((request) => (
          <li key={request.id}>
            <div>
              <p>{request.text}</p>
              <span>{request.category}</span>
              {!request.answered && request.remindOn && (
                <span>{' · Lembrete em ' + request.remindOn.split('-').reverse().join('/')}</span>
              )}
            </div>
            <div className="orbita-tool-actions">
              <button type="button" disabled={!writable} aria-label={(request.answered ? 'Reabrir: ' : 'Marcar como atendido: ') + request.text}
                onClick={() => void update((state) => ({
                  ...state,
                  prayers: state.prayers.map((item) => item.id === request.id ? { ...item, answered: !item.answered } : item),
                }))}>{request.answered ? 'Reabrir' : 'Marcar atendido'}</button>
              <button type="button" disabled={!writable} aria-label={'Remover pedido: ' + request.text}
                onClick={() => void update((state) => ({
                  ...state, prayers: state.prayers.filter((item) => item.id !== request.id),
                }))}>Remover</button>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <motion.section className="orbita-tool-card w-full max-w-2xl text-left" aria-labelledby="oracao-pedidos"
      initial={reduced ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.2 }}>
      <h2 id="oracao-pedidos">Pedidos de oração</h2>
      {reminders.length > 0 && <p className="orbita-tool-reminder">Quando quiser, retome os pedidos com lembrete.</p>}
      {open.length > 0 && renderRequests(open)}
      {answered.length > 0 && <details><summary>Pedidos atendidos ({answered.length})</summary>{renderRequests(answered)}</details>}
      <form className="orbita-tool-group" onSubmit={addPrayer}>
        <fieldset className="orbita-tool-fields" disabled={!writable}>
          <label className="orbita-tool-wide">Pedido<textarea name="request" required maxLength={800} rows={2} /></label>
          <label>Categoria<select name="category">{PRAYER_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
          <label>Lembrete opcional<input name="reminder" type="date" /></label>
          <button type="submit">Adicionar pedido</button>
        </fieldset>
        {invalid && <p role="alert">Confira o pedido e a data do lembrete.</p>}
      </form>
    </motion.section>
  );
}
