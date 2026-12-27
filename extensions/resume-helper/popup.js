document.addEventListener('DOMContentLoaded', () => {
  const uploadArea = document.getElementById('uploadArea');
  const fileInput = document.getElementById('fileInput');
  const scanPageBtn = document.getElementById('scanPageBtn');
  const analysisResult = document.getElementById('analysisResult');
  const atsScore = document.getElementById('atsScore');
  const suggestionsList = document.getElementById('suggestionsList');
  const matchResult = document.getElementById('matchResult');
  const jobDescriptionInput = document.getElementById('jobDescription');
  
  const API_URL = 'http://localhost:3003';
  let currentResumeId = null;
  let currentResumeContent = null;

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
          alert("Could not find resume text on this page.");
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
    formData.append('userId', 'user123'); // Mock user ID

    showLoadingState(true);

    try {
      const response = await fetch(`${API_URL}/api/analyze-resume`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      currentResumeId = result.id;
      currentResumeContent = result.content;

      atsScore.textContent = result.atsScore;
      suggestionsList.innerHTML = result.suggestions.map(suggestion => 
        `<div class="suggestion-item">${suggestion}</div>`
      ).join('');
      
      analysisResult.style.display = 'block';

    } catch (error) {
      console.error('Error analyzing resume:', error);
      alert('Failed to analyze resume. Make sure the backend server is running.');
    } finally {
      showLoadingState(false);
    }
  }

  // Job matching
  document.getElementById('matchJobBtn').addEventListener('click', async () => {
    const jobDescription = jobDescriptionInput.value;
    if (!jobDescription || !currentResumeId) {
      alert('Please upload a resume and enter a job description first.');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/job-match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeId: currentResumeId, jobDescription }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      matchResult.innerHTML = `
        <div class="analysis-result">
          <h4>Match Score: ${result.score}%</h4>
          <p><strong>Matching Skills:</strong> ${result.matching.join(', ')}</p>
          <p><strong>Missing Keywords:</strong> ${result.missing.join(', ')}</p>
        </div>
      `;
      matchResult.style.display = 'block';

    } catch (error) {
      console.error('Error matching job:', error);
      alert('Failed to match job description.');
    }
  });

  // AI Rewrite
  document.getElementById('rewriteBtn').addEventListener('click', async () => {
    if (!currentResumeContent) {
        alert('Please analyze a resume first.');
        return;
    }
    const textToRewrite = prompt("Enter the text to rewrite (defaults to first 200 chars of resume):

", currentResumeContent.substring(0, 200));
    
    if (!textToRewrite) return;

    try {
        const response = await fetch(`${API_URL}/api/ai-rewrite`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: textToRewrite, style: 'professional' }),
        });
        const result = await response.json();
        alert(`AI Rewrite Suggestion:\n\n${result.rewritten}`);
    } catch (error) {
        console.error('Error with AI rewrite:', error);
        alert('Failed to get AI rewrite suggestion.');
    }
  });

  // Grammar Check
  document.getElementById('grammarCheckBtn').addEventListener('click', async () => {
    if (!currentResumeContent) {
        alert('Please analyze a resume first.');
        return;
    }
    try {
        const response = await fetch(`${API_URL}/api/grammar-check`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: currentResumeContent }),
        });
        const result = await response.json();
        const issues = result.issues.map(issue => `• ${issue.suggestion} (was: "${issue.text}")`).join('\n');
        alert(issues.length > 0 ? `Grammar issues found:\n\n${issues}` : 'No grammar issues found!');
    } catch (error) {
        console.error('Error with grammar check:', error);
        alert('Failed to perform grammar check.');
    }
  });

  function showLoadingState(isLoading) {
    if (isLoading) {
      uploadArea.innerHTML = '<div class="loader"></div>';
    } else {
      uploadArea.innerHTML = 'Drag & Drop Resume or Click to Upload';
    }
  }
  
  // Template selection (remains mock for now)
  document.querySelectorAll('.template-item').forEach(item => {
    item.addEventListener('click', () => {
      const template = item.dataset.template;
      alert(`Selected ${template} template. This would open template editor in full implementation.`);
    });
  });
});
