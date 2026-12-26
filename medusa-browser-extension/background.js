const BASE_URL = 'https://medusa-livid-iota.vercel.app';
const MAX_DAILY_PASSES = 2;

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

async function syncFocusState() {
  const stored = await chrome.storage.local.get(['medusaToken', 'focusActive', 'focusReason', 'focusState']);
  const medusaToken = stored.medusaToken;
  if (!medusaToken) {
    await chrome.storage.local.set({ focusActive: false, focusState: 'unpaired' });
    return { ok: false, focusActive: false, focusState: 'unpaired' };
  }

  try {
    const res = await fetch(`${BASE_URL}/api/android/focus?mode=state`, {
      headers: { Authorization: `Bearer ${medusaToken}` },
      cache: 'no-store',
    });
    // Em falha temporária HTTP 5xx, mantém o último estado conhecido (não desliga o escudo!)
    if (!res.ok) {
      return {
        ok: false,
        focusActive: Boolean(stored.focusActive),
        focusState: stored.focusState || 'error',
        reason: stored.focusReason || '',
      };
    }
    const data = await res.json();
    const active = Boolean(data.active);
    const state = data.state || (active ? 'applied' : 'idle');
    await chrome.storage.local.set({
      focusActive: active,
      focusState: state,
      focusReason: data.reason || '',
      lastSyncAt: Date.now(),
    });
    chrome.action.setBadgeText({ text: active ? 'ON' : '' });
    chrome.action.setBadgeBackgroundColor({ color: '#94DFC8' });
    return { ok: true, focusActive: active, focusState: state, reason: data.reason || '' };
  } catch {
    // Offline: preserva último estado do escudo até reconectar
    return {
      ok: false,
      focusActive: Boolean(stored.focusActive),
      focusState: 'offline',
      reason: stored.focusReason || '',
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
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Falha ao enviar comando.' };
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
      .get(['focusActive', 'focusReason', 'passUntilBySite', 'passCountDate', 'passCountToday'])
      .then((st) => {
        const today = getTodayBrtStr();
        const usedToday = st.passCountDate === today ? Number(st.passCountToday || 0) : 0;
        const map = st.passUntilBySite && typeof st.passUntilBySite === 'object' ? st.passUntilBySite : {};
        const siteUntil = Number(map[site] || 0);
        const passRemainingMs = Math.max(0, siteUntil - Date.now());
        sendResponse({
          focusActive: Boolean(st.focusActive),
          reason: st.focusReason || '',
          passActive: passRemainingMs > 0,
          passRemainingMs,
          passesRemaining: Math.max(0, MAX_DAILY_PASSES - usedToday),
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
