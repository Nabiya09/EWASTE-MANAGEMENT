const express = require('express');
const path = require('path');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const con = require('./DB_Conn');

const app = express();
const saltRounds = 10;

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: false }));

// Force homepage to always load login.html
app.get('/', (req, res) => {
  console.log("Serving login.html");
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});


// Signup
app.post('/signup', (req, res) => {
  const { name, email, password } = req.body;
  bcrypt.hash(password, saltRounds, (err, hash) => {
    if (err) return res.send('Encryption error');
    const sql = 'INSERT INTO users (name, email, password) VALUES (?, ?, ?)';
    con.query(sql, [name, email, hash], (err) => {
      if (err) return res.send('Signup error: ' + err.message);
      res.redirect('/?registered=1');
    });
  });
});

app.post('/login', (req, res) => {
  const { email, password } = req.body;
  const sql = 'SELECT * FROM users WHERE email = ?';
  con.query(sql, [email], (err, results) => {
    if (err) return res.send('Login error: ' + err.message);
    if (results.length === 0) return res.send('Invalid credentials');

    bcrypt.compare(password, results[0].password, (err, match) => {
      if (err) return res.send('Error comparing passwords');
      if (match) {
        // ✅ Redirect to login.html
        res.redirect('/login.html');
      } else {
        res.send('Invalid credentials');
      }
    });
  });
});


// Contact Form Submission
app.post('/contact', (req, res) => {
  const { name, email, message } = req.body;
  const sql = 'INSERT INTO contact (name, email, message) VALUES (?, ?, ?)';
  
  con.query(sql, [name, email, message], (err, result) => {
    if (err) {
      console.error('Contact form error:', err.message);
      return res.status(500).send('Database error. Try again later.');
    }

    // Optional: Alert and redirect back
    res.send(`<script>alert("Message sent successfully!"); window.location.href='/contact.html';</script>`);
  });
});

app.post('/recycle', (req, res) => {
  const userId = 1; // 🔁 Replace with session user ID once auth is set up
  const items = parseInt(req.body.items);
  const now = new Date();
  const month = now.toLocaleString('default', { month: 'short' }); // e.g. "Jul"
  const year = now.getFullYear();
  const points = items * 10;

  const sql = `
    INSERT INTO user_stats (user_id, month, year, items_recycled, points_earned, active_days)
    VALUES (?, ?, ?, ?, ?, 1)
    ON DUPLICATE KEY UPDATE
      items_recycled = items_recycled + VALUES(items_recycled),
      points_earned = points_earned + VALUES(points_earned),
      active_days = active_days + 1;
  `;

  con.query(sql, [userId, month, year, items, points], (err) => {
    if (err) {
      console.error('❌ Error updating stats:', err);
      return res.status(500).send('Something went wrong');
    }
    res.redirect('/dashboard.html'); // ✅ or render success
  });
});

// Start server
app.listen(3000, () => {
  console.log('✅ Server running at http://localhost:3000');
});
