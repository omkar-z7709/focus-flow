const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'focusflow-secret-key-2026';

// Middleware
app.use(cors());
app.use(express.json());

// Serve frontend static files
app.use(express.static(path.join(__dirname, '../frontend/build')));

// Initialize SQLite database
const db = new sqlite3.Database('./focusflow.db', (err) => {
  if (err) console.error('DB Error:', err);
  else console.log('✅ SQLite connected');
});

// Create tables
db.serialize(() => {
  // Users table
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Tasks table
  db.run(`CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    is_hard INTEGER DEFAULT 0,
    suggested_sessions INTEGER DEFAULT 1,
    completed INTEGER DEFAULT 0,
    active INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`);

  // Sessions table
  db.run(`CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    task_id TEXT,
    mode TEXT NOT NULL,
    duration INTEGER NOT NULL,
    completed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (task_id) REFERENCES tasks(id)
  )`);

  // Daily stats table
  db.run(`CREATE TABLE IF NOT EXISTS daily_stats (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    date TEXT NOT NULL,
    sessions_count INTEGER DEFAULT 0,
    tasks_completed INTEGER DEFAULT 0,
    total_focus_minutes INTEGER DEFAULT 0,
    UNIQUE(user_id, date),
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`);
});

// ==================== AUTH MIDDLEWARE ====================
const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.userId = decoded.userId;
    next();
  });
};

// ==================== AUTH ROUTES ====================

// Register
app.post('/api/auth/register', async (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'All fields required' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const id = uuidv4();

  db.run(
    'INSERT INTO users (id, username, email, password) VALUES (?, ?, ?, ?)',
    [id, username, email, hashedPassword],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(409).json({ error: 'Username or email already exists' });
        }
        return res.status(500).json({ error: err.message });
      }
      const token = jwt.sign({ userId: id }, JWT_SECRET, { expiresIn: '7d' });
      res.status(201).json({ token, user: { id, username, email } });
    }
  );
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ 
      token, 
      user: { id: user.id, username: user.username, email: user.email } 
    });
  });
});

// Get current user
app.get('/api/auth/me', authenticate, (req, res) => {
  db.get('SELECT id, username, email FROM users WHERE id = ?', [req.userId], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  });
});

// ==================== TASK ROUTES ====================

// Get all tasks for user
app.get('/api/tasks', authenticate, (req, res) => {
  db.all(
    'SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC',
    [req.userId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

// Create task
app.post('/api/tasks', authenticate, (req, res) => {
  const { name, is_hard, suggested_sessions } = req.body;
  const id = uuidv4();

  db.run(
    'INSERT INTO tasks (id, user_id, name, is_hard, suggested_sessions) VALUES (?, ?, ?, ?, ?)',
    [id, req.userId, name, is_hard ? 1 : 0, suggested_sessions || 1],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      db.get('SELECT * FROM tasks WHERE id = ?', [id], (err, row) => {
        res.status(201).json(row);
      });
    }
  );
});

// Update task
app.put('/api/tasks/:id', authenticate, (req, res) => {
  const { name, is_hard, completed, active } = req.body;
  const updates = [];
  const values = [];

  if (name !== undefined) { updates.push('name = ?'); values.push(name); }
  if (is_hard !== undefined) { updates.push('is_hard = ?'); values.push(is_hard ? 1 : 0); }
  if (completed !== undefined) { updates.push('completed = ?'); values.push(completed ? 1 : 0); }
  if (active !== undefined) { updates.push('active = ?'); values.push(active ? 1 : 0); }

  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

  values.push(req.params.id);
  values.push(req.userId);

  db.run(
    `UPDATE tasks SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`,
    values,
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      db.get('SELECT * FROM tasks WHERE id = ?', [req.params.id], (err, row) => {
        res.json(row);
      });
    }
  );
});

// Delete task
app.delete('/api/tasks/:id', authenticate, (req, res) => {
  db.run('DELETE FROM tasks WHERE id = ? AND user_id = ?', [req.params.id, req.userId], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Task deleted' });
  });
});

// Set active task (deactivate others)
app.post('/api/tasks/:id/activate', authenticate, (req, res) => {
  db.serialize(() => {
    db.run('UPDATE tasks SET active = 0 WHERE user_id = ?', [req.userId]);
    db.run('UPDATE tasks SET active = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.userId], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      db.get('SELECT * FROM tasks WHERE id = ?', [req.params.id], (err, row) => {
        res.json(row);
      });
    });
  });
});

