// Background Service Worker
// Handles API calls and message passing between content scripts

// Load dependencies
importScripts('../lib/storage.js');
importScripts('../lib/openai-client.js');

const storage = new StorageManager();

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[Background] Received message:', message.type);

  // Handle async operations
  handleMessage(message, sender)
    .then(response => sendResponse(response))
    .catch(error => {
      console.error('[Background] Error:', error);
      sendResponse({ success: false, error: error.message });
    });

  return true; // Keep channel open for async response
});

async function handleMessage(message, sender) {
  switch (message.type) {
    case 'ANALYZE_CONVERSATION':
      return await handleAnalyzeConversation(message.data);

    case 'ANALYZE_PAGE':
      return await handleAnalyzePage(message.data, sender.tab?.id);

    case 'CONTEXT_UPDATED':
      console.log('[Background] Context updated notification received');
      return { success: true };

    default:
      console.warn('[Background] Unknown message type:', message.type);
      return { success: false, error: 'Unknown message type' };
  }
}

/**
 * Analyze a ChatGPT conversation to determine if it's product research
 * and extract structured shopping intent
 */
async function handleAnalyzeConversation(data) {
  const { conversation, url } = data;

  // Get API key
  const apiKey = await storage.get('apiKey');
  if (!apiKey) {
    console.log('[Background] No API key configured, using basic analysis');
    const basicAnalysis = performBasicAnalysis(conversation);
    await storeAnalysis(basicAnalysis, url, conversation.length);
    return { success: true, analysis: basicAnalysis, method: 'basic' };
  }

  try {
    const client = new OpenAIClient(apiKey);
    const analysis = await client.analyzeShoppingIntent(conversation);
    await storeAnalysis(analysis, url, conversation.length);
    return { success: true, analysis, method: 'ai' };
  } catch (error) {
    console.error('[Background] AI analysis failed:', error);
    const basicAnalysis = performBasicAnalysis(conversation);
    await storeAnalysis(basicAnalysis, url, conversation.length);
    return { success: true, analysis: basicAnalysis, method: 'basic', warning: error.message };
  }
}

/**
 * Store analysis results in Chrome storage
 */
async function storeAnalysis(analysis, url, messageCount) {
  const existingContext = await storage.get('chatgpt_context') || {};
  
  await storage.set({
    chatgpt_context: {
      ...existingContext,
      isProductResearch: analysis.isProductResearch,
      shoppingIntent: analysis,
      lastUpdated: Date.now(),
      url: url,
      messageCount: messageCount,
      status: 'ready'
    }
  });
}

/**
 * AI-powered page analysis - determines if page is shopping-related
 * and analyzes products against user's ChatGPT context
 */
async function handleAnalyzePage(data, tabId) {
  const { pageData, url, hostname } = data;

  console.log('[Background] Analyzing page:', hostname);

  // Get ChatGPT context
  const context = await storage.get('chatgpt_context');
  if (!context || !context.isProductResearch) {
    console.log('[Background] No shopping context found');
    if (tabId) {
      chrome.tabs.sendMessage(tabId, { type: 'NO_CONTEXT' });
    }
    return { success: false, error: 'No shopping context' };
  }

  // Get API key
  const apiKey = await storage.get('apiKey');
  if (!apiKey) {
    console.log('[Background] No API key configured');
    if (tabId) {
      chrome.tabs.sendMessage(tabId, { type: 'NO_API_KEY' });
    }
    return { success: false, error: 'No API key' };
  }

  const client = new OpenAIClient(apiKey);
  const shoppingIntent = context.shoppingIntent || {};

  try {
    // Use AI to analyze the page
    const analysis = await client.analyzePage(shoppingIntent, pageData);
    
    console.log('[Background] Page analysis result:', analysis);

    if (!analysis.isRelevantToShopping && !analysis.isProductPage) {
      if (tabId) {
        chrome.tabs.sendMessage(tabId, { type: 'NOT_A_SHOPPING_PAGE' });
      }
      return { success: true, isRelevantToShopping: false };
    }

    // Send results to content script
    if (tabId) {
      chrome.tabs.sendMessage(tabId, {
        type: 'PAGE_ANALYSIS_COMPLETE',
        data: {
          context: context,
          currentProduct: analysis.product,
          productAnalysis: analysis.productAnalysis,
          recommendations: analysis.recommendations,
          pageType: analysis.pageType,
          brandDetected: analysis.brandDetected,
          relevanceReason: analysis.relevanceReason,
          suggestedAction: analysis.suggestedAction
        }
      });
    }

    return { success: true };
  } catch (error) {
    console.error('[Background] Page analysis failed:', error);
    if (tabId) {
      chrome.tabs.sendMessage(tabId, {
        type: 'ANALYSIS_ERROR',
        error: error.message
      });
    }
    return { success: false, error: error.message };
  }
}

