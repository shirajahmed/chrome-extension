# Resume Helper

Upload or scan a resume to calculate an ATS score, get suggestions, and match against a job description.

## Status
- **State:** Needs bug fix (AI endpoints are mocked)
- **Storage:** SQLite via backend (`resume_data.db`)
- **Backend:** `backends/resume-backend` (port `3003`)

## Features
- Drag-and-drop or file upload for resume analysis (PDF/text via `multer` and `pdf-parse`)
- Scan resume text directly from LinkedIn, Indeed, and ZipRecruiter pages
- Keyword-based ATS score and suggestions
- Job description keyword matching (`matching` and `missing` keywords)

## Setup
1. Start the backend:
   ```bash
   cd backends/resume-backend
   npm install
   npm start
   ```
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**.
3. Select `extensions/resume-helper`.

## Known Issues / TODO
- Syntax error in `popup.js` (raw newline inside double-quoted `prompt(...)` string).
- `/api/grammar-check`, `/api/ai-rewrite`, and `/api/templates` are currently hardcoded mocks.
- User ID is hardcoded to `user123`.
