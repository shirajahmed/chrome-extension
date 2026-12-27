# Translator Backend

ESM Express API powering [Text Selection Translator](../../extensions/text-translator/README.md) using Google Gemini (`gemini-2.5-flash-lite`).

## Features
- Translates selected text to one of 6 supported languages: `Hindi`, `English`, `French`, `Spanish`, `German`, `Japanese`
- Returns only the translated text as `{ translatedText }`
- Health check endpoint at `GET /`

## Setup & How to Run
1. Install dependencies:
   ```bash
   cd backends/translator-backend
   npm install
   ```
2. Create a `.env` file in `backends/translator-backend/` (never commit it):
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   PORT=3000
   ```
3. Start the server:
   ```bash
   npm start
   ```

## Environment Variables
- `GEMINI_API_KEY` *(required)* — Google Gemini API key
- `PORT` *(optional)* — Server port (default: `3000`)
- `ALLOWED_ORIGINS` *(optional)* — Comma-separated extra CORS origins beyond `chrome-extension://` and `http://localhost:*`

## API Endpoints
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Health check (`Translator API running`) |
| `POST` | `/translate` | Translates `{ text, targetLang }` and returns `{ translatedText }` |

## Important Notes & Security
- Uses a strict `targetLang` allowlist to prevent prompt injection via the language field.
- Caps `text` at `5,000` characters and JSON bodies at `100kb`.
- In-memory rate limiter: 30 requests/minute per IP.
- Security headers (`nosniff`, `DENY`, `no-referrer`) and CORS allowlist.
- `.env` and `node_modules/` are ignored by the root `.gitignore`.
