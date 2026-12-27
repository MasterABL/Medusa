const BASE_URL = 'https://medusa-livid-iota.vercel.app';
const MAX_DAILY_PASSES = 2;
const DEFAULT_FOCUS_MS = 45 * 60 * 1000;

function getTodayBrtStr() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
  }
}

function getExtensionVersion() {
  try {
    return chrome.runtime.getManifest().version || '1.2.0';
  } catch {
    return '1.2.0';
  }
}

function computePassesRemaining(stored) {
  const today = getTodayBrtStr();
  const usedToday = stored.passCountDate === today ? Number(stored.passCountToday || 0) : 0;
  return Math.max(0, MAX_DAILY_PASSES - usedToday);
}

function resolveOfflineFocusActive(stored) {
  const rawActive = Boolean(stored.focusActive);
  const expiresAt = Number(stored.focusExpiresAt || 0);
  if (rawActive && expiresAt > 0 && Date.now() > expiresAt) {
    return { active: false, expired: true };
  }
  return { active: rawActive, expired: false };
}

async function syncFocusState() {
  const stored = await chrome.storage.local.get([
    'medusaToken',
    'focusActive',
    'focusReason',
    'focusState',
    'focusExpiresAt',
    'lastSyncAt',
    'passCountDate',
    'passCountToday',
  ]);
  const passesRemaining = computePassesRemaining(stored);
  const version = getExtensionVersion();
  const medusaToken = stored.medusaToken;

  if (!medusaToken) {
    await chrome.storage.local.set({ focusActive: false, focusState: 'unpaired', focusExpiresAt: 0 });
    chrome.action.setBadgeText({ text: '' });
    return {
      ok: false,
      focusActive: false,
      focusState: 'unpaired',
      reason: '',
      passesRemaining,
      lastSyncAt: stored.lastSyncAt || null,
      version,
    };
  }

  try {
    const res = await fetch(`${BASE_URL}/api/android/focus?mode=state`, {
      headers: { Authorization: `Bearer ${medusaToken}` },
      cache: 'no-store',
    });

    // Token revogado ou inválido -> limpa estado antigo e mostra alerta imediato
    if (res.status === 401 || res.status === 403) {
      await chrome.storage.local.set({
        focusActive: false,
        focusState: 'invalid_token',
        focusReason: '',
        focusExpiresAt: 0,
      });
      chrome.action.setBadgeText({ text: '!' });
      chrome.action.setBadgeBackgroundColor({ color: '#F0A8B0' });
      return {
        ok: false,
        focusActive: false,
        focusState: 'invalid_token',
        reason: '',
        passesRemaining,
        lastSyncAt: stored.lastSyncAt || null,
        version,
      };
    }

    // Em falha temporária HTTP 5xx, mantém estado válido e expira automaticamente se passou do prazo
    if (!res.ok) {
      const offline = resolveOfflineFocusActive(stored);
      if (offline.expired) {
        await chrome.storage.local.set({ focusActive: false, focusState: 'idle', focusExpiresAt: 0 });
        chrome.action.setBadgeText({ text: '' });
      }
      return {
        ok: false,
        focusActive: offline.active,
        focusState: offline.expired ? 'idle' : stored.focusState || 'error',
        reason: offline.active ? stored.focusReason || '' : '',
        passesRemaining,
        lastSyncAt: stored.lastSyncAt || null,
        version,
      };
    }

    const data = await res.json();
    const active = Boolean(data.active);
    const state = data.state || (active ? 'applied' : 'idle');
    const now = Date.now();

    let focusExpiresAt = 0;
    if (active) {
      if (typeof data.expiresAt === 'number' && Number.isFinite(data.expiresAt) && data.expiresAt > now) {
        focusExpiresAt = data.expiresAt;
      } else if (typeof data.expiresAt === 'string' && !Number.isNaN(Date.parse(data.expiresAt))) {
        focusExpiresAt = Date.parse(data.expiresAt);
      } else if (data.updatedAt && !Number.isNaN(Date.parse(data.updatedAt))) {
        const durMin = Number(data.durationMinutes) > 0 ? Number(data.durationMinutes) : 45;
        focusExpiresAt = Date.parse(data.updatedAt) + durMin * 60 * 1000;
      } else {
        focusExpiresAt = now + DEFAULT_FOCUS_MS;
      }
    }

    await chrome.storage.local.set({
      focusActive: active,
      focusState: state,
      focusReason: data.reason || '',
      focusExpiresAt,
      lastSyncAt: now,
    });
    chrome.action.setBadgeText({ text: active ? 'ON' : '' });
    chrome.action.setBadgeBackgroundColor({ color: '#94DFC8' });
    return {
      ok: true,
      focusActive: active,
      focusState: state,
      reason: data.reason || '',
      focusExpiresAt,
      passesRemaining,
      lastSyncAt: now,
      version,
    };
  } catch {
    // Offline: preserva último estado do escudo, mas expira automaticamente se já passou focusExpiresAt
    const offline = resolveOfflineFocusActive(stored);
    if (offline.expired) {
      await chrome.storage.local.set({ focusActive: false, focusState: 'idle', focusExpiresAt: 0 });
      chrome.action.setBadgeText({ text: '' });
    }
    return {
      ok: false,
      focusActive: offline.active,
      focusState: 'offline',
      reason: offline.active ? stored.focusReason || '' : '',
      passesRemaining,
      lastSyncAt: stored.lastSyncAt || null,
      version,
    };
  }
}

