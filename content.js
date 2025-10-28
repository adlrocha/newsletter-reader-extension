// Content Script - Extracts email content from Tutanota and manages UI

console.log('Newsletter Reader: Content script loaded!');

// Load markdown renderer
const script = document.createElement('script');
script.src = chrome.runtime.getURL('markdown-renderer.js');
document.head.appendChild(script);

// Setup streaming connection
let streamingPort = null;
let currentStreamingElement = null;
let streamingBuffer = '';

function initStreamingConnection() {
  if (streamingPort) {
    streamingPort.disconnect();
  }

  streamingPort = chrome.runtime.connect({ name: 'streaming' });

  streamingPort.onMessage.addListener((message) => {
    if (message.type === 'summary') {
      handleSummaryStream(message);
    } else if (message.type === 'answer') {
      handleAnswerStream(message);
    }
  });
}

// Initialize streaming on load
initStreamingConnection();

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Newsletter Reader: Received message:', request);

  if (request.action === 'extractEmail') {
    console.log('Newsletter Reader: Extracting email...');
    const emailData = extractEmailContent();
    console.log('Newsletter Reader: Extracted data:', emailData);
    sendResponse(emailData);
    return true;
  }
});

// Initialize when page loads
function initialize() {
  console.log('Newsletter Reader: Initializing floating button...');
  console.log('Newsletter Reader: Current URL:', window.location.href);

  // Wait for Tutanota to fully load
  setTimeout(() => {
    createFloatingButton();

    const button = document.getElementById('newsletter-reader-btn');
    if (button) {
      console.log('Newsletter Reader: Floating button created successfully!');
    } else {
      console.error('Newsletter Reader: Failed to create floating button!');
    }
  }, 2000);
}

// Create floating button to trigger summarization
function createFloatingButton() {
  // Remove existing button if any
  const existingButton = document.getElementById('newsletter-reader-btn');
  if (existingButton) {
    existingButton.remove();
  }

  const button = document.createElement('button');
  button.id = 'newsletter-reader-btn';
  button.innerHTML = '✨ Summarize';
  button.title = 'Summarize this email with AI';

  // Add inline styles to ensure visibility
  button.style.cssText = `
    position: fixed !important;
    bottom: 20px !important;
    right: 20px !important;
    z-index: 999999 !important;
    padding: 12px 20px !important;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
    color: white !important;
    border: none !important;
    border-radius: 25px !important;
    font-size: 14px !important;
    font-weight: 600 !important;
    cursor: pointer !important;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15) !important;
    display: block !important;
    visibility: visible !important;
    opacity: 1 !important;
  `;

  button.addEventListener('click', handleSummarizeClick);

  document.body.appendChild(button);
  console.log('Newsletter Reader: Floating button added to page');
}

// Handle summary stream
function handleSummaryStream(message) {
  if (!message.done) {
    // Accumulate tokens
    streamingBuffer += message.token;

    // Update the streaming element
    if (currentStreamingElement) {
      if (typeof renderMarkdown === 'function') {
        currentStreamingElement.innerHTML = renderMarkdown(streamingBuffer);
      } else {
        currentStreamingElement.textContent = streamingBuffer;
      }

      // Add blinking cursor
      const cursor = currentStreamingElement.querySelector('.streaming-cursor');
      if (!cursor) {
        const cursorSpan = document.createElement('span');
        cursorSpan.className = 'streaming-cursor';
        cursorSpan.textContent = '▊';
        currentStreamingElement.appendChild(cursorSpan);
      }

      // Update max-height for growing content
      const section = currentStreamingElement.closest('.collapsible-section');
      if (section && !section.classList.contains('collapsed')) {
        currentStreamingElement.style.maxHeight = currentStreamingElement.scrollHeight + 'px';
      }
    }
  } else {
    // Streaming complete - remove cursor
    if (currentStreamingElement) {
      const cursor = currentStreamingElement.querySelector('.streaming-cursor');
      if (cursor) {
        cursor.remove();
      }

      // Final max-height update
      const section = currentStreamingElement.closest('.collapsible-section');
      if (section && !section.classList.contains('collapsed')) {
        currentStreamingElement.style.maxHeight = currentStreamingElement.scrollHeight + 'px';
      }
    }
    streamingBuffer = '';
    currentStreamingElement = null;
  }
}

