# Implementation Path to MVP
## ChatGPT Product Research Chrome Extension

### Overview

This document outlines the step-by-step technical implementation path from project setup to a functional MVP prototype.

---

## Phase 1: Project Setup & Foundation (Week 1-2)

### 1.1 Project Structure

```
chatgpt-product-research-extension/
├── manifest.json                 # Extension manifest (Manifest V3)
├── background/
│   └── service-worker.js        # Background service worker
├── content/
│   ├── chatgpt.js               # Content script for ChatGPT pages
│   └── product.js               # Content script for e-commerce pages
├── popup/
│   ├── popup.html               # Extension popup UI
│   ├── popup.js                 # Popup logic
│   └── popup.css                # Popup styles
├── options/
│   ├── options.html             # Settings page
│   ├── options.js               # Settings logic
│   └── options.css              # Settings styles
├── lib/
│   ├── openai-client.js         # OpenAI API client
│   ├── product-parser.js        # Product data extraction
│   └── storage.js               # Chrome storage utilities
├── utils/
│   ├── encryption.js            # API key encryption
│   └── validators.js            # Input validation
├── styles/
│   └── overlay.css              # Product recommendations overlay
├── assets/
│   ├── icons/
│   │   ├── icon-16.png
│   │   ├── icon-48.png
│   │   └── icon-128.png
│   └── images/
├── docs/
│   ├── PRD.md                   # Product Requirements Document
│   └── IMPLEMENTATION_PATH.md   # This document
└── README.md
```

### 1.2 Initialize Project

**Steps:**
1. Create project directory structure
2. Initialize `package.json` (for development dependencies)
3. Set up version control (Git)
4. Create `.gitignore` file
5. Set up development environment

**Key Files to Create:**

**`manifest.json`** (Manifest V3):
```json
{
  "manifest_version": 3,
  "name": "ChatGPT Product Research Assistant",
  "version": "0.1.0",
  "description": "AI-powered product research based on ChatGPT conversations",
  "permissions": [
    "storage",
    "activeTab",
    "scripting"
  ],
  "host_permissions": [
    "https://chat.openai.com/*",
    "https://*/*"
  ],
  "content_scripts": [
    {
      "matches": ["https://chat.openai.com/*"],
      "js": ["content/chatgpt.js"],
      "run_at": "document_idle"
    },
    {
      "matches": ["<all_urls>"],
      "js": ["content/product.js"],
      "run_at": "document_idle",
      "exclude_matches": ["https://chat.openai.com/*"]
    }
  ],
  "background": {
    "service_worker": "background/service-worker.js"
  },
  "action": {
    "default_popup": "popup/popup.html",
    "default_icon": {
      "16": "assets/icons/icon-16.png",
      "48": "assets/icons/icon-48.png",
      "128": "assets/icons/icon-128.png"
    }
  },
  "icons": {
    "16": "assets/icons/icon-16.png",
    "48": "assets/icons/icon-48.png",
    "128": "assets/icons/icon-128.png"
  },
  "options_page": "options/options.html"
}
```

**`.gitignore`:**
```
node_modules/
.DS_Store
*.log
.env
.env.local
dist/
build/
*.zip
.vscode/
.idea/
```

### 1.3 Core Utilities

**`lib/storage.js`** - Chrome Storage wrapper:
```javascript
// Simplified example
class StorageManager {
  async get(key) {
    const result = await chrome.storage.local.get(key);
    return result[key];
  }
  
  async set(data) {
    return chrome.storage.local.set(data);
  }
  
  async remove(key) {
    return chrome.storage.local.remove(key);
  }
}
```

**`utils/validators.js`** - Input validation:
```javascript
export function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function isProductLink(url) {
  const productDomains = [
    'amazon.com',
    'amazon.co.uk',
    // Add more domains
  ];
  return productDomains.some(domain => url.includes(domain));
}
```

---

## Phase 2: Continuous Context Scraping (Week 2-3)

### 2.1 Lightweight Conversation Monitoring

**`content/chatgpt.js`** - Always-active ChatGPT content script:

**Key Functions:**
1. **Detect ChatGPT page:**
```javascript
function isChatGPTPage() {
  return window.location.hostname === 'chat.openai.com';
}
```

2. **Continuous conversation extraction (Honey-style):**
```javascript
function extractConversation() {
  // ChatGPT uses various selectors - need to test and update
  const messageSelectors = [
    '[data-message-author-role]',
    '.group.w-full',
    // Add fallback selectors
  ];
  
  const messages = [];
  for (const selector of messageSelectors) {
    const elements = document.querySelectorAll(selector);
    if (elements.length > 0) {
      elements.forEach(el => {
        const role = el.getAttribute('data-message-author-role') || 
                    (el.textContent.includes('You') ? 'user' : 'assistant');
        messages.push({
          role,
          content: el.textContent.trim(),
          timestamp: Date.now()
        });
      });
      break;
    }
  }
  
  return messages;
}
```

