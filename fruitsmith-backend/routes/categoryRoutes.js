const express = require('express');
const categoryController = require('../controllers/categoryController');
const { verifyToken, verifyAdmin } = require('../middleware/auth');

// Public router (no auth required)
const publicRouter = express.Router();
publicRouter.get('/', categoryController.getCategories); // public GET categories

// Admin router (protected routes)
const adminRouter = express.Router();
adminRouter.use(verifyToken);
adminRouter.use(verifyAdmin);

// Add GET for admin route too (so admins can fetch categories securely)
adminRouter.get('/', categoryController.getCategories);

adminRouter.post('/', categoryController.addCategory);
adminRouter.put('/:id', categoryController.updateCategory);
adminRouter.delete('/:id', categoryController.deleteCategory);

module.exports = {
  publicRoutes: publicRouter,
  adminRoutes: adminRouter,
};
