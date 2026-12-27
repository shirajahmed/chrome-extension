# Tab Vault (Extension)

Save, search, restore tab sessions, export them as JSON, and close duplicate tabs in one click.

## Features
- Live open tab count badge
- Save all open `http/https` tabs in the current window as a named session
- Search saved sessions by session name, tab title, or URL
- Restore any saved session or delete old ones
- One-click **Remove Duplicates** cleaner
- Export all saved sessions to `tab-vault-sessions.json`

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select `extensions/tab-vault`.

## Configuration & Storage
- Uses `chrome.storage.local` (`tabVaultSessions`).
- No backend or API keys required.

## Important Notes & Security
- Only saves and restores `http://` and `https://` URLs.
- Manifest V3 CSP compliant and uses safe DOM APIs (`createElement` / `textContent`).
