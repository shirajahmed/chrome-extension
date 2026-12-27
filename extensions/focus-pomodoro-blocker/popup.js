document.addEventListener('DOMContentLoaded', async () => {
  const timerDisplay = document.getElementById('timerDisplay');
  const sessionBadge = document.getElementById('sessionBadge');
  const domainInput = document.getElementById('domainInput');
  const domainList = document.getElementById('domainList');

  let selectedMinutes = 25;
  let blockedDomains = [];
  let intervalId = null;

  function formatTime(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const s = String(totalSec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function renderDomains() {
    const fragment = document.createDocumentFragment();
    blockedDomains.forEach((domain) => {
      const row = document.createElement('div');
      row.className = 'domain-item';
      const label = document.createElement('span');
      label.textContent = domain;
      const btn = document.createElement('button');
      btn.textContent = 'Remove';
      btn.addEventListener('click', async () => {
        blockedDomains = blockedDomains.filter((d) => d !== domain);
        await chrome.storage.local.set({ blockedDomains });
        renderDomains();
      });
      row.append(label, btn);
      fragment.appendChild(row);
    });
    domainList.replaceChildren(fragment);
  }

  async function syncTimer() {
    const data = await chrome.storage.local.get(['focusActive', 'focusEndTime', 'sessionsCompleted']);
    const count = data.sessionsCompleted || 0;
    sessionBadge.textContent = `${count} done`;

    if (data.focusActive && data.focusEndTime && data.focusEndTime > Date.now()) {
      timerDisplay.textContent = formatTime(data.focusEndTime - Date.now());
      if (!intervalId) {
        intervalId = setInterval(syncTimer, 1000);
      }
    } else {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      timerDisplay.textContent = formatTime(selectedMinutes * 60_000);
    }
  }

  document.querySelectorAll('.presets button').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedMinutes = Number(btn.dataset.mins) || 25;
      syncTimer();
    });
  });

  document.getElementById('startBtn').addEventListener('click', async () => {
    const endTime = Date.now() + selectedMinutes * 60_000;
    await chrome.storage.local.set({ focusActive: true, focusEndTime: endTime });
    await chrome.alarms.create('pomodoroEnd', { when: endTime });
    syncTimer();
  });

  document.getElementById('stopBtn').addEventListener('click', async () => {
    await chrome.storage.local.set({ focusActive: false, focusEndTime: null });
    await chrome.alarms.clear('pomodoroEnd');
    syncTimer();
  });

  document.getElementById('addDomainBtn').addEventListener('click', async () => {
    const raw = domainInput.value.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
    if (!raw || blockedDomains.includes(raw)) return;
    blockedDomains.push(raw);
    await chrome.storage.local.set({ blockedDomains });
    domainInput.value = '';
    renderDomains();
  });

  const data = await chrome.storage.local.get(['blockedDomains']);
  blockedDomains = Array.isArray(data.blockedDomains) ? data.blockedDomains : [];
  renderDomains();
  syncTimer();
});
