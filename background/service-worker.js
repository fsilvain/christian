// Background Service Worker
// Handles API calls and message passing between content scripts

// Load dependencies first
importScripts('../lib/storage.js');
importScripts('../lib/openai-client.js');

const storage = new StorageManager();

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  console.log('[Background] Received message:', message.type);

  try {
    switch (message.type) {
      case 'RANK_PRODUCTS':
        await handleRankProducts(message.data, sender.tab.id);
        sendResponse({ success: true });
        break;

      case 'CONTEXT_UPDATED':
        console.log('[Background] Context updated');
        sendResponse({ success: true });
        break;

      default:
        console.warn('[Background] Unknown message type:', message.type);
        sendResponse({ success: false, error: 'Unknown message type' });
    }
  } catch (error) {
    console.error('[Background] Error handling message:', error);
    sendResponse({ success: false, error: error.message });
  }

  return true; // Keep channel open for async response
});

async function handleRankProducts(data, tabId) {
  const { products, url } = data;

  // Get ChatGPT context
  const context = await storage.get('chatgpt_context');
  if (!context) {
    console.log('[Background] No ChatGPT context found');
    chrome.tabs.sendMessage(tabId, {
      type: 'NO_CONTEXT',
      message: 'No ChatGPT conversation context found. Start a conversation on ChatGPT first!'
    });
    return;
  }

  // Get API key
  const apiKey = await storage.get('apiKey');
  if (!apiKey) {
    console.error('[Background] No API key configured');
    chrome.tabs.sendMessage(tabId, {
      type: 'NO_API_KEY',
      message: 'Please configure your OpenAI API key in settings.'
    });
    return;
  }

  // Rank products using AI
  const client = new OpenAIClient(apiKey);
  try {
    const ranked = await client.rankProducts(context.criteria, products);

    // Send results to content script
    chrome.tabs.sendMessage(tabId, {
      type: 'PRODUCTS_RANKED',
      data: ranked
    });
  } catch (error) {
    console.error('[Background] Ranking failed:', error);
    chrome.tabs.sendMessage(tabId, {
      type: 'RANKING_ERROR',
      error: error.message
    });
  }
}

// Listen for extension installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('[Background] Extension installed');
  chrome.runtime.openOptionsPage();
});
