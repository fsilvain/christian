# Setup Guide
## What You Need to Do Manually

## ✅ Project Structure Created

All files have been created! The extension is ready to set up.

---

## 🔑 Required: API Keys

### 1. OpenAI API Key (Required)

**You need to get this yourself:**

1. **Go to:** https://platform.openai.com/api-keys
2. **Sign up/Login** to your OpenAI account
3. **Click "Create new secret key"**
4. **Copy the key** (starts with `sk-`)
5. **Save it securely** - you won't see it again!

**Important:**
- You'll need to add **payment method** to OpenAI account (they charge per API call)
- For testing, use **GPT-3.5 Turbo** model (much cheaper)
- For production, use **GPT-4 Turbo** (better quality)

**Cost:**
- GPT-3.5 Turbo: ~$0.001-0.003 per product ranking
- GPT-4 Turbo: ~$0.01-0.03 per product ranking

---

## 🖼️ Optional: Extension Icons

The extension needs icon files. You can:

1. **Create your own icons:**
   - 16x16 pixels (icon-16.png)
   - 48x48 pixels (icon-48.png)
   - 128x128 pixels (icon-128.png)
   - Place in `assets/icons/` folder

2. **Use placeholder icons:**
   - Create simple colored squares for now
   - Replace with proper icons later

3. **Download free icons:**
   - Use icon generators like https://favicon.io
   - Or find free icons on icon libraries

**For now:** The extension will work without icons, but Chrome will show a default icon.

---

## 🚀 Installation Steps

### 1. Load Extension in Chrome

1. Open Chrome
2. Go to `chrome://extensions/`
3. **Enable "Developer mode"** (toggle in top-right)
4. Click **"Load unpacked"**
5. Select the `chatgpt-product-research-extension` folder
6. Extension should appear in your extensions list

### 2. Configure API Key

1. Click the extension icon in Chrome toolbar
2. Click **"Open Settings"**
3. Enter your **OpenAI API key**
4. Click **"Save API Key"**
5. (Optional) Click **"Test Connection"** to verify it works

### 3. Test the Extension

1. **Open ChatGPT:** Go to https://chat.openai.com
2. **Start a conversation** about a product (e.g., "I need an espresso machine under $500, no plastic")
3. **Visit a shopping page** (e.g., Amazon product page)
4. **Popup should appear** with AI-ranked products!

---

## ⚠️ Important Notes

### Manifest V3 Import Issue

**Problem:** Chrome extensions with ES6 imports need special handling.

**Solution:** We need to use a bundler OR convert to non-module format.

**Quick Fix (For MVP):**
1. Remove `import` statements
2. Use global scripts instead
3. Or use a simple bundler (see below)

### Option 1: Use Simple Bundler (Recommended)

Install a simple bundler:

```bash
npm init -y
npm install --save-dev esbuild
```

Create `build.js`:
```javascript
require('esbuild').build({
  entryPoints: ['background/service-worker.js'],
  bundle: true,
  outfile: 'dist/background.js',
  format: 'iife',
  platform: 'browser'
}).catch(() => process.exit(1));
```

### Option 2: Remove Imports (Quick Fix)

Convert all `import` statements to use `<script>` tags in HTML files instead.

**I'll create a non-module version if you prefer!**

---

## 📋 Checklist

Before testing:

- [ ] Get OpenAI API key
- [ ] Add payment method to OpenAI account
- [ ] Create/obtain extension icons (or skip for now)
- [ ] Load extension in Chrome
- [ ] Configure API key in settings
- [ ] Test on ChatGPT
- [ ] Test on shopping page

---

## 🐛 Troubleshooting

### Extension won't load
- Check `manifest.json` syntax
- Check Chrome DevTools console for errors
- Verify all file paths are correct

### API key not working
- Verify key starts with `sk-`
- Check OpenAI account has payment method
- Test connection in settings page

### No popup on shopping page
- Check Chrome DevTools console
- Verify shopping domain is in list
- Check if products are being extracted

### Import errors
- Convert to non-module format (remove imports)
- Or use bundler (esbuild, webpack, etc.)

---

## 🎯 Next Steps

1. **Get OpenAI API key** (required)
2. **Create icons** (optional, can skip for now)
3. **Load extension** in Chrome
4. **Configure API key** in settings
5. **Test on ChatGPT** + shopping page
6. **Fix any import issues** (if needed)

---

## 💡 Quick Start (After Setup)

1. Open ChatGPT
2. Ask: "I need an espresso machine under $500, no plastic parts"
3. Visit Amazon product page
4. See AI-ranked products popup!

---

**Need help?** Check the console logs in Chrome DevTools for debugging info.

**Last Updated:** 2025-01-27

