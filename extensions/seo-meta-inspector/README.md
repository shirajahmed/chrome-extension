# SEO & Meta Inspector (Extension — Advanced)

One-click technical SEO and social-card audit for any webpage.

## Features
- **0–100 SEO Score** with color-coded pass/warn/fail checks
- Audits `<title>` length, meta description, canonical URL, and `robots` directive
- Checks `H1`–`H3` heading hierarchy
- Inspects OpenGraph (`og:title`, `og:image`) and `twitter:card` tags
- Counts images missing `alt` attributes
- Detects JSON-LD structured data blocks
- One-click **Copy Audit Report**

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select `extensions/seo-meta-inspector`.
4. Open any webpage and click the extension icon.

## Important Notes & Security
- Minimal permissions: `activeTab` and `scripting`.
- 100% client-side — never transmits page data anywhere.
- Manifest V3 CSP compliant and uses safe DOM APIs.
