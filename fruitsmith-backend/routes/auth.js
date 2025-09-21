const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const hardcodedAdmin = {
  email: 'admin@example.com',
  password: 'Admin@123',  // Replace with hashed password in production
  id: 'admin123',
  name: 'Administrator',
};

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and Password are required' });
  }

  try {
    // Admin login check
    if (email === hardcodedAdmin.email && password === hardcodedAdmin.password) {
      const token = jwt.sign(
        { id: hardcodedAdmin.id, email, role: 'admin' },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
      );
      return res.json({
        token,
        role: 'admin',
        user: {
          id: hardcodedAdmin.id,
          email,
          role: 'admin',       // Ensure role is here for frontend
          name: hardcodedAdmin.name,
        },
      });
    }

    // Normal user login check
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user._id, email: user.email, role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      token,
      role: 'user',
      user: {
        id: user._id,
        email: user.email,
        role: 'user',         // Ensure role exists here too
        name: user.name || '',
        avatar: user.avatar || '',
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
