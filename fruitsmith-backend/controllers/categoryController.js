const Category = require('../models/Category');

// Get all categories (public)
exports.getCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ createdAt: -1 });
    res.json({ categories }); // Wrap categories in an object with key 'categories'
  } catch (error) {
    res.status(500).json({ message: 'Server error getting categories' });
  }
};

// Add a new category (admin)
exports.addCategory = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ message: 'Name is required' });

    let category = await Category.findOne({ name });
    if (category) return res.status(400).json({ message: 'Category already exists' });

    category = new Category({ name });
    await category.save();

    // Return newly created category inside 'category' key for frontend
    res.status(201).json({ message: 'Category added', category });
  } catch (error) {
    res.status(500).json({ message: 'Server error adding category' });
  }
};

// Update category (admin)
exports.updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    const category = await Category.findByIdAndUpdate(id, { name }, { new: true });
    if (!category) return res.status(404).json({ message: 'Category not found' });

    res.json({ message: 'Category updated', category });
  } catch (error) {
    res.status(500).json({ message: 'Server error updating category' });
  }
};

// Delete category (admin)
exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await Category.findByIdAndDelete(id);
    if (!category) return res.status(404).json({ message: 'Category not found' });

    res.json({ message: 'Category deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error deleting category' });
  }
};
