'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { evaluatePsicWorkModel, type PsicPhaseId } from './faculdadeHojeModel';

const PSIC_PHASES: Record<
  PsicPhaseId,
  {
    title: string;
    period: string;
    pioneers: string;
    metaphor: string;
    workerView: string;
    keyMilestone: string;
    practiceImpact: string;
  }
> = {
  industrial: {
    title: '1. Psicologia Industrial',
    period: 'Início séc. XX · 1927–1932',
    pioneers: 'Hugo Münsterberg · Elton Mayo (Hawthorne)',
    metaphor: 'Pessoa → adaptada à máquina',
    workerView: 'Foco na tarefa, seleção por testes psicométricos e produtividade individual (visão mecanicista).',
    keyMilestone: 'A Experiência de Hawthorne revelou que grupos informais e fatores psicológicos moldam a produção mais que só a iluminação.',
    practiceImpact: 'Mostrou o limite do mecanicismo ("Tempos Modernos") e abriu caminho para a Escola de Relações Humanas.',
  },
  organizacional: {
    title: '2. Psicologia Organizacional',
    period: 'Anos 1950–1970',
    pioneers: 'Eric Trist · Instituto Tavistock (Minas de Haighmoore)',
    metaphor: 'Máquina → serve à equipe (Sociotécnico)',
    workerView: 'Empresa como sistema sociotécnico: o ser humano não é extensão da máquina — a máquina serve ao trabalhador.',
    keyMilestone: 'Equipes autônomas e diversidade de funções elevaram desempenho e engajamento frente à linha rígida.',
    practiceImpact: 'Passou a analisar estrutura, liderança, cultura e integração entre tecnologia e relações humanas.',
  },
  trabalho: {
    title: '3. Psicologia do Trabalho',
    period: 'Contemporânea',
    pioneers: 'Conceito ampliado de saúde (OMS)',
    metaphor: 'Sujeito integral · Saúde & Sentido',
    workerView: 'Trabalhador como sujeito integral: saúde física/mental, sentido do trabalho e equilíbrio com a vida pessoal.',
    keyMilestone: 'Foco em impactos de globalização, downsizing, reestruturações e prevenção de adoecimento psíquico.',
    practiceImpact: 'Alinha produtividade sustentável com bem-estar, autonomia e direitos do trabalhador.',
  },
};

