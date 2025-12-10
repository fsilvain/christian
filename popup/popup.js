// Popup Script
// Manages extension popup UI

document.addEventListener('DOMContentLoaded', async () => {
  await updateStatus();
  await updateShoppingContext();

  // Open options page
  document.getElementById('openOptions').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  // Refresh context
  const refreshBtn = document.getElementById('refreshContext');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
      refreshBtn.textContent = 'Refreshing...';
      await updateShoppingContext();
      refreshBtn.textContent = '🔄 Refresh';
    });
  }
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

async function updateShoppingContext() {
  const infoBox = document.getElementById('conversationInfo');
  
  try {
    const { chatgpt_context } = await chrome.storage.local.get('chatgpt_context');
    
    if (!chatgpt_context) {
      infoBox.innerHTML = `
        <div class="info-item">
          <strong>📡 Waiting for ChatGPT</strong>
        </div>
        <div class="info-item">
          Open ChatGPT and start researching a product
        </div>
        <div class="info-item hint">
          <small>Try: "Find me an espresso machine under $500 with no plastic parts"</small>
        </div>
      `;
      return;
    }

    const timeAgo = getTimeAgo(chatgpt_context.lastUpdated);
    const status = chatgpt_context.status || 'unknown';
    
    if (status === 'monitoring' || chatgpt_context.messageCount === 0) {
      infoBox.innerHTML = `
        <div class="info-item">
          <strong>👀 Monitoring ChatGPT</strong>
        </div>
        <div class="info-item">
          Waiting for conversation...
        </div>
        <div class="info-item hint">
          <small>Start chatting to capture shopping context</small>
        </div>
      `;
      return;
    }

    if (status === 'analyzing') {
      infoBox.innerHTML = `
        <div class="info-item">
          <strong>🔄 Analyzing conversation...</strong>
        </div>
        <div class="info-item">
          Messages: ${chatgpt_context.messageCount}
        </div>
      `;
      return;
    }

    // Ready state - show shopping intent
    const intent = chatgpt_context.shoppingIntent || {};
    
    if (chatgpt_context.isProductResearch && intent.productType) {
      infoBox.innerHTML = `
        <div class="info-item success">
          <strong>🎯 Shopping Research Detected!</strong>
        </div>
        <div class="info-item">
          <strong>Product:</strong> ${intent.productType}
        </div>
        ${intent.requirements?.length ? `
          <div class="info-item">
            <strong>Requirements:</strong> ${intent.requirements.slice(0, 3).join(', ')}
          </div>
        ` : ''}
        ${intent.priceRange ? `
          <div class="info-item">
            <strong>Budget:</strong> $${intent.priceRange.min || 0} - $${intent.priceRange.max}
          </div>
        ` : ''}
        ${intent.summary ? `
          <div class="info-item summary">
            "${intent.summary}"
          </div>
        ` : ''}
        <div class="info-item meta">
          <small>📊 ${chatgpt_context.messageCount} messages • Updated ${timeAgo}</small>
        </div>
        <div class="info-item hint">
          <small>✅ Visit a shopping site to see recommendations</small>
        </div>
      `;
    } else if (chatgpt_context.messageCount > 0) {
      infoBox.innerHTML = `
        <div class="info-item">
          <strong>💬 Conversation detected</strong>
        </div>
        <div class="info-item">
          Messages: ${chatgpt_context.messageCount}
        </div>
        <div class="info-item">
          <span class="tag">No shopping intent detected yet</span>
        </div>
        <div class="info-item hint">
          <small>Try asking ChatGPT about products you want to buy</small>
        </div>
        <div class="info-item meta">
          <small>Updated ${timeAgo}</small>
        </div>
      `;
    } else {
      infoBox.innerHTML = `
        <div class="info-item">
          <strong>📡 Extension active</strong>
        </div>
        <div class="info-item">
          Open ChatGPT and start researching
        </div>
      `;
    }
  } catch (error) {
    console.error('Error loading context:', error);
    infoBox.textContent = 'Error loading context';
  }
}

function getTimeAgo(timestamp) {
  if (!timestamp) return 'never';
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 10) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}
