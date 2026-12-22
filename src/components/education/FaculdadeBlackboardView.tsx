'use client';

import React, { useEffect, useState } from 'react';
import { useShell } from '@/context/ShellContext';
import { playFeedback } from '@/lib/audioFeedback';

const BLACKBOARD_URL = 'https://bb.cruzeirodosulvirtual.com.br/webapps/login/';
const STORAGE_KEY = 'medusa_adm_disciplines_v1';

interface AdmDiscipline {
  id: string;
  code: string;
  title: string;
  weight: string;
  a2Details: string;
  a1Details: string;
  nextAction: string;
}

const DEFAULT_DISCIPLINES: AdmDiscipline[] = [
  {
    id: 'disc-demanda-estoques',
    code: 'ADM-DEMANDA',
    title: 'Gestão da Demanda e dos Estoques',
    a2Details: 'Atividades A2 (Unidades I a V no Blackboard)',
    a1Details: 'Prova Regimental A1 (60% da nota)',
    weight: 'A2 (40%) + A1 (60%)',
    nextAction: 'Revisar pontos-chave e simulados',
  },
  {
    id: 'disc-psicologia-trabalho',
    code: 'ADM-PSIC-TRAB',
    title: 'Psicologia do Trabalho',
    a2Details: 'Revisão de férias no NotebookLM (motivação, clima e liderança)',
    a1Details: 'Prova Regimental A1',
    weight: 'A2 (40%) + A1 (60%)',
    nextAction: 'Revisar no NotebookLM (bloco 20 min)',
  },
  {
    id: 'disc-adm-producao',
    code: 'ADM-PRODUCAO',
    title: 'Administração da Produção e Sistemas Produtivos',
    a2Details: 'Revisão de férias no NotebookLM',
    a1Details: 'Prova Regimental A1',
    weight: 'A2 (40%) + A1 (60%)',
    nextAction: 'Revisar no NotebookLM (bloco 25 min)',
  },
  {
    id: 'disc-demonstracoes-financeiras',
    code: 'ADM-DEMONST-FIN',
    title: 'Estrutura das Demonstrações Financeiras',
    a2Details: 'Balanço Patrimonial, DRE, DRA, DFC, DMPL, DVA e DOAR',
    a1Details: 'Prova Regimental A1',
    weight: 'A2 (40%) + A1 (60%)',
    nextAction: 'Praticar leitura de DRE e Balanço',
  },
];

