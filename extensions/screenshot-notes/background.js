chrome.runtime.onInstalled.addListener(() => {
  console.log('Screenshot + Notes extension installed');
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'enableAnnotation') {
    const tabId = sender.tab.id;
    chrome.scripting.insertCSS({
      target: { tabId: tabId },
      files: ['content.css']
    });
    chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ['html2canvas.min.js']
    }).then(() => {
      chrome.scripting.executeScript({
        target: { tabId: tabId },
        files: ['content.js']
      });
    });
  } else if (request.action === 'annotatedScreenshot') {
    // Save the screenshot data URL to local storage
    chrome.storage.local.set({ annotatedScreenshotUrl: request.dataUrl });
  }
});
