// controllers/productController.js
const Product = require('../models/Products');
const Category = require('../models/Category');

// Get all products (public)
exports.getProducts = async (req, res) => {
  try {
    const products = await Product.find()
      .populate('categoryId', 'name')
      .sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
};

// Get single product by ID (public)
exports.getProductById = async (req, res) => {
  const { id } = req.params;
  try {
    const product = await Product.findById(id).populate('categoryId', 'name');
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch product' });
  }
};

// Add new product (admin)
exports.addProduct = async (req, res) => {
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
    if (!categoryExists) return res.status(400).json({ error: 'Invalid category ID' });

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
    res.status(500).json({ error: 'Failed to add product' });
  }
};

// Update existing product (admin)
exports.updateProduct = async (req, res) => {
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
};

// Delete product (admin)
exports.deleteProduct = async (req, res) => {
  const { id } = req.params;
  try {
    const product = await Product.findByIdAndDelete(id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
};
