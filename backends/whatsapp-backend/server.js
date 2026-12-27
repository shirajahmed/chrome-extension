const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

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
  const { userId } = req.params;
  
  db.all('SELECT * FROM auto_replies WHERE user_id = ?', [userId], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.post('/api/replies', (req, res) => {
  const { userId, keyword, message, delay } = req.body;
  
  db.run(
    'INSERT INTO auto_replies (user_id, keyword, message, delay) VALUES (?, ?, ?, ?)',
    [userId, keyword, message, delay],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ id: this.lastID });
    }
  );
});

app.delete('/api/replies/:id', (req, res) => {
  const { id } = req.params;
  
  db.run('DELETE FROM auto_replies WHERE id = ?', [id], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ deleted: this.changes });
  });
});

app.post('/api/log-message', (req, res) => {
  const { userId, contact, message, replySent } = req.body;
  
  db.run(
    'INSERT INTO message_logs (user_id, contact, message, reply_sent) VALUES (?, ?, ?, ?)',
    [userId, contact, message, replySent],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ id: this.lastID });
    }
  );
});

app.listen(PORT, () => {
  console.log(`WhatsApp Backend running on port ${PORT}`);
});
