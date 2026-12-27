const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3004;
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

// Initialize SQLite database
const db = new sqlite3.Database('./prompts_data.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS prompts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    client_id TEXT,
    title TEXT NOT NULL,
    text TEXT NOT NULL,
    category TEXT DEFAULT 'general',
    tags TEXT DEFAULT '[]',
    usage_count INTEGER DEFAULT 0,
    is_public INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, client_id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS shares (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

function parseTags(raw) {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// Get all prompts for a user
app.get('/api/prompts/:userId', (req, res) => {
  const userId = String(req.params.userId || '').trim().slice(0, 100);
  if (!userId) {
    return res.status(400).json({ error: 'Invalid userId' });
  }

  db.all('SELECT * FROM prompts WHERE user_id = ? ORDER BY created_at DESC', [userId], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to load prompts' });
    }
    return res.json(
      rows.map((r) => ({
        id: r.client_id || r.id,
        dbId: r.id,
        title: r.title,
        text: r.text,
        category: r.category,
        tags: parseTags(r.tags),
        usageCount: r.usage_count,
        isPublic: Boolean(r.is_public),
        createdAt: r.created_at
      }))
    );
  });
});

// Sync a batch of prompts from extension
app.post('/api/prompts/sync', (req, res) => {
  const { userId, prompts } = req.body || {};
  const safeUserId = String(userId || '').trim().slice(0, 100);
  if (!safeUserId || !Array.isArray(prompts)) {
    return res.status(400).json({ error: 'userId and prompts array are required' });
  }

  const stmt = db.prepare(
    `INSERT INTO prompts (user_id, client_id, title, text, category, tags, usage_count, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, client_id) DO UPDATE SET
       title = excluded.title,
       text = excluded.text,
       category = excluded.category,
       tags = excluded.tags,
       usage_count = excluded.usage_count`
  );

  db.serialize(() => {
    for (const p of prompts.slice(0, 500)) {
      const title = String(p?.title || '').trim().slice(0, 200);
      const text = String(p?.text || '').trim().slice(0, 10000);
      if (!title || !text) continue;
      const clientId = String(p?.id || `${Date.now()}-${Math.random().toString(36).slice(2)}`).slice(0, 100);
      const category = String(p?.category || 'general').slice(0, 50);
      const tags = Array.isArray(p?.tags) ? p.tags.map((t) => String(t).slice(0, 50)).slice(0, 20) : [];
      const usageCount = Math.max(parseInt(p?.usageCount, 10) || 0, 0);
      const createdAt = p?.createdAt ? String(p.createdAt) : new Date().toISOString();
      stmt.run([safeUserId, clientId, title, text, category, JSON.stringify(tags), usageCount, createdAt]);
    }

    stmt.finalize((err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to sync prompts' });
      }
      db.all('SELECT * FROM prompts WHERE user_id = ? ORDER BY created_at DESC', [safeUserId], (selErr, rows) => {
        if (selErr) {
          return res.status(500).json({ error: 'Synced but failed to reload prompts' });
        }
        return res.json({
          synced: rows.length,
          prompts: rows.map((r) => ({
            id: r.client_id || r.id,
            title: r.title,
            text: r.text,
            category: r.category,
            tags: parseTags(r.tags),
            usageCount: r.usage_count,
            isPublic: Boolean(r.is_public),
            createdAt: r.created_at
          }))
        });
      });
    });
  });
});

// Publish a prompt to the marketplace
app.post('/api/prompts/publish', (req, res) => {
  const { userId, title, text, category, tags } = req.body || {};
  const safeUserId = String(userId || '').trim().slice(0, 100);
  const safeTitle = String(title || '').trim().slice(0, 200);
  const safeText = String(text || '').trim().slice(0, 10000);
  if (!safeUserId || !safeTitle || !safeText) {
    return res.status(400).json({ error: 'userId, title, and text are required' });
  }
  const safeCategory = String(category || 'general').slice(0, 50);
  const safeTags = Array.isArray(tags) ? tags.map((t) => String(t).slice(0, 50)).slice(0, 20) : [];
  const clientId = `pub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  db.run(
    `INSERT INTO prompts (user_id, client_id, title, text, category, tags, is_public)
     VALUES (?, ?, ?, ?, ?, ?, 1)`,
    [safeUserId, clientId, safeTitle, safeText, safeCategory, JSON.stringify(safeTags)],
    function (err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to publish prompt' });
      }
      return res.json({ id: clientId, dbId: this.lastID });
    }
  );
});

// Browse public marketplace prompts
app.get('/api/marketplace', (req, res) => {
  db.all(
    'SELECT client_id, id, title, text, category, tags, usage_count, created_at FROM prompts WHERE is_public = 1 ORDER BY created_at DESC LIMIT 50',
    [],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to load marketplace' });
      }
      return res.json(
        rows.map((r) => ({
          id: r.client_id || r.id,
          title: r.title,
          text: r.text,
          category: r.category,
          tags: parseTags(r.tags),
          usageCount: r.usage_count,
          createdAt: r.created_at
        }))
      );
    }
  );
});

// Create a shareable link for a user's prompts
app.post('/api/share', (req, res) => {
  const { userId } = req.body || {};
  const safeUserId = String(userId || '').trim().slice(0, 100);
  if (!safeUserId) {
    return res.status(400).json({ error: 'userId is required' });
  }
  const token = crypto.randomBytes(12).toString('hex');

  db.run('INSERT INTO shares (token, user_id) VALUES (?, ?)', [token, safeUserId], (err) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to create share link' });
    }
    const shareUrl = `${req.protocol}://${req.get('host')}/api/share/${token}`;
    return res.json({ token, shareUrl });
  });
});

// Read a shared prompt collection
app.get('/api/share/:token', (req, res) => {
  const token = String(req.params.token || '').trim();
  if (!/^[a-f0-9]{24}$/.test(token)) {
    return res.status(400).json({ error: 'Invalid share token' });
  }

  db.get('SELECT user_id FROM shares WHERE token = ?', [token], (err, share) => {
    if (err || !share) {
      return res.status(404).json({ error: 'Share link not found' });
    }
    db.all(
      'SELECT title, text, category, tags, created_at FROM prompts WHERE user_id = ? ORDER BY created_at DESC',
      [share.user_id],
      (selErr, rows) => {
        if (selErr) {
          return res.status(500).json({ error: 'Failed to load shared prompts' });
        }
        return res.json(
          rows.map((r) => ({
            title: r.title,
            text: r.text,
            category: r.category,
            tags: parseTags(r.tags),
            createdAt: r.created_at
          }))
        );
      }
    );
  });
});

app.listen(PORT, () => {
  console.log(`Prompt Backend running on port ${PORT}`);
});
