const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { verifyToken, isAdmin } = require('../middlewares/authMiddleware');

// ==========================================
// 1. NHÓM ROUTE QUẢN LÝ ĐƠN HÀNG CƠ BẢN
// ==========================================

// Khách hàng đặt hàng (Lưu thông tin vào Database)
router.post('/place-order', verifyToken, orderController.placeOrder);

// Khách hàng xem lịch sử đơn hàng của chính mình
router.get('/my-orders', verifyToken, orderController.getMyOrders);

// Admin cập nhật trạng thái đơn hàng (Cần quyền Admin)
router.put('/:orderId/status', verifyToken, isAdmin, orderController.updateStatus);


// ==========================================
// 2. NHÓM ROUTE THANH TOÁN VNPAY
// ==========================================

// Bước A: Tạo URL thanh toán để gửi cho Frontend redirect khách đi
router.post('/create-payment', orderController.createPaymentUrl);

// Bước B: Route nhận kết quả từ VNPay (IPN) để cập nhật DB ngầm
// Lưu ý: Không dùng verifyToken ở đây vì VNPay gọi trực tiếp server-to-server
router.get('/vnpay-ipn', orderController.vnpayIpn);

// Bước C: Route xử lý khi user được redirect về sau khi thanh toán
router.get('/vnpay-return', (req, res) => {
    const query = req.query;
    const isSuccess = query.vnp_ResponseCode === '00'; // '00' là mã thành công
    
    // Render file giao diện kết quả từ thư mục apps/views/client/
    res.render('client/payment_result', { 
        title: isSuccess ? 'Thanh toán thành công' : 'Thanh toán thất bại',
        orderId: query.vnp_TxnRef,
        amount: query.vnp_Amount / 100, // VNPay gửi số tiền nhân 100
        isSuccess: isSuccess,
        data: query
    });
});

module.exports = router;    