// Handle answer stream
function handleAnswerStream(message) {
  if (!message.done) {
    // Find the current answer element (last qa-answer message)
    const conversation = document.getElementById('qa-conversation');
    if (conversation) {
      const answers = conversation.querySelectorAll('.qa-answer');
      const lastAnswer = answers[answers.length - 1];

      if (lastAnswer) {
        const textDiv = lastAnswer.querySelector('.qa-message-text');
        if (textDiv) {
          streamingBuffer += message.token;

          if (typeof renderMarkdown === 'function') {
            textDiv.innerHTML = renderMarkdown(streamingBuffer);
          } else {
            textDiv.textContent = streamingBuffer;
          }

          // Add blinking cursor
          const cursor = textDiv.querySelector('.streaming-cursor');
          if (!cursor) {
            const cursorSpan = document.createElement('span');
            cursorSpan.className = 'streaming-cursor';
            cursorSpan.textContent = '▊';
            textDiv.appendChild(cursorSpan);
          }

          // Scroll to bottom
          conversation.scrollTop = conversation.scrollHeight;

          // Update max-height for growing content
          const qaSection = conversation.closest('.collapsible-content');
          const section = conversation.closest('.collapsible-section');
          if (qaSection && section && !section.classList.contains('collapsed')) {
            qaSection.style.maxHeight = qaSection.scrollHeight + 'px';
          }
        }
      }
    }
  } else {
    // Streaming complete - remove cursor
    const conversation = document.getElementById('qa-conversation');
    if (conversation) {
      const cursor = conversation.querySelector('.streaming-cursor');
      if (cursor) {
        cursor.remove();
      }

      // Final max-height update
      const qaSection = conversation.closest('.collapsible-content');
      const section = conversation.closest('.collapsible-section');
      if (qaSection && section && !section.classList.contains('collapsed')) {
        qaSection.style.maxHeight = qaSection.scrollHeight + 'px';
      }
    }
    streamingBuffer = '';
  }
}

// Handle summarize button click
async function handleSummarizeClick() {
  console.log('Newsletter Reader: Summarize button clicked');

  const emailData = extractEmailContent();

  if (!emailData || !emailData.content) {
    showNotification('No email content found. Please open an email first.', 'error');
    return;
  }

  // Show panel with loading indicator
  showSummaryPanel('', emailData, false, true);

  // Setup streaming element
  const summaryText = document.querySelector('.summary-text');
  if (summaryText) {
    currentStreamingElement = summaryText;
    streamingBuffer = '';
    summaryText.innerHTML = '<span class="streaming-cursor">▊</span>';
  }

  try {
    const response = await chrome.runtime.sendMessage({
      action: 'summarizeEmail',
      emailData: emailData
    });

    if (!response.success) {
      showSummaryPanel(`Error: ${response.error}`, null, true);
    }
  } catch (error) {
    showSummaryPanel(`Error: ${error.message}`, null, true);
  }
}

