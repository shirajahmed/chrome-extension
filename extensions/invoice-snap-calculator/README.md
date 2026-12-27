# Invoice Snap Calculator (Extension)

Fast freelance & business quote/invoice calculator right inside Chrome.

## Features
- Add/edit/remove unlimited line items (description, quantity, rate)
- Multi-currency selector (`USD`, `INR`, `EUR`, `GBP`)
- Instant **Discount %** and **Tax/GST %** calculation
- Auto-saves your draft in `chrome.storage.local`
- One-click **Copy Quote** (formatted for Slack/WhatsApp/Email) and **Print / PDF**

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select `extensions/invoice-snap-calculator`.

## Important Notes & Security
- 100% local (`chrome.storage.local`), no backend or network calls.
- Manifest V3 CSP compliant and uses safe DOM APIs.
