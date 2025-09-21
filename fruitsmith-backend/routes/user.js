const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');

const User = require('../models/User');
const Order = require('../models/Order');

// Get user profile (without password)
router.get('/profile', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get orders for authenticated user with product details populated
router.get('/orders', verifyToken, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user.id })
      .populate('products.productId', 'name category')  // Populate product name and category
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get addresses for authenticated user
router.get('/addresses', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('addresses');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user.addresses || []);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Add new address for authenticated user
router.post('/addresses', verifyToken, async (req, res) => {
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

// Get user favourites
router.get('/favourites', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('favorites');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user.favorites || []);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch favourites' });
  }
});

// Add favourite
router.post('/favourites', verifyToken, async (req, res) => {
  const userId = req.user.id;
  const { productId } = req.body;

  if (!productId) return res.status(400).json({ error: 'Product ID is required' });

  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (!user.favorites.includes(productId)) {
      user.favorites.push(productId);
      await user.save();
    }
    res.json(user.favorites);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add favourite' });
  }
});

// Remove favourite
router.delete('/favourites/:productId', verifyToken, async (req, res) => {
  const userId = req.user.id;
  const { productId } = req.params;

  try {
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.favorites = user.favorites.filter(id => id.toString() !== productId);
    await user.save();
    res.json(user.favorites);
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove favourite' });
  }
});

// Create new order after payment
router.post('/orders', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { products, address, totalAmount, paymentId } = req.body;

    if (!products || products.length === 0) {
      return res.status(400).json({ error: 'No products provided' });
    }
    if (!address) {
      return res.status(400).json({ error: 'Address is required' });
    }
    if (!paymentId) {
      return res.status(400).json({ error: 'Payment ID is required' });
    }
    if (!totalAmount) {
      return res.status(400).json({ error: 'Total amount is required' });
    }

    const order = new Order({
      userId,
      products,
      address,
      totalAmount,
      paymentId,
      status: 'completed',
    });

    await order.save();

    res.status(201).json({ message: 'Order created successfully', orderId: order._id });
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

module.exports = router;
