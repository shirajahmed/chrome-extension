document.addEventListener('DOMContentLoaded', async () => {
  const takeScreenshotBtn = document.getElementById('takeScreenshot');
  const annotateBtn = document.getElementById('annotate');
  const saveNotesBtn = document.getElementById('saveNotes');
  const exportPDFBtn = document.getElementById('exportPDF');
  const savedItemsDiv = document.getElementById('savedItems');
  const screenshotStatus = document.getElementById('screenshotStatus');

  const authData = await chrome.storage.local.get(['userId', 'apiKey', 'apiUrl']);
  const API_URL = authData.apiUrl || 'http://localhost:3002';
  const USER_ID = authData.userId || (crypto.randomUUID ? crypto.randomUUID() : `user-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const API_KEY = authData.apiKey || '';
  if (!authData.userId) {
    await chrome.storage.local.set({ userId: USER_ID });
  }
  const getAuthHeaders = (extra = {}) => (API_KEY ? { ...extra, 'x-api-key': API_KEY } : extra);

  // Check for a pending screenshot when popup opens
  updateScreenshotStatus();
  loadSavedItems();

  async function updateScreenshotStatus() {
    const data = await chrome.storage.local.get(['annotatedScreenshotUrl', 'simpleScreenshotUrl']);
    if (data.annotatedScreenshotUrl || data.simpleScreenshotUrl) {
      screenshotStatus.textContent = '✅ Screenshot captured! Add notes and save.';
      screenshotStatus.style.color = 'green';
    } else {
      screenshotStatus.textContent = 'No screenshot taken yet.';
      screenshotStatus.style.color = '#555';
    }
  }

  takeScreenshotBtn.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    try {
      const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: 'png' });
      // Clear any previous annotated screenshot and save the simple one
      await chrome.storage.local.set({ simpleScreenshotUrl: dataUrl, annotatedScreenshotUrl: null, tabUrl: tab.url, tabTitle: tab.title });
      updateScreenshotStatus();
    } catch (error) {
      console.error('Screenshot failed:', error);
      screenshotStatus.textContent = 'Could not take screenshot.';
      screenshotStatus.style.color = '#b71c1c';
    }
  });

  annotateBtn.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      // Save tab info for later, and clear old screenshot data
      await chrome.storage.local.set({ tabUrl: tab.url, tabTitle: tab.title, simpleScreenshotUrl: null, annotatedScreenshotUrl: null });
      // Message background to inject scripts into the active tab
      chrome.runtime.sendMessage({ action: 'enableAnnotation', tabId: tab.id });
      window.close();
    }
  });

  saveNotesBtn.addEventListener('click', async () => {
    const data = await chrome.storage.local.get(['annotatedScreenshotUrl', 'simpleScreenshotUrl', 'tabUrl', 'tabTitle']);
    
    const imageData = data.annotatedScreenshotUrl || data.simpleScreenshotUrl;

    if (!imageData) {
      screenshotStatus.textContent = 'Please take or capture a screenshot first.';
      screenshotStatus.style.color = '#b71c1c';
      return;
    }

    const payload = {
      userId: USER_ID,
      imageData: imageData,
      url: data.tabUrl,
      title: data.tabTitle,
      notes: document.getElementById('notes').value,
      tags: document.getElementById('tags').value.split(',').map(t => t.trim()).filter(t => t),
      folder: document.getElementById('folder').value || 'Default',
    };

    try {
      const response = await fetch(`${API_URL}/api/screenshots`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      
      // Clear form and storage
      document.getElementById('notes').value = '';
      document.getElementById('tags').value = '';
      document.getElementById('folder').value = '';
      await chrome.storage.local.remove(['annotatedScreenshotUrl', 'simpleScreenshotUrl', 'tabUrl', 'tabTitle']);
      
      updateScreenshotStatus();
      loadSavedItems();

    } catch (error) {
      console.error('Error saving screenshot:', error);
      screenshotStatus.textContent = 'Failed to save screenshot. Is the backend running?';
      screenshotStatus.style.color = '#b71c1c';
    }
  });

  exportPDFBtn.addEventListener('click', async () => {
    exportPDFBtn.textContent = '📄 Generating...';
    try {
      const response = await fetch(`${API_URL}/api/export-pdf/${encodeURIComponent(USER_ID)}`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || 'Could not generate PDF.');
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = 'screenshots.pdf';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (error) {
      console.error('Error exporting PDF:', error);
      screenshotStatus.textContent = `Failed to export PDF: ${error.message}`;
      screenshotStatus.style.color = '#b71c1c';
    } finally {
      exportPDFBtn.textContent = '📄 Export All as PDF';
    }
  });

  async function loadSavedItems() {
    try {
      const response = await fetch(`${API_URL}/api/screenshots/${encodeURIComponent(USER_ID)}`, {
        headers: getAuthHeaders()
      });
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const screenshots = await response.json();
      if (screenshots.length === 0) {
        const empty = document.createElement('p');
        empty.textContent = 'No items saved yet.';
        savedItemsDiv.replaceChildren(empty);
        return;
      }
      const fragment = document.createDocumentFragment();
      screenshots.forEach(item => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'item';
        itemDiv.dataset.id = String(item.id);

        const img = document.createElement('img');
        const safePath = String(item.image_path || '').replace(/\\/g, '/').replace(/^\/+/, '');
        img.src = `${API_URL}/${safePath}`;
        img.width = 100;
        img.style.float = 'left';
        img.style.marginRight = '10px';
        img.alt = item.title || 'Screenshot';

        const titleEl = document.createElement('strong');
        titleEl.textContent = item.title || 'Untitled';

        const urlEl = document.createElement('small');
        urlEl.textContent = item.url || '';

        const notesEl = document.createElement('p');
        notesEl.textContent = item.notes || '';

        let parsedTags = [];
        try {
          const maybeTags = JSON.parse(item.tags || '[]');
          parsedTags = Array.isArray(maybeTags) ? maybeTags : [];
        } catch {
          parsedTags = [];
        }

        const tagsEl = document.createElement('div');
        tagsEl.className = 'tags';
        tagsEl.textContent = `Tags: ${parsedTags.join(', ')}`;

        const folderEl = document.createElement('small');
        folderEl.textContent = `Folder: ${item.folder || 'Default'}`;

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-btn';
        deleteBtn.textContent = 'Delete';

        itemDiv.append(
          img,
          titleEl,
          document.createElement('br'),
          urlEl,
          document.createElement('br'),
          notesEl,
          tagsEl,
          folderEl,
          deleteBtn
        );
        fragment.appendChild(itemDiv);
      });
      savedItemsDiv.replaceChildren(fragment);
    } catch (error) {
      console.error('Error loading items:', error);
      const errEl = document.createElement('p');
      errEl.textContent = 'Could not load saved items. Is the backend running?';
      savedItemsDiv.replaceChildren(errEl);
    }
  }

  savedItemsDiv.addEventListener('click', async (e) => {
    if (e.target.classList.contains('delete-btn')) {
      const itemDiv = e.target.closest('.item');
      const id = itemDiv.dataset.id;
      if (confirm('Are you sure you want to delete this item?')) {
        try {
          const response = await fetch(
            `${API_URL}/api/screenshots/${encodeURIComponent(id)}?userId=${encodeURIComponent(USER_ID)}`,
            { method: 'DELETE', headers: getAuthHeaders() }
          );
          if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
          itemDiv.remove();
        } catch (error) {
          console.error('Error deleting item:', error);
          screenshotStatus.textContent = 'Failed to delete item.';
          screenshotStatus.style.color = '#b71c1c';
        }
      }
    }
  });
});
