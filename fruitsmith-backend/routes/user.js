const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/authenticateToken');
const User = require('../models/User');
const Order = require('../models/Order');

// Get user profile (without password)
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get orders for authenticated user
router.get('/orders', authenticateToken, async (req, res) => {
  try {
    // Find orders by user ID, newest first
    const orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get addresses for authenticated user
router.get('/addresses', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('addresses');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user.addresses || []);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Add new address for authenticated user
router.post('/addresses', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.addresses = user.addresses || [];
    user.addresses.push(req.body);

    await user.save();
    res.status(201).json(req.body);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
