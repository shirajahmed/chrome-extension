document.addEventListener('DOMContentLoaded', async () => {
  const enableToggle = document.getElementById('enableAutoReply');
  const messageList = document.getElementById('messageList');
  
  // Load saved settings
  const data = await chrome.storage.local.get(['autoReplyEnabled', 'replyMessages']);
  enableToggle.checked = data.autoReplyEnabled || false;
  
  displayMessages(data.replyMessages || []);
  
  // Toggle auto reply
  enableToggle.addEventListener('change', () => {
    chrome.storage.local.set({ autoReplyEnabled: enableToggle.checked });
  });
  
  // Add new message
  document.getElementById('addMessage').addEventListener('click', async () => {
    const keyword = document.getElementById('keyword').value;
    const message = document.getElementById('message').value;
    const delay = parseInt(document.getElementById('delay').value) || 5;
    
    if (!message) return;
    
    const data = await chrome.storage.local.get(['replyMessages']);
    const messages = data.replyMessages || [];
    
    messages.push({ keyword, message, delay, id: Date.now() });
    await chrome.storage.local.set({ replyMessages: messages });
    
    displayMessages(messages);
    document.getElementById('keyword').value = '';
    document.getElementById('message').value = '';
  });
  
  function displayMessages(messages) {
    messageList.innerHTML = messages.map(msg => `
      <div class="message-item">
        <strong>Keyword:</strong> ${msg.keyword || 'Any'}<br>
        <strong>Message:</strong> ${msg.message}<br>
        <strong>Delay:</strong> ${msg.delay}s
        <button onclick="removeMessage(${msg.id})">Remove</button>
      </div>
    `).join('');
  }
  
  window.removeMessage = async (id) => {
    const data = await chrome.storage.local.get(['replyMessages']);
    const messages = (data.replyMessages || []).filter(msg => msg.id !== id);
    await chrome.storage.local.set({ replyMessages: messages });
    displayMessages(messages);
  };
});
