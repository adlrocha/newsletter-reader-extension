# Newsletter Reader - AI Email Summarizer

A Chrome extension that uses local LLMs (via OpenAI-compatible APIs) to summarize emails in Tutanota.

## Features

- 🤖 Works with any OpenAI-compatible API (LMStudio, Ollama, OpenAI, etc.)
- 📧 Extracts and summarizes emails from Tutanota
- 🎨 Clean, modern UI with floating action button
- ⚙️ Configurable API endpoint and parameters
- 🔒 Privacy-focused - works with local LLMs

## Installation

1. **Clone or download this repository**

2. **Create placeholder icons** (or add your own):
   ```bash
   # The extension needs icons in the icons/ directory:
   # - icons/icon16.png
   # - icons/icon48.png
   # - icons/icon128.png
   ```

3. **Load the extension in Chrome**:
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top right)
   - Click "Load unpacked"
   - Select the `newsletter-reader` directory

## Setup

### Using LMStudio (Default)

1. Start LMStudio and load a model
2. Enable the local server (typically runs on `http://localhost:1234`)
3. The extension is pre-configured for LMStudio - just click "Test Connection" in the popup

### Using Ollama

1. Start Ollama: `ollama serve`
2. Pull a model: `ollama pull llama2`
3. Open extension settings and click "Ollama" preset
4. Update the model name if needed
5. Save settings

### Using OpenAI

1. Get an API key from OpenAI
2. Open extension settings and click "OpenAI" preset
3. Enter your API key
4. Save settings

### Custom Endpoint

1. Open extension settings
2. Enter your API endpoint URL
3. Configure API key (if required)
4. Set model name and parameters
5. Save settings

## Usage

1. Open Tutanota and navigate to an email
2. Click the "✨ Summarize" button (bottom right)
3. Wait for the AI to generate a summary
4. View the summary in the popup panel

## Development

### Project Structure

```
newsletter-reader/
├── manifest.json           # Extension configuration
├── background.js          # Service worker (API communication)
├── content.js            # Content script (email extraction)
├── content.css           # UI styles
├── popup.html/js         # Extension popup
├── options.html/js       # Settings page
└── icons/               # Extension icons
```

### Key Components

- **Content Script** (`content.js`): Injected into Tutanota pages to extract email content
- **Background Worker** (`background.js`): Handles API calls to LLM endpoints
- **Popup**: Quick access to test connection and open settings
- **Options Page**: Configure API endpoint and parameters

### API Integration

The extension uses the OpenAI chat completions API format:

```javascript
POST /v1/chat/completions
{
  "model": "model-name",
  "messages": [
    {"role": "system", "content": "system prompt"},
    {"role": "user", "content": "user message"}
  ],
  "temperature": 0.7,
  "max_tokens": 500
}
```

This format is compatible with:
- LMStudio
- Ollama (with `/v1` endpoint)
- OpenAI
- Any other OpenAI-compatible API

## Troubleshooting

### "No email content found"
- Make sure you have an email open in Tutanota
- The content script may need adjustment for Tutanota's DOM structure

### "Connection failed"
- Check that your LLM server is running
- Verify the API endpoint URL in settings
- Test connection using the popup's "Test Connection" button

### CORS errors
- LMStudio/Ollama should allow CORS by default
- For custom endpoints, ensure CORS is properly configured

## Notes

- The content script includes placeholder selectors for Tutanota's DOM. These may need refinement based on the actual structure.
- The extension stores configuration in Chrome's sync storage
- All API calls are made from the background worker to avoid CORS issues

## License

MIT
