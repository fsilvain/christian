# ChatShop - AI Shopping Assistant

A Chrome extension that uses AI to provide personalized product recommendations based on your ChatGPT conversations. When you visit shopping pages, it automatically shows you the best matches for what you're looking for.

## 🎯 How It Works

1. **Research on ChatGPT** - Extension silently monitors your conversation
2. **Visit Shopping Page** - Extension auto-detects e-commerce sites
3. **AI Ranks Products** - Uses your ChatGPT context to rank products
4. **Popup Shows Matches** - Honey-style popup with top recommendations

## 🚀 Quick Start

### 1. Get OpenAI API Key (Required)

1. Go to https://platform.openai.com/api-keys
2. Create an account/login
3. Create a new API key
4. Add payment method (required for API usage)

**Cost:** ~$0.01-0.03 per product ranking (GPT-4 Turbo) or ~$0.001-0.003 (GPT-3.5 Turbo)

### 2. Load Extension

1. Open Chrome → `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select this folder

### 3. Configure

1. Click extension icon
2. Click "Open Settings"
3. Enter your OpenAI API key
4. Save and test connection

### 4. Test

1. Open ChatGPT and research a product
2. Visit a shopping page (Amazon, etc.)
3. See AI-ranked products popup!

## 📁 Project Structure

```
chatgpt-product-research-extension/
├── manifest.json              # Extension config
├── background/
│   └── service-worker.js     # Background logic
├── content/
│   ├── chatgpt.js            # ChatGPT scraping
│   └── product.js            # Product page logic
├── popup/
│   ├── popup.html            # Extension popup
│   ├── popup.js
│   └── popup.css
├── options/
│   ├── options.html          # Settings page
│   ├── options.js
│   └── options.css
├── lib/
│   ├── openai-client.js      # OpenAI API
│   ├── product-parser.js     # Product extraction
│   ├── storage.js            # Chrome storage
│   └── honey-popup.js        # Popup component
└── assets/
    └── icons/                # Extension icons
```

## ⚠️ Important: Import Issue

Chrome extensions with ES6 `import` statements need special handling. You have two options:

### Option 1: Use Bundler (Recommended)

```bash
npm install --save-dev esbuild
```

Then bundle the files before loading.

### Option 2: Remove Imports (Quick Fix)

Convert to non-module format (I can help with this).

## 🔧 Development

### Load in Chrome

1. Go to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select project folder

### Debug

- **Content Scripts:** Chrome DevTools on the page
- **Background:** Service Worker DevTools
- **Popup:** Right-click extension icon → Inspect popup

## 📚 Documentation

- **SETUP_GUIDE.md** - Detailed setup instructions
- **PRD.md** - Product requirements
- **TECH_STACK_RESEARCH.md** - Technology research
- **IMPLEMENTATION_PATH.md** - Development guide

## 🎨 Features

- ✅ Continuous ChatGPT context scraping
- ✅ Auto-detect shopping pages
- ✅ AI-powered product ranking
- ✅ Honey-style popup UI
- ✅ Settings page for configuration

## 💰 Costs

- **Development:** Free
- **API Usage:** ~$0.01-0.03 per ranking (GPT-4) or ~$0.001-0.003 (GPT-3.5)
- **Storage:** Free (Chrome storage)
- **Hosting:** None (client-side)

## 🔒 Privacy

- All data stored locally
- No backend server
- Only sends to OpenAI API for ranking
- Conversation context never leaves your browser

## 🐛 Troubleshooting

See **SETUP_GUIDE.md** for common issues and solutions.

## 📝 License

[To be determined]

---

**Status:** MVP Development  
**Version:** 0.1.0  
**Last Updated:** 2025-01-27
