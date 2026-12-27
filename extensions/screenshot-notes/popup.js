document.addEventListener('DOMContentLoaded', async () => {
  const takeScreenshotBtn = document.getElementById('takeScreenshot');
  const annotateBtn = document.getElementById('annotate');
  const saveNotesBtn = document.getElementById('saveNotes');
  const exportPDFBtn = document.getElementById('exportPDF');
  const savedItemsDiv = document.getElementById('savedItems');
  const screenshotStatus = document.getElementById('screenshotStatus');

  const API_URL = 'http://localhost:3002';
  const USER_ID = 'user123';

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
      alert('Could not take screenshot.');
    }
  });

  annotateBtn.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      // Save tab info for later, and clear old screenshot data
      await chrome.storage.local.set({ tabUrl: tab.url, tabTitle: tab.title, simpleScreenshotUrl: null, annotatedScreenshotUrl: null });
      // Message background to inject scripts
      chrome.runtime.sendMessage({ action: 'enableAnnotation' });
      window.close();
    }
  });

  saveNotesBtn.addEventListener('click', async () => {
    const data = await chrome.storage.local.get(['annotatedScreenshotUrl', 'simpleScreenshotUrl', 'tabUrl', 'tabTitle']);
    
    const imageData = data.annotatedScreenshotUrl || data.simpleScreenshotUrl;

    if (!imageData) {
      alert('Please take or capture a screenshot first');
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
        headers: { 'Content-Type': 'application/json' },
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
      alert('Failed to save screenshot. Is the backend running?');
    }
  });

  exportPDFBtn.addEventListener('click', async () => {
    exportPDFBtn.textContent = '📄 Generating...';
    try {
      const response = await fetch(`${API_URL}/api/export-pdf/${USER_ID}`, { method: 'POST' });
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
      alert(`Failed to export PDF: ${error.message}`);
    } finally {
      exportPDFBtn.textContent = '📄 Export All as PDF';
    }
  });

  async function loadSavedItems() {
    try {
      const response = await fetch(`${API_URL}/api/screenshots/${USER_ID}`);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const screenshots = await response.json();
      if (screenshots.length === 0) {
        savedItemsDiv.innerHTML = '<p>No items saved yet.</p>';
        return;
      }
      savedItemsDiv.innerHTML = screenshots.map(item => `
        <div class="item" data-id="${item.id}">
          <img src="${API_URL}/${item.image_path.replace(/\/g, '/')}" width="100" style="float:left; margin-right: 10px;"/>
          <strong>${item.title}</strong><br>
          <small>${item.url}</small><br>
          <p>${item.notes}</p>
          <div class="tags">Tags: ${JSON.parse(item.tags).join(', ')}</div>
          <small>Folder: ${item.folder}</small>
          <button class="delete-btn">Delete</button>
        </div>
      `).join('');
    } catch (error) {
      console.error('Error loading items:', error);
      savedItemsDiv.innerHTML = '<p>Could not load saved items. Is the backend running?</p>';
    }
  }

  savedItemsDiv.addEventListener('click', async (e) => {
    if (e.target.classList.contains('delete-btn')) {
      const itemDiv = e.target.closest('.item');
      const id = itemDiv.dataset.id;
      if (confirm('Are you sure you want to delete this item?')) {
        try {
          const response = await fetch(`${API_URL}/api/screenshots/${id}`, { method: 'DELETE' });
          if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
          itemDiv.remove();
        } catch (error) {
          console.error('Error deleting item:', error);
          alert('Failed to delete item.');
        }
      }
    }
  });
});
