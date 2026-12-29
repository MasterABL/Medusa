'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useShell } from '@/context/ShellContext';
import type { SpotifyPlaybackState, SpotifyStatus } from '@/lib/spotify/spotifyClient';
import {
  fetchSpotifyPlayback, fetchSpotifyStatus, postSpotifyPlayback, spotifyConnectPath,
  SpotifyPlaybackError, type PlaybackCommand,
} from '@/lib/spotify/spotifyPlayerApi';

const buttonClass = 'btn-interactive grid h-9 w-9 place-items-center rounded-full hover:bg-surface focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none disabled:opacity-40';
const linkClass = 'inline-flex min-h-9 items-center rounded-lg px-2 text-xs font-semibold underline focus-visible:ring-2 focus-visible:ring-focus-ring focus:outline-none';
const rateLimitMessage = 'O Spotify limitou as solicitações. Aguarde antes de tentar novamente.';

export function SpotifyMiniPlayer({ initiallyExpanded = false } = {}) {
  const { triggerIslandNotification, setIslandActivity } = useShell();
  const panelId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const playbackRead = useRef<AbortController | null>(null);
  const playbackCommand = useRef<AbortController | null>(null);
  const [expanded, setExpanded] = useState(initiallyExpanded);
  const [status, setStatus] = useState<SpotifyStatus | 'unavailable'>();
  const [playback, setPlayback] = useState<SpotifyPlaybackState | null>();
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchSpotifyStatus(controller.signal).then(
      (result) => { if (!controller.signal.aborted) setStatus(result); },
      () => { if (!controller.signal.aborted) setStatus('unavailable'); },
    );
    return () => controller.abort();
  }, []);

  const reportError = useCallback((problem: unknown, fallback: string) => {
    const reason = problem instanceof SpotifyPlaybackError ? problem.reason : undefined;
    switch (reason) {
      case 'not_connected':
        setStatus({ ok: true, configured: true, connected: false, reason });
        setPlayback(undefined);
        setError('Conecte o Spotify novamente.');
        break;
      case 'not_configured':
        setStatus({ ok: true, configured: false, connected: false, reason });
        setPlayback(undefined);
        setError(null);
        break;
      case 'rate_limited':
        setError(rateLimitMessage);
        break;
      case 'playback_forbidden':
        setError('O Spotify não permitiu o controle da reprodução.');
        break;
      case 'playback_not_found':
        setPlayback(null);
        setError('Abra o Spotify e inicie a reprodução em um dispositivo.');
        break;
      default:
        setError(fallback);
    }
  }, []);

  const refreshPlayback = useCallback(async () => {
    if (panel.current?.hidden !== false || document.visibilityState !== 'visible' ||
        playbackRead.current || playbackCommand.current) return;

    const controller = new AbortController();
    playbackRead.current = controller;
    setLoading(true);
    setError(null);
    try {
      const result = await fetchSpotifyPlayback(controller.signal);
      if (!controller.signal.aborted && result !== undefined) setPlayback(result);
    } catch (problem) {
      if (!controller.signal.aborted) {
        setPlayback(undefined);
        reportError(problem, 'Não foi possível consultar a reprodução.');
      }
    } finally {
      if (playbackRead.current === controller) {
        playbackRead.current = null;
        setLoading(false);
      }
    }
  }, [reportError]);

  const connected = typeof status === 'object' && status.connected;
  useEffect(() => {
    if (!connected || !expanded) return;

    function cancelRead() {
      playbackRead.current?.abort();
      playbackRead.current = null;
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'visible') {
        void refreshPlayback();
      } else {
        cancelRead();
        setLoading(false);
      }
    }

    onVisibilityChange();
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      cancelRead();
      setLoading(false);
    };
  }, [connected, expanded, refreshPlayback]);

  useEffect(() => () => playbackCommand.current?.abort(), []);

  const item = playback?.item;
  const creator = item?.type === 'track' ? item.artists?.map((artist) => artist.name).join(', ')
    : item?.type === 'episode' ? item.show?.name : undefined;
  const canControl = playback?.device.is_active && !playback.device.is_restricted && !pending && !loading;
  const disallows = playback?.actions?.disallows;
  const isPlaying = playback?.is_playing === true;
  const toggleLabel = isPlaying ? 'Pausar' : 'Reproduzir';
  const showPlayback = isPlaying && connected && expanded;
  const playingItem = showPlayback ? item?.name : undefined;
  useEffect(() => {
    if (!showPlayback) return;
    setIslandActivity({
      title: 'Spotify em reprodução',
      desc: playingItem,
      kind: 'playback',
      state: 'active',
    }, 'spotify-connected');
    return () => setIslandActivity(null, 'spotify-connected');
  }, [playingItem, setIslandActivity, showPlayback]);

  async function sendCommand(action: PlaybackCommand) {
    if (!canControl || playbackRead.current || playbackCommand.current) return;

    const controller = new AbortController();
    playbackCommand.current = controller;
    setPending(true);
    setError(null);
    try {
      await postSpotifyPlayback(action, controller.signal);
      const labelMap: Record<PlaybackCommand, string> = {
        play: 'Reprodução solicitada',
        pause: 'Pausa solicitada',
        next: 'Avanço solicitado',
        previous: 'Faixa anterior solicitada',
      };
      triggerIslandNotification({
        title: `Spotify · ${labelMap[action]}`,
        kind: 'playback',
        state: 'active',
        durationMs: 2800,
      });
    } catch (problem) {
      if (!controller.signal.aborted) reportError(problem, 'Não foi possível confirmar o comando no Spotify.');
      return;
    } finally {
      playbackCommand.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
    if (!controller.signal.aborted) void refreshPlayback();
  }

  let subtitle = 'Consultando Spotify';
  if (status === 'unavailable') subtitle = 'Status indisponível';
  else if (status?.reason === 'not_configured') subtitle = 'Não configurado';
  else if (status?.reason === 'not_connected') subtitle = 'Desconectado';
  else if (connected) {
    if (item?.name) subtitle = item.name;
    else if (playback === null) subtitle = 'Sem reprodução ativa';
    else subtitle = error ? 'Reprodução indisponível' : 'Spotify conectado';
  }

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

      <div ref={panel} id={panelId} hidden={!expanded} className="border-t border-medusa-primary/20 px-3 py-2">
        {connected && (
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
                onClick={() => void sendCommand('previous')}
              >
                <span aria-hidden="true" className="material-symbols-outlined">skip_previous</span>
              </button>
              <button
                type="button"
                aria-label={toggleLabel}
                className={buttonClass}
                disabled={!canControl || (isPlaying ? disallows?.pausing : disallows?.resuming)}
                onClick={() => void sendCommand(isPlaying ? 'pause' : 'play')}
              >
                <span aria-hidden="true" className="material-symbols-outlined">{isPlaying ? 'pause' : 'play_arrow'}</span>
              </button>
              <button
                type="button"
                aria-label="Próxima"
                className={buttonClass}
                disabled={!canControl || disallows?.skipping_next}
                onClick={() => void sendCommand('next')}
              >
                <span aria-hidden="true" className="material-symbols-outlined">skip_next</span>
              </button>
              <button
                type="button"
                aria-label="Atualizar reprodução"
                className={buttonClass}
                disabled={pending || loading}
                onClick={() => void refreshPlayback()}
              >
                <span aria-hidden="true" className="material-symbols-outlined">refresh</span>
              </button>
            </div>
            <p role="status" className="text-xs text-text-secondary">
              {pending ? 'Enviando comando…' : loading ? 'Atualizando reprodução…' : null}
            </p>
          </>
        )}
        {error && <p role="alert" className="text-xs text-text-secondary">{error}</p>}
        {status && status !== 'unavailable' && status.reason === 'not_connected' && (
          <a href={spotifyConnectPath} className={linkClass}>Conectar Spotify</a>
        )}
        {status && status !== 'unavailable' && status.reason === 'not_configured' && (
          <p className="text-xs text-text-secondary">A integração com o Spotify ainda não foi configurada.</p>
        )}
        {(status === 'unavailable' || (status && !status.connected)) && (
          <a href="https://open.spotify.com/" target="_blank" rel="noreferrer" className={linkClass}>Abrir no Spotify</a>
        )}
      </div>
    </section>
  );
}
