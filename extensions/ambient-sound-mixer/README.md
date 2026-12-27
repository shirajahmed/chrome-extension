# Ambient Sound Mixer (Extension)

Real-time ambient soundscape mixer synthesized entirely with the Web Audio API — zero audio downloads or streaming.

## Features
- 4 independent channels: **Rain**, **Ocean Waves** (LFO-modulated), **Soft Wind**, and **White Noise**
- Play/Pause toggle and one-click **Mute All**
- Zero permissions and zero external network requests

## Setup & How to Run
1. Open Chrome and navigate to `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select `extensions/ambient-sound-mixer`.

## Important Notes & Security
- Zero permissions (`"permissions": []`) — 100% offline.
- Manifest V3 CSP compliant and uses safe DOM APIs.
