# Roadmap & Known Issues

Tracked bugs and improvements discovered during the codebase audit.

## Bugs to Fix

### `resume-helper`
- [ ] Syntax error in `extensions/resume-helper/popup.js` (raw newline inside double-quoted `prompt(...)` string).
- [ ] Replace mocked `/api/grammar-check`, `/api/ai-rewrite`, and `/api/templates` endpoints with real implementations.

### `screenshot-notes`
- [ ] Syntax error in `extensions/screenshot-notes/popup.js` (`item.image_path.replace(/\/g, '/')` invalid regex literal).
- [ ] Add missing `html2canvas.min.js` referenced by `manifest.json` and `background.js`.
- [ ] Fix `sender.tab.id` being `undefined` in `background.js` when `enableAnnotation` is triggered from the popup (query active tab instead).

### `whatsapp-auto-reply`
- [ ] Replace inline `onclick="removeMessage(...)"` in `popup.js` with `addEventListener` (blocked by MV3 CSP).
- [ ] Connect extension to `backends/whatsapp-backend` (port `3001`) for cloud sync and message logs.

### `ai-prompt-saver`
- [ ] Replace inline `onclick="copyPrompt(...)"` and `onclick="deletePrompt(...)"` in `popup.js` with `addEventListener` (blocked by MV3 CSP).
- [ ] Build `backends/prompt-backend` (port `3004`) to replace mock `alert()` placeholders for cloud sync, sharing, and marketplace.

### `text-translator`
- [ ] Make backend URL configurable (currently hardcoded to Render deployment URL in `content.js`).
