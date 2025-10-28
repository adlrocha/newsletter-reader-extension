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

// Store active streaming ports
const streamingPorts = new Map();

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'summarizeEmail') {
    summarizeEmailStreaming(request.emailData, sender.tab.id)
      .then(summary => sendResponse({ success: true, summary }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  }

  if (request.action === 'askQuestion') {
    answerQuestionStreaming(request.question, request.emailData, sender.tab.id)
      .then(answer => sendResponse({ success: true, answer }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.action === 'testConnection') {
    testAPIConnection()
      .then(result => sendResponse({ success: true, result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

// Listen for long-lived connections for streaming
chrome.runtime.onConnect.addListener((port) => {
  if (port.name === 'streaming') {
    const tabId = port.sender.tab.id;
    streamingPorts.set(tabId, port);

    port.onDisconnect.addListener(() => {
      streamingPorts.delete(tabId);
    });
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

// Answer a question about the email
async function answerQuestion(question, emailData) {
  const config = await getConfig();

  const userPrompt = buildQuestionPrompt(question, emailData);

  const requestBody = {
    model: config.model,
    messages: [
      {
        role: 'system',
        content: QA_SYSTEM_PROMPT
      },
      {
        role: 'user',
        content: userPrompt
      }
    ],
    temperature: config.temperature,
    max_tokens: 500 // Shorter responses for Q&A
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

// Summarize email with streaming support
async function summarizeEmailStreaming(emailData, tabId) {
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
    max_tokens: config.maxTokens,
    stream: true // Enable streaming
  };

  const headers = {
    'Content-Type': 'application/json'
  };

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

  return streamResponse(response, tabId, 'summary');
}

// Answer question with streaming support
async function answerQuestionStreaming(question, emailData, tabId) {
  const config = await getConfig();
  const userPrompt = buildQuestionPrompt(question, emailData);

  const requestBody = {
    model: config.model,
    messages: [
      {
        role: 'system',
        content: QA_SYSTEM_PROMPT
      },
      {
        role: 'user',
        content: userPrompt
      }
    ],
    temperature: config.temperature,
    max_tokens: 500,
    stream: true // Enable streaming
  };

  const headers = {
    'Content-Type': 'application/json'
  };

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

  return streamResponse(response, tabId, 'answer');
}

// Process streaming response
async function streamResponse(response, tabId, type) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullContent = '';

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n').filter(line => line.trim() !== '');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);

          if (data === '[DONE]') {
            continue;
          }

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;

            if (content) {
              fullContent += content;

              // Send token to content script
              const port = streamingPorts.get(tabId);
              if (port) {
                port.postMessage({
                  type: type,
                  token: content,
                  done: false
                });
              }
            }
          } catch (e) {
            console.error('Error parsing streaming response:', e);
          }
        }
      }
    }

    // Send completion message
    const port = streamingPorts.get(tabId);
    if (port) {
      port.postMessage({
        type: type,
        done: true
      });
    }

    return fullContent;
  } catch (error) {
    console.error('Streaming error:', error);
    throw error;
  }
}
