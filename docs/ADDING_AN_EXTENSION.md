# Adding a New Extension

Follow this convention whenever adding a new Chrome extension (and optional backend) to this repository.

## 1. Folder Naming

- Place the extension inside `extensions/<kebab-case-name>/`
  - Example: `extensions/tab-manager/`
- If it needs a backend, place it inside `backends/<short-name>-backend/`
  - Example: `backends/tab-backend/`
- Assign the next unused port in `SETUP.md` (currently `3004` is reserved for `prompt-backend`, so the next new backend starts at `3005`).

## 2. Required Files

Every extension folder should include:

```text
extensions/<name>/
├── manifest.json       # Manifest V3
├── README.md           # Documentation for this extension
├── popup.html
├── popup.js
├── popup.css           # (optional)
├── background.js       # Service worker (if needed)
└── content.js          # Content script (if needed)
```

## 3. Extension `README.md` Template

Copy this template into `extensions/<name>/README.md`:

```markdown
# <Extension Name>

Short one-line description of what this extension does.

## Status
- **State:** Working / In Progress / Planned
- **Storage:** `chrome.storage.local` / `chrome.storage.sync`
- **Backend:** None / `backends/<name>-backend` (port `<port>`)

## Features
- Feature 1
- Feature 2

## Setup
1. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**.
2. Select `extensions/<name>`.

## Known Issues / TODO
- Item 1
```

## 4. Checklist Before Pushing

- [ ] Added `extensions/<name>/README.md`
- [ ] Updated the **Extensions Directory** table in root [README.md](../README.md)
- [ ] If a backend was added, updated the **Port Map** in [SETUP.md](../SETUP.md)
- [ ] No `.env`, API keys, `node_modules/`, `*.db`, or `uploads/` staged for commit
- [ ] No inline `onclick` handlers in HTML/JS (Manifest V3 CSP blocks them — use `addEventListener`)
