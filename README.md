# Chrome Extensions Suite

A monorepo containing Chrome Extensions (Manifest V3) and their corresponding Node.js/Express backend services, organized for easy maintenance and expansion.

## Extensions Directory

| Extension | Description | Backend | Port | Status |
| --- | --- | --- | --- | --- |
| [Text Selection Translator](./extensions/text-translator/README.md) | Translates highlighted text on any webpage using Gemini AI | [translator-backend](./backends/translator-backend) | `3000` | Working (configurable URL) |
| [WhatsApp Auto Reply](./extensions/whatsapp-auto-reply/README.md) | Keyword-based auto replies on WhatsApp Web with sync & logging | [whatsapp-backend](./backends/whatsapp-backend) | `3001` | Ready (syncs with backend + offline fallback) |
| [Screenshot + Notes](./extensions/screenshot-notes/README.md) | Capture screenshots, annotate, save notes/tags, export PDF | [screenshot-backend](./backends/screenshot-backend) | `3002` | Ready (hardened) |
| [Resume Helper](./extensions/resume-helper/README.md) | Upload/scan resumes, ATS score, job match, grammar & rewrite | [resume-backend](./backends/resume-backend) | `3003` | Ready (rule-based checks) |
| [AI Prompt Saver](./extensions/ai-prompt-saver/README.md) | Save, categorize, tag, sync, share & publish ChatGPT/Gemini prompts | [prompt-backend](./backends/prompt-backend/README.md) | `3004` | Ready (sync, share & marketplace wired) |

## Repository Structure

```text
chrome-extension/
├── .gitignore
├── README.md                    # Master index of all extensions
├── SETUP.md                     # Local setup & Chrome loading guide
├── docs/
│   ├── ADDING_AN_EXTENSION.md   # Guide & template for adding new extensions
│   └── ROADMAP.md               # Completed work & future ideas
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
3. See [docs/ROADMAP.md](./docs/ROADMAP.md) for completed fixes and optional future ideas.
