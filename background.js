// Background Service Worker - Handles API communication with OpenAI-compatible endpoints

// Import prompts
importScripts('prompts.js');

// Default configuration
const DEFAULT_CONFIG = {
  apiEndpoint: 'http://localhost:1234/v1/chat/completions',
  apiKey: '', // Optional, for endpoints that require authentication
  model: 'local-model', // Default model name
  temperature: 0.7,
  maxTokens: 1000 // Increased for more detailed summaries
};

// Initialize extension on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(['config'], (result) => {
    if (!result.config) {
      chrome.storage.sync.set({ config: DEFAULT_CONFIG });
    }
  });
});

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'summarizeEmail') {
    summarizeEmail(request.emailData)
      .then(summary => sendResponse({ success: true, summary }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  }

  if (request.action === 'testConnection') {
    testAPIConnection()
      .then(result => sendResponse({ success: true, result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

// Summarize email using OpenAI-compatible API
async function summarizeEmail(emailData) {
  const config = await getConfig();

  const userPrompt = buildSummarizationPrompt(emailData);

  const requestBody = {
    model: config.model,
    messages: [
      {
        role: 'system',
        content: SYSTEM_PROMPT
      },
      {
        role: 'user',
        content: userPrompt
      }
    ],
    temperature: config.temperature,
    max_tokens: config.maxTokens
  };

  const headers = {
    'Content-Type': 'application/json'
  };

  // Add API key if configured
  if (config.apiKey) {
    headers['Authorization'] = `Bearer ${config.apiKey}`;
  }

  const response = await fetch(config.apiEndpoint, {
    method: 'POST',
    headers: headers,
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API request failed: ${response.status} - ${errorText}`);
  }

  const data = await response.json();

  if (data.choices && data.choices[0] && data.choices[0].message) {
    return data.choices[0].message.content;
  } else {
    throw new Error('Unexpected API response format');
  }
}

// Test API connection
async function testAPIConnection() {
  const config = await getConfig();

  const headers = {
    'Content-Type': 'application/json'
  };

  if (config.apiKey) {
    headers['Authorization'] = `Bearer ${config.apiKey}`;
  }

  const response = await fetch(config.apiEndpoint, {
    method: 'POST',
    headers: headers,
    body: JSON.stringify({
      model: config.model,
      messages: [{ role: 'user', content: 'Hello' }],
      max_tokens: 10
    })
  });

  if (!response.ok) {
    throw new Error(`Connection failed: ${response.status}`);
  }

  return 'Connection successful';
}

// Get configuration from storage
async function getConfig() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['config'], (result) => {
      resolve(result.config || DEFAULT_CONFIG);
    });
  });
}
