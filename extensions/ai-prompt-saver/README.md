# AI Prompt Saver

Save, categorize, tag, search, and copy prompts from ChatGPT and Gemini.

## Status
- **State:** Local only (backend placeholder)
- **Storage:** `chrome.storage.local` (`savedPrompts`)
- **Backend:** `backends/prompt-backend` (port `3004`, not yet implemented)

## Features
- Floating save button injected on `chat.openai.com` and `gemini.google.com`
- Capture current prompt directly into the extension popup
- Save prompts with title, category, and comma-separated tags
- Search, category filtering, one-click copy, and usage count tracking

## Setup
1. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**.
2. Select `extensions/ai-prompt-saver`.

## Known Issues / TODO
- `popup.js` uses inline `onclick="copyPrompt(...)"` and `onclick="deletePrompt(...)"`, which are blocked by Manifest V3 CSP.
- Cloud sync, share link, and marketplace buttons are mock `alert()` placeholders.
- `backends/prompt-backend` has not been built yet.
