// Options page script

const DEFAULT_CONFIG = {
  apiEndpoint: 'http://localhost:1234/v1/chat/completions',
  apiKey: '',
  model: 'local-model',
  temperature: 0.7,
  maxTokens: 500
};

const PRESETS = {
  lmstudio: {
    apiEndpoint: 'http://localhost:1234/v1/chat/completions',
    apiKey: '',
    model: 'local-model'
  },
  ollama: {
    apiEndpoint: 'http://localhost:11434/v1/chat/completions',
    apiKey: '',
    model: 'llama2'
  },
  openai: {
    apiEndpoint: 'https://api.openai.com/v1/chat/completions',
    apiKey: '',
    model: 'gpt-3.5-turbo'
  }
};

// Load saved settings
async function loadSettings() {
  const result = await chrome.storage.sync.get(['config']);
  const config = result.config || DEFAULT_CONFIG;

  document.getElementById('apiEndpoint').value = config.apiEndpoint;
  document.getElementById('apiKey').value = config.apiKey || '';
  document.getElementById('model').value = config.model;
  document.getElementById('temperature').value = config.temperature;
  document.getElementById('maxTokens').value = config.maxTokens;
}

// Save settings
async function saveSettings(event) {
  event.preventDefault();

  const config = {
    apiEndpoint: document.getElementById('apiEndpoint').value,
    apiKey: document.getElementById('apiKey').value,
    model: document.getElementById('model').value,
    temperature: parseFloat(document.getElementById('temperature').value),
    maxTokens: parseInt(document.getElementById('maxTokens').value)
  };

  await chrome.storage.sync.set({ config });

  showStatus('Settings saved successfully!', 'success');
}

// Reset to defaults
function resetSettings() {
  document.getElementById('apiEndpoint').value = DEFAULT_CONFIG.apiEndpoint;
  document.getElementById('apiKey').value = '';
  document.getElementById('model').value = DEFAULT_CONFIG.model;
  document.getElementById('temperature').value = DEFAULT_CONFIG.temperature;
  document.getElementById('maxTokens').value = DEFAULT_CONFIG.maxTokens;

  showStatus('Settings reset to defaults', 'success');
}

// Apply preset
function applyPreset(presetName) {
  const preset = PRESETS[presetName];
  if (preset) {
    document.getElementById('apiEndpoint').value = preset.apiEndpoint;
    document.getElementById('apiKey').value = preset.apiKey;
    document.getElementById('model').value = preset.model;

    showStatus(`Applied ${presetName} preset`, 'success');
  }
}

// Show status message
function showStatus(message, type) {
  const statusDiv = document.getElementById('status');
  statusDiv.textContent = message;
  statusDiv.className = `status ${type}`;

  setTimeout(() => {
    statusDiv.className = 'status';
  }, 3000);
}

// Event listeners
document.getElementById('settingsForm').addEventListener('submit', saveSettings);
document.getElementById('resetBtn').addEventListener('click', resetSettings);

document.querySelectorAll('.preset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    applyPreset(btn.dataset.preset);
  });
});

// Load settings on page load
loadSettings();
