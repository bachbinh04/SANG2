const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { upload, uploadExcel } = require('../middlewares/uploadMiddleware');

// --- CÁC CỔNG GIAO TIẾP ---

// Xem danh sách & Xử lý API
router.get('/', productController.getProducts);
router.get('/export', productController.exportToExcel);
router.post('/import', uploadExcel.single('file'), productController.importFromExcel);
router.post('/add', upload.array('images', 5), productController.addProduct);

// Cổng hiện Form sửa
router.get('/edit/:id', productController.showEditForm);

// Cổng thực hiện Cập nhật (Fix lỗi 404 Cannot POST /update/...)
router.post('/update/:id', upload.array('images', 5), productController.updateProduct);

// Cổng thực hiện Xóa
router.post('/delete/:id', productController.deleteProduct);

module.exports = router;