'use client';

import Link from 'next/link';
import { useSystemReducedMotion } from '@/lib/useSystemReducedMotion';
import { useEffect, useRef, useState } from 'react';
import { m, MotionConfig } from 'framer-motion';
import { IslandSurface, type IslandTone } from '@/components/motion/IslandSurface';
import { domainTides, motionEase, motionSpring, motionTime } from '@/lib/medusaMotion';
import { playFeedback } from '@/lib/audioFeedback';
import styles from './motion-lab.module.css';

const scenarios = [
  ['rest', 'Repouso'], ['context', 'Contexto'], ['study', 'Estudo'], ['focus', 'Foco'],
  ['voice', 'Voz'], ['microphone', 'Microfone'], ['processing', 'Processamento'], ['sync', 'Sincronização'],
  ['playback', 'Reprodução'], ['success', 'Sucesso'], ['attention', 'Atenção'], ['error', 'Falha'], ['offline', 'Offline'],
] as const;

const areas = [
  ['hoje', 'Hoje', 'Agora e ao longo do dia'],
  ['agenda', 'Agenda', 'Tempo em perspectiva'],
  ['educacao', 'Estudo', 'Do conceito à prática'],
  ['financas', 'Finanças', 'Entradas e saídas'],
  ['corpo', 'Corpo', 'Atividade e recuperação'],
  ['guardian', 'Guardian', 'Do evento à decisão'],
  ['espiritual', 'Espiritual', 'Tempo para contemplar'],
] as const;

const springNames = { precise: 'Precisa', elastic: 'Elástica', soft: 'Suave' } as const;
const points = [[20, 80, 48, 97, 66], [67, 31, 52, 38, 74]];

