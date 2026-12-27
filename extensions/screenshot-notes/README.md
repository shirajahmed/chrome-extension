# Screenshot + Notes

Take visible-tab or annotated screenshots, attach notes, tags, and folders, and export saved items as a PDF.

## Status
- **State:** Needs bug fixes
- **Storage:** SQLite via backend (`screenshots_data.db`) + local PNGs in `uploads/`
- **Backend:** `backends/screenshot-backend` (port `3002`)

## Features
- Quick capture via `chrome.tabs.captureVisibleTab`
- Annotation overlay with text highlight and draggable text notes
- Save screenshots with page URL, title, notes, tags, and folder
- Browse and delete saved screenshots
- Export all saved screenshots to PDF via `jsPDF`

## Setup
1. Start the backend:
   ```bash
   cd backends/screenshot-backend
   npm install
   npm start
   ```
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**.
3. Select `extensions/screenshot-notes`.

## Known Issues / TODO
- Syntax error in `popup.js` (`item.image_path.replace(/\/g, '/')` invalid regex literal).
- `html2canvas.min.js` is referenced in `manifest.json` and `background.js` but missing from this folder.
- `background.js` reads `sender.tab.id` when `enableAnnotation` is sent from the popup, where `sender.tab` is `undefined`.
- User ID is hardcoded to `user123`.
