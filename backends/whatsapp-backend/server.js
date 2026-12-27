const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 3001;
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
app.use(express.json({ limit: '100kb' }));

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

// Initialize SQLite database
const db = new sqlite3.Database('./whatsapp_data.db');

// Create tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS auto_replies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    keyword TEXT,
    message TEXT,
    delay INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS message_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    contact TEXT,
    message TEXT,
    reply_sent TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

// Routes
app.get('/api/replies/:userId', (req, res) => {
  const userId = String(req.params.userId || '').trim().slice(0, 100);
  if (!userId) {
    return res.status(400).json({ error: 'Invalid userId' });
  }

  db.all('SELECT * FROM auto_replies WHERE user_id = ?', [userId], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to load replies' });
    }
    return res.json(rows);
  });
});

app.post('/api/replies', (req, res) => {
  const { userId, keyword, message, delay } = req.body || {};
  const safeUserId = String(userId || '').trim().slice(0, 100);
  const safeMessage = String(message || '').trim().slice(0, 2000);
  const safeKeyword = String(keyword || '').trim().slice(0, 200);
  const safeDelay = Math.min(Math.max(parseInt(delay, 10) || 5, 1), 3600);

  if (!safeUserId || !safeMessage) {
    return res.status(400).json({ error: 'userId and message are required' });
  }

  db.run(
    'INSERT INTO auto_replies (user_id, keyword, message, delay) VALUES (?, ?, ?, ?)',
    [safeUserId, safeKeyword, safeMessage, safeDelay],
    function (err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to save reply' });
      }
      return res.json({ id: this.lastID });
    }
  );
});

app.delete('/api/replies/:id', (req, res) => {
  const id = Number(req.params.id);
  const userId = String(req.query.userId || '').trim().slice(0, 100);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid reply id' });
  }
  if (!userId) {
    return res.status(400).json({ error: 'userId query parameter is required' });
  }

  db.run('DELETE FROM auto_replies WHERE id = ? AND user_id = ?', [id, userId], function (err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to delete reply' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Reply not found' });
    }
    return res.json({ deleted: this.changes });
  });
});

app.post('/api/log-message', (req, res) => {
  const { userId, contact, message, replySent } = req.body || {};
  const safeUserId = String(userId || '').trim().slice(0, 100);
  if (!safeUserId) {
    return res.status(400).json({ error: 'userId is required' });
  }

  db.run(
    'INSERT INTO message_logs (user_id, contact, message, reply_sent) VALUES (?, ?, ?, ?)',
    [
      safeUserId,
      String(contact || '').slice(0, 200),
      String(message || '').slice(0, 2000),
      String(replySent || '').slice(0, 2000)
    ],
    function (err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to log message' });
      }
      return res.json({ id: this.lastID });
    }
  );
});

app.listen(PORT, () => {
  console.log(`WhatsApp Backend running on port ${PORT}`);
});
