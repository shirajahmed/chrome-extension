# Setup Guide

Instructions for loading the Chrome extensions and running their Node.js backend services locally.

## Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **Google Chrome** (or any Chromium-based browser)

## 1. Load an Extension in Chrome

1. Open Chrome and go to `chrome://extensions`.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked**.
4. Select the specific extension folder inside `extensions/` (for example, `extensions/text-translator`).
5. Repeat for each extension you want to test.

## 2. Run a Backend Service

Each extension that needs a backend has its own folder under `backends/`. Open a terminal for the backend you want to run:

```bash
cd backends/<backend-name>
npm install
npm start
```

### Port Map

| Backend | Port | Env / Notes |
| --- | --- | --- |
| `backends/translator-backend` | `3000` | Requires `.env` with `GEMINI_API_KEY` |
| `backends/whatsapp-backend` | `3001` | SQLite (`whatsapp_data.db`), not yet called by extension |
| `backends/screenshot-backend` | `3002` | SQLite (`screenshots_data.db`), saves PNGs to `uploads/` |
| `backends/resume-backend` | `3003` | SQLite (`resume_data.db`), handles PDF/text uploads |
| `backends/prompt-backend` | `3004` (planned) | Not yet implemented |

## 3. Environment Variables

For `backends/translator-backend`, create a `.env` file (never commit it):

```env
GEMINI_API_KEY=your_api_key_here
PORT=3000
```
