const express = require('express');
const categoryController = require('../controllers/categoryController');
const { verifyToken, verifyAdmin } = require('../middleware/auth');

// Public router (no auth required)
const publicRouter = express.Router();
publicRouter.get('/', categoryController.getCategories);

// Admin router (protected routes)
const adminRouter = express.Router();

adminRouter.use(verifyToken);
adminRouter.use(verifyAdmin);

adminRouter.post('/', categoryController.addCategory);
adminRouter.put('/:id', categoryController.updateCategory);
adminRouter.delete('/:id', categoryController.deleteCategory);

module.exports = {
  publicRoutes: publicRouter,
  adminRoutes: adminRouter,
};
