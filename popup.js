const originalTextEl = document.getElementById('original-text');
const translatedTextEl = document.getElementById('translated-text');
const resultCard = document.getElementById('result-card');
const placeholder = document.getElementById('placeholder');
const loader = document.getElementById('loader');
const btnSpeak = document.getElementById('btn-speak');
const btnSettings = document.getElementById('btn-settings');

let currentOriginalText = '';

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message) => {
  if (message.action === 'showTranslation') {
    updateUI(message);
  }
});

function updateUI(data) {
  if (placeholder) placeholder.style.display = 'none';
  if (loader) loader.style.display = 'none';
  if (resultCard) resultCard.style.display = 'block';

  currentOriginalText = data.original;
  originalTextEl.textContent = data.original;
  translatedTextEl.textContent = data.translation;
}

// Handle speech
btnSpeak.onclick = () => {
  if (!currentOriginalText) return;
  
  const utterance = new SpeechSynthesisUtterance(currentOriginalText);
  const voices = window.speechSynthesis.getVoices();
  const enVoice = voices.find(v => v.lang.includes('en')) || 
                  voices.find(v => v.name.toLowerCase().includes('english'));
  
  if (enVoice) utterance.voice = enVoice;
  utterance.lang = 'en-US';
  utterance.rate = 0.9;
  
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
};

// Handle settings
btnSettings.onclick = () => {
  chrome.runtime.openOptionsPage();
};

// Check for existing translation on load
chrome.storage.local.get(['lastTranslation'], (result) => {
  if (result.lastTranslation) {
    updateUI(result.lastTranslation);
  }
});
