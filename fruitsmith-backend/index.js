require('dotenv').config();
const express = require('express');
const Razorpay = require('razorpay');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const { verifyToken, verifyAdmin } = require('./middleware/auth');

const app = express();
const port = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// Mount modular routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);

// Categories routes
app.use('/api/categories', categoryRoutes.publicRoutes); // Public routes
app.use('/api/admin/categories', verifyToken, verifyAdmin, categoryRoutes.adminRoutes); // Admin routes

// Products routes
app.use('/api/products', productRoutes.publicRoutes); // Public routes
app.use('/api/admin/products', verifyToken, verifyAdmin, productRoutes.adminRoutes); // Admin routes

// Admin login endpoint
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;

  // Hardcoded admin user credentials (consider moving to DB)
  const adminUser = {
    username: 'admin',
    passwordHash: bcrypt.hashSync('Admin@123', 10),
  };

  if (username !== adminUser.username || !bcrypt.compareSync(password, adminUser.passwordHash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ username: adminUser.username, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.json({ token });
});

// Razorpay order creation - single product
app.post('/api/create-order', async (req, res) => {
  const { productId } = req.body;

  try {
    const Product = require('./models/Products');
    const product = await Product.findById(productId);
    if (!product) return res.status(400).json({ error: 'Invalid product ID' });

    const options = {
      amount: product.price * 100, // amount in paise
      currency: 'INR',
      receipt: `receipt_order_${product.id}_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);
    res.json({ orderId: order.id, key: process.env.RAZORPAY_KEY_ID });
  } catch (err) {
    console.error('Razorpay Error:', err);
    res.status(500).json({ error: 'Order creation failed' });
  }
});

// Razorpay order creation - cart (multiple products)
app.post('/api/create-cart-order', async (req, res) => {
  const { productIds } = req.body;
  if (!Array.isArray(productIds) || productIds.length === 0) {
    return res.status(400).json({ error: 'Product IDs array is required' });
  }

  try {
    const Product = require('./models/Products');
    const products = await Product.find({ _id: { $in: productIds } });
    const foundIds = products.map(p => p._id.toString());
    const missingIds = productIds.filter(id => !foundIds.includes(id));

    if (missingIds.length) {
      return res.status(400).json({ error: `Invalid product IDs: ${missingIds.join(', ')}` });
    }

    const totalAmount = products.reduce((sum, p) => sum + p.price, 0);

    const options = {
      amount: totalAmount * 100, // paise
      currency: 'INR',
      receipt: `receipt_cart_order_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);
    res.json({ orderId: order.id, key: process.env.RAZORPAY_KEY_ID, amount: totalAmount });
  } catch (err) {
    console.error('Razorpay Error:', err);
    res.status(500).json({ error: 'Order creation failed' });
  }
});

// Health check endpoint
app.get('/', (req, res) => {
  res.send('Backend server is up and running');
});

// Optional: Add global error handling middleware here if needed

app.listen(port, () => {
  console.log(`Backend server running at http://localhost:${port}`);
});
