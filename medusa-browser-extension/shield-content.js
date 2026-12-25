(() => {
  const OVERLAY_ID = 'medusa-focus-shield-overlay';

  function getSiteLabel() {
    const host = location.hostname.toLowerCase();
    if (host.includes('tiktok')) return 'TikTok';
    if (host.includes('instagram')) return 'Instagram';
    if (host.includes('youtube')) return 'YouTube';
    return 'Redes';
  }

  function pauseAllVideos() {
    document.querySelectorAll('video').forEach((v) => {
      try {
        v.pause();
      } catch {}
    });
  }

  function removeShield() {
    const el = document.getElementById(OVERLAY_ID);
    if (el) el.remove();
  }

  function showShield(reason) {
    if (document.getElementById(OVERLAY_ID)) return;
    pauseAllVideos();

    const siteName = getSiteLabel();
    let seconds = 10;

    const root = document.createElement('div');
    root.id = OVERLAY_ID;
    Object.assign(root.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '2147483647',
      background: 'linear-gradient(160deg, #0E1614 0%, #151722 55%, #1A1419 100%)',
      color: '#F0F6F3',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
      padding: '28px',
      textAlign: 'center',
    });

    root.innerHTML = `
      <div style="padding:6px 14px;border-radius:999px;background:rgba(198,183,245,0.16);border:1px solid rgba(198,183,245,0.4);color:#C6B7F5;font-size:12px;font-weight:600;margin-bottom:24px;">
        Medusa OS · Modo Foco ativo
      </div>
      <div id="medusa-shield-circle" style="width:128px;height:128px;border-radius:50%;background:radial-gradient(circle, rgba(198,183,245,0.45), rgba(148,223,200,0.14));display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:700;margin-bottom:24px;transition:transform 2s ease-in-out;">
        10s
      </div>
      <h1 id="medusa-shield-title" style="font-size:24px;font-weight:700;margin:0 0 10px 0;">
        Respire fundo por 10 segundos
      </h1>
      <p style="max-width:440px;font-size:14px;line-height:1.55;color:#A7B7B0;margin:0 0 28px 0;">
        ${reason ? `${reason}. ` : ''}Seu Modo Foco está ligado no Medusa. Você realmente quer abrir o ${siteName} agora?
      </p>
      <div style="display:flex;flex-direction:column;gap:10px;width:100%;max-width:320px;">
        <button id="medusa-btn-back" style="height:46px;border:none;border-radius:14px;background:#94DFC8;color:#101D19;font-size:14px;font-weight:700;cursor:pointer;">
          Voltar pro Medusa
        </button>
        <button id="medusa-btn-pass" style="display:none;height:40px;border:1px solid rgba(240,168,176,0.4);border-radius:12px;background:transparent;color:#F0A8B0;font-size:13px;font-weight:600;cursor:pointer;">
          Liberar por 5 minutos
        </button>
      </div>
    `;

    document.documentElement.appendChild(root);

    const circle = root.querySelector('#medusa-shield-circle');
    const title = root.querySelector('#medusa-shield-title');
    const btnBack = root.querySelector('#medusa-btn-back');
    const btnPass = root.querySelector('#medusa-btn-pass');

    btnBack?.addEventListener('click', () => {
      window.location.href = 'https://medusa-livid-iota.vercel.app';
    });

    btnPass?.addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'GRANT_PASS_5M' }, () => {
        removeShield();
      });
    });

    let grow = true;
    const interval = setInterval(() => {
      if (!document.getElementById(OVERLAY_ID)) {
        clearInterval(interval);
        return;
      }
      pauseAllVideos();
      if (circle) circle.style.transform = grow ? 'scale(1.1)' : 'scale(0.92)';
      grow = !grow;
      if (seconds > 0) {
        seconds -= 1;
        if (circle) circle.textContent = seconds > 0 ? `${seconds}s` : '✓';
        if (seconds === 0) {
          if (title) title.textContent = `O que você veio buscar no ${siteName}?`;
          if (btnPass) btnPass.style.display = 'block';
        }
      }
    }, 1000);
  }

  function evaluate() {
    try {
      chrome.runtime.sendMessage({ type: 'GET_TAB_SHIELD' }, (res) => {
        if (chrome.runtime.lastError || !res) return;
        if (res.focusActive && !res.passActive) {
          showShield(res.reason || '');
        } else {
          removeShield();
        }
      });
    } catch {}
  }

  evaluate();
  setInterval(evaluate, 15000);
})();
