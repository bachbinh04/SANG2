const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { verifyToken, isAdmin } = require('../middlewares/authMiddleware');
const upload = require('../middlewares/uploadMiddleware');

// Lấy danh sách sản phẩm (Public)
router.get('/', productController.getProducts);

// Route Export Excel (Admin)
router.get('/export', verifyToken, isAdmin, productController.exportToExcel);

// Route Import Excel (Admin) - Dùng single('file') khớp với tên input trong form import
router.post('/import', verifyToken, isAdmin, upload.single('file'), productController.importFromExcel);

// Route Thêm sản phẩm (Admin) - Dùng array('images', 5) khớp với name="images" trong file products.ejs
router.post('/add', verifyToken, isAdmin, upload.array('images', 5), productController.addProduct);

module.exports = router;