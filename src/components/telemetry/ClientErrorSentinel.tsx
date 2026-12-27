'use client';

import { useEffect } from 'react';

/**
 * Sentinela silencioso de erros reais do Medusa.
 * Captura erros JS não tratados e falhas HTTP >= 400 de rotas /api/*
 * e registra automaticamente no Supabase (/api/telemetry/error),
 * evitando que o Abimael precise copiar códigos de erro à mão.
 */
export function ClientErrorSentinel() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const recentKeys = new Map<string, number>();
    const DEDUPE_MS = 20_000;

    const reportError = (payload: {
      source: string;
      endpoint?: string;
      httpStatus?: number;
      message: string;
      details?: string;
    }) => {
      const key = `${payload.source}|${payload.endpoint || ''}|${payload.httpStatus || ''}|${payload.message.slice(0, 80)}`;
      const now = Date.now();
      const prev = recentKeys.get(key);
      if (prev && now - prev < DEDUPE_MS) return;
      recentKeys.set(key, now);
      if (recentKeys.size > 40) recentKeys.clear();

      try {
        void originalFetch('/api/telemetry/error', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            route: window.location.pathname || '/',
            ...payload,
          }),
          keepalive: true,
        }).catch(() => {});
      } catch {}
    };

    const originalFetch = window.fetch.bind(window);
    window.fetch = (async (...args: Parameters<typeof fetch>) => {
      const input = args[0];
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const isInternalApi =
        (url.startsWith('/api/') || url.includes('/api/')) &&
        !url.includes('/api/telemetry/error') &&
        !url.includes('/api/auth/status');

      try {
        const res = await originalFetch(...args);
        if (isInternalApi && res.status >= 400 && !(res.status === 401 && window.location.pathname === '/login')) {
          const clone = res.clone();
          void clone
            .text()
            .then((txt) => {
              reportError({
                source: 'api_http',
                endpoint: url.split('?')[0].slice(0, 140),
                httpStatus: res.status,
                message: `HTTP ${res.status} em ${url.split('?')[0]}`,
                details: txt.slice(0, 400),
              });
            })
            .catch(() => {});
        }
        return res;
      } catch (err) {
        if (isInternalApi && !(err instanceof Error && err.name === 'AbortError')) {
          reportError({
            source: 'api_network',
            endpoint: url.split('?')[0].slice(0, 140),
            message: err instanceof Error ? err.message : 'Falha de rede em API',
          });
        }
        throw err;
      }
    }) as typeof fetch;

    const onWindowError = (event: ErrorEvent) => {
      if (!event?.message) return;
      reportError({
        source: 'window_error',
        message: event.message,
        details: `${event.filename || ''}:${event.lineno || 0}`,
      });
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event?.reason;
      const msg = reason instanceof Error ? reason.message : String(reason || 'Promise rejeitada');
      if (/AbortError/i.test(msg)) return;
      reportError({
        source: 'unhandled_rejection',
        message: msg,
      });
    };

    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    return () => {
      window.fetch = originalFetch;
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  return null;
}