3. **Lightweight continuous scraping:**
```javascript
// Extract and store context every 3 seconds (lightweight)
let lastContextHash = '';

async function scrapeAndStoreContext() {
  const messages = extractConversation();
  const criteria = extractCriteria(messages); // Extract user requirements
  
  // Only update if context changed
  const contextHash = JSON.stringify(criteria);
  if (contextHash === lastContextHash) return;
  
  lastContextHash = contextHash;
  
  // Store lightweight context (not full conversation)
  await chrome.storage.local.set({
    'chatgpt_context': {
      criteria, // User requirements only
      lastUpdated: Date.now(),
      url: window.location.href
    }
  });
  
  console.log('[ProductResearch] Context updated:', criteria);
}

// Poll every 3 seconds (lightweight)
setInterval(scrapeAndStoreContext, 3000);

// Also watch for DOM changes (immediate updates)
const observer = new MutationObserver(() => {
  scrapeAndStoreContext();
});

observer.observe(document.body, {
  childList: true,
  subtree: true
});

// Initial scrape
scrapeAndStoreContext();
```

4. **Extract user criteria (not full conversation):**
```javascript
function extractCriteria(messages) {
  // Extract user requirements from conversation
  // Example: "espresso machine, no plastic, under $500, no heavy metals"
  const userMessages = messages.filter(m => m.role === 'user');
  const criteria = {
    productType: extractProductType(userMessages),
    requirements: extractRequirements(userMessages),
    priceRange: extractPriceRange(userMessages),
    exclusions: extractExclusions(userMessages)
  };
  return criteria;
}
```

### 2.2 Shopping Page Auto-Detection

**No link interception needed - auto-detect shopping pages:**
```javascript
// In content/product.js - runs on all pages
function isShoppingPage() {
  const hostname = window.location.hostname;
  const shoppingDomains = [
    'amazon.com', 'amazon.co.uk',
    'bestbuy.com',
    'target.com',
    // Add more...
  ];
  return shoppingDomains.some(domain => hostname.includes(domain));
}

// Auto-activate on shopping pages
if (isShoppingPage()) {
  activateProductResearch();
}
```

---

## Phase 3: Fast Product Extraction (Week 3-4)

### 3.1 Structured Data Parser

**`lib/product-parser.js`** - Product data extraction:

**Parse JSON-LD:**
```javascript
function parseStructuredData() {
  const jsonLdScripts = document.querySelectorAll(
    'script[type="application/ld+json"]'
  );
  
  for (const script of jsonLdScripts) {
    try {
      const data = JSON.parse(script.textContent);
      
      // Handle array of structured data
      const items = Array.isArray(data) ? data : [data];
      
      for (const item of items) {
        if (item['@type'] === 'Product' || 
            item['@type'] === 'http://schema.org/Product') {
          return extractProductFromSchema(item);
        }
      }
    } catch (e) {
      console.error('Failed to parse JSON-LD:', e);
    }
  }
  
  return null;
}

function extractProductFromSchema(schema) {
  return {
    name: schema.name || '',
    description: schema.description || '',
    price: schema.offers?.price || schema.price || null,
    currency: schema.offers?.priceCurrency || schema.priceCurrency || 'USD',
    brand: schema.brand?.name || schema.brand || '',
    image: schema.image || (Array.isArray(schema.image) ? schema.image[0] : ''),
    sku: schema.sku || '',
    material: extractMaterial(schema),
    // Add more fields as needed
  };
}
```

### 3.2 DOM Parsing (Fallback)

**Site-specific parsers:**
```javascript
function parseDOM() {
  const hostname = window.location.hostname;
  
  // Amazon parser
  if (hostname.includes('amazon.')) {
    return parseAmazon();
  }
  
  // Generic parser
  return parseGeneric();
}

function parseAmazon() {
  return {
    name: document.querySelector('#productTitle')?.textContent?.trim() || '',
    price: extractPrice(document.querySelector('.a-price-whole')),
    description: document.querySelector('#feature-bullets')?.textContent || '',
    image: document.querySelector('#landingImage')?.src || '',
    // Add more Amazon-specific selectors
  };
}

function parseGeneric() {
  // Try common e-commerce selectors
  const selectors = {
    name: ['h1.product-title', 'h1', '.product-name'],
    price: ['.price', '.product-price', '[itemprop="price"]'],
    description: ['.product-description', '.description', '[itemprop="description"]'],
  };
  
  return {
    name: findFirstText(selectors.name),
    price: extractPrice(findFirstElement(selectors.price)),
    description: findFirstText(selectors.description),
  };
}
```

