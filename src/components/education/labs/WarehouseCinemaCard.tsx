'use client';

import { useRef, useState } from 'react';

const FILM_STAGES = [
  {
    title: 'Recebimento',
    detail: 'A porta da doca abre, o palete entra e passa pela conferência no totem antes de seguir para o estoque.',
  },
  {
    title: 'Armazenamento',
    detail: 'A empilhadeira recolhe o palete, gira em direção à Zona A e eleva a carga até a prateleira de alto valor.',
  },
  {
    title: 'Separação ABC',
    detail: 'Itens Classe A ficam mais próximos da expedição para encurtar o deslocamento na montagem dos pedidos.',
  },
  {
    title: 'Expedição',
    detail: 'A visão geral conecta doca e zonas A, B e C, mostrando o equilíbrio entre espaço, giro e acuracidade.',
  },
] as const;

export default function WarehouseCinemaCard() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(0);
  const [failed, setFailed] = useState(false);
  const stageIdx = Math.min(FILM_STAGES.length - 1, Math.floor(position * FILM_STAGES.length));

  function seekTo(index: number) {
    const nextPos = index / FILM_STAGES.length;
    setPosition(nextPos);
    const el = videoRef.current;
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return;
    el.currentTime = Math.min(el.duration - 0.02, el.duration * nextPos);
  }

  return (
    <div className="border-b border-border/50 bg-surface-secondary/20 px-3 py-2.5 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-text-secondary">
          Resumo em vídeo 3D leve (ótimo no celular sem gastar GPU)
        </span>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-text-primary hover:bg-surface-secondary transition-colors"
        >
          {open ? 'Ocultar vídeo 3D' : 'Ver vídeo 3D leve'}
        </button>
      </div>

      {open && (
        <div className="mt-3 overflow-hidden rounded-2xl border border-border/60 bg-surface text-text-primary">
          {failed ? (
            <p className="px-4 py-6 text-xs text-text-secondary">
              Não foi possível carregar o vídeo agora. Use as etapas abaixo ou o estúdio 3D interativo.
            </p>
          ) : (
            <video
              ref={videoRef}
              className="block aspect-video w-full bg-[#1f282e]"
              src="/lessons/faculdade/estoque-fluxo.mp4"
              poster="/lessons/faculdade/estoque-fluxo.jpg"
              controls
              playsInline
              preload="metadata"
              aria-label="Vídeo 3D leve do fluxo de logística e estoque Curva ABC"
              onError={() => setFailed(true)}
              onTimeUpdate={(e) => {
                const el = e.currentTarget;
                if (el.duration > 0) setPosition(Math.min(0.999, el.currentTime / el.duration));
              }}
            />
          )}

          <div className="space-y-2 p-3.5">
            <div className="flex flex-wrap gap-1.5" aria-label="Etapas do vídeo 3D de estoque">
              {FILM_STAGES.map((stage, idx) => (
                <button
                  key={stage.title}
                  type="button"
                  aria-pressed={stageIdx === idx}
                  onClick={() => seekTo(idx)}
                  className={
                    'rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ' +
                    (stageIdx === idx
                      ? 'border-[#143f37] bg-[#143f37] text-white'
                      : 'border-border bg-surface-secondary text-text-secondary hover:text-text-primary')
                  }
                >
                  {idx + 1}. {stage.title}
                </button>
              ))}
            </div>
            <p className="text-xs leading-relaxed text-text-primary">{FILM_STAGES[stageIdx].detail}</p>
            <p className="text-[11px] text-text-muted">
              Animação esquemática renderizada em Blender/Cycles com o mesmo galpão do laboratório interativo abaixo.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
