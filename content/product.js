// Content Script for Shopping Pages
// Analyzes pages and stores results for extension popup

let hasAnalyzed = false;

// Skip ChatGPT pages (handled by chatgpt.js)
  const hostname = window.location.hostname;
if (hostname === 'chat.openai.com' || hostname === 'chatgpt.com') {
  console.log('[ChatShop] Skipping ChatGPT page');
} else {
  console.log('[ChatShop] Product script loaded on:', hostname);
  initializePageAnalysis();
}

async function initializePageAnalysis() {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(analyzeCurrentPage, 1500));
  } else {
    setTimeout(analyzeCurrentPage, 1500);
  }
}

async function analyzeCurrentPage() {
  if (hasAnalyzed) return;
  hasAnalyzed = true;

  console.log('[ChatShop] Analyzing page...');

  try {
    // Check for shopping context from ChatGPT
    const context = await getShoppingContext();
    
    if (!context || !context.isProductResearch) {
      console.log('[ChatShop] No shopping context - storing page info only');
      await storePageAnalysis({
        hasContext: false,
        url: window.location.href,
        hostname: window.location.hostname,
        title: document.title,
        timestamp: Date.now()
      });
      return;
    }

    console.log('[ChatShop] Shopping context found:', context.shoppingIntent?.productType);

    // Extract page data
    const pageData = extractPageData();
    console.log('[ChatShop] Page data extracted:', pageData.title);

    // Store that we're analyzing
    await storePageAnalysis({
      hasContext: true,
      status: 'analyzing',
      url: window.location.href,
      hostname: window.location.hostname,
      title: document.title,
      timestamp: Date.now()
    });

    // Send to background for AI analysis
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

  // Get structured product data (JSON-LD)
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
            image: item.image?.[0] || item.image || '',
            url: item.url || window.location.href
          });
        }
      }
    } catch (e) { /* ignore */ }
  }

  // Get page text
  const mainContent = document.querySelector('main, article, [role="main"], .product, #product') || document.body;
  data.pageText = mainContent.textContent.replace(/\s+/g, ' ').trim().substring(0, 2000);

  // Detect product page indicators
  const priceElements = document.querySelectorAll('[class*="price"], [id*="price"], .money, [data-price]');
  const addToCartButtons = document.querySelectorAll(
    '[class*="add-to-cart"], [id*="add-to-cart"], button[name="add"], [class*="buy-now"]'
  );
  data.likelyProductPage = priceElements.length > 0 || addToCartButtons.length > 0 || data.hasStructuredData;

  // Extract main product info
  const h1 = document.querySelector('h1');
  if (h1) {
    data.products.push({
      name: h1.textContent.trim().substring(0, 200),
      price: extractVisiblePrice(),
      url: window.location.href,
      description: extractDescription(),
      image: extractMainImage()
    });
  }

  return data;
}

function extractPriceFromSchema(schema) {
  if (schema.offers?.price) return parseFloat(schema.offers.price);
  if (schema.offers?.[0]?.price) return parseFloat(schema.offers[0].price);
  return null;
}

function extractVisiblePrice() {
  const selectors = ['.price', '[class*="price"]', '.money', '[data-price]'];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el) {
      const match = el.textContent.match(/[\$€£]?\s*[\d,]+\.?\d*/);
      if (match) return parseFloat(match[0].replace(/[^\d.]/g, ''));
    }
  }
  return null;
}

function extractDescription() {
  const selectors = ['[class*="description"]', '.product-description', '[class*="product-info"]'];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el && el.textContent.trim().length > 20) {
      return el.textContent.trim().substring(0, 500);
    }
  }
  return '';
}

function extractMainImage() {
  // Try product image selectors
  const imgSelectors = [
    '.product-image img', 
    '[class*="product"] img',
    '.gallery img',
    'main img',
    'article img'
  ];
  for (const sel of imgSelectors) {
    const img = document.querySelector(sel);
    if (img && img.src && !img.src.includes('logo') && !img.src.includes('icon')) {
      return img.src;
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

async function storePageAnalysis(data) {
  await chrome.storage.local.set({ current_page_analysis: data });
}

// Listen for responses from background
chrome.runtime.onMessage.addListener((message) => {
  console.log('[ChatShop] Received message:', message.type);

  switch (message.type) {
    case 'PAGE_ANALYSIS_COMPLETE':
      handleAnalysisComplete(message.data);
      break;

    case 'NOT_A_SHOPPING_PAGE':
      storePageAnalysis({
        hasContext: true,
        status: 'not_relevant',
        url: window.location.href,
        hostname: window.location.hostname,
        title: document.title,
        timestamp: Date.now()
      });
      break;

    case 'NO_CONTEXT':
      console.log('[ChatShop] No shopping context');
      break;

    case 'NO_API_KEY':
      storePageAnalysis({
        hasContext: false,
        status: 'no_api_key',
        url: window.location.href,
        hostname: window.location.hostname,
        title: document.title,
        timestamp: Date.now()
      });
      showBadgeNotification('⚙️', 'Click to configure API key');
      break;

    case 'ANALYSIS_ERROR':
      console.error('[ChatShop] Analysis error:', message.error);
      break;
  }
});

async function handleAnalysisComplete(data) {
  console.log('[ChatShop] Analysis complete:', data);

  // Store full analysis for popup to display
  await storePageAnalysis({
    hasContext: true,
    status: 'complete',
    url: window.location.href,
    hostname: window.location.hostname,
    title: document.title,
    timestamp: Date.now(),
    context: data.context,
    pageType: data.pageType,
    brandDetected: data.brandDetected,
    relevanceReason: data.relevanceReason,
    suggestedAction: data.suggestedAction,
    currentProduct: data.currentProduct,
    productAnalysis: data.productAnalysis,
    recommendations: data.recommendations
  });

  // Show small notification badge on page
  showBadgeNotification('🎯', 'ChatShop found matches!');
}

function showBadgeNotification(icon, text) {
  // Remove existing badge
  const existing = document.getElementById('chatshop-badge');
  if (existing) existing.remove();

  const badge = document.createElement('div');
  badge.id = 'chatshop-badge';
  badge.innerHTML = `
    <span class="cs-badge-icon">${icon}</span>
    <span class="cs-badge-text">${text}</span>
  `;
  
  const style = document.createElement('style');
  style.textContent = `
    #chatshop-badge {
    position: fixed;
      bottom: 20px;
    right: 20px;
      background: linear-gradient(135deg, #7c3aed 0%, #6366f1 100%);
    color: white;
      padding: 12px 16px;
      border-radius: 24px;
      z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 14px;
      display: flex;
      align-items: center;
      gap: 8px;
      box-shadow: 0 4px 16px rgba(99, 102, 241, 0.4);
      cursor: pointer;
      animation: cs-fadeIn 0.3s ease-out;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    #chatshop-badge:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(99, 102, 241, 0.5);
    }
    .cs-badge-icon { font-size: 18px; }
    .cs-badge-text { font-weight: 500; }
    @keyframes cs-fadeIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `;
  
  document.head.appendChild(style);
  document.body.appendChild(badge);

  // Click opens extension popup (can't directly open, but this hints user)
  badge.addEventListener('click', () => {
    badge.querySelector('.cs-badge-text').textContent = 'Click extension icon ↗️';
    setTimeout(() => badge.remove(), 3000);
  });

  // Auto-hide after 8 seconds
  setTimeout(() => {
    if (badge.parentNode) {
      badge.style.animation = 'cs-fadeIn 0.3s ease-out reverse';
      setTimeout(() => badge.remove(), 300);
    }
  }, 8000);
}
