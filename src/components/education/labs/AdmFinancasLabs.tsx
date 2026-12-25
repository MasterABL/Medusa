'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { playFeedback } from '@/lib/audioFeedback';
import { LabStageFrame } from './LabStageFrame';
import { InteractiveFinanceLab } from '../InteractiveFinanceLab';

/* ============================================================================
 * UNIDADE IV (fin-mod-4): Gráfico Donut Animado da DVA (Distribuição de Riqueza)
 * ============================================================================ */
function DvaRiquezaLab() {
  const [pessoal, setPessoal] = useState(35);
  const [governo, setGoverno] = useState(30);
  const [terceiros, setTerceiros] = useState(15);
  const socios = Math.max(0, 100 - pessoal - governo - terceiros);

  const slices = [
    { label: 'Pessoal (Salários)', pct: pessoal, color: '#71DBD2' },
    { label: 'Governo (Impostos)', pct: governo, color: '#FB7185' },
    { label: 'Terceiros (Juros/Aluguel)', pct: terceiros, color: '#FBBF24' },
    { label: 'Sócios (Lucros/Dividendos)', pct: socios, color: '#A78BFA' },
  ];

  const radius = 58;
  const circ = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <LabStageFrame
      badge="Unidade IV · DVA (Demonstração do Valor Adicionado)"
      title="Para onde vai a riqueza gerada pela empresa?"
      subtitle="A DVA mostra quanto de riqueza a empresa criou (Receita − Insumos) e como dividiu entre Pessoal, Governo, Terceiros e Sócios."
      mission="Simule uma carga tributária maior (Governo ≥ 40%) e veja o pedaço dos Sócios encolher na hora."
      missionDone={governo >= 40}
      accentHex="#A78BFA"
    >
      <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-5 items-center">
        <div className="flex items-center justify-center p-2">
          <svg viewBox="0 0 160 160" className="w-40 h-40 -rotate-90">
            {slices.map((s) => {
              const len = (s.pct / 100) * circ;
              const curOffset = offset;
              offset += len;
              return (
                <motion.circle
                  key={s.label}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="22"
                  strokeDasharray={`${len} ${circ}`}
                  strokeDashoffset={-curOffset}
                  transition={{ duration: 0.3 }}
                />
              );
            })}
            <g className="rotate-90" style={{ transformOrigin: '80px 80px' }}>
              <text x="80" y="76" textAnchor="middle" fill="#FFF" fontSize="14" fontWeight="bold" fontFamily="monospace">100%</text>
              <text x="80" y="92" textAnchor="middle" fill="#94A3B8" fontSize="9" fontFamily="monospace">Valor Adic.</text>
            </g>
          </svg>
        </div>

        <div className="flex flex-col gap-2.5 text-[12px]">
          <label className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
            <div className="flex justify-between"><span className="text-medusa-primary font-semibold">Pessoal (Salários &amp; Encargos)</span><span className="font-mono font-bold">{pessoal}%</span></div>
            <input type="range" min={10} max={50} value={pessoal} onChange={(e) => setPessoal(Math.min(100 - governo - terceiros, Number(e.target.value)))} className="w-full accent-[#71DBD2] cursor-pointer" />
          </label>
          <label className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
            <div className="flex justify-between"><span className="text-rose-300 font-semibold">Governo (Impostos e Taxas)</span><span className="font-mono font-bold">{governo}%</span></div>
            <input type="range" min={10} max={55} value={governo} onChange={(e) => setGoverno(Math.min(100 - pessoal - terceiros, Number(e.target.value)))} className="w-full accent-[#FB7185] cursor-pointer" />
          </label>
          <label className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
            <div className="flex justify-between"><span className="text-amber-300 font-semibold">Terceiros (Juros &amp; Aluguéis)</span><span className="font-mono font-bold">{terceiros}%</span></div>
            <input type="range" min={5} max={35} value={terceiros} onChange={(e) => setTerceiros(Math.min(100 - pessoal - governo, Number(e.target.value)))} className="w-full accent-[#FBBF24] cursor-pointer" />
          </label>
          <div className="flex justify-between px-3 py-2 rounded-xl bg-violet-500/15 border border-violet-500/35 font-mono text-[12px]">
            <span className="text-violet-200 font-semibold">Sobra p/ Sócios (Lucros Retidos/Dividendos)</span>
            <span className="font-bold text-white">{socios}%</span>
          </div>
        </div>
      </div>
    </LabStageFrame>
  );
}