/**
 * Basic keyword-based analysis fallback (no API key needed)
 */
function performBasicAnalysis(conversation) {
  const allText = conversation.map(m => m.content).join(' ').toLowerCase();
  
  const productKeywords = [
    'buy', 'purchase', 'looking for', 'recommend', 'suggestion',
    'best', 'top', 'review', 'price', 'budget', 'affordable',
    'espresso machine', 'coffee maker', 'laptop', 'phone', 'headphones',
    'monitor', 'keyboard', 'mouse', 'tablet', 'watch', 'camera',
    'tv', 'television', 'speaker', 'appliance', 'gadget', 'device'
  ];
  
  const matchedKeywords = productKeywords.filter(kw => allText.includes(kw));
  const isProductResearch = matchedKeywords.length >= 2;
  
  const requirements = [];
  const requirementPatterns = [
    { pattern: /no\s+(\w+\s+)?plastic/gi, req: 'no plastic parts' },
    { pattern: /without\s+(\w+\s+)?plastic/gi, req: 'no plastic parts' },
    { pattern: /plastic.?free/gi, req: 'no plastic parts' },
    { pattern: /stainless\s+steel/gi, req: 'stainless steel preferred' },
    { pattern: /under\s+\$?\d+/gi, req: 'budget conscious' },
    { pattern: /quiet/gi, req: 'low noise' },
    { pattern: /compact|small|portable/gi, req: 'compact size' },
  ];
  
  requirementPatterns.forEach(({ pattern, req }) => {
    if (pattern.test(allText) && !requirements.includes(req)) {
      requirements.push(req);
    }
  });
  
  let priceRange = null;
  const priceMatch = allText.match(/\$(\d+)\s*[-–to]+\s*\$?(\d+)/i) ||
                     allText.match(/under\s*\$?(\d+)/i);
  if (priceMatch) {
    priceRange = {
      min: 0,
      max: parseInt(priceMatch[2] || priceMatch[1])
    };
  }
  
  let productType = null;
  const productTypes = [
    'espresso machine', 'coffee maker', 'laptop', 'phone',
    'headphones', 'monitor', 'tablet', 'watch', 'camera'
  ];
  
  for (const pt of productTypes) {
    if (allText.includes(pt)) {
      productType = pt;
      break;
    }
  }
  
  return {
    isProductResearch,
    productType,
    requirements,
    priceRange,
    preferences: matchedKeywords,
    summary: isProductResearch 
      ? `Looking for ${productType || 'a product'}${requirements.length ? ' with: ' + requirements.join(', ') : ''}`
      : 'No clear shopping intent detected',
    confidence: isProductResearch ? 'medium' : 'low'
  };
}

// Listen for extension installation - only open options on FIRST install
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('[Background] Extension installed for the first time');
    chrome.runtime.openOptionsPage();
  } else if (details.reason === 'update') {
    console.log('[Background] Extension updated to version', chrome.runtime.getManifest().version);
  }
});
