# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Newsletter Reader is a Chrome extension (Manifest V3) that summarizes emails in Tutanota using local LLMs via OpenAI-compatible APIs. It works with LMStudio, Ollama, OpenAI, or any OpenAI-compatible endpoint.

## Development Commands

### Loading the Extension
1. Navigate to `chrome://extensions/` in Chrome
2. Enable "Developer mode"
3. Click "Load unpacked" and select this directory

### Creating Icons (First Time Setup)
```bash
# Option 1: Using ImageMagick
./create-icons.sh

# Option 2: Manually create 16x16, 48x48, 128x128 PNG files in icons/
```

### Testing
- Load extension in Chrome
- Navigate to Tutanota (https://mail.tutanota.com or https://app.tutanota.com)
- Open any email
- Click the "✨ Summarize" button (bottom right)

## Architecture

### Chrome Extension Structure (Manifest V3)

**Core Components:**

1. **Content Script** (`content.js`, `content.css`)
   - Injected into Tutanota pages
   - Extracts email content from DOM
   - Renders UI (floating button + summary panel)
   - Communicates with background worker via `chrome.runtime.sendMessage()`

2. **Background Service Worker** (`background.js`)
   - Handles all API communication with LLM endpoints
   - Manages extension configuration (stored in `chrome.storage.sync`)
   - Processes summarization requests from content script
   - No direct DOM access (service worker context)

3. **Popup** (`popup.html`, `popup.js`)
   - Quick access interface (click extension icon)
   - Test API connection
   - Link to settings page

4. **Options Page** (`options.html`, `options.js`)
   - Configure API endpoint, key, model, temperature, max_tokens
   - Presets for LMStudio, Ollama, OpenAI
   - Settings stored in `chrome.storage.sync`

### Data Flow

```
Tutanota Email → Content Script → Background Worker → LLM API
                      ↓                    ↓
                  Extract Email      OpenAI-compatible
                   Content              Request
                      ↓                    ↓
                Display Summary ← Parse Response
```

### API Integration

Uses OpenAI Chat Completions API format:
```javascript
POST {apiEndpoint}
{
  "model": "{model}",
  "messages": [
    {"role": "system", "content": "..."},
    {"role": "user", "content": "..."}
  ],
  "temperature": 0.7,
  "max_tokens": 500
}
```

Compatible with: LMStudio, Ollama (`/v1` endpoint), OpenAI, and other OpenAI-compatible APIs.

### Key Technical Decisions

1. **Manifest V3**: Uses service worker instead of background page (required for new extensions)
2. **Message Passing**: Content script cannot make external API calls directly due to CORS; background worker handles all API requests
3. **Storage**: Uses `chrome.storage.sync` for settings (syncs across user's Chrome instances)
4. **Tutanota DOM**: Content script uses generic selectors that may need refinement based on actual Tutanota structure

## Important Files

- `manifest.json` - Extension configuration, permissions, content script matches
- `background.js` - All LLM API communication logic
- `content.js` - Email extraction and UI rendering
- `options.js` - Settings persistence and preset management

## Tutanota Integration Notes

The content script (`content.js`) extracts email content using these selectors (based on actual Tutanota DOM structure):

**Subject Extraction:**
- Primary: `h1 a` - Tutanota displays subject in h1 with link
- Subtitle: `h3[dir="auto"]` - Optional description/subtitle
- Fallback: `h1` without link

**Sender Extraction:**
- Primary: `a[href*="@"]` - Links containing @ symbol (e.g., @username)
- Fallback: `[class*="sender"]`, `[class*="from"]`

**Body Content Extraction:**
- Primary: `#mail-body` → `shadowRoot` → `#shadow-mail-body` (Shadow DOM)
- Fallback 1: `#mail-body` direct access
- Fallback 2: `[data-testid="mailBody_label"]`
- Fallback 3: Generic patterns `[class*="mail-body"]`, `article`, `[role="article"]`
- Final: `main` element content (limited)

**Content Processing:**
- Removes excessive whitespace
- Limits to 8000 characters max
- Logs extraction results to console for debugging

See `content.js:57-165` for the full implementation.

## Configuration

Default settings (see `background.js`):
- API Endpoint: `http://localhost:1234/v1/chat/completions` (LMStudio)
- Model: `local-model`
- Temperature: `0.7`
- Max Tokens: `500`

Users can modify via options page or use presets for common endpoints.

## Extension Permissions

- `storage` - Save user settings
- `activeTab` - Access currently active Tutanota tab
- Host permissions for `https://mail.tutanota.com/*` and `https://app.tutanota.com/*`

No permissions for external API calls needed (background worker can make any requests).
