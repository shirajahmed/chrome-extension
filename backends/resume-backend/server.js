const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const pdfParse = require('pdf-parse');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3003;
const API_KEY = process.env.API_KEY || '';
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        origin.startsWith('chrome-extension://') ||
        origin.startsWith('http://localhost:') ||
        ALLOWED_ORIGINS.includes(origin)
      ) {
        callback(null, true);
      } else {
        callback(new Error('Origin not allowed by CORS'));
      }
    }
  })
);
app.use(express.json({ limit: '1mb' }));

// Optional API key auth middleware (enforced when API_KEY env is set)
app.use('/api', (req, res, next) => {
  if (!API_KEY) return next();
  if (req.header('x-api-key') !== API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  return next();
});

// Simple in-memory rate limiter (60 requests/min per IP)
const rateLimits = new Map();
app.use('/api', (req, res, next) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const entry = rateLimits.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimits.set(ip, { count: 1, resetAt: now + 60_000 });
    return next();
  }
  if (entry.count >= 60) {
    return res.status(429).json({ error: 'Too many requests' });
  }
  entry.count += 1;
  return next();
});

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer with size & type restrictions
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.txt', '.doc', '.docx']);
const upload = multer({
  dest: uploadsDir,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ALLOWED_EXTENSIONS.has(ext) || file.mimetype === 'application/pdf' || file.mimetype === 'text/plain') {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Allowed: PDF, TXT, DOC, DOCX'));
    }
  }
});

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
  const file = req.file;
  try {
    const userId = String(req.body?.userId || '').trim().slice(0, 100);
    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    if (!userId) {
      return res.status(400).json({ error: 'Missing userId' });
    }

    let content = '';
    if (file.mimetype === 'application/pdf' || path.extname(file.originalname || '').toLowerCase() === '.pdf') {
      const dataBuffer = fs.readFileSync(file.path);
      const pdfData = await pdfParse(dataBuffer);
      content = pdfData.text || '';
    } else {
      content = fs.readFileSync(file.path, 'utf8');
    }

    // Calculate ATS score & suggestions
    const atsScore = calculateATSScore(content);
    const suggestions = generateSuggestions(content, atsScore);

    // Save to database
    db.run(
      'INSERT INTO resumes (user_id, filename, content, ats_score, suggestions) VALUES (?, ?, ?, ?, ?)',
      [userId, path.basename(file.originalname || 'resume'), content, atsScore, JSON.stringify(suggestions)],
      function (err) {
        if (err) {
          return res.status(500).json({ error: 'Failed to save resume analysis' });
        }

        return res.json({
          id: this.lastID,
          atsScore,
          suggestions,
          content: content.substring(0, 500) + (content.length > 500 ? '...' : '')
        });
      }
    );
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to analyze resume' });
  } finally {
    if (file && file.path && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
  }
});

app.post('/api/job-match', (req, res) => {
  const { resumeId, userId, jobDescription } = req.body || {};
  const id = Number(resumeId);
  const safeUserId = String(userId || '').trim().slice(0, 100);
  if (!Number.isInteger(id) || id <= 0 || !safeUserId || typeof jobDescription !== 'string' || !jobDescription.trim()) {
    return res.status(400).json({ error: 'Valid resumeId, userId, and jobDescription are required' });
  }

  db.get('SELECT content FROM resumes WHERE id = ? AND user_id = ?', [id, safeUserId], (err, resume) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!resume) {
      return res.status(404).json({ error: 'Resume not found' });
    }

    const matchResult = analyzeJobMatch(resume.content, jobDescription.slice(0, 20000));

    db.run(
      'INSERT INTO job_matches (resume_id, job_description, match_score, missing_keywords, matching_skills) VALUES (?, ?, ?, ?, ?)',
      [id, jobDescription.slice(0, 20000), matchResult.score, JSON.stringify(matchResult.missing), JSON.stringify(matchResult.matching)],
      function (insertErr) {
        if (insertErr) {
          return res.status(500).json({ error: 'Failed to save job match' });
        }
        return res.json(matchResult);
      }
    );
  });
});

const COMMON_SPELLING_FIXES = {
  recieve: 'receive',
  teh: 'the',
  seperate: 'separate',
  occured: 'occurred',
  adress: 'address',
  managment: 'management',
  experiance: 'experience',
  responsable: 'responsible',
  developement: 'development',
  enviroment: 'environment',
  succesful: 'successful',
  acheive: 'achieve',
  acomplish: 'accomplish',
  profesional: 'professional',
  comunication: 'communication',
  langauge: 'language',
  proficienty: 'proficiency',
  definately: 'definitely'
};

