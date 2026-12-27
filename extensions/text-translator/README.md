# Text Selection Translator (Extension)

Highlight text on any webpage to translate it via Gemini AI in a floating tooltip with a one-click **Copy** button.

## Features
- Instant translation on text selection (`mouseup`) on any webpage
- Floating dark tooltip with loading spinner, error state, and **Copy** button
- Supported languages: `Hindi`, `English`, `French`, `Spanish`, `German`, `Japanese`
- Enable/disable toggle in the popup
- Configurable **Backend URL** right in the popup (validated for `https://` or `http://localhost:`)

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode** (top-right).
3. Click **Load unpacked** and select `extensions/text-translator`.
4. (Optional) To run your own backend locally instead of the default Render deployment:
   ```bash
   cd backends/translator-backend
   npm install
   # Create .env with GEMINI_API_KEY=...
   npm start
   ```
   Then set **Backend URL** in the popup to `http://localhost:3000/translate`.
   See [backends/translator-backend/README.md](../../backends/translator-backend/README.md).

## Configuration & Storage
Uses `chrome.storage.sync`:
- `enabled`: Boolean toggle (default: `true`)
- `language`: Target language (default: `Hindi`)
- `backendUrl`: Translation endpoint URL (default: `https://translator-backend-2t90.onrender.com/translate`)

## Important Notes & Security
- Tooltip uses safe DOM APIs (`createElement` / `textContent`) to prevent XSS.
- Spinner `<style>` tag is injected only once per page.
- URL validation blocks insecure non-local `http://` endpoints.
