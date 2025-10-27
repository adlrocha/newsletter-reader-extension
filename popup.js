// Popup script

// Settings button
document.getElementById('settingsBtn').addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

// Test connection button
document.getElementById('testBtn').addEventListener('click', async () => {
  const statusDiv = document.getElementById('status');
  const testBtn = document.getElementById('testBtn');

  testBtn.disabled = true;
  testBtn.textContent = 'Testing...';
  statusDiv.className = 'status';
  statusDiv.textContent = '';

  try {
    const response = await chrome.runtime.sendMessage({
      action: 'testConnection'
    });

    if (response.success) {
      statusDiv.className = 'status success';
      statusDiv.textContent = '✓ Connection successful!';
    } else {
      statusDiv.className = 'status error';
      statusDiv.textContent = `✗ ${response.error}`;
    }
  } catch (error) {
    statusDiv.className = 'status error';
    statusDiv.textContent = `✗ ${error.message}`;
  } finally {
    testBtn.disabled = false;
    testBtn.textContent = 'Test Connection';
  }
});

// Summarize button
document.getElementById('summarizeBtn').addEventListener('click', async () => {
  const statusDiv = document.getElementById('status');
  const summarizeBtn = document.getElementById('summarizeBtn');
  const summaryContainer = document.getElementById('summaryContainer');
  const summaryText = document.getElementById('summaryText');

  // Reset UI
  summaryContainer.classList.remove('show');
  statusDiv.className = 'status loading';
  statusDiv.textContent = '⏳ Extracting email content...';
  summarizeBtn.disabled = true;

  try {
    // Get the active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    // Check if we're on Tutanota/Tuta
    if (!tab.url.includes('tutanota.com') && !tab.url.includes('tuta.com')) {
      throw new Error('Please open a Tutanota email first (Current URL: ' + tab.url + ')');
    }

    console.log('Newsletter Reader: On Tutanota page, URL:', tab.url);

    // Send message to content script to extract email with retry logic
    let emailData = null;
    let retries = 3;

    while (retries > 0 && !emailData) {
      try {
        emailData = await chrome.tabs.sendMessage(tab.id, {
          action: 'extractEmail'
        });

        if (emailData) break;
      } catch (e) {
        console.log('Newsletter Reader: Retry attempt', 4 - retries, 'Error:', e.message);
        retries--;

        if (retries > 0) {
          // Wait a bit before retrying
          await new Promise(resolve => setTimeout(resolve, 500));
        } else {
          throw new Error('Content script not responding. Try refreshing the Tutanota page and reloading the extension.');
        }
      }
    }

    if (!emailData || !emailData.content) {
      throw new Error('No email content found. Please make sure you have an email open.');
    }

    statusDiv.textContent = '🤖 Generating summary...';

    // Send to background for summarization
    const response = await chrome.runtime.sendMessage({
      action: 'summarizeEmail',
      emailData: emailData
    });

    if (response.success) {
      statusDiv.className = 'status success';
      statusDiv.textContent = '✓ Summary generated!';

      // Render markdown to HTML
      summaryText.innerHTML = renderMarkdown(response.summary);
      summaryContainer.classList.add('show');
    } else {
      throw new Error(response.error || 'Failed to generate summary');
    }
  } catch (error) {
    statusDiv.className = 'status error';
    statusDiv.textContent = `✗ ${error.message}`;
    summaryContainer.classList.remove('show');
  } finally {
    summarizeBtn.disabled = false;
  }
});
