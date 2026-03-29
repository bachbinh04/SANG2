const orderModel = require('../models/orderModel');
const jwt = require('jsonwebtoken');
const { VNPay } = require('vnpay');

// Khởi tạo thực thể VNPAY
const vnpay = new VNPay({
    tmnCode: process.env.VNP_TMN_CODE,
    secureSecret: process.env.VNP_HASH_SECRET,
    vnpayHost: 'https://sandbox.vnpayment.vn',
});

// 1. [POST] Đặt hàng (Lưu DB và trả về thông tin thanh toán)
const placeOrder = async (req, res) => {
    try {
        let userId = null;
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        
        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                userId = decoded.userId; 
            } catch (err) {
                console.log("Token không hợp lệ, tiếp tục đặt hàng ẩn danh.");
            }
        }

        const { cartItems, shippingAddress, paymentMethod } = req.body;

        if (!cartItems || cartItems.length === 0) {
            return res.status(400).json({ success: false, message: 'Giỏ hàng đang trống!' });
        }

        // TÍNH TỔNG TIỀN TẠI SERVER (Quan trọng để tránh bị đổi giá ở client)
        const totalAmount = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

        // Gọi Model lưu đơn hàng
        // Lưu ý: Đảm bảo createOrderTransaction trả về ID của đơn hàng vừa tạo
        const orderId = await orderModel.createOrderTransaction(userId, cartItems, shippingAddress, paymentMethod);

        // Trả về cả ID và Tổng tiền để Frontend xử lý bước tiếp theo
        res.status(201).json({ 
            success: true, 
            message: 'Đặt hàng thành công!', 
            orderId: orderId,
            totalAmount: totalAmount 
        });

    } catch (error) {
        console.error('Lỗi đặt hàng:', error);
        res.status(500).json({ success: false, message: error.message || 'Lỗi xử lý đơn hàng' });
    }
};

// 2. [POST] Tạo URL thanh toán VNPay
const createPaymentUrl = async (req, res) => {
    try {
        const { amount, orderId } = req.body; 

        if (!amount || !orderId) {
            return res.status(400).json({ success: false, message: "Thiếu số tiền hoặc mã đơn hàng" });
        }

        const paymentUrl = vnpay.buildPaymentUrl({
            vnp_Amount: amount, // Thư viện thường tự nhân 100, nếu thiếu 2 số 0 hãy dùng: amount * 100
            vnp_TxnRef: orderId.toString(),
            vnp_OrderInfo: `Thanh toan don hang ${orderId}`,
            vnp_ReturnUrl: process.env.VNP_RETURN_URL, // Ví dụ: http://localhost:3000/order/vnpay-return
            vnp_IpAddr: req.ip || '127.0.0.1',
            vnp_CreateDate: new Date(),
        });

        res.status(200).json({ success: true, url: paymentUrl });
    } catch (error) {
        console.error("Lỗi tạo link VNPay:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// 3. [GET] Xử lý IPN (VNPay gọi server để cập nhật trạng thái)
const vnpayIpn = async (req, res) => {
    try {
        const verify = vnpay.verifyIpnCall(req.query);

        if (!verify.isSuccess) {
            return res.json({ RspCode: '97', Message: 'Fail checksum' });
        }

        const orderId = verify.vnp_TxnRef;
        const vnpAmount = verify.vnp_Amount / 100; 
        const responseCode = verify.vnp_ResponseCode;

        // Tìm đơn hàng trong DB
        const order = await orderModel.getOrderById(orderId);
        if (!order) {
            return res.json({ RspCode: '01', Message: 'Order not found' });
        }

        // Kiểm tra trạng thái tránh xử lý trùng
        if (order.status !== 'pending') {
            return res.json({ RspCode: '02', Message: 'Order already confirmed' });
        }

        // Cập nhật trạng thái dựa trên mã trả về của VNPay
        const newStatus = (responseCode === '00') ? 'confirmed' : 'cancelled';
        await orderModel.updateOrderStatus(orderId, newStatus);

        return res.json({ RspCode: '00', Message: 'Success' });

    } catch (error) {
        console.error("Lỗi xử lý IPN VNPay:", error);
        return res.json({ RspCode: '99', Message: 'Unknown error' });
    }
};

// 4. [GET] Lịch sử đơn hàng cá nhân
const getMyOrders = async (req, res) => {
    try {
        const userId = req.user.userId; 
        const orders = await orderModel.getUserOrders(userId);
        res.json({ success: true, data: orders });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

// 5. [PUT] Cập nhật trạng thái (Admin)
const updateStatus = async (req, res) => {
    try {
        const { orderId } = req.params; 
        const { status } = req.body; 

        await orderModel.updateOrderStatus(orderId, status);
        res.json({ success: true, message: `Cập nhật thành công!` });
    } catch (error) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// 6. [GET] Chi tiết đơn hàng
const showOrderDetail = async (req, res) => {
    try {
        const orderId = req.params.id;
        const order = await orderModel.getOrderById(orderId);
        const items = await orderModel.getOrderItems(orderId);

        if (!order) return res.status(404).send("Không tìm thấy đơn hàng!");

        res.render('admin/orders-detail', { order, items, path: 'orders' });
    } catch (error) {
        res.status(500).send("Lỗi tải trang");
    }
};

module.exports = { 
    placeOrder, 
    getMyOrders, 
    updateStatus,
    showOrderDetail,
    createPaymentUrl,
    vnpayIpn
};