// Show summary panel
function showSummaryPanel(content, emailData = null, isError = false, isStreaming = false) {
  // Remove existing panel if present
  const existingPanel = document.getElementById('newsletter-reader-panel');
  if (existingPanel) {
    existingPanel.remove();
  }

  // Create panel
  const summaryPanel = document.createElement('div');
  summaryPanel.id = 'newsletter-reader-panel';
  summaryPanel.className = isError ? 'error' : '';

  // Store email data on panel for Q&A
  if (emailData) {
    summaryPanel.dataset.emailData = JSON.stringify(emailData);
  }

  // Prevent Tutanota keyboard shortcuts from interfering with the entire panel
  summaryPanel.addEventListener('keydown', (e) => {
    e.stopPropagation();
  });

  summaryPanel.addEventListener('keyup', (e) => {
    e.stopPropagation();
  });

  summaryPanel.addEventListener('keypress', (e) => {
    e.stopPropagation();
  });

  // Header
  const header = document.createElement('div');
  header.className = 'panel-header';

  const title = document.createElement('h3');
  title.textContent = isError ? 'Error' : 'Email Summary';

  const closeBtn = document.createElement('button');
  closeBtn.innerHTML = '×';
  closeBtn.className = 'close-btn';
  closeBtn.onclick = () => summaryPanel.remove();

  header.appendChild(title);
  header.appendChild(closeBtn);

  // Content
  const contentDiv = document.createElement('div');
  contentDiv.className = 'panel-content';

  if (emailData && !isError) {
    const metadata = document.createElement('div');
    metadata.className = 'email-metadata';
    metadata.innerHTML = `
      <div><strong>From:</strong> ${emailData.sender || 'Unknown'}</div>
      <div><strong>Subject:</strong> ${emailData.subject || 'No subject'}</div>
    `;
    contentDiv.appendChild(metadata);

    const divider = document.createElement('hr');
    contentDiv.appendChild(divider);
  }

  // Summary section with collapse
  const summarySection = document.createElement('div');
  summarySection.className = 'collapsible-section';

  const summaryHeader = document.createElement('div');
  summaryHeader.className = 'collapsible-header';
  summaryHeader.innerHTML = '<span class="collapse-icon">▼</span><strong>Summary</strong>';
  summaryHeader.onclick = () => toggleCollapse(summaryHeader);

  const summaryText = document.createElement('div');
  summaryText.className = 'summary-text collapsible-content';

  // Render markdown if renderMarkdown function is available
  if (isStreaming) {
    summaryText.innerHTML = '<span class="streaming-cursor">▊</span>';
  } else if (typeof renderMarkdown === 'function' && !isError) {
    summaryText.innerHTML = renderMarkdown(content);
  } else {
    summaryText.textContent = content;
  }

  summarySection.appendChild(summaryHeader);
  summarySection.appendChild(summaryText);
  contentDiv.appendChild(summarySection);

  // Set initial max-height for smooth transitions
  setTimeout(() => {
    summaryText.style.maxHeight = summaryText.scrollHeight + 'px';
  }, 0);

  // Add Q&A section if we have email data and no error
  if (emailData && !isError) {
    const qaSection = createQASection();
    contentDiv.appendChild(qaSection);
  }

  summaryPanel.appendChild(header);
  summaryPanel.appendChild(contentDiv);

  document.body.appendChild(summaryPanel);
}

// Toggle collapse state
function toggleCollapse(header) {
  const section = header.parentElement;
  const content = section.querySelector('.collapsible-content');
  const icon = header.querySelector('.collapse-icon');

  if (section.classList.contains('collapsed')) {
    section.classList.remove('collapsed');
    content.style.maxHeight = content.scrollHeight + 'px';
    icon.textContent = '▼';
  } else {
    section.classList.add('collapsed');
    content.style.maxHeight = '0';
    icon.textContent = '▶';
  }
}

