const orderModel = require('../models/orderModel');
const jwt = require('jsonwebtoken'); // Nhớ import jwt ở đầu file nhé
// 1. [POST] Khách hàng đặt hàng
const placeOrder = async (req, res) => {
    try {
        // Tự động kiểm tra Token để lấy userId (Cho phép cả khách không đăng nhập)
        let userId = null;
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                userId = decoded.userId; 
            } catch (err) {} // Bỏ qua nếu token hết hạn
        }

        const { cartItems, shippingAddress, paymentMethod } = req.body;

        if (!cartItems || cartItems.length === 0) {
            return res.status(400).json({ success: false, message: 'Giỏ hàng đang trống!' });
        }

        const orderId = await orderModel.createOrderTransaction(userId, cartItems, shippingAddress, paymentMethod);

        res.status(201).json({ success: true, message: 'Đặt hàng thành công!', orderId: orderId });

    } catch (error) {
        console.error('Lỗi đặt hàng:', error);
        res.status(400).json({ success: false, message: error.message || 'Lỗi xử lý đơn hàng' });
    }
};
// 2. [GET] Xem lịch sử đơn hàng của chính mình (User)
const getMyOrders = async (req, res) => {
    try {
        const userId = req.user.userId;
        const orders = await orderModel.getUserOrders(userId);
        res.json({ success: true, data: orders });
    } catch (error) {
        console.error('Lỗi lấy lịch sử đơn hàng:', error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

// 3. [PUT] Cập nhật trạng thái đơn hàng (Chỉ Admin)
const updateStatus = async (req, res) => {
    try {
        const { orderId } = req.params; 
        const { status } = req.body; 

        const validStatuses = ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ!' });
        }

        await orderModel.updateOrderStatus(orderId, status);
        res.json({ success: true, message: `Đã cập nhật đơn hàng thành: ${status}` });

    } catch (error) {
        console.error('Lỗi cập nhật trạng thái:', error);
        res.status(400).json({ success: false, message: error.message });
    }
};
const showOrderDetail = async (req, res) => {
    try {
        const orderId = req.params.id;
        
        // Gọi model lấy dữ liệu
        const order = await orderModel.getOrderById(orderId);
        const items = await orderModel.getOrderItems(orderId);

        if (!order) {
            return res.status(404).send("Không tìm thấy đơn hàng!");
        }

        // Truyền ra giao diện
        res.render('admin/orders-detail', { 
            order: order, 
            items: items,
            path: 'orders' 
        });
    } catch (error) {
        console.error("Lỗi xem chi tiết đơn hàng:", error);
        res.status(500).send("Lỗi tải trang chi tiết đơn hàng");
    }
};
// CHỈ EXPORT DUY NHẤT 1 LẦN Ở CUỐI FILE
module.exports = { 
    placeOrder, 
    getMyOrders, 
    updateStatus,
    showOrderDetail 
};