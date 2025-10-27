// Content Script - Extracts email content from Tutanota and manages UI

console.log('Newsletter Reader: Content script loaded!');

// Load markdown renderer
const script = document.createElement('script');
script.src = chrome.runtime.getURL('markdown-renderer.js');
document.head.appendChild(script);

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

// Handle summarize button click
async function handleSummarizeClick() {
  console.log('Newsletter Reader: Summarize button clicked');

  const emailData = extractEmailContent();

  if (!emailData || !emailData.content) {
    showNotification('No email content found. Please open an email first.', 'error');
    return;
  }

  showSummaryPanel('Generating summary...');

  try {
    const response = await chrome.runtime.sendMessage({
      action: 'summarizeEmail',
      emailData: emailData
    });

    if (response.success) {
      showSummaryPanel(response.summary, emailData);
    } else {
      showSummaryPanel(`Error: ${response.error}`, null, true);
    }
  } catch (error) {
    showSummaryPanel(`Error: ${error.message}`, null, true);
  }
}

// Show summary panel
function showSummaryPanel(content, emailData = null, isError = false) {
  // Remove existing panel if present
  const existingPanel = document.getElementById('newsletter-reader-panel');
  if (existingPanel) {
    existingPanel.remove();
  }

  // Create panel
  const summaryPanel = document.createElement('div');
  summaryPanel.id = 'newsletter-reader-panel';
  summaryPanel.className = isError ? 'error' : '';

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

  const summaryText = document.createElement('div');
  summaryText.className = 'summary-text';

  // Render markdown if renderMarkdown function is available
  if (typeof renderMarkdown === 'function' && !isError) {
    summaryText.innerHTML = renderMarkdown(content);
  } else {
    summaryText.textContent = content;
  }

  contentDiv.appendChild(summaryText);

  summaryPanel.appendChild(header);
  summaryPanel.appendChild(contentDiv);

  document.body.appendChild(summaryPanel);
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

