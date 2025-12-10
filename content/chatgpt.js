// Content Script for ChatGPT Pages
// Continuously scrapes conversation context and uses AI to understand shopping intent

const storage = new StorageManager();
let lastConversationHash = '';
let isAnalyzing = false;
let lastAnalysisTime = 0;
const ANALYSIS_COOLDOWN = 10000; // Don't re-analyze more than once per 10 seconds

// Check if we're on ChatGPT (supports both domains)
const hostname = window.location.hostname;
if (hostname === 'chat.openai.com' || hostname === 'chatgpt.com') {
  console.log('[ChatShop] Content script loaded on ChatGPT');

  // Initial scrape after short delay (let page fully render)
  setTimeout(scrapeAndAnalyze, 2000);

  // Continuous monitoring every 5 seconds (reduced from 3 to lower noise)
  setInterval(scrapeAndAnalyze, 5000);

  // Watch for significant DOM changes (new messages)
  let mutationTimeout = null;
  const observer = new MutationObserver(() => {
    // Debounce mutations to avoid excessive calls
    if (mutationTimeout) clearTimeout(mutationTimeout);
    mutationTimeout = setTimeout(scrapeAndAnalyze, 1000);
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

async function scrapeAndAnalyze() {
  try {
    const conversation = extractConversation();
    
    if (conversation.length === 0) {
      // Store minimal context showing we're active but no conversation yet
      await storage.set({
        chatgpt_context: {
          isProductResearch: false,
          shoppingIntent: null,
          rawConversation: '',
          lastUpdated: Date.now(),
          url: window.location.href,
          messageCount: 0,
          status: 'monitoring'
        }
      });
      return;
    }

    // Create hash to detect changes
    const conversationText = conversation.map(m => `${m.role}:${m.content}`).join('|');
    const conversationHash = hashString(conversationText);
    
    // Skip if conversation hasn't changed
    if (conversationHash === lastConversationHash) {
      return;
    }
    
    lastConversationHash = conversationHash;
    
    // Check cooldown to avoid excessive API calls
    const now = Date.now();
    if (isAnalyzing || (now - lastAnalysisTime) < ANALYSIS_COOLDOWN) {
      console.log('[ChatShop] Skipping analysis (cooldown or already analyzing)');
      return;
    }

    console.log('[ChatShop] Conversation changed, requesting AI analysis...');
    console.log('[ChatShop] Messages found:', conversation.length);
    
    // Store raw conversation immediately (before AI analysis)
    const rawText = conversation.map(m => m.content).join('\n\n');
    await storage.set({
      chatgpt_context: {
        isProductResearch: null, // Will be determined by AI
        shoppingIntent: null,
        rawConversation: rawText.substring(0, 5000), // Keep more context
        lastUpdated: Date.now(),
        url: window.location.href,
        messageCount: conversation.length,
        status: 'analyzing'
      }
    });

    // Request AI analysis from background worker
    isAnalyzing = true;
    lastAnalysisTime = now;
    
    chrome.runtime.sendMessage({
      type: 'ANALYZE_CONVERSATION',
      data: {
        conversation: conversation.slice(-20), // Last 20 messages for context
        url: window.location.href
      }
    }, (response) => {
      isAnalyzing = false;
      if (response?.success) {
        console.log('[ChatShop] AI analysis complete:', response.analysis);
      } else {
        console.log('[ChatShop] AI analysis skipped or failed:', response?.error || 'No API key');
      }
    });

  } catch (error) {
    isAnalyzing = false;
    console.error('[ChatShop] Error in scrapeAndAnalyze:', error);
  }
}

function extractConversation() {
  const messages = [];
  const seenContent = new Set(); // Deduplicate

  // Method 1: Try data-message-author-role attribute (most reliable)
  const roleElements = document.querySelectorAll('[data-message-author-role]');
  if (roleElements.length > 0) {
    roleElements.forEach(el => {
      const role = el.getAttribute('data-message-author-role');
      // Get the actual message content, not the entire element
      const contentEl = el.querySelector('.markdown, .whitespace-pre-wrap') || el;
      const content = contentEl.textContent.trim();
      
      if (content && content.length > 5 && (role === 'user' || role === 'assistant')) {
        const key = `${role}:${content.substring(0, 100)}`;
        if (!seenContent.has(key)) {
          seenContent.add(key);
          messages.push({ role, content });
        }
      }
    });
  }

  // Method 2: Try article elements (newer ChatGPT UI structure)
  if (messages.length === 0) {
    const articles = document.querySelectorAll('article[data-testid]');
    articles.forEach(article => {
      const roleAttr = article.querySelector('[data-message-author-role]');
      const role = roleAttr?.getAttribute('data-message-author-role') || 'unknown';
      const content = article.textContent.trim();
      
      if (content && content.length > 10 && (role === 'user' || role === 'assistant')) {
        const key = `${role}:${content.substring(0, 100)}`;
        if (!seenContent.has(key)) {
          seenContent.add(key);
          messages.push({ role, content });
        }
      }
    });
  }

  // Method 3: Try finding turn containers
  if (messages.length === 0) {
    const turns = document.querySelectorAll('[data-testid^="conversation-turn"]');
    turns.forEach(turn => {
      const isUser = turn.querySelector('[data-message-author-role="user"]');
      const isAssistant = turn.querySelector('[data-message-author-role="assistant"]');
      const role = isUser ? 'user' : (isAssistant ? 'assistant' : null);
      
      if (role) {
        const content = turn.textContent.trim();
        if (content && content.length > 10) {
          const key = `${role}:${content.substring(0, 100)}`;
          if (!seenContent.has(key)) {
            seenContent.add(key);
            messages.push({ role, content });
          }
        }
      }
    });
  }

  // Method 4: Fallback - look for message-like patterns in main content
  if (messages.length === 0) {
    const mainContent = document.querySelector('main');
    if (mainContent) {
      // Look for text blocks that look like messages
      const textBlocks = mainContent.querySelectorAll('.text-base, .markdown, .prose');
      textBlocks.forEach(block => {
        const content = block.textContent.trim();
        if (content && content.length > 20 && content.length < 10000) {
          // Try to guess if it's a user message
          const parent = block.closest('[data-message-author-role]');
          const role = parent?.getAttribute('data-message-author-role') || 'unknown';
          
          if (role === 'user' || role === 'assistant') {
            const key = `${role}:${content.substring(0, 100)}`;
            if (!seenContent.has(key)) {
              seenContent.add(key);
              messages.push({ role, content });
            }
          }
        }
      });
    }
  }

  return messages;
}

// Simple hash function for change detection
function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return hash.toString();
}
