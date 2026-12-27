# Text Selection Translator

Translates selected text on any webpage using Gemini AI and displays the result in a floating tooltip with a Copy button.

## Status
- **State:** Working
- **Storage:** `chrome.storage.sync` (`enabled`, `language`)
- **Backend:** `backends/translator-backend` (port `3000`, uses `gemini-2.5-flash-lite`)

## Features
- Translates highlighted text on any webpage on `mouseup`
- Floating dark tooltip with loading spinner, error state, and Copy button
- Configurable target language (default: `Hindi`) and enable/disable toggle in popup

## Setup
1. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**.
2. Select `extensions/text-translator`.
3. To run the backend locally instead of the hosted Render endpoint:
   ```bash
   cd backends/translator-backend
   npm install
   # Add GEMINI_API_KEY=... to .env
   npm start
   ```
   Update the `fetch` URL in `content.js` to `http://localhost:3000/translate` if testing locally.

## Known Issues / TODO
- Backend URL in `content.js` is hardcoded to `https://translator-backend-2t90.onrender.com/translate`.
