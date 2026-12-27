# Chrome Extensions Suite

A monorepo containing **18 Chrome Extensions (Manifest V3)** and **5 Node.js/Express backends**, organized for easy maintenance and expansion.

## Existing Extensions (with Backends)

| Extension | Description | Backend | Port | Status |
| --- | --- | --- | --- | --- |
| [Text Selection Translator](./extensions/text-translator/README.md) | Translates highlighted text on any webpage using Gemini AI | [translator-backend](./backends/translator-backend/README.md) | `3000` | Ready (configurable URL) |
| [WhatsApp Auto Reply](./extensions/whatsapp-auto-reply/README.md) | Keyword-based auto replies on WhatsApp Web with sync & logging | [whatsapp-backend](./backends/whatsapp-backend/README.md) | `3001` | Ready (sync + offline fallback) |
| [Screenshot + Notes](./extensions/screenshot-notes/README.md) | Capture screenshots, annotate, save notes/tags, export PDF | [screenshot-backend](./backends/screenshot-backend/README.md) | `3002` | Ready (hardened) |
| [Resume Helper](./extensions/resume-helper/README.md) | Upload/scan resumes, ATS score, job match, grammar & rewrite | [resume-backend](./backends/resume-backend/README.md) | `3003` | Ready (rule-based checks) |
| [AI Prompt Saver](./extensions/ai-prompt-saver/README.md) | Save, categorize, tag, sync, share & publish ChatGPT/Gemini prompts | [prompt-backend](./backends/prompt-backend/README.md) | `3004` | Ready (sync, share & marketplace) |

## Additional Standalone Extensions (No Backend Required)

| Category | Extension | Description | Tier |
| --- | --- | --- | --- |
| **Utility** | [Tab Vault](./extensions/tab-vault/README.md) | Save, search, restore tab sessions, export JSON & close duplicates | Standard |
| **Utility** | [Quick Clipboard History](./extensions/quick-clipboard-history/README.md) | Save, pin, search & one-click copy up to 100 snippets locally | Standard |
| **Security** | [Link Safety Guard](./extensions/link-safety-guard/README.md) | On-device phishing scanner (punycode, HTTP login forms, mismatched links) | **Advanced** |
| **Security** | [Password Health Vault](./extensions/password-health-vault/README.md) | CSPRNG password/passphrase generator & entropy strength analyzer | Standard |
| **Privacy / Dev** | [Secret & PII Blur Guard](./extensions/secret-blur-guard/README.md) | Detect & blur API keys, JWTs, tokens, inputs & PII before screen sharing | **Advanced** |
| **AI / Reading** | [Page TL;DR Reader](./extensions/page-tldr-reader/README.md) | Offline extractive summarizer with keywords & reading time | **Advanced** |
| **Productivity** | [Focus Pomodoro Blocker](./extensions/focus-pomodoro-blocker/README.md) | Persistent Pomodoro timer with desktop alerts & site blocklist | Standard |
| **Business** | [Invoice Snap Calculator](./extensions/invoice-snap-calculator/README.md) | Multi-currency quote/invoice builder with tax/GST, discount & PDF print | Standard |
| **Business** | [SEO & Meta Inspector](./extensions/seo-meta-inspector/README.md) | Full SEO, OpenGraph, heading, alt-text & JSON-LD page audit | **Advanced** |
| **Business / Ops** | [Table CSV & JSON Extractor](./extensions/table-csv-extractor/README.md) | Extract HTML tables to formula-safe CSV, JSON, or Markdown with preview | **Advanced** |
| **Dev / QA** | [QA Edge Form Filler](./extensions/qa-edge-form-filler/README.md) | Synthetic, boundary/Unicode & escaping probe autofill (React/Vue safe) | **Advanced** |
| **Fun** | [Page Zen Pet](./extensions/page-zen-pet/README.md) | Cozy virtual desktop pet with hunger, energy, XP & evolution | Standard |
| **Fun** | [Ambient Sound Mixer](./extensions/ambient-sound-mixer/README.md) | Live Web Audio soundscapes (rain, waves, wind, white noise) | Standard |

## Repository Structure

```text
chrome-extension/
├── .gitignore
├── README.md                    # Master index of all 18 extensions
├── SETUP.md                     # Local setup & Chrome loading guide
├── docs/
│   ├── ADDING_AN_EXTENSION.md   # Guide & template for adding new extensions
│   └── ROADMAP.md               # Completed work & future ideas
├── extensions/                  # 18 Chrome extensions (Manifest V3)
└── backends/                    # 5 Express backend APIs
```

## Quick Start

1. See [SETUP.md](./SETUP.md) to load any extension in Chrome and start backends.
2. See [docs/ADDING_AN_EXTENSION.md](./docs/ADDING_AN_EXTENSION.md) when adding future extensions.
3. See [docs/ROADMAP.md](./docs/ROADMAP.md) for completed fixes and optional ideas.
