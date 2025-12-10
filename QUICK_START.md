# Quick Start Guide
## ChatGPT Product Research Chrome Extension

## 📖 Overview

This guide provides a quick reference for understanding and starting development on the ChatGPT Product Research Chrome Extension.

## 🎯 What This Extension Does

1. **Monitors ChatGPT conversations** to understand what products users are researching
2. **Intercepts product link clicks** when ChatGPT suggests products
3. **Analyzes products** on e-commerce sites using AI against user criteria
4. **Displays recommendations** showing which products match user requirements

## 🔑 Key Technical Decisions

### Why DOM Scraping for ChatGPT?
- **No official API** exists for accessing ChatGPT conversations
- **Workaround:** Content scripts can extract conversation from current tab
- **Limitation:** Only current tab, not full history

### Why Chrome Extension?
- **Direct browser integration** for link interception
- **Content scripts** can inject into any page
- **Background workers** handle API calls without blocking UI

### Why OpenAI API?
- **Powerful analysis** of products against complex criteria
- **Natural language understanding** of conversation context
- **Structured JSON responses** for easy parsing

## 🏃 Quick Development Start

### 1. Project Setup (5 minutes)

```bash
# Create project structure
mkdir chatgpt-product-research-extension
cd chatgpt-product-research-extension

# Create basic structure
mkdir -p background content popup options lib utils styles assets/icons docs
```

### 2. Create `manifest.json`

```json
{
  "manifest_version": 3,
  "name": "ChatGPT Product Research Assistant",
  "version": "0.1.0",
  "description": "AI-powered product research based on ChatGPT conversations",
  "permissions": ["storage", "activeTab", "scripting"],
  "host_permissions": ["https://chat.openai.com/*", "https://*/*"],
  "content_scripts": [
    {
      "matches": ["https://chat.openai.com/*"],
      "js": ["content/chatgpt.js"],
      "run_at": "document_idle"
    }
  ],
  "background": {
    "service_worker": "background/service-worker.js"
  },
  "action": {
    "default_popup": "popup/popup.html"
  }
}
```

### 3. Load in Chrome

1. Open `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select project folder

### 4. Test ChatGPT Extraction

Create `content/chatgpt.js`:

```javascript
// Extract conversation messages
function extractConversation() {
  const messages = document.querySelectorAll('[data-message-author-role]');
  return Array.from(messages).map(msg => ({
    role: msg.getAttribute('data-message-author-role'),
    content: msg.textContent.trim()
  }));
}

// Store in Chrome storage
chrome.storage.local.set({
  conversation: extractConversation()
});

console.log('Conversation extracted!');
```

Reload extension and test on ChatGPT page.

## 📊 Development Phases

### Phase 1: Foundation ✅
- [x] Project structure
- [x] Manifest.json
- [ ] ChatGPT conversation extraction
- [ ] Chrome storage integration

### Phase 2: Link Interception
- [ ] Detect link clicks
- [ ] Identify product links
- [ ] Extract link context
- [ ] Message passing to background

### Phase 3: Product Extraction
- [ ] Structured data parser (JSON-LD)
- [ ] DOM parsers for major sites
- [ ] Product data normalization

### Phase 4: AI Integration
- [ ] OpenAI API client
- [ ] Prompt engineering
- [ ] Response parsing
- [ ] Error handling

### Phase 5: UI
- [ ] Extension popup
- [ ] Settings page
- [ ] Product recommendations overlay

### Phase 6: Testing
- [ ] End-to-end testing
- [ ] Edge case handling
- [ ] Performance optimization

## 🛠️ Key Files to Create

### Essential Files

1. **`manifest.json`** - Extension configuration
2. **`background/service-worker.js`** - Background logic
3. **`content/chatgpt.js`** - ChatGPT page script
4. **`content/product.js`** - Product page script
5. **`lib/openai-client.js`** - OpenAI API wrapper
6. **`lib/product-parser.js`** - Product data extraction
7. **`popup/popup.html`** - Extension popup UI
8. **`options/options.html`** - Settings page

### Helper Files

- `lib/storage.js` - Chrome storage utilities
- `utils/validators.js` - Input validation
- `utils/encryption.js` - API key encryption

## 🔍 Testing Checklist

### ChatGPT Integration
- [ ] Extracts conversation messages
- [ ] Stores in Chrome storage
- [ ] Updates on new messages
- [ ] Handles UI changes gracefully

### Link Interception
- [ ] Detects link clicks
- [ ] Identifies product links correctly
- [ ] Extracts link context
- [ ] Communicates with background

### Product Extraction
- [ ] Parses structured data (JSON-LD)
- [ ] Falls back to DOM parsing
- [ ] Works on Amazon
- [ ] Works on other major sites

### AI Analysis
- [ ] Calls OpenAI API correctly
- [ ] Handles API errors
- [ ] Parses JSON response
- [ ] Provides useful recommendations

### UI
- [ ] Popup displays correctly
- [ ] Settings save/load
- [ ] Overlay displays on product pages
- [ ] Error messages are helpful

## 🐛 Common Issues

### Extension Not Loading
- Check `manifest.json` syntax
- Verify file paths are correct
- Check Chrome DevTools console

### ChatGPT Extraction Failing
- ChatGPT UI may have changed
- Update selectors in `chatgpt.js`
- Use Chrome DevTools to inspect DOM

### API Errors
- Verify API key is correct
- Check API rate limits
- Verify network connectivity
- Check API response format

### Product Parsing Failing
- Site structure may have changed
- Try structured data first
- Fall back to DOM parsing
- Add site-specific parser

## 📚 Key Concepts

### Content Scripts
- Run in page context
- Can access DOM
- Isolated from page JavaScript
- Communicate via `chrome.runtime`

### Background Service Worker
- Runs in background
- Handles API calls
- Manages state
- Communicates with content scripts

### Chrome Storage
- Local storage only (MVP)
- Async API
- Limited quota (~10MB)
- Use for conversation cache, settings

### Message Passing
```javascript
// Content script → Background
chrome.runtime.sendMessage({ type: 'ACTION', data: {...} });

// Background → Content script
chrome.tabs.sendMessage(tabId, { type: 'RESPONSE', data: {...} });
```

## 🎓 Learning Resources

- [Chrome Extension Docs](https://developer.chrome.com/docs/extensions/mv3/)
- [OpenAI API Docs](https://platform.openai.com/docs/)
- [Schema.org Product](https://schema.org/Product)
- [Manifest V3 Migration](https://developer.chrome.com/docs/extensions/mv3/intro/)

## 🚀 Next Steps

1. **Read PRD.md** for full product requirements
2. **Read IMPLEMENTATION_PATH.md** for detailed technical guide
3. **Read FEASIBILITY_SUMMARY.md** for research findings
4. **Start with Phase 1** - Foundation
5. **Test incrementally** as you build

## 💡 Tips

- **Test frequently** - Reload extension often
- **Use DevTools** - Inspect content scripts and background
- **Start simple** - Get basic flow working first
- **Handle errors** - Graceful degradation is important
- **Document code** - Future you will thank you

---

**Ready to start?** Begin with Phase 1: Foundation and work through each phase systematically.

