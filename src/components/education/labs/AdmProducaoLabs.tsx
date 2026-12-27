'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playFeedback } from '@/lib/audioFeedback';
import { LabStageFrame } from './LabStageFrame';
import { InteractiveOperationsLab } from '../InteractiveOperationsLab';

/* ============================================================================
 * UNIDADE I (fac-mod-1): Máquina do Tempo Industrial (Artesão → Massa → Enxuta)
 * ============================================================================ */
function EraProducaoLab() {
  const [era, setEra] = useState<'artesao' | 'massa' | 'enxuta'>('artesao');
  const [visited, setVisited] = useState<string[]>(['artesao']);

  const eras = {
    artesao: {
      year: '1750',
      label: 'Produção Artesanal',
      accent: '#FBBF24',
      lead: '1 mestre faz tudo do começo ao fim: alta personalização, mas lento e caro.',
      cost: 92,
      stock: 15,
      variety: 95,
      speed: 18,
      facts: ['Ferramentas manuais', 'Cliente acompanha de perto', 'Baixo volume / preço alto'],
    },
    massa: {
      year: '1913',
      label: 'Massa (Taylor & Ford)',
      accent: '#38BDF8',
      lead: 'Linha de montagem, tarefas repetitivas e estoques gigantes para nunca parar a fábrica.',
      cost: 32,
      stock: 94,
      variety: 14,
      speed: 88,
      facts: ['Ford T "qualquer cor, desde que preto"', 'Alto estoque de peças paradas', 'Escala gigantesca e preço baixo'],
    },
    enxuta: {
      year: '1970+',
      label: 'Enxuta (Toyota / Lean)',
      accent: '#71DBD2',
      lead: 'Produção puxada (Kanban/JIT): só faz o que o cliente pediu, com zero desperdício e variedade.',
      cost: 28,
      stock: 18,
      variety: 86,
      speed: 84,
      facts: ['Estoques mínimos (Just-in-Time)', 'Equipes multifuncionais + Kaizen', 'Alta variedade sem perder qualidade'],
    },
  };

  const cur = eras[era];
  const handleSelect = (id: 'artesao' | 'massa' | 'enxuta') => {
    setEra(id);
    setVisited((prev) => (prev.includes(id) ? prev : [...prev, id]));
    playFeedback('toggle');
  };

  return (
    <LabStageFrame
      badge="Unidade I · Máquina do Tempo Industrial"
      title="Do Artesão à Toyota: veja a fábrica se transformar"
      subtitle="Compare os 3 grandes modelos produtivos da história na prática — observe o estoque parado, o custo e a variedade mudarem na cena."
      mission="Explore as 3 eras (Artesanal, Massa e Enxuta) para comparar como a Toyota resolveu o estoque gigante do Fordismo."
      missionDone={visited.length === 3}
      accentHex={cur.accent}
    >
      {/* Seletor de Era com indicador spring layoutId */}
      <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-white/[0.04] border border-white/10">
        {(['artesao', 'massa', 'enxuta'] as const).map((id) => {
          const item = eras[id];
          const active = era === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              className={`relative py-2.5 px-3 rounded-xl text-center transition-colors ${
                active ? 'text-[#0D1311] font-bold' : 'text-white/75 hover:text-white'
              }`}
            >
              {active && (
                <motion.div
                  layoutId="era-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="absolute inset-0 rounded-xl"
                  style={{ backgroundColor: item.accent }}
                />
              )}
              <span className="relative z-10 text-[10px] font-mono block opacity-80">{item.year}</span>
              <span className="relative z-10 text-[12px] sm:text-[13px] block truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Cena SVG Ilustrada por Era */}
      <div className="rounded-2xl bg-[#080E0C] border border-white/10 p-4 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={era}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.22 }}
          >
            <svg viewBox="0 0 700 185" className="w-full h-auto block" role="img" aria-label={`Cena visual ${cur.label}`}>
              {era === 'artesao' && (
                <g>
                  <rect x="60" y="110" width="210" height="45" rx="8" fill="#292214" stroke="#FBBF24" strokeWidth="1.8" />
                  <text x="165" y="137" textAnchor="middle" fill="#FDE68A" fontSize="13" fontWeight="bold">Bancada Única do Mestre</text>
                  <circle cx="165" cy="68" r="20" fill="#FBBF24" opacity="0.25" stroke="#FBBF24" strokeWidth="2" />
                  <text x="165" y="73" textAnchor="middle" fill="#FDE68A" fontSize="12" fontFamily="monospace">1x</text>
                  <path d="M295 100 L405 100" stroke="#FBBF24" strokeWidth="2.5" strokeDasharray="6 6" />
                  <polygon points="405,94 420,100 405,106" fill="#FBBF24" />
                  <rect x="440" y="64" width="200" height="74" rx="14" fill="#1E1B12" stroke="#FBBF24" strokeWidth="1.6" />
                  <text x="540" y="96" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="bold">1 Peça Sob Medida</text>
                  <text x="540" y="118" textAnchor="middle" fill="#FBBF24" fontSize="11" fontFamily="monospace">Exclusiva · Cara · Lenta</text>
                </g>
              )}

              {era === 'massa' && (
                <g>
                  {/* Pilha gigante de estoque parado */}
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <rect
                      key={i}
                      x={42 + (i % 3) * 26}
                      y={122 - Math.floor(i / 3) * 22}
                      width="22"
                      height="18"
                      rx="3"
                      fill="#F59E0B"
                      opacity="0.85"
                    />
                  ))}
                  <text x="80" y="55" textAnchor="middle" fill="#FBBF24" fontSize="10" fontFamily="monospace" fontWeight="bold">
                    ESTOQUE GIGANTE
                  </text>

                  {/* Linha reta Ford */}
                  <line x1="150" y1="110" x2="640" y2="110" stroke="#38BDF8" strokeWidth="8" strokeLinecap="round" opacity="0.3" />
                  {[200, 320, 440, 560].map((x, idx) => (
                    <g key={x}>
                      <rect x={x - 36} y="82" width="72" height="54" rx="10" fill="#10212B" stroke="#38BDF8" strokeWidth="1.6" />
                      <text x={x} y="106" textAnchor="middle" fill="#E0F2FE" fontSize="11" fontWeight="bold">Posto {idx + 1}</text>
                      <text x={x} y="123" textAnchor="middle" fill="#38BDF8" fontSize="9.5" fontFamily="monospace">1 tarefa fixa</text>
                    </g>
                  ))}
                  <text x="395" y="164" textAnchor="middle" fill="#7DD3FC" fontSize="11" fontFamily="monospace">
                    Produção empurrada: 100% padronizado · Zero variedade · Baixo custo por unidade
                  </text>
                </g>
              )}

              {era === 'enxuta' && (
                <g>
                  {/* Célula em U Lean */}
                  <path d="M120 60 L120 130 Q120 155 155 155 L425 155 Q460 155 460 130 L460 60" fill="none" stroke="#71DBD2" strokeWidth="5" opacity="0.55" />
                  {[
                    { x: 120, y: 78, lbl: 'Célula 1' },
                    { x: 215, y: 145, lbl: 'Qualidade' },
                    { x: 365, y: 145, lbl: 'Flexível' },
                    { x: 460, y: 78, lbl: 'Entrega JIT' },
                  ].map((n) => (
                    <g key={n.lbl}>
                      <rect x={n.x - 42} y={n.y - 18} width="84" height="36" rx="10" fill="#11241F" stroke="#71DBD2" strokeWidth="1.6" />
                      <text x={n.x} y={n.y + 4} textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="bold">{n.lbl}</text>
                    </g>
                  ))}
                  {/* Cartão Kanban puxando */}
                  <rect x="520" y="58" width="140" height="72" rx="14" fill="#132922" stroke="#34D399" strokeWidth="1.8" />
                  <text x="590" y="86" textAnchor="middle" fill="#34D399" fontSize="11" fontFamily="monospace" fontWeight="bold">CARTÃO KANBAN</text>
                  <text x="590" y="106" textAnchor="middle" fill="#FFFFFF" fontSize="11.5">Cliente PUXA</text>
                  <text x="590" y="121" textAnchor="middle" fill="#94A3B8" fontSize="9.5">Só produz o vendido</text>
                </g>
              )}
            </svg>
          </motion.div>
        </AnimatePresence>

        <p className="text-[12.5px] text-white/80 mt-2">{cur.lead}</p>
      </div>

      {/* 4 Medidores Animados Spring */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Custo Unitário', val: cur.cost, color: '#FB7185' },
          { label: 'Estoque Parado', val: cur.stock, color: '#FBBF24' },
          { label: 'Variedade', val: cur.variety, color: '#A78BFA' },
          { label: 'Velocidade', val: cur.speed, color: '#71DBD2' },
        ].map((m) => (
          <div key={m.label} className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
            <div className="flex justify-between text-[11px] font-mono">
              <span className="text-white/65">{m.label}</span>
              <span className="font-bold text-white">{m.val}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: m.color }}
                animate={{ width: `${m.val}%` }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {cur.facts.map((f) => (
          <span key={f} className="px-3 py-1 rounded-full bg-white/[0.05] border border-white/10 text-[11.5px] text-white/85">
            ✦ {f}
          </span>
        ))}
      </div>
    </LabStageFrame>
  );
}

/* ============================================================================
 * UNIDADE II (fac-mod-2): Radar Polar 5 Objetivos de Desempenho + Os 4 Vs
 * ============================================================================ */
function QuatroVsRadarLab() {
  const [preset, setPreset] = useState<'fabrica' | 'hospital' | 'fastfood' | 'alfaiate'>('fabrica');
  const presets = {
    fabrica: {
      name: 'Fábrica Toppan / Inapel',
      accent: '#71DBD2',
      scores: [85, 78, 90, 58, 88], // Qualidade, Velocidade, Confiabilidade, Flexibilidade, Custo
      vs: { volume: 88, variedade: 35, variacao: 40, visibilidade: 20 },
      note: 'Alto volume e baixa visibilidade do cliente final → foco pesado em Custo, Confiabilidade de prazo e Qualidade padrão.',
    },
    hospital: {
      name: 'Pronto-Socorro / Hospital',
      accent: '#FB7185',
      scores: [98, 92, 95, 86, 35],
      vs: { volume: 55, variedade: 92, variacao: 90, visibilidade: 95 },
      note: 'Variedade e visibilidade altíssimas (o cliente está dentro da operação!). Qualidade (vida) e Velocidade vencem Custo.',
    },
    fastfood: {
      name: 'Fast-Food (McDonald’s)',
      accent: '#FBBF24',
      scores: [82, 96, 88, 35, 92],
      vs: { volume: 95, variedade: 22, variacao: 65, visibilidade: 78 },
      note: 'Altíssimo volume + baixa variedade de cardápio → padronização extrema para Velocidade e Custo baixo.',
    },
    alfaiate: {
      name: 'Ateliê / Alfaiataria',
      accent: '#A78BFA',
      scores: [94, 30, 75, 98, 25],
      vs: { volume: 15, variedade: 96, variacao: 50, visibilidade: 88 },
      note: 'Baixo volume e variedade máxima → Flexibilidade e Qualidade artesanal no topo, com Custo unitário alto.',
    },
  };

  const [explored, setExplored] = useState<string[]>(['fabrica']);
  const cur = presets[preset];
  const axes = ['Qualidade', 'Velocidade', 'Confiabilidade', 'Flexibilidade', 'Custo'];

  // Calcula os 5 vértices do polígono polar (centro 140,130, raio 92)
  const cx = 140;
  const cy = 130;
  const maxR = 88;
  const pointAt = (idx: number, pct: number) => {
    const angle = (-90 + idx * 72) * (Math.PI / 180);
    const r = (pct / 100) * maxR;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  };
  const polygonStr = cur.scores
    .map((val, i) => {
      const p = pointAt(i, val);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <LabStageFrame
      badge="Unidade II · Radar Polar de Slack & Os 4 Vs"
      title="Como os 4 Vs moldam os 5 Objetivos de Desempenho"
      subtitle="Nenhuma empresa consegue ser nota 100 nos 5 objetivos ao mesmo tempo. Escolha 4 operações reais e veja o polígono se deformar ao vivo."
      mission="Compare pelo menos 3 tipos de empresa acima para ver como Volume e Variedade mudam a prioridade de Custo vs. Flexibilidade."
      missionDone={explored.length >= 3}
      accentHex={cur.accent}
    >
      <div className="flex flex-wrap gap-2">
        {(['fabrica', 'hospital', 'fastfood', 'alfaiate'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setPreset(k);
              setExplored((prev) => (prev.includes(k) ? prev : [...prev, k]));
              playFeedback('toggle');
            }}
            className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold border transition-all ${
              preset === k
                ? 'bg-white text-[#0D1311] border-white shadow-sm'
                : 'bg-white/[0.05] text-white/75 border-white/10 hover:text-white'
            }`}
          >
            {presets[k].name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_1.15fr] gap-5 items-center">
        {/* Radar Polar SVG */}
        <div className="rounded-2xl bg-[#080E0C] border border-white/10 p-3 flex items-center justify-center">
          <svg viewBox="0 0 280 260" className="w-full max-w-[270px] h-auto" role="img" aria-label="Radar dos 5 objetivos de desempenho">
            {[25, 50, 75, 100].map((ring) => (
              <polygon
                key={ring}
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.12"
                strokeWidth="1"
                points={[0, 1, 2, 3, 4]
                  .map((i) => {
                    const p = pointAt(i, ring);
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join(' ')}
              />
            ))}
            {axes.map((lbl, i) => {
              const p = pointAt(i, 100);
              const lp = pointAt(i, 120);
              return (
                <g key={lbl}>
                  <line x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#FFFFFF" strokeOpacity="0.12" />
                  <text x={lp.x} y={lp.y + 3} textAnchor="middle" fill="#CBD5E1" fontSize="10" fontFamily="monospace">
                    {lbl}
                  </text>
                </g>
              );
            })}
            <motion.polygon
              animate={{ points: polygonStr }}
              transition={{ type: 'spring', stiffness: 220, damping: 22 }}
              fill={cur.accent}
              fillOpacity="0.25"
              stroke={cur.accent}
              strokeWidth="2.4"
            />
          </svg>
        </div>

        {/* Os 4 Vs + Análise */}
        <div className="flex flex-col gap-3">
          <span className="text-[11px] font-mono uppercase tracking-wider text-white/60 font-bold">
            Perfil dos 4 Vs · {cur.name}
          </span>
          {(
            [
              { k: 'volume', label: '1. Volume (escala)', val: cur.vs.volume },
              { k: 'variedade', label: '2. Variedade (itens diferentes)', val: cur.vs.variedade },
              { k: 'variacao', label: '3. Variação da demanda (picos)', val: cur.vs.variacao },
              { k: 'visibilidade', label: '4. Visibilidade (contato c/ cliente)', val: cur.vs.visibilidade },
            ] as const
          ).map((v) => (
            <div key={v.k} className="space-y-1">
              <div className="flex justify-between text-[12px]">
                <span className="text-white/85">{v.label}</span>
                <span className="font-mono font-bold" style={{ color: cur.accent }}>{v.val}%</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: cur.accent }}
                  animate={{ width: `${v.val}%` }}
                  transition={{ type: 'spring', stiffness: 240, damping: 24 }}
                />
              </div>
            </div>
          ))}
          <p className="text-[12.5px] text-white/80 bg-white/[0.04] border border-white/10 rounded-xl p-3 mt-1 leading-relaxed">
            {cur.note}
          </p>
        </div>
      </div>
    </LabStageFrame>
  );
}

/* ============================================================================
 * UNIDADE III (fac-mod-3): Planta Baixa Interativa dos 4 Tipos de Layout
 * ============================================================================ */
function LayoutPlantaBaixaLab() {
  const [layout, setLayout] = useState<'posicional' | 'funcional' | 'celular' | 'produto'>('funcional');

  const specs = {
    posicional: {
      title: 'Posicional (Posição Fixa)',
      example: 'Estaleiro (Navio), Avião, Obra Civil',
      distance: 14,
      flexibility: 95,
      volume: 15,
      accent: '#FBBF24',
      desc: 'O produto é grande ou delicado demais para se mover: máquinas, materiais e equipe vão até ele.',
    },
    funcional: {
      title: 'Funcional (Por Processo)',
      example: 'Hospital, Oficina, Supermercado',
      distance: 120,
      flexibility: 88,
      volume: 42,
      accent: '#A78BFA',
      desc: 'Máquinas parecidas ficam agrupadas por setor. Muita flexibilidade, mas as peças/clientes fazem zigue-zague longo!',
    },
    celular: {
      title: 'Celular (Célula em U)',
      example: 'Fábrica Lean, Mini-célula de Montagem',
      distance: 32,
      flexibility: 72,
      volume: 74,
      accent: '#71DBD2',
      desc: 'Junta numa mesma célula as máquinas de uma família de produtos: corta drasticamente a distância percorrida sem perder flexibilidade.',
    },
    produto: {
      title: 'Por Produto (Em Linha)',
      example: 'Montadora de Carros, Engarrafadora',
      distance: 22,
      flexibility: 18,
      volume: 98,
      accent: '#38BDF8',
      desc: 'Estações na sequência exata da montagem. Fluxo reto, altíssimo volume e menor custo — mas difícil mudar de produto.',
    },
  };

  const cur = specs[layout];

  return (
    <LabStageFrame
      badge="Unidade III · Planta Baixa Animada"
      title="Os 4 Tipos de Arranjo Físico (Layout) na Prática"
      subtitle="Veja o trajeto real das peças no chão de fábrica em cada layout e compare a distância percorrida."
      mission="Encontre um layout que reduza o trajeto das peças para menos de 40 metros mantendo boa flexibilidade (dica: teste Celular!)."
      missionDone={layout === 'celular'}
      accentHex={cur.accent}
    >
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(
          [
            { key: 'posicional', short: 'Posicional' },
            { key: 'funcional', short: 'Funcional' },
            { key: 'celular', short: 'Celular' },
            { key: 'produto', short: 'Por Produto' },
          ] as const
        ).map(({ key: k, short }) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setLayout(k);
              playFeedback('toggle');
            }}
            className={`px-3 py-2 rounded-xl text-[12px] font-semibold border transition-all text-left ${
              layout === k
                ? 'bg-white text-[#0D1311] border-white'
                : 'bg-white/[0.04] text-white/75 border-white/10 hover:text-white'
            }`}
          >
            {short}
          </button>
        ))}
      </div>

      {/* Mapa SVG da Planta Baixa */}
      <div className="rounded-2xl bg-[#080E0C] border border-white/10 p-3">
        <svg viewBox="0 0 680 185" className="w-full h-auto block" role="img" aria-label={`Planta baixa layout ${cur.title}`}>
          {/* Grade sutil de chão de fábrica */}
          <rect x="12" y="12" width="656" height="161" rx="14" fill="none" stroke="#FFFFFF" strokeOpacity="0.08" strokeDasharray="4 4" />

          {layout === 'posicional' && (
            <g>
              <rect x="240" y="55" width="200" height="75" rx="16" fill="#2A2210" stroke="#FBBF24" strokeWidth="2.2" />
              <text x="340" y="90" textAnchor="middle" fill="#FEF3C7" fontSize="14" fontWeight="bold">PRODUTO FIXO (Navio / Obra)</text>
              <text x="340" y="110" textAnchor="middle" fill="#FBBF24" fontSize="10.5" fontFamily="monospace">Não se move do lugar</text>
              {[
                { x: 110, y: 50, tx: 235, ty: 78, lbl: 'Solda' },
                { x: 110, y: 135, tx: 235, ty: 110, lbl: 'Pintura' },
                { x: 570, y: 50, tx: 445, ty: 78, lbl: 'Elétrica' },
                { x: 570, y: 135, tx: 445, ty: 110, lbl: 'Inspeção' },
              ].map((r) => (
                <g key={r.lbl}>
                  <line x1={r.x} y1={r.y} x2={r.tx} y2={r.ty} stroke="#FBBF24" strokeWidth="2" strokeDasharray="5 4" />
                  <circle cx={r.x} cy={r.y} r="22" fill="#1C1917" stroke="#FBBF24" strokeWidth="1.4" />
                  <text x={r.x} y={r.y + 4} textAnchor="middle" fill="#FFF" fontSize="10">{r.lbl}</text>
                </g>
              ))}
            </g>
          )}

          {layout === 'funcional' && (
            <g>
              {[
                { x: 60, y: 28, lbl: 'Setor Corte' },
                { x: 480, y: 28, lbl: 'Setor Dobra' },
                { x: 60, y: 118, lbl: 'Setor Pintura' },
                { x: 480, y: 118, lbl: 'Setor Inspeção' },
              ].map((b) => (
                <g key={b.lbl}>
                  <rect x={b.x} y={b.y} width="140" height="44" rx="10" fill="#1B1629" stroke="#A78BFA" strokeWidth="1.5" />
                  <text x={b.x + 70} y={b.y + 26} textAnchor="middle" fill="#EDE9FE" fontSize="11.5" fontWeight="bold">{b.lbl}</text>
                </g>
              ))}
              {/* Zigue-zague caótico típico do layout funcional */}
              <motion.path
                d="M200 50 L480 50 L200 140 L480 140"
                fill="none"
                stroke="#F472B6"
                strokeWidth="3"
                strokeDasharray="8 6"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.85, ease: 'easeInOut' }}
              />
              <text x="340" y="96" textAnchor="middle" fill="#F9A8D4" fontSize="11" fontFamily="monospace" fontWeight="bold">
                Fluxo em zigue-zague (120m!)
              </text>
            </g>
          )}

          {layout === 'celular' && (
            <g>
              <motion.path
                d="M150 55 L150 135 Q150 155 180 155 L500 155 Q530 155 530 135 L530 55"
                fill="none"
                stroke="#71DBD2"
                strokeWidth="4"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.7 }}
              />
              {[
                { x: 150, y: 60, lbl: '1. Corte' },
                { x: 250, y: 145, lbl: '2. Dobra' },
                { x: 430, y: 145, lbl: '3. Pintura' },
                { x: 530, y: 60, lbl: '4. Saída' },
              ].map((s) => (
                <g key={s.lbl}>
                  <rect x={s.x - 48} y={s.y - 18} width="96" height="36" rx="10" fill="#102420" stroke="#71DBD2" strokeWidth="1.6" />
                  <text x={s.x} y={s.y + 4} textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="bold">{s.lbl}</text>
                </g>
              ))}
              <text x="340" y="92" textAnchor="middle" fill="#71DBD2" fontSize="12" fontFamily="monospace" fontWeight="bold">
                CÉLULA EM U · 1 operador atende várias etapas (32m)
              </text>
            </g>
          )}

          {layout === 'produto' && (
            <g>
              <motion.line
                x1="70"
                y1="95"
                x2="610"
                y2="95"
                stroke="#38BDF8"
                strokeWidth="4.5"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.6 }}
              />
              {[120, 265, 410, 555].map((x, i) => (
                <g key={x}>
                  <rect x={x - 50} y="72" width="100" height="46" rx="10" fill="#0F202D" stroke="#38BDF8" strokeWidth="1.8" />
                  <text x={x} y="99" textAnchor="middle" fill="#E0F2FE" fontSize="11.5" fontWeight="bold">Estação {i + 1}</text>
                </g>
              ))}
              <text x="340" y="148" textAnchor="middle" fill="#7DD3FC" fontSize="11" fontFamily="monospace">
                Fluxo 100% linear (22m) · Velocidade máxima · Baixa flexibilidade
              </text>
            </g>
          )}
        </svg>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[12px]">
        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
          <span className="text-[10px] font-mono uppercase text-white/55 block">Trajeto médio da peça</span>
          <span className="text-lg font-bold font-mono" style={{ color: cur.accent }}>{cur.distance} metros</span>
        </div>
        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
          <span className="text-[10px] font-mono uppercase text-white/55 block">Flexibilidade</span>
          <span className="text-lg font-bold font-mono text-white">{cur.flexibility}%</span>
        </div>
        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
          <span className="text-[10px] font-mono uppercase text-white/55 block">Exemplo clássico</span>
          <span className="text-[12.5px] font-semibold text-white">{cur.example}</span>
        </div>
      </div>

      <p className="text-[12.5px] text-white/80 leading-relaxed">{cur.desc}</p>
    </LabStageFrame>
  );
}

/* ============================================================================
 * UNIDADE IV (fac-mod-4): Explosão da Árvore do Produto (BOM) & Cálculo MRP
 * ============================================================================ */
function ArvoreMrpLab() {
  const [demandBikes, setDemandBikes] = useState(50);
  const [stockWheels, setStockWheels] = useState(30);
  const [stockFrames, setStockFrames] = useState(10);

  // Produto Pai: 1 Bicicleta = 1 Quadro + 2 Rodas (cada Roda = 1 Pneu + 1 Aro)
  const grossFrames = demandBikes * 1;
  const netFrames = Math.max(0, grossFrames - stockFrames);
  const grossWheels = demandBikes * 2;
  const netWheels = Math.max(0, grossWheels - stockWheels);
  const netTires = netWheels; // 1 pneu por roda líquida

  return (
    <LabStageFrame
      badge="Unidade IV · Árvore do Produto (BOM) & Explosão MRP"
      title="Veja o MRP explodir um pedido em Ordens de Compra"
      subtitle="Mude a demanda de Bicicletas (Item Pai) e os estoques em mão — o MRP desconta automaticamente o que já existe no almoxarifado."
      mission="Ajuste a demanda para 80 bicicletas e confira quantas Rodas líquidas (descontando estoque) o MRP manda comprar."
      missionDone={demandBikes === 80}
      accentHex="#71DBD2"
    >
      <div className="rounded-2xl bg-[#080E0C] border border-white/10 p-3">
        <svg viewBox="0 0 680 210" className="w-full h-auto block" role="img" aria-label="Árvore do produto BOM e explosão MRP">
          {/* Conexões Pai → Filhos */}
          <line x1="340" y1="62" x2="175" y2="105" stroke="#71DBD2" strokeWidth="2" opacity="0.6" />
          <line x1="340" y1="62" x2="505" y2="105" stroke="#71DBD2" strokeWidth="2" opacity="0.6" />
          <line x1="505" y1="150" x2="505" y2="172" stroke="#FBBF24" strokeWidth="2" opacity="0.6" />

          {/* Nível 0: Produto Pai */}
          <rect x="230" y="14" width="220" height="50" rx="12" fill="#132924" stroke="#71DBD2" strokeWidth="2" />
          <text x="340" y="36" textAnchor="middle" fill="#71DBD2" fontSize="10" fontFamily="monospace" fontWeight="bold">NÍVEL 0 · ITEM PAI</text>
          <text x="340" y="54" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="bold">Bicicleta · Pedido: {demandBikes} un</text>

          {/* Nível 1 Esquerda: Quadro (1x) */}
          <rect x="55" y="102" width="240" height="56" rx="12" fill="#141C24" stroke="#38BDF8" strokeWidth="1.6" />
          <text x="175" y="121" textAnchor="middle" fill="#7DD3FC" fontSize="10" fontFamily="monospace">NÍVEL 1 · Quadro (×1)</text>
          <text x="175" y="138" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="bold">
            Bruta {grossFrames} − Est {stockFrames} = Comprar {netFrames}
          </text>
          <text x="175" y="152" textAnchor="middle" fill="#94A3B8" fontSize="9.5" fontFamily="monospace">Lead Time: pedir 2 sem antes</text>

          {/* Nível 1 Direita: Roda (2x) */}
          <rect x="385" y="102" width="240" height="56" rx="12" fill="#231D12" stroke="#FBBF24" strokeWidth="1.6" />
          <text x="505" y="121" textAnchor="middle" fill="#FDE68A" fontSize="10" fontFamily="monospace">NÍVEL 1 · Roda (×2 por bike!)</text>
          <text x="505" y="138" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="bold">
            Bruta {grossWheels} − Est {stockWheels} = Montar {netWheels}
          </text>
          <text x="505" y="152" textAnchor="middle" fill="#FBBF24" fontSize="9.5" fontFamily="monospace">Lead Time: pedir 1 sem antes</text>

          {/* Nível 2: Pneu */}
          <rect x="385" y="170" width="240" height="32" rx="8" fill="#18181B" stroke="#A78BFA" strokeWidth="1.3" />
          <text x="505" y="190" textAnchor="middle" fill="#DDD6FE" fontSize="11" fontFamily="monospace" fontWeight="bold">
            NÍVEL 2 · Pneus a comprar: {netTires} un
          </text>
        </svg>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
        <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
          <div className="flex justify-between"><span>Demanda de Bicicletas</span><span className="font-mono font-bold text-medusa-primary">{demandBikes} un</span></div>
          <input type="range" min={10} max={120} step={10} value={demandBikes} onChange={(e) => setDemandBikes(Number(e.target.value))} className="w-full accent-[#71DBD2] cursor-pointer" />
        </label>
        <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
          <div className="flex justify-between"><span>Estoque de Quadros</span><span className="font-mono font-bold text-sky-300">{stockFrames} un</span></div>
          <input type="range" min={0} max={60} step={5} value={stockFrames} onChange={(e) => setStockFrames(Number(e.target.value))} className="w-full accent-[#38BDF8] cursor-pointer" />
        </label>
        <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
          <div className="flex justify-between"><span>Estoque de Rodas</span><span className="font-mono font-bold text-amber-300">{stockWheels} un</span></div>
          <input type="range" min={0} max={100} step={10} value={stockWheels} onChange={(e) => setStockWheels(Number(e.target.value))} className="w-full accent-[#FBBF24] cursor-pointer" />
        </label>
      </div>
    </LabStageFrame>
  );
}

/* ============================================================================
 * UNIDADE V (fac-mod-5): Gargalos/Takt Time + Rede PERT-CPM Interativa
 * ============================================================================ */
function PertCpmAndOpsLab() {
  const [mode, setMode] = useState<'pert' | 'ops'>('pert');
  const [durB, setDurB] = useState(6); // Caminho superior: A(2) → B(durB) → D(3)
  const [durC, setDurC] = useState(4); // Caminho inferior: A(2) → C(durC) → E(4)

  const pathTop = 2 + durB + 3;
  const pathBot = 2 + durC + 4;
  const topIsCritical = pathTop >= pathBot;
  const botIsCritical = pathBot >= pathTop;
  const projectDays = Math.max(pathTop, pathBot);
  const slack = Math.abs(pathTop - pathBot);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-surface-secondary/70 border border-border/70 w-fit">
        <button
          type="button"
          onClick={() => {
            setMode('pert');
            playFeedback('toggle');
          }}
          className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold transition-colors ${
            mode === 'pert' ? 'bg-medusa-primary text-[#1C2420]' : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          Rede PERT-CPM (Caminho Crítico)
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('ops');
            playFeedback('toggle');
          }}
          className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold transition-colors ${
            mode === 'ops' ? 'bg-medusa-primary text-[#1C2420]' : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          Linha de Produção &amp; Gargalo
        </button>
      </div>

      {mode === 'ops' ? (
        <InteractiveOperationsLab />
      ) : (
        <LabStageFrame
          badge="Unidade V · Rede PERT-CPM & Caminho Crítico"
          title="Descubra qual atraso trava o projeto inteiro (Folga = 0)"
          subtitle="Mude a duração das etapas B e C: o caminho mais longo acende em vermelho como o Caminho Crítico."
          mission="Faça o caminho inferior (A → C → E) virar o novo Caminho Crítico aumentando a duração de C!"
          missionDone={botIsCritical && !topIsCritical}
          accentHex="#FB7185"
        >
          <div className="rounded-2xl bg-[#080E0C] border border-white/10 p-3">
            <svg viewBox="0 0 680 185" className="w-full h-auto block" role="img" aria-label="Rede PERT-CPM interativa">
              {/* Arestas superiores */}
              <line x1="110" y1="92" x2="245" y2="48" stroke={topIsCritical ? '#FB7185' : '#475569'} strokeWidth={topIsCritical ? 3.2 : 2} />
              <line x1="335" y1="48" x2="435" y2="48" stroke={topIsCritical ? '#FB7185' : '#475569'} strokeWidth={topIsCritical ? 3.2 : 2} />
              <line x1="515" y1="48" x2="585" y2="92" stroke={topIsCritical ? '#FB7185' : '#475569'} strokeWidth={topIsCritical ? 3.2 : 2} />

              {/* Arestas inferiores */}
              <line x1="110" y1="92" x2="245" y2="136" stroke={botIsCritical ? '#FB7185' : '#475569'} strokeWidth={botIsCritical ? 3.2 : 2} />
              <line x1="335" y1="136" x2="435" y2="136" stroke={botIsCritical ? '#FB7185' : '#475569'} strokeWidth={botIsCritical ? 3.2 : 2} />
              <line x1="515" y1="136" x2="585" y2="92" stroke={botIsCritical ? '#FB7185' : '#475569'} strokeWidth={botIsCritical ? 3.2 : 2} />

              {/* Nó A */}
              <rect x="28" y="68" width="84" height="48" rx="12" fill="#2A141A" stroke="#FB7185" strokeWidth="2" />
              <text x="70" y="90" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="bold">A · Início</text>
              <text x="70" y="106" textAnchor="middle" fill="#FDA4AF" fontSize="10.5" fontFamily="monospace">2 dias</text>

              {/* Nó B */}
              <rect x="245" y="24" width="94" height="48" rx="12" fill={topIsCritical ? '#2A141A' : '#131D1A'} stroke={topIsCritical ? '#FB7185' : '#71DBD2'} strokeWidth="2" />
              <text x="292" y="45" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="bold">B · Compras</text>
              <text x="292" y="61" textAnchor="middle" fill={topIsCritical ? '#FDA4AF' : '#71DBD2'} fontSize="10.5" fontFamily="monospace">{durB} dias</text>

              {/* Nó D */}
              <rect x="430" y="24" width="90" height="48" rx="12" fill={topIsCritical ? '#2A141A' : '#131D1A'} stroke={topIsCritical ? '#FB7185' : '#71DBD2'} strokeWidth="2" />
              <text x="475" y="45" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="bold">D · Setup</text>
              <text x="475" y="61" textAnchor="middle" fill={topIsCritical ? '#FDA4AF' : '#71DBD2'} fontSize="10.5" fontFamily="monospace">3 dias</text>

              {/* Nó C */}
              <rect x="245" y="112" width="94" height="48" rx="12" fill={botIsCritical ? '#2A141A' : '#131D1A'} stroke={botIsCritical ? '#FB7185' : '#71DBD2'} strokeWidth="2" />
              <text x="292" y="133" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="bold">C · Molde</text>
              <text x="292" y="149" textAnchor="middle" fill={botIsCritical ? '#FDA4AF' : '#71DBD2'} fontSize="10.5" fontFamily="monospace">{durC} dias</text>

              {/* Nó E */}
              <rect x="430" y="112" width="90" height="48" rx="12" fill={botIsCritical ? '#2A141A' : '#131D1A'} stroke={botIsCritical ? '#FB7185' : '#71DBD2'} strokeWidth="2" />
              <text x="475" y="133" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="bold">E · Teste</text>
              <text x="475" y="149" textAnchor="middle" fill={botIsCritical ? '#FDA4AF' : '#71DBD2'} fontSize="10.5" fontFamily="monospace">4 dias</text>

              {/* Fim */}
              <circle cx="615" cy="92" r="28" fill="#132924" stroke="#71DBD2" strokeWidth="2" />
              <text x="615" y="89" textAnchor="middle" fill="#71DBD2" fontSize="10" fontFamily="monospace">PRAZO</text>
              <text x="615" y="104" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="bold">{projectDays}d</text>
            </svg>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
            <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
              <div className="flex justify-between"><span>Duração Etapa B (Superior: {pathTop}d)</span><span className="font-mono font-bold">{durB} dias</span></div>
              <input type="range" min={2} max={10} value={durB} onChange={(e) => setDurB(Number(e.target.value))} className="w-full accent-[#FB7185] cursor-pointer" />
            </label>
            <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
              <div className="flex justify-between"><span>Duração Etapa C (Inferior: {pathBot}d)</span><span className="font-mono font-bold">{durC} dias</span></div>
              <input type="range" min={2} max={10} value={durC} onChange={(e) => setDurC(Number(e.target.value))} className="w-full accent-[#71DBD2] cursor-pointer" />
            </label>
          </div>

          <div className="text-[12px] text-white/80 bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2.5">
            <strong>Caminho Crítico atual:</strong>{' '}
            {topIsCritical && botIsCritical
              ? `Empate! Os dois caminhos levam ${projectDays} dias (folga = 0 em ambos).`
              : topIsCritical
                ? `A → B → D (${pathTop} dias, folga 0). O caminho inferior tem ${slack} dia(s) de folga.`
                : `A → C → E (${pathBot} dias, folga 0). O caminho superior tem ${slack} dia(s) de folga.`}
          </div>
        </LabStageFrame>
      )}
    </div>
  );
}

/* ============================================================================
 * UNIDADE VI (fac-mod-6): Roda PDCA Giratória + Produção Mais Limpa (P+L)
 * ============================================================================ */
function PdcaQualidadeLab() {
  const [step, setStep] = useState(0);
  const phases = [
    { code: 'P', title: 'PLAN (Planejar)', color: '#38BDF8', desc: 'Identificar o defeito/desperdício, descobrir a causa raiz (Ishikawa / 5 Porquês) e definir meta clara.' },
    { code: 'D', title: 'DO (Executar)', color: '#71DBD2', desc: 'Treinar a equipe e aplicar a melhoria planejada em escala controlada coletando dados reais.' },
    { code: 'C', title: 'CHECK (Verificar)', color: '#FBBF24', desc: 'Comparar os indicadores reais obtidos com a meta planejada (o defeito caiu? o resíduo reduziu?).' },
    { code: 'A', title: 'ACT (Agir / Padronizar)', color: '#34D399', desc: 'Se funcionou, vira padrão oficial! Se não atingiu a meta, corrige o desvio e gira o PDCA novamente.' },
  ];
  const cur = phases[step];

  return (
    <LabStageFrame
      badge="Unidade VI · Ciclo PDCA Giratório & Produção Mais Limpa"
      title="Melhoria Contínua (PDCA) e Prevenção na Fonte (P+L)"
      subtitle="Gire o ciclo PDCA clicando nas 4 fases para ver como qualidade (ISO/5S) e Produção mais Limpa operam na fábrica."
      mission="Complete uma volta inteira chegando até a fase ACT (Padronizar)."
      missionDone={step === 3}
      accentHex={cur.color}
    >
      <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-5 items-center">
        <div className="flex items-center justify-center p-2">
          <svg viewBox="0 0 200 200" className="w-44 h-44">
            <motion.g
              animate={{ rotate: step * 90 }}
              transition={{ type: 'spring', stiffness: 180, damping: 20 }}
              style={{ transformOrigin: '100px 100px' }}
            >
              <circle cx="100" cy="100" r="76" fill="none" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="18" />
              <path d="M100 24 A76 76 0 0 1 176 100" fill="none" stroke="#38BDF8" strokeWidth="18" strokeLinecap="round" />
              <path d="M176 100 A76 76 0 0 1 100 176" fill="none" stroke="#71DBD2" strokeWidth="18" strokeLinecap="round" />
              <path d="M100 176 A76 76 0 0 1 24 100" fill="none" stroke="#FBBF24" strokeWidth="18" strokeLinecap="round" />
              <path d="M24 100 A76 76 0 0 1 100 24" fill="none" stroke="#34D399" strokeWidth="18" strokeLinecap="round" />
            </motion.g>
            <circle cx="100" cy="100" r="46" fill="#0B100E" stroke={cur.color} strokeWidth="2" />
            <text x="100" y="96" textAnchor="middle" fill={cur.color} fontSize="22" fontWeight="bold" fontFamily="monospace">{cur.code}</text>
            <text x="100" y="114" textAnchor="middle" fill="#CBD5E1" fontSize="10" fontFamily="monospace">Etapa {step + 1}/4</text>
          </svg>
        </div>

        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-4 gap-1.5">
            {phases.map((p, idx) => (
              <button
                key={p.code}
                type="button"
                onClick={() => {
                  setStep(idx);
                  playFeedback('toggle');
                }}
                className={`py-2 rounded-xl font-mono text-[12px] font-bold border transition-all ${
                  step === idx ? 'text-[#0D1311]' : 'bg-white/[0.04] border-white/10 text-white/75 hover:text-white'
                }`}
                style={step === idx ? { backgroundColor: p.color, borderColor: p.color } : undefined}
              >
                {p.code}
              </button>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5">
            <h4 className="text-[15px] font-bold" style={{ color: cur.color }}>{cur.title}</h4>
            <p className="text-[13px] text-white/85 leading-relaxed">{cur.desc}</p>
          </div>
          <p className="text-[11.5px] text-white/60">
            <strong>Diferença chave da P+L:</strong> em vez de tratar lixo só no final do cano (fim-de-tubo), a Produção mais Limpa evita gerar resíduo logo na etapa PLAN/DO!
          </p>
        </div>
      </div>
    </LabStageFrame>
  );
}

export function AdmProducaoUnitLab({ moduleId }: { moduleId?: string | null }) {
  switch (moduleId) {
    case 'fac-mod-1':
      return <EraProducaoLab />;
    case 'fac-mod-2':
      return <QuatroVsRadarLab />;
    case 'fac-mod-3':
      return <LayoutPlantaBaixaLab />;
    case 'fac-mod-4':
      return <ArvoreMrpLab />;
    case 'fac-mod-5':
      return <PertCpmAndOpsLab />;
    case 'fac-mod-6':
      return <PdcaQualidadeLab />;
    default:
      return <EraProducaoLab />;
  }
}
