(function() {
  let shadowHost = null;
  let shadowRoot = null;
  let floatBtn = null;
  let tooltip = null;
  let currentSelection = '';

  const CSS_CONTENT = `
    :host {
      --primary-color: #6366f1;
      --bg-color: rgba(255, 255, 255, 0.95);
      --text-color: #1f2937;
      --shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
      --border-radius: 12px;
    }
    .lisan-float-btn {
      position: fixed;
      z-index: 2147483647;
      width: 32px;
      height: 32px;
      background: var(--primary-color);
      color: white;
      border: none;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: var(--shadow);
      transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 18px;
      line-height: 1;
      pointer-events: auto;
    }
    .lisan-float-btn:hover { transform: scale(1.1); }
    .lisan-tooltip {
      position: fixed;
      z-index: 2147483647;
      min-width: 200px;
      max-width: 350px;
      background: var(--bg-color);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.3);
      border-radius: var(--border-radius);
      padding: 16px;
      box-shadow: var(--shadow);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: var(--text-color);
      animation: lisanFadeIn 0.2s ease-out;
      pointer-events: auto;
    }
    .lisan-content { margin-bottom: 12px; }
    .lisan-arabic {
      font-size: 20px;
      font-weight: 600;
      color: var(--primary-color);
      direction: rtl;
      margin-bottom: 8px;
      line-height: 1.5;
    }
    .lisan-original { font-size: 12px; color: #6b7280; font-style: italic; }
    .lisan-actions {
      display: flex;
      align-items: center;
      gap: 16px;
      border-top: 1px solid rgba(0, 0, 0, 0.05);
      padding-top: 12px;
    }
    .lisan-action-group {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .lisan-lang-label {
      font-size: 10px;
      font-weight: 700;
      color: #9ca3af;
      letter-spacing: 0.05em;
    }
    .lisan-btn {
      background: transparent;
      border: none;
      cursor: pointer;
      padding: 6px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.2s;
    }
    .lisan-btn:hover { background: rgba(0, 0, 0, 0.05); }
    .lisan-btn svg { width: 18px; height: 18px; fill: #4b5563; }
    .lisan-error { color: #ef4444; font-size: 13px; }
    .lisan-error a { color: var(--primary-color); text-decoration: underline; }
    @keyframes lisanFadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `;

  function initShadowDOM() {
    if (shadowHost) return;
    shadowHost = document.createElement('div');
    shadowHost.id = 'lisan-translate-host';
    shadowHost.style.cssText = 'position: static !important; z-index: 2147483647 !important;';
    document.documentElement.appendChild(shadowHost);
    
    shadowRoot = shadowHost.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = CSS_CONTENT;
    shadowRoot.appendChild(style);
  }

  function showFloatBtn(x, y) {
    initShadowDOM();
    removeTooltip();
    
    if (!floatBtn) {
      floatBtn = document.createElement('button');
      floatBtn.className = 'lisan-float-btn';
      floatBtn.innerHTML = '文';
      floatBtn.onclick = (e) => {
        e.stopPropagation();
        triggerTranslation(currentSelection, x, y);
      };
      shadowRoot.appendChild(floatBtn);
    }
    
    floatBtn.style.left = `${x + 10}px`;
    floatBtn.style.top = `${y + 10}px`;
    floatBtn.style.display = 'flex';
  }

  function hideFloatBtn() {
    if (floatBtn) floatBtn.style.display = 'none';
  }

  function removeTooltip() {
    if (tooltip) {
      tooltip.remove();
      tooltip = null;
    }
  }

  async function triggerTranslation(text, x, y) {
    hideFloatBtn();
    showTooltip(x, y, 'Translating...');
    
    try {
      const response = await chrome.runtime.sendMessage({ action: 'translate', text });
      if (response.error === 'API_KEY_MISSING') {
        showErrorTooltip(x, y, 'API Key missing. Please set it in <a href="#" id="lisan-open-opts">Options</a>.');
        shadowRoot.getElementById('lisan-open-opts').onclick = (e) => {
          e.preventDefault();
          window.open(chrome.runtime.getURL('options.html'));
        };
      } else if (response.error) {
        showErrorTooltip(x, y, `Error: ${response.message || response.error}`);
      } else {
        renderResult(x, y, response.translation, text);
      }
    } catch (err) {
      showErrorTooltip(x, y, 'Connection error with background script. Please refresh the page.');
    }
  }

  function showTooltip(x, y, content) {
    removeTooltip();
    tooltip = document.createElement('div');
    tooltip.className = 'lisan-tooltip';
    tooltip.innerHTML = `<div class="lisan-content">${content}</div>`;
    shadowRoot.appendChild(tooltip);
    positionTooltip(x, y);
  }

  function showErrorTooltip(x, y, errorMsg) {
    showTooltip(x, y, `<div class="lisan-error">${errorMsg}</div>`);
  }

  function renderResult(x, y, translation, original) {
    removeTooltip();
    tooltip = document.createElement('div');
    tooltip.className = 'lisan-tooltip';
    tooltip.innerHTML = `
      <div class="lisan-content">
        <div class="lisan-arabic">${translation}</div>
        <div class="lisan-original">${original.length > 50 ? original.substring(0, 47) + '...' : original}</div>
      </div>
      <div class="lisan-actions">
        <button class="lisan-btn" id="lisan-speak-en" title="Listen English Pronunciation">
          <svg viewBox="0 0 24 24"><path d="M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.85 14,18.71V20.77C18.03,19.86 21,16.28 21,12C21,7.72 18.03,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16.04C15.5,15.29 16.5,13.77 16.5,12M3,9V15H7L12,20V4L7,9H3Z"></path></svg>
          <span class="lisan-lang-label" style="margin-left: 4px;">Listen Pronunciation</span>
        </button>
      </div>
    `;
    shadowRoot.appendChild(tooltip);
    positionTooltip(x, y);
    shadowRoot.getElementById('lisan-speak-en').onclick = () => speak(original, 'en-US');
  }

  function positionTooltip(x, y) {
    if (!tooltip) return;
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y + 20}px`;
    const rect = tooltip.getBoundingClientRect();
    if (rect.right > window.innerWidth) {
      tooltip.style.left = `${window.innerWidth - rect.width - 20}px`;
    }
    if (rect.bottom > window.innerHeight) {
      tooltip.style.top = `${y - rect.height - 10}px`;
    }
  }

  function speak(text, lang = 'ar-SA') {
    if (!text) return;
    
    const startSpeech = () => {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      
      // Select voice based on lang
      let voice = null;
      if (lang.startsWith('ar')) {
        voice = voices.find(v => v.lang.includes('ar')) || 
                voices.find(v => v.name.toLowerCase().includes('arabic'));
      } else {
        voice = voices.find(v => v.lang.includes('en')) || 
                voices.find(v => v.name.toLowerCase().includes('english'));
      }
      
      if (voice) utterance.voice = voice;
      utterance.lang = lang;
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    };

    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.addEventListener('voiceschanged', startSpeech, { once: true });
      setTimeout(startSpeech, 100);
    } else {
      startSpeech();
    }
  }

  // Pre-trigger voice loading
  window.speechSynthesis.getVoices();

  document.addEventListener('mouseup', (e) => {
    setTimeout(() => {
      const selection = window.getSelection().toString().trim();
      if (selection) {
        currentSelection = selection;
        showFloatBtn(e.clientX, e.clientY);
      } else {
        if (!shadowHost || !shadowHost.contains(e.target)) {
          hideFloatBtn();
        }
      }
    }, 10);
  });

  document.addEventListener('mousedown', (e) => {
    if (shadowHost && !shadowHost.contains(e.target)) {
      removeTooltip();
      hideFloatBtn();
    }
  });

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'triggerTranslation') {
      const selection = window.getSelection();
      let x = 100, y = 100;
      if (selection.rangeCount > 0) {
        const rect = selection.getRangeAt(0).getBoundingClientRect();
        x = rect.left;
        y = rect.bottom;
      }
      initShadowDOM();
      triggerTranslation(request.text, x, y);
    }
  });
})();
