'use client';

import React from 'react';
import { ENEM_FREE_PLATFORMS } from '@/fixtures/medusaRealSeed';
import { getTrackAccent } from './trackAccent';

export function EnemStrategyHub({ onStartStudy }: { onStartStudy?: () => void }) {
  const accent = getTrackAccent('vestibular');

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-300">
      {/* 1. DIRETRIZ ESTRATÉGICA SALVA NO PERFIL */}
      <section
        aria-label="Diretriz Estratégica ENEM"
        className="bg-surface rounded-2xl border border-border/80 p-5 sm:p-6 shadow-calm space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 border-b border-border/60 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#E11D48] living-pulse" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-text-muted font-bold">
                Pilar 1 · Central ENEM (Treineiro 2026 &amp; Alta Performance ENEM 2027)
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              Diretriz Estratégica de Aprovação
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-[#E11D48]/15 text-[#E11D48] font-bold border border-[#E11D48]/30">
              08/11 &amp; 15/11 · Treineiro 2026
            </span>
            <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-[#ADE4B5]/30 text-[#166534] font-bold border border-[#ADE4B5]">
              ENEM 2027 · Aprovação
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-surface-secondary/40 rounded-xl p-4 border border-border/60 space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted font-bold flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[15px] text-medusa-primary">flag</span>
              <span>Objetivo Principal &amp; Cursos</span>
            </span>
            <p className="text-[13px] text-text-primary leading-relaxed font-semibold">
              Ingresso em Psicologia (Bacharelado) ou Ciências Contábeis (Bacharelado).
            </p>
            <p className="text-[12px] text-text-secondary leading-relaxed">
              Universidades Federais de ponta (UFSCar, UNIFESP, UFABC, IFSP via SiSU), USP (via Enem-USP: IP-USP e FEA-USP) e Mackenzie / PUC-Campinas / PUC-SP via ProUni 100% ou Bolsa Filantrópica CEBAS 100%.
            </p>
          </div>

          <div className="bg-surface-secondary/40 rounded-xl p-4 border border-border/60 space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted font-bold flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[15px] text-amber-600">psychology</span>
              <span>Papel do ENEM 2026 (08/11 e 15/11)</span>
            </span>
            <p className="text-[13px] text-text-primary leading-relaxed font-semibold">
              Treineiro Estratégico para Calibrar a TRI e Ritmo Real de Prova.
            </p>
            <p className="text-[12px] text-text-secondary leading-relaxed">
              Foco em resistência física/cognitiva, tempo de prova e esqueleto de redação. <em>(Nota: Turma ITA On-line Poliedro descartada por incompatibilidade de horário com o expediente na Inapel e foco no ENEM 2027).</em>
            </p>
          </div>
        </div>
      </section>

      {/* 2. MATRIZ DE PRIORIDADES TRI (MÉTODO 80/20) */}
      <section aria-label="Matriz TRI 80/20" className="space-y-4">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-text-primary tracking-tight">
            Matriz de Prioridades TRI (Método 80/20)
          </h3>
          <p className="text-[12px] text-text-muted">
            Onde concentrar horas para alavancar a nota global acima de 780+ no SiSU / Enem-USP.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Matemática */}
          <div className="bg-surface rounded-2xl border border-border/70 p-4 shadow-subtle space-y-3">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400 uppercase">
                Matemática e suas Tecnologias
              </span>
              <span className="text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 px-2 py-0.5 rounded border border-emerald-400/25">
                Alavanca TRI até 950+
              </span>
            </div>
            <p className="text-[12px] text-text-secondary leading-relaxed">
              Foco absoluto em <strong>Matemática Básica</strong> (Razão, Proporção, Regra de Três, Porcentagem), <strong>Funções</strong> (1º e 2º grau), <strong>Estatística</strong> (Média, Moda, Mediana), Geometria Plana/Espacial e Análise de Gráficos.
            </p>
            <div className="pt-1 flex items-center gap-2 text-[11px] font-mono text-text-muted flex-wrap">
              <span>Canais recomendados:</span>
              <a href="http://www.youtube.com/user/professorferretto" target="_blank" rel="noopener noreferrer" className="text-medusa-primary hover:underline font-semibold">
                Prof. Ferretto ↗
              </a>
              <span>•</span>
              <a href="http://www.youtube.com/channel/UCXBJ_Ef8qfYrwN5cY8W7ziA" target="_blank" rel="noopener noreferrer" className="text-medusa-primary hover:underline font-semibold">
                Sandro Curió ↗
              </a>
            </div>
          </div>

          {/* Redação */}
          <div className="bg-surface rounded-2xl border border-border/70 p-4 shadow-subtle space-y-3">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <span className="text-[11px] font-mono font-bold text-rose-700 dark:text-rose-400 uppercase">
                Redação Dissertativo-Argumentativa
              </span>
              <span className="text-[10px] font-mono font-bold bg-rose-500/10 text-rose-800 dark:text-rose-200 px-2 py-0.5 rounded border border-rose-400/25">
                Meta 900+
              </span>
            </div>
            <p className="text-[12px] text-text-secondary leading-relaxed">
              Esqueleto fixo de <strong>4 parágrafos</strong>: Introdução com repertório legitimado + 2 Desenvolvimentos com causas/consequências + Conclusão com os <strong>5 elementos obrigatórios da intervenção</strong> (Agente, Ação, Meio, Efeito e Detalhamento).
            </p>
            <div className="pt-1 flex items-center gap-2 text-[11px] font-mono text-text-muted flex-wrap">
              <span>Recursos:</span>
              <a href="https://redacao.glau.com.vc/" target="_blank" rel="noopener noreferrer" className="text-medusa-primary hover:underline font-semibold">
                Glau IA (Correção Instantânea) ↗
              </a>
              <span>•</span>
              <span className="text-text-secondary">Cartilha Redação a Mil 8.0</span>
            </div>
          </div>

          {/* Ciências da Natureza */}
          <div className="bg-surface rounded-2xl border border-border/70 p-4 shadow-subtle space-y-3">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <span className="text-[11px] font-mono font-bold text-sky-700 dark:text-sky-400 uppercase">
                Ciências da Natureza
              </span>
              <span className="text-[10px] font-mono font-bold bg-sky-500/10 text-sky-800 dark:text-sky-200 px-2 py-0.5 rounded border border-sky-400/25">
                Equilíbrio TRI 2º Dia
              </span>
            </div>
            <p className="text-[12px] text-text-secondary leading-relaxed">
              <strong>Ecologia &amp; Meio Ambiente</strong> (ciclos, impactos, cadeias), <strong>Eletrodinâmica Básica</strong> (circuitos, potência, consumo), Termologia, Ondulatória e <strong>Estequiometria / Soluções</strong>.
            </p>
            <div className="pt-1 flex items-center gap-2 text-[11px] font-mono text-text-muted flex-wrap">
              <span>Canais recomendados:</span>
              <span className="text-medusa-primary font-semibold">Professor Boaro</span>
              <span>•</span>
              <span className="text-medusa-primary font-semibold">Samuel Cunha</span>
            </div>
          </div>

          {/* Ciências Humanas & Linguagens */}
          <div className="bg-surface rounded-2xl border border-border/70 p-4 shadow-subtle space-y-3">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <span className="text-[11px] font-mono font-bold text-amber-700 dark:text-amber-400 uppercase">
                Ciências Humanas &amp; Linguagens
              </span>
              <span className="text-[10px] font-mono font-bold bg-amber-500/10 text-amber-800 dark:text-amber-200 px-2 py-0.5 rounded border border-amber-400/25">
                Consistência 1º Dia
              </span>
            </div>
            <p className="text-[12px] text-text-secondary leading-relaxed">
              Filosofia e Sociologia Moderna/Contemporânea, História do Brasil (Era Vargas, Ditadura, Cidadania), Funções da Linguagem, Gêneros Textuais e Interpretação Crítica.
            </p>
            <div className="pt-1 flex items-center gap-2 text-[11px] font-mono text-text-muted flex-wrap">
              <span>Canais recomendados:</span>
              <span className="text-medusa-primary font-semibold">Parabólica (Pedro Rennó)</span>
              <span>•</span>
              <span className="text-medusa-primary font-semibold">Professor Noslen</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HUB DE 11 PLATAFORMAS GRATUITAS CURADAS */}
      <section aria-label="Plataformas Gratuitas ENEM" className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h3 className="text-lg font-bold text-text-primary tracking-tight">
              Hub de 11 Plataformas Gratuitas Curadas
            </h3>
            <p className="text-[12px] text-text-muted">
              Fontes oficiais e ferramentas gratuitas com badge de confiabilidade da curadoria.
            </p>
          </div>
          {onStartStudy && (
            <button
              type="button"
              onClick={onStartStudy}
              className="btn-interactive py-2 px-3.5 rounded-full bg-medusa-primary hover:opacity-95 text-[#1C2420] text-[12px] font-semibold flex items-center gap-1.5 shadow-subtle"
            >
              <span className="material-symbols-outlined text-[15px]">play_circle</span>
              <span>Iniciar Sessão ENEM</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {ENEM_FREE_PLATFORMS.map((plat) => (
            <a
              key={plat.id}
              href={plat.url}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-surface rounded-xl border border-border/70 p-3.5 shadow-subtle hover:border-border hover:shadow-calm transition-all flex flex-col justify-between gap-2 group"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[9px] font-mono font-semibold px-2 py-0.5 rounded-full border ${plat.badgeColor}`}>
                    {plat.reliabilityBadge}
                  </span>
                  <span className="material-symbols-outlined text-[14px] text-text-muted group-hover:text-medusa-primary transition-colors">
                    open_in_new
                  </span>
                </div>
                <h4 className="text-[13px] font-bold text-text-primary group-hover:text-medusa-primary transition-colors">
                  {plat.name}
                </h4>
                <p className="text-[11px] text-text-secondary leading-relaxed line-clamp-2">
                  {plat.description}
                </p>
              </div>

              <div className="text-[10.5px] font-mono text-medusa-primary flex items-center gap-1 pt-1 border-t border-border/40">
                <span>Acessar Plataforma</span>
                <span>↗</span>
              </div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