export function PsicU1EvolucaoLab() {
  const [phase, setPhase] = useState<PsicPhaseId>('industrial');
  const [lightPct, setLightPct] = useState(70);
  const [attention, setAttention] = useState<'alta' | 'baixa'>('alta');
  const [autonomy, setAutonomy] = useState(false);

  const info = PSIC_PHASES[phase];
  const sim = evaluatePsicWorkModel({
    lightPct,
    socialAttention: attention,
    sociotechnicalAutonomy: autonomy,
  });

  // Velocidade real de montagem das peças na animação (maior produtividade = peças fluindo mais rápido!)
  const cycleSec = Math.max(1.1, 4.4 - (sim.productivityIndex / 100) * 3.0);
  const lightAlpha = 0.08 + (lightPct / 100) * 0.42;
  const roomDarkness = 0.62 - (lightPct / 100) * 0.56;

  // Curva de produção desenhada ao vivo no quadro negro de Elton Mayo
  const chartPoints =
    attention === 'alta'
      ? `420,98 446,92 472,82 498,${lightPct <= 25 ? 72 : 66} 524,${autonomy ? 56 : 64}`
      : `420,98 446,102 472,108 498,${lightPct <= 25 ? 118 : 106} 524,${lightPct <= 25 ? 120 : 104}`;

  return (
    <section
      aria-label="Laboratório interativo das 3 Fases da Psicologia do Trabalho e Hawthorne"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface p-4 sm:p-6 space-y-5"
    >
      <div className="border-b border-border/50 pb-3">
        <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
          Unidade I · Experiência de Hawthorne em Ação &amp; 3 Fases Históricas
        </span>
        <h3 className="mt-0.5 text-lg font-bold text-text-primary">
          Veja o Experimento de Hawthorne acontecer ao vivo (1927–1932)
        </h3>
      </div>

      {/* VISUAL 1: Cena Ilustrada Animada onde o experimento ACONTECE DE VERDADE */}
      <div className="overflow-hidden rounded-2xl border border-border/60 bg-[#182226]">
        <svg viewBox="0 0 640 270" className="block w-full" role="img" aria-label="Animação interativa da Experiência de Hawthorne mostrando operárias montando relés, iluminação ajustável, grupo informal e observador Elton Mayo registrando a curva de produção no quadro.">
          {/* Parede da fábrica (tom quente sutil) */}
          <rect x="0" y="0" width="640" height="205" fill="#233036" />
          {/* Piso */}
          <rect x="0" y="205" width="640" height="65" fill="#172024" />
          <line x1="0" y1="205" x2="640" y2="205" stroke="#354850" strokeWidth="2" />

          {/* Janela industrial à esquerda */}
          <rect x="22" y="28" width="96" height="106" rx="6" fill="#3a525e" stroke="#11181b" strokeWidth="3" />
          <line x1="70" y1="28" x2="70" y2="134" stroke="#11181b" strokeWidth="2.5" />
          <line x1="22" y1="81" x2="118" y2="81" stroke="#11181b" strokeWidth="2.5" />

          {/* Quadro negro REAL com a curva de produção desenhada AO VIVO! */}
          <rect x="404" y="26" width="152" height="108" rx="8" fill="#121a1d" stroke="#8a6846" strokeWidth="4" />
          <text x="480" y="44" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#94dfc8" fontFamily="monospace">
            HAWTHORNE · PRODUÇÃO
          </text>
          <line x1="418" y1="122" x2="540" y2="122" stroke="#455a63" strokeWidth="1" />
          <line x1="418" y1="54" x2="418" y2="122" stroke="#455a63" strokeWidth="1" />
          <motion.polyline
            fill="none"
            stroke={attention === 'alta' ? '#94dfc8' : '#f0a8b0'}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={chartPoints}
          />
          <text x="480" y="131" textAnchor="middle" fontSize="8" fill="#9fb4bc" fontFamily="monospace">
            Luz {lightPct}% · Ritmo {sim.productivityIndex}% · Escuta {attention.toUpperCase()}
          </text>

          {/* 3 Luminárias pendentes + cones de luz físicos respondendo ao slider! */}
          {[180, 265, 350].map((lx) => (
            <g key={lx}>
              <line x1={lx} y1="0" x2={lx} y2="32" stroke="#0d1316" strokeWidth="2.5" />
              <polygon
                points={`${lx - 18},44 ${lx + 18},44 ${lx + 68},205 ${lx - 68},205`}
                fill="#ffd88a"
                fillOpacity={lightAlpha}
              />
              <path d={`M ${lx - 20} 44 Q ${lx} 26 ${lx + 20} 44 Z`} fill="#195c48" stroke="#0e2a22" strokeWidth="1.5" />
              <circle cx={lx} cy="46" r="5" fill="#ffe7a8" fillOpacity={0.25 + (lightPct / 100) * 0.75} />
            </g>
          ))}

          {/* Arcos de coesão do grupo informal (só acendem quando Atenção Social = ALTA!) */}
          {attention === 'alta' && (
            <g>
              <motion.path
                d="M 180 128 Q 222 102 265 128"
                fill="none"
                stroke="#94dfc8"
                strokeWidth="2"
                strokeDasharray="4 4"
                animate={{ opacity: [0.35, 0.95, 0.35] }}
                transition={{ duration: 2.2, repeat: Infinity }}
              />
              <motion.path
                d="M 265 128 Q 307 102 350 128"
                fill="none"
                stroke="#94dfc8"
                strokeWidth="2"
                strokeDasharray="4 4"
                animate={{ opacity: [0.35, 0.95, 0.35] }}
                transition={{ duration: 2.2, repeat: Infinity, delay: 0.5 }}
              />
              <rect x="208" y="96" width="114" height="18" rx="9" fill="#143f37" stroke="#94dfc8" strokeWidth="1" />
              <text x="265" y="108" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#94dfc8">
                Grupo informal coeso
              </text>
            </g>
          )}

          {/* 3 Operárias trabalhando na bancada (movimento dos braços + peças andando no ritmo real!) */}
          {[180, 265, 350].map((wx, idx) => (
            <g key={wx}>
              {/* Corpo/ombros */}
              <rect x={wx - 15} y="148" width="30" height="36" rx="10" fill={idx === 1 ? '#94dfc8' : '#9acbf5'} fillOpacity="0.88" />
              {/* Cabeça */}
              <circle cx={wx} cy="134" r="11" fill="#f2cfa0" />
              {/* Braços montando relé em movimento sincronizado à produtividade */}
              <motion.line
                x1={wx - 10}
                y1="164"
                x2={wx - 2}
                y2="177"
                stroke="#f2cfa0"
                strokeWidth="4"
                strokeLinecap="round"
                animate={{ y2: [177, 171, 177] }}
                transition={{ duration: cycleSec * 0.45, repeat: Infinity, delay: idx * 0.2 }}
              />
              <motion.line
                x1={wx + 10}
                y1="164"
                x2={wx + 2}
                y2="177"
                stroke="#f2cfa0"
                strokeWidth="4"
                strokeLinecap="round"
                animate={{ y2: [171, 177, 171] }}
                transition={{ duration: cycleSec * 0.45, repeat: Infinity, delay: idx * 0.2 }}
              />
            </g>
          ))}

          {/* Bancada de montagem */}
          <rect x="132" y="178" width="266" height="12" rx="4" fill="#9e7449" stroke="#5b3e22" strokeWidth="1.5" />
          <rect x="144" y="190" width="8" height="40" fill="#10181b" />
          <rect x="378" y="190" width="8" height="40" fill="#10181b" />

          {/* Relés prontos deslizando pela bancada no ritmo real de produtividade! */}
          {[0, 1, 2].map((pIdx) => (
            <motion.g
              key={`${pIdx}-${cycleSec.toFixed(2)}`}
              animate={{ x: [152, 372] }}
              transition={{ duration: cycleSec, repeat: Infinity, ease: 'linear', delay: (pIdx * cycleSec) / 3 }}
            >
              <rect x="0" y="169" width="16" height="9" rx="2" fill="#e59a54" stroke="#5c3310" strokeWidth="1" />
              <circle cx="8" cy="173" r="2.2" fill="#143f37" />
            </motion.g>
          ))}

          {/* Observador Elton Mayo à direita com prancheta */}
          <g>
            <rect x="556" y="152" width="32" height="52" rx="10" fill="#c6b7f5" fillOpacity="0.88" />
            <circle cx="572" cy="136" r="11" fill="#f2cfa0" />
            {/* Prancheta */}
            <rect x="536" y="162" width="22" height="28" rx="3" fill="#e6dcc6" stroke="#6f5335" strokeWidth="1.5" />
            <text x="572" y="220" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#c6b7f5">
              Elton Mayo
            </text>
            <text x="572" y="232" textAnchor="middle" fontSize="7.5" fill="#9fb4bc">
              {attention === 'alta' ? 'Ouvindo a equipe' : 'Só cronometrando'}
            </text>
          </g>

          {/* Camada sutil de escurecimento físico da sala quando baixa a luz */}
          <rect x="0" y="0" width="640" height="270" fill="#060a0d" fillOpacity={roomDarkness} pointerEvents="none" />
        </svg>
      </div>

      {/* Controles de Hawthorne + Sociotécnico */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-text-secondary">
            Teste abaixar a luz abaixo de <strong>25%</strong> com <strong>Escuta ALTA</strong> e compare o ritmo das peças e a curva no quadro com <strong>Escuta BAIXA</strong>.
          </p>
          {sim.hawthorneObserved && (
            <span
              data-testid="psic-u1-hawthorne-badge"
              className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
            >
              Efeito Hawthorne acontecendo ✓
            </span>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-surface-secondary/60 p-3.5">
            <div className="text-[11px] text-text-muted">Iluminação da Sala</div>
            <div className="mt-1 text-xl font-bold font-mono tabular-nums text-text-primary">{lightPct}%</div>
          </div>
          <div className="rounded-2xl bg-surface-secondary/60 p-3.5">
            <div className="text-[11px] text-text-muted">Desempenho (ilustrativo)</div>
            <div data-testid="psic-u1-prod" className="mt-1 text-xl font-bold font-mono tabular-nums text-text-primary">
              {sim.productivityIndex}%
            </div>
          </div>
          <div className="rounded-2xl bg-surface-secondary/60 p-3.5">
            <div className="text-[11px] text-text-muted">Bem-estar &amp; Autonomia</div>
            <div data-testid="psic-u1-wellbeing" className="mt-1 text-xl font-bold font-mono tabular-nums text-text-primary">
              {sim.wellbeingIndex}%
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 text-xs">
          <label className="rounded-xl border border-border/60 bg-surface-secondary/30 p-3">
            <div className="flex justify-between font-medium"><span>Intensidade da Luz</span><span className="font-mono">{lightPct}%</span></div>
            <input type="range" min={10} max={100} step={5} value={lightPct} onChange={(e) => setLightPct(Number(e.target.value))} className="mt-2 w-full accent-[#d28546]" />
          </label>
          <div className="rounded-xl border border-border/60 bg-surface-secondary/30 p-3 space-y-1.5">
            <span className="font-medium text-text-primary block">Escuta &amp; Grupo (Hawthorne)</span>
            <div className="grid grid-cols-2 gap-1.5">
              {(['alta', 'baixa'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={attention === a}
                  onClick={() => setAttention(a)}
                  className={
                    'rounded-lg border py-1.5 text-[11px] font-semibold ' +
                    (attention === a
                      ? 'border-[#143f37] bg-[#143f37] text-white'
                      : 'border-border bg-surface text-text-secondary')
                  }
                >
                  {a === 'alta' ? 'Alta' : 'Baixa'}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-border/60 bg-surface-secondary/30 p-3 space-y-1.5">
            <span className="font-medium text-text-primary block">Sistema Sociotécnico (Eric Trist)</span>
            <button
              type="button"
              aria-pressed={autonomy}
              onClick={() => setAutonomy((v) => !v)}
              className={
                'w-full rounded-lg border py-1.5 text-[11px] font-semibold ' +
                (autonomy
                  ? 'border-[#143f37] bg-[#143f37] text-white'
                  : 'border-border bg-surface text-text-secondary')
              }
            >
              {autonomy ? 'Autonomia de equipe ligada ✓' : 'Ativar autonomia (Tavistock)'}
            </button>
          </div>
        </div>
      </div>

      {/* VISUAL 2: Linha do tempo comparativa das 3 Fases */}
      <div className="space-y-3 border-t border-border/50 pt-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Fases da Psicologia do Trabalho">
          {(Object.keys(PSIC_PHASES) as PsicPhaseId[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={phase === id}
              onClick={() => {
                setPhase(id);
                if (id === 'industrial') setAutonomy(false);
                if (id !== 'industrial') setAutonomy(true);
              }}
              className={
                'rounded-full px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ' +
                (phase === id
                  ? 'bg-[#143f37] text-white'
                  : 'border border-border bg-surface-secondary/50 text-text-secondary hover:text-text-primary')
              }
            >
              {PSIC_PHASES[id].title}
            </button>
          ))}
        </div>

        <div aria-live="polite" className="grid gap-3 rounded-2xl bg-surface-secondary/50 p-4 sm:grid-cols-2">
          <div>
            <span className="text-[11px] font-mono text-text-muted">{info.period} · {info.pioneers}</span>
            <h4 className="mt-0.5 text-base font-bold text-text-primary">{info.title}</h4>
            <span className="mt-1 inline-block rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-text-primary border border-border/60">
              {info.metaphor}
            </span>
            <p className="mt-2 text-xs leading-relaxed text-text-secondary">{info.workerView}</p>
          </div>
          <div className="border-t border-border/50 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0 text-xs space-y-1.5">
            <p className="text-text-primary"><strong>Marco de prova:</strong> {info.keyMilestone}</p>
            <p className="text-text-secondary"><strong>Na prática:</strong> {info.practiceImpact}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
