const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { jsPDF } = require('jspdf');

const app = express();
const PORT = process.env.PORT || 3002;
const API_KEY = process.env.API_KEY || '';
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const uploadsDir = path.resolve(__dirname, 'uploads');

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
app.use(express.json({ limit: '15mb' }));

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

// Create uploads directory
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

function resolveSafeUploadPath(imagePath) {
  if (!imagePath || typeof imagePath !== 'string') return null;
  const resolved = path.resolve(__dirname, imagePath);
  if (!resolved.startsWith(uploadsDir + path.sep)) return null;
  return resolved;
}

// Initialize SQLite database
const db = new sqlite3.Database('./screenshots_data.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS screenshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT,
    title TEXT,
    url TEXT,
    notes TEXT,
    tags TEXT,
    folder TEXT,
    image_path TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

// Routes
app.get('/api/screenshots/:userId', (req, res) => {
  const userId = String(req.params.userId || '').trim().slice(0, 100);
  if (!userId) {
    return res.status(400).json({ error: 'Invalid userId' });
  }

  db.all('SELECT * FROM screenshots WHERE user_id = ? ORDER BY created_at DESC', [userId], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to load screenshots' });
    }
    return res.json(rows);
  });
});

app.post('/api/screenshots', (req, res) => {
  try {
    const { userId, title, url, notes, tags, folder, imageData } = req.body || {};
    const safeUserId = String(userId || '').trim().slice(0, 100);
    if (!safeUserId) {
      return res.status(400).json({ error: 'Missing userId' });
    }
    if (typeof imageData !== 'string' || !imageData.startsWith('data:image/png;base64,')) {
      return res.status(400).json({ error: 'imageData must be a base64 PNG data URL' });
    }

    const base64Payload = imageData.slice('data:image/png;base64,'.length);
    const imageBuffer = Buffer.from(base64Payload, 'base64');
    if (imageBuffer.length === 0 || imageBuffer.length > MAX_IMAGE_BYTES) {
      return res.status(400).json({ error: 'Invalid or oversized image data' });
    }

    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-screenshot.png`;
    const relativePath = `uploads/${filename}`;
    const fullPath = path.join(uploadsDir, filename);

    fs.writeFileSync(fullPath, imageBuffer);

    const safeTags = Array.isArray(tags) ? tags.map((t) => String(t).slice(0, 50)).slice(0, 20) : [];

    db.run(
      'INSERT INTO screenshots (user_id, title, url, notes, tags, folder, image_path) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        safeUserId,
        String(title || '').slice(0, 300),
        String(url || '').slice(0, 2000),
        String(notes || '').slice(0, 5000),
        JSON.stringify(safeTags),
        String(folder || 'Default').slice(0, 100),
        relativePath
      ],
      function (err) {
        if (err) {
          if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
          return res.status(500).json({ error: 'Failed to save screenshot' });
        }
        return res.json({ id: this.lastID, imagePath: relativePath });
      }
    );
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Failed to process screenshot' });
  }
});

app.delete('/api/screenshots/:id', (req, res) => {
  const id = Number(req.params.id);
  const userId = String(req.query.userId || '').trim().slice(0, 100);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid screenshot id' });
  }
  if (!userId) {
    return res.status(400).json({ error: 'userId query parameter is required' });
  }

  db.get('SELECT image_path FROM screenshots WHERE id = ? AND user_id = ?', [id, userId], (err, row) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!row) {
      return res.status(404).json({ error: 'Screenshot not found' });
    }

    const safePath = resolveSafeUploadPath(row.image_path);
    if (safePath && fs.existsSync(safePath)) {
      fs.unlinkSync(safePath);
    }

    db.run('DELETE FROM screenshots WHERE id = ? AND user_id = ?', [id, userId], function (deleteErr) {
      if (deleteErr) {
        return res.status(500).json({ error: 'Failed to delete screenshot' });
      }
      return res.json({ deleted: this.changes });
    });
  });
});

app.post('/api/export-pdf/:userId', (req, res) => {
  const userId = String(req.params.userId || '').trim().slice(0, 100);
  if (!userId) {
    return res.status(400).json({ error: 'Invalid userId' });
  }

  db.all('SELECT * FROM screenshots WHERE user_id = ? ORDER BY created_at DESC', [userId], async (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to export screenshots' });
    }

    if (rows.length === 0) {
      return res.status(404).json({ message: 'No screenshots to export.' });
    }

    const doc = new jsPDF();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (i > 0) doc.addPage();

      doc.setFontSize(16);
      doc.text(row.title || 'Untitled', 10, 20);

      doc.setFontSize(10);
      doc.text(`URL: ${row.url || ''}`, 10, 30);
      doc.text(`Date: ${new Date(row.created_at).toLocaleString()}`, 10, 35);

      doc.setFontSize(12);
      doc.text('Notes:', 10, 45);
      const notes = doc.splitTextToSize(row.notes || 'No notes.', 180);
      doc.text(notes, 10, 50);

      const safePath = resolveSafeUploadPath(row.image_path);
      if (safePath && fs.existsSync(safePath)) {
        const imageBuffer = fs.readFileSync(safePath);
        doc.addImage(imageBuffer, 'PNG', 10, 80, 180, 100);
      }
    }

    const pdfBuffer = doc.output('arraybuffer');

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Length': pdfBuffer.byteLength,
      'Content-Disposition': 'attachment; filename="screenshots.pdf"',
    });

    return res.send(Buffer.from(pdfBuffer));
  });
});

app.listen(PORT, () => {
  console.log(`Screenshot Backend running on port ${PORT}`);
});
