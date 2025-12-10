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

    case 'ANALYZE_AND_RANK':
      return await handleAnalyzeAndRank(message.data, sender.tab?.id);

    case 'RANK_PRODUCTS':
      return await handleRankProducts(message.data, sender.tab?.id);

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
    // Fall back to basic keyword analysis
    const basicAnalysis = performBasicAnalysis(conversation);
    await storeAnalysis(basicAnalysis, url, conversation.length);
    return { success: true, analysis: basicAnalysis, method: 'basic' };
  }

  try {
    const client = new OpenAIClient(apiKey);
    const analysis = await client.analyzeShoppingIntent(conversation);
    
    // Store the AI analysis
    await storeAnalysis(analysis, url, conversation.length);
    
    return { success: true, analysis, method: 'ai' };
  } catch (error) {
    console.error('[Background] AI analysis failed:', error);
    // Fall back to basic analysis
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
 * Analyze current product AND rank alternatives - comprehensive analysis
 */
async function handleAnalyzeAndRank(data, tabId) {
  const { products, currentProduct, url, isDetailPage } = data;

  // Get ChatGPT context
  const context = await storage.get('chatgpt_context');
  if (!context || !context.isProductResearch) {
    console.log('[Background] No shopping context found');
    if (tabId) {
      chrome.tabs.sendMessage(tabId, {
        type: 'NO_CONTEXT',
        message: 'No shopping research detected. Start a conversation on ChatGPT about what you\'re looking for!'
      });
    }
    return { success: false, error: 'No shopping context' };
  }

  // Get API key
  const apiKey = await storage.get('apiKey');
  if (!apiKey) {
    console.error('[Background] No API key configured');
    if (tabId) {
      chrome.tabs.sendMessage(tabId, {
        type: 'NO_API_KEY',
        message: 'Please configure your OpenAI API key in settings.'
      });
    }
    return { success: false, error: 'No API key' };
  }

  const client = new OpenAIClient(apiKey);
  const shoppingIntent = context.shoppingIntent || {};

  try {
    let currentProductAnalysis = null;
    let recommendations = null;

    // If on a detail page, analyze the current product
    if (isDetailPage && currentProduct) {
      console.log('[Background] Analyzing current product:', currentProduct.name?.substring(0, 50));
      currentProductAnalysis = await client.analyzeProduct(shoppingIntent, currentProduct);
    }

    // Rank all products on the page
    if (products.length > 0) {
      console.log(`[Background] Ranking ${products.length} products`);
      recommendations = await client.rankProducts(shoppingIntent, products);
    }

    // Send comprehensive results to content script
    if (tabId) {
      chrome.tabs.sendMessage(tabId, {
        type: 'ANALYSIS_COMPLETE',
        data: {
          context: context,
          currentProduct: currentProduct,
          currentProductAnalysis: currentProductAnalysis,
          recommendations: recommendations
        }
      });
    }

    return { success: true };
  } catch (error) {
    console.error('[Background] Analysis failed:', error);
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
  
  // Product keywords
  const productKeywords = [
    'buy', 'purchase', 'looking for', 'recommend', 'suggestion',
    'best', 'top', 'review', 'price', 'budget', 'affordable',
    'espresso machine', 'coffee maker', 'laptop', 'phone', 'headphones',
    'monitor', 'keyboard', 'mouse', 'tablet', 'watch', 'camera',
    'tv', 'television', 'speaker', 'appliance', 'gadget', 'device'
  ];
  
  const matchedKeywords = productKeywords.filter(kw => allText.includes(kw));
  const isProductResearch = matchedKeywords.length >= 2;
  
  // Extract requirements with more flexible matching
  const requirements = [];
  const requirementPatterns = [
    { pattern: /no\s+(\w+\s+)?plastic/gi, req: 'no plastic parts' },
    { pattern: /without\s+(\w+\s+)?plastic/gi, req: 'no plastic parts' },
    { pattern: /plastic.?free/gi, req: 'no plastic parts' },
    { pattern: /no\s+(\w+\s+)?metal/gi, req: 'no metal parts' },
    { pattern: /stainless\s+steel/gi, req: 'stainless steel preferred' },
    { pattern: /under\s+\$?\d+/gi, req: 'budget conscious' },
    { pattern: /budget/gi, req: 'budget conscious' },
    { pattern: /quiet/gi, req: 'low noise' },
    { pattern: /energy\s+efficient/gi, req: 'energy efficient' },
    { pattern: /compact|small|portable/gi, req: 'compact size' },
    { pattern: /durable|long.?lasting/gi, req: 'durability important' },
  ];
  
  requirementPatterns.forEach(({ pattern, req }) => {
    if (pattern.test(allText) && !requirements.includes(req)) {
      requirements.push(req);
    }
  });
  
  // Extract price range
  let priceRange = null;
  const priceMatch = allText.match(/\$(\d+)\s*[-–to]+\s*\$?(\d+)/i) ||
                     allText.match(/under\s*\$?(\d+)/i) ||
                     allText.match(/budget.*?\$(\d+)/i);
  if (priceMatch) {
    priceRange = {
      min: 0,
      max: parseInt(priceMatch[2] || priceMatch[1])
    };
  }
  
  // Try to identify product type
  let productType = null;
  const productTypes = [
    'espresso machine', 'coffee maker', 'coffee machine',
    'laptop', 'computer', 'phone', 'smartphone',
    'headphones', 'earbuds', 'monitor', 'display',
    'keyboard', 'mouse', 'tablet', 'watch', 'smartwatch',
    'camera', 'tv', 'television', 'speaker', 'soundbar',
    'refrigerator', 'washer', 'dryer', 'dishwasher',
    'vacuum', 'air purifier', 'blender', 'mixer'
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

/**
 * Handle product ranking request from shopping pages (legacy support)
 */
async function handleRankProducts(data, tabId) {
  const { products, url } = data;

  // Get ChatGPT context
  const context = await storage.get('chatgpt_context');
  if (!context || !context.isProductResearch) {
    console.log('[Background] No shopping context found');
    if (tabId) {
      chrome.tabs.sendMessage(tabId, {
        type: 'NO_CONTEXT',
        message: 'No shopping research detected. Start a conversation on ChatGPT about what you\'re looking for!'
      });
    }
    return { success: false, error: 'No shopping context' };
  }

  // Get API key
  const apiKey = await storage.get('apiKey');
  if (!apiKey) {
    console.error('[Background] No API key configured');
    if (tabId) {
      chrome.tabs.sendMessage(tabId, {
        type: 'NO_API_KEY',
        message: 'Please configure your OpenAI API key in settings.'
      });
    }
    return { success: false, error: 'No API key' };
  }

  // Rank products using AI
  const client = new OpenAIClient(apiKey);
  try {
    const shoppingIntent = context.shoppingIntent || {};
    const ranked = await client.rankProducts(shoppingIntent, products);

    // Send results to content script
    if (tabId) {
      chrome.tabs.sendMessage(tabId, {
        type: 'PRODUCTS_RANKED',
        data: ranked,
        context: context
      });
    }
    
    return { success: true };
  } catch (error) {
    console.error('[Background] Ranking failed:', error);
    if (tabId) {
      chrome.tabs.sendMessage(tabId, {
        type: 'RANKING_ERROR',
        error: error.message
      });
    }
    return { success: false, error: error.message };
  }
}

// Listen for extension installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('[Background] Extension installed');
  chrome.runtime.openOptionsPage();
});