/* ============================================================================
 * UNIDADE V (fin-mod-5): Termômetro de Capital Circulante Líquido (CCL = AC − PC)
 * ============================================================================ */
function CclDoarLab() {
  const [ac, setAc] = useState(80); // Ativo Circulante (curto prazo)
  const [pc, setPc] = useState(95); // Passivo Circulante (curto prazo)
  const ccl = ac - pc;
  const liquidez = pc > 0 ? ac / pc : 0;

  return (
    <LabStageFrame
      badge="Unidade V · DOAR & Capital Circulante Líquido (CCL)"
      title="Fôlego de Curto Prazo: CCL = Ativo Circulante − Passivo Circulante"
      subtitle="Quando o Passivo Circulante (contas a vencer em 12 meses) supera o Ativo Circulante, a empresa entra em sufoco financeiro (CCL negativo)."
      mission="Tire a empresa do sufoco deixando o CCL positivo (≥ R$ +20 mil) reduzindo dívidas de curto prazo ou reforçando o Ativo Circulante!"
      missionDone={ccl >= 20}
      accentHex={ccl >= 0 ? '#34D399' : '#FB7185'}
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-2xl bg-[#080E0C] border border-white/10">
          <span className="text-[10px] font-mono uppercase text-white/55 block">Ativo Circulante (AC)</span>
          <span className="text-xl font-mono font-bold text-medusa-primary">R$ {ac}k</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-[#080E0C] border border-white/10">
          <span className="text-[10px] font-mono uppercase text-white/55 block">Passivo Circulante (PC)</span>
          <span className="text-xl font-mono font-bold text-rose-300">R$ {pc}k</span>
        </div>
        <div className={`p-3.5 rounded-2xl border ${ccl >= 0 ? 'bg-emerald-500/15 border-emerald-500/40' : 'bg-rose-500/15 border-rose-500/40'}`}>
          <span className="text-[10px] font-mono uppercase text-white/75 block">CCL (AC − PC) · Liq. {liquidez.toFixed(2)}</span>
          <span className={`text-xl font-mono font-extrabold ${ccl >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
            {ccl >= 0 ? `+R$ ${ccl}k` : `−R$ ${Math.abs(ccl)}k`}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
        <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
          <div className="flex justify-between"><span>Ativo Circulante (Caixa + Clientes + Estoque)</span><span className="font-mono font-bold">R$ {ac}k</span></div>
          <input type="range" min={40} max={180} step={5} value={ac} onChange={(e) => setAc(Number(e.target.value))} className="w-full accent-[#71DBD2] cursor-pointer" />
        </label>
        <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
          <div className="flex justify-between"><span>Passivo Circulante (Contas a pagar curto prazo)</span><span className="font-mono font-bold">R$ {pc}k</span></div>
          <input type="range" min={30} max={160} step={5} value={pc} onChange={(e) => setPc(Number(e.target.value))} className="w-full accent-[#FB7185] cursor-pointer" />
        </label>
      </div>
    </LabStageFrame>
  );
}

/* ============================================================================
 * UNIDADE VI (fin-mod-6): Mesa do Auditor — Os 4 Tipos de Parecer de Auditoria
 * ============================================================================ */
function AuditoriaParecerLab() {
  const cases = [
    {
      id: 'c1',
      scenario: 'As demonstrações seguem 100% as normas contábeis (CPC/IFRS) e não há distorções relevantes.',
      answer: 'sem_ressalva',
      explain: 'Parecer Sem Ressalva (Opinião Não Modificada / "Limpo"): tudo confere adequadamente.',
    },
    {
      id: 'c2',
      scenario: 'O balanço está correto no geral, EXCETO por um estoque isolado que não pôde ser conferido (efeito relevante, mas não generalizado).',
      answer: 'com_ressalva',
      explain: 'Parecer Com Ressalva: problema relevante, porém pontual/isolado ("exceto quanto a...").',
    },
    {
      id: 'c3',
      scenario: 'A empresa escondeu dívidas milionárias e inflou receitas em quase todas as contas — as demonstrações NÃO refletem a realidade!',
      answer: 'adverso',
      explain: 'Parecer Adverso: distorções relevantes E generalizadas — o balanço não é confiável.',
    },
  ];
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [hits, setHits] = useState(0);
  const cur = cases[idx];

  const options = [
    { id: 'sem_ressalva', label: 'Sem Ressalva (Limpo)' },
    { id: 'com_ressalva', label: 'Com Ressalva' },
    { id: 'adverso', label: 'Parecer Adverso' },
    { id: 'abstencao', label: 'Abstenção de Opinião' },
  ];

  const handlePick = (optId: string) => {
    if (picked) return;
    setPicked(optId);
    const ok = optId === cur.answer;
    if (ok) setHits((h) => h + 1);
    playFeedback(ok ? 'success' : 'error');
  };

  return (
    <LabStageFrame
      badge="Unidade VI · Mesa do Auditor Independente"
      title="Qual Parecer de Auditoria você emitiria neste caso?"
      subtitle="Teste os 4 tipos de opinião de auditoria cobrados em prova com casos reais de empresas."
      mission="Acerte pelo menos 2 casos na Mesa do Auditor!"
      missionDone={hits >= 2}
      accentHex="#38BDF8"
      headerRight={
        <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10">
          Caso {idx + 1}/{cases.length} · Acertos: {hits}
        </span>
      }
    >
      <div className="p-4 rounded-2xl bg-[#080E0C] border border-white/10 text-[13.5px] text-white/90 leading-relaxed">
        &ldquo;{cur.scenario}&rdquo;
      </div>

      <div className="grid grid-cols-2 gap-2">
        {options.map((o) => {
          const isRight = picked && o.id === cur.answer;
          const isWrong = picked === o.id && o.id !== cur.answer;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => handlePick(o.id)}
              className={`p-3 rounded-xl border text-[12.5px] font-semibold transition-all text-left ${
                isRight
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : isWrong
                    ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                    : 'bg-white/[0.04] border-white/10 text-white/85 hover:border-medusa-primary/60'
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>

      {picked && (
        <div className="flex items-center justify-between gap-3 flex-wrap p-3 rounded-xl bg-white/[0.05] border border-white/10 text-[12px]">
          <span className="text-white/85">{cur.explain}</span>
          {idx < cases.length - 1 && (
            <button
              type="button"
              onClick={() => {
                setIdx((i) => i + 1);
                setPicked(null);
                playFeedback('navigation');
              }}
              className="px-3.5 py-1 rounded-full bg-medusa-primary text-[#0D1311] font-bold shrink-0"
            >
              Próximo caso →
            </button>
          )}
        </div>
      )}
    </LabStageFrame>
  );
}

export function AdmFinancasUnitLab({ moduleId }: { moduleId?: string | null }) {
  switch (moduleId) {
    case 'fin-mod-1':
      return <InteractiveFinanceLab initialTab="balance" />;
    case 'fin-mod-2':
      return <InteractiveFinanceLab initialTab="dre" />;
    case 'fin-mod-3':
      return <InteractiveFinanceLab initialTab="dre" />;
    case 'fin-mod-4':
      return <DvaRiquezaLab />;
    case 'fin-mod-5':
      return <CclDoarLab />;
    case 'fin-mod-6':
      return <AuditoriaParecerLab />;
    default:
      return <InteractiveFinanceLab initialTab="balance" />;
  }
}
