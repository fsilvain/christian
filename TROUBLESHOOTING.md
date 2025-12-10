# Troubleshooting: "No context yet"

## What This Means

The message "⚠️ No context yet" means:
- ✅ Extension is **running** and **monitoring** ChatGPT
- ❌ But it **hasn't found any messages** yet

## Common Reasons

### 1. You Haven't Sent a Message Yet
- Just **opening ChatGPT** isn't enough
- You need to **actually type and send a message**
- The extension only detects messages you've sent

### 2. ChatGPT UI Changed
- ChatGPT updates their UI frequently
- The selectors might not match the current UI
- We need to update the detection code

### 3. Extension Not Loading on ChatGPT
- Content script might not be injecting
- Check if extension has permission

## How to Fix

### Step 1: Verify Extension is Running

1. **Open ChatGPT:** https://chat.openai.com
2. **Press F12** to open DevTools
3. **Go to Console tab**
4. **Look for:** `[ChatGPT] Content script loaded`

If you see this message → Extension is running ✅
If you DON'T see it → Extension not loading ❌

### Step 2: Send a Message

1. **Type something** in ChatGPT (e.g., "I need a laptop")
2. **Press Enter** to send
3. **Wait 3 seconds**
4. **Check console** for: `[ChatGPT] Extracted messages: X`

### Step 3: Test Detection

In ChatGPT page console (F12), run this:

```javascript
// Test which selectors work
console.log('=== ChatGPT Detection Test ===');
console.log('Method 1 (data-message-author-role):', document.querySelectorAll('[data-message-author-role]').length);
console.log('Method 2 (group.w-full):', document.querySelectorAll('.group.w-full').length);
console.log('Method 3 (text-base):', document.querySelectorAll('.text-base').length);

// Check if messages exist
const messages = document.querySelectorAll('[data-message-author-role]');
if (messages.length > 0) {
  console.log('✅ Found messages!');
  messages.forEach((msg, i) => {
    console.log(`Message ${i+1}:`, msg.getAttribute('data-message-author-role'), msg.textContent.substring(0, 50));
  });
} else {
  console.log('❌ No messages found with standard selectors');
}
```

**Share the results** and I can fix the selectors!

### Step 4: Check Storage

In console, run:

```javascript
chrome.storage.local.get('chatgpt_context', (result) => {
  console.log('Stored context:', result.chatgpt_context);
});
```

This shows what the extension has stored.

## Quick Test

1. Open ChatGPT
2. Type: "I need an espresso machine under $500"
3. Send it
4. Wait 3 seconds
5. Open extension popup
6. Should show context!

If it still doesn't work, **share the console output** from the test above.

