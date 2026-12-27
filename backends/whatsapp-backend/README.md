# WhatsApp Backend

Express + SQLite backend service for [WhatsApp Auto Reply](../../extensions/whatsapp-auto-reply/README.md).

## Features
- Stores keyword-based auto-reply rules per user in SQLite (`whatsapp_data.db`)
- Logs incoming messages and sent auto-replies in `message_logs`
- Enforces per-user ownership on rule deletion

## Setup & How to Run
```bash
cd backends/whatsapp-backend
npm install
npm start
```
Runs on port `3001` by default (use `npm run dev` with `nodemon` for development).

## Environment Variables (Optional)
- `PORT` — Server port (default: `3001`)
- `API_KEY` — When set, all `/api/*` requests must send matching `x-api-key` header
- `ALLOWED_ORIGINS` — Comma-separated extra CORS origins beyond `chrome-extension://` and `http://localhost:*`

## API Endpoints
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/replies/:userId` | List auto-reply rules for a user |
| `POST` | `/api/replies` | Create a rule (`{ userId, keyword, message, delay }`) |
| `DELETE` | `/api/replies/:id?userId=...` | Delete a user-owned reply rule |
| `POST` | `/api/log-message` | Log a sent auto-reply (`{ userId, contact, message, replySent }`) |

## Important Notes & Security
- Delay is clamped to `1–3600` seconds and all text fields have length caps.
- `DELETE` requires `userId` and verifies `WHERE id = ? AND user_id = ?`.
- Security headers, CORS allowlist, 60 req/min per-IP rate limiting, and parameterized SQLite queries.
- `whatsapp_data.db` and `node_modules/` are ignored by the root `.gitignore`.
