document.addEventListener('DOMContentLoaded', async () => {
  const promptList = document.getElementById('promptList');
  const searchInput = document.getElementById('searchPrompts');
  const filterCategory = document.getElementById('filterCategory');
  
  const authData = await chrome.storage.local.get(['userId', 'apiKey', 'apiUrl']);
  const API_URL = authData.apiUrl || 'http://localhost:3004';
  const USER_ID = authData.userId || (crypto.randomUUID ? crypto.randomUUID() : `user-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const API_KEY = authData.apiKey || '';
  if (!authData.userId) {
    await chrome.storage.local.set({ userId: USER_ID });
  }
  const getAuthHeaders = (extra = {}) => (API_KEY ? { ...extra, 'x-api-key': API_KEY } : extra);

  const statusEl = document.createElement('div');
  statusEl.style.cssText = 'display:none;margin:8px 0;padding:8px;border-radius:4px;font-size:12px;';
  document.body.insertBefore(statusEl, document.body.children[1] || null);
  function showStatus(msg, isError = false) {
    statusEl.textContent = msg;
    statusEl.style.display = 'block';
    statusEl.style.background = isError ? '#fdecea' : '#e8f5e9';
    statusEl.style.color = isError ? '#b71c1c' : '#1b5e20';
    setTimeout(() => { statusEl.style.display = 'none'; }, 4000);
  }

  let allPrompts = [];
  
  // Load saved prompts
  await loadPrompts();
  
  // Capture prompt from current page
  document.getElementById('capturePrompt').addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    chrome.tabs.sendMessage(tab.id, { action: 'capturePrompt' }, (response) => {
      if (response && response.prompt) {
        document.getElementById('promptText').value = response.prompt;
      }
    });
  });
  
  // Save prompt
  document.getElementById('savePrompt').addEventListener('click', async () => {
    const promptText = document.getElementById('promptText').value;
    const title = document.getElementById('promptTitle').value;
    const category = document.getElementById('category').value;
    const tags = document.getElementById('tags').value.split(',').map(t => t.trim()).filter(t => t);
    
    if (!promptText || !title) {
      showStatus('Please enter prompt text and title', true);
      return;
    }
    
    const prompt = {
      id: Date.now(),
      title,
      text: promptText,
      category,
      tags,
      createdAt: new Date().toISOString(),
      usageCount: 0
    };
    
    const data = await chrome.storage.local.get(['savedPrompts']);
    const prompts = data.savedPrompts || [];
    prompts.push(prompt);
    
    await chrome.storage.local.set({ savedPrompts: prompts });
    
    // Clear form
    document.getElementById('promptText').value = '';
    document.getElementById('promptTitle').value = '';
    document.getElementById('tags').value = '';
    
    await loadPrompts();
  });
  
  // Search and filter
  searchInput.addEventListener('input', filterPrompts);
  filterCategory.addEventListener('change', filterPrompts);
  
  // Cloud sync
  document.getElementById('cloudSync').addEventListener('click', async () => {
    try {
      const response = await fetch(`${API_URL}/api/prompts/sync`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ userId: USER_ID, prompts: allPrompts })
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const result = await response.json();
      showStatus(`Cloud sync completed! ${result.synced} prompt(s) synced.`);
    } catch (error) {
      console.error('Cloud sync failed:', error);
      showStatus('Cloud sync failed. Make sure prompt-backend is running on port 3004.', true);
    }
  });

  // Share prompts
  document.getElementById('sharePrompts').addEventListener('click', async () => {
    try {
      const response = await fetch(`${API_URL}/api/share`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ userId: USER_ID })
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const result = await response.json();
      await navigator.clipboard.writeText(result.shareUrl);
      showStatus(`Share link copied: ${result.shareUrl}`);
    } catch (error) {
      console.error('Share failed:', error);
      showStatus('Failed to create share link. Make sure prompt-backend is running on port 3004.', true);
    }
  });

  // Marketplace
  document.getElementById('browseMarketplace').addEventListener('click', async () => {
    try {
      const response = await fetch(`${API_URL}/api/marketplace`, {
        headers: getAuthHeaders()
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const items = await response.json();
      if (items.length === 0) {
        showStatus('No prompts published to the marketplace yet.');
        return;
      }
      displayPrompts(items);
      showStatus(`Loaded ${items.length} marketplace prompt(s).`);
    } catch (error) {
      console.error('Marketplace fetch failed:', error);
      showStatus('Could not load marketplace. Make sure prompt-backend is running on port 3004.', true);
    }
  });

  document.getElementById('publishPrompt').addEventListener('click', async () => {
    const promptText = document.getElementById('promptText').value.trim();
    const title = document.getElementById('promptTitle').value.trim();
    const category = document.getElementById('category').value;
    const tags = document.getElementById('tags').value.split(',').map(t => t.trim()).filter(t => t);
    if (!promptText || !title) {
      showStatus('Enter a prompt title and text in the form above to publish.', true);
      return;
    }
    try {
      const response = await fetch(`${API_URL}/api/prompts/publish`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ userId: USER_ID, title, text: promptText, category, tags })
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      showStatus('Prompt published to the marketplace!');
    } catch (error) {
      console.error('Publish failed:', error);
      showStatus('Failed to publish prompt. Make sure prompt-backend is running on port 3004.', true);
    }
  });
  
  async function loadPrompts() {
    const data = await chrome.storage.local.get(['savedPrompts']);
    allPrompts = data.savedPrompts || [];
    filterPrompts();
  }
  
  function filterPrompts() {
    const searchTerm = searchInput.value.toLowerCase();
    const categoryFilter = filterCategory.value;
    
    const filtered = allPrompts.filter(prompt => {
      const matchesSearch = prompt.title.toLowerCase().includes(searchTerm) ||
                           prompt.text.toLowerCase().includes(searchTerm) ||
                           prompt.tags.some(tag => tag.toLowerCase().includes(searchTerm));
      
      const matchesCategory = !categoryFilter || prompt.category === categoryFilter;
      
      return matchesSearch && matchesCategory;
    });
    
    displayPrompts(filtered);
  }
  
  function displayPrompts(prompts) {
    const fragment = document.createDocumentFragment();
    prompts.forEach(prompt => {
      const item = document.createElement('div');
      item.className = 'prompt-item';

      const copyBtn = document.createElement('button');
      copyBtn.className = 'copy-btn';
      copyBtn.textContent = '📋';
      copyBtn.addEventListener('click', () => handleCopyPrompt(prompt.id, copyBtn));

      const categoryEl = document.createElement('div');
      categoryEl.className = 'category';
      categoryEl.textContent = (prompt.category || 'general').toUpperCase();

      const titleEl = document.createElement('h4');
      titleEl.textContent = prompt.title || '';

      const textEl = document.createElement('p');
      const fullText = prompt.text || '';
      textEl.textContent = `${fullText.substring(0, 100)}${fullText.length > 100 ? '...' : ''}`;

      const tagsEl = document.createElement('div');
      tagsEl.className = 'tags';
      tagsEl.textContent = `Tags: ${(prompt.tags || []).join(', ')}`;

      const metaEl = document.createElement('small');
      metaEl.textContent = `Used ${prompt.usageCount || 0} times | ${new Date(prompt.createdAt).toLocaleDateString()}`;

      const deleteBtn = document.createElement('button');
      deleteBtn.textContent = '🗑️';
      deleteBtn.style.cssFloat = 'right';
      deleteBtn.addEventListener('click', () => handleDeletePrompt(prompt.id));

      item.append(copyBtn, categoryEl, titleEl, textEl, tagsEl, metaEl, deleteBtn);
      fragment.appendChild(item);
    });
    promptList.replaceChildren(fragment);
  }

  async function handleCopyPrompt(id, btn) {
    const prompt = allPrompts.find(p => p.id === id);
    if (prompt) {
      await navigator.clipboard.writeText(prompt.text);

      // Update usage count
      prompt.usageCount = (prompt.usageCount || 0) + 1;
      await chrome.storage.local.set({ savedPrompts: allPrompts });

      // Show feedback
      btn.textContent = '✅';
      setTimeout(() => { btn.textContent = '📋'; }, 1000);
    }
  }

  async function handleDeletePrompt(id) {
    if (confirm('Delete this prompt?')) {
      allPrompts = allPrompts.filter(p => p.id !== id);
      await chrome.storage.local.set({ savedPrompts: allPrompts });
      filterPrompts();
    }
  }
});