// Create Q&A section
function createQASection() {
  const qaOuterSection = document.createElement('div');
  qaOuterSection.className = 'collapsible-section';

  // Divider
  const divider = document.createElement('hr');
  qaOuterSection.appendChild(divider);

  // Q&A Header (collapsible)
  const qaHeader = document.createElement('div');
  qaHeader.className = 'collapsible-header';
  qaHeader.innerHTML = '<span class="collapse-icon">▼</span><strong>💬 Ask Questions</strong>';
  qaHeader.onclick = () => toggleCollapse(qaHeader);
  qaOuterSection.appendChild(qaHeader);

  // Q&A Content (collapsible)
  const qaSection = document.createElement('div');
  qaSection.className = 'qa-section collapsible-content';

  // Conversation history
  const conversationDiv = document.createElement('div');
  conversationDiv.className = 'qa-conversation';
  conversationDiv.id = 'qa-conversation';
  qaSection.appendChild(conversationDiv);

  // Input section
  const inputSection = document.createElement('div');
  inputSection.className = 'qa-input-section';

  const inputField = document.createElement('input');
  inputField.type = 'text';
  inputField.className = 'qa-input';
  inputField.placeholder = 'Ask a question about this email...';
  inputField.id = 'qa-input';

  const askButton = document.createElement('button');
  askButton.className = 'qa-ask-btn';
  askButton.textContent = 'Ask';
  askButton.onclick = handleAskQuestion;

  // Prevent Tutanota keyboard shortcuts from interfering with input
  inputField.addEventListener('keydown', (e) => {
    e.stopPropagation();
  });

  inputField.addEventListener('keyup', (e) => {
    e.stopPropagation();
  });

  // Allow Enter key to submit
  inputField.addEventListener('keypress', (e) => {
    e.stopPropagation(); // Prevent Tutanota from capturing this event
    if (e.key === 'Enter' && inputField.value.trim()) {
      handleAskQuestion();
    }
  });

  inputSection.appendChild(inputField);
  inputSection.appendChild(askButton);
  qaSection.appendChild(inputSection);

  qaOuterSection.appendChild(qaSection);

  // Set initial max-height for smooth transitions
  setTimeout(() => {
    qaSection.style.maxHeight = qaSection.scrollHeight + 'px';
  }, 0);

  return qaOuterSection;
}

// Handle asking a question
async function handleAskQuestion() {
  const inputField = document.getElementById('qa-input');
  const question = inputField.value.trim();

  if (!question) {
    return;
  }

  // Get email data from panel
  const panel = document.getElementById('newsletter-reader-panel');
  const emailData = JSON.parse(panel.dataset.emailData);

  // Clear input
  inputField.value = '';

  // Add question to conversation
  addMessageToConversation('question', question);

  // Add streaming answer placeholder
  addMessageToConversation('answer', '');
  streamingBuffer = '';

  try {
    const response = await chrome.runtime.sendMessage({
      action: 'askQuestion',
      question: question,
      emailData: emailData
    });

    if (!response.success) {
      // Replace last answer with error
      const conversation = document.getElementById('qa-conversation');
      const answers = conversation.querySelectorAll('.qa-answer');
      const lastAnswer = answers[answers.length - 1];
      if (lastAnswer) {
        lastAnswer.remove();
      }
      addMessageToConversation('answer', `Error: ${response.error}`, true);
    }
  } catch (error) {
    // Replace last answer with error
    const conversation = document.getElementById('qa-conversation');
    const answers = conversation.querySelectorAll('.qa-answer');
    const lastAnswer = answers[answers.length - 1];
    if (lastAnswer) {
      lastAnswer.remove();
    }
    addMessageToConversation('answer', `Error: ${error.message}`, true);
  }
}

