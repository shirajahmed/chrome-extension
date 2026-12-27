# Screenshot Backend

Express + SQLite backend service for [Screenshot + Notes](../../extensions/screenshot-notes/README.md).

## Features
- Stores captured PNG screenshots on disk (`uploads/`) with metadata in SQLite (`screenshots_data.db`)
- Saves title, URL, notes, tags, and folder name per user
- Lists and deletes screenshots with strict ownership checks
- Exports all saved screenshots and notes for a user as a multi-page PDF via `jsPDF`

## Setup & How to Run
```bash
cd backends/screenshot-backend
npm install
npm start
```
Runs on port `3002` by default (use `npm run dev` with `nodemon` for development).

## Environment Variables (Optional)
- `PORT` — Server port (default: `3002`)
- `API_KEY` — When set, all `/api/*` requests must send matching `x-api-key` header
- `ALLOWED_ORIGINS` — Comma-separated extra CORS origins beyond `chrome-extension://` and `http://localhost:*`

## API Endpoints
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/screenshots/:userId` | List saved screenshots for a user |
| `POST` | `/api/screenshots` | Save base64 PNG data URL + metadata |
| `DELETE` | `/api/screenshots/:id?userId=...` | Delete a user-owned screenshot file and DB row |
| `POST` | `/api/export-pdf/:userId` | Generate and download `screenshots.pdf` |
| `GET` | `/uploads/:filename` | Static image serving for saved PNGs |

## Important Notes & Security
- Strict `data:image/png;base64,` validation with a `10MB` decoded image cap and `15mb` JSON body limit.
- `resolveSafeUploadPath` blocks path traversal when reading or deleting files.
- `DELETE` requires `userId` and verifies `WHERE id = ? AND user_id = ?`.
- Security headers, CORS allowlist, 60 req/min per-IP rate limiting, and parameterized SQLite queries.
- `screenshots_data.db`, `uploads/`, and `node_modules/` are ignored by the root `.gitignore`.
