'use client';

import { useState, type CSSProperties } from 'react';
import Link from 'next/link';
import styles from './identity.module.css';

const directions = [
  { id: 'mare', name: 'Maré', ink: '#123f3b', paper: '#edf7f0', accent: '#94dfc8', character: 'Orgânica e contínua' },
  { id: 'orbita', name: 'Órbita', ink: '#322952', paper: '#f3effa', accent: '#c6b7f5', character: 'Precisa e geométrica' },
  { id: 'aurora', name: 'Aurora', ink: '#532e36', paper: '#fff3eb', accent: '#f2cfa0', character: 'Quente e editorial' },
] as const;

export default function BrandLab() {
  const [selected, setSelected] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const direction = directions[selected];
  const theme = { '--ink': direction.ink, '--paper': direction.paper, '--accent': direction.accent } as CSSProperties;

  return (
    <main className={styles.lab}>
      <Link href="/#hoje" className={styles.back}>← Voltar para Hoje</Link>
      <h1>Identidade Medusa</h1>
      <fieldset className={styles.choices}>
        <legend>Compare o mesmo momento em três direções</legend>
        <div className={styles.options}>
          {directions.map(({ id, name, character, accent }, index) => (
            <label key={id} className={styles.option} style={{ '--swatch': accent } as CSSProperties}>
              <input type="radio" name="direction" checked={index === selected}
                onChange={() => setSelected(index)} />
              <span><strong>{name}</strong><small>{character}</small></span>
            </label>
          ))}
        </div>
      </fieldset>
      <section aria-label={direction.name} className={styles.scene} style={theme}>
        <div key={direction.id} className={styles.content} data-direction={direction.id}>
          <header className={styles.brand}>
            <svg width="48" height="48" viewBox="0 0 64 64" aria-hidden="true">
              {direction.id === 'mare' ? <image href="/icons/mare.svg" width="64" height="64" /> :
                direction.id === 'orbita' ? <g fill="none" stroke="currentColor" strokeWidth="3">
                  {[30, 90, 150].map(angle => <ellipse key={angle} cx="32" cy="32" rx="28" ry="11" transform={`rotate(${angle} 32 32)`} />)}
                </g> : <path fill="currentColor" d="M4 36a28 28 0 0 1 56 0ZM7 41h50l-6 5H13ZM17 51h30l-7 5H24Z" />}
            </svg>
            <span>Medusa</span>
          </header>
          <div className={styles.moment}>
            <small>Hoje · Exemplo de rotina</small>
            <h2>Uma pausa para revisar</h2>
            <p>Retome as anotações da última aula em 15 minutos.</p>
            <button aria-expanded={expanded} aria-controls="lab-review-detail" type="button"
              onClick={() => setExpanded(value => !value)}>
              {expanded ? 'Recolher plano' : 'Ver plano de revisão'}
            </button>
            <div id="lab-review-detail" hidden={!expanded} className={styles.detail}>
              <ol>
                <li>Relembre a ideia principal sem consultar.</li>
                <li>Compare sua resposta com as anotações.</li>
                <li>Escolha um ponto para revisar amanhã.</li>
              </ol>
            </div>
          </div>
        </div>
      </section>
      <p className={styles.note}>A comparação usa um exemplo. Órbita é a identidade aplicada nesta versão.</p>
    </main>
  );
}
