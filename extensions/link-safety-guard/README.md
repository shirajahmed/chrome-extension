# Link Safety Guard (Extension — Advanced)

Real-time webpage phishing & link-safety scanner that inspects the active tab entirely on-device.

## Features
- Computes a **0–100 risk score** (LOW / MEDIUM / HIGH) for the active tab
- Detects **unencrypted HTTP** pages and **password fields** on insecure pages/forms
- Flags **punycode/homoglyph domains** (`xn--`) and raw IP-address hosts
- Identifies **risky TLDs** (`.zip`, `.xyz`, `.top`, `.tk`, `.click`, etc.) and **URL shorteners**
- Detects **deceptive link text mismatches** (displayed domain differs from real `href`)

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select `extensions/link-safety-guard`.
4. Visit any webpage and click the extension icon to scan.

## Important Notes & Security
- Minimal permissions: `activeTab` and `scripting` (runs only when you open the popup).
- 100% client-side — never transmits browsing history or URLs anywhere.
- Manifest V3 CSP compliant and uses safe DOM APIs (`createElement` / `textContent`).