async function toggleFocus(enable) {
  const { medusaToken } = await chrome.storage.local.get(['medusaToken']);
  if (!medusaToken) return { ok: false, error: 'Cole sua chave medusa_and_... primeiro.' };

  try {
    const res = await fetch(`${BASE_URL}/api/android/focus`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${medusaToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        command: enable ? 'enable_dnd' : 'disable_dnd',
        durationMinutes: 45,
        reason: enable ? 'Foco em tudo · Notebook Windows' : 'Foco encerrado · Notebook',
      }),
    });
    if (res.status === 401 || res.status === 403) {
      await chrome.storage.local.set({
        focusActive: false,
        focusState: 'invalid_token',
        focusReason: '',
        focusExpiresAt: 0,
      });
      chrome.action.setBadgeText({ text: '!' });
      chrome.action.setBadgeBackgroundColor({ color: '#F0A8B0' });
      return { ok: false, error: 'Chave inválida ou revogada. Atualize sua chave abaixo.' };
    }
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Falha ao enviar comando.' };
    }
    if (enable) {
      await chrome.storage.local.set({
        focusActive: true,
        focusExpiresAt: Date.now() + DEFAULT_FOCUS_MS,
      });
    } else {
      await chrome.storage.local.set({
        focusActive: false,
        focusExpiresAt: 0,
      });
    }
    await syncFocusState();
    return { ok: true, focusActive: enable };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

function ensureFocusPollAlarm() {
  chrome.alarms.get('medusa_focus_poll', (existing) => {
    if (!existing) {
      chrome.alarms.create('medusa_focus_poll', { periodInMinutes: 0.5 });
    }
  });
}

chrome.runtime.onInstalled.addListener(() => {
  ensureFocusPollAlarm();
  void syncFocusState();
});

chrome.runtime.onStartup.addListener(() => {
  ensureFocusPollAlarm();
  void syncFocusState();
});

ensureFocusPollAlarm();

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'medusa_focus_poll') {
    void syncFocusState();
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'SYNC_NOW') {
    syncFocusState().then(sendResponse);
    return true;
  }
  if (msg?.type === 'TOGGLE_FOCUS') {
    toggleFocus(Boolean(msg.enable)).then(sendResponse);
    return true;
  }
  // Lê direto do cache local (zero tempestade de requisições na Vercel por aba aberta!)
  if (msg?.type === 'GET_TAB_SHIELD') {
    const site = String(msg.site || 'Redes');
    chrome.storage.local
      .get(['focusActive', 'focusReason', 'focusExpiresAt', 'passUntilBySite', 'passCountDate', 'passCountToday'])
      .then(async (st) => {
        const offline = resolveOfflineFocusActive(st);
        if (offline.expired) {
          await chrome.storage.local.set({ focusActive: false, focusState: 'idle', focusExpiresAt: 0 });
          chrome.action.setBadgeText({ text: '' });
        }
        const passesRemaining = computePassesRemaining(st);
        const map = st.passUntilBySite && typeof st.passUntilBySite === 'object' ? st.passUntilBySite : {};
        const siteUntil = Number(map[site] || 0);
        const passRemainingMs = Math.max(0, siteUntil - Date.now());
        sendResponse({
          focusActive: offline.active,
          reason: offline.active ? st.focusReason || '' : '',
          passActive: passRemainingMs > 0,
          passRemainingMs,
          passesRemaining,
        });
      });
    return true;
  }
  // Passe de 5 min restrito ao site específico + cota diária de 2 passes/dia (igual Android!)
  if (msg?.type === 'GRANT_PASS_5M') {
    const site = String(msg.site || 'Redes');
    chrome.storage.local
      .get(['passUntilBySite', 'passCountDate', 'passCountToday'])
      .then(async (st) => {
        const today = getTodayBrtStr();
        const usedToday = st.passCountDate === today ? Number(st.passCountToday || 0) : 0;
        if (usedToday >= MAX_DAILY_PASSES) {
          sendResponse({ ok: false, passesRemaining: 0 });
          return;
        }
        const map = st.passUntilBySite && typeof st.passUntilBySite === 'object' ? { ...st.passUntilBySite } : {};
        const until = Date.now() + 5 * 60 * 1000;
        map[site] = until;
        const nextUsed = usedToday + 1;
        await chrome.storage.local.set({
          passUntilBySite: map,
          passCountDate: today,
          passCountToday: nextUsed,
        });
        sendResponse({ ok: true, until, passesRemaining: Math.max(0, MAX_DAILY_PASSES - nextUsed) });
      });
    return true;
  }
  return false;
});
