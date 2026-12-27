
console.log("Resume Helper content script loaded.");

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getResumeText") {
    // A real implementation would need sophisticated selectors for different job sites
    // For now, we'll assume a simple structure, like a pre-filled textarea.
    const resumeText = document.querySelector('textarea[aria-label="Resume text"]')?.value || 
                         document.body.innerText; // Fallback to all text
                         
    sendResponse({ text: resumeText.substring(0, 15000) }); // Limit size
  }
});
