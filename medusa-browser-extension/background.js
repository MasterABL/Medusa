const BASE_URL = 'https://medusa-livid-iota.vercel.app';

async function syncFocusState() {
  const { medusaToken } = await chrome.storage.local.get(['medusaToken']);
  if (!medusaToken) {
    await chrome.storage.local.set({ focusActive: false, focusState: 'unpaired' });
    return { ok: false, focusActive: false, focusState: 'unpaired' };
  }

  try {
    const res = await fetch(`${BASE_URL}/api/android/focus?mode=state`, {
      headers: { Authorization: `Bearer ${medusaToken}` },
      cache: 'no-store',
    });
    if (!res.ok) return { ok: false, focusActive: false, focusState: 'error' };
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
    return { ok: false, focusActive: false, focusState: 'offline' };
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

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('medusa_focus_poll', { periodInMinutes: 0.5 });
  void syncFocusState();
});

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
  if (msg?.type === 'GET_TAB_SHIELD') {
    syncFocusState().then(async (state) => {
      const { passUntil = 0 } = await chrome.storage.local.get(['passUntil']);
      sendResponse({
        focusActive: Boolean(state.focusActive),
        reason: state.reason || '',
        passActive: Date.now() < passUntil,
      });
    });
    return true;
  }
  if (msg?.type === 'GRANT_PASS_5M') {
    const until = Date.now() + 5 * 60 * 1000;
    chrome.storage.local.set({ passUntil: until }).then(() => sendResponse({ ok: true, until }));
    return true;
  }
  return false;
});