// Add message to conversation
function addMessageToConversation(type, content, isError = false) {
  const conversationDiv = document.getElementById('qa-conversation');

  const messageDiv = document.createElement('div');
  messageDiv.className = `qa-message qa-${type}`;
  if (isError) {
    messageDiv.classList.add('qa-error');
  }

  // Generate unique ID for this message
  const messageId = `qa-msg-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  messageDiv.id = messageId;

  const label = document.createElement('div');
  label.className = 'qa-message-label';
  label.textContent = type === 'question' ? 'Q:' : 'A:';

  const text = document.createElement('div');
  text.className = 'qa-message-text';

  // Render markdown for answers if available
  if (type === 'answer' && typeof renderMarkdown === 'function' && !isError) {
    text.innerHTML = renderMarkdown(content);
  } else {
    text.textContent = content;
  }

  messageDiv.appendChild(label);
  messageDiv.appendChild(text);

  conversationDiv.appendChild(messageDiv);

  // Scroll to bottom
  conversationDiv.scrollTop = conversationDiv.scrollHeight;

  return messageId;
}

// Remove message from conversation
function removeMessageFromConversation(messageId) {
  const message = document.getElementById(messageId);
  if (message) {
    message.remove();
  }
}

// Show notification
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `newsletter-reader-notification ${type}`;
  notification.textContent = message;

  document.body.appendChild(notification);

  setTimeout(() => notification.remove(), 3000);
}

// Initialize on page load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}


// Extract email content from Tutanota DOM
function extractEmailContent() {
  try {
    // Extract email subject from h1 tag
    // Tutanota displays subject in an h1 with a link inside
    let subject = '';
    const h1Element = document.querySelector('h1 a');
    if (h1Element) {
      subject = h1Element.textContent.trim();
    } else {
      // Fallback: try to find h1 without link
      const h1Fallback = document.querySelector('h1');
      subject = h1Fallback ? h1Fallback.textContent.trim() : '';
    }

    // Extract subtitle/description from h3 (optional, can be appended to subject)
    const h3Element = document.querySelector('h3[dir="auto"]');
    const subtitle = h3Element ? h3Element.textContent.trim() : '';

    // Combine subject and subtitle if both exist
    if (subject && subtitle) {
      subject = `${subject} - ${subtitle}`;
    } else if (!subject && subtitle) {
      subject = subtitle;
    }

    // Extract sender information
    // Look for sender name in the metadata section
    let sender = '';
    const senderLink = document.querySelector('a[href*="@"]');
    if (senderLink) {
      sender = senderLink.textContent.trim();
    } else {
      // Fallback: look for common sender patterns
      const senderElement = document.querySelector('[class*="sender"]') ||
                           document.querySelector('[class*="from"]');
      sender = senderElement ? senderElement.textContent.trim() : '';
    }

    // Extract email body content
    // Tutanota uses #mail-body container with shadow DOM
    let content = '';

    // First, try to access shadow DOM content
    const mailBodyContainer = document.querySelector('#mail-body');
    if (mailBodyContainer && mailBodyContainer.shadowRoot) {
      const shadowContent = mailBodyContainer.shadowRoot.querySelector('#shadow-mail-body');
      if (shadowContent) {
        content = shadowContent.innerText || shadowContent.textContent || '';
      }
    }

    // Fallback 1: Try direct #mail-body access (if shadow DOM is open)
    if (!content) {
      const mailBody = document.querySelector('#mail-body');
      if (mailBody) {
        content = mailBody.innerText || mailBody.textContent || '';
      }
    }

    // Fallback 2: Look for data-testid="mailBody_label"
    if (!content) {
      const testIdBody = document.querySelector('[data-testid="mailBody_label"]');
      if (testIdBody) {
        content = testIdBody.innerText || testIdBody.textContent || '';
      }
    }

    // Fallback 3: Try generic selectors
    if (!content) {
      const bodyElement = document.querySelector('[class*="mail-body"]') ||
                         document.querySelector('[class*="mailBody"]') ||
                         document.querySelector('article') ||
                         document.querySelector('[role="article"]');
      if (bodyElement) {
        content = bodyElement.innerText || bodyElement.textContent || '';
      }
    }

    // Final fallback: get visible content from main area (limited)
    if (!content) {
      const mainContent = document.querySelector('main') || document.body;
      content = mainContent.innerText.slice(0, 5000);
    }

    // Clean up the content - remove excessive whitespace
    content = content.trim().replace(/\n{3,}/g, '\n\n');

    // Limit content length to avoid overwhelming the LLM
    const maxLength = 8000;
    if (content.length > maxLength) {
      content = content.substring(0, maxLength) + '...\n\n[Content truncated for summarization]';
    }

    console.log('Newsletter Reader: Extracted email data', {
      subjectLength: subject.length,
      senderLength: sender.length,
      contentLength: content.length
    });

    return {
      subject,
      sender,
      content: content
    };
  } catch (error) {
    console.error('Newsletter Reader: Error extracting email content:', error);
    return null;
  }
}