### 3.3 Product Data Normalization

**Normalize extracted data:**
```javascript
function normalizeProductData(rawData) {
  return {
    name: sanitize(rawData.name),
    price: parsePrice(rawData.price),
    currency: rawData.currency || 'USD',
    description: sanitize(rawData.description),
    image: rawData.image,
    url: window.location.href,
    extractedAt: Date.now(),
    // Add normalized fields
  };
}
```

---

## Phase 4: Fast AI Ranking (Week 4-5)

### 4.1 OpenAI Client

**`lib/openai-client.js`** - OpenAI API wrapper:

```javascript
class OpenAIClient {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseURL = 'https://api.openai.com/v1';
  }
  
  async analyzeProducts(conversationContext, products) {
    const prompt = this.buildAnalysisPrompt(conversationContext, products);
    
    const response = await fetch(`${this.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are a product research assistant. Analyze products against user criteria and return JSON.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 2000,
        response_format: { type: 'json_object' }
      })
    });
    
    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`);
    }
    
    const data = await response.json();
    return JSON.parse(data.choices[0].message.content);
  }
  
  async rankProducts(criteria, products) {
    // Streamlined prompt for speed
    const prompt = `
User wants: ${JSON.stringify(criteria)}

Products on page:
${products.slice(0, 20).map(p => `- ${p.name} (${p.price || 'price unknown'})`).join('\n')}

Rank top 5 products matching criteria. Return JSON:
{
  "top_products": [
    {"name": "...", "match": 95, "why": "..."},
    {"name": "...", "match": 87, "why": "..."}
  ]
}
    `.trim();
    
    const response = await fetch(`${this.baseURL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: 'You are a product ranking assistant. Return JSON only.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.2,
        max_tokens: 1000,
        response_format: { type: 'json_object' }
      })
    });
    
    const data = await response.json();
    return JSON.parse(data.choices[0].message.content);
  }
}
```

### 4.2 Background Service Worker

**`background/service-worker.js`** - Main background logic:

```javascript
// Listen for messages from content scripts
chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  if (message.type === 'PRODUCT_LINK_CLICKED') {
    handleProductLinkClick(message.data);
    return true; // Async response
  }
  
  if (message.type === 'EXTRACT_PRODUCT_DATA') {
    const productData = await extractProductFromTab(message.data.tabId);
    sendResponse({ productData });
    return true;
  }
});

async function handleShoppingPage(tabId, url) {
  // Extract products from current page
  const products = await extractProductsFromTab(tabId);
  
  // Get ChatGPT context
  const { chatgpt_context } = await chrome.storage.local.get('chatgpt_context');
  
  if (!chatgpt_context) {
    console.log('No ChatGPT context found');
    return;
  }
  
  // Fast AI ranking
  await rankProducts(chatgpt_context, products, tabId);
}

async function extractProductFromTab(tabId) {
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    files: ['lib/product-parser.js']
  });
  
  // Execute extraction
  const [result] = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      // Import and use product parser
      return window.extractProductData();
    }
  });
  
  return result.result;
}

async function rankProducts(context, products, tabId) {
  // Get API key from storage
  const { apiKey } = await chrome.storage.local.get('apiKey');
  if (!apiKey) {
    console.error('OpenAI API key not configured');
    return;
  }
  
  const client = new OpenAIClient(apiKey);
  
  try {
    // Fast ranking - top 5 products only
    const ranked = await client.rankProducts(context.criteria, products);
    
    // Send results to content script for popup
    chrome.tabs.sendMessage(tabId, {
      type: 'PRODUCTS_RANKED',
      data: ranked
    });
  } catch (error) {
    console.error('Ranking failed:', error);
    // Handle error gracefully
  }
}
```

---

## Phase 5: Honey-Style Popup UI (Week 5-6)

### 5.1 Auto-Popup on Shopping Pages

**`popup/popup.html`:**
```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <link rel="stylesheet" href="popup.css">
</head>
<body>
  <div class="container">
    <h1>Product Research Assistant</h1>
    
    <div class="status" id="status">
      <span id="statusText">Ready</span>
    </div>
    
    <div class="section">
      <h2>Settings</h2>
      <button id="openOptions">Open Settings</button>
    </div>
    
    <div class="section">
      <h2>Current Conversation</h2>
      <div id="conversationInfo">
        No active conversation detected
      </div>
    </div>
  </div>
  
  <script src="popup.js"></script>
