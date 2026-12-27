// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'capturePrompt') {
    const prompt = captureCurrentPrompt();
    sendResponse({ prompt });
  }
});

function captureCurrentPrompt() {
  // For ChatGPT
  if (window.location.hostname === 'chat.openai.com') {
    const textareas = document.querySelectorAll('textarea');
    const lastTextarea = textareas[textareas.length - 1];
    return lastTextarea ? lastTextarea.value : '';
  }
  
  // For Gemini
  if (window.location.hostname === 'gemini.google.com') {
    const inputElement = document.querySelector('[contenteditable="true"]');
    return inputElement ? inputElement.textContent : '';
  }
  
  return '';
}

// Add floating save button
function addFloatingSaveButton() {
  const saveBtn = document.createElement('button');
  saveBtn.innerHTML = '💾';
  saveBtn.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 10000;
    background: #007cba;
    color: white;
    border: none;
    border-radius: 50%;
    width: 50px;
    height: 50px;
    cursor: pointer;
    font-size: 20px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.3);
  `;
  
  saveBtn.addEventListener('click', () => {
    const prompt = captureCurrentPrompt();
    if (prompt) {
      // Send to extension popup or save directly
      chrome.runtime.sendMessage({ action: 'savePrompt', prompt });
    }
  });
  
  document.body.appendChild(saveBtn);
}

// Add save button on supported sites
if (window.location.hostname === 'chat.openai.com' || 
    window.location.hostname === 'gemini.google.com') {
  addFloatingSaveButton();
}

console.log('AI Prompt Saver content script loaded');
