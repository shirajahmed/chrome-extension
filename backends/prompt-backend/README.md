# Prompt Backend

Express + SQLite backend service for [AI Prompt Saver](../../extensions/ai-prompt-saver/README.md).

## Features
- Persists user prompts in SQLite (`prompts_data.db`)
- Batch upsert sync from the extension popup
- Publish prompts to and browse a public marketplace
- Generate and resolve shareable collection tokens (`/api/share/:token`)

## Setup & How to Run
```bash
cd backends/prompt-backend
npm install
npm start
```
Runs on port `3004` by default (use `npm run dev` with `nodemon` for development).

## Environment Variables (Optional)
- `PORT` — Server port (default: `3004`)
- `API_KEY` — When set, all `/api/*` requests must send matching `x-api-key` header
- `ALLOWED_ORIGINS` — Comma-separated extra CORS origins beyond `chrome-extension://` and `http://localhost:*`

## API Endpoints
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/prompts/:userId` | List saved prompts for a user |
| `POST` | `/api/prompts/sync` | Upsert an array of prompts (`{ userId, prompts }`) |
| `POST` | `/api/prompts/publish` | Publish a prompt to the public marketplace |
| `GET` | `/api/marketplace` | List up to 50 recent public prompts |
| `POST` | `/api/share` | Create a random 24-hex share token (`{ userId }`) |
| `GET` | `/api/share/:token` | Fetch prompts for a share token |

## Important Notes & Security
- Security headers (`nosniff`, `DENY`, `no-referrer`), CORS allowlist, and 60 req/min per-IP rate limiting.
- Parameterized SQLite queries, input length caps, and `try/catch` JSON parsing.
- `prompts_data.db` and `node_modules/` are ignored by the root `.gitignore`.
