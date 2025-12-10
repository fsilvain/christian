#!/usr/bin/env node
/**
 * Setup Script - Reads .env and sets API key in Chrome extension storage
 * 
 * This script:
 * 1. Reads OPENAI_API_KEY from .env file at project root
 * 2. Sets it in Chrome extension storage (via Chrome's native messaging or manual instructions)
 * 
 * IMPORTANT: Never logs or displays the API key
 */

const fs = require('fs');
const path = require('path');

// Path to .env file (project root)
const envPath = path.join(__dirname, '..', '..', '.env');
const extensionId = process.argv[2]; // Optional: extension ID if needed

function readEnvFile() {
  try {
    if (!fs.existsSync(envPath)) {
      console.error('❌ .env file not found at:', envPath);
      console.log('\nPlease create a .env file with:');
      console.log('OPENAI_API_KEY=sk-your-key-here');
      process.exit(1);
    }

    const envContent = fs.readFileSync(envPath, 'utf8');
    const lines = envContent.split('\n');
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('OPENAI_API_KEY=')) {
        const apiKey = trimmed.substring('OPENAI_API_KEY='.length).trim();
        if (apiKey && apiKey.startsWith('sk-')) {
          return apiKey;
        }
      }
    }
    
    console.error('❌ OPENAI_API_KEY not found in .env file');
    console.log('\nPlease add to .env:');
    console.log('OPENAI_API_KEY=sk-your-key-here');
    process.exit(1);
  } catch (error) {
    console.error('❌ Error reading .env file:', error.message);
    process.exit(1);
  }
}

function generateSetupInstructions(apiKey) {
  // Generate a script that can be run in Chrome console to set the API key
  // This way the key never appears in our chat context
  
  const setupScript = `
// Run this in Chrome DevTools Console on chrome://extensions page
// Or run in extension's background page console

(async () => {
  const apiKey = '${apiKey}';
  await chrome.storage.local.set({ apiKey });
  console.log('✅ API key set successfully!');
  console.log('Key starts with:', apiKey.substring(0, 7) + '...');
})();
  `.trim();

  const scriptPath = path.join(__dirname, '..', 'set-api-key-in-console.js');
  fs.writeFileSync(scriptPath, setupScript);
  
  console.log('✅ Setup script generated!');
  console.log('\n📋 To set the API key:');
  console.log('1. Load the extension in Chrome');
  console.log('2. Go to chrome://extensions/');
  console.log('3. Find your extension and click "Inspect views: service worker"');
  console.log('4. Go to Console tab');
  console.log('5. Copy and paste the contents of: set-api-key-in-console.js');
  console.log('\nOr manually:');
  console.log('1. Open extension popup');
  console.log('2. Click "Open Settings"');
  console.log('3. Paste your API key');
  console.log('4. Click "Save API Key"');
  console.log('\n⚠️  The API key is stored in: set-api-key-in-console.js');
  console.log('⚠️  Delete this file after setup for security!');
}

// Main execution
const apiKey = readEnvFile();
generateSetupInstructions(apiKey);

