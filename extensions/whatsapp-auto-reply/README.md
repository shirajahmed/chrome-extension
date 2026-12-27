# WhatsApp Auto Reply (Extension)

Automatically reply to incoming messages on WhatsApp Web using keyword rules, configurable delays, backend sync, and reply logging.

## Features
- Enable/disable auto-reply toggle in the popup
- Multiple keyword-based (or catch-all) auto-reply rules with configurable delays (`1–3600s`)
- Watches incoming messages on `https://web.whatsapp.com` using a `MutationObserver`
- Syncs rules with `backends/whatsapp-backend` when running (falls back gracefully to local storage when offline)
- Best-effort logging of sent auto-replies to `POST /api/log-message`

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode** (top-right).
3. Click **Load unpacked** and select `extensions/whatsapp-auto-reply`.
4. (Optional) Start the backend for rule sync and reply logging:
   ```bash
   cd backends/whatsapp-backend
   npm install
   npm start
   ```
   See [backends/whatsapp-backend/README.md](../../backends/whatsapp-backend/README.md).
5. Open `https://web.whatsapp.com`, enable auto-reply, and add rules in the popup.

## Configuration & Storage
Uses `chrome.storage.local`:
- `autoReplyEnabled`: Boolean toggle
- `replyMessages`: Cached array of `{ id, keyword, message, delay }`
- `userId`: Auto-generated per-install UUID (`crypto.randomUUID()`)
- `apiUrl` *(optional)*: Custom backend URL (default: `http://localhost:3001`)
- `apiKey` *(optional)*: Sent as `x-api-key` header if your backend sets `API_KEY`

## Important Notes & Security
- Manifest V3 CSP compliant (uses `addEventListener`, no inline `onclick`).
- Uses safe DOM APIs (`createElement` / `textContent`) to prevent XSS.
- WhatsApp Web DOM selectors (`[data-tab="10"]`, `[data-icon="send"]`, `[data-icon="msg-check"]`) may need updating if WhatsApp changes its web UI.
