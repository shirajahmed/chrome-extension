# Resume Helper (Extension)

Upload or scan resumes to compute an ATS score, match against job descriptions, check grammar/spelling, rewrite phrasing, and inspect structured resume templates.

## Features
- Drag-and-drop or click-to-upload resume files (`.pdf`, `.doc`, `.docx`, `.txt`)
- **Scan Resume from Page** on LinkedIn, Indeed, and ZipRecruiter
- Keyword-based **ATS Score** (0–100) and actionable suggestions
- **Job Description Match** (match %, matching skills, missing keywords)
- **Rule-based Grammar Check** (spelling, duplicate words, spacing, passive phrasing)
- **Rewrite Suggestion** (stronger action verbs, removes passive phrasing)
- **Resume Templates** viewer (loads section outlines from backend)
- Inline status panel for results and errors

## Setup & How to Run
1. Start the backend first:
   ```bash
   cd backends/resume-backend
   npm install
   npm start
   ```
   See [backends/resume-backend/README.md](../../backends/resume-backend/README.md).
2. Open Chrome and navigate to `chrome://extensions`.
3. Turn on **Developer mode** (top-right).
4. Click **Load unpacked** and select `extensions/resume-helper`.

## Configuration & Storage
Uses `chrome.storage.local`:
- `userId`: Auto-generated per-install UUID (`crypto.randomUUID()`)
- `apiUrl` *(optional)*: Custom backend URL (default: `http://localhost:3003`)
- `apiKey` *(optional)*: Sent as `x-api-key` header if your backend sets `API_KEY`

## Important Notes & Security
- Uses safe DOM APIs (`createElement` / `textContent`) to prevent XSS.
- Sends `userId` with `/api/job-match` so the backend enforces per-user ownership.
- Grammar check and rewrite are deterministic rule-based helpers (no external AI API key required).
