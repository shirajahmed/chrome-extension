document.addEventListener('DOMContentLoaded', async () => {
  const promptList = document.getElementById('promptList');
  const searchInput = document.getElementById('searchPrompts');
  const filterCategory = document.getElementById('filterCategory');
  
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
      alert('Please enter prompt text and title');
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
  document.getElementById('cloudSync').addEventListener('click', () => {
    // Mock cloud sync
    alert('Cloud sync completed! Your prompts are now backed up.');
  });
  
  // Share prompts
  document.getElementById('sharePrompts').addEventListener('click', () => {
    // Mock sharing
    const shareUrl = 'https://promptsaver.com/share/user123';
    navigator.clipboard.writeText(shareUrl);
    alert('Share link copied to clipboard!');
  });
  
  // Marketplace
  document.getElementById('browseMarketplace').addEventListener('click', () => {
    // Mock marketplace
    alert('Opening Prompt Marketplace...\n\nFeatured prompts:\n• SEO Content Writer\n• Code Reviewer\n• Email Assistant');
  });
  
  document.getElementById('publishPrompt').addEventListener('click', () => {
    alert('Publish your prompts to the marketplace and earn credits!');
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
    promptList.innerHTML = prompts.map(prompt => `
      <div class="prompt-item">
        <button class="copy-btn" onclick="copyPrompt('${prompt.id}')">📋</button>
        <div class="category">${prompt.category.toUpperCase()}</div>
        <h4>${prompt.title}</h4>
        <p>${prompt.text.substring(0, 100)}${prompt.text.length > 100 ? '...' : ''}</p>
        <div class="tags">Tags: ${prompt.tags.join(', ')}</div>
        <small>Used ${prompt.usageCount} times | ${new Date(prompt.createdAt).toLocaleDateString()}</small>
        <button onclick="deletePrompt(${prompt.id})" style="float: right;">🗑️</button>
      </div>
    `).join('');
  }
  
  window.copyPrompt = async (id) => {
    const prompt = allPrompts.find(p => p.id == id);
    if (prompt) {
      await navigator.clipboard.writeText(prompt.text);
      
      // Update usage count
      prompt.usageCount++;
      await chrome.storage.local.set({ savedPrompts: allPrompts });
      
      // Show feedback
      const btn = event.target;
      btn.textContent = '✅';
      setTimeout(() => btn.textContent = '📋', 1000);
    }
  };
  
  window.deletePrompt = async (id) => {
    if (confirm('Delete this prompt?')) {
      allPrompts = allPrompts.filter(p => p.id != id);
      await chrome.storage.local.set({ savedPrompts: allPrompts });
      filterPrompts();
    }
  };
});
