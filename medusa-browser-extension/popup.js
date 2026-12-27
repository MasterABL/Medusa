const statusPill = document.getElementById('statusPill');
const statusText = document.getElementById('statusText');
const toggleBtn = document.getElementById('toggleBtn');
const tokenInput = document.getElementById('tokenInput');
const saveBtn = document.getElementById('saveBtn');
const saveMsg = document.getElementById('saveMsg');
const versionBadge = document.getElementById('versionBadge');
const connStatus = document.getElementById('connStatus');
const passesText = document.getElementById('passesText');

let currentActive = false;

function sendRuntimeMessage(payload, cb) {
  try {
    chrome.runtime.sendMessage(payload, (res) => {
      if (chrome.runtime.lastError) {
        cb(null, chrome.runtime.lastError.message || 'Erro de comunicação');
        return;
      }
      cb(res, null);
    });
  } catch (err) {
    cb(null, String(err));
  }
}

function render(state) {
  currentActive = Boolean(state?.focusActive);
  const version = state?.version || '1.2.0';
  if (versionBadge) versionBadge.textContent = `v${version}`;

  const passesRemaining = typeof state?.passesRemaining === 'number' ? state.passesRemaining : 2;
  if (passesText) passesText.textContent = `Pausas hoje: ${passesRemaining}/2`;

  const focusState = state?.focusState || 'idle';
  if (connStatus) {
    if (focusState === 'unpaired') {
      connStatus.textContent = 'Sem chave';
      connStatus.className = 'conn-muted';
    } else if (focusState === 'invalid_token') {
      connStatus.textContent = 'Chave inválida';
      connStatus.className = 'conn-err';
    } else if (focusState === 'offline' || focusState === 'error' || !state?.ok) {
      connStatus.textContent = 'Sem conexão';
      connStatus.className = 'conn-warn';
    } else {
      connStatus.textContent = 'Conectado ✓';
      connStatus.className = 'conn-ok';
    }
  }

  if (currentActive) {
    statusPill.textContent = 'Foco ON';
    statusPill.className = 'pill';
    statusText.textContent = 'TikTok, Instagram e YouTube blindados no notebook e celular.';
    toggleBtn.textContent = 'Encerrar Foco';
    toggleBtn.className = 'btn-stop';
  } else if (focusState === 'invalid_token') {
    statusPill.textContent = 'Chave inválida';
    statusPill.className = 'pill error';
    statusText.textContent = 'Sua chave foi recusada ou revogada. Cole a nova chave do Medusa abaixo.';
    toggleBtn.textContent = 'Ligar Foco em tudo';
    toggleBtn.className = 'btn-focus';
  } else if (focusState === 'unpaired') {
    statusPill.textContent = 'Sem chave';
    statusPill.className = 'pill off';
    statusText.textContent = 'Cole abaixo a mesma chave medusa_and_... do seu celular.';
    toggleBtn.textContent = 'Ligar Foco em tudo';
    toggleBtn.className = 'btn-focus';
  } else if (focusState === 'offline') {
    statusPill.textContent = 'Sem conexão';
    statusPill.className = 'pill warn';
    statusText.textContent = 'Sem acesso ao servidor agora. O escudo sincroniza assim que a internet voltar.';
    toggleBtn.textContent = 'Ligar Foco em tudo';
    toggleBtn.className = 'btn-focus';
  } else {
    statusPill.textContent = 'Livre';
    statusPill.className = 'pill off';
    statusText.textContent = 'Modo Foco desligado. Clique abaixo para silenciar tudo por 45 min.';
    toggleBtn.textContent = 'Ligar Foco em tudo';
    toggleBtn.className = 'btn-focus';
  }
}

async function init() {
  const { medusaToken } = await chrome.storage.local.get(['medusaToken']);
  if (medusaToken) tokenInput.value = medusaToken;
  sendRuntimeMessage({ type: 'SYNC_NOW' }, (res, err) => {
    if (err) {
      render({ ok: false, focusActive: false, focusState: 'offline' });
      return;
    }
    render(res);
  });
}

toggleBtn.addEventListener('click', () => {
  toggleBtn.disabled = true;
  sendRuntimeMessage({ type: 'TOGGLE_FOCUS', enable: !currentActive }, (res, err) => {
    toggleBtn.disabled = false;
    if (err || !res?.ok) {
      saveMsg.textContent = err || res?.error || 'Erro ao alternar foco.';
      return;
    }
    saveMsg.textContent = '';
    sendRuntimeMessage({ type: 'SYNC_NOW' }, (st, syncErr) => {
      if (!syncErr && st) render(st);
    });
  });
});

saveBtn.addEventListener('click', async () => {
  const val = tokenInput.value.trim();
  if (!val) {
    saveMsg.textContent = 'Cole sua chave primeiro.';
    return;
  }
  await chrome.storage.local.set({ medusaToken: val });
  saveMsg.textContent = 'Testando conexão...';
  sendRuntimeMessage({ type: 'SYNC_NOW' }, (res, err) => {
    if (err || !res) {
      saveMsg.textContent = 'Sem conexão com a extensão.';
      render({ ok: false, focusActive: false, focusState: 'offline' });
      return;
    }
    if (res.ok) {
      saveMsg.textContent = 'Conectado ao seu Medusa ✓';
    } else if (res.focusState === 'invalid_token') {
      saveMsg.textContent = 'Chave inválida ou revogada.';
    } else {
      saveMsg.textContent = 'Sem conexão com o Medusa.';
    }
    render(res);
  });
});

void init();
