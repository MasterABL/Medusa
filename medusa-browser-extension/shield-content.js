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

  function mountWhenReady(node) {
    if (document.documentElement) {
      if (!document.getElementById(OVERLAY_ID)) {
        document.documentElement.appendChild(node);
      }
      return;
    }
    const observer = new MutationObserver(() => {
      if (document.documentElement) {
        observer.disconnect();
        if (!document.getElementById(OVERLAY_ID)) {
          document.documentElement.appendChild(node);
        }
      }
    });
    observer.observe(document, { childList: true });
    document.addEventListener(
      'DOMContentLoaded',
      () => {
        observer.disconnect();
        if (document.documentElement && !document.getElementById(OVERLAY_ID)) {
          document.documentElement.appendChild(node);
        }
      },
      { once: true },
    );
  }

  function showShield(reason, passesRemaining) {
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
      background: 'linear-gradient(160deg, #F6FBF8 0%, #F4F1FC 55%, #FDF4F6 100%)',
      color: '#1C2420',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
      padding: '28px',
      textAlign: 'center',
    });

    // Construção 100% via DOM + textContent (ZERO innerHTML — elimina risco de XSS!)
    const badge = document.createElement('div');
    Object.assign(badge.style, {
      padding: '6px 14px',
      borderRadius: '999px',
      background: 'rgba(198,183,245,0.28)',
      border: '1px solid rgba(155,137,217,0.55)',
      color: '#5D499E',
      fontSize: '12px',
      fontWeight: '700',
      marginBottom: '24px',
    });
    badge.textContent = 'Medusa OS · Modo Foco ativo';

    const circle = document.createElement('div');
    circle.id = 'medusa-shield-circle';
    Object.assign(circle.style, {
      width: '128px',
      height: '128px',
      borderRadius: '50%',
      background: 'radial-gradient(circle, rgba(148,223,200,0.55), rgba(198,183,245,0.22))',
      color: '#16352C',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '34px',
      fontWeight: '700',
      marginBottom: '24px',
      transition: 'transform 2s ease-in-out',
    });
    circle.textContent = '10s';

    const title = document.createElement('h1');
    title.id = 'medusa-shield-title';
    Object.assign(title.style, {
      fontSize: '24px',
      fontWeight: '700',
      margin: '0 0 10px 0',
      color: '#1C2420',
    });
    title.textContent = 'Respire fundo por 10 segundos';

    const desc = document.createElement('p');
    Object.assign(desc.style, {
      maxWidth: '440px',
      fontSize: '14px',
      lineHeight: '1.55',
      color: '#4B5751',
      margin: '0 0 28px 0',
    });
    const cleanReason = typeof reason === 'string' ? reason.trim() : '';
    desc.textContent = `${cleanReason ? `${cleanReason}. ` : ''}Seu Modo Foco está ligado no Medusa. Você realmente quer abrir o ${siteName} agora?`;

    const actions = document.createElement('div');
    Object.assign(actions.style, {
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      width: '100%',
      maxWidth: '320px',
    });

    const btnBack = document.createElement('button');
    btnBack.type = 'button';
    Object.assign(btnBack.style, {
      height: '46px',
      border: 'none',
      borderRadius: '14px',
      background: '#94DFC8',
      color: '#10201B',
      fontSize: '14px',
      fontWeight: '700',
      cursor: 'pointer',
    });
    btnBack.textContent = 'Voltar pro Medusa';
    btnBack.addEventListener('click', () => {
      window.location.href = 'https://medusa-livid-iota.vercel.app';
    });

    const btnPass = document.createElement('button');
    btnPass.type = 'button';
    Object.assign(btnPass.style, {
      display: 'none',
      height: '40px',
      border: '1px solid rgba(185,92,104,0.45)',
      borderRadius: '12px',
      background: 'rgba(240,168,176,0.18)',
      color: '#8E3A45',
      fontSize: '13px',
      fontWeight: '600',
      cursor: passesRemaining > 0 ? 'pointer' : 'not-allowed',
      opacity: passesRemaining > 0 ? '1' : '0.55',
    });
    btnPass.disabled = passesRemaining <= 0;
    btnPass.textContent =
      passesRemaining > 0
        ? `Liberar ${siteName} por 5 min (restam ${passesRemaining}/2 hoje)`
        : 'Limite diário de 2 pausas atingido hoje';
    btnPass.addEventListener('click', () => {
      if (passesRemaining <= 0) return;
      chrome.runtime.sendMessage({ type: 'GRANT_PASS_5M', site: siteName }, (resp) => {
        if (chrome.runtime.lastError) return;
        if (resp?.ok) removeShield();
      });
    });

    actions.appendChild(btnBack);
    actions.appendChild(btnPass);
    root.appendChild(badge);
    root.appendChild(circle);
    root.appendChild(title);
    root.appendChild(desc);
    root.appendChild(actions);
    mountWhenReady(root);

    let grow = true;
    const interval = setInterval(() => {
      if (!document.getElementById(OVERLAY_ID)) {
        clearInterval(interval);
        return;
      }
      pauseAllVideos();
      circle.style.transform = grow ? 'scale(1.1)' : 'scale(0.92)';
      grow = !grow;
      if (seconds > 0) {
        seconds -= 1;
        circle.textContent = seconds > 0 ? `${seconds}s` : '✓';
        if (seconds === 0) {
          title.textContent = `O que você veio buscar no ${siteName}?`;
          btnPass.style.display = 'block';
        }
      }
    }, 1000);
  }

  let passExpireTimer = null;

  function evaluate() {
    if (passExpireTimer) {
      clearTimeout(passExpireTimer);
      passExpireTimer = null;
    }
    try {
      chrome.runtime.sendMessage({ type: 'GET_TAB_SHIELD', site: getSiteLabel() }, (res) => {
        if (chrome.runtime.lastError || !res) return;
        if (res.focusActive && !res.passActive) {
          showShield(res.reason || '', typeof res.passesRemaining === 'number' ? res.passesRemaining : 2);
        } else {
          removeShield();
          // Re-bloqueia automaticamente a aba aberta no segundo em que o passe de 5 min expirar!
          if (res.focusActive && res.passActive && typeof res.passRemainingMs === 'number' && res.passRemainingMs > 0) {
            passExpireTimer = setTimeout(evaluate, res.passRemainingMs + 350);
          }
        }
      });
    } catch {}
  }

  // Reage a mudanças no storage central sem fazer polling de rede por aba!
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && (changes.focusActive || changes.passUntilBySite)) {
        evaluate();
      }
    });
  } catch {}

  evaluate();
})();
