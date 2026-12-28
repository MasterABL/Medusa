'use client';

import React, { useEffect, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import { getTodayBrtIso } from '@/lib/dateBrt';
import { CopoAguaAnimado } from '@/components/conselho/CopoAguaAnimado';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';

interface DailyWellbeingLog {
  date: string;
  sleepHours: string;
  energy: number | null;
  note: string;
}

const LEGACY_CHECKIN_STORAGE_KEY = 'medusa_body_checkin_v1';

const EXAM_STATUS_LABEL: Record<string, string> = {
  a_agendar: 'A agendar',
  agendado: 'Agendado',
  retirar_resultado: 'Retirar resultado',
  concluido: 'Concluído',
};

const NEXT_EXAM_STATUS: Record<string, 'a_agendar' | 'agendado' | 'retirar_resultado' | 'concluido'> = {
  a_agendar: 'agendado',
  agendado: 'retirar_resultado',
  retirar_resultado: 'concluido',
  concluido: 'a_agendar',
};

export function BodyContainer() {
  const { profile, metaAguaMl, updateProfile, profileLoaded, cloudSynced } = useMedusaLiveProfile();
  const WATER_GOAL_ML = metaAguaMl;
  const [hydrated, setHydrated] = useState(false);
  const [laudoLoading, setLaudoLoading] = useState(false);
  const [laudoSummary, setLaudoSummary] = useState<string | null>(null);

  const handleUploadLaudo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setLaudoSummary('Arquivo maior que 4 MB. Envie um PDF ou foto menor.');
      return;
    }
    const confirmed = window.confirm(
      'Este arquivo contém informações de saúde. Ele será enviado ao serviço de IA apenas para gerar um resumo explicativo (não substitui médico e não é salvo no navegador). Deseja continuar?',
    );
    if (!confirmed) {
      e.target.value = '';
      return;
    }
    setLaudoLoading(true);
    setLaudoSummary(null);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const result = String(reader.result || '');
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        const res = await fetch('/api/ia', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: 'gemini',
            prompt: `Analise este laudo/exame médico (${file.name}) em linguagem simples (sem substituir diagnóstico médico):
1) O que o exame avaliou e principais achados
2) Pontos que merecem atenção
3) 3 perguntas práticas para levar ao médico na consulta.`,
            attachments: [{ name: file.name, mimeType: file.type || 'application/pdf', base64 }],
          }),
        });
        const data = await res.json();
        setLaudoSummary(data?.ok && data.text ? String(data.text) : data?.error || 'Não foi possível analisar o documento agora.');
      } catch {
        setLaudoSummary('Não foi possível analisar o documento agora.');
      } finally {
        setLaudoLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };
  const [aguaMl, setAguaMl] = useState<number | null>(null);
  const [waterLoading, setWaterLoading] = useState(true);
  const [healthLoading, setHealthLoading] = useState(true);
  const [savingWater, setSavingWater] = useState(false);
  const [waterError, setWaterError] = useState(false);
  const [customMl, setCustomMl] = useState('250');
  const [splashKey, setSplashKey] = useState(0);

  const [sleepHours, setSleepHours] = useState('');
  const [energy, setEnergy] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [savedLogs, setSavedLogs] = useState<DailyWellbeingLog[]>([]);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [watchHealth, setWatchHealth] = useState<{
    snapshot_date: string;
    steps_count: number;
    sleep_minutes: number;
    avg_heart_rate: number | null;
    active_calories: number;
    exercise_minutes: number;
  } | null>(null);

  const todayIso = getTodayBrtIso();

  useEffect(() => {
    let alive = true;
    Promise.all([
      fetch('/api/android/health', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/hoje/water', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([healthData, waterData]) => {
      if (!alive) return;
      if (healthData?.ok && Array.isArray(healthData.snapshots) && healthData.snapshots.length > 0) {
        setWatchHealth(healthData.snapshots[0]);
      }
      if (!waterData?.ok || typeof waterData.waterMl !== 'number') setWaterError(true);
      else setAguaMl(waterData.waterMl);
    }).finally(() => {
      if (alive) {
        setWaterLoading(false);
        setHealthLoading(false);
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    // Privacidade médica: nunca persiste check-in de saúde/sintomas em localStorage — limpa chave legada no mount.
    try {
      localStorage.removeItem(LEGACY_CHECKIN_STORAGE_KEY);
    } catch {}
    setHydrated(true);
  }, []);

  const addWater = (amount: number) => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const rounded = Math.round(amount);
    if (savingWater) return;
    setSavingWater(true);
    setWaterError(false);
    playFeedback('action');
    void fetch('/api/hoje/water', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ addMl: rounded }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.ok || typeof d.waterMl !== 'number') throw new Error();
        setAguaMl(d.waterMl);
        setSplashKey(k => k + 1);
        window.dispatchEvent(new Event('medusa:water-updated'));
      })
      .catch(() => setWaterError(true))
      .finally(() => setSavingWater(false));
  };

  const handleSaveCheckin = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: DailyWellbeingLog = {
      date: todayIso,
      sleepHours: sleepHours.trim(),
      energy,
      note: note.trim(),
    };
    const next = [entry, ...savedLogs.filter((x) => x.date !== todayIso)].slice(0, 14);
    setSavedLogs(next);
    window.dispatchEvent(new CustomEvent('medusa:checkin', {detail: entry}));
    playFeedback('success');
    setSavedNotice('Registrado nesta sessão.');
    setTimeout(() => setSavedNotice(null), 2600);
  };

  const pct = Math.min(100, Math.round(((aguaMl ?? 0) / WATER_GOAL_ML) * 100));

  return (
    <main
      id="corpo-main"
      className="w-full pb-20 px-4 sm:px-8 max-w-[1360px] mx-auto flex flex-col gap-6 pt-6 flex-1"
      aria-label="Corpo e Bem-estar"
    >
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
            Corpo
          </h1>
          <p className="text-[12px] text-text-muted mt-0.5">
            {profileLoaded ? <>{profile.pesoKg} kg · {profile.alturaM} m · Meta de água calculada: {WATER_GOAL_ML} ml/dia · Dormir às {profile.dormirMeta}</> : 'Carregando medidas do perfil…'}
          </p>
        </div>
        <span className="text-[12px] text-text-muted">
          {!profileLoaded ? 'Carregando perfil…' : !cloudSynced ? 'Perfil sem confirmação da nuvem' : (profile.exames || []).length === 1
            ? '1 exame acompanhado'
            : `${(profile.exames || []).length} exames acompanhados`}
        </span>
      </header>

      {/* Dados reais do Relógio / Xiaomi Health Connect */}
      {(watchHealth || healthLoading) && (
        <section className="bg-surface rounded-2xl p-5 border border-[#94DFC8]/35 shadow-calm flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[19px] text-[#2E7D6A] dark:text-[#94DFC8]">watch</span>
              <h2 className="text-[14.5px] font-semibold text-text-primary">Relógio &amp; Saúde</h2>
            </div>
            <span className="text-[11px] font-mono text-text-muted">
              {watchHealth ? watchHealth.snapshot_date.split('-').reverse().join('/') : healthLoading ? 'Carregando…' : 'Sem leitura'}
            </span>
          </div>
          {watchHealth ? <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-surface-secondary/60 border border-border/60">
              <div className="text-[11px] text-text-muted">Passos</div>
              <div className="text-xl font-bold font-mono text-[#2E7D6A] dark:text-[#94DFC8] tabular-nums">
                {watchHealth.steps_count.toLocaleString('pt-BR')}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-surface-secondary/60 border border-border/60">
              <div className="text-[11px] text-text-muted">Calorias ativas</div>
              <div className="text-xl font-bold font-mono text-[#9E6F32] dark:text-[#F2CFA0] tabular-nums">
                {watchHealth.active_calories} kcal
              </div>
            </div>
            <div className="p-3 rounded-xl bg-surface-secondary/60 border border-border/60">
              <div className="text-[11px] text-text-muted">Sono</div>
              <div className="text-xl font-bold font-mono text-[#8B7AC9] dark:text-[#C6B7F5] tabular-nums">
                {watchHealth.sleep_minutes > 0
                  ? `${Math.floor(watchHealth.sleep_minutes / 60)}h${String(watchHealth.sleep_minutes % 60).padStart(2, '0')}m`
                  : '—'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-surface-secondary/60 border border-border/60">
              <div className="text-[11px] text-text-muted">Batimentos / Treino</div>
              <div className="text-xl font-bold font-mono text-[#3B74A6] dark:text-[#9ACBF5] tabular-nums">
                {watchHealth.avg_heart_rate
                  ? `${watchHealth.avg_heart_rate} bpm`
                  : watchHealth.exercise_minutes > 0
                    ? `${watchHealth.exercise_minutes} min`
                    : '—'}
              </div>
            </div>
          </div> : <div role="status" className="min-h-[120px] grid place-items-center rounded-xl bg-surface-secondary/35 border border-border/50 text-[13px] text-text-muted">
            {healthLoading ? 'Carregando dados reais do relógio…' : 'Sem leitura real do relógio para mostrar.'}
          </div>}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* 1. Hidratação real (sincronizada com Hoje e Agenda) */}
        <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-text-primary">Hidratação de hoje</h2>
            <span className="text-[12px] font-mono text-text-muted tabular-nums">
              {waterLoading ? 'Carregando…' : aguaMl !== null ? `${pct}%` : 'Sem leitura'}
            </span>
          </div>

          {hydrated && aguaMl !== null && (
            <div className="motion-cadence" role="progressbar" aria-label="Meta diária de hidratação" aria-valuenow={pct}>
              <span style={{ width: '100%', transform: `scaleX(${pct / 100})` }} />
            </div>
          )}
          <div className="flex flex-col sm:flex-row items-center gap-5">
            {waterError && <p role="alert" className="text-sm">Sem confirmação. Confira o total antes de repetir.</p>}
            {waterLoading ? (
              <div role="status" aria-label="Carregando hidratação" className="h-36 w-36 shrink-0 rounded-full bg-surface-secondary/55 animate-pulse" />
            ) : aguaMl === null ? (
              <div role="status" className="h-36 w-36 shrink-0 grid place-items-center rounded-full border border-border/60 bg-surface-secondary/35 px-4 text-center text-[12px] text-text-muted">
                {waterError ? 'Leitura indisponível' : 'Sem leitura de hoje'}
              </div>
            ) : (
              <CopoAguaAnimado ml={aguaMl} meta={WATER_GOAL_ML} splashKey={splashKey} />
            )}

            <div className="flex-1 w-full space-y-3">
              <div>
                <div className="text-2xl font-bold text-text-primary tabular-nums">
                  {waterLoading ? 'Carregando…' : aguaMl !== null ? `${aguaMl} ml` : 'Sem leitura'}
                </div>
                <div className="text-[12px] text-text-muted">
                  Meta diária: {WATER_GOAL_ML} ml
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {[200, 300, 500].map((val) => (
                  <button
                    key={val}
                    type="button"
                    disabled={savingWater} onClick={() => addWater(val)}
                    className="btn-interactive px-3 py-1.5 rounded-xl bg-surface-secondary hover:bg-surface-elevated border border-border/70 text-[12px] font-medium text-text-primary"
                  >
                    +{val} ml
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  addWater(Number(customMl));
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="number"
                  min={50}
                  max={2000}
                  step={50}
                  value={customMl}
                  onChange={(e) => setCustomMl(e.target.value)}
                  aria-label="Quantidade personalizada em ml"
                  className="w-24 px-3 py-1.5 rounded-xl bg-surface-secondary/70 border border-border/70 text-[12.5px] text-text-primary focus:outline-none focus:border-medusa-primary"
                />
                <button
                  type="submit"
                  className="btn-interactive px-3.5 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[12px] font-semibold"
                >
                  Encher copo
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* 2. Check-in diário real (sono e energia — opcional, sem números inventados) */}
        <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-text-primary">Check-in de hoje</h2>
            {savedNotice && (
              <span className="text-[11.5px] font-medium text-[#2A7A73] dark:text-medusa-primary">
                {savedNotice}
              </span>
            )}
          </div>

          <form onSubmit={handleSaveCheckin} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-[12px] text-text-secondary">
                <span>Horas dormidas</span>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={16}
                  placeholder="Ex: 7.5"
                  value={sleepHours}
                  onChange={(e) => setSleepHours(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-surface-secondary/70 border border-border/70 text-[13px] text-text-primary focus:outline-none focus:border-medusa-primary"
                />
              </label>

              <div className="flex flex-col gap-1.5 text-[12px] text-text-secondary">
                <span>Energia (1 a 5)</span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        setEnergy(lvl);
                        playFeedback('press');
                      }}
                      className={`flex-1 py-2 rounded-xl text-[12px] font-semibold border transition-colors duration-75 ${
                        energy === lvl
                          ? 'bg-medusa-primary text-[#1C2420] border-medusa-primary'
                          : 'bg-surface-secondary/60 border-border/70 text-text-secondary hover:text-text-primary'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="flex flex-col gap-1.5 text-[12px] text-text-secondary">
              <span>Como você está se sentindo? (opcional)</span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ex: descansado, dor de cabeça leve, cansado do ônibus..."
                className="px-3 py-2 rounded-xl bg-surface-secondary/70 border border-border/70 text-[12.5px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-medusa-primary"
              />
            </label>

            <button
              type="submit"
              className="btn-interactive px-4 py-2 rounded-xl bg-medusa-primary text-[#1C2420] text-[12.5px] font-semibold"
            >
              Salvar check-in
            </button>
          </form>
        </section>
      </div>

      {/* 3. Exames e consultas reais */}
      <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-[15px] font-semibold text-text-primary">Exames recentes e agendados</h2>
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-medusa-primary text-[#1C2420] text-[11.5px] font-semibold cursor-pointer">
            <span className="material-symbols-outlined text-[15px]">upload_file</span>
            <span>{laudoLoading ? 'Lendo laudo...' : 'Enviar laudo p/ IA'}</span>
            <input type="file" accept="image/*,.pdf" onChange={handleUploadLaudo} className="hidden" />
          </label>
        </div>
        {laudoSummary && (
          <div className="p-3.5 rounded-xl bg-surface-secondary/60 border border-medusa-primary/40 text-[12px] text-text-primary whitespace-pre-wrap">
            {laudoSummary}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(profile.exames || []).map((ex) => {
            // Detecta se a data mencionada no exame já passou (e o exame não foi concluído)
            const dateMatch = `${ex.dateLabel} ${ex.notes || ''}`.match(/\b(\d{2})\/(\d{2})(?:\/(\d{4}))?\b/);
            let isOverdue = false;
            if (dateMatch && ex.status !== 'concluido') {
              const dd = Number(dateMatch[1]);
              const mm = Number(dateMatch[2]);
              const yyyy = dateMatch[3] ? Number(dateMatch[3]) : mm === 12 ? 2026 : 2027;
              const iso = `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
              if (iso < todayIso) isOverdue = true;
            }
            return (
              <div
                key={ex.id}
                className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                  isOverdue
                    ? 'bg-[#F0A8B0]/14 border-[#D67280]/55'
                    : 'bg-surface-secondary/50 border-border/60'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-mono font-semibold ${
                        isOverdue ? 'text-[#B95C68] dark:text-[#F0A8B0]' : 'text-medusa-primary'
                      }`}
                    >
                      {ex.dateLabel}
                      {isOverdue ? ' · Atrasado' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playFeedback('action');
                        const nextSt = NEXT_EXAM_STATUS[ex.status] || 'agendado';
                        updateProfile((p) => ({
                          ...p,
                          exames: (p.exames || []).map((item) =>
                            item.id === ex.id ? { ...item, status: nextSt } : item
                          ),
                        }));
                      }}
                      className="px-2 py-0.5 rounded-full bg-surface border border-border/70 text-[10.5px] font-medium text-text-primary hover:border-medusa-primary"
                    >
                      {EXAM_STATUS_LABEL[ex.status] || ex.status}
                    </button>
                  </div>
                  <div className="text-[13px] font-semibold text-text-primary leading-snug">{ex.name}</div>
                  <p className="text-[11.5px] text-text-secondary">{ex.notes}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Histórico real registrado (se existir) */}
      {savedLogs.length > 0 && (
        <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-3">
          <h2 className="text-[14px] font-semibold text-text-primary">Registros recentes</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {savedLogs.slice(0, 6).map((log) => (
              <div
                key={log.date}
                className="p-3 rounded-xl bg-surface-secondary/50 border border-border/60 space-y-1 text-[12px]"
              >
                <div className="font-mono text-[11px] text-text-muted">{log.date}</div>
                <div className="text-text-primary font-medium">
                  {log.sleepHours ? `Sono: ${log.sleepHours}h` : 'Sono não informado'}
                  {log.energy ? ` · Energia ${log.energy}/5` : ''}
                </div>
                {log.note && <div className="text-text-secondary text-[11.5px]">{log.note}</div>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Treinos sincronizados com o relógio */}
      <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-[14px] font-semibold text-text-primary">
            Treinos &amp; Atividade Física
          </h2>
          <p className="text-[12.5px] text-text-secondary max-w-2xl">
            Assim que o relógio registrar sua próxima caminhada, corrida ou treino, o resumo aparece automaticamente aqui.
          </p>
        </div>
        <span className="shrink-0 px-3 py-1.5 rounded-xl bg-surface-secondary border border-border/60 text-[11.5px] text-text-muted">
          {watchHealth ? `Última leitura: ${watchHealth.snapshot_date.split('-').reverse().join('/')}` : 'Aguardando relógio'}
        </span>
      </section>
    </main>
  );
}
