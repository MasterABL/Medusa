const statusPill = document.getElementById('statusPill');
const statusText = document.getElementById('statusText');
const toggleBtn = document.getElementById('toggleBtn');
const tokenInput = document.getElementById('tokenInput');
const saveBtn = document.getElementById('saveBtn');
const saveMsg = document.getElementById('saveMsg');

let currentActive = false;

function render(state) {
  currentActive = Boolean(state?.focusActive);
  if (currentActive) {
    statusPill.textContent = 'Foco ON';
    statusPill.className = 'pill';
    statusText.textContent = 'TikTok, Instagram e YouTube blindados no notebook e celular.';
    toggleBtn.textContent = 'Encerrar Foco';
    toggleBtn.className = 'btn-stop';
  } else {
    statusPill.textContent = state?.focusState === 'unpaired' ? 'Sem chave' : 'Livre';
    statusPill.className = 'pill off';
    statusText.textContent =
      state?.focusState === 'unpaired'
        ? 'Cole abaixo a mesma chave medusa_and_... do seu celular.'
        : 'Modo Foco desligado. Clique abaixo para silenciar tudo por 45 min.';
    toggleBtn.textContent = 'Ligar Foco em tudo';
    toggleBtn.className = 'btn-focus';
  }
}

async function init() {
  const { medusaToken } = await chrome.storage.local.get(['medusaToken']);
  if (medusaToken) tokenInput.value = medusaToken;
  chrome.runtime.sendMessage({ type: 'SYNC_NOW' }, (res) => render(res));
}

toggleBtn.addEventListener('click', () => {
  toggleBtn.disabled = true;
  chrome.runtime.sendMessage({ type: 'TOGGLE_FOCUS', enable: !currentActive }, (res) => {
    toggleBtn.disabled = false;
    if (!res?.ok) {
      saveMsg.textContent = res?.error || 'Erro ao alternar foco.';
      return;
    }
    chrome.runtime.sendMessage({ type: 'SYNC_NOW' }, (st) => render(st));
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
  chrome.runtime.sendMessage({ type: 'SYNC_NOW' }, (res) => {
    saveMsg.textContent = res?.ok ? 'Conectado ao seu Medusa ✓' : 'Chave recusada ou sem conexão.';
    render(res);
  });
});

void init();
