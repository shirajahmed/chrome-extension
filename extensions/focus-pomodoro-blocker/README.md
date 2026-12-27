# Focus Pomodoro Blocker (Extension)

Pomodoro focus timer with persistent background alarms, session counter, and distraction site blocker.

## Features
- 15 / 25 / 50 minute focus presets using `chrome.alarms` (survives closing the popup)
- Desktop notification when a focus session finishes
- Completed session counter
- Custom domain blocklist that redirects distracting sites to a calm **Stay Focused** page during active sessions

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select `extensions/focus-pomodoro-blocker`.

## Configuration & Storage
- Uses `chrome.storage.local` (`focusActive`, `focusEndTime`, `sessionsCompleted`, `blockedDomains`).
- No backend or API keys required.

## Important Notes & Security
- Manifest V3 CSP compliant and uses safe DOM APIs (`createElement` / `textContent`).
