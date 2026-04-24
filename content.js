(function() {
  let shadowHost = null;
  let shadowRoot = null;
  let popup = null;

  const CSS_CONTENT = `
    :host {
      --primary: #6366f1;
      --bg: #f9fafb;
      --card-bg: #ffffff;
      --text-main: #1f2937;
      --text-sub: #6b7280;
      --border: #e5e7eb;
      --shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
    }
    .lisan-popup {
      position: fixed;
      top: 20px;
      right: 20px;
      width: 320px;
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 16px;
      box-shadow: var(--shadow);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      z-index: 2147483647;
      color: var(--text-main);
      animation: lisanSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      pointer-events: auto;
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }
    .header-left { display: flex; align-items: center; gap: 8px; }
    .header h1 { font-size: 1rem; font-weight: 700; margin: 0; color: var(--primary); }
    .close-btn { cursor: pointer; color: var(--text-sub); padding: 4px; }
    .close-btn:hover { color: var(--primary); }
    
    .label { font-size: 0.8rem; font-weight: 700; color: var(--text-sub); text-transform: uppercase; margin-bottom: 8px; }
    .original { font-size: 1.2rem; line-height: 1.6; margin-bottom: 20px; white-space: pre-wrap; max-height: 150px; overflow-y: auto; }
    .divider { height: 1px; background: var(--border); margin: 20px 0; }
    .translated { font-size: 1.8rem; font-weight: 700; color: var(--primary); direction: rtl; line-height: 1.5; margin-bottom: 20px; }
    
    .btn {
      display: flex; align-items: center; gap: 6px; background: var(--bg); border: 1px solid var(--border);
      padding: 6px 12px; border-radius: 8px; cursor: pointer; font-size: 0.8rem; font-weight: 500;
    }
    .btn:hover { background: var(--border); }
    .btn svg { width: 14px; height: 14px; fill: var(--text-main); }

    @keyframes lisanSlideIn {
      from { opacity: 0; transform: translateX(30px); }
      to { opacity: 1; transform: translateX(0); }
    }
  `;

  function initShadowDOM() {
    if (shadowHost) return;
    shadowHost = document.createElement('div');
    shadowHost.id = 'lisan-popup-host';
    shadowHost.style.cssText = 'position: static !important; z-index: 2147483647 !important;';
    document.documentElement.appendChild(shadowHost);
    shadowRoot = shadowHost.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = CSS_CONTENT;
    shadowRoot.appendChild(style);
  }

  function showInPagePopup(data) {
    initShadowDOM();
    if (popup) popup.remove();

    popup = document.createElement('div');
    popup.className = 'lisan-popup';
    popup.innerHTML = `
      <div class="header">
        <div class="header-left">
          <h1>Lisan Translate</h1>
        </div>
        <div class="close-btn" id="lisan-close">✕</div>
      </div>
      <div class="label">Original</div>
      <div class="original">${data.original}</div>
      <div class="divider"></div>
      <div class="label">Arabic</div>
      <div class="translated">${data.translation}</div>
      <div class="actions">
        <button class="btn" id="lisan-speak">
          <svg viewBox="0 0 24 24"><path d="M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.85 14,18.71V20.77C18.03,19.86 21,16.28 21,12C21,7.72 18.03,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16.04C15.5,15.29 16.5,13.77 16.5,12M3,9V15H7L12,20V4L7,9H3Z"></path></svg>
          Pronounce
        </button>
      </div>
    `;

    shadowRoot.appendChild(popup);

    shadowRoot.getElementById('lisan-close').onclick = () => popup.remove();
    shadowRoot.getElementById('lisan-speak').onclick = () => speak(data.original);
  }

  function speak(text) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.includes('en')) || voices[0];
    if (voice) utterance.voice = voice;
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  }

  chrome.runtime.onMessage.addListener((request) => {
    if (request.action === 'showTranslation') {
      showInPagePopup(request);
    }
  });
})();
