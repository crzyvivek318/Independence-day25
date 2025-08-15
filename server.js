// server.js
const express = require('express');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;

// serve static files from root (index.html, wish.html, style.css, script.js) and assets/
app.use(express.static(path.join(__dirname, '.')));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// SQLite DB (file in project root)
const dbFile = path.join(__dirname, 'names.db');
const db = new sqlite3.Database(dbFile, (err) => {
  if (err) console.error('DB err', err);
  else console.log('Connected to SQLite DB:', dbFile);
});

// create table if not exists
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS wishes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE,
    name TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

// Helper to make a short unique code (like HK style)
function makeCode() {
  // timestamp + random letters/numbers => reasonably unique
  const t = Date.now().toString(36).toUpperCase();
  const r = crypto.randomBytes(4).toString('hex').toUpperCase().substring(0,8);
  return (t + r).substring(0, 18);
}

// POST endpoint: create new wish and return URL (or redirect)
app.post('/create', (req, res) => {
  const { name } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Name required' });
  const code = makeCode();
  db.run(`INSERT INTO wishes(code, name) VALUES(?,?)`, [code, name.trim()], function(err) {
    if (err) {
      console.error('Insert err', err);
      return res.status(500).json({ error: 'DB error' });
    }
    // return full path to open
    const url = `/Wish/you/${code}/`;
    // if request expects json:
    if (req.headers['accept'] && req.headers['accept'].includes('application/json')) {
      return res.json({ code, url });
    }
    // otherwise redirect
    return res.redirect(url);
  });
});

// API to fetch name by code
app.get('/api/wish/:code', (req, res) => {
  const code = req.params.code;
  db.get(`SELECT name FROM wishes WHERE code = ? LIMIT 1`, [code], (err, row) => {
    if (err) return res.status(500).json({ error: 'DB error' });
    if (!row) return res.status(404).json({ error: 'Not found' });
    return res.json({ name: row.name });
  });
});

// Route to serve wish page for /Wish/you/:code
app.get('/Wish/you/:code/', (req, res) => {
  res.sendFile(path.join(__dirname, 'wish.html'));
});

// fallback - serve index
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
