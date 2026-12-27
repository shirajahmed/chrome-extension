# Table CSV & JSON Extractor (Extension — Advanced)

Discover every HTML `<table>` on a webpage, preview its structure, and export cleanly to **CSV**, **JSON**, or **Markdown**.

## Why It Matters
Analysts, founders, and ops teams constantly wrestle with broken copy-paste formatting from web tables. This extracts clean, structured data in one click — completely offline.

## Features
- Auto-discovers up to 30 HTML tables per page with row×column dimensions and header previews
- Live Markdown preview right inside the popup
- Export to **CSV**, **JSON**, or **Markdown** file download
- One-click **Copy CSV** or **Copy Markdown**
- **CSV Formula Injection Protection** (prefixes cells starting with `=`, `+`, `-`, `@` with `'`)

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select `extensions/table-csv-extractor`.
4. Open any page with tables and click the extension icon.

## Important Notes & Security
- Minimal permissions: `activeTab` and `scripting`.
- 100% local — no table data leaves your browser.
- Manifest V3 CSP compliant and uses safe DOM APIs.
