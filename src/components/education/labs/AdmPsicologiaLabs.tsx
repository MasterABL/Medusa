'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { playFeedback } from '@/lib/audioFeedback';
import { LabStageFrame } from './LabStageFrame';
import { InteractivePsychologyLab } from '../InteractivePsychologyLab';
import { PsicU1EvolucaoLab } from './PsicU1EvolucaoLab';

/* ============================================================================
 * UNIDADE I (psic-mod-1): Experimento de Hawthorne Interativo (Elton Mayo)
 * ============================================================================ */
function HawthorneLab() {
  const [lightPct, setLightPct] = useState(75);
  const [attention, setAttention] = useState<'alta' | 'baixa'>('alta');

  // Fato histórico real da Experiência de Hawthorne (1927): a produtividade subiu mesmo com luz fraca
  // quando os trabalhadores sentiram atenção social, reconhecimento e coesão de grupo!
  const productivity = attention === 'alta' ? Math.round(78 + (lightPct > 15 ? 14 : 6)) : Math.round(42 + lightPct * 0.25);

  return (
    <LabStageFrame
      badge="Unidade I · Experiência de Hawthorne (Elton Mayo)"
      title="Por que a produtividade subiu mesmo diminuindo a luz da fábrica?"
      subtitle="Teste abaixar a iluminação da sala de montagem enquanto mantém a atenção/escuta da liderança ligada — e descubra o nascimento da Escola de Relações Humanas."
      mission="Abaixe a luz abaixo de 25% com Atenção Social ALTA e observe o Efeito Hawthorne acontecer!"
      missionDone={lightPct <= 25 && attention === 'alta'}
      accentHex="#FBBF24"
    >
      <div className="rounded-2xl bg-[#080E0C] border border-white/10 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center border transition-all duration-300"
            style={{
              backgroundColor: `rgba(251, 191, 36, ${Math.max(0.06, lightPct / 150)})`,
              borderColor: `rgba(251, 191, 36, ${Math.max(0.2, lightPct / 100)})`,
              boxShadow: `0 0 ${Math.round(lightPct * 0.4)}px rgba(251,191,36,0.35)`,
            }}
          >
            <span className="material-symbols-outlined text-[28px] text-amber-300">lightbulb</span>
          </div>
          <div>
            <span className="text-[10.5px] font-mono uppercase text-white/55 block">Iluminação da Fábrica</span>
            <span className="text-lg font-mono font-bold text-amber-300">{lightPct}% luz</span>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[10.5px] font-mono uppercase text-white/55 block">Produtividade da Equipe</span>
          <span className="text-2xl font-mono font-extrabold text-medusa-primary">{productivity}%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
        <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
          <div className="flex justify-between"><span>Intensidade da Luz</span><span className="font-mono font-bold">{lightPct}%</span></div>
          <input type="range" min={10} max={100} step={5} value={lightPct} onChange={(e) => setLightPct(Number(e.target.value))} className="w-full accent-[#FBBF24] cursor-pointer" />
        </label>
        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1.5">
          <span className="text-white/75">Atenção social &amp; escuta da liderança:</span>
          <div className="grid grid-cols-2 gap-1.5">
            {(['alta', 'baixa'] as const).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => {
                  setAttention(a);
                  playFeedback('toggle');
                }}
                className={`py-1 rounded-lg text-[11.5px] font-bold border ${
                  attention === a ? 'bg-medusa-primary text-[#0D1311] border-medusa-primary' : 'bg-white/5 border-white/10 text-white/70'
                }`}
              >
                {a === 'alta' ? 'Alta (Sentem-se ouvidos)' : 'Baixa (Só cobrança)'}
              </button>
            ))}
          </div>
        </div>
      </div>
    </LabStageFrame>
  );
}

/* ============================================================================
 * UNIDADE II (psic-mod-2): Ciclo Motivacional de Lewin & Barreira/Frustração
 * ============================================================================ */
