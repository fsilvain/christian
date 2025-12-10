// Content Script for Shopping Pages
// Uses AI to detect if ANY page is a shopping/product page and analyze it

let popup = null;
let hasAnalyzed = false;

// Skip ChatGPT pages (handled by chatgpt.js)
const hostname = window.location.hostname;
if (hostname === 'chat.openai.com' || hostname === 'chatgpt.com') {
  console.log('[ChatShop] Skipping ChatGPT page (handled separately)');
} else {
  console.log('[ChatShop] Product script loaded on:', hostname);
  initializePageAnalysis();
}

async function initializePageAnalysis() {
  // Wait for page to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(analyzeCurrentPage, 1500));
  } else {
    // Delay to let dynamic content load
    setTimeout(analyzeCurrentPage, 1500);
  }
}

async function analyzeCurrentPage() {
  if (hasAnalyzed) return;
  hasAnalyzed = true;

  console.log('[ChatShop] Analyzing page...');

  try {
    // First check if we have shopping context from ChatGPT
    const context = await getShoppingContext();
    
    if (!context || !context.isProductResearch) {
      console.log('[ChatShop] No shopping context from ChatGPT - skipping analysis');
      return;
    }

    console.log('[ChatShop] Shopping context found:', context.shoppingIntent?.productType);

    // Extract page data for AI analysis
    const pageData = extractPageData();
    console.log('[ChatShop] Page data extracted:', pageData.title);

    // Send to background for AI-powered analysis
    chrome.runtime.sendMessage({
      type: 'ANALYZE_PAGE',
      data: {
        pageData,
        url: window.location.href,
        hostname: window.location.hostname
      }
    });

  } catch (error) {
    console.error('[ChatShop] Error analyzing page:', error);
  }
}

/**
 * Extract relevant data from the page for AI analysis
 */
function extractPageData() {
  const data = {
    title: document.title,
    url: window.location.href,
    hostname: window.location.hostname,
    products: [],
    pageText: '',
    hasStructuredData: false,
    structuredProducts: []
  };

  // Try to get structured product data (JSON-LD)
  const jsonLdScripts = document.querySelectorAll('script[type="application/ld+json"]');
  for (const script of jsonLdScripts) {
    try {
      const parsed = JSON.parse(script.textContent);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      for (const item of items) {
        if (item['@type'] === 'Product' || item['@type']?.includes('Product')) {
          data.hasStructuredData = true;
          data.structuredProducts.push({
            name: item.name || '',
            description: (item.description || '').substring(0, 300),
            price: extractPriceFromSchema(item),
            brand: item.brand?.name || item.brand || '',
            url: item.url || window.location.href
          });
        }
      }
    } catch (e) {
      // Ignore parse errors
    }
  }

  // Get page text for context (limited)
  const mainContent = document.querySelector('main, article, [role="main"], .product, #product') || document.body;
  data.pageText = mainContent.textContent
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 2000);

  // Try common product selectors
  const priceElements = document.querySelectorAll('[class*="price"], [id*="price"], .money, [data-price]');
  const hasPrice = priceElements.length > 0;

  const addToCartButtons = document.querySelectorAll(
    '[class*="add-to-cart"], [id*="add-to-cart"], [class*="addtocart"], ' +
    'button[name="add"], [class*="buy-now"], [data-action="add-to-cart"]'
  );
  const hasAddToCart = addToCartButtons.length > 0;

  // Extract visible product info
  const h1 = document.querySelector('h1');
  if (h1) {
    data.products.push({
      name: h1.textContent.trim().substring(0, 200),
      price: extractVisiblePrice(),
      url: window.location.href,
      description: extractDescription()
    });
  }

  data.likelyProductPage = hasPrice || hasAddToCart || data.hasStructuredData;

  return data;
}

function extractPriceFromSchema(schema) {
  if (schema.offers?.price) return parseFloat(schema.offers.price);
  if (schema.offers?.[0]?.price) return parseFloat(schema.offers[0].price);
  if (schema.price) return parseFloat(schema.price);
  return null;
}

function extractVisiblePrice() {
  const priceSelectors = [
    '.price', '[class*="price"]', '.money', '[data-price]',
    '[class*="Price"]', '.product-price', '#price'
  ];
  
  for (const selector of priceSelectors) {
    const el = document.querySelector(selector);
    if (el) {
      const text = el.textContent;
      const match = text.match(/[\$€£]?\s*[\d,]+\.?\d*/);
      if (match) {
        return parseFloat(match[0].replace(/[^\d.]/g, ''));
      }
    }
  }
  return null;
}

function extractDescription() {
  const descSelectors = [
    '[class*="description"]', '[id*="description"]',
    '.product-description', '#product-description',
    '[class*="product-info"]', '.product-details'
  ];
  
  for (const selector of descSelectors) {
    const el = document.querySelector(selector);
    if (el && el.textContent.trim().length > 20) {
      return el.textContent.trim().substring(0, 500);
    }
  }
  return '';
}

async function getShoppingContext() {
  return new Promise((resolve) => {
    chrome.storage.local.get('chatgpt_context', (result) => {
      resolve(result.chatgpt_context || null);
    });
  });
}

// Listen for responses from background
chrome.runtime.onMessage.addListener((message) => {
  console.log('[ChatShop] Received message:', message.type);

  switch (message.type) {
    case 'PAGE_ANALYSIS_COMPLETE':
      displayAnalysis(message.data);
      break;

    case 'NOT_A_SHOPPING_PAGE':
      console.log('[ChatShop] AI determined this is not a shopping page');
      break;

    case 'NO_CONTEXT':
      console.log('[ChatShop] No shopping context available');
      break;

    case 'NO_API_KEY':
      console.log('[ChatShop] No API key configured');
      showSetupPrompt();
      break;

    case 'ANALYSIS_ERROR':
      console.error('[ChatShop] Analysis error:', message.error);
      break;
  }
});

function displayAnalysis(data) {
  console.log('[ChatShop] Displaying analysis:', data);

  if (!popup) {
    popup = new HoneyPopup();
  }

  popup.show({
    context: data.context,
    currentProduct: data.currentProduct,
    recommendations: data.recommendations,
    analysis: data.productAnalysis
  });
}

function showSetupPrompt() {
  // Only show once
  if (document.getElementById('chatshop-setup-prompt')) return;

  const prompt = document.createElement('div');
  prompt.id = 'chatshop-setup-prompt';
  prompt.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: linear-gradient(135deg, #7c3aed 0%, #6366f1 100%);
    color: white;
    padding: 16px 20px;
    border-radius: 12px;
    z-index: 2147483647;
    max-width: 320px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.3);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-size: 14px;
    cursor: pointer;
  `;
  
  prompt.innerHTML = `
    <div style="display: flex; align-items: center; gap: 12px;">
      <span style="font-size: 24px;">🎯</span>
      <div>
        <strong style="display: block;">ChatShop</strong>
        <span style="opacity: 0.9;">Click to configure API key</span>
      </div>
    </div>
  `;
  
  prompt.addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
    prompt.remove();
  });

  document.body.appendChild(prompt);

  // Auto-dismiss after 10 seconds
  setTimeout(() => prompt.remove(), 10000);
}
