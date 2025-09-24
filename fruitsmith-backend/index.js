require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');

// --- Import all your routes ---
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
// --- End of imports ---

const { verifyToken, verifyAdmin } = require('./middleware/auth');

const app = express();
const port = process.env.PORT || 4000;

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Middleware setup
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
    console.log('Incoming request:', req.method, req.url);
    console.log('Request body:', req.body);
    next();
});


// --- Routing ---
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes); // User, addresses, and favorites
app.use('/api/orders', orderRoutes);
app.use('/api/payment', paymentRoutes);

app.use('/api/categories', categoryRoutes.publicRoutes);
app.use('/api/admin/categories', verifyToken, verifyAdmin, categoryRoutes.adminRoutes);
app.use('/api/products', productRoutes.publicRoutes);
app.use('/api/admin/products', verifyToken, verifyAdmin, productRoutes.adminRoutes);

// Health check endpoint
app.get('/', (req, res) => {
  res.send('Backend server is up and running');
});

// Start server
app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});