app.post('/api/grammar-check', (req, res) => {
  const { text } = req.body || {};
  if (typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'Text is required' });
  }

  const issues = [];
  const lines = text.slice(0, 20000).split(/\r?\n/);

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;

    for (const [wrong, right] of Object.entries(COMMON_SPELLING_FIXES)) {
      const re = new RegExp(`\\b${wrong}\\b`, 'gi');
      if (re.test(line)) {
        issues.push({ type: 'spelling', text: wrong, suggestion: right, line: lineNum });
      }
    }

    const dupMatch = line.match(/\b(\w+)\s+\1\b/i);
    if (dupMatch) {
      issues.push({ type: 'grammar', text: dupMatch[0], suggestion: dupMatch[1], line: lineNum });
    }

    if (/\bi have work\b/i.test(line)) {
      issues.push({ type: 'grammar', text: 'I have work', suggestion: 'I have worked', line: lineNum });
    }
    if (/\s{2,}/.test(line.trim())) {
      issues.push({ type: 'formatting', text: 'multiple spaces', suggestion: 'Use a single space', line: lineNum });
    }
    if (/\bresponsible for\b/i.test(line)) {
      issues.push({
        type: 'style',
        text: 'responsible for',
        suggestion: 'Start with a strong action verb (e.g. Led, Built, Managed)',
        line: lineNum
      });
    }
  });

  res.json({ issues, totalCheckedLines: lines.length });
});

app.post('/api/ai-rewrite', (req, res) => {
  const { text, style = 'professional' } = req.body || {};
  if (typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: 'Text is required' });
  }
  const safeText = text.trim().slice(0, 5000);
  const improvements = [];

  const verbMap = {
    managed: 'orchestrated',
    led: 'spearheaded',
    'worked on': 'engineered',
    helped: 'supported',
    made: 'developed',
    did: 'executed',
    used: 'leveraged',
    improved: 'optimized',
    fixed: 'resolved',
    started: 'launched',
    built: 'architected'
  };

  let rewritten = safeText;
  for (const [weak, strong] of Object.entries(verbMap)) {
    const re = new RegExp(`\\b${weak}\\b`, 'gi');
    if (re.test(rewritten)) {
      rewritten = rewritten.replace(re, (m) => (m[0] === m[0].toUpperCase() ? strong[0].toUpperCase() + strong.slice(1) : strong));
      improvements.push(`Replaced "${weak}" with "${strong}"`);
    }
  }

  if (/\bresponsible for\s+/i.test(rewritten)) {
    rewritten = rewritten.replace(/\bresponsible for\s+/gi, '');
    improvements.push('Removed passive "responsible for" phrasing');
  }

  if (style === 'concise') {
    const before = rewritten;
    rewritten = rewritten
      .replace(/\b(in order to)\b/gi, 'to')
      .replace(/\b(a variety of)\b/gi, 'multiple')
      .replace(/\b(due to the fact that)\b/gi, 'because')
      .replace(/\s{2,}/g, ' ');
    if (rewritten !== before) improvements.push('Tightened wordy phrases for conciseness');
  }

  if (improvements.length === 0) {
    improvements.push('Text already uses concise phrasing; consider adding measurable metrics (e.g. %, $, time saved)');
  }

  res.json({
    original: safeText,
    rewritten,
    style,
    improvements
  });
});

app.get('/api/templates', (req, res) => {
  const templates = [
    {
      id: 1,
      name: 'Modern',
      category: 'professional',
      description: 'Clean single-column ATS-friendly layout for tech and product roles',
      sections: ['Header & Links', 'Summary', 'Technical Skills', 'Experience', 'Projects', 'Education']
    },
    {
      id: 2,
      name: 'Classic',
      category: 'traditional',
      description: 'Conservative chronological layout suited for finance, law, and enterprise roles',
      sections: ['Contact Info', 'Objective', 'Experience', 'Education', 'Certifications', 'Skills']
    },
    {
      id: 3,
      name: 'Creative',
      category: 'design',
      description: 'Portfolio-forward structure highlighting case studies and shipped work',
      sections: ['Header & Portfolio', 'Profile', 'Featured Work', 'Experience', 'Tools & Skills', 'Education']
    }
  ];

  res.json(templates);
});

function calculateATSScore(content) {
  const words = content.toLowerCase().split(/\s+/);
  const foundKeywords = atsKeywords.filter(keyword =>
    words.some(word => word.includes(keyword))
  );

  const baseScore = Math.min((foundKeywords.length / atsKeywords.length) * 100, 85);

  let bonus = 0;
  if (content.includes('@')) bonus += 5;
  if (content.match(/\d{3}[-.]?\d{3}[-.]?\d{4}/)) bonus += 5;
  if (content.includes('linkedin.com')) bonus += 3;
  if (content.match(/\d+\s+years?/i)) bonus += 5;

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
  if (jobKeywords.length === 0) {
    return { score: 0, matching: [], missing: [], totalKeywords: 0 };
  }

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

// Multer & CORS error handler
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message) {
    return res.status(400).json({ error: err.message });
  }
  return next(err);
});

app.listen(PORT, () => {
  console.log(`Resume Backend running on port ${PORT}`);
});