// ==================== SESSION ROUTES ====================

// Log a completed session
app.post('/api/sessions', authenticate, (req, res) => {
  const { task_id, mode, duration } = req.body;
  const id = uuidv4();
  const today = new Date().toISOString().split('T')[0];

  db.serialize(() => {
    // Insert session
    db.run(
      'INSERT INTO sessions (id, user_id, task_id, mode, duration) VALUES (?, ?, ?, ?, ?)',
      [id, req.userId, task_id || null, mode, duration],
      function(err) {
        if (err) return res.status(500).json({ error: err.message });
      }
    );

    // Update daily stats
    db.get(
      'SELECT * FROM daily_stats WHERE user_id = ? AND date = ?',
      [req.userId, today],
      (err, row) => {
        if (err) return;
        if (row) {
          db.run(
            'UPDATE daily_stats SET sessions_count = sessions_count + 1, total_focus_minutes = total_focus_minutes + ? WHERE id = ?',
            [Math.floor(duration / 60), row.id]
          );
        } else {
          db.run(
            'INSERT INTO daily_stats (id, user_id, date, sessions_count, total_focus_minutes) VALUES (?, ?, ?, 1, ?)',
            [uuidv4(), req.userId, today, Math.floor(duration / 60)]
          );
        }
      }
    );

    res.status(201).json({ id, message: 'Session logged' });
  });
});

// Get session history
app.get('/api/sessions', authenticate, (req, res) => {
  db.all(
    `SELECT s.*, t.name as task_name 
     FROM sessions s 
     LEFT JOIN tasks t ON s.task_id = t.id 
     WHERE s.user_id = ? 
     ORDER BY s.completed_at DESC 
     LIMIT 50`,
    [req.userId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

// ==================== STATS ROUTES ====================

// Get daily stats
app.get('/api/stats/today', authenticate, (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  db.get(
    'SELECT * FROM daily_stats WHERE user_id = ? AND date = ?',
    [req.userId, today],
    (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(row || { sessions_count: 0, tasks_completed: 0, total_focus_minutes: 0 });
    }
  );
});

// Get weekly stats
app.get('/api/stats/weekly', authenticate, (req, res) => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  db.all(
    `SELECT date, sessions_count, total_focus_minutes 
     FROM daily_stats 
     WHERE user_id = ? AND date >= ? 
     ORDER BY date DESC`,
    [req.userId, sevenDaysAgo.toISOString().split('T')[0]],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(rows);
    }
  );
});

// Get productivity score
app.get('/api/stats/score', authenticate, (req, res) => {
  const today = new Date().toISOString().split('T')[0];

  db.get(
    `SELECT 
      COALESCE(SUM(sessions_count), 0) as total_sessions,
      COALESCE(SUM(total_focus_minutes), 0) as total_minutes
     FROM daily_stats 
     WHERE user_id = ?`,
    [req.userId],
    (err, overall) => {
      if (err) return res.status(500).json({ error: err.message });

      db.get(
        'SELECT sessions_count FROM daily_stats WHERE user_id = ? AND date = ?',
        [req.userId, today],
        (err, todayStats) => {
          if (err) return res.status(500).json({ error: err.message });

          const todaySessions = todayStats?.sessions_count || 0;
          const totalSessions = overall.total_sessions;
          const totalMinutes = overall.total_minutes;

          // Calculate productivity score (0-100)
          let score = Math.min(todaySessions * 10, 100);
          if (todaySessions >= 8) score = 100;

          res.json({
            score,
            today_sessions: todaySessions,
            total_sessions: totalSessions,
            total_focus_hours: Math.floor(totalMinutes / 60),
            level: score >= 80 ? 'Expert' : score >= 50 ? 'Pro' : score >= 20 ? 'Regular' : 'Beginner'
          });
        }
      );
    }
  );
});

// ==================== SERVE FRONTEND ====================
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/build/index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 FocusFlow server running on http://localhost:${PORT}`);
});
