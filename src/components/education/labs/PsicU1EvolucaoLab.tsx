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
    workerView:
      'Foco na tarefa, seleção por testes psicométricos e produtividade individual (visão mecanicista).',
    keyMilestone:
      'Os estudos de Hawthorne deram visibilidade a hipóteses sobre grupos informais, condições de trabalho e desempenho.',
    practiceImpact:
      'Mostrou o limite do mecanicismo ("Tempos Modernos") e abriu caminho para a Escola de Relações Humanas.',
  },
  organizacional: {
    title: '2. Psicologia Organizacional',
    period: 'Anos 1950–1970',
    pioneers: 'Eric Trist · Instituto Tavistock (Minas de Haighmoore)',
    metaphor: 'Máquina → serve à equipe (Sociotécnico)',
    workerView:
      'Empresa como sistema sociotécnico: o ser humano não é extensão da máquina — a máquina serve ao trabalhador.',
    keyMilestone:
      'Equipes autônomas e diversidade de funções elevaram desempenho e engajamento frente à linha rígida.',
    practiceImpact:
      'Passou a analisar estrutura, liderança, cultura e integração entre tecnologia e relações humanas.',
  },
  trabalho: {
    title: '3. Psicologia do Trabalho',
    period: 'Contemporânea',
    pioneers: 'Conceito ampliado de saúde (OMS)',
    metaphor: 'Sujeito integral · Saúde & Sentido',
    workerView:
      'Trabalhador como sujeito integral: saúde física/mental, sentido do trabalho e equilíbrio com a vida pessoal.',
    keyMilestone:
      'Foco em impactos de globalização, downsizing, reestruturações e prevenção de adoecimento psíquico.',
    practiceImpact:
      'Alinha produtividade sustentável com bem-estar, autonomia e direitos do trabalhador.',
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

  // Velocidade real de montagem das peças na animação
  const cycleSec = Math.max(1.1, 4.4 - (sim.productivityIndex / 100) * 3.0);
  const lightAlpha = 0.08 + (lightPct / 100) * 0.42;
  const roomDarkness = 0.56 - (lightPct / 100) * 0.5;

  // Curva de produção desenhada ao vivo no quadro negro de Elton Mayo
  const chartPoints =
    attention === 'alta'
      ? `420,98 446,92 472,82 498,${lightPct <= 25 ? 72 : 66} 524,${autonomy ? 54 : 62}`
      : `420,98 446,102 472,108 498,${lightPct <= 25 ? 118 : 106} 524,${lightPct <= 25 ? 120 : 104}`;

  // Narrativa causal clara conectando causa -> efeito na cena
  const causalSummary = sim.hawthorneObserved
    ? 'Neste cenário simulado, o ajuste de escuta sustenta o ritmo mesmo com luz baixa. Que outros fatores seria preciso controlar para testar essa hipótese?'
    : attention === 'alta'
      ? autonomy
        ? 'A simulação atribui índices maiores à combinação de escuta e autonomia. Tavistock é uma referência posterior para discutir a organização do trabalho.'
        : 'Com escuta ativa, o índice sobe pela regra adotada neste modelo didático.'
      : 'Neste modelo, a escuta baixa torna o índice mais sensível à iluminação. Compare os resultados mantendo os demais controles fixos.';

  return (
    <section
      aria-label="Laboratório interativo das 3 Fases da Psicologia do Trabalho e Hawthorne"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface px-4 py-5 sm:px-7 sm:py-7 space-y-7"
    >
      <header className="border-b border-border/50 pb-4 space-y-1">
        <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
          Unidade I · História da Psicologia do Trabalho
        </span>
        <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
          Explore hipóteses inspiradas nos estudos de Hawthorne
        </h3>
        <p className="text-sm text-text-secondary">A cena e os índices são ilustrativos. Luz, pausas, incentivos e composição dos grupos variaram entre os estudos, o que dificulta atribuir as mudanças de desempenho a uma causa isolada.</p>
      </header>

      {/* VISUAL 1: Cena Ilustrada Animada com personagens expressivos + narrativa causal */}
      <div className="space-y-3">
        <div className="overflow-hidden rounded-2xl border border-border/60 bg-[#182226]">
          <svg
            viewBox="0 0 640 278"
            className="block w-full"
            role="img"
            aria-label="Cena ilustrada animada da Experiência de Hawthorne mostrando operárias montando relés, iluminação ajustável, grupo informal e observador Elton Mayo registrando a curva de produção no quadro."
          >
            {/* Parede e piso da fábrica */}
            <rect x="0" y="0" width="640" height="208" fill="#233036" />
            <rect x="0" y="208" width="640" height="70" fill="#172024" />
            <line x1="0" y1="208" x2="640" y2="208" stroke="#354850" strokeWidth="2" />

            {/* Janela industrial à esquerda */}
            <rect x="20" y="28" width="96" height="106" rx="6" fill="#3a525e" stroke="#11181b" strokeWidth="3" />
            <line x1="68" y1="28" x2="68" y2="134" stroke="#11181b" strokeWidth="2.5" />
            <line x1="20" y1="81" x2="116" y2="81" stroke="#11181b" strokeWidth="2.5" />

            {/* Quadro negro com curva de produção ao vivo */}
            <rect x="404" y="24" width="156" height="114" rx="8" fill="#121a1d" stroke="#8a6846" strokeWidth="4" />
            <text x="482" y="43" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#94dfc8" fontFamily="monospace">
              HAWTHORNE · PRODUÇÃO
            </text>
            <line x1="418" y1="122" x2="544" y2="122" stroke="#455a63" strokeWidth="1" />
            <line x1="418" y1="54" x2="418" y2="122" stroke="#455a63" strokeWidth="1" />
            <motion.polyline
              fill="none"
              stroke={attention === 'alta' ? '#94dfc8' : '#f0a8b0'}
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={chartPoints}
            />
            <text x="482" y="133" textAnchor="middle" fontSize="8.8" fill="#bfd3da" fontFamily="monospace">
              Luz {lightPct}% · Ritmo {sim.productivityIndex}% · {attention === 'alta' ? 'Escuta ALTA' : 'Escuta BAIXA'}
            </text>

            {/* 3 Luminárias pendentes + cones de luz */}
            {[176, 262, 348].map((lx) => (
              <g key={lx}>
                <line x1={lx} y1="0" x2={lx} y2="32" stroke="#0d1316" strokeWidth="2.5" />
                <polygon
                  points={`${lx - 18},44 ${lx + 18},44 ${lx + 68},208 ${lx - 68},208`}
                  fill="#ffd88a"
                  fillOpacity={lightAlpha}
                />
                <path
                  d={`M ${lx - 20} 44 Q ${lx} 26 ${lx + 20} 44 Z`}
                  fill="#195c48"
                  stroke="#0e2a22"
                  strokeWidth="1.5"
                />
                <circle
                  cx={lx}
                  cy="46"
                  r="5"
                  fill="#ffe7a8"
                  fillOpacity={0.25 + (lightPct / 100) * 0.75}
                />
              </g>
            ))}

            {/* Arcos de coesão do grupo informal */}
            {attention === 'alta' && (
              <g>
                <motion.path
                  d="M 176 126 Q 219 98 262 126"
                  fill="none"
                  stroke="#94dfc8"
                  strokeWidth="2.2"
                  strokeDasharray="4 4"
                  animate={{ opacity: [0.35, 0.95, 0.35] }}
                  transition={{ duration: 2.2, repeat: Infinity }}
                />
                <motion.path
                  d="M 262 126 Q 305 98 348 126"
                  fill="none"
                  stroke="#94dfc8"
                  strokeWidth="2.2"
                  strokeDasharray="4 4"
                  animate={{ opacity: [0.35, 0.95, 0.35] }}
                  transition={{ duration: 2.2, repeat: Infinity, delay: 0.5 }}
                />
                <rect
                  x="196"
                  y="90"
                  width="132"
                  height="20"
                  rx="10"
                  fill="#143f37"
                  stroke="#94dfc8"
                  strokeWidth="1.2"
                />
                <text x="262" y="103" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#94dfc8">
                  Grupo informal coeso
                </text>
              </g>
            )}

            {/* 3 Operárias com feições expressivas montando relés */}
            {[176, 262, 348].map((wx, idx) => (
              <g key={wx}>
                {/* Cabelo/coque simples */}
                <circle cx={wx} cy="129" r="12.5" fill={idx === 1 ? '#3b2c24' : '#2a211d'} />
                {/* Corpo/avental */}
                <rect
                  x={wx - 16}
                  y="148"
                  width="32"
                  height="36"
                  rx="10"
                  fill={idx === 1 ? '#94dfc8' : '#9acbf5'}
                  fillOpacity="0.9"
                />
                {/* Rosto */}
                <circle cx={wx} cy="134" r="11" fill="#f2cfa0" />
                {/* Olhos */}
                <circle cx={wx - 3.5} cy="133" r="1.4" fill="#1b2428" />
                <circle cx={wx + 3.5} cy="133" r="1.4" fill="#1b2428" />
                {/* Expressão facial reagindo à escuta */}
                {attention === 'alta' ? (
                  <path
                    d={`M ${wx - 3.5} 138 Q ${wx} 141.5 ${wx + 3.5} 138`}
                    fill="none"
                    stroke="#6b4226"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                ) : (
                  <line
                    x1={wx - 3}
                    y1="139.5"
                    x2={wx + 3}
                    y2="139.5"
                    stroke="#6b4226"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                )}
                {/* Braços montando relé no ritmo real */}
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
            <rect x="128" y="178" width="268" height="12" rx="4" fill="#9e7449" stroke="#5b3e22" strokeWidth="1.5" />
            <rect x="140" y="190" width="8" height="40" fill="#10181b" />
            <rect x="376" y="190" width="8" height="40" fill="#10181b" />

            {/* Relés deslizando no ritmo real */}
            {[0, 1, 2].map((pIdx) => (
              <motion.g
                key={`${pIdx}-${cycleSec.toFixed(2)}`}
                animate={{ x: [148, 370] }}
                transition={{
                  duration: cycleSec,
                  repeat: Infinity,
                  ease: 'linear',
                  delay: (pIdx * cycleSec) / 3,
                }}
              >
                <rect x="0" y="169" width="16" height="9" rx="2" fill="#e59a54" stroke="#5c3310" strokeWidth="1" />
                <circle cx="8" cy="173" r="2.2" fill="#143f37" />
              </motion.g>
            ))}

            {/* Observador Elton Mayo com rosto + prancheta */}
            <g>
              <rect x="556" y="152" width="34" height="54" rx="10" fill="#c6b7f5" fillOpacity="0.9" />
              <circle cx="573" cy="136" r="11" fill="#f2cfa0" />
              <circle cx="569.5" cy="135" r="1.3" fill="#1b2428" />
              <circle cx="576.5" cy="135" r="1.3" fill="#1b2428" />
              <path
                d={attention === 'alta' ? 'M 570 140 Q 573 142.5 576 140' : 'M 570 140.5 L 576 140.5'}
                fill="none"
                stroke="#6b4226"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
              <rect x="534" y="162" width="22" height="28" rx="3" fill="#e6dcc6" stroke="#6f5335" strokeWidth="1.5" />
              <text x="573" y="224" textAnchor="middle" fontSize="10" fontWeight="700" fill="#d8cefa">
                Elton Mayo
              </text>
              <text x="573" y="238" textAnchor="middle" fontSize="8.8" fill="#b4c8d0">
                {attention === 'alta' ? 'Ouvindo a equipe' : 'Só cronometrando'}
              </text>
            </g>

            {/* Camada física de iluminação da sala */}
            <rect x="0" y="0" width="640" height="278" fill="#060a0d" fillOpacity={roomDarkness} pointerEvents="none" />
          </svg>
        </div>

        {/* Narrativa causal clara (causa -> efeito) */}
        <div
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-[#278d77] pl-3.5"
        >
          <p className="text-sm leading-relaxed text-text-secondary">
            <strong className="text-text-primary">Como o modelo reagiu:</strong>{' '}
            {causalSummary}
          </p>
          {sim.hawthorneObserved && (
            <span
              data-testid="psic-u1-hawthorne-badge"
              className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
            >
              Escuta alta com iluminação baixa
            </span>
          )}
        </div>
      </div>

      {/* Indicadores + Controles em layout editorial plano */}
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-surface-secondary/55 p-4">
            <div className="text-xs text-text-muted">Iluminação da Sala</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-text-primary">
              {lightPct}%
            </div>
          </div>
          <div className="rounded-2xl bg-surface-secondary/55 p-4">
            <div className="text-xs text-text-muted">Desempenho (ilustrativo)</div>
            <div
              data-testid="psic-u1-prod"
              className="mt-1 text-2xl font-bold font-mono tabular-nums text-text-primary"
            >
              {sim.productivityIndex}%
            </div>
          </div>
          <div className="rounded-2xl bg-surface-secondary/55 p-4">
            <div className="text-xs text-text-muted">Bem-estar &amp; Autonomia</div>
            <div
              data-testid="psic-u1-wellbeing"
              className="mt-1 text-2xl font-bold font-mono tabular-nums text-text-primary"
            >
              {sim.wellbeingIndex}%
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 text-sm">
          <label className="rounded-2xl bg-surface-secondary/40 p-3.5 space-y-2">
            <div className="flex justify-between font-medium">
              <span>Intensidade da Luz</span>
              <span className="font-mono font-bold">{lightPct}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={lightPct}
              onChange={(e) => setLightPct(Number(e.target.value))}
              className="w-full accent-[#d28546]"
            />
          </label>
          <div className="rounded-2xl bg-surface-secondary/40 p-3.5 space-y-2">
            <span className="font-medium text-text-primary block">
              Escuta &amp; Grupo (Hawthorne)
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(['alta', 'baixa'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={attention === a}
                  onClick={() => setAttention(a)}
                  className={
                    'rounded-xl border py-2 text-xs font-semibold transition-colors ' +
                    (attention === a
                      ? 'border-[#143f37] bg-[#143f37] text-white'
                      : 'border-border bg-surface text-text-secondary hover:text-text-primary')
                  }
                >
                  {a === 'alta' ? 'Alta' : 'Baixa'}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-2xl bg-surface-secondary/40 p-3.5 space-y-2">
            <span className="font-medium text-text-primary block">
              Sistema Sociotécnico (Eric Trist)
            </span>
            <button
              type="button"
              aria-pressed={autonomy}
              onClick={() => setAutonomy((v) => !v)}
              className={
                'w-full rounded-xl border py-2 text-xs font-semibold transition-colors ' +
                (autonomy
                  ? 'border-[#143f37] bg-[#143f37] text-white'
                  : 'border-border bg-surface text-text-secondary hover:text-text-primary')
              }
            >
              {autonomy ? 'Autonomia de equipe ligada ✓' : 'Ativar autonomia (Tavistock)'}
            </button>
          </div>
        </div>
      </div>

      {/* VISUAL 2: Linha do tempo comparativa das 3 Fases */}
      <div className="space-y-4 border-t border-border/50 pt-6">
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
                'rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ' +
                (phase === id
                  ? 'bg-[#143f37] text-white'
                  : 'border border-border bg-surface-secondary/40 text-text-secondary hover:text-text-primary')
              }
            >
              {PSIC_PHASES[id].title}
            </button>
          ))}
        </div>

        <div aria-live="polite" className="grid gap-4 sm:grid-cols-2 pt-1">
          <div className="space-y-2">
            <span className="text-xs font-mono text-text-muted">
              {info.period} · {info.pioneers}
            </span>
            <h4 className="text-lg font-bold text-text-primary">{info.title}</h4>
            <span className="inline-block rounded-full bg-surface-secondary px-3 py-1 text-xs font-semibold text-text-primary">
              {info.metaphor}
            </span>
            <p className="text-sm leading-relaxed text-text-secondary">{info.workerView}</p>
          </div>
          <div className="border-t border-border/50 pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0 text-sm space-y-2">
            <p className="text-text-primary leading-relaxed">
              <strong>Marco de prova:</strong> {info.keyMilestone}
            </p>
            <p className="text-text-secondary leading-relaxed">
              <strong>Na prática:</strong> {info.practiceImpact}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
