# WhatsApp Auto Reply

Automatically reply to incoming messages on WhatsApp Web using keyword rules and configurable delays.

## Status
- **State:** Local only (backend not connected)
- **Storage:** `chrome.storage.local` (`autoReplyEnabled`, `replyMessages`)
- **Backend:** `backends/whatsapp-backend` (port `3001`, not yet wired)

## Features
- Enable/disable toggle in popup
- Multiple keyword-based auto-reply rules with configurable delay (in seconds)
- Uses a `MutationObserver` on `web.whatsapp.com` to detect incoming messages

## Setup
1. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**.
2. Select `extensions/whatsapp-auto-reply`.
3. Open `https://web.whatsapp.com` and configure rules in the popup.

## Known Issues / TODO
- `popup.js` uses inline `onclick="removeMessage(...)"`, which is blocked by Manifest V3 CSP.
- Not yet connected to `backends/whatsapp-backend` for cloud sync or message logging.
- WhatsApp Web DOM selectors (`[data-tab="10"]`, `[data-icon="send"]`) can break when WhatsApp updates its UI.
