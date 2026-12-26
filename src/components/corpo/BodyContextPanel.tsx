'use client';

import React, { useEffect, useState } from 'react';
import { useMedusaLiveProfile } from '@/context/MedusaLiveProfileContext';

interface CheckinLog {
  date: string;
  sleepHours: string;
  energy: number | null;
  note: string;
}

const EXAM_STATUS_TEXT: Record<string, string> = {
  a_agendar: 'a agendar',
  agendado: 'agendado',
  retirar_resultado: 'retirar resultado',
  concluido: 'concluído',
};

/**
 * Painel lateral do Corpo: SOMENTE dados reais do banco (/api/hoje/water + perfil na nuvem).
 * Zero exames fixos no código público, zero água antiga do navegador.
 */
export function BodyContextPanel() {
  const { profile, metaAguaMl } = useMedusaLiveProfile();
  const [aguaMl, setAguaMl] = useState<number | null>(null);
  const [last, setLast] = useState<CheckinLog | null>(null);

  useEffect(() => {
    let alive = true;
    const loadWater = () => {
      fetch('/api/hoje/water', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (alive && d?.ok && typeof d.waterMl === 'number') {
            setAguaMl(d.waterMl);
          }
        })
        .catch(() => null);
    };
    const readCheckin = () => {
      try {
        const raw = localStorage.getItem('medusa_body_checkin_v1');
        const arr = raw ? JSON.parse(raw) : [];
        setLast(Array.isArray(arr) && arr.length > 0 ? arr[0] : null);
      } catch {}
    };

    loadWater();
    readCheckin();
    window.addEventListener('medusa:water-updated', loadWater);
    window.addEventListener('medusa:sync-local', readCheckin);
    return () => {
      alive = false;
      window.removeEventListener('medusa:water-updated', loadWater);
      window.removeEventListener('medusa:sync-local', readCheckin);
    };
  }, []);

  const imc = profile.alturaM > 0 ? (profile.pesoKg / (profile.alturaM * profile.alturaM)).toFixed(1).replace('.', ',') : '—';
  const openExams = (profile.exames || []).filter((ex) => ex.status !== 'concluido');

  return (
    <div className="space-y-5">
      <div className="space-y-1.5 pb-4 border-b border-border/60">
        <span className="text-[11px] font-semibold text-text-primary">Perfil físico</span>
        <div className="text-[13px] text-text-primary font-mono">
          {profile.pesoKg} kg · {String(profile.alturaM).replace('.', ',')} m (IMC {imc})
        </div>
        <div className="text-[11px] text-text-muted">Meta de sono: dormir às {profile.dormirMeta}</div>
      </div>

      <div className="space-y-2 pb-4 border-b border-border/60">
        <span className="text-[11px] font-semibold text-text-primary">Água hoje</span>
        <div className="text-2xl font-bold text-text-primary tabular-nums">
          {aguaMl === null ? '—' : `${aguaMl} ml`}
        </div>
        <div className="text-[11px] text-text-muted">Meta {metaAguaMl} ml (35 ml/kg) · sincronizada</div>
      </div>

      <div className="space-y-1.5 pb-4 border-b border-border/60">
        <span className="text-[11px] font-semibold text-text-primary">Exames em andamento</span>
        {openExams.length > 0 ? (
          <div className="text-[11.5px] text-text-secondary space-y-1">
            {openExams.slice(0, 5).map((ex) => (
              <div key={ex.id}>
                • {ex.name}: {ex.dateLabel || EXAM_STATUS_TEXT[ex.status] || ex.status}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[11.5px] text-text-muted">Nenhum exame pendente cadastrado.</p>
        )}
      </div>

      <div className="space-y-2">
        <span className="text-[11px] font-semibold text-text-primary">Último check-in</span>
        {last ? (
          <div className="p-3 rounded-xl bg-surface-secondary/50 border border-border/60 text-[12px] space-y-1">
            <div className="font-mono text-[10.5px] text-text-muted">{last.date} · informado por você</div>
            <div className="text-text-primary">
              {last.sleepHours ? `Sono ${last.sleepHours}h` : 'Sono não informado'}
              {last.energy ? ` · Energia ${last.energy}/5` : ''}
            </div>
            {last.note && <div className="text-text-secondary">{last.note}</div>}
          </div>
        ) : (
          <p className="text-[12px] text-text-muted">Sem dados registrados.</p>
        )}
      </div>
    </div>
  );
}
