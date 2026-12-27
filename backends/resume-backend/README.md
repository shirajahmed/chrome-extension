# Resume Backend

Express + SQLite backend service for [Resume Helper](../../extensions/resume-helper/README.md).

## Features
- Accepts resume uploads (`.pdf`, `.txt`, `.doc`, `.docx`) via `multer` and extracts PDF text via `pdf-parse`
- Keyword-based ATS scoring (0–100) and actionable suggestions
- Job description keyword matching with per-user ownership checks
- Rule-based grammar/spelling/formatting checker (no external AI key needed)
- Action-verb & tone rewriter (`professional` and `concise` styles)
- Structured resume template definitions
- Persists analyses and job matches in SQLite (`resume_data.db`)

## Setup & How to Run
```bash
cd backends/resume-backend
npm install
npm start
```
Runs on port `3003` by default (use `npm run dev` with `nodemon` for development).

## Environment Variables (Optional)
- `PORT` — Server port (default: `3003`)
- `API_KEY` — When set, all `/api/*` requests must send matching `x-api-key` header
- `ALLOWED_ORIGINS` — Comma-separated extra CORS origins beyond `chrome-extension://` and `http://localhost:*`

## API Endpoints
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/analyze-resume` | Multipart upload (`resume` file + `userId`) returning ATS score & suggestions |
| `POST` | `/api/job-match` | Matches job description against a user-owned resume (`{ resumeId, userId, jobDescription }`) |
| `POST` | `/api/grammar-check` | Checks spelling, repeated words, spacing & passive phrasing (`{ text }`) |
| `POST` | `/api/ai-rewrite` | Upgrades weak verbs & removes passive phrasing (`{ text, style }`) |
| `GET` | `/api/templates` | Returns structured resume template sections |

## Important Notes & Security
- `multer` enforces a `5MB` max file size and extension/MIME allowlist.
- Uploaded temp files are always deleted in a `finally` block.
- `POST /api/job-match` verifies `WHERE id = ? AND user_id = ?` to prevent IDOR.
- Security headers, CORS allowlist, 60 req/min per-IP rate limiting, and parameterized SQLite queries.
- `resume_data.db`, `uploads/`, and `node_modules/` are ignored by the root `.gitignore`.
