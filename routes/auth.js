const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const createToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
};

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password, role } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        message: 'name, email, phone, and password are required'
      });
    }

    const normalizedName = String(name).trim();
    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedPhone = String(phone).trim();
    const normalizedRole = role ? String(role).trim().toLowerCase() : 'user';
    const normalizedUsername = normalizedEmail;

    db.query(
      'SELECT id FROM users WHERE username = ? OR email = ? OR phone = ? LIMIT 1',
      [normalizedUsername, normalizedEmail, normalizedPhone],
      async (checkErr, existingUsers) => {
        if (checkErr) {
          return res.status(500).json({
            message: 'Error checking existing user',
            error: checkErr.code || checkErr.message
          });
        }

        if (existingUsers.length > 0) {
          return res.status(409).json({ message: 'Email or phone already exists' });
        }

        const hashedPassword = await bcrypt.hash(String(password), 10);

        db.query(
          'INSERT INTO users (username, name, email, phone, password, role) VALUES (?, ?, ?, ?, ?, ?)',
          [normalizedUsername, normalizedName, normalizedEmail, normalizedPhone, hashedPassword, normalizedRole],
          (insertErr, result) => {
            if (insertErr) {
              if (insertErr.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({
                  message: 'Email or phone already exists',
                  error: insertErr.message
                });
              }

              return res.status(500).json({
                message: 'Error registering user',
                error: insertErr.code || insertErr.message
              });
            }

            return res.status(201).json({
              message: 'User registered successfully',
              userId: result.insertId
            });
          }
        );
      }
    );
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Registration failed' });
  }
});

// Login
router.post('/login', (req, res) => {
  const { email, phone, password } = req.body;
  const identifier = email || phone;

  if (!identifier || !password) {
    return res.status(400).json({ message: 'email or phone and password are required' });
  }

  db.query(
    'SELECT id, username, name, email, phone, password, role FROM users WHERE username = ? OR email = ? OR phone = ? LIMIT 1',
    [String(identifier).trim().toLowerCase(), String(identifier).trim().toLowerCase(), String(identifier).trim()],
    async (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Error logging in' });
      }

      if (results.length === 0) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const user = results[0];
      const isMatch = await bcrypt.compare(String(password), user.password);

      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      try {
        const token = createToken(user);

        return res.json({
          message: 'Login successful',
          token,
          user: {
            id: user.id,
            username: user.username,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role
          }
        });
      } catch (tokenError) {
        return res.status(500).json({ message: tokenError.message });
      }
    }
  );
});

router.get('/me', requireAuth, (req, res) => {
  db.query(
    'SELECT id, name, email, phone, role, created_at FROM users WHERE id = ? LIMIT 1',
    [req.user.id],
    (err, results) => {
      if (err) {
        return res.status(500).json({ message: 'Error fetching user profile' });
      }

      if (results.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      return res.json(results[0]);
    }
  );
});

module.exports = router;