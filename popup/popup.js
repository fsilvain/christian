// Popup Script
// Manages extension popup UI

document.addEventListener('DOMContentLoaded', async () => {
  await updateStatus();
  await updateConversationInfo();

  // Open options page
  document.getElementById('openOptions').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
});

async function updateStatus() {
  const statusText = document.getElementById('statusText');
  
  try {
    const { apiKey } = await chrome.storage.local.get('apiKey');
    
    if (apiKey) {
      statusText.textContent = '✅ Ready';
      statusText.className = 'status-value ready';
    } else {
      statusText.textContent = '⚠️ API key not configured';
      statusText.className = 'status-value warning';
    }
  } catch (error) {
    statusText.textContent = '❌ Error';
    statusText.className = 'status-value error';
  }
}

async function updateConversationInfo() {
  const infoBox = document.getElementById('conversationInfo');
  
  try {
    const { chatgpt_context } = await chrome.storage.local.get('chatgpt_context');
    
    if (chatgpt_context) {
      const timeAgo = getTimeAgo(chatgpt_context.lastUpdated);
      const messageCount = chatgpt_context.messageCount || 0;
      const isMonitoring = chatgpt_context.criteria?.monitoring;
      
      if (isMonitoring && messageCount === 0) {
        infoBox.innerHTML = `
          <div class="info-item">
            <strong>✅ Monitoring ChatGPT</strong>
          </div>
          <div class="info-item">
            Waiting for conversation to start...
          </div>
          <div class="info-item">
            <small>Start chatting on ChatGPT to extract context</small>
          </div>
        `;
      } else if (messageCount > 0) {
        infoBox.innerHTML = `
          <div class="info-item">
            <strong>✅ Context found!</strong>
          </div>
          <div class="info-item">
            Messages: ${messageCount}
          </div>
          <div class="info-item">
            Product: ${chatgpt_context.criteria.productType || 'Not specified'}
          </div>
          <div class="info-item">
            Updated: ${timeAgo}
          </div>
        `;
      } else {
        infoBox.innerHTML = `
          <div class="info-item">
            <strong>✅ Extension active</strong>
          </div>
          <div class="info-item">
            Start a conversation on ChatGPT to extract context
          </div>
        `;
      }
    } else {
      infoBox.innerHTML = `
        <div class="info-item">
          <strong>⚠️ No context yet</strong>
        </div>
        <div class="info-item">
          Open ChatGPT and start a conversation
        </div>
        <div class="info-item">
          <small>The extension will automatically detect your conversation</small>
        </div>
      `;
    }
  } catch (error) {
    infoBox.textContent = 'Error loading context: ' + error.message;
  }
}

function getTimeAgo(timestamp) {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
  return `${Math.floor(seconds / 3600)} hours ago`;
}

