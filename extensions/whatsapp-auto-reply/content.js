let isAutoReplyEnabled = false;
let replyMessages = [];
let userId = '';
let apiKey = '';
let processedMessages = new Set();
const API_URL = 'http://localhost:3001';

// Load settings
chrome.storage.local.get(['autoReplyEnabled', 'replyMessages', 'userId', 'apiKey'], (data) => {
  isAutoReplyEnabled = data.autoReplyEnabled || false;
  replyMessages = data.replyMessages || [];
  userId = data.userId || '';
  apiKey = data.apiKey || '';
});

// Listen for storage changes
chrome.storage.onChanged.addListener((changes) => {
  if (changes.autoReplyEnabled) {
    isAutoReplyEnabled = changes.autoReplyEnabled.newValue;
  }
  if (changes.replyMessages) {
    replyMessages = changes.replyMessages.newValue || [];
  }
  if (changes.userId) {
    userId = changes.userId.newValue || '';
  }
  if (changes.apiKey) {
    apiKey = changes.apiKey.newValue || '';
  }
});

// Monitor for new messages
const observer = new MutationObserver(() => {
  if (!isAutoReplyEnabled) return;
  
  const messages = document.querySelectorAll('[data-id]');
  messages.forEach(processMessage);
});

function processMessage(messageElement) {
  const messageId = messageElement.getAttribute('data-id');
  if (processedMessages.has(messageId)) return;
  
  // Check if it's an incoming message (not sent by user)
  const isIncoming = !messageElement.querySelector('[data-icon="msg-check"]');
  if (!isIncoming) return;
  
  processedMessages.add(messageId);
  
  const messageText = messageElement.querySelector('span.selectable-text')?.textContent || '';
  
  // Find matching reply
  const matchingReply = replyMessages.find(reply => 
    !reply.keyword || messageText.toLowerCase().includes(reply.keyword.toLowerCase())
  );
  
  if (matchingReply) {
    setTimeout(() => {
      sendReply(matchingReply.message);
      logAutoReply(messageText, matchingReply.message);
    }, matchingReply.delay * 1000);
  }
}

function logAutoReply(incomingText, replyText) {
  if (!userId) return;
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers['x-api-key'] = apiKey;
  const contact = document.querySelector('header span[title]')?.getAttribute('title') || 'Unknown';
  fetch(`${API_URL}/api/log-message`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ userId, contact, message: incomingText, replySent: replyText })
  }).catch(() => {});
}

function sendReply(message) {
  const messageBox = document.querySelector('[data-tab="10"]');
  if (!messageBox) return;
  
  messageBox.focus();
  document.execCommand('insertText', false, message);
  
  // Send message
  const sendButton = document.querySelector('[data-icon="send"]');
  if (sendButton) {
    sendButton.click();
  }
}

// Start observing
observer.observe(document.body, {
  childList: true,
  subtree: true
});

console.log('WhatsApp Auto Reply extension loaded');
