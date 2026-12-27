document.addEventListener('DOMContentLoaded', async () => {
  const enableToggle = document.getElementById('enableAutoReply');
  const messageList = document.getElementById('messageList');

  const data = await chrome.storage.local.get(['autoReplyEnabled', 'replyMessages', 'userId', 'apiKey', 'apiUrl']);
  const API_URL = data.apiUrl || 'http://localhost:3001';
  const USER_ID = data.userId || (crypto.randomUUID ? crypto.randomUUID() : `user-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const API_KEY = data.apiKey || '';
  if (!data.userId) {
    await chrome.storage.local.set({ userId: USER_ID });
  }
  const getAuthHeaders = (extra = {}) => (API_KEY ? { ...extra, 'x-api-key': API_KEY } : extra);

  enableToggle.checked = data.autoReplyEnabled || false;
  let currentMessages = data.replyMessages || [];
  displayMessages(currentMessages);

  // Sync replies from backend if available
  try {
    const res = await fetch(`${API_URL}/api/replies/${encodeURIComponent(USER_ID)}`, {
      headers: getAuthHeaders()
    });
    if (res.ok) {
      const serverReplies = await res.json();
      if (Array.isArray(serverReplies) && serverReplies.length > 0) {
        currentMessages = serverReplies.map((r) => ({
          id: r.id,
          keyword: r.keyword || '',
          message: r.message,
          delay: r.delay || 5
        }));
        await chrome.storage.local.set({ replyMessages: currentMessages });
        displayMessages(currentMessages);
      }
    }
  } catch {
    // Backend offline — continue with local storage
  }

  // Toggle auto reply
  enableToggle.addEventListener('change', () => {
    chrome.storage.local.set({ autoReplyEnabled: enableToggle.checked });
  });

  // Add new message
  document.getElementById('addMessage').addEventListener('click', async () => {
    const keyword = document.getElementById('keyword').value.trim();
    const message = document.getElementById('message').value.trim();
    const delay = Math.min(Math.max(parseInt(document.getElementById('delay').value, 10) || 5, 1), 3600);

    if (!message) return;

    let id = Date.now();
    try {
      const res = await fetch(`${API_URL}/api/replies`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ userId: USER_ID, keyword, message, delay })
      });
      if (res.ok) {
        const saved = await res.json();
        if (saved.id) id = saved.id;
      }
    } catch {
      // Save locally even when backend is offline
    }

    currentMessages.push({ keyword, message, delay, id });
    await chrome.storage.local.set({ replyMessages: currentMessages });

    displayMessages(currentMessages);
    document.getElementById('keyword').value = '';
    document.getElementById('message').value = '';
  });

  function displayMessages(messages) {
    const fragment = document.createDocumentFragment();
    messages.forEach(msg => {
      const item = document.createElement('div');
      item.className = 'message-item';

      const keywordLabel = document.createElement('strong');
      keywordLabel.textContent = 'Keyword: ';
      const messageLabel = document.createElement('strong');
      messageLabel.textContent = 'Message: ';
      const delayLabel = document.createElement('strong');
      delayLabel.textContent = 'Delay: ';

      const removeBtn = document.createElement('button');
      removeBtn.textContent = 'Remove';
      removeBtn.addEventListener('click', () => removeMessage(msg.id));

      item.append(
        keywordLabel,
        document.createTextNode(msg.keyword || 'Any'),
        document.createElement('br'),
        messageLabel,
        document.createTextNode(msg.message || ''),
        document.createElement('br'),
        delayLabel,
        document.createTextNode(`${msg.delay}s `),
        removeBtn
      );
      fragment.appendChild(item);
    });
    messageList.replaceChildren(fragment);
  }

  async function removeMessage(id) {
    try {
      await fetch(
        `${API_URL}/api/replies/${encodeURIComponent(id)}?userId=${encodeURIComponent(USER_ID)}`,
        { method: 'DELETE', headers: getAuthHeaders() }
      );
    } catch {
      // Continue deleting locally when backend is offline
    }

    currentMessages = currentMessages.filter(msg => msg.id !== id);
    await chrome.storage.local.set({ replyMessages: currentMessages });
    displayMessages(currentMessages);
  }
});
