# Product Requirements Document (PRD)
## ChatGPT Product Research Chrome Extension

### 1. Executive Summary

**Product Name:** ChatGPT Product Research Assistant  
**Version:** MVP v0.1  
**Date:** 2025-01-27  
**Status:** Planning

**Problem Statement:**
Users researching products in ChatGPT conversations receive product recommendations, but when clicking links to e-commerce sites, they must manually compare products against their criteria (price, materials, features, etc.). This is time-consuming and error-prone.

**Solution:**
A simple, fast Chrome extension (Honey-style) that:
1. **Continuously scrapes context** from ChatGPT page while user researches products
2. **Automatically activates** when user visits shopping/e-commerce pages
3. **Pops up instantly** showing best-ranked, personalized products from that store
4. **Uses AI** to match products against user's conversation criteria in real-time

---

### 2. Target Users

- **Primary:** Consumers researching products with specific requirements (health, safety, budget, features)
- **Secondary:** Power users who frequently research products online

**User Persona Example:**
- Sarah, health-conscious consumer
- Researches espresso machines without plastic, heavy metals
- Has specific price range ($200-$500)
- Wants to quickly identify products matching her criteria

---

### 3. Core Features (MVP)

#### 3.1 Continuous Context Scraping (ChatGPT)
- **Always active:** Extension continuously monitors ChatGPT page when open
- **Real-time scraping:** Extracts conversation context as user chats
- **Lightweight:** Minimal performance impact, efficient DOM monitoring
- **Auto-detect:** Automatically identifies product research conversations

#### 3.2 Shopping Page Detection
- **Auto-activate:** Detects when user visits e-commerce/shopping pages
- **Store identification:** Recognizes major retailers (Amazon, etc.)
- **Instant activation:** No user action required - works automatically

#### 3.3 Fast Product Analysis
- **Live product scraping:** Extracts products from current page/store
- **AI-powered ranking:** Uses conversation context to rank products instantly
- **Top matches:** Shows best 3-5 products matching user criteria
- **Real-time:** Analysis completes in <5 seconds

#### 3.4 Honey-Style Popup UI
- **Non-intrusive popup:** Appears automatically on shopping pages
- **Simple, clean design:** Like Honey extension - familiar UX
- **Quick actions:** One-click to view recommended products
- **Minimal footprint:** Small, unobtrusive, dismissible

---

### 4. Technical Architecture

#### 4.1 Technology Stack
- **Frontend:** HTML, CSS, JavaScript (ES6+)
- **Chrome Extension:** Manifest V3
- **AI/ML:** OpenAI API (GPT-4)
- **Storage:** Chrome Storage API
- **Backend (Optional MVP):** None (all processing client-side or via OpenAI API)

#### 4.2 Component Architecture

```
┌─────────────────────────────────────────────────┐
│           Chrome Extension                      │
├─────────────────────────────────────────────────┤
│                                                 │
│  ┌──────────────┐    ┌──────────────────────┐  │
│  │ Content      │    │ Background Service   │  │
│  │ Script       │◄──►│ Worker               │  │
│  │ (ChatGPT)    │    │                      │  │
│  └──────────────┘    └──────────────────────┘  │
│         │                      │                │
│         │                      │                │
│  ┌──────────────┐    ┌──────────────────────┐  │
│  │ Content      │    │ OpenAI API           │  │
│  │ Script       │    │ Integration          │  │
│  │ (E-commerce) │    └──────────────────────┘  │
│  └──────────────┘                               │
│                                                 │
│  ┌──────────────────────────────────────────┐  │
│  │ Chrome Storage API                        │  │
│  │ - Conversation cache                      │  │
│  │ - User preferences                        │  │
│  │ - API keys (encrypted)                    │  │
│  └──────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
```

#### 4.3 Data Flow (Simplified)

1. **User on ChatGPT (Background):**
   - Content script continuously monitors chat.openai.com
   - Extracts conversation messages in real-time (every few seconds)
   - Stores latest context in Chrome storage (lightweight cache)
   - No user interaction needed - always active

2. **User visits shopping page:**
   - Extension auto-detects e-commerce site
   - Content script injects into shopping page
   - Extracts available products from page/store
   - Triggers popup automatically

3. **Fast analysis:**
   - Background worker retrieves cached ChatGPT context
   - Fetches product data from current page
   - Calls OpenAI API with streamlined prompt
   - Returns top 3-5 ranked products

4. **Instant popup display:**
   - Honey-style popup appears automatically
   - Shows ranked products with match scores
   - One-click to view recommended products
   - Non-intrusive, dismissible

---

### 5. Technical Implementation Details

#### 5.1 ChatGPT Conversation Extraction

**Challenge:** No official API for accessing ChatGPT conversations

**Solution:** DOM scraping with content script

