// Content Script for Shopping Pages
// Detects shopping pages and displays product recommendations

const shoppingDomains = [
  'amazon.com', 'amazon.co.uk', 'amazon.ca', 'amazon.de',
  'bestbuy.com',
  'target.com',
  'walmart.com',
  'ebay.com'
];

let popup = null;

// Check if we're on a shopping page
if (isShoppingPage()) {
  console.log('[Product] Shopping page detected:', window.location.hostname);
  activateProductResearch();
}

function isShoppingPage() {
  const hostname = window.location.hostname;
  return shoppingDomains.some(domain => hostname.includes(domain));
}

async function activateProductResearch() {
  // Wait for page to fully load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', extractAndRank);
  } else {
    extractAndRank();
  }
}

async function extractAndRank() {
  try {
    // Extract products from page
    const parser = new ProductParser();
    const products = await parser.extractProducts();

    if (products.length === 0) {
      console.log('[Product] No products found on page');
      return;
    }

    console.log(`[Product] Found ${products.length} products`);

    // Request ranking from background
    chrome.runtime.sendMessage({
      type: 'RANK_PRODUCTS',
      data: {
        products,
        url: window.location.href
      }
    });
  } catch (error) {
    console.error('[Product] Error extracting products:', error);
  }
}

// Listen for ranked products
chrome.runtime.onMessage.addListener((message) => {
  switch (message.type) {
    case 'PRODUCTS_RANKED':
      displayRecommendations(message.data);
      break;

    case 'NO_CONTEXT':
    case 'NO_API_KEY':
    case 'RANKING_ERROR':
      showError(message.message || message.error);
      break;
  }
});

function displayRecommendations(data) {
  if (!popup) {
    popup = new HoneyPopup();
  }

  const products = data.top_products || [];
  if (products.length > 0) {
    popup.show(products);
  }
}

function showError(message) {
  // Simple error notification
  const errorDiv = document.createElement('div');
  errorDiv.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: #ff4444;
    color: white;
    padding: 16px;
    border-radius: 8px;
    z-index: 99999;
    max-width: 300px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  `;
  errorDiv.textContent = message;
  document.body.appendChild(errorDiv);

  setTimeout(() => {
    errorDiv.remove();
  }, 5000);
}
