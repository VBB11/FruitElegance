const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { verifyToken, verifyAdmin } = require('../middleware/auth');

router.get('/', categoryController.getCategories); // public
router.post('/', verifyToken, verifyAdmin, categoryController.addCategory); // admin only
router.put('/:id', verifyToken, verifyAdmin, categoryController.updateCategory); // admin only
router.delete('/:id', verifyToken, verifyAdmin, categoryController.deleteCategory); // admin only

module.exports = router;
