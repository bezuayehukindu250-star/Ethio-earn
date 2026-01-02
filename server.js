
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const Database = require('better-sqlite3');
const crypto = require('crypto');
const path = require('path');

const app = express();
const db = new Database('database.db');
const PORT = process.env.PORT || 3000;

const ADMIN_ID = 7513385328;
const BOT_TOKEN = "8228819006:AAEn5Sl44PlQsVOMMnpXqg0jMwqqdUuObiw";
const REFERRAL_REWARD = 2;
const MIN_WITHDRAWAL = 30;

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegramId INTEGER UNIQUE,
    username TEXT,
    balanceBirr REAL DEFAULT 0,
    lockedBalance REAL DEFAULT 0,
    referralCount INTEGER DEFAULT 0,
    referredBy INTEGER,
    banned INTEGER DEFAULT 0,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS withdrawals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    phone TEXT,
    amount REAL,
    status TEXT DEFAULT 'pending',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS referrals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    referrerId INTEGER,
    referredId INTEGER,
    rewardAmount REAL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('dist'));

app.post('/api/sync-user', (req, res) => {
  const { tgData, referrerId } = req.body;
  if (!tgData) return res.status(400).json({ error: "No data" });

  const params = new URLSearchParams(tgData);
  const userData = JSON.parse(params.get('user'));
  const tgId = userData.id;
  const username = userData.username || `user_${tgId}`;

  try {
    let user = db.prepare('SELECT * FROM users WHERE telegramId = ?').get(tgId);
    
    if (!user) {
      const insert = db.prepare('INSERT INTO users (telegramId, username, referredBy) VALUES (?, ?, ?)');
      const result = insert.run(tgId, username, referrerId);
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
      
      if (referrerId && referrerId !== tgId) {
        const referrer = db.prepare('SELECT * FROM users WHERE telegramId = ?').get(referrerId);
        if (referrer) {
          db.prepare('UPDATE users SET balanceBirr = balanceBirr + ?, referralCount = referralCount + 1 WHERE telegramId = ?')
            .run(REFERRAL_REWARD, referrerId);
          db.prepare('INSERT INTO referrals (referrerId, referredId, rewardAmount) VALUES (?, ?, ?)')
            .run(referrer.id, user.id, REFERRAL_REWARD);
        }
      }
    } else {
      db.prepare('UPDATE users SET username = ? WHERE telegramId = ?').run(username, tgId);
      user.username = username;
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

app.post('/api/request-withdraw', (req, res) => {
  const { telegramId, phone, amount } = req.body;
  const amountNum = parseFloat(amount);

  const user = db.prepare('SELECT * FROM users WHERE telegramId = ?').get(telegramId);
  if (!user || user.balanceBirr < amountNum) return res.status(400).json({ error: "Invalid request" });

  const pending = db.prepare('SELECT * FROM withdrawals WHERE userId = ? AND status = "pending"').get(user.id);
  if (pending) return res.status(400).json({ error: "You already have a pending withdrawal" });

  try {
    db.transaction(() => {
      db.prepare('UPDATE users SET balanceBirr = balanceBirr - ?, lockedBalance = lockedBalance + ? WHERE id = ?')
        .run(amountNum, amountNum, user.id);
      db.prepare('INSERT INTO withdrawals (userId, phone, amount) VALUES (?, ?, ?)')
        .run(user.id, phone, amountNum);
    })();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed" });
  }
});

app.get('/api/withdraw-status', (req, res) => {
  const { telegramId } = req.query;
  const user = db.prepare('SELECT id FROM users WHERE telegramId = ?').get(telegramId);
  if (!user) return res.json([]);
  const data = db.prepare('SELECT * FROM withdrawals WHERE userId = ? ORDER BY createdAt DESC LIMIT 10').all(user.id);
  res.json(data);
});

app.get('/api/admin/stats', (req, res) => {
  if (parseInt(req.query.telegramId) !== ADMIN_ID) return res.status(403).json({ error: "Auth" });
  
  const stats = {
    totalUsers: db.prepare('SELECT COUNT(*) as count FROM users').get().count,
    totalWithdrawn: db.prepare('SELECT SUM(amount) as sum FROM withdrawals WHERE status = "approved"').get().sum || 0,
    pendingWithdrawals: db.prepare('SELECT COUNT(*) as count FROM withdrawals WHERE status = "pending"').get().count,
    totalBalanceInSystem: db.prepare('SELECT SUM(balanceBirr + lockedBalance) as sum FROM users').get().sum || 0
  };
  res.json(stats);
});

app.get('/api/admin/withdrawals', (req, res) => {
  if (parseInt(req.query.telegramId) !== ADMIN_ID) return res.status(403).json({ error: "Auth" });
  const data = db.prepare(`
    SELECT w.*, u.username, u.telegramId 
    FROM withdrawals w 
    JOIN users u ON w.userId = u.id 
    ORDER BY w.createdAt DESC
  `).all();
  res.json(data);
});

app.post('/api/admin/approve-withdraw', (req, res) => {
  const { withdrawalId, telegramId } = req.body;
  if (parseInt(telegramId) !== ADMIN_ID) return res.status(403).json({ error: "Auth" });

  const w = db.prepare('SELECT * FROM withdrawals WHERE id = ?').get(withdrawalId);
  if (!w) return res.status(404).json({ error: "Not found" });

  db.transaction(() => {
    db.prepare('UPDATE withdrawals SET status = "approved", updatedAt = CURRENT_TIMESTAMP WHERE id = ?').run(withdrawalId);
    db.prepare('UPDATE users SET lockedBalance = lockedBalance - ? WHERE id = ?').run(w.amount, w.userId);
  })();
  res.json({ success: true });
});

app.post('/api/admin/reject-withdraw', (req, res) => {
  const { withdrawalId, telegramId } = req.body;
  if (parseInt(telegramId) !== ADMIN_ID) return res.status(403).json({ error: "Auth" });

  const w = db.prepare('SELECT * FROM withdrawals WHERE id = ?').get(withdrawalId);
  if (!w) return res.status(404).json({ error: "Not found" });

  db.transaction(() => {
    db.prepare('UPDATE withdrawals SET status = "rejected", updatedAt = CURRENT_TIMESTAMP WHERE id = ?').run(withdrawalId);
    db.prepare('UPDATE users SET lockedBalance = lockedBalance - ?, balanceBirr = balanceBirr + ? WHERE id = ?').run(w.amount, w.amount, w.userId);
  })();
  res.json({ success: true });
});

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'dist/index.html')));

app.listen(PORT, () => console.log(`Ethio Earn App running on port ${PORT}`));
