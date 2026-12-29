'use client';

import { useEffect, useId, useState } from 'react';
import type { SpotifyPlaybackState, SpotifyStatus } from '@/lib/spotify/spotifyClient';

type PlaybackCommand = 'previous' | 'play' | 'pause' | 'next';
type DisconnectedStatus = Extract<SpotifyStatus, { connected: false }>;

type SpotifyMiniPlayerProps =
  | { status?: DisconnectedStatus }
  | {
      status: Extract<SpotifyStatus, { connected: true }>;
      playback: SpotifyPlaybackState | null;
      onPlaybackCommand: (command: PlaybackCommand) => void;
      pending?: boolean;
    };

const buttonClass = 'btn-interactive grid h-9 w-9 place-items-center rounded-full hover:bg-surface focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none disabled:opacity-40';

export function SpotifyMiniPlayer(props: SpotifyMiniPlayerProps = {}) {
  const panelId = useId();
  const [expanded, setExpanded] = useState(false);
  const [remoteStatus, setRemoteStatus] = useState<DisconnectedStatus | 'unavailable'>();
  const suppliedStatus = props.status;

  useEffect(() => {
    if (suppliedStatus) return;
    const controller = new AbortController();

    async function loadStatus() {
      try {
        const response = await fetch('/api/spotify/status', {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error('Spotify status unavailable');
        const status: SpotifyStatus = await response.json();
        if (!controller.signal.aborted) {
          setRemoteStatus(status.ok && status.connected === false ? status : 'unavailable');
        }
      } catch {
        if (!controller.signal.aborted) setRemoteStatus('unavailable');
      }
    }

    void loadStatus();
    return () => controller.abort();
  }, [suppliedStatus]);

  const status = suppliedStatus ?? remoteStatus;
  const controls = 'playback' in props ? props : null;
  const playback = controls?.playback;
  const item = playback?.item;
  const creator = item?.type === 'track' ? item.artists.map((artist) => artist.name).join(', ') : item?.show.name;
  const canControl = playback?.device.is_active && !playback.device.is_restricted && !controls?.pending;
  const disallows = playback?.actions?.disallows;
  const isPlaying = playback?.is_playing === true;
  const toggleLabel = isPlaying ? 'Pausar' : 'Reproduzir';

  let subtitle = 'Consultando Spotify';
  if (status === 'unavailable') subtitle = 'Indisponível';
  else if (status?.reason === 'not_configured') subtitle = 'Não configurado';
  else if (status?.reason === 'not_connected') subtitle = 'Desconectado';
  else if (status?.connected) subtitle = item?.name ?? 'Sem reprodução';

  return (
    <section aria-label="Spotify" className="w-full max-w-xs rounded-2xl border border-medusa-primary/30 bg-medusa-primary/10 text-text-primary">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded((open) => !open)}
        className="btn-interactive flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none"
      >
        <span aria-hidden="true" className="material-symbols-outlined text-[20px]">graphic_eq</span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold">Spotify</span>
          <span aria-live="polite" className="block truncate text-xs text-text-secondary">{subtitle}</span>
        </span>
        <span aria-hidden="true" className="material-symbols-outlined text-[18px]">
          {expanded ? 'expand_less' : 'expand_more'}
        </span>
      </button>

      <div id={panelId} hidden={!expanded} className="border-t border-medusa-primary/20 px-3 py-2">
        {controls ? (
          <>
            {(creator || playback?.device.name) && (
              <div className="mb-1 text-xs text-text-secondary">
                {creator && <p className="truncate">{creator}</p>}
                {playback?.device.name && <p className="truncate">{playback.device.name}</p>}
              </div>
            )}
            <div className="flex items-center justify-center gap-1">
              <button
                type="button"
                aria-label="Anterior"
                className={buttonClass}
                disabled={!canControl || disallows?.skipping_prev}
                onClick={() => controls.onPlaybackCommand('previous')}
              >
                <span aria-hidden="true" className="material-symbols-outlined">skip_previous</span>
              </button>
              <button
                type="button"
                aria-label={toggleLabel}
                className={buttonClass}
                disabled={!canControl || (isPlaying ? disallows?.pausing : disallows?.resuming)}
                onClick={() => controls.onPlaybackCommand(isPlaying ? 'pause' : 'play')}
              >
                <span aria-hidden="true" className="material-symbols-outlined">{isPlaying ? 'pause' : 'play_arrow'}</span>
              </button>
              <button
                type="button"
                aria-label="Próxima"
                className={buttonClass}
                disabled={!canControl || disallows?.skipping_next}
                onClick={() => controls.onPlaybackCommand('next')}
              >
                <span aria-hidden="true" className="material-symbols-outlined">skip_next</span>
              </button>
            </div>
          </>
        ) : (
          <a href="https://open.spotify.com/" target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center rounded-lg px-2 text-xs font-semibold underline focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none">
            Abrir no Spotify
          </a>
        )}
      </div>
    </section>
  );
}
