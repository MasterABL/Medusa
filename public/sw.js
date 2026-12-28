// Medusa PWA Service Worker — Sprint 1 (Offline-First seguro)
// REGRA DE SEGURANÇA: NUNCA faz cache de /api/* (dados financeiros, médicos ou pessoais privados).
const SHELL_CACHE = 'medusa-shell-v2';
const STATIC_ASSETS = ['/offline.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('medusa-shell-') && k !== SHELL_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Nunca cacheia rotas de API nem login/auth
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/login')) {
    return;
  }

  // Assets estáticos imutáveis do Next.js -> Cache-first
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        });
      }),
    );
    return;
  }

  // Navegação HTML -> Network-first com fallback para o shell offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(async () => (await caches.match('/offline.html')) ||
        new Response('Sem conexão. Tente novamente.', { status: 503 })),
    );
  }
});

// Pronto para Fase 3 (Web Push VAPID sem payload sensível)
self.addEventListener('push', (event) => {
  let payload = { title: 'Medusa', body: 'Você tem uma atualização pendente.', url: '/' };
  try {
    if (event.data) payload = { ...payload, ...event.data.json() };
  } catch {
    // fallback genérico
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      tag: payload.tag,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { url: payload.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = event.notification.data?.url;
  const targetUrl = typeof path === 'string' && /^\/(?![\/\\])/.test(path) ? path : '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const c of clients) {
        if ('focus' in c && new URL(c.url).pathname === '/') {
          return c.navigate(targetUrl).then(client => (client || c).focus());
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    }),
  );
});
