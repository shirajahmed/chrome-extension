document.addEventListener('DOMContentLoaded', async () => {
  const uploadArea = document.getElementById('uploadArea');
  const fileInput = document.getElementById('fileInput');
  const scanPageBtn = document.getElementById('scanPageBtn');
  const analysisResult = document.getElementById('analysisResult');
  const atsScore = document.getElementById('atsScore');
  const suggestionsList = document.getElementById('suggestionsList');
  const matchResult = document.getElementById('matchResult');
  const jobDescriptionInput = document.getElementById('jobDescription');
  
  let API_URL = 'http://localhost:3003';
  let currentResumeId = null;
  let currentResumeContent = null;
  let currentUserId = null;
  let currentApiKey = '';

  const statusEl = document.createElement('div');
  statusEl.style.cssText = 'display:none;margin:8px 0;padding:8px;border-radius:4px;font-size:12px;white-space:pre-wrap;';
  document.body.insertBefore(statusEl, document.body.children[1] || null);
  function showStatus(msg, isError = false) {
    statusEl.textContent = msg;
    statusEl.style.display = 'block';
    statusEl.style.background = isError ? '#fdecea' : '#e8f5e9';
    statusEl.style.color = isError ? '#b71c1c' : '#1b5e20';
  }

  async function ensureAuthContext() {
    const data = await chrome.storage.local.get(['userId', 'apiKey', 'apiUrl']);
    if (!data.userId) {
      currentUserId = crypto.randomUUID ? crypto.randomUUID() : `user-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      await chrome.storage.local.set({ userId: currentUserId });
    } else {
      currentUserId = data.userId;
    }
    currentApiKey = data.apiKey || '';
    if (data.apiUrl) API_URL = data.apiUrl;
  }

  function getAuthHeaders(extra = {}) {
    return currentApiKey ? { ...extra, 'x-api-key': currentApiKey } : extra;
  }

  await ensureAuthContext();

  // File upload handling
  uploadArea.addEventListener('click', () => fileInput.click());
  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
  });
  uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
  });
  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  });
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  });

  // Scan page button
  scanPageBtn.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      chrome.tabs.sendMessage(tab.id, { action: "getResumeText" }, (response) => {
        if (response && response.text) {
          // Create a file from the text and analyze it
          const resumeFile = new File([response.text], "scanned-resume.txt", { type: "text/plain" });
          handleFile(resumeFile);
        } else {
          showStatus('Could not find resume text on this page.', true);
        }
      });
    }
  });

  function handleFile(file) {
    analyzeResume(file);
  }

  async function analyzeResume(file) {
    const formData = new FormData();
    formData.append('resume', file);
    formData.append('userId', currentUserId);

    showLoadingState(true);

    try {
      const response = await fetch(`${API_URL}/api/analyze-resume`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      currentResumeId = result.id;
      currentResumeContent = result.content;

      atsScore.textContent = result.atsScore;
      suggestionsList.replaceChildren(
        ...result.suggestions.map(suggestion => {
          const item = document.createElement('div');
          item.className = 'suggestion-item';
          item.textContent = suggestion;
          return item;
        })
      );
      
      analysisResult.style.display = 'block';

    } catch (error) {
      console.error('Error analyzing resume:', error);
      showStatus('Failed to analyze resume. Make sure the backend server is running.', true);
    } finally {
      showLoadingState(false);
    }
  }

  // Job matching
  document.getElementById('matchJobBtn').addEventListener('click', async () => {
    const jobDescription = jobDescriptionInput.value;
    if (!jobDescription || !currentResumeId) {
      showStatus('Please upload a resume and enter a job description first.', true);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/job-match`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ resumeId: currentResumeId, userId: currentUserId, jobDescription }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      const wrapper = document.createElement('div');
      wrapper.className = 'analysis-result';

      const heading = document.createElement('h4');
      heading.textContent = `Match Score: ${result.score}%`;

      const matchingP = document.createElement('p');
      const matchingLabel = document.createElement('strong');
      matchingLabel.textContent = 'Matching Skills: ';
      matchingP.append(matchingLabel, document.createTextNode(result.matching.join(', ')));

      const missingP = document.createElement('p');
      const missingLabel = document.createElement('strong');
      missingLabel.textContent = 'Missing Keywords: ';
      missingP.append(missingLabel, document.createTextNode(result.missing.join(', ')));

      wrapper.append(heading, matchingP, missingP);
      matchResult.replaceChildren(wrapper);
      matchResult.style.display = 'block';

    } catch (error) {
      console.error('Error matching job:', error);
      showStatus('Failed to match job description.', true);
    }
  });

  // AI Rewrite
  document.getElementById('rewriteBtn').addEventListener('click', async () => {
    if (!currentResumeContent) {
        showStatus('Please analyze a resume first.', true);
        return;
    }
    const textToRewrite = jobDescriptionInput.value.trim() || currentResumeContent.substring(0, 500);

    try {
        const response = await fetch(`${API_URL}/api/ai-rewrite`, {
            method: 'POST',
            headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ text: textToRewrite, style: 'professional' }),
        });
        const result = await response.json();
        showStatus(`Rewrite Suggestion:\n${result.rewritten}\n\nNotes: ${(result.improvements || []).join('; ')}`);
    } catch (error) {
        console.error('Error with AI rewrite:', error);
        showStatus('Failed to get AI rewrite suggestion.', true);
    }
  });

  // Grammar Check
  document.getElementById('grammarCheckBtn').addEventListener('click', async () => {
    if (!currentResumeContent) {
        showStatus('Please analyze a resume first.', true);
        return;
    }
    try {
        const response = await fetch(`${API_URL}/api/grammar-check`, {
            method: 'POST',
            headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({ text: currentResumeContent }),
        });
        const result = await response.json();
        const issues = (result.issues || []).map(issue => `• Line ${issue.line}: ${issue.suggestion} (was: "${issue.text}")`).join('\n');
        showStatus(issues.length > 0 ? `Grammar issues found:\n${issues}` : 'No grammar issues found!');
    } catch (error) {
        console.error('Error with grammar check:', error);
        showStatus('Failed to perform grammar check.', true);
    }
  });

  function showLoadingState(isLoading) {
    if (isLoading) {
      uploadArea.innerHTML = '<div class="loader"></div>';
    } else {
      uploadArea.innerHTML = 'Drag & Drop Resume or Click to Upload';
    }
  }
  
  // Template selection (fetches structured sections from backend)
  document.querySelectorAll('.template-item').forEach(item => {
    item.addEventListener('click', async () => {
      const templateName = item.dataset.template;
      try {
        const response = await fetch(`${API_URL}/api/templates`, { headers: getAuthHeaders() });
        const templates = await response.json();
        const found = templates.find(t => t.name.toLowerCase() === templateName);
        if (found) {
          showStatus(`${found.name} Template: ${found.description}\nSections: ${found.sections.join(' → ')}`);
        }
      } catch {
        showStatus(`Selected ${templateName} template. Start resume-backend on port 3003 to view sections.`);
      }
    });
  });
});
