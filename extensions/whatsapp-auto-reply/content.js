let isAutoReplyEnabled = false;
let replyMessages = [];
let processedMessages = new Set();

// Load settings
chrome.storage.local.get(['autoReplyEnabled', 'replyMessages'], (data) => {
  isAutoReplyEnabled = data.autoReplyEnabled || false;
  replyMessages = data.replyMessages || [];
});

// Listen for storage changes
chrome.storage.onChanged.addListener((changes) => {
  if (changes.autoReplyEnabled) {
    isAutoReplyEnabled = changes.autoReplyEnabled.newValue;
  }
  if (changes.replyMessages) {
    replyMessages = changes.replyMessages.newValue || [];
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
    setTimeout(() => sendReply(matchingReply.message), matchingReply.delay * 1000);
  }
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