function CicloMotivacionalLab() {
  const [barrier, setBarrier] = useState<'none' | 'frustracao' | 'compensacao'>('none');
  const steps = ['1. Equilíbrio', '2. Estímulo', '3. Necessidade', '4. Tensão', '5. Ação'];

  return (
    <LabStageFrame
      badge="Unidade II · Ciclo Motivacional (Kurt Lewin)"
      title="O que acontece quando surge uma Barreira no meio da motivação?"
      subtitle="Alterne o desfecho do ciclo motivacional e veja a diferença prática entre Satisfação, Compensação e Frustração."
      mission="Ative uma barreira e compare Compensação vs. Frustração no comportamento do colaborador."
      missionDone={barrier !== 'none'}
      accentHex="#A78BFA"
    >
      <div className="flex flex-wrap items-center gap-2">
        {steps.map((s) => (
          <div key={s} className="px-3 py-2 rounded-xl bg-[#080E0C] border border-white/15 text-[11.5px] font-mono text-white/90">
            {s} →
          </div>
        ))}
        <motion.div
          key={barrier}
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className={`px-3.5 py-2 rounded-xl border text-[12px] font-bold ${
            barrier === 'none'
              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
              : barrier === 'compensacao'
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-rose-500/20 border-rose-400 text-rose-200'
          }`}
        >
          {barrier === 'none'
            ? '6. Satisfação (Volta ao Equilíbrio)'
            : barrier === 'compensacao'
              ? '⇄ 6. Compensação (Alivia tensão por via alternativa)'
              : '6. Frustração (Tensão acumulada → agressividade/apatia)'}
        </motion.div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {(
          [
            { id: 'none', label: 'Sem barreira (Satisfação)' },
            { id: 'compensacao', label: 'Barreira → Compensação' },
            { id: 'frustracao', label: 'Barreira → Frustração' },
          ] as const
        ).map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => {
              setBarrier(b.id);
              playFeedback('toggle');
            }}
            className={`py-2 px-3 rounded-xl text-[12px] font-semibold border transition-colors ${
              barrier === b.id ? 'bg-white text-[#0D1311] border-white' : 'bg-white/[0.04] border-white/10 text-white/75'
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>
    </LabStageFrame>
  );
}

/* ============================================================================
 * UNIDADE V (psic-mod-5): Psicodinâmica (Dejours) & Medidor de Estresse/Burnout
 * ============================================================================ */
function EstressePsicodinamicaLab() {
  const [pressure, setPressure] = useState(75);
  const [autonomy, setAutonomy] = useState(30);
  const strain = Math.max(0, Math.min(100, Math.round(pressure * 0.85 - autonomy * 0.45 + 20)));
  const stage =
    strain < 38
      ? { name: 'Prazer no Trabalho (Equilíbrio)', color: '#34D399', desc: 'Autonomia e reconhecimento permitem ressignificar desafios em realização.' }
      : strain < 70
        ? { name: 'Fase de Alarme / Resistência', color: '#FBBF24', desc: 'Corpo em alerta constante (cortisol alto). Sem pausa ou ajuste, evolui para desgaste.' }
        : { name: 'Risco de Exaustão / Burnout', color: '#FB7185', desc: 'Sofrimento patogênico (Dejours): esgotamento emocional, cinismo e queda de desempenho.' };

  return (
    <LabStageFrame
      badge="Unidade V · Psicodinâmica (Dejours) & Estresse"
      title="Do Prazer ao Burnout: como Autonomia equilibra Pressão"
      subtitle="Veja por que dois setores com a mesma meta têm níveis totalmente diferentes de adoecimento conforme a autonomia e o reconhecimento."
      mission="Reequilibre o setor levando a carga de estresse para a zona verde (< 38%) sem zerar totalmente a meta!"
      missionDone={strain < 38}
      accentHex={stage.color}
    >
      <div className="p-4 rounded-2xl bg-[#080E0C] border border-white/10 space-y-2.5">
        <div className="flex justify-between items-center">
          <span className="text-[13px] font-bold" style={{ color: stage.color }}>{stage.name}</span>
          <span className="font-mono font-extrabold text-lg text-white">{strain}% carga</span>
        </div>
        <div className="h-3 rounded-full bg-white/10 overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: stage.color }}
            animate={{ width: `${strain}%` }}
            transition={{ type: 'spring', stiffness: 220, damping: 22 }}
          />
        </div>
        <p className="text-[12px] text-white/75">{stage.desc}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
        <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
          <div className="flex justify-between"><span>Pressão / Sobrecarga rígida</span><span className="font-mono font-bold">{pressure}%</span></div>
          <input type="range" min={10} max={100} value={pressure} onChange={(e) => setPressure(Number(e.target.value))} className="w-full accent-[#FB7185] cursor-pointer" />
        </label>
        <label className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col gap-1">
          <div className="flex justify-between"><span>Autonomia &amp; Reconhecimento</span><span className="font-mono font-bold">{autonomy}%</span></div>
          <input type="range" min={0} max={100} value={autonomy} onChange={(e) => setAutonomy(Number(e.target.value))} className="w-full accent-[#71DBD2] cursor-pointer" />
        </label>
      </div>
    </LabStageFrame>
  );
}

/* ============================================================================
 * UNIDADE VI (psic-mod-6): Iceberg da Cultura Organizacional (SVG)
 * ============================================================================ */
function CulturaIcebergLab() {
  const [layer, setLayer] = useState<'artefatos' | 'valores' | 'pressupostos'>('artefatos');
  const layers = {
    artefatos: {
      title: '1. Artefatos Visíveis (Acima da água · 15%)',
      color: '#38BDF8',
      desc: 'O que você vê no primeiro dia de empresa: uniforme/dress code, layout das mesas, logotipo, rituais e crachá.',
    },
    valores: {
      title: '2. Valores Declarados (Linha d’água · 30%)',
      color: '#71DBD2',
      desc: 'O que a empresa diz valorizar em quadros, treinamentos e endomarketing: "foco no cliente", "inovação", "ética".',
    },
    pressupostos: {
      title: '3. Pressupostos Básicos (Submerso · 55%)',
      color: '#A78BFA',
      desc: 'As regras invisíveis que REALMENTE mandam (ex.: "aqui quem discorda do chefe não cresce"). É o mais difícil de mudar!',
    },
  };
  const cur = layers[layer];

  return (
    <LabStageFrame
      badge="Unidade VI · Iceberg da Cultura Organizacional (Edgar Schein)"
      title="O que se vê na empresa vs. o que realmente manda por baixo"
      subtitle="Clique nas 3 camadas do Iceberg para distinguir Artefatos, Valores Declarados e Pressupostos Básicos."
      mission="Mergulhe até a base submersa (Pressupostos Básicos) para ver por que mudar cultura é tão difícil."
      missionDone={layer === 'pressupostos'}
      accentHex={cur.color}
    >
      <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 items-center">
        <div className="rounded-2xl bg-[#080E0C] border border-white/10 p-3">
          <svg viewBox="0 0 240 190" className="w-full h-auto block" role="img" aria-label="Iceberg da cultura organizacional">
            {/* Linha da água */}
            <rect x="0" y="64" width="240" height="126" fill="#0C2430" opacity="0.55" />
            <line x1="0" y1="64" x2="240" y2="64" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="5 4" />

            {/* Ponta: Artefatos */}
            <polygon
              points="120,12 162,64 78,64"
              fill="#38BDF8"
              opacity={layer === 'artefatos' ? 0.92 : 0.35}
              className="cursor-pointer"
              onClick={() => {
                setLayer('artefatos');
                playFeedback('toggle');
              }}
            />
            <text x="120" y="52" textAnchor="middle" fill="#0D1311" fontSize="9.5" fontWeight="bold">Artefatos</text>

            {/* Meio: Valores */}
            <polygon
              points="76,68 164,68 184,114 56,114"
              fill="#71DBD2"
              opacity={layer === 'valores' ? 0.92 : 0.3}
              className="cursor-pointer"
              onClick={() => {
                setLayer('valores');
                playFeedback('toggle');
              }}
            />
            <text x="120" y="96" textAnchor="middle" fill={layer === 'valores' ? '#0D1311' : '#FFF'} fontSize="10" fontWeight="bold">Valores</text>

            {/* Base: Pressupostos */}
            <polygon
              points="54,118 186,118 158,176 82,176"
              fill="#A78BFA"
              opacity={layer === 'pressupostos' ? 0.92 : 0.28}
              className="cursor-pointer"
              onClick={() => {
                setLayer('pressupostos');
                playFeedback('toggle');
              }}
            />
            <text x="120" y="152" textAnchor="middle" fill={layer === 'pressupostos' ? '#0D1311' : '#FFF'} fontSize="10" fontWeight="bold">Pressupostos</text>
          </svg>
        </div>

        <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 space-y-2">
          <h4 className="text-[15px] font-bold" style={{ color: cur.color }}>{cur.title}</h4>
          <p className="text-[13px] text-white/85 leading-relaxed">{cur.desc}</p>
          <p className="text-[11px] text-white/55 pt-1 border-t border-white/10">
            <strong>Cultura vs. Clima:</strong> Cultura é o &ldquo;jeito de ser&rdquo; profundo da empresa (muda devagar); Clima é a &ldquo;temperatura&rdquo; do humor da equipe hoje (medida pela Pesquisa de Clima).
          </p>
        </div>
      </div>
    </LabStageFrame>
  );
}

export function AdmPsicologiaUnitLab({ moduleId }: { moduleId?: string | null }) {
  switch (moduleId) {
    case 'psic-mod-1':
      return <PsicU1EvolucaoLab />;
    case 'psic-mod-2':
      return <CicloMotivacionalLab />;
    case 'psic-mod-3':
      return <InteractivePsychologyLab />;
    case 'psic-mod-4':
      return <InteractivePsychologyLab initialTab="grid" />;
    case 'psic-mod-5':
      return <EstressePsicodinamicaLab />;
    case 'psic-mod-6':
      return <CulturaIcebergLab />;
    default:
      return <PsicU1EvolucaoLab />;
  }
}