</body>
</html>
```

**`popup/popup.js`:**
```javascript
document.addEventListener('DOMContentLoaded', async () => {
  // Check if API key is configured
  const { apiKey } = await chrome.storage.local.get('apiKey');
  if (!apiKey) {
    document.getElementById('statusText').textContent = 'API key not configured';
  }
  
  // Check for active ChatGPT tab
  const tabs = await chrome.tabs.query({ url: 'https://chat.openai.com/*' });
  if (tabs.length > 0) {
    document.getElementById('conversationInfo').textContent = 
      'ChatGPT conversation detected';
  }
  
  // Open options page
  document.getElementById('openOptions').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });
});
```

### 5.2 Options/Settings Page

**`options/options.html`:**
```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <link rel="stylesheet" href="options.css">
</head>
<body>
  <div class="container">
    <h1>Settings</h1>
    
    <div class="section">
      <label for="apiKey">OpenAI API Key:</label>
      <input type="password" id="apiKey" placeholder="sk-...">
      <button id="saveApiKey">Save</button>
      <p class="help">Your API key is stored locally and encrypted.</p>
    </div>
    
    <div class="section">
      <h2>Privacy</h2>
      <label>
        <input type="checkbox" id="storeConversations">
        Store conversation history locally
      </label>
    </div>
  </div>
  
  <script src="options.js"></script>
</body>
</html>
```

### 5.3 Honey-Style Popup

**`content/product.js`** - Auto-display popup on shopping pages:

```javascript
import { HoneyPopup } from './honey-popup.js';

const popup = new HoneyPopup();

// Auto-activate on shopping pages
if (isShoppingPage()) {
  // Extract products from page
  const products = extractProductsFromPage();
  
  // Request ranking from background
  chrome.runtime.sendMessage({
    type: 'RANK_PRODUCTS',
    data: { products, url: window.location.href }
  });
}

// Listen for ranked products
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'PRODUCTS_RANKED') {
    // Show Honey-style popup automatically
    popup.show(message.data.top_products);
  }
});
```

**`content/honey-popup.js`** - Popup component (see HONEY_STYLE_UI.md for full implementation):

```javascript
export class HoneyPopup {
  show(products) {
    // Create and display popup
    // Auto-dismiss after 30 seconds
    // One-click to view products
  }
  
  dismiss() {
    // Smooth fade-out animation
  }
}
```

---

## Phase 6: Testing & Refinement (Week 6-7)

### 6.1 Testing Checklist

**Functional Testing:**
- [ ] ChatGPT conversation extraction works
- [ ] Link interception works on various link types
- [ ] Product data extraction on multiple sites
- [ ] OpenAI API integration and error handling
- [ ] UI displays correctly
- [ ] Settings save/load properly

**Edge Cases:**
- [ ] No conversation context available
- [ ] Invalid API key
- [ ] Network errors
- [ ] ChatGPT UI changes
- [ ] Product page without structured data
- [ ] Multiple products on one page

**Performance:**
- [ ] Extension doesn't slow down browser
- [ ] API calls complete in reasonable time
- [ ] Memory usage is reasonable
- [ ] No memory leaks

### 6.2 Debugging Tools

**Add logging:**
```javascript
const DEBUG = true; // Set to false in production

function log(...args) {
  if (DEBUG) {
    console.log('[ProductResearch]', ...args);
  }
}
```

**Error tracking:**
```javascript
function handleError(error, context) {
  console.error(`[ProductResearch] Error in ${context}:`, error);
  // Could send to error tracking service
}
```

---

## Development Tools & Setup

### Required Tools
- Chrome browser (for testing)
- Code editor (VS Code recommended)
- Git (for version control)

### Development Workflow

1. **Load extension in Chrome:**
   - Go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select project directory

2. **Make changes:**
   - Edit files
   - Reload extension in `chrome://extensions/`
   - Refresh target pages to test

3. **Debug:**
   - Use Chrome DevTools for content scripts
   - Use Service Worker DevTools for background script
   - Check `chrome://extensions/` for errors

### Testing Strategy

1. **Unit Tests:** Test individual functions
2. **Integration Tests:** Test component interactions
3. **Manual Testing:** Test in real Chrome environment
4. **User Testing:** Get feedback from target users

---

## Next Steps After MVP

1. **Gather user feedback**
2. **Fix critical bugs**
3. **Add support for more e-commerce sites**
4. **Improve AI prompt engineering**
5. **Add analytics (privacy-respecting)**
6. **Prepare for Chrome Web Store submission**

---

**Document Version:** 1.0  
**Last Updated:** 2025-01-27

