# Secret & PII Blur Guard (Extension — Advanced)

Local-first screen-sharing privacy guard that detects exposed API keys, JWTs, tokens, sensitive inputs, and PII on any webpage and blurs them in one click.

## Why It Matters
Developers, QA engineers, and founders frequently expose live secrets in screenshots, Loom videos, and screen shares. This extension masks them **entirely on-device** before you share.

## Features
- Detects **AWS Access Keys**, **GitHub Tokens**, **Stripe Keys**, **Google API Keys**, **Slack Tokens**, and **JWTs**
- Optional detection for **emails**, **phone numbers**, and filled **password/secret inputs**
- Displays **masked previews only** (never prints full raw secrets in the popup)
- One-click **Blur Matches** (CSS blur filter) and **Restore**

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select `extensions/secret-blur-guard`.
4. Open any dashboard/webpage, scan, and click **Blur Matches** before sharing your screen.

## Important Notes & Security
- Minimal permissions: `activeTab` and `scripting`.
- 100% offline — no text or secrets ever leave your browser.
- Manifest V3 CSP compliant and uses safe DOM APIs.
