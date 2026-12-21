'use client';

import React, { useEffect, useState } from 'react';

interface CheckinLog {
  date: string;
  sleepHours: string;
  energy: number | null;
  note: string;
}

/**
 * Painel lateral do Corpo: SOMENTE dados reais registrados pelo usuário.
 * Sem HRV, prontidão, treino ou sono inventados — ausência vira "Sem dados".
 */
export function BodyContextPanel() {
  const [aguaMl, setAguaMl] = useState<number | null>(null);
  const [last, setLast] = useState<CheckinLog | null>(null);

  useEffect(() => {
    const read = () => {
      try {
        const today = new Date().toISOString().slice(0, 10);
        setAguaMl(localStorage.getItem('medusa_agua_date') === today ? Number(localStorage.getItem('medusa_agua_ml') || 0) : 0);
        const raw = localStorage.getItem('medusa_body_checkin_v1');
        const arr = raw ? JSON.parse(raw) : [];
        setLast(Array.isArray(arr) && arr.length > 0 ? arr[0] : null);
      } catch {}
    };
    read();
    window.addEventListener('medusa:sync-local', read);
    window.addEventListener('storage', read);
    return () => {
      window.removeEventListener('medusa:sync-local', read);
      window.removeEventListener('storage', read);
    };
  }, []);

  return (
    <div className="space-y-5">
      <div className="space-y-1.5 pb-4 border-b border-border/60">
        <span className="text-[11px] font-semibold text-text-primary">Perfil físico</span>
        <div className="text-[13px] text-text-primary font-mono">57 kg · 1,67 m (IMC 20,4)</div>
        <div className="text-[11px] text-text-muted">Sono atual: 23h–01h → 06:20 (meta 22h30)</div>
      </div>

      <div className="space-y-2 pb-4 border-b border-border/60">
        <span className="text-[11px] font-semibold text-text-primary">Água hoje</span>
        <div className="text-2xl font-bold text-text-primary tabular-nums">
          {aguaMl === null ? '—' : `${aguaMl} ml`}
        </div>
        <div className="text-[11px] text-text-muted">Meta 2000 ml (35 ml/kg) · registro manual</div>
      </div>

      <div className="space-y-1.5 pb-4 border-b border-border/60">
        <span className="text-[11px] font-semibold text-text-primary">Exames em andamento</span>
        <div className="text-[11.5px] text-text-secondary space-y-1">
          <div>• Espirometria: a agendar</div>
          <div>• Raio-X Seios da Face: retirar 23/12</div>
          <div>• Tórax: 06/01 às 16:00 (chegar 15:50)</div>
        </div>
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
