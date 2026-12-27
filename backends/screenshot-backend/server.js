const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { jsPDF } = require('jspdf');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use('/uploads', express.static('uploads'));

// Create uploads directory
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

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
  const { userId } = req.params;
  db.all('SELECT * FROM screenshots WHERE user_id = ? ORDER BY created_at DESC', [userId], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.post('/api/screenshots', (req, res) => {
  const { userId, title, url, notes, tags, folder, imageData } = req.body;
  
  const imageBuffer = Buffer.from(imageData.split(',')[1], 'base64');
  const imagePath = `uploads/${Date.now()}-screenshot.png`;
  
  fs.writeFileSync(imagePath, imageBuffer);
  
  db.run(
    'INSERT INTO screenshots (user_id, title, url, notes, tags, folder, image_path) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [userId, title, url, notes, JSON.stringify(tags), folder, imagePath],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ id: this.lastID, imagePath });
    }
  );
});

app.delete('/api/screenshots/:id', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT image_path FROM screenshots WHERE id = ?', [id], (err, row) => {
    if (row && row.image_path && fs.existsSync(row.image_path)) {
      fs.unlinkSync(row.image_path);
    }
    
    db.run('DELETE FROM screenshots WHERE id = ?', [id], function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ deleted: this.changes });
    });
  });
});

app.post('/api/export-pdf/:userId', (req, res) => {
  const { userId } = req.params;
  
  db.all('SELECT * FROM screenshots WHERE user_id = ? ORDER BY created_at DESC', [userId], async (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    
    if (rows.length === 0) {
      res.status(404).json({ message: 'No screenshots to export.' });
      return;
    }

    const doc = new jsPDF();
    
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (i > 0) doc.addPage();

      doc.setFontSize(16);
      doc.text(row.title, 10, 20);
      
      doc.setFontSize(10);
      doc.text(`URL: ${row.url}`, 10, 30);
      doc.text(`Date: ${new Date(row.created_at).toLocaleString()}`, 10, 35);
      
      doc.setFontSize(12);
      doc.text('Notes:', 10, 45);
      const notes = doc.splitTextToSize(row.notes || 'No notes.', 180);
      doc.text(notes, 10, 50);
      
      if (fs.existsSync(row.image_path)) {
        const imageBuffer = fs.readFileSync(row.image_path);
        // Get image dimensions (optional, but good for layout)
        // For simplicity, we'll use a fixed size
        doc.addImage(imageBuffer, 'PNG', 10, 80, 180, 100);
      }
    }

    const pdfBuffer = doc.output('arraybuffer');
    
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Length': pdfBuffer.byteLength,
      'Content-Disposition': 'attachment; filename="screenshots.pdf"',
    });
    
    res.send(Buffer.from(pdfBuffer));
  });
});

app.listen(PORT, () => {
  console.log(`Screenshot Backend running on port ${PORT}`);
});
