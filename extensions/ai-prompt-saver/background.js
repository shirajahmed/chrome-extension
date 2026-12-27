chrome.runtime.onInstalled.addListener(() => {
  console.log('AI Prompt Saver extension installed');
});

// Handle messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'savePrompt') {
    // Auto-save prompt from content script
    chrome.storage.local.get(['savedPrompts'], (data) => {
      const prompts = data.savedPrompts || [];
      const prompt = {
        id: Date.now(),
        title: `Auto-saved ${new Date().toLocaleTimeString()}`,
        text: request.prompt,
        category: 'general',
        tags: ['auto-saved'],
        createdAt: new Date().toISOString(),
        usageCount: 0
      };
      
      prompts.push(prompt);
      chrome.storage.local.set({ savedPrompts: prompts });
    });
  }
});
