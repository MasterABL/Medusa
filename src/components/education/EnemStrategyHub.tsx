'use client';

import React, { useState } from 'react';
import { ENEM_FREE_PLATFORMS } from '@/fixtures/medusaRealSeed';
import { playFeedback } from '@/lib/audioFeedback';

export function EnemStrategyHub({ onStartStudy }: { onStartStudy?: () => void }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <section
      aria-label="Estratégia e Recursos ENEM 2027"
      className="bg-surface rounded-2xl border border-border/80 shadow-calm overflow-hidden"
    >
      {/* Cabeçalho compacto recolhível */}
      <button
        type="button"
        onClick={() => {
          playFeedback('press');
          setExpanded((v) => !v);
        }}
        aria-expanded={expanded}
        className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left hover:bg-surface-secondary/40 transition-colors"
      >
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded-full bg-[#94DFC8]/22 text-[#2E7D6A] dark:text-[#94DFC8] border border-[#94DFC8]/40 text-[10px] font-mono font-semibold">
              ENEM 2027 · Aprovação
            </span>
            <span className="text-[11px] text-text-muted">Matriz 80/20 + 11 plataformas gratuitas</span>
          </div>
          <h2 className="text-[15.5px] sm:text-[17px] font-bold tracking-tight text-text-primary">
            Diretriz Estratégica &amp; Plataformas Curadas
          </h2>
        </div>

        <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/60 text-[11.5px] font-medium text-text-secondary shrink-0">
          <span>{expanded ? 'Recolher' : 'Ver estratégia'}</span>
          <span
            className={`material-symbols-outlined text-[16px] transition-transform duration-200 ${
              expanded ? 'rotate-180' : ''
            }`}
          >
            expand_more
          </span>
        </span>
      </button>

      {expanded && (
        <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-border/60 flex flex-col gap-6 animate-in fade-in duration-200">
          {/* 1. DIRETRIZ ESTRATÉGICA */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="bg-surface-secondary/40 rounded-xl p-4 border border-border/60 space-y-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted font-bold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-[#2E7D6A] dark:text-[#94DFC8]">flag</span>
                <span>Objetivo Principal &amp; Cursos</span>
              </span>
              <p className="text-[13px] text-text-primary leading-relaxed font-semibold">
                Ingresso em Psicologia (Bacharelado) ou Ciências Contábeis (Bacharelado).
              </p>
              <p className="text-[12px] text-text-secondary leading-relaxed">
                Universidades Federais de ponta (UFSCar, UNIFESP, UFABC, IFSP via SiSU), USP (via Enem-USP: IP-USP e FEA-USP) e Mackenzie / PUC-Campinas / PUC-SP via ProUni 100% ou Bolsa Filantrópica CEBAS 100%.
              </p>
            </div>

            <div className="bg-surface-secondary/40 rounded-xl p-4 border border-border/60 space-y-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-text-muted font-bold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-[#9E6F32] dark:text-[#F2CFA0]">psychology</span>
                <span>Foco ENEM 2027</span>
              </span>
              <p className="text-[13px] text-text-primary leading-relaxed font-semibold">
                Alta performance na TRI e consistência semanal compatível com a rotina.
              </p>
              <p className="text-[12px] text-text-secondary leading-relaxed">
                Foco em resistência de prova, redação 900+ e matemática básica de alto peso na TRI, mantendo compatibilidade com o expediente na TOPPAN e a faculdade.
              </p>
            </div>
          </div>

          {/* 2. MATRIZ DE PRIORIDADES TRI (MÉTODO 80/20) */}
          <div className="space-y-3">
            <div className="space-y-0.5">
              <h3 className="text-[14.5px] font-bold text-text-primary tracking-tight">
                Matriz de Prioridades TRI (Método 80/20)
              </h3>
              <p className="text-[12px] text-text-muted">
                Onde concentrar horas para elevar a nota global acima de 780+ no SiSU / Enem-USP.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Matemática */}
              <div className="bg-surface-secondary/35 rounded-xl border border-border/70 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                  <span className="text-[11px] font-mono font-bold text-[#2E7D6A] dark:text-[#94DFC8] uppercase">
                    Matemática
                  </span>
                  <span className="text-[10px] font-mono font-bold bg-[#94DFC8]/18 text-[#2E7D6A] dark:text-[#94DFC8] px-2 py-0.5 rounded border border-[#94DFC8]/35">
                    Alavanca TRI até 950+
                  </span>
                </div>
                <p className="text-[12px] text-text-secondary leading-relaxed">
                  <strong>Matemática Básica</strong> (Razão, Proporção, Regra de Três, Porcentagem), <strong>Funções</strong> (1º e 2º grau), <strong>Estatística</strong> (Média, Moda, Mediana), Geometria Plana/Espacial e Gráficos.
                </p>
                <div className="flex items-center gap-2 text-[11px] font-mono text-text-muted flex-wrap">
                  <span>Canais:</span>
                  <a href="https://www.youtube.com/user/professorferretto" target="_blank" rel="noopener noreferrer" className="text-medusa-primary hover:underline font-semibold">
                    Prof. Ferretto ↗
                  </a>
                  <span>•</span>
                  <a href="https://www.youtube.com/channel/UCXBJ_Ef8qfYrwN5cY8W7ziA" target="_blank" rel="noopener noreferrer" className="text-medusa-primary hover:underline font-semibold">
                    Sandro Curió ↗
                  </a>
                </div>
              </div>

              {/* Redação */}
              <div className="bg-surface-secondary/35 rounded-xl border border-border/70 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                  <span className="text-[11px] font-mono font-bold text-[#B95C68] dark:text-[#F0A8B0] uppercase">
                    Redação
                  </span>
                  <span className="text-[10px] font-mono font-bold bg-[#F0A8B0]/18 text-[#B95C68] dark:text-[#F0A8B0] px-2 py-0.5 rounded border border-[#F0A8B0]/35">
                    Meta 900+
                  </span>
                </div>
                <p className="text-[12px] text-text-secondary leading-relaxed">
                  Esqueleto de <strong>4 parágrafos</strong>: Introdução com repertório legitimado + 2 Desenvolvimentos + Conclusão com os <strong>5 elementos da intervenção</strong> (Agente, Ação, Meio, Efeito e Detalhamento).
                </p>
                <div className="flex items-center gap-2 text-[11px] font-mono text-text-muted flex-wrap">
                  <a href="https://redacao.glau.com.vc/" target="_blank" rel="noopener noreferrer" className="text-medusa-primary hover:underline font-semibold">
                    Glau IA ↗
                  </a>
                  <span>•</span>
                  <span className="text-text-secondary">Cartilha Redação a Mil 8.0</span>
                </div>
              </div>

              {/* Ciências da Natureza */}
              <div className="bg-surface-secondary/35 rounded-xl border border-border/70 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                  <span className="text-[11px] font-mono font-bold text-[#3B74A6] dark:text-[#9ACBF5] uppercase">
                    Ciências da Natureza
                  </span>
                  <span className="text-[10px] font-mono font-bold bg-[#9ACBF5]/18 text-[#3B74A6] dark:text-[#9ACBF5] px-2 py-0.5 rounded border border-[#9ACBF5]/35">
                    Equilíbrio TRI 2º Dia
                  </span>
                </div>
                <p className="text-[12px] text-text-secondary leading-relaxed">
                  <strong>Ecologia &amp; Meio Ambiente</strong>, <strong>Eletrodinâmica Básica</strong> (circuitos, potência, consumo), Termologia, Ondulatória e <strong>Estequiometria / Soluções</strong>.
                </p>
                <div className="flex items-center gap-2 text-[11px] font-mono text-text-muted flex-wrap">
                  <span className="text-medusa-primary font-semibold">Prof. Boaro</span>
                  <span>•</span>
                  <span className="text-medusa-primary font-semibold">Samuel Cunha</span>
                </div>
              </div>

              {/* Ciências Humanas & Linguagens */}
              <div className="bg-surface-secondary/35 rounded-xl border border-border/70 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                  <span className="text-[11px] font-mono font-bold text-[#9E6F32] dark:text-[#F2CFA0] uppercase">
                    Humanas &amp; Linguagens
                  </span>
                  <span className="text-[10px] font-mono font-bold bg-[#F2CFA0]/18 text-[#9E6F32] dark:text-[#F2CFA0] px-2 py-0.5 rounded border border-[#F2CFA0]/35">
                    Consistência 1º Dia
                  </span>
                </div>
                <p className="text-[12px] text-text-secondary leading-relaxed">
                  Filosofia e Sociologia Moderna, História do Brasil (Era Vargas, Ditadura, Cidadania), Funções da Linguagem, Gêneros Textuais e Interpretação Crítica.
                </p>
                <div className="flex items-center gap-2 text-[11px] font-mono text-text-muted flex-wrap">
                  <span className="text-medusa-primary font-semibold">Parabólica (Pedro Rennó)</span>
                  <span>•</span>
                  <span className="text-medusa-primary font-semibold">Prof. Noslen</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. HUB DE 11 PLATAFORMAS GRATUITAS CURADAS */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="space-y-0.5">
                <h3 className="text-[14.5px] font-bold text-text-primary tracking-tight">
                  11 Plataformas Gratuitas Curadas
                </h3>
                <p className="text-[12px] text-text-muted">
                  Fontes oficiais e ferramentas gratuitas com selo de confiabilidade.
                </p>
              </div>
              {onStartStudy && (
                <button
                  type="button"
                  onClick={onStartStudy}
                  className="btn-interactive py-1.5 px-3.5 rounded-full bg-[#94DFC8] hover:opacity-95 text-[#14221E] text-[12px] font-semibold flex items-center gap-1.5 shadow-subtle"
                >
                  <span className="material-symbols-outlined text-[15px]">play_circle</span>
                  <span>Iniciar Sessão ENEM</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {ENEM_FREE_PLATFORMS.map((plat) => (
                <a
                  key={plat.id}
                  href={plat.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-surface-secondary/35 rounded-xl border border-border/70 p-3 shadow-subtle hover:border-[#94DFC8]/60 transition-all flex flex-col justify-between gap-2 group"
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
                    <h4 className="text-[12.5px] font-bold text-text-primary group-hover:text-medusa-primary transition-colors">
                      {plat.name}
                    </h4>
                    <p className="text-[11px] text-text-secondary leading-relaxed line-clamp-2">
                      {plat.description}
                    </p>
                  </div>

                  <div className="text-[10.5px] font-mono text-medusa-primary flex items-center gap-1 pt-1 border-t border-border/40">
                    <span>Acessar</span>
                    <span>↗</span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
