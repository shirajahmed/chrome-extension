# Quick Clipboard History (Extension)

Save, pin, search, and one-click copy up to 100 text snippets locally in Chrome.

## Features
- Save snippets manually or grab the current clipboard text
- Pin important snippets so they stay at the top
- Instant search filtering
- One-click **Copy** and **Clear Unpinned** actions
- Automatic de-duplication and 100-item cap

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select `extensions/quick-clipboard-history`.

## Configuration & Storage
- Uses `chrome.storage.local` (`clipboardHistory`).
- 100% local — never sends clipboard data to any server.

## Important Notes & Security
- Manifest V3 CSP compliant and uses safe DOM APIs (`createElement` / `textContent`).
- Does not request background `clipboardRead` permission (reads clipboard only when you click **Grab Clipboard**).
