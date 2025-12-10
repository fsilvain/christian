# Debugging ChatGPT Detection

## Issue: "No active conversation detected"

This means the extension is running but not finding messages in ChatGPT.

## Quick Fixes

### 1. Check if Extension is Running

1. Open ChatGPT: https://chat.openai.com
2. Press F12 to open DevTools
3. Go to Console tab
4. Look for messages starting with `[ChatGPT]`

You should see:
- `[ChatGPT] Content script loaded`
- `[ChatGPT] Extracted messages: X`
- `[ChatGPT] Context updated: ...`

### 2. If No Console Messages

The content script might not be loading:
1. Go to `chrome://extensions/`
2. Find your extension
3. Click "Reload" button
4. Refresh ChatGPT page

### 3. If Messages Show "0 messages found"

ChatGPT UI might have changed. Try:

1. **Start a new conversation** on ChatGPT
2. **Type a message** and send it
3. **Wait 3 seconds** (extension checks every 3 seconds)
4. Check console again

### 4. Manual Test

Open Chrome DevTools Console on ChatGPT page and run:

```javascript
// Test if we can find messages
const test1 = document.querySelectorAll('[data-message-author-role]');
console.log('Method 1 found:', test1.length);

const test2 = document.querySelectorAll('.group.w-full');
console.log('Method 2 found:', test2.length);

const test3 = document.querySelectorAll('.text-base');
console.log('Method 3 found:', test3.length);
```

This will tell us which selectors work.

### 5. Check Storage

In Chrome DevTools Console, run:

```javascript
chrome.storage.local.get('chatgpt_context', (result) => {
  console.log('Stored context:', result.chatgpt_context);
});
```

## Common Issues

### ChatGPT UI Changed
- ChatGPT updates their UI frequently
- The selectors might need updating
- Check console for which selectors work

### Extension Not Active
- Make sure extension is enabled
- Check it has permission for chat.openai.com
- Reload the extension

### No Conversation Yet
- Extension needs you to actually send a message
- Just opening ChatGPT isn't enough
- Type something and send it

## Next Steps

If still not working:
1. Check console for errors
2. Try the manual tests above
3. Share the console output for debugging

