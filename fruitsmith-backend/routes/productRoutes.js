const express = require('express');
const productController = require('../controllers/productController');
const { verifyToken, verifyAdmin } = require('../middleware/auth');

// Public router (no auth required)
const publicRouter = express.Router();
publicRouter.get('/', productController.getProducts);
publicRouter.get('/:id', productController.getProductById);

// Admin router (protected routes)
const adminRouter = express.Router();

adminRouter.use(verifyToken);
adminRouter.use(verifyAdmin);

adminRouter.post('/', productController.addProduct);
adminRouter.put('/:id', productController.updateProduct);
adminRouter.delete('/:id', productController.deleteProduct);

module.exports = {
  publicRoutes: publicRouter,
  adminRoutes: adminRouter,
};
