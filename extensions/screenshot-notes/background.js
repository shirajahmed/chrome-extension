chrome.runtime.onInstalled.addListener(() => {
  console.log('Screenshot + Notes extension installed');
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'enableAnnotation') {
    const injectIntoTab = (tabId) => {
      if (!tabId) return;
      chrome.scripting.insertCSS({
        target: { tabId },
        files: ['content.css']
      }).then(() => {
        return chrome.scripting.executeScript({
          target: { tabId },
          files: ['content.js']
        });
      }).catch((err) => {
        console.error('Failed to inject annotation scripts:', err);
      });
    };

    if (request.tabId || sender.tab?.id) {
      injectIntoTab(request.tabId || sender.tab.id);
    } else {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        injectIntoTab(tabs[0]?.id);
      });
    }
  } else if (request.action === 'captureAnnotatedTab') {
    chrome.tabs.captureVisibleTab(null, { format: 'png' }, (dataUrl) => {
      if (chrome.runtime.lastError || !dataUrl) {
        sendResponse({ ok: false, error: chrome.runtime.lastError?.message || 'Capture failed' });
        return;
      }
      chrome.storage.local.set({ annotatedScreenshotUrl: dataUrl }, () => {
        sendResponse({ ok: true });
      });
    });
    return true; // keep sendResponse channel open for async capture
  } else if (request.action === 'annotatedScreenshot' && request.dataUrl) {
    chrome.storage.local.set({ annotatedScreenshotUrl: request.dataUrl });
  }
});
