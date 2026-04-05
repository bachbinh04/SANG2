const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { verifyToken, isAdmin } = require('../middlewares/authMiddleware');

// User đặt hàng
router.post('/place-order', verifyToken, orderController.placeOrder);

// User xem lịch sử mua hàng của chính mình
router.get('/my-orders', verifyToken, orderController.getMyOrders);

// Admin cập nhật trạng thái đơn hàng (Cần cả 2 quyền: Đăng nhập + Admin)
router.put('/:orderId/status', verifyToken, isAdmin, orderController.updateStatus);

router.get('/vnpay_return', orderController.vnpayReturn);

module.exports = router;