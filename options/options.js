// Options Page Script
// Manages settings and API key configuration

document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  
  // Save API key
  document.getElementById('saveApiKey').addEventListener('click', saveApiKey);
  
  // Test API key
  document.getElementById('testApiKey').addEventListener('click', testApiKey);
  
  // Toggle API key visibility
  document.getElementById('toggleVisibility').addEventListener('click', toggleVisibility);
  
  // Save model selection
  document.querySelectorAll('input[name="model"]').forEach(radio => {
    radio.addEventListener('change', saveModel);
  });
  
  // Save privacy setting
  document.getElementById('storeConversations').addEventListener('change', savePrivacy);
});

async function loadSettings() {
  // Load API key
  const { apiKey } = await chrome.storage.local.get('apiKey');
  if (apiKey) {
    document.getElementById('apiKey').value = apiKey;
  }
  
  // Load model
  const { model } = await chrome.storage.local.get('model');
  if (model) {
    document.querySelector(`input[name="model"][value="${model}"]`).checked = true;
  }
  
  // Load privacy setting
  const { storeConversations } = await chrome.storage.local.get('storeConversations');
  document.getElementById('storeConversations').checked = storeConversations !== false;
}

async function saveApiKey() {
  const apiKey = document.getElementById('apiKey').value.trim();
  const statusDiv = document.getElementById('apiKeyStatus');
  
  if (!apiKey) {
    showStatus('Please enter an API key', 'error');
    return;
  }
  
  if (!apiKey.startsWith('sk-')) {
    showStatus('API key should start with "sk-"', 'error');
    return;
  }
  
  try {
    await chrome.storage.local.set({ apiKey });
    showStatus('✅ API key saved successfully!', 'success');
  } catch (error) {
    showStatus('❌ Error saving API key: ' + error.message, 'error');
  }
}

async function testApiKey() {
  const apiKey = document.getElementById('apiKey').value.trim();
  const statusDiv = document.getElementById('apiKeyStatus');
  
  if (!apiKey) {
    showStatus('Please enter an API key first', 'error');
    return;
  }
  
  showStatus('Testing connection...', 'info');
  
  try {
    const response = await fetch('https://api.openai.com/v1/models', {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });
    
    if (response.ok) {
      showStatus('✅ API key is valid!', 'success');
    } else {
      const error = await response.json();
      showStatus('❌ API key invalid: ' + (error.error?.message || 'Unknown error'), 'error');
    }
  } catch (error) {
    showStatus('❌ Connection error: ' + error.message, 'error');
  }
}

function toggleVisibility() {
  const input = document.getElementById('apiKey');
  const toggle = document.getElementById('toggleVisibility');
  
  if (input.type === 'password') {
    input.type = 'text';
    toggle.textContent = '🙈';
  } else {
    input.type = 'password';
    toggle.textContent = '👁️';
  }
}

async function saveModel() {
  const model = document.querySelector('input[name="model"]:checked').value;
  await chrome.storage.local.set({ model });
}

async function savePrivacy() {
  const storeConversations = document.getElementById('storeConversations').checked;
  await chrome.storage.local.set({ storeConversations });
}

function showStatus(message, type) {
  const statusDiv = document.getElementById('apiKeyStatus');
  statusDiv.textContent = message;
  statusDiv.className = `status-message ${type}`;
  
  if (type === 'success') {
    setTimeout(() => {
      statusDiv.textContent = '';
      statusDiv.className = 'status-message';
    }, 3000);
  }
}

