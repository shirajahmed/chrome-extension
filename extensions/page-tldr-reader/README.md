# Page TL;DR Reader (Extension — Advanced)

Instant offline article summarizer that extracts key takeaways, top keywords, and estimated reading time from any webpage.

## Features
- Client-side **extractive summarization** using term-frequency sentence scoring (3, 5, or 7 bullets)
- Preserves original reading order of selected sentences
- Extracts top `#keywords` as chips
- Calculates estimated reading time (~220 WPM)
- One-click **Copy** summary as bullets

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select `extensions/page-tldr-reader`.
4. Open any article/blog post and click the extension icon.

## Important Notes & Security
- Minimal permissions: `activeTab` and `scripting`.
- 100% offline and private — no article text leaves your browser.
- Manifest V3 CSP compliant and uses safe DOM APIs (`createElement` / `textContent`).