export default function MotionLab() {
  const [area, setArea] = useState<(typeof areas)[number][0]>('hoje');
  const [tone, setTone] = useState<IslandTone>('context');
  const [spring, setSpring] = useState<keyof typeof motionSpring>('elastic');
  const [quick, setQuick] = useState(false);
  const [ready, setReady] = useState(false);
  const [still, setStill] = useState(false);
  const [sound, setSound] = useState(false);
  const [spread, setSpread] = useState(false);
  const [dataset, setDataset] = useState(0);
  const [progress, setProgress] = useState(36);
  const [panel, setPanel] = useState<'dialog' | 'sheet'>('dialog');
  const [mood, setMood] = useState<'repouso' | 'curiosidade' | 'celebração'>('repouso');
  const dialog = useRef<HTMLDialogElement>(null);
  const osReduced = useSystemReducedMotion();
  const reduced = Boolean(still || osReduced);
  const activeArea = areas.find(([id]) => id === area) ?? areas[0];
  const activeTone = scenarios.find(([id]) => id === tone)?.[1] ?? 'Contexto';

  useEffect(() => { setReady(true); }, []);

  useEffect(() => {
    if (!quick) return;
    const timeout = window.setTimeout(() => {
      setTone('success');
      setQuick(false);
    }, 2800);
    return () => window.clearTimeout(timeout);
  }, [quick]);

  function chooseTone(next: IslandTone) {
    setQuick(false);
    setTone(next);
    if (sound) {
      playFeedback(next === 'error' ? 'error' : next === 'success' ? 'success' : 'toggle');
    }
  }

  function openPanel(next: typeof panel) {
    setPanel(next);
    dialog.current?.showModal();
    if (sound) playFeedback('open');
  }

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
      <main className={`motion-lab ${styles.lab}`} data-still={reduced} data-ready={ready} data-tide={domainTides[area]}>
        <header className={styles.header}>
          <div className={styles.brand}>
            <img src="/icons/mare.svg" alt="" width="40" height="40" />
            <div><strong>Medusa</strong><span>Laboratório de movimento</span></div>
          </div>
          <Link href="/">Voltar ao Medusa <span aria-hidden="true">↗</span></Link>
        </header>

        <div className={styles.grid}>
          <section className={styles.stage} aria-label="Prévia de contexto">
            <div className={styles.stageCopy}>
              <h1>Maré em movimento</h1>
              <p>Explore como a Island muda de forma e como cada guia assume seu próprio ritmo.</p>
            </div>
            <div className={styles.islandSlot}>
              <IslandSurface
                tide={domainTides[area]}
                mobile
                still={reduced}
                spring={motionSpring[spring]}
                view={{
                  title: activeTone,
                  tone,
                  badge: 'Demonstração',
                  detail: quick ? 'O cronômetro da demonstração está em andamento.' : activeArea[2],
                  progress: tone === 'study' || tone === 'focus' ? progress / 100 : undefined,
                  action: { label: 'Alternar confirmação', run: () => chooseTone(tone === 'success' ? 'context' : 'success') },
                }}
              />
            </div>
            <nav className={styles.areas} aria-label="Guias de demonstração">
              {areas.map(([id, label]) => (
                <button key={id} className="motion-nav-item" aria-pressed={area === id} onClick={() => setArea(id)}>
                  {area === id && <m.span className="motion-selection" layoutId={reduced ? undefined : 'lab-area'} transition={motionSpring[spring]} />}
                  <span>{label}</span>
                </button>
              ))}
            </nav>
            <div key={area} className={`${styles.domain} motion-local-enter`} data-domain={area}>
              <span>{activeArea[1]}</span><h2>{activeArea[2]}</h2>
            </div>
          </section>

          <aside className={styles.controls} aria-label="Controles do laboratório">
            <div>
              <h2>Dynamic Island</h2>
              <div className={styles.choices}>
                {scenarios.map(([id, label]) => <button key={id} aria-pressed={tone === id} onClick={() => chooseTone(id)}>{label}</button>)}
              </div>
            </div>
            <div>
              <h2>Resposta e preferência</h2>
              <label className={styles.select}>Curva de expansão
                <select value={spring} onChange={(event) => setSpring(event.target.value as typeof spring)}>
                  {Object.entries(springNames).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </label>
              <label className={styles.check}><input type="checkbox" checked={reduced} disabled={Boolean(osReduced)} onChange={(event) => setStill(event.target.checked)} /> Movimento reduzido</label>
              <label className={styles.check}><input type="checkbox" checked={sound} onChange={(event) => setSound(event.target.checked)} /> Sons de demonstração</label>
              <label className={styles.select}>Progresso da sessão <output>{progress}%</output>
                <input type="range" min="0" max="100" value={progress} onChange={(event) => { setProgress(event.target.valueAsNumber); chooseTone('study'); }} />
              </label>
              <button className={styles.primary} onClick={() => { setTone('processing'); setQuick(true); }}>Executar demonstração de carregamento</button>
            </div>
          </aside>
        </div>

        <section className={styles.bench} aria-label="Comparações interativas">
          <article>
            <h2>Geometria compartilhada</h2>
            <div className={styles.cards} data-spread={spread}>
              {['Agora', 'Próximo', 'Depois'].map((title) => (
                <m.div key={title} className={styles.card} layout={reduced ? false : 'position'} transition={motionSpring[spring]}>{title}</m.div>
              ))}
            </div>
            <button onClick={() => setSpread((value) => !value)} aria-pressed={spread}>Reorganizar cartões</button>
          </article>
          <article>
            <h2>Painéis e botões</h2>
            <p>Compare abertura central, entrada inferior e retorno de foco.</p>
            <div className={styles.choices}>
              <m.button whileTap={reduced ? undefined : { scale: 0.97 }} onClick={() => openPanel('dialog')}>Abrir modal</m.button>
              <m.button whileTap={reduced ? undefined : { scale: 0.97 }} onClick={() => openPanel('sheet')}>Abrir painel inferior</m.button>
            </div>
          </article>
          <article>
            <h2>Gráfico em transição</h2>
            <svg className={styles.chart} viewBox="0 0 240 126" role="img" aria-label={`Série de demonstração: ${points[dataset].join(', ')}`}>
              {points[dataset].map((value, index) => (
                <m.rect
                  key={index} x={12 + index * 46} width="28" rx="8" fill="currentColor" initial={false}
                  animate={{ height: value, y: 115 - value }}
                  transition={reduced ? { duration: 0 } : { duration: motionTime.expressive, ease: motionEase }}
                />
              ))}
            </svg>
            <button onClick={() => setDataset((value) => 1 - value)}>Alternar série</button>
          </article>
          <article>
            <h2>Mascote Maré</h2>
            <div className={styles.mascot}>
              <m.img
                src="/icons/mare.svg" alt="" width="60" height="60" initial={false}
                animate={reduced ? { rotate: 0, y: 0 } : { rotate: mood === 'curiosidade' ? -9 : mood === 'celebração' ? 10 : 0, y: mood === 'celebração' ? -9 : 0 }}
                transition={motionSpring[spring]}
              />
              <div className={styles.choices}>
                {(['repouso', 'curiosidade', 'celebração'] as const).map((value) => <button key={value} aria-pressed={mood === value} onClick={() => setMood(value)}>{value}</button>)}
              </div>
            </div>
          </article>
        </section>
        <dialog ref={dialog} className={styles.dialog} data-panel={panel} aria-labelledby="lab-dialog-title">
          <div className={panel === 'sheet' ? 'motion-sheet' : 'motion-local-enter'}>
            <h2 id="lab-dialog-title">{panel === 'sheet' ? 'Painel inferior' : 'Modal'}</h2>
            <p>Pressione Esc ou use o botão abaixo para voltar.</p>
            <form method="dialog"><button autoFocus>Fechar</button></form>
          </div>
        </dialog>
      </main>
    </MotionConfig>
  );
}
