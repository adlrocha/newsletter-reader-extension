# Newsletter Reader - AI Email Insight Extractor

A Chrome extension that uses local LLMs (via OpenAI-compatible APIs) to extract key insights and
interesting points from content-heavy newsletters in Tutanota.

## Features

- 🤖 Works with any OpenAI-compatible API (LMStudio, Ollama, OpenAI, etc.)
- 📧 Extracts and analyzes emails from Tutanota
- 🎯 **Smart extraction**: Identifies key insights, data points, and actionable information
- 📊 **Structured output**: Adaptive format that matches the newsletter's natural organization
- 💡 **Two-phase analysis**: First evaluates structure, then extracts relevant content
- 💬 **Q&A functionality**: Ask questions about email content
- 🎨 Clean, modern UI with floating action button
- ⚙️ Highly configurable (up to 8000 tokens for detailed extractions)
- 🔒 Privacy-focused - works with local LLMs
- 📋 **Markdown support**: Including tables, headers, lists, and formatting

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
4. Set model name and parameters (e.g., `gpt-oss-20b`)
5. Adjust max tokens (up to 8000 for detailed extractions)
6. Modify temperature for desired creativity level
7. Save settings

## Usage

1. Open Tutanota and navigate to an email
2. Click the "✨ Summarize" button (bottom right)
3. Wait for the AI to analyze and extract key insights
4. View the extracted insights in the popup panel
5. **Ask questions**: Use the Q&A input to ask specific questions about the email content

### What Gets Extracted

The extension focuses on extracting:

- **Key insights** and interesting arguments
- **Specific data points, statistics, and metrics** (with actual numbers)
- **Novel ideas** and surprising findings
- **Actionable information** and practical implications
- **Real examples** and case studies
- **Investment and entrepreneurial insights** for decision-making

The output is optimized for investors and entrepreneurs, focusing on conclusions and general trends
rather than generic summaries.

## Development

### Project Structure

```
newsletter-reader/
├── manifest.json           # Extension configuration
├── background.js          # Service worker (API communication)
├── content.js            # Content script (email extraction & UI)
├── content.css           # UI styles (including table styling)
├── markdown-renderer.js   # Markdown to HTML converter
├── popup.html/js         # Extension popup
├── options.html/js       # Settings page
├── prompts.js           # AI prompts for extraction and Q&A
└── icons/               # Extension icons
```

### Key Components

- **Content Script** (`content.js`): Injected into Tutanota pages to extract email content and
  manage UI
- **Background Worker** (`background.js`): Handles API calls to LLM endpoints
- **Markdown Renderer** (`markdown-renderer.js`): Converts markdown to styled HTML (supports tables,
  lists, headers, links)
- **Prompts** (`prompts.js`): Specialized prompts for two-phase extraction and Q&A functionality
- **Popup**: Quick access to test connection and open settings
- **Options Page**: Configure API endpoint and parameters (temperature, max tokens up to 8000)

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
  "max_tokens": 500  // Configurable up to 8000
}
```

This format is compatible with:

- LMStudio
- Ollama (with `/v1` endpoint)
- OpenAI
- Any other OpenAI-compatible API

### AI Processing Approach

The extension uses a **two-phase approach** for better results:

1. **Phase 1 (Internal)**: The AI analyzes the newsletter structure, content type, organization, and
   information density
2. **Phase 2 (Output)**: Based on the analysis, it extracts and presents key insights adapted to the
   content's natural organization

This approach ensures more relevant and comprehensive extraction compared to traditional
summarization.

### Prompt Engineering

The prompts are optimized for:

- **Insight extraction** over generic summarization
- **Specific data points** (numbers, metrics, statistics)
- **Actionable information** for investors and entrepreneurs
- **Concrete examples** over abstract statements
- **Structured output** matching the newsletter's organization

## Troubleshooting

### "No email content found"

- Make sure you have an email open in Tutanota
- The content script may need adjustment for Tutanota's DOM structure

### "Connection failed"

- Check that your LLM server is running
- Verify the API endpoint URL in settings
- Test connection using the popup's "Test Connection" button
- For local models, ensure the server accepts requests from Chrome extensions

### CORS errors

- LMStudio/Ollama should allow CORS by default
- For custom endpoints, ensure CORS is properly configured

### Tables not rendering correctly

- Ensure your newsletter uses standard markdown table format:
  ```
  | Header 1 | Header 2 |
  |----------|----------|
  | Data 1   | Data 2   |
  ```
- Tables are styled automatically with borders and hover effects

### Output is too brief

- Increase the "Max Tokens" setting in options (now supports up to 8000)
- Larger models (like `gpt-oss-20b`) can handle more detailed extractions
- The extension is optimized for comprehensive insight extraction, not brief summaries

## Recommended Models

For best results with detailed newsletter extraction:

- **20B+ parameter models** (e.g., `gpt-oss-20b`, `llama-2-70b`)
- Models with large context windows
- Instruction-tuned models for better following the two-phase approach

Smaller models will work but may provide less detailed extractions.

## Notes

- The extension is optimized for **content-heavy newsletters** with valuable data and insights
- Focuses on **investor and entrepreneur perspectives** (trends, data, actionable insights)
- Uses a **two-phase approach** internally for better content understanding
- Supports **markdown rendering** including tables, lists, headers, bold, italic, and links
- The content script includes placeholder selectors for Tutanota's DOM that may need refinement
- Configuration is stored in Chrome's sync storage
- All API calls are made from the background worker to avoid CORS issues
- **Max tokens increased to 8000** to support comprehensive extractions from long newsletters

## Future Enhancements

Potential improvements:

- Support for additional email clients
- Custom prompt templates
- Export functionality (PDF, markdown)
- Batch processing for multiple emails
- Integration with note-taking tools

## License

MIT
