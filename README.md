# Chrome Extensions Suite

A monorepo containing Chrome Extensions (Manifest V3) and their corresponding Node.js/Express backend services, organized for easy maintenance and expansion.

## Extensions Directory

| Extension | Description | Backend | Port | Status |
| --- | --- | --- | --- | --- |
| [Text Selection Translator](./extensions/text-translator/README.md) | Translates highlighted text on any webpage using Gemini AI | [translator-backend](./backends/translator-backend) | `3000` | Working (uses Render URL by default) |
| [WhatsApp Auto Reply](./extensions/whatsapp-auto-reply/README.md) | Keyword-based auto replies on WhatsApp Web | [whatsapp-backend](./backends/whatsapp-backend) | `3001` | Local only (backend not wired) |
| [Screenshot + Notes](./extensions/screenshot-notes/README.md) | Capture screenshots, annotate, save notes/tags, export PDF | [screenshot-backend](./backends/screenshot-backend) | `3002` | Needs bug fixes |
| [Resume Helper](./extensions/resume-helper/README.md) | Upload/scan resumes, ATS score, job description matching | [resume-backend](./backends/resume-backend) | `3003` | Needs bug fix (mocked AI routes) |
| [AI Prompt Saver](./extensions/ai-prompt-saver/README.md) | Save, categorize, tag, search & copy ChatGPT/Gemini prompts | [prompt-backend](./backends/prompt-backend/README.md) | `3004` (planned) | Local only (backend placeholder) |

## Repository Structure

```text
chrome-extension/
├── .gitignore
├── README.md                    # Master index of all extensions
├── SETUP.md                     # Local setup & Chrome loading guide
├── docs/
│   ├── ADDING_AN_EXTENSION.md   # Guide & template for adding new extensions
│   └── ROADMAP.md               # Known bugs, gaps & planned work
├── extensions/                  # All Chrome extensions (Manifest V3)
│   ├── ai-prompt-saver/
│   ├── resume-helper/
│   ├── screenshot-notes/
│   ├── text-translator/
│   └── whatsapp-auto-reply/
└── backends/                    # Backend APIs for extensions
    ├── prompt-backend/
    ├── resume-backend/
    ├── screenshot-backend/
    ├── translator-backend/
    └── whatsapp-backend/
```

## Quick Start

1. See [SETUP.md](./SETUP.md) to load any extension in Chrome and start its backend.
2. See [docs/ADDING_AN_EXTENSION.md](./docs/ADDING_AN_EXTENSION.md) when adding a new extension.
3. See [docs/ROADMAP.md](./docs/ROADMAP.md) for current bugs and upcoming improvements.
