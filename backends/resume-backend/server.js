const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const pdfParse = require('pdf-parse');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3003;

app.use(cors());
app.use(express.json());

// Configure multer
const upload = multer({ dest: 'uploads/' });

// Initialize SQLite database
const db = new sqlite3.Database('./resume_data.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS resumes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    filename TEXT,
    content TEXT,
    ats_score INTEGER,
    suggestions TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  
  db.run(`CREATE TABLE IF NOT EXISTS job_matches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    resume_id INTEGER,
    job_description TEXT,
    match_score INTEGER,
    missing_keywords TEXT,
    matching_skills TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

// Mock ATS keywords for scoring
const atsKeywords = [
  'javascript', 'python', 'react', 'node.js', 'sql', 'git', 'aws', 'docker',
  'leadership', 'teamwork', 'communication', 'problem-solving', 'agile',
  'bachelor', 'master', 'degree', 'certification', 'experience', 'years'
];

// Routes
app.post('/api/analyze-resume', upload.single('resume'), async (req, res) => {
  try {
    const { userId } = req.body;
    const file = req.file;
    
    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    let content = '';
    
    if (file.mimetype === 'application/pdf') {
      const dataBuffer = fs.readFileSync(file.path);
      const pdfData = await pdfParse(dataBuffer);
      content = pdfData.text;
    } else {
      content = fs.readFileSync(file.path, 'utf8');
    }
    
    // Calculate ATS score
    const atsScore = calculateATSScore(content);
    
    // Generate suggestions
    const suggestions = generateSuggestions(content, atsScore);
    
    // Save to database
    db.run(
      'INSERT INTO resumes (user_id, filename, content, ats_score, suggestions) VALUES (?, ?, ?, ?, ?)',
      [userId, file.originalname, content, atsScore, JSON.stringify(suggestions)],
      function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        
        res.json({
          id: this.lastID,
          atsScore,
          suggestions,
          content: content.substring(0, 500) + '...'
        });
      }
    );
    
    // Clean up uploaded file
    fs.unlinkSync(file.path);
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/job-match', (req, res) => {
  const { resumeId, jobDescription } = req.body;
  
  // Get resume content
  db.get('SELECT content FROM resumes WHERE id = ?', [resumeId], (err, resume) => {
    if (err || !resume) {
      res.status(404).json({ error: 'Resume not found' });
      return;
    }
    
    const matchResult = analyzeJobMatch(resume.content, jobDescription);
    
    // Save match result
    db.run(
      'INSERT INTO job_matches (resume_id, job_description, match_score, missing_keywords, matching_skills) VALUES (?, ?, ?, ?, ?)',
      [resumeId, jobDescription, matchResult.score, JSON.stringify(matchResult.missing), JSON.stringify(matchResult.matching)],
      function(err) {
        if (err) {
          res.status(500).json({ error: err.message });
          return;
        }
        
        res.json(matchResult);
      }
    );
  });
});

app.post('/api/grammar-check', (req, res) => {
  const { text } = req.body;
  
  // Mock grammar check
  const issues = [
    { type: 'spelling', text: 'recieve', suggestion: 'receive', line: 1 },
    { type: 'grammar', text: 'I have work', suggestion: 'I have worked', line: 3 }
  ];
  
  res.json({ issues });
});

app.post('/api/ai-rewrite', (req, res) => {
  const { text, style } = req.body;
  
  // Mock AI rewrite
  const rewritten = text.replace(/\b(managed|led|worked on)\b/gi, (match) => {
    const alternatives = {
      'managed': 'orchestrated',
      'led': 'spearheaded',
      'worked on': 'developed'
    };
    return alternatives[match.toLowerCase()] || match;
  });
  
  res.json({ 
    original: text,
    rewritten,
    improvements: ['Used stronger action verbs', 'Improved clarity', 'Enhanced impact']
  });
});

app.get('/api/templates', (req, res) => {
  const templates = [
    { id: 1, name: 'Modern', category: 'professional', preview: '/templates/modern.png' },
    { id: 2, name: 'Classic', category: 'traditional', preview: '/templates/classic.png' },
    { id: 3, name: 'Creative', category: 'design', preview: '/templates/creative.png' }
  ];
  
  res.json(templates);
});

function calculateATSScore(content) {
  const words = content.toLowerCase().split(/\s+/);
  const foundKeywords = atsKeywords.filter(keyword => 
    words.some(word => word.includes(keyword))
  );
  
  const baseScore = Math.min((foundKeywords.length / atsKeywords.length) * 100, 85);
  
  // Additional scoring factors
  let bonus = 0;
  if (content.includes('@')) bonus += 5; // Email
  if (content.match(/\d{3}[-.]?\d{3}[-.]?\d{4}/)) bonus += 5; // Phone
  if (content.includes('linkedin.com')) bonus += 3; // LinkedIn
  if (content.match(/\d+\s+years?/i)) bonus += 5; // Experience years
  
  return Math.min(Math.round(baseScore + bonus), 100);
}

function generateSuggestions(content, score) {
  const suggestions = [];
  
  if (score < 70) {
    suggestions.push('Add more relevant keywords for your industry');
    suggestions.push('Include quantifiable achievements with numbers');
  }
  
  if (!content.includes('@')) {
    suggestions.push('Add your email address');
  }
  
  if (!content.match(/\d{3}[-.]?\d{3}[-.]?\d{4}/)) {
    suggestions.push('Include your phone number');
  }
  
  if (!content.includes('linkedin.com')) {
    suggestions.push('Add your LinkedIn profile URL');
  }
  
  suggestions.push('Use action verbs to start bullet points');
  suggestions.push('Optimize section headers for ATS scanning');
  
  return suggestions;
}

function analyzeJobMatch(resumeContent, jobDescription) {
  const resumeWords = resumeContent.toLowerCase().split(/\s+/);
  const jobWords = jobDescription.toLowerCase().split(/\s+/);
  
  const jobKeywords = [...new Set(jobWords.filter(word => word.length > 3))];
  const matching = jobKeywords.filter(keyword => 
    resumeWords.some(word => word.includes(keyword))
  );
  const missing = jobKeywords.filter(keyword => 
    !resumeWords.some(word => word.includes(keyword))
  ).slice(0, 10);
  
  const score = Math.round((matching.length / jobKeywords.length) * 100);
  
  return {
    score,
    matching: matching.slice(0, 10),
    missing,
    totalKeywords: jobKeywords.length
  };
}

app.listen(PORT, () => {
  console.log(`Resume Backend running on port ${PORT}`);
});
