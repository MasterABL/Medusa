'use client';

import React, { useEffect, useState } from 'react';
import { playFeedback } from '@/lib/audioFeedback';
import { getTodayBrtIso } from '@/lib/dateBrt';
import { BodySource, CorpoModulesGrid } from './CorpoModulesGrid';
import { bodyReading, numberInRange } from '@/lib/corpo/bodyModules';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';
import './orbita-corpo.css';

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

  const [sleepHours, setSleepHours] = useState('');
  const [energy, setEnergy] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [savedLogs, setSavedLogs] = useState<DailyWellbeingLog[]>([]);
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
      else setAguaMl(bodyReading(waterData.waterMl > 0 ? waterData.waterMl : null, 'record').value);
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
  }, []);

  const addWater = (amount: number) => {
    if (!Number.isInteger(amount) || amount < 1 || amount > 2000) return;
    if (savingWater) return;
    setSavingWater(true);
    setWaterError(false);
    playFeedback('action');
    void fetch('/api/hoje/water', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ addMl: amount }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.ok || typeof d.waterMl !== 'number') throw new Error();
        setAguaMl(d.waterMl);
        window.dispatchEvent(new Event('medusa:water-updated'));
      })
      .catch(() => setWaterError(true))
      .finally(() => setSavingWater(false));
  };

  const handleSaveCheckin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sleepHours.trim() && energy === null && !note.trim()) return;
    const entry: DailyWellbeingLog = {
      date: todayIso,
      sleepHours: sleepHours.trim(),
      energy,
      note: note.trim(),
    };
    setSavedLogs((current) => [entry, ...current.filter((log) => log.date !== todayIso)].slice(0, 14));
    window.dispatchEvent(new CustomEvent('medusa:checkin', {detail: entry}));
    playFeedback('success');
  };

  const waterProgress = aguaMl === null || !profileLoaded ? null : Math.min(100, Math.round((aguaMl / WATER_GOAL_ML) * 100));
  const latestCheckin = savedLogs.find((log) => log.date === todayIso);
  const previousCheckins = savedLogs.filter((log) => log.date !== todayIso).slice(0, 6);
  const watchSleep = bodyReading(watchHealth?.sleep_minutes, 'watch');
  const lastWatchDate = watchHealth?.snapshot_date.split('-').reverse().join('/');
  const metrics = [
    { label: 'Passos', reading: bodyReading(watchHealth?.steps_count, 'watch'), unit: '' },
    { label: 'Calorias ativas', reading: bodyReading(bodyReading(watchHealth?.active_calories, 'watch').value, 'estimate'), unit: ' kcal' },
    { label: 'Batimentos', reading: bodyReading(watchHealth?.avg_heart_rate, 'watch'), unit: ' bpm' },
    { label: 'Atividade', reading: bodyReading(watchHealth?.exercise_minutes, 'watch'), unit: ' min' },
  ];

  return (
    <main
      id="corpo-main"
      className="orbita-corpo w-full pb-20 px-4 sm:px-8 max-w-[1360px] mx-auto flex flex-col gap-6 pt-6 flex-1 min-w-0"
      aria-label="Corpo e Bem-estar"
    >
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
            Corpo
          </h1>
          {profileLoaded && <p className="text-sm text-text-secondary">{profile.pesoKg} kg · {profile.alturaM} m</p>}
        </div>
        <span className="text-[12px] text-text-muted">
          {!profileLoaded ? 'Carregando perfil…' : !cloudSynced ? 'Perfil sem confirmação da nuvem' : (profile.exames || []).length === 1
            ? '1 exame acompanhado'
            : `${(profile.exames || []).length} exames acompanhados`}
        </span>
      </header>

      <CorpoModulesGrid
        hydration={
          <div className="orbita-tool-group" aria-busy={waterLoading}>
            <h3>Hidratação de hoje</h3>
            <div className="orbita-tool-actions">
              {waterLoading ? <span role="status">Carregando…</span> : <>
                {aguaMl !== null && <strong>{aguaMl.toLocaleString('pt-BR')} ml</strong>}
                <BodySource source={aguaMl === null ? 'missing' : 'record'} />
              </>}
              {profileLoaded && <span>Meta estimada de {WATER_GOAL_ML.toLocaleString('pt-BR')} ml</span>}
            </div>
            {waterProgress !== null && <progress aria-label="Progresso da meta de hidratação" max={100} value={waterProgress} />}
            {waterError && <p role="alert">Sem confirmação do total de água.</p>}
            <div className="orbita-tool-actions">
              {[200, 300, 500].map((amount) => (
                <button key={amount} type="button" disabled={waterLoading || savingWater} onClick={() => addWater(amount)}>+{amount} ml</button>
              ))}
            </div>
            <form className="orbita-tool-actions" onSubmit={(event) => {
              event.preventDefault();
              const amount = numberInRange(customMl, 1, 2000);
              if (amount !== null) addWater(amount);
            }}>
              <label>Quantidade (ml)<input type="number" min="1" max="2000" required value={customMl}
                onChange={(event) => setCustomMl(event.target.value)} /></label>
              <button type="submit" disabled={waterLoading || savingWater}>Registrar água</button>
            </form>
          </div>
        }
        recovery={
          <>
            <div className="orbita-tool-group" aria-busy={healthLoading}>
              <h3>Sono de hoje</h3>
              <div className="orbita-tool-actions">
                {healthLoading ? <span role="status">Carregando…</span> : watchHealth?.snapshot_date === todayIso && watchSleep.value !== null ? <>
                  <strong>{Math.floor(watchSleep.value / 60)} h {watchSleep.value % 60} min</strong>
                  <BodySource source="watch" />
                </> : <BodySource source="missing" />}
              </div>
            </div>
            <form className="orbita-tool-group" onSubmit={handleSaveCheckin}>
              <h3>Check-in de hoje</h3>
              <div className="orbita-tool-fields">
                <label>Horas dormidas (estimativa)<input type="number" step="any" min="0" max="24" value={sleepHours}
                  onChange={(event) => setSleepHours(event.target.value)} /></label>
                <label>Disposição<select value={energy ?? ''} onChange={(event) => setEnergy(event.target.value ? Number(event.target.value) : null)}>
                  <option value="">Sem dado</option>
                  {[1, 2, 3, 4, 5].map((level) => <option key={level} value={level}>{level} de 5</option>)}
                </select></label>
              </div>
              <label>Como descansou?<input type="text" maxLength={200} value={note} onChange={(event) => setNote(event.target.value)} /></label>
              <div className="orbita-tool-actions">
                <button type="submit" disabled={!sleepHours.trim() && energy === null && !note.trim()}>Salvar nesta sessão</button>
              </div>
            </form>
            {latestCheckin && <div role="status" className="orbita-tool-group">
              <div className="orbita-tool-actions">
                <BodySource source="record" />
                <span>Salvo nesta sessão</span>
              </div>
              {latestCheckin.sleepHours && <div className="orbita-tool-actions">
                <span>{latestCheckin.sleepHours.replace('.', ',')} h de sono</span>
                <BodySource source="estimate" />
              </div>}
              {latestCheckin.energy !== null && <span>Disposição {latestCheckin.energy}/5</span>}
              {latestCheckin.note && <span>{latestCheckin.note}</span>}
            </div>}
          </>
        }
      />

      <section id="corpo-watch-card" aria-busy={healthLoading} className="orbita-tool-card">
        <div className="orbita-tool-actions justify-between">
          <h2>Relógio &amp; Saúde</h2>
          {lastWatchDate && <span>{lastWatchDate}</span>}
        </div>
        {healthLoading ? <p role="status">Carregando…</p> : <dl className="orbita-body-metrics grid gap-3">
          {metrics.map(({ label, reading, unit }) => (
            <div className="orbita-tool-group p-3" key={label}>
              <dt>{label}</dt>
              <dd className="orbita-tool-actions">
                {reading.value !== null && <strong>{reading.value.toLocaleString('pt-BR')}{unit}</strong>}
                <BodySource source={reading.source} />
              </dd>
            </div>
          ))}
        </dl>}
      </section>

      {/* 3. Exames e consultas reais */}
      <section className="orbita-tool-card">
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
                        isOverdue ? 'text-[#803543] dark:text-[#F0A8B0]' : 'text-text-secondary'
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
      {previousCheckins.length > 0 && (
        <section className="bg-surface rounded-2xl p-5 border border-border/70 shadow-calm flex flex-col gap-3">
          <h2 className="text-[14px] font-semibold text-text-primary">Registros recentes</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {previousCheckins.map((log) => (
              <div
                key={log.date}
                className="p-3 rounded-xl bg-surface-secondary/50 border border-border/60 space-y-1 text-[12px]"
              >
                <div className="font-mono text-[11px] text-text-muted">{log.date}</div>
                <div className="text-text-primary font-medium">
                  {log.sleepHours ? `Sono estimado ${log.sleepHours} h` : 'Sono não informado'}
                  {log.energy ? ` · Disposição ${log.energy}/5` : ''}
                </div>
                {log.note && <div className="text-text-secondary text-[11.5px]">{log.note}</div>}
              </div>
            ))}
          </div>
        </section>
      )}

    </main>
  );
}
