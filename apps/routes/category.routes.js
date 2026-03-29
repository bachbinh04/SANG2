const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { verifyToken, isAdmin } = require('../middlewares/authMiddleware');

// API ai cũng xem được (Không cần token)
router.get('/', categoryController.getCategories);

// API TẠO DANH MỤC: Bắt buộc phải có Token VÀ phải là Admin
router.post('/add', verifyToken, isAdmin, categoryController.addCategory);

module.exports = router;