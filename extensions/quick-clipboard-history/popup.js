document.addEventListener('DOMContentLoaded', async () => {
  const MAX_ITEMS = 100;
  const clipInput = document.getElementById('clipInput');
  const searchInput = document.getElementById('searchInput');
  const clipList = document.getElementById('clipList');
  const statusEl = document.getElementById('status');

  let items = [];

  function showStatus(msg) {
    statusEl.textContent = msg;
    statusEl.hidden = false;
    setTimeout(() => { statusEl.hidden = true; }, 2500);
  }

  async function saveItems() {
    items = items.slice(0, MAX_ITEMS);
    await chrome.storage.local.set({ clipboardHistory: items });
  }

  function addSnippet(text) {
    const clean = text.trim();
    if (!clean) return;
    items = items.filter((i) => i.text !== clean || i.pinned);
    if (!items.some((i) => i.text === clean)) {
      items.unshift({
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        text: clean.slice(0, 5000),
        pinned: false,
        createdAt: Date.now()
      });
    }
    items.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt);
    saveItems();
    render();
    showStatus('Snippet saved.');
  }

  function render() {
    const query = searchInput.value.trim().toLowerCase();
    const filtered = items.filter((i) => i.text.toLowerCase().includes(query));

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = 'No snippets saved yet.';
      clipList.replaceChildren(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    filtered.forEach((item) => {
      const card = document.createElement('div');
      card.className = item.pinned ? 'card pinned' : 'card';

      const textEl = document.createElement('div');
      textEl.className = 'clip-text';
      textEl.textContent = item.text;

      const btns = document.createElement('div');
      btns.className = 'card-btns';

      const copyBtn = document.createElement('button');
      copyBtn.className = 'primary';
      copyBtn.textContent = 'Copy';
      copyBtn.addEventListener('click', async () => {
        await navigator.clipboard.writeText(item.text);
        showStatus('Copied to clipboard!');
      });

      const pinBtn = document.createElement('button');
      pinBtn.className = 'secondary';
      pinBtn.textContent = item.pinned ? 'Unpin' : 'Pin';
      pinBtn.addEventListener('click', async () => {
        item.pinned = !item.pinned;
        items.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt);
        await saveItems();
        render();
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'link-danger';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', async () => {
        items = items.filter((i) => i.id !== item.id);
        await saveItems();
        render();
      });

      btns.append(copyBtn, pinBtn, delBtn);
      card.append(textEl, btns);
      fragment.appendChild(card);
    });
    clipList.replaceChildren(fragment);
  }

  document.getElementById('addClipBtn').addEventListener('click', () => {
    addSnippet(clipInput.value);
    clipInput.value = '';
  });

  document.getElementById('pasteBtn').addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) addSnippet(text);
    } catch {
      showStatus('Clipboard access blocked — paste into the box above.');
    }
  });

  document.getElementById('clearBtn').addEventListener('click', async () => {
    items = items.filter((i) => i.pinned);
    await saveItems();
    render();
    showStatus('Cleared unpinned snippets.');
  });

  searchInput.addEventListener('input', render);

  const data = await chrome.storage.local.get(['clipboardHistory']);
  items = Array.isArray(data.clipboardHistory) ? data.clipboardHistory : [];
  render();
});