```javascript
// Content script for chat.openai.com
// Extract conversation messages
const messages = document.querySelectorAll('[data-message-author-role]');
const conversation = Array.from(messages).map(msg => ({
  role: msg.getAttribute('data-message-author-role'),
  content: msg.textContent,
  timestamp: Date.now()
}));
```

**Considerations:**
- ChatGPT UI may change, requiring selector updates
- Rate limiting: Don't scrape too frequently
- Privacy: Only store conversation data locally

#### 5.2 Continuous Context Scraping

**Approach:** Lightweight polling with MutationObserver

```javascript
// Continuously scrape conversation context
let lastMessageCount = 0;

function scrapeContext() {
  const messages = extractConversation();
  if (messages.length !== lastMessageCount) {
    // Update stored context
    chrome.storage.local.set({
      'chatgpt_context': {
        messages,
        lastUpdated: Date.now(),
        criteria: extractCriteria(messages)
      }
    });
    lastMessageCount = messages.length;
  }
}

// Scrape every 3 seconds (lightweight)
setInterval(scrapeContext, 3000);

// Also watch for DOM changes
const observer = new MutationObserver(scrapeContext);
observer.observe(document.body, { childList: true, subtree: true });
```

**Context Extraction:**
- Extract user requirements/criteria from conversation
- Store lightweight summary (not full conversation)
- Update only when conversation changes

#### 5.3 Product Data Extraction

**Methods (in order of preference):**

1. **Structured Data (Schema.org):**
   - Parse JSON-LD, Microdata, RDFa
   - Extract Product schema with properties:
     - name, description, price, brand, material, etc.

2. **DOM Parsing:**
   - Common e-commerce selectors (price, title, description)
   - Site-specific parsers for major retailers

3. **API Integration (Future):**
   - Amazon Product Advertising API
   - Other retailer APIs

**Example Product Parser:**
```javascript
function extractProductData() {
  // Try structured data first
  const jsonLd = document.querySelector('script[type="application/ld+json"]');
  if (jsonLd) {
    const data = JSON.parse(jsonLd.textContent);
    if (data['@type'] === 'Product') {
      return parseStructuredData(data);
    }
  }
  
  // Fallback to DOM parsing
  return parseDOM();
}
```

#### 5.4 Fast AI Analysis with OpenAI API

**Streamlined Prompt (Optimized for Speed):**

```
User wants: {extracted_criteria}

Products on {store_name}:
{product_list}

Rank top 3-5 products matching criteria. Return JSON:
{
  "top_products": [
    {"name": "...", "match": 95, "why": "..."},
    {"name": "...", "match": 87, "why": "..."}
  ]
}
```

**API Usage (Optimized):**
- Model: `gpt-4-turbo-preview` (faster, cheaper)
- Max tokens: 1000 (reduced for speed)
- Temperature: 0.2 (more deterministic)
- Cost: ~$0.005-0.02 per analysis
- Response time: <3 seconds

#### 5.5 Chrome Extension Structure

