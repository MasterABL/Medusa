'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { evaluateIpm, evaluatePreventionBalance } from './psicologiaTransversaisModel';

/* ============================================================================
 * TRANSV U1 (transv-mod-1): Direitos Humanos, DUDH (1948) & IPM Multidimensional
 * ============================================================================ */
export function TransvU1DireitosHumanosLab() {
  const [flags, setFlags] = useState<boolean[]>([false, true, true, false, false, false]);
  const dims = [
    { label: 'Renda básica', desc: 'Renda familiar mínima para sustento' },
    { label: 'Água potável', desc: 'Acesso regular a água tratada' },
    { label: 'Saneamento', desc: 'Coleta de esgoto e higiene segura' },
    { label: 'Saúde', desc: 'Acesso a atendimento médico e prevenção' },
    { label: 'Educação', desc: 'Escolarização e acesso à informação' },
    { label: 'Moradia digna', desc: 'Habitação segura sem risco estrutural' },
  ];
  const ipm = evaluateIpm(flags);

  const toggle = (idx: number) =>
    setFlags((prev) => prev.map((v, i) => (i === idx ? !v : v)));

  return (
    <section
      aria-label="Laboratório interativo de Direitos Humanos e DUDH (Unidade I)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade I · Direitos Humanos, DUDH (1948) &amp; Índice de Pobreza Multidimensional (IPM)
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Por que dignidade e pobreza vão muito além do salário no bolso
          </h3>
        </div>
        <span
          className={
            'rounded-full px-3.5 py-1.5 text-xs font-semibold ' +
            (ipm.isMultidimensionallyPoor
              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300')
          }
        >
          IPM: {ipm.ipmPct}% privado ({ipm.deprivedCount}/{ipm.totalDimensions})
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-3">
            {dims.map((d, i) => {
              const deprived = flags[i];
              return (
                <button
                  key={d.label}
                  type="button"
                  aria-pressed={deprived}
                  onClick={() => toggle(i)}
                  className={
                    'rounded-2xl border p-3.5 text-left transition-colors ' +
                    (deprived
                      ? 'border-rose-500/50 bg-rose-500/10'
                      : 'border-emerald-500/40 bg-emerald-500/10')
                  }
                >
                  <div className="flex justify-between items-center text-xs font-bold">
                    <span className="text-text-primary">{d.label}</span>
                    <span className={deprived ? 'text-rose-600 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300'}>
                      {deprived ? 'Privado' : 'Atendido ✓'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-text-secondary">{d.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-surface-secondary/45 p-4 space-y-2 text-xs">
            <div className="flex justify-between font-mono">
              <span>Limiar de Pobreza Multidimensional (≥ 33%)</span>
              <strong>{ipm.isMultidimensionallyPoor ? 'Pobreza Multidimensional detectada' : 'Piso mínimo preservado ✓'}</strong>
            </div>
            <div className="h-3 rounded-full bg-border/50 overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: ipm.isMultidimensionallyPoor ? '#e11d48' : '#278d77' }}
                initial={false}
                animate={{ width: `${ipm.ipmPct}%` }}
              />
            </div>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 space-y-3 text-xs">
          <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">Marcos legais cobrados em prova</div>
          <div className="rounded-xl bg-surface p-3 border border-border/60">
            <strong>DUDH (1948):</strong> nasce após a 2ª Guerra afirmando igualdade e dignidade universais.
          </div>
          <div className="rounded-xl bg-surface p-3 border border-border/60">
            <strong>CF/88 Art. 5º XLIII + Lei 9.455/97:</strong> tortura é crime <em>inafiançável</em> e insuscetível de graça ou anistia.
          </div>
          <div className="rounded-xl bg-surface p-3 border border-border/60">
            <strong>Lei 6.001/73 (Estatuto do Índio):</strong> protege o direito à igualdade e à manutenção da diferença cultural.
          </div>
        </aside>
      </div>
    </section>
  );
}

/* ============================================================================
 * TRANSV U2 (transv-mod-2): História e Cultura Afro-Brasileira & Resistência
 * ============================================================================ */
export function TransvU2CulturaAfroLab() {
  const [active, setActive] = useState(0);
  const pillars = [
    {
      year: '1854',
      title: 'Relato de Mahommah G. Baquaqua',
      tag: 'Memória Histórica',
      desc: 'Biografia destacada no PDF da Unidade II: documenta em primeira pessoa o desenraizamento, a travessia atlântica e a humanidade dos africanos escravizados.',
      impact: 'Combate a visão distorcida de passividade e preserva a memória histórica.',
    },
    {
      year: 'Séc. XVII–XIX',
      title: 'Quilombos & Redes Comunitárias',
      tag: 'Organização Social',
      desc: 'Mesmo com a tentativa de separar etnias, africanos e afrodescendentes reconstruíram famílias, irmandades, língua, religiosidade e comunidades de resistência.',
      impact: 'Base da solidariedade comunitária e da formação social do Brasil.',
    },
    {
      year: 'Resistência Viva',
      title: 'Capoeira: Cultura & Autodefesa',
      tag: 'Expressão & Luta',
      desc: 'Unia roda de dança, ritmo e música com movimentos ágeis de autodefesa para enfrentar perseguidores e preservar identidade negra.',
      impact: 'Reconhecida como Patrimônio Cultural Imaterial da Humanidade.',
    },
    {
      year: '2003 / 2008',
      title: 'Leis 10.639/03 e 11.645/08',
      tag: 'Marco Educacional',
      desc: 'Tornam obrigatório o ensino de História e Cultura Afro-Brasileira, Africana e Indígena nas escolas brasileiras para enfrentar o racismo estrutural.',
      impact: 'Valoriza a contribuição estrutural negra na língua, ciência, arte e trabalho.',
    },
  ];
  const cur = pillars[active];

  return (
    <section
      aria-label="Laboratório interativo de História e Cultura Afro-Brasileira (Unidade II)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade II · História e Cultura Afro-Brasileira e Africana
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Linha viva de memória, resistência e formação cultural do Brasil
          </h3>
        </div>
        <span className="rounded-full bg-[#d28546]/15 px-3.5 py-1.5 text-xs font-semibold text-[#b26a30] dark:text-[#f2cfa0]">
          {cur.year} · {cur.tag}
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-4">
            {pillars.map((p, idx) => (
              <button
                key={p.title}
                type="button"
                aria-pressed={active === idx}
                onClick={() => setActive(idx)}
                className={
                  'rounded-2xl border p-3.5 text-left transition-colors ' +
                  (active === idx
                    ? 'border-[#143f37] bg-[#143f37] text-white'
                    : 'border-border bg-surface-secondary/45 text-text-secondary hover:text-text-primary')
                }
              >
                <div className="text-[11px] font-mono opacity-80">{p.year}</div>
                <div className="mt-1 text-xs font-bold leading-snug">{p.title}</div>
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-border/60 bg-surface-secondary/45 p-5 space-y-2">
            <h4 className="text-base font-bold text-text-primary">{cur.title}</h4>
            <p className="text-sm leading-relaxed text-text-secondary">{cur.desc}</p>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 flex flex-col justify-between gap-3 text-xs">
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">Impacto na formação do país</div>
            <p className="border-l-2 border-[#d28546] pl-3 text-sm leading-relaxed text-text-primary">
              {cur.impact}
            </p>
          </div>
          <p className="text-[11.5px] text-text-secondary">
            Na prova: nunca reduza manifestações como a capoeira a mero entretenimento — ela uniu arte, comunidade e autodefesa real.
          </p>
        </aside>
      </div>
    </section>
  );
}

/* ============================================================================
 * TRANSV U3 (transv-mod-3): SISNAMA (CONAMA vs. IBAMA) & Normas ISO 14001
 * ============================================================================ */
export function TransvU3SustentabilidadeLab() {
  const [node, setNode] = useState<'conama' | 'ibama' | 'iso' | 'pnrs'>('conama');
  const nodes = {
    conama: {
      title: 'CONAMA · Conselho Nacional do Meio Ambiente',
      role: 'Órgão Consultivo e Deliberativo',
      color: '#2a6f97',
      desc: 'Cria resoluções, normas e critérios de licenciamento ambiental dentro do SISNAMA. Pense nele como o "legislador técnico" ambiental.',
    },
    ibama: {
      title: 'IBAMA · Instituto Brasileiro do Meio Ambiente',
      role: 'Órgão Executor e Fiscalizador',
      color: '#278d77',
      desc: 'Executa a Política Nacional do Meio Ambiente, fiscaliza infrações, mantém o Cadastro Técnico Federal e publica o Relatório de Qualidade Ambiental.',
    },
    iso: {
      title: 'ISO 14001 (Criada em 1947 · grego "isos" = igualdade)',
      role: 'Padronização Empresarial Auditável',
      color: '#7c6fd6',
      desc: 'Transforma metas ambientais em gestão auditável na empresa (reduz desperdício, evita multas e abre mercados internacionais).',
    },
    pnrs: {
      title: 'PNRS · Lei 12.305/2010 (Resíduos Sólidos)',
      role: 'Logística Reversa & Responsabilidade Compartilhada',
      color: '#d28546',
      desc: 'Estabelece que fabricantes, distribuidores, governos e consumidores dividem o ciclo de vida das embalagens e produtos.',
    },
  };
  const cur = nodes[node];

  return (
    <section
      aria-label="Laboratório interativo de Sustentabilidade, SISNAMA e ESG (Unidade III)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade III · Questão Ambiental, SISNAMA (CONAMA · IBAMA) &amp; ISO 14001
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Quem cria a norma, quem fiscaliza e como a empresa cumpre na prática
          </h3>
        </div>
        <span className="rounded-full px-3.5 py-1.5 text-xs font-semibold" style={{ backgroundColor: `${cur.color}20`, color: cur.color }}>
          {cur.role}
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            {(Object.keys(nodes) as Array<keyof typeof nodes>).map((k) => {
              const item = nodes[k];
              const active = node === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setNode(k)}
                  className={
                    'rounded-2xl border p-3.5 text-left transition-colors ' +
                    (active ? 'text-white border-transparent' : 'border-border bg-surface-secondary/45 text-text-primary')
                  }
                  style={active ? { backgroundColor: item.color } : undefined}
                >
                  <div className="text-xs font-mono font-bold uppercase">{k}</div>
                  <div className="mt-1 text-[11px] opacity-85 leading-snug">{item.role}</div>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-border/60 bg-surface-secondary/45 p-5 space-y-2">
            <h4 className="text-base font-bold" style={{ color: cur.color }}>{cur.title}</h4>
            <p className="text-sm leading-relaxed text-text-secondary">{cur.desc}</p>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 space-y-3 text-xs">
          <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">Pegadinha clássica de prova</div>
          <p className="border-l-2 border-[#278d77] pl-3 leading-relaxed text-text-secondary">
            <strong>CONAMA</strong> = consultivo e <strong>deliberativo</strong> (decide normas).<br />
            <strong>IBAMA</strong> = <strong>executor</strong> e fiscalizador.
          </p>
          <p className="rounded-xl bg-surface p-3 border border-border/60 text-text-secondary">
            A sigla <strong>ISO</strong> (1947) vem do grego <em>isos</em> (igualdade) para simbolizar padrões uniformes no mundo todo.
          </p>
        </aside>
      </div>
    </section>
  );
}

/* ============================================================================
 * TRANSV U4 (transv-mod-4): Prevenção ao Uso, Abuso e Dependência
 * ============================================================================ */
export function TransvU4PrevencaoLab() {
  const [protective, setProtective] = useState(70);
  const [risk, setRisk] = useState(35);
  const bal = evaluatePreventionBalance(protective, risk);
  const color = bal.level === 'alta' ? '#278d77' : bal.level === 'moderada' ? '#d28546' : '#e11d48';

  return (
    <section
      aria-label="Laboratório interativo de Prevenção ao Uso, Abuso e Dependência (Unidade IV)"
      className="w-full overflow-hidden rounded-3xl border border-border/60 bg-surface"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="space-y-0.5">
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted">
            Unidade IV · Prevenção ao Uso, Abuso e Dependência (Álcool, Drogas &amp; Hábitos)
          </span>
          <h3 className="text-lg sm:text-xl font-bold text-text-primary">
            Balança de Fatores de Proteção vs. Risco na saúde e no trabalho
          </h3>
        </div>
        <span className="rounded-full px-3.5 py-1.5 text-xs font-semibold" style={{ backgroundColor: `${color}20`, color }}>
          Proteção: {bal.protectionScore}%
        </span>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,380px)] lg:items-stretch">
        <div className="min-w-0 p-4 sm:p-6 space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-3 text-xs">
            <div className="rounded-2xl bg-surface-secondary/45 p-3.5">
              <strong className="text-text-primary block">Substâncias Lícitas</strong>
              <span className="text-text-secondary">Álcool, tabaco e uso sem controle de medicamentos — maior impacto em acidentes e afastamentos.</span>
            </div>
            <div className="rounded-2xl bg-surface-secondary/45 p-3.5">
              <strong className="text-text-primary block">Substâncias Ilícitas</strong>
              <span className="text-text-secondary">Exigem políticas públicas de saúde e redução de danos, não apenas silêncio ou estigma.</span>
            </div>
            <div className="rounded-2xl bg-surface-secondary/45 p-3.5">
              <strong className="text-text-primary block">Dependências de Hábito</strong>
              <span className="text-text-secondary">Compulsões comportamentais (jogos, telas) também aprisionam vínculos e saúde mental.</span>
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-surface-secondary/45 p-4 space-y-2.5">
            <div className="flex justify-between text-xs font-bold" style={{ color }}>
              <span>{bal.label}</span>
              <span className="font-mono">{bal.protectionScore}/100</span>
            </div>
            <div className="h-3.5 rounded-full bg-border/50 overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: color }}
                initial={false}
                animate={{ width: `${bal.protectionScore}%` }}
              />
            </div>
          </div>
        </div>

        <aside className="min-w-0 border-t border-border/50 lg:border-l lg:border-t-0 bg-surface-secondary/25 p-4 sm:p-5 space-y-3.5 text-xs">
          <label className="block space-y-1">
            <div className="flex justify-between font-medium"><span>Fatores de Proteção (Acolhimento/SUS)</span><span className="font-mono font-bold">{protective}%</span></div>
            <input type="range" min={10} max={100} step={5} value={protective} onChange={(e) => setProtective(Number(e.target.value))} className="w-full accent-[#278d77]" />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between font-medium"><span>Exposição a Risco (Estresse/Isolamento)</span><span className="font-mono font-bold">{risk}%</span></div>
            <input type="range" min={10} max={100} step={5} value={risk} onChange={(e) => setRisk(Number(e.target.value))} className="w-full accent-[#e11d48]" />
          </label>
          <p className="border-l-2 border-[#278d77] pl-3 text-text-secondary leading-relaxed">
            Abordagem ética no trabalho: prevenção educativa, redução de estigma e encaminhamento para redes públicas de atenção (CAPS-AD / SUS).
          </p>
        </aside>
      </div>
    </section>
  );
}
