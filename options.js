// Save settings to chrome.storage
function saveOptions() {
  const apiKey = document.getElementById('apiKey').value;
  chrome.storage.local.set({
    openRouterApiKey: apiKey
  }, () => {
    // Update status to let user know options were saved.
    const status = document.getElementById('status');
    status.textContent = 'Settings saved successfully!';
    status.className = 'success';
    setTimeout(() => {
      status.textContent = '';
      status.className = '';
    }, 2000);
  });
}

// Restore settings from chrome.storage
function restoreOptions() {
  chrome.storage.local.get({
    openRouterApiKey: ''
  }, (items) => {
    document.getElementById('apiKey').value = items.openRouterApiKey;
  });
}

document.addEventListener('DOMContentLoaded', restoreOptions);
document.getElementById('save').addEventListener('click', saveOptions);
