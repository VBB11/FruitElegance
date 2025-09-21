const Product = require('../models/Products');

// Get all products (for public)
exports.getProducts = async (req, res) => {
  try {
    const products = await Product.find({});
    res.json(products); // returns array of products
  } catch (err) {
    console.error('Get products error:', err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
};

// Get all products (for admin - can include more fields or info)
exports.getProductsAdmin = async (req, res) => {
  try {
    const products = await Product.find({});
    // Could populate more fields for admin if needed
    res.json(products);
  } catch (err) {
    console.error('Admin get products error:', err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
};

// Add new product (admin only)
exports.addProduct = async (req, res) => {
  try {
    const { name, categoryId, price, description, image } = req.body;

    if (!name || !categoryId || !price) {
      return res.status(400).json({ error: 'Name, categoryId, and price are required.' });
    }

    const newProduct = new Product({
      name,
      category: categoryId,
      price,
      description: description || '',
      image: image || '',
    });

    const savedProduct = await newProduct.save();
    res.status(201).json(savedProduct);
  } catch (err) {
    console.error('Add product error:', err);
    res.status(500).json({ error: 'Failed to add product' });
  }
};

// Update product (admin only)
exports.updateProduct = async (req, res) => {
  const productId = req.params.id;
  try {
    const updateData = req.body;

    const updatedProduct = await Product.findByIdAndUpdate(productId, updateData, {
      new: true, // return the updated document
    });

    if (!updatedProduct) return res.status(404).json({ error: 'Product not found' });

    res.json(updatedProduct);
  } catch (err) {
    console.error('Update product error:', err);
    res.status(500).json({ error: 'Failed to update product' });
  }
};

// Delete product (admin only)
exports.deleteProduct = async (req, res) => {
  const productId = req.params.id;
  try {
    const deletedProduct = await Product.findByIdAndDelete(productId);

    if (!deletedProduct) return res.status(404).json({ error: 'Product not found' });

    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    console.error('Delete product error:', err);
    res.status(500).json({ error: 'Failed to delete product' });
  }
};

exports.getProductById = async (req, res) => {
  try {
    const productId = req.params.id;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    console.error('Get product by ID error:', err);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
};

