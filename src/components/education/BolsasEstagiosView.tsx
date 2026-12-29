'use client';

import React, { useState } from 'react';
import {
  SEED_CEBAS_DOSSIER,
  SEED_INTERNSHIPS,
  CebasDossierItem,
  InternshipRecord,
} from '@/fixtures/medusaRealSeed';
import { LearningStorageService } from '@/foundation/persistence/learningStorage';
import { playFeedback } from '@/lib/audioFeedback';
import { useShell } from '@/context/ShellContext';

export function BolsasEstagiosView() {
  const { triggerIslandNotification } = useShell();

  const [dossierChecks, setDossierChecks] = useState<Record<string, boolean>>(() => {
    return LearningStorageService.getCebasDossier();
  });

  const [internships, setInternships] = useState<InternshipRecord[]>(() => {
    const saved = LearningStorageService.getInternshipPipeline();
    return saved.length > 0 ? saved : SEED_INTERNSHIPS;
  });

  const [filterCity, setFilterCity] = useState<string>('todos');

  // Checklist Dossiê CEBAS
  const handleToggleDossier = (key: string, initialReady: boolean) => {
    playFeedback('toggle');
    const nextVal = LearningStorageService.toggleCebasDossierItem(key, initialReady);
    setDossierChecks((prev) => ({ ...prev, [key]: nextVal }));

    triggerIslandNotification({
      title: nextVal ? 'Documento Pronto' : 'Marcado como Pendente',
      desc: 'Dossiê CEBAS 100% atualizado',
      badge: 'Bolsa 100%',
      state: 'success',
      durationMs: 1800,
    });
  };

  // Pipeline Estágios
  const handleUpdateInternshipStatus = (id: string, nextStatus: InternshipRecord['status']) => {
    playFeedback('toggle');
    LearningStorageService.updateInternshipStatus(id, nextStatus);
    setInternships((prev) =>
      prev.map((opp) => (opp.id === id ? { ...opp, status: nextStatus, updatedAt: new Date().toISOString() } : opp))
    );

    triggerIslandNotification({
      title: 'Pipeline de Estágio Atualizado',
      desc: `Novo status: ${nextStatus.replace('_', ' ')}`,
      badge: 'Carreira',
      state: 'success',
      durationMs: 1800,
    });
  };

  const completedDossierCount = SEED_CEBAS_DOSSIER.filter((d) => {
    return dossierChecks[d.key] !== undefined ? dossierChecks[d.key] : d.isReady;
  }).length;
  const dossierPercent = Math.round((completedDossierCount / SEED_CEBAS_DOSSIER.length) * 100);

  const filteredInternships = internships.filter((opp) => {
    if (filterCity === 'todos') return true;
    return opp.location.toLowerCase().includes(filterCity.toLowerCase());
  });

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-300">
      {/* 1. DOSSIÊ CEBAS / PROUNI 100% */}
      <section
        aria-label="Dossiê de Bolsas"
        className="bg-surface rounded-2xl border border-border/80 p-5 sm:p-6 shadow-calm space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#9333EA] living-pulse" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-text-muted font-bold">
                Pilar 4 · Dossiê de Bolsas 100% (CEBAS &amp; ProUni)
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              Checklist Documental da Renda Familiar (Até 1,5 SM per capita)
            </h2>
            <p className="text-[12px] text-text-secondary leading-relaxed">
              Critério objetivo de elegibilidade para Bolsa Filantrópica 100% CEBAS e ProUni 100% (Mackenzie, PUC-SP, PUC-Campinas, São Camilo e Faculdades Privadas de Elite).
            </p>
          </div>

          <div className="flex items-center gap-3 bg-surface-secondary/70 p-3 rounded-xl border border-border/60 self-start sm:self-auto">
            <div className="text-right">
              <span className="text-[10px] font-mono text-text-muted uppercase block">Prontos</span>
              <span className="text-lg font-mono font-bold text-[#9333EA] dark:text-[#C084FC] tabular-nums">
                {completedDossierCount}/{SEED_CEBAS_DOSSIER.length}
              </span>
            </div>
            <div className="w-10 h-10 rounded-full border-2 border-[#9333EA]/30 flex items-center justify-center font-mono text-[12px] font-bold text-text-primary">
              {dossierPercent}%
            </div>
          </div>
        </div>

        {/* Lista de Documentos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {SEED_CEBAS_DOSSIER.map((item) => {
            const isReady = dossierChecks[item.key] !== undefined ? dossierChecks[item.key] : item.isReady;
            return (
              <div
                key={item.key}
                onClick={() => handleToggleDossier(item.key, item.isReady)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 select-none ${
                  isReady
                    ? 'bg-[#F3E8FF]/40 dark:bg-[#F3E8FF]/10 border-[#9333EA]/40'
                    : 'bg-surface-secondary/30 border-border/60 hover:bg-surface-secondary/60'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isReady}
                  onChange={() => {}} // handled by parent div
                  className="mt-0.5 rounded text-[#9333EA] focus:ring-[#9333EA] w-4 h-4 cursor-pointer"
                />
                <div className="space-y-0.5 min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className={`text-[13px] font-bold ${isReady ? 'text-text-muted line-through' : 'text-text-primary'}`}>
                      {item.title}
                    </h4>
                    <span
                      className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded border ${
                        isReady
                          ? 'bg-[#ADE4B5]/30 text-[#166534] border-[#ADE4B5]'
                          : 'bg-amber-500/10 text-amber-800 dark:text-amber-200 border-amber-400/30'
                      }`}
                    >
                      {isReady ? 'Pronto' : 'Pendente'}
                    </span>
                  </div>
                  {item.notes && (
                    <p className="text-[11px] text-text-muted leading-relaxed">
                      {item.notes}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. PIPELINE INTERATIVO DE ESTÁGIOS */}
      <section aria-label="Pipeline de Estágios" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0284C7] living-pulse" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-text-muted font-bold">
                Radar de Estágios &amp; Empregabilidade
              </span>
            </div>
            <h3 className="text-lg font-bold text-text-primary tracking-tight">
              Oportunidades em Jundiaí, Campinas e Região ({filteredInternships.length})
            </h3>
            <p className="text-[12px] text-text-muted">
              Foco em rotinas fiscais, administrativas, RH/Psicologia e inteligência de dados.
            </p>
          </div>

          {/* Filtro por Cidade */}
          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            {['todos', 'jundiaí', 'campinas'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFilterCity(c)}
                className={`px-3 py-1 rounded-full text-[11px] font-medium transition-all ${
                  filterCity === c
                    ? 'bg-text-primary text-surface font-semibold shadow-subtle'
                    : 'bg-surface border border-border/70 text-text-muted hover:text-text-primary'
                }`}
              >
                {c === 'todos' ? 'Todas as Cidades' : c.charAt(0).toUpperCase() + c.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Cards das Vagas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredInternships.map((opp) => {
            const statusConfig = {
              interesse: { label: 'Tenho Interesse', bg: 'bg-surface-secondary text-text-muted border-border/70' },
              candidatura_enviada: { label: 'Candidatura Enviada', bg: 'bg-[#71DBD2]/20 text-[#0F766E] border-[#71DBD2]/50' },
              entrevista: { label: 'Entrevista Agendada', bg: 'bg-[#FFF18C]/30 text-[#854D0E] border-[#FFF18C]/60' },
            }[opp.status] || { label: opp.status, bg: 'bg-surface-secondary text-text-muted border-border/70' };

            return (
              <div
                key={opp.id}
                className="bg-surface rounded-2xl border border-border/70 p-4 shadow-subtle flex flex-col justify-between gap-3 hover:border-border transition-all"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-secondary border border-border/60 text-text-muted">
                      <span aria-hidden="true" className="material-symbols-outlined text-[14px] align-middle">location_on</span> {opp.location}
                    </span>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${statusConfig.bg}`}>
                      {statusConfig.label}
                    </span>
                  </div>

                  <h4 className="text-[14px] font-bold text-text-primary leading-snug">
                    {opp.role}
                  </h4>
                  <p className="text-[12px] font-semibold text-medusa-primary">
                    {opp.company}
                  </p>

                  {opp.notes && (
                    <p className="text-[11px] text-text-secondary leading-relaxed line-clamp-2">
                      {opp.notes}
                    </p>
                  )}

                  {opp.salaryBenefits && (
                    <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded w-fit border border-emerald-400/20">
                      <span aria-hidden="true" className="material-symbols-outlined text-[14px] align-middle">payments</span> {opp.salaryBenefits}
                    </div>
                  )}
                </div>

                <div className="space-y-2.5 pt-2 border-t border-border/60">
                  {/* Seletor de Status */}
                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                    <span className="text-text-muted">Fase:</span>
                    <select
                      value={opp.status}
                      onChange={(e) => handleUpdateInternshipStatus(opp.id, e.target.value as InternshipRecord['status'])}
                      className="bg-surface border border-border/70 rounded-lg px-2 py-1 text-[11px] font-mono text-text-primary focus:ring-focus-ring"
                    >
                      <option value="interesse">Interesse</option>
                      <option value="candidatura_enviada">Candidatura Enviada</option>
                      <option value="entrevista">Entrevista</option>
                    </select>
                  </div>

                  {/* Link Direto */}
                  {opp.url && (
                    <a
                      href={opp.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-interactive w-full py-2 px-3 rounded-xl bg-surface-secondary/70 hover:bg-surface-secondary text-text-primary border border-border/80 text-[11px] font-medium flex items-center justify-center gap-1.5 transition-all shadow-subtle"
                    >
                      <span>Abrir Plataforma Oficial</span>
                      <span className="material-symbols-outlined text-[13px]">open_in_new</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