export function FaculdadeBlackboardView({ onStartStudy }: { onStartStudy?: () => void }) {
  const { setActiveRoute } = useShell();
  const [disciplines, setDisciplines] = useState<AdmDiscipline[]>(DEFAULT_DISCIPLINES);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AdmDiscipline | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newA2, setNewA2] = useState('');
  const [newNext, setNewNext] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) setDisciplines(parsed);
      }
    } catch {}
  }, []);

  const persist = (next: AdmDiscipline[]) => {
    setDisciplines(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: AdmDiscipline = {
      id: `disc-${Date.now()}`,
      code: (newCode.trim() || 'ADM-3SEM').toUpperCase(),
      title: newTitle.trim(),
      weight: 'A2 (40%) + A1 (60%)',
      a2Details: newA2.trim() || 'Atividades A2 no Blackboard',
      a1Details: 'Prova Regimental A1',
      nextAction: newNext.trim() || 'Acompanhar liberação em 10/01',
    };
    persist([item, ...disciplines]);
    setNewTitle('');
    setNewCode('');
    setNewA2('');
    setNewNext('');
    setShowAddForm(false);
    playFeedback('success');
  };

  const handleSaveEdit = () => {
    if (!draft) return;
    persist(disciplines.map((d) => (d.id === draft.id ? draft : d)));
    setEditingId(null);
    setDraft(null);
    playFeedback('success');
  };

  const handleDelete = (id: string) => {
    persist(disciplines.filter((d) => d.id !== id));
    playFeedback('press');
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-300">
      {/* 1. CABEÇALHO DO SEMESTRE */}
      <section
        aria-label="Faculdade Administração"
        className="bg-surface rounded-2xl border border-border/80 p-5 sm:p-6 shadow-calm space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 border-b border-border/60 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0284C7] living-pulse" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-text-muted font-bold">
                Administração · 3º Semestre (libera 10/01) · Cruzeiro do Sul Virtual
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              Painel Semestral de Disciplinas e Avaliações
            </h2>
            <p className="text-[12px] text-text-secondary leading-relaxed">
              Sistema de notas: <strong>Atividades A2 = 40%</strong> + <strong>Prova Regimental A1 = 60%</strong>.
            </p>
          </div>

          <a
            href={BLACKBOARD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-interactive py-2 px-3.5 rounded-full bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-[12px] font-semibold flex items-center gap-1.5 shadow-subtle border border-[#0284C7]/30 self-start sm:self-auto"
          >
            <span>Acessar Blackboard</span>
            <span className="material-symbols-outlined text-[15px]">open_in_new</span>
          </a>
        </div>

        {/* ALERTA REAL DE MENSALIDADE */}
        <div className="bg-[#FFF18C]/20 rounded-xl p-4 border border-[#FFF18C]/50 flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-[20px] text-amber-700 dark:text-amber-300 mt-0.5">
              payments
            </span>
            <div className="space-y-0.5">
              <div className="text-[13px] font-bold text-amber-900 dark:text-amber-200">
                Mensalidade Faculdade · Dia 10 (R$ 270,00)
              </div>
              <p className="text-[12px] text-amber-800 dark:text-amber-300/90 leading-relaxed">
                O pagamento de <strong>R$ 270,00 em 10/01</strong> libera a grade completa das matérias do 3º semestre de Administração no Blackboard.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveRoute('financas')}
            className="btn-interactive px-3 py-1.5 rounded-lg bg-surface border border-amber-400/50 text-[11px] font-mono font-semibold text-amber-900 dark:text-amber-200 hover:bg-surface-secondary shadow-subtle flex-shrink-0"
          >
            Conferir em Finanças ↗
          </button>
        </div>
      </section>

      {/* 2. GRID EDITÁVEL DAS DISCIPLINAS */}
      <section aria-label="Disciplinas do Semestre" className="space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="space-y-0.5">
            <h3 className="text-lg font-bold text-text-primary tracking-tight">
              Disciplinas Regulares &amp; Projetos ({disciplines.length})
            </h3>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="px-3.5 py-2 rounded-full bg-surface border border-border/80 hover:border-medusa-primary text-[12px] font-semibold text-text-primary flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[15px]">add</span>
              <span>{showAddForm ? 'Fechar' : 'Adicionar disciplina'}</span>
            </button>
            {onStartStudy && (
              <button
                type="button"
                onClick={onStartStudy}
                className="btn-interactive py-2 px-3.5 rounded-full bg-medusa-primary hover:opacity-95 text-[#1C2420] text-[12px] font-semibold flex items-center gap-1.5 shadow-subtle"
              >
                <span className="material-symbols-outlined text-[15px]">play_circle</span>
                <span>Iniciar Sessão de Estudo</span>
              </button>
            )}
          </div>
        </div>

        {showAddForm && (
          <form onSubmit={handleAdd} className="p-4 rounded-2xl bg-surface border border-medusa-primary/50 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Nome da disciplina (ex.: Contabilidade Gerencial)"
              className="px-3 py-2 rounded-xl bg-surface-secondary border border-border/70 text-[12.5px] text-text-primary outline-none"
              required
            />
            <input
              type="text"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value)}
              placeholder="Código (ex.: ADM-CONTAB)"
              className="px-3 py-2 rounded-xl bg-surface-secondary border border-border/70 text-[12.5px] font-mono text-text-primary outline-none"
            />
            <input
              type="text"
              value={newA2}
              onChange={(e) => setNewA2(e.target.value)}
              placeholder="Status A2 / prazos"
              className="px-3 py-2 rounded-xl bg-surface-secondary border border-border/70 text-[12.5px] text-text-primary outline-none"
            />
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newNext}
                onChange={(e) => setNewNext(e.target.value)}
                placeholder="Próxima ação"
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-surface-secondary border border-border/70 text-[12.5px] text-text-primary outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold shrink-0"
              >
                Salvar
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {disciplines.map((d) => {
            const isEditing = editingId === d.id && draft;
            return (
              <div
                key={d.id}
                className="bg-surface rounded-2xl border border-border/70 p-4 shadow-subtle flex flex-col justify-between gap-3 hover:border-border transition-all"
              >
                {isEditing ? (
                  <div className="space-y-2.5 text-[12px]">
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-surface-secondary border border-border/70 font-semibold text-text-primary outline-none"
                    />
                    <input
                      type="text"
                      value={draft.a2Details}
                      onChange={(e) => setDraft({ ...draft, a2Details: e.target.value })}
                      placeholder="Detalhes A2"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-surface-secondary border border-border/70 text-text-primary outline-none"
                    />
                    <input
                      type="text"
                      value={draft.a1Details}
                      onChange={(e) => setDraft({ ...draft, a1Details: e.target.value })}
                      placeholder="Detalhes A1"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-surface-secondary border border-border/70 text-text-primary outline-none"
                    />
                    <input
                      type="text"
                      value={draft.nextAction}
                      onChange={(e) => setDraft({ ...draft, nextAction: e.target.value })}
                      placeholder="Próxima ação"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-surface-secondary border border-border/70 text-text-primary outline-none"
                    />
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleSaveEdit}
                        className="px-3 py-1 rounded-lg bg-medusa-primary text-[#1C2420] font-semibold"
                      >
                        Salvar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setDraft(null);
                        }}
                        className="px-3 py-1 rounded-lg bg-surface-secondary text-text-secondary"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-surface-secondary border border-border/60 text-text-muted uppercase">
                          {d.code}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#E0F2FE] text-[#0369A1] border border-[#0284C7]/20 font-bold">
                            {d.weight}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(d.id);
                              setDraft({ ...d });
                            }}
                            title="Editar disciplina"
                            className="p-1 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-secondary"
                          >
                            <span className="material-symbols-outlined text-[15px]">edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(d.id)}
                            title="Remover disciplina"
                            className="p-1 rounded-md text-text-muted hover:text-rose-500 hover:bg-surface-secondary"
                          >
                            <span className="material-symbols-outlined text-[15px]">delete</span>
                          </button>
                        </div>
                      </div>

                      <h4 className="text-[14px] font-bold text-text-primary leading-snug">
                        {d.title}
                      </h4>

                      <div className="space-y-1.5 pt-1 text-[11.5px]">
                        <div className="p-2 rounded-lg bg-surface-secondary/50 border border-border/50 space-y-0.5">
                          <span className="text-[10px] font-mono text-text-muted uppercase font-bold block">
                            Atividade A2 (40%):
                          </span>
                          <p className="text-text-primary leading-relaxed">{d.a2Details}</p>
                        </div>

                        <div className="p-2 rounded-lg bg-surface-secondary/50 border border-border/50 space-y-0.5">
                          <span className="text-[10px] font-mono text-text-muted uppercase font-bold block">
                            Prova A1 / Entregas Finais:
                          </span>
                          <p className="text-text-secondary leading-relaxed">{d.a1Details}</p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-medusa-primary font-semibold flex items-center gap-1 truncate">
                        <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
                        <span className="truncate">{d.nextAction}</span>
                      </span>
                      <a
                        href={BLACKBOARD_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-mono text-text-muted hover:text-text-primary flex items-center gap-0.5 flex-shrink-0"
                      >
                        <span>Blackboard</span>
                        <span>↗</span>
                      </a>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
