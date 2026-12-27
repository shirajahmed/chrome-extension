# Roadmap & Known Issues

All security flaws, broken bugs, and pending integration items have been completed.

## Completed Fixes & Features
- [x] `resume-helper`: Fixed `popup.js` syntax error, replaced `innerHTML` with safe DOM APIs, enforced `userId` ownership on `/api/job-match`, and replaced mocked `/api/grammar-check`, `/api/ai-rewrite`, and `/api/templates` endpoints with real rule-based logic.
- [x] `screenshot-notes`: Fixed `popup.js` regex syntax error, replaced `innerHTML` with safe DOM APIs, fixed `JSON.parse(tags)` crash risk, removed missing `html2canvas.min.js` in favor of `chrome.tabs.captureVisibleTab`, fixed `sender.tab.id` bug, fixed `{ once: true }` highlight listener, removed `<all_urls>` host permission, and enforced `userId` ownership on `DELETE`.
- [x] `ai-prompt-saver`: Replaced inline `onclick` handlers (MV3 CSP) and `innerHTML` with `addEventListener` and safe DOM APIs; built `backends/prompt-backend` (port `3004`) and wired cloud sync, sharing, and marketplace endpoints.
- [x] `whatsapp-auto-reply`: Replaced inline `onclick` handlers (MV3 CSP) and `innerHTML` with `addEventListener` and safe DOM APIs; connected extension to `backends/whatsapp-backend` (port `3001`) for reply sync and message logging with offline local fallback.
- [x] `text-translator`: Replaced `innerHTML` with safe DOM APIs, fixed `<style>` tag leak, made backend URL configurable in the popup (validated for `https://` or `http://localhost:`), and removed redundant `backends/translator-backend/.gitignore`.
- [x] All 5 backends: Security headers, CORS allowlist (`chrome-extension://`, `localhost`, `ALLOWED_ORIGINS`), in-memory rate limiting, input validation & size caps, optional `x-api-key` auth (`API_KEY` env), and parameterized SQLite queries.

## Optional Future Ideas
- Add real user accounts / OAuth login if deploying publicly beyond personal/extension use.
- Optionally integrate an LLM API into `resume-backend` for AI rewrites if you want generative suggestions beyond rule-based improvements.
