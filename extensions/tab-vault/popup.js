document.addEventListener('DOMContentLoaded', async () => {
  const tabCountEl = document.getElementById('tabCount');
  const sessionNameInput = document.getElementById('sessionName');
  const searchInput = document.getElementById('searchInput');
  const sessionsList = document.getElementById('sessionsList');
  const statusEl = document.getElementById('status');

  let sessions = [];

  function showStatus(msg, isError = false) {
    statusEl.textContent = msg;
    statusEl.className = isError ? 'status error' : 'status';
    statusEl.hidden = false;
    setTimeout(() => { statusEl.hidden = true; }, 3500);
  }

  async function refreshTabCount() {
    const tabs = await chrome.tabs.query({ currentWindow: true });
    tabCountEl.textContent = `${tabs.length} tab${tabs.length === 1 ? '' : 's'}`;
  }

  async function loadSessions() {
    const data = await chrome.storage.local.get(['tabVaultSessions']);
    sessions = Array.isArray(data.tabVaultSessions) ? data.tabVaultSessions : [];
    renderSessions();
  }

  function renderSessions() {
    const query = searchInput.value.trim().toLowerCase();
    const filtered = sessions.filter((s) =>
      s.name.toLowerCase().includes(query) ||
      s.tabs.some((t) => (t.title || '').toLowerCase().includes(query) || (t.url || '').toLowerCase().includes(query))
    );

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = sessions.length === 0 ? 'No saved sessions yet.' : 'No matching sessions.';
      sessionsList.replaceChildren(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    filtered.forEach((session) => {
      const card = document.createElement('div');
      card.className = 'card';

      const title = document.createElement('div');
      title.className = 'card-title';
      title.textContent = session.name;

      const meta = document.createElement('div');
      meta.className = 'card-meta';
      meta.textContent = `${session.tabs.length} tabs • ${new Date(session.createdAt).toLocaleString()}`;

      const btns = document.createElement('div');
      btns.className = 'card-btns';

      const openBtn = document.createElement('button');
      openBtn.className = 'primary';
      openBtn.textContent = 'Restore';
      openBtn.addEventListener('click', async () => {
        for (const tab of session.tabs) {
          if (tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
            await chrome.tabs.create({ url: tab.url, active: false });
          }
        }
        showStatus(`Restored "${session.name}"`);
        refreshTabCount();
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'danger';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', async () => {
        sessions = sessions.filter((s) => s.id !== session.id);
        await chrome.storage.local.set({ tabVaultSessions: sessions });
        renderSessions();
      });

      btns.append(openBtn, delBtn);
      card.append(title, meta, btns);
      fragment.appendChild(card);
    });
    sessionsList.replaceChildren(fragment);
  }

  document.getElementById('saveSessionBtn').addEventListener('click', async () => {
    const tabs = await chrome.tabs.query({ currentWindow: true });
    const webTabs = tabs
      .filter((t) => t.url && (t.url.startsWith('http://') || t.url.startsWith('https://')))
      .map((t) => ({ title: t.title || t.url, url: t.url }));

    if (webTabs.length === 0) {
      showStatus('No http/https tabs to save.', true);
      return;
    }

    const name = sessionNameInput.value.trim() || `Session ${new Date().toLocaleTimeString()}`;
    sessions.unshift({
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      name,
      tabs: webTabs,
      createdAt: new Date().toISOString()
    });
    await chrome.storage.local.set({ tabVaultSessions: sessions });
    sessionNameInput.value = '';
    renderSessions();
    showStatus(`Saved ${webTabs.length} tabs as "${name}".`);
  });

  document.getElementById('dedupeBtn').addEventListener('click', async () => {
    const tabs = await chrome.tabs.query({ currentWindow: true });
    const seen = new Set();
    const toClose = [];
    for (const tab of tabs) {
      if (!tab.url) continue;
      if (seen.has(tab.url)) {
        toClose.push(tab.id);
      } else {
        seen.add(tab.url);
      }
    }
    if (toClose.length === 0) {
      showStatus('No duplicate tabs found.');
      return;
    }
    await chrome.tabs.remove(toClose);
    await refreshTabCount();
    showStatus(`Closed ${toClose.length} duplicate tab${toClose.length === 1 ? '' : 's'}.`);
  });

  document.getElementById('exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(sessions, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tab-vault-sessions.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  searchInput.addEventListener('input', renderSessions);

  await refreshTabCount();
  await loadSessions();
});
