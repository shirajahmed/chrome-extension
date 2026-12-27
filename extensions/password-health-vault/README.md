# Password Health & Generator (Extension)

Cryptographically strong password & passphrase generator with local entropy analysis.

## Features
- Uses `crypto.getRandomValues` (CSPRNG) — never `Math.random`
- Customizable length (`8–48`) and character sets (`A-Z`, `a-z`, `0-9`, symbols)
- Memorable 4-word **Passphrase** generator
- Real-time entropy strength meter and common-breach pattern check
- Zero permissions required and never stores or transmits any password

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select `extensions/password-health-vault`.

## Important Notes & Security
- Zero permissions (`"permissions": []`) — 100% offline and private.
- Manifest V3 CSP compliant and uses safe DOM APIs.
