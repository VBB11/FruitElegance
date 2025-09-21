require('dotenv').config();
const express = require('express');
const Razorpay = require('razorpay');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const { verifyToken, verifyAdmin } = require('./middleware/auth');

const app = express();
const port = process.env.PORT || 4000;

// Require Product model once at top
const Product = require('./models/products');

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

// Mount all modular routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);  // Important: user routes mounted under /api/user

app.use('/api/categories', categoryRoutes.publicRoutes);
app.use('/api/admin/categories', verifyToken, verifyAdmin, categoryRoutes.adminRoutes);

app.use('/api/products', productRoutes.publicRoutes);
app.use('/api/admin/products', verifyToken, verifyAdmin, productRoutes.adminRoutes);

// Razorpay order creation route - single product
app.post('/api/create-order', async (req, res) => {
  const { productId } = req.body;
  try {
    const product = await Product.findById(productId);
    if (!product) return res.status(400).json({ error: 'Invalid product ID' });

    const options = {
      amount: product.price * 100,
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

// Razorpay order creation for cart (multiple products)
app.post('/api/create-cart-order', async (req, res) => {
  const { productIds } = req.body;
  if (!Array.isArray(productIds) || productIds.length === 0) {
    return res.status(400).json({ error: 'Product IDs array is required' });
  }

  try {
    const products = await Product.find({ _id: { $in: productIds } });
    const foundIds = products.map(p => p._id.toString());
    const missingIds = productIds.filter(id => !foundIds.includes(id));
    if (missingIds.length) {
      return res.status(400).json({ error: `Invalid product IDs: ${missingIds.join(', ')}` });
    }

    const totalAmount = products.reduce((sum, p) => sum + p.price, 0);

    const options = {
      amount: totalAmount * 100,
      currency: 'INR',
      receipt: `receipt_order_${Date.now()}`,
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

// Optional: global error handler middleware
// app.use((err, req, res, next) => {
//   console.error(err.stack);
//   res.status(500).send('Something went wrong!');
// });

app.listen(port, () => {
  console.log(`Backend server running at http://localhost:${port}`);
});
