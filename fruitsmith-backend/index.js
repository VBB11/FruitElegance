require('dotenv').config();
const express = require('express');
const Razorpay = require('razorpay');
const cors = require('cors');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { verifyToken } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');

const app = express();
const port = 4000;

app.use(cors());
app.use(bodyParser.json());
app.use('/api/user', userRoutes);

// Register user auth routes (signup, login, etc.) - IMPORTANT: uncomment this line
app.use('/api/auth', authRoutes);

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Mongoose models (create these in separate /models folder)
const Category = require('./models/Category');
const Product = require('./models/Products');

// Hardcoded admin user with hashed password
const adminUser = {
  username: 'admin',
  passwordHash: bcrypt.hashSync('Admin@123', 10),
};

// Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// Admin login endpoint
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;

  if (username !== adminUser.username || !bcrypt.compareSync(password, adminUser.passwordHash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ username: adminUser.username, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '1d' });
  res.json({ token });
});

// Category endpoints

// List categories (public)
app.get('/api/categories', async (req, res) => {
  try {
    const categories = await Category.find().sort({ createdAt: -1 });
    res.json({ categories });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// Add category (admin)
app.post('/api/admin/categories', verifyToken, async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  try {
    const exists = await Category.findOne({ name });
    if (exists) return res.status(400).json({ error: 'Category already exists' });

    const category = new Category({ name });
    await category.save();
    res.status(201).json({ message: 'Category added', category });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add category' });
  }
});

// Product endpoints

// List products (public)
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find().populate('categoryId', 'name').sort({ createdAt: -1 });
    res.json({ products });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// Add product (admin)
app.post('/api/admin/products', verifyToken, async (req, res) => {
  const { name, description, image, price, categoryId } = req.body;

  if (!name || !description || !image || !price || !categoryId) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const priceNum = Number(price);
  if (isNaN(priceNum)) {
    return res.status(400).json({ error: 'Price must be a valid number' });
  }

  try {
    const categoryExists = await Category.findById(categoryId);
    if (!categoryExists) {
      return res.status(400).json({ error: 'Invalid category ID' });
    }

    const product = new Product({
      name,
      description,
      image,
      price: priceNum,
      categoryId,
    });

    await product.save();

    res.status(201).json({ message: 'Product added', product });
  } catch (err) {
    console.error('Error adding product:', err);
    res.status(500).json({ error: 'Failed to add product' });
  }
});

// Update product (admin)
app.put('/api/admin/products/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  const { name, description, image, price, categoryId } = req.body;

  if (!name || !description || !image || !price || !categoryId) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    const categoryExists = await Category.findById(categoryId);
    if (!categoryExists) return res.status(400).json({ error: 'Invalid category ID' });

    const product = await Product.findByIdAndUpdate(
      id,
      { name, description, image, price, categoryId },
      { new: true }
    );

    if (!product) return res.status(404).json({ error: 'Product not found' });

    res.json({ message: 'Product updated', product });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// Delete product (admin)
app.delete('/api/admin/products/:id', verifyToken, async (req, res) => {
  const { id } = req.params;
  try {
    const product = await Product.findByIdAndDelete(id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// Razorpay order creation for single product
app.post('/api/create-order', async (req, res) => {
  const { productId } = req.body;

  try {
    const product = await Product.findById(productId);
    if (!product) return res.status(400).json({ error: 'Invalid product ID' });

    const options = {
      amount: product.price * 100, // amount in paise
      currency: 'INR',
      receipt: `receipt_order_${product.id}_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);
    res.json({
      orderId: order.id,
      key: process.env.RAZORPAY_KEY_ID,
    });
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

    if (missingIds.length > 0) {
      return res.status(400).json({ error: `Invalid product IDs: ${missingIds.join(', ')}` });
    }

    const totalAmount = products.reduce((sum, p) => sum + p.price, 0);

    const options = {
      amount: totalAmount * 100,
      currency: 'INR',
      receipt: `receipt_cart_order_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);
    res.json({
      orderId: order.id,
      key: process.env.RAZORPAY_KEY_ID,
      amount: totalAmount,
    });
  } catch (err) {
    console.error('Razorpay Error:', err);
    res.status(500).json({ error: 'Order creation failed' });
  }
});

// Health check
app.get('/', (req, res) => {
  res.send('Backend server is up and running');
});

app.listen(port, () => {
  console.log(`Backend server running at http://localhost:${port}`);
});
