# Setup Scripts

## setup-api-key.js

This script reads your `OPENAI_API_KEY` from the `.env` file at the project root and generates a setup script.

### Usage:

```bash
npm run setup-api-key
```

Or directly:

```bash
node scripts/setup-api-key.js
```

### What it does:

1. Reads `OPENAI_API_KEY` from `.env` file (never displays it)
2. Generates `set-api-key-in-console.js` with instructions
3. Provides manual setup steps

### Security:

- The API key is never logged or displayed
- A setup script is generated that you can run in Chrome console
- Delete `set-api-key-in-console.js` after setup

### Alternative Manual Setup:

1. Open extension popup
2. Click "Open Settings"
3. Paste your API key from `.env`
4. Click "Save API Key"