**Manifest V3 (`manifest.json`):**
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
    "https://*.amazon.com/*",
    "https://*/*"
  ],
  "content_scripts": [
    {
      "matches": ["https://chat.openai.com/*"],
      "js": ["content-chatgpt.js"],
      "run_at": "document_idle"
    },
    {
      "matches": ["<all_urls>"],
      "js": ["content-product.js"],
      "run_at": "document_idle"
    }
  ],
  "background": {
    "service_worker": "background.js"
  },
  "action": {
    "default_popup": "popup.html",
    "default_icon": "icon.png"
  },
  "icons": {
    "16": "icon.png",
    "48": "icon.png",
    "128": "icon.png"
  }
}
```

---

### 6. Security & Privacy Considerations

#### 6.1 Data Handling
- **Local Storage Only:** Conversation data stored locally in Chrome storage
- **No Backend:** No server-side data collection (MVP)
- **Encrypted API Keys:** Store OpenAI API key encrypted in Chrome storage
- **User Consent:** Clear privacy policy and consent flow

#### 6.2 API Key Management
- User provides their own OpenAI API key
- Stored encrypted in Chrome storage
- Never transmitted to third parties
- User can revoke/update at any time

#### 6.3 Input Validation
- Sanitize all user inputs
- Validate URLs before processing
- Rate limit API calls
- Handle API errors gracefully

#### 6.4 Permissions
- Minimal permissions requested
- Only access tabs when user activates extension
- No access to browsing history beyond active tab

---

### 7. MVP Scope & Limitations

#### 7.1 MVP Includes
- ✅ Continuous ChatGPT context scraping (always active)
- ✅ Auto-detect shopping pages (no click needed)
- ✅ Fast product extraction from current page/store
- ✅ Quick AI ranking (top 3-5 products)
- ✅ Honey-style popup UI (automatic, non-intrusive)
- ✅ Settings for API key configuration

#### 7.2 MVP Excludes
- ❌ Access to all ChatGPT conversation history (only current tab)
- ❌ Support for all e-commerce sites (focus on major retailers)
- ❌ User account/login system
- ❌ Product price tracking/notifications
- ❌ Comparison across multiple sites
- ❌ Saved search criteria
- ❌ Browser extension store publication

#### 7.3 Known Limitations
- **ChatGPT UI Changes:** Selectors may break if ChatGPT updates UI
- **E-commerce Site Variations:** Each site needs custom parsing logic
- **API Costs:** User bears OpenAI API costs
- **Rate Limiting:** OpenAI API has rate limits
- **Privacy:** Conversation data stored locally (user's responsibility)

---

### 8. Development Phases

#### Phase 1: Foundation (Week 1-2)
- [ ] Set up Chrome extension project structure
- [ ] Create manifest.json with proper permissions
- [ ] Implement basic content script for ChatGPT detection
- [ ] Build conversation extraction logic
- [ ] Test conversation data capture

#### Phase 2: Link Interception (Week 2-3)
- [ ] Implement link click detection on ChatGPT
- [ ] Build product link identification logic
- [ ] Create communication between content scripts and background
- [ ] Test link interception flow

#### Phase 3: Product Extraction (Week 3-4)
- [ ] Build structured data parser (JSON-LD, Microdata)
- [ ] Create DOM parsers for major e-commerce sites (Amazon, etc.)
- [ ] Implement product data normalization
- [ ] Test on multiple product pages

#### Phase 4: AI Integration (Week 4-5)
- [ ] Integrate OpenAI API
- [ ] Build prompt engineering for product analysis
- [ ] Implement response parsing
- [ ] Add error handling and rate limiting
- [ ] Test AI analysis accuracy

#### Phase 5: UI & Polish (Week 5-6)
- [ ] Create extension popup UI
- [ ] Build product recommendations overlay
- [ ] Implement settings page (API key management)
- [ ] Add loading states and error messages
- [ ] Polish UX and visual design

#### Phase 6: Testing & Refinement (Week 6-7)
- [ ] End-to-end testing
- [ ] Test on multiple ChatGPT conversations
- [ ] Test on various e-commerce sites
- [ ] Performance optimization
- [ ] Bug fixes and edge cases

---

### 9. Success Metrics (MVP)

- **Functional:**
  - Successfully extracts conversation context 90%+ of the time
  - Correctly identifies product links 85%+ of the time
  - Product data extraction works on top 5 e-commerce sites
  - AI recommendations are relevant (user feedback)

- **Performance:**
  - Product analysis completes in <10 seconds
  - Extension doesn't slow down browser
  - API calls stay within rate limits

- **User Experience:**
  - Clear and intuitive UI
  - Helpful error messages
  - Easy API key setup

---

### 10. Future Enhancements (Post-MVP)

- Access to full ChatGPT conversation history via export/API
- Support for more e-commerce sites
- Product comparison across multiple retailers
- Price tracking and alerts
- Saved search criteria and preferences
- User accounts for syncing across devices
- Browser extension store publication
- Mobile app version
- Integration with other AI assistants (Claude, etc.)

---

### 11. Risks & Mitigation

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| ChatGPT UI changes break extraction | High | Medium | Use robust selectors, fallback methods, version detection |
| OpenAI API rate limits | Medium | Low | Implement rate limiting, caching, user education |
| E-commerce site changes break parsers | High | High | Modular parser architecture, community contributions |
| Privacy concerns | High | Medium | Clear privacy policy, local-only storage, user consent |
| API costs too high for users | Medium | Low | Cost estimation tool, usage limits, free tier option |
| Legal issues (scraping ToS) | High | Low | Respect robots.txt, rate limiting, consider APIs |

---

### 12. Resources & Documentation

**Chrome Extension Development:**
- https://developer.chrome.com/docs/extensions/
- https://developer.chrome.com/docs/extensions/mv3/

**OpenAI API:**
- https://platform.openai.com/docs/
- https://platform.openai.com/docs/api-reference

**Product Data Standards:**
- https://schema.org/Product
- https://developers.google.com/search/docs/appearance/structured-data/product

**E-commerce APIs:**
- Amazon Product Advertising API
- Various retailer APIs (site-specific)

---

### 13. Appendix: Example User Flow

1. **User opens ChatGPT** and starts researching espresso machines
2. **User asks:** "I need an espresso machine under $500, no plastic parts, no heavy metals"
3. **ChatGPT responds** with recommendations and links
4. **User clicks** on a link to Amazon product page
5. **Extension intercepts** the click:
   - Extracts conversation context
   - Navigates to product page
   - Scrapes product data
   - Sends to OpenAI API for analysis
6. **Extension displays** overlay on Amazon page:
   - "✅ Matches your criteria: No plastic, Price: $399"
   - "⚠️ Missing: Heavy metals information not available"
   - "Match Score: 75/100"
   - Shows other recommended products from the page
7. **User reviews** recommendations and makes informed decision

---

**Document Version:** 1.0  
**Last Updated:** 2025-01-27  
**Next Review:** After Phase 1 completion

