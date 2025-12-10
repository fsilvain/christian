// Content Script for Shopping Pages
// Detects products, analyzes them against ChatGPT context, and displays recommendations

const shoppingDomains = [
  'amazon.com', 'amazon.co.uk', 'amazon.ca', 'amazon.de', 'amazon.fr', 'amazon.es', 'amazon.it',
  'bestbuy.com',
  'target.com',
  'walmart.com',
  'ebay.com',
  'newegg.com',
  'bhphotovideo.com',
  'adorama.com',
  'costco.com',
  'homedepot.com',
  'lowes.com'
];

let popup = null;
let hasShownPopup = false;

// Check if we're on a shopping page
if (isShoppingPage()) {
  console.log('[ChatShop] Shopping page detected:', window.location.hostname);
  initializeProductAnalysis();
}

function isShoppingPage() {
  const hostname = window.location.hostname;
  return shoppingDomains.some(domain => hostname.includes(domain));
}

async function initializeProductAnalysis() {
  // Wait for page to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runAnalysis);
  } else {
    // Small delay to ensure dynamic content loads
    setTimeout(runAnalysis, 1500);
  }
}

async function runAnalysis() {
  try {
    // First, get the ChatGPT context
    const context = await getShoppingContext();
    
    if (!context || !context.isProductResearch) {
      console.log('[ChatShop] No shopping research context found');
      showNoContextMessage();
      return;
    }

    console.log('[ChatShop] Shopping context found:', context.shoppingIntent?.productType);

    // Extract products from the page
    const parser = new ProductParser();
    const products = await parser.extractProducts();

    if (products.length === 0) {
      console.log('[ChatShop] No products found on page');
      return;
    }

    console.log(`[ChatShop] Found ${products.length} products`);

    // Determine if this is a product detail page or listing page
    const isDetailPage = isProductDetailPage();
    const currentProduct = isDetailPage ? products[0] : null;

    // Request analysis from background
    chrome.runtime.sendMessage({
      type: 'ANALYZE_AND_RANK',
      data: {
        products,
        currentProduct,
        url: window.location.href,
        isDetailPage
      }
    });

  } catch (error) {
    console.error('[ChatShop] Error in product analysis:', error);
  }
}

function isProductDetailPage() {
  const url = window.location.href;
  const hostname = window.location.hostname;

  // Amazon product pages
  if (hostname.includes('amazon.') && url.includes('/dp/')) return true;
  if (hostname.includes('amazon.') && url.includes('/gp/product/')) return true;

  // Best Buy product pages
  if (hostname.includes('bestbuy.com') && url.includes('/site/') && url.includes('.p?')) return true;

  // Target product pages
  if (hostname.includes('target.com') && url.includes('/-/A-')) return true;

  // Walmart product pages
  if (hostname.includes('walmart.com') && url.includes('/ip/')) return true;

  // eBay item pages
  if (hostname.includes('ebay.com') && url.includes('/itm/')) return true;

  // Newegg product pages
  if (hostname.includes('newegg.com') && url.includes('/p/')) return true;

  // Check for common product page indicators
  const hasProductSchema = !!document.querySelector('script[type="application/ld+json"]');
  const hasSingleProduct = document.querySelectorAll('[data-component-type="s-search-result"]').length === 0;
  const hasAddToCart = !!document.querySelector('[id*="add-to-cart"], [class*="add-to-cart"], button[name="add-to-cart"]');

  return hasProductSchema && hasSingleProduct && hasAddToCart;
}

async function getShoppingContext() {
  return new Promise((resolve) => {
    chrome.storage.local.get('chatgpt_context', (result) => {
      resolve(result.chatgpt_context || null);
    });
  });
}

function showNoContextMessage() {
  // Only show once per page load
  if (hasShownPopup) return;
  hasShownPopup = true;

  if (!popup) {
    popup = new HoneyPopup();
  }

  popup.show({
    context: null,
    currentProduct: null,
    recommendations: null,
    analysis: null
  });
}

// Listen for responses from background
chrome.runtime.onMessage.addListener((message) => {
  console.log('[ChatShop] Received message:', message.type);

  switch (message.type) {
    case 'ANALYSIS_COMPLETE':
      displayFullAnalysis(message.data);
      break;

    case 'PRODUCTS_RANKED':
      // Legacy support - wrap in new format
      displayFullAnalysis({
        context: message.context,
        currentProduct: null,
        currentProductAnalysis: null,
        recommendations: message.data
      });
      break;

    case 'NO_CONTEXT':
      showNoContextMessage();
      break;

    case 'NO_API_KEY':
      showError('Please configure your OpenAI API key in ChatShop settings.');
      break;

    case 'RANKING_ERROR':
    case 'ANALYSIS_ERROR':
      showError(message.error || 'An error occurred during analysis.');
      break;
  }
});

function displayFullAnalysis(data) {
  // Only show once per page load (unless updated)
  if (hasShownPopup && !data.isUpdate) return;
  hasShownPopup = true;

  if (!popup) {
    popup = new HoneyPopup();
  }

  popup.show({
    context: data.context,
    currentProduct: data.currentProduct,
    recommendations: data.recommendations,
    analysis: data.currentProductAnalysis
  });
}

function showError(message) {
  const errorDiv = document.createElement('div');
  errorDiv.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: linear-gradient(135deg, #dc2626 0%, #b91c1c 100%);
    color: white;
    padding: 16px 20px;
    border-radius: 12px;
    z-index: 2147483647;
    max-width: 320px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.3);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-size: 14px;
    line-height: 1.5;
  `;
  
  errorDiv.innerHTML = `
    <div style="display: flex; align-items: flex-start; gap: 12px;">
      <span style="font-size: 20px;">⚠️</span>
      <div>
        <strong style="display: block; margin-bottom: 4px;">ChatShop</strong>
        ${message}
      </div>
    </div>
  `;
  
  document.body.appendChild(errorDiv);

  setTimeout(() => {
    errorDiv.style.transition = 'opacity 0.3s, transform 0.3s';
    errorDiv.style.opacity = '0';
    errorDiv.style.transform = 'translateX(20px)';
    setTimeout(() => errorDiv.remove(), 300);
  }, 5000);
}
