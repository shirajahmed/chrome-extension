# AI Prompt Saver (Extension)

Save, categorize, tag, search, copy, sync, share, and publish prompts from ChatGPT and Gemini.

## Features
- Floating **Save** button injected on `chat.openai.com` and `gemini.google.com`
- One-click capture of the current prompt into the popup
- Categorization, comma-separated tags, search, category filter, and usage count tracking
- **Cloud Sync** to `backends/prompt-backend`
- **Share** link generation (copies shareable API URL to clipboard)
- **Marketplace** browse & publish support
- Inline status notifications (no browser `alert()` popups)

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode** (top-right).
3. Click **Load unpacked** and select `extensions/ai-prompt-saver`.
4. (Optional) Start the backend for sync, sharing, and marketplace:
   ```bash
   cd backends/prompt-backend
   npm install
   npm start
   ```
   See [backends/prompt-backend/README.md](../../backends/prompt-backend/README.md).

## Configuration & Storage
Uses `chrome.storage.local`:
- `savedPrompts`: Locally saved prompt entries
- `userId`: Auto-generated per-install UUID (`crypto.randomUUID()`)
- `apiUrl` *(optional)*: Custom backend URL (default: `http://localhost:3004`)
- `apiKey` *(optional)*: Sent as `x-api-key` header if your backend sets `API_KEY`

## Important Notes & Security
- Manifest V3 CSP compliant (uses `addEventListener`, no inline `onclick`).
- Uses safe DOM APIs (`createElement` / `textContent`) to prevent XSS.
- Local prompt saving, search, filtering, and copy work offline without the backend.
