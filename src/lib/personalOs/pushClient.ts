/**
 * Cliente Web Push do navegador (Sprint 2 · Fase 3).
 * Registra o aparelho no Supabase para receber notificações 24/7 mesmo com o navegador fechado.
 */

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isBrowserPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  );
}

export async function subscribeDeviceToMedusaPush(): Promise<{ ok: boolean; error?: string }> {
  if (!isBrowserPushSupported()) {
    return { ok: false, error: 'Este navegador não suporta notificações Web Push.' };
  }

  const perm = await Notification.requestPermission();
  if (perm !== 'granted') {
    return { ok: false, error: 'Permissão de notificação recusada no navegador.' };
  }

  const metaRes = await fetch('/api/push/subscribe', { cache: 'no-store' });
  const meta = (await metaRes.json()) as { ok?: boolean; publicKey?: string | null };
  const publicKey = meta.publicKey || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '';
  if (!publicKey) {
    return { ok: false, error: 'Chave VAPID pública ainda não configurada.' };
  }

  const reg =
    (await navigator.serviceWorker.getRegistration('/')) ||
    (await navigator.serviceWorker.register('/sw.js', { scope: '/' }));
  await navigator.serviceWorker.ready;

  const existing = await reg.pushManager.getSubscription();
  const sub =
    existing ||
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey) as unknown as BufferSource,
    }));

  const json = sub.toJSON();
  const saveRes = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'subscribe',
      endpoint: json.endpoint,
      keys: json.keys,
    }),
  });
  const saveData = (await saveRes.json()) as { ok?: boolean; error?: string };
  if (!saveRes.ok || !saveData.ok) {
    return { ok: false, error: saveData.error || 'Falha ao salvar assinatura no servidor.' };
  }
  return { ok: true };
}

export async function sendImmediateTestPush(): Promise<{ ok: boolean; sent?: number; error?: string }> {
  const res = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'test' }),
  });
  return (await res.json()) as { ok: boolean; sent?: number; error?: string };
}

export async function scheduleCloudTestJob(delayMinutes = 1): Promise<{ ok: boolean; runAt?: string; error?: string }> {
  const res = await fetch('/api/personal-os/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Medusa · Lembrete 24/7',
      body: 'Disparado pelo servidor com o navegador fechado.',
      targetUrl: '/',
      delayMinutes,
    }),
  });
  return (await res.json()) as { ok: boolean; runAt?: string; error?: string };
}
