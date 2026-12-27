# QA Edge Form Filler (Extension — Advanced)

Privacy-first developer and QA form autofill supporting realistic synthetic data, boundary/Unicode strings, and harmless escaping test probes.

## Why It Matters
Developers and QA engineers fill repetitive multi-step staging forms daily. Standard browser autofill only remembers one happy-path profile and syncs history to the cloud. This stays 100% local and tests edge cases in one click.

## Features
- **Fill Realistic Synthetic** — names, safe `@example.com` (or custom domain) emails, phone, URL, date, passwords, selects, and checkboxes
- **Fill Boundary / Unicode** — long strings (respecting `maxlength`), accents, Japanese, Arabic, emoji, zero values
- **Fill Escaping QA Probes** — harmless strings like `O'Reilly & Co. <b>probe</b> "test"` to verify output escaping
- **Clear All Fields** button
- Dispatches native `input` and `change` events (works cleanly with React, Vue, and Svelte controlled inputs!)

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select `extensions/qa-edge-form-filler`.

## Important Notes & Security
- Minimal permissions: `activeTab`, `scripting`, and `storage`.
- 100% offline — never records or transmits form data.
- Manifest V3 CSP compliant and uses safe DOM APIs.
