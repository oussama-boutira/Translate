const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = "nvidia/nemotron-3-super-120b-a12b:free";
console.log('Lisan Translate Background Active. Model:', MODEL);

// Create context menu on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'translateWithLisan',
    title: 'Translate with Lisan',
    contexts: ['selection']
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'translateWithLisan' && info.selectionText) {
    chrome.tabs.sendMessage(tab.id, {
      action: 'triggerTranslation',
      text: info.selectionText
    });
  }
});

// Handle messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'translate') {
    handleTranslation(request.text).then(sendResponse);
    return true; // Keep message channel open for async response
  }
  if (request.action === 'openOptions') {
    chrome.runtime.openOptionsPage();
  }
});

async function handleTranslation(text) {
  try {
    const { openRouterApiKey } = await chrome.storage.local.get('openRouterApiKey');
    
    if (!openRouterApiKey) {
      return { error: 'API_KEY_MISSING' };
    }

    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openRouterApiKey}`,
        'HTTP-Referer': 'https://github.com/lisan-translate', // Optional for OpenRouter
        'X-Title': 'Lisan Translate'
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: 'system',
            content: 'You are a professional translator. Translate the given text to Arabic. Provide ONLY the translated text. Maintain the tone and context of the original.'
          },
          {
            role: 'user',
            content: text
          }
        ]
      })
    });

    const data = await response.json();
    
    if (!response.ok) {
      console.error('OpenRouter API Error:', data);
      const errorMsg = data.error?.message || data.error || 'Unknown provider error';
      return { error: 'PROVIDER_ERROR', message: errorMsg };
    }

    if (!data.choices || data.choices.length === 0) {
      return { error: 'EMPTY_RESPONSE', message: 'The model returned an empty response.' };
    }

    const translation = data.choices[0].message.content.trim();
    return { translation };

  } catch (error) {
    console.error('Translation Error:', error);
    return { error: 'NETWORK_ERROR' };
  }
}
