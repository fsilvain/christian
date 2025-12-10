// Content Script for ChatGPT Pages
// Continuously scrapes conversation context

const storage = new StorageManager();
let lastContextHash = '';

// Check if we're on ChatGPT
//if (window.location.hostname === 'chat.openai.com') {
if (window.location.hostname === 'https://chatgpt.com/') {
  console.log('[ChatGPT] Content script loaded');

  // Initial scrape
  scrapeAndStoreContext();

  // Continuous scraping every 3 seconds
  setInterval(scrapeAndStoreContext, 3000);

  // Also watch for DOM changes
  const observer = new MutationObserver(() => {
    scrapeAndStoreContext();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

async function scrapeAndStoreContext() {
  try {
    const messages = extractConversation();
    
    // If no messages found, still store empty context to show extension is active
    if (messages.length === 0) {
      console.log('[ChatGPT] No messages found yet, waiting for conversation...');
      // Store a minimal context to indicate we're monitoring
      await storage.set({
        chatgpt_context: {
          criteria: {
            productType: null,
            requirements: [],
            priceRange: null,
            exclusions: [],
            rawText: '',
            monitoring: true
          },
          lastUpdated: Date.now(),
          url: window.location.href,
          messageCount: 0
        }
      });
      return;
    }
    
    const criteria = extractCriteria(messages);

    // Only update if context changed
    const contextHash = JSON.stringify(criteria);
    if (contextHash === lastContextHash) return;

    lastContextHash = contextHash;

    // Store lightweight context
    await storage.set({
      chatgpt_context: {
        criteria,
        lastUpdated: Date.now(),
        url: window.location.href,
        messageCount: messages.length
      }
    });

    console.log('[ChatGPT] Context updated:', criteria);
    console.log('[ChatGPT] Messages found:', messages.length);

    // Notify background
    chrome.runtime.sendMessage({
      type: 'CONTEXT_UPDATED',
      data: { criteria }
    });
  } catch (error) {
    console.error('[ChatGPT] Error scraping context:', error);
  }
}

function extractConversation() {
  // Try multiple selectors (ChatGPT UI may change frequently)
  const messages = [];
  
  // Method 1: Try data-message-author-role attribute
  const roleElements = document.querySelectorAll('[data-message-author-role]');
  if (roleElements.length > 0) {
    roleElements.forEach(el => {
      const role = el.getAttribute('data-message-author-role');
      const content = el.textContent.trim();
      if (content && (role === 'user' || role === 'assistant')) {
        messages.push({ role, content });
      }
    });
  }
  
  // Method 2: Try message groups (newer ChatGPT UI)
  if (messages.length === 0) {
    const messageGroups = document.querySelectorAll('.group.w-full');
    messageGroups.forEach(group => {
      const roleEl = group.querySelector('[data-message-author-role]');
      if (roleEl) {
        const role = roleEl.getAttribute('data-message-author-role');
        const content = group.textContent.trim();
        if (content && (role === 'user' || role === 'assistant')) {
          messages.push({ role, content });
        }
      }
    });
  }
  
  // Method 3: Try text-base elements (fallback)
  if (messages.length === 0) {
    const textElements = document.querySelectorAll('.text-base');
    textElements.forEach((el, index) => {
      // Try to determine role from context
      const parent = el.closest('[class*="group"]') || el.parentElement;
      const role = parent?.querySelector('[data-message-author-role]')?.getAttribute('data-message-author-role') ||
                  (el.textContent.toLowerCase().includes('you') ? 'user' : 'assistant');
      const content = el.textContent.trim();
      if (content && content.length > 10) { // Filter out very short content
        messages.push({ role, content });
      }
    });
  }
  
  // Method 4: Try any div with message-like content (last resort)
  if (messages.length === 0) {
    const allDivs = document.querySelectorAll('div');
    allDivs.forEach(div => {
      const text = div.textContent.trim();
      // Look for user-like patterns
      if (text.length > 20 && text.length < 2000) {
        const hasQuestion = text.includes('?') || text.includes('need') || text.includes('want');
        if (hasQuestion) {
          messages.push({ role: 'user', content: text });
        }
      }
    });
  }

  console.log('[ChatGPT] Extracted messages:', messages.length);
  return messages;
}

function extractCriteria(messages) {
  // Extract user requirements from conversation
  const userMessages = messages.filter(m => m.role === 'user');
  const allText = userMessages.map(m => m.content).join(' ').toLowerCase();

  return {
    productType: extractProductType(allText),
    requirements: extractRequirements(allText),
    priceRange: extractPriceRange(allText),
    exclusions: extractExclusions(allText),
    rawText: allText.substring(0, 500) // Keep first 500 chars for context
  };
}

function extractProductType(text) {
  const productKeywords = [
    'espresso machine', 'coffee maker', 'laptop', 'phone', 'headphones',
    'monitor', 'keyboard', 'mouse', 'tablet', 'watch'
  ];
  for (const keyword of productKeywords) {
    if (text.includes(keyword)) {
      return keyword;
    }
  }
  return null;
}

function extractRequirements(text) {
  const requirements = [];
  if (text.includes('no plastic') || text.includes('without plastic')) {
    requirements.push('no_plastic');
  }
  if (text.includes('no heavy metal') || text.includes('without heavy metal')) {
    requirements.push('no_heavy_metals');
  }
  if (text.includes('stainless steel')) {
    requirements.push('stainless_steel');
  }
  return requirements;
}

function extractPriceRange(text) {
  const priceMatch = text.match(/\$?(\d+)\s*-\s*\$?(\d+)/) ||
                    text.match(/under\s*\$?(\d+)/) ||
                    text.match(/\$?(\d+)\s*or\s*less/);
  if (priceMatch) {
    return {
      min: priceMatch[1] ? parseInt(priceMatch[1]) : 0,
      max: priceMatch[2] ? parseInt(priceMatch[2]) : parseInt(priceMatch[1])
    };
  }
  return null;
}

function extractExclusions(text) {
  const exclusions = [];
  if (text.includes('not') || text.includes('avoid') || text.includes('exclude')) {
    // Extract excluded items
    const excludePatterns = [
      /avoid\s+([^,\.]+)/gi,
      /not\s+([^,\.]+)/gi,
      /exclude\s+([^,\.]+)/gi
    ];
    excludePatterns.forEach(pattern => {
      const matches = text.matchAll(pattern);
      for (const match of matches) {
        exclusions.push(match[1].trim());
      }
    });
  }
  return exclusions;
}
