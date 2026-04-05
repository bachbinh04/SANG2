const orderModel = require('../models/orderModel');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const qs = require('qs');
const moment = require('moment');

// Hàm Helper: Sắp xếp tham số URL theo bảng chữ cái (Bắt buộc của VNPay)
function sortObject(obj) {
    let sorted = {};
    let str = [];
    let key;
    for (key in obj){
        if (obj.hasOwnProperty(key)) {
            str.push(encodeURIComponent(key));
        }
    }
    str.sort();
    for (key = 0; key < str.length; key++) {
        sorted[str[key]] = encodeURIComponent(obj[str[key]]).replace(/%20/g, "+");
    }
    return sorted;
}

// 1. [POST] Khách hàng đặt hàng
const placeOrder = async (req, res) => {
    try {
        let userId = null;
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                userId = decoded.userId; 
            } catch (err) {} 
        }

        const { cartItems, shippingAddress, paymentMethod, totalAmount } = req.body;

        if (!cartItems || cartItems.length === 0) {
            return res.status(400).json({ success: false, message: 'Giỏ hàng đang trống!' });
        }

        // Tạo đơn hàng lưu vào Database
        const orderId = await orderModel.createOrderTransaction(userId, cartItems, shippingAddress, paymentMethod);

        // --- RẼ NHÁNH THANH TOÁN VNPAY ---
        if (paymentMethod === 'VNPAY') {
            let ipAddr = req.headers['x-forwarded-for'] || req.connection.remoteAddress || req.socket.remoteAddress || req.connection.socket.remoteAddress;
            
            // Lấy thông tin từ file .env
            let tmnCode = process.env.VNP_TMNCODE;
            let secretKey = process.env.VNP_HASHSECRET;
            let vnpUrl = process.env.VNP_URL;
            let returnUrl = process.env.VNP_RETURNURL;

            let date = new Date();
            let createDate = moment(date).format('YYYYMMDDHHmmss');
            
            // Mã giao dịch (Cộng thêm giờ phút giây để test không bị trùng mã cũ)
            let vnp_TxnRef = orderId + '_' + moment(date).format('HHmmss'); 
            
            let vnp_Params = {};
            vnp_Params['vnp_Version'] = '2.1.0';
            vnp_Params['vnp_Command'] = 'pay';
            vnp_Params['vnp_TmnCode'] = tmnCode;
            vnp_Params['vnp_Locale'] = 'vn';
            vnp_Params['vnp_CurrCode'] = 'VND';
            vnp_Params['vnp_TxnRef'] = vnp_TxnRef;
            vnp_Params['vnp_OrderInfo'] = 'Thanh toan don hang ' + orderId;
            vnp_Params['vnp_OrderType'] = 'other';
            vnp_Params['vnp_Amount'] = totalAmount * 100; // VNPay yêu cầu nhân 100
            vnp_Params['vnp_ReturnUrl'] = returnUrl;
            vnp_Params['vnp_IpAddr'] = ipAddr;
            vnp_Params['vnp_CreateDate'] = createDate;

            vnp_Params = sortObject(vnp_Params);

            // Băm chữ ký bảo mật
            let signData = qs.stringify(vnp_Params, { encode: false });
            let hmac = crypto.createHmac("sha512", secretKey);
            let signed = hmac.update(new Buffer.from(signData, 'utf-8')).digest("hex"); 
            vnp_Params['vnp_SecureHash'] = signed;
            vnpUrl += '?' + qs.stringify(vnp_Params, { encode: false });

            // Trả link về cho Frontend tự động bay qua VNPay
            return res.status(200).json({ success: true, paymentUrl: vnpUrl });
        }

        // --- RẼ NHÁNH THANH TOÁN TIỀN MẶT (COD) ---
        res.status(201).json({ success: true, message: 'Đặt hàng thành công!', orderId: orderId });

    } catch (error) {
        console.error('Lỗi đặt hàng:', error);
        res.status(400).json({ success: false, message: error.message || 'Lỗi xử lý đơn hàng' });
    }
};

// 1.5 [GET] Hứng kết quả từ VNPay trả về
const vnpayReturn = async (req, res) => {
    try {
        let vnp_Params = req.query;
        let secureHash = vnp_Params['vnp_SecureHash'];

        delete vnp_Params['vnp_SecureHash'];
        delete vnp_Params['vnp_SecureHashType'];

        vnp_Params = sortObject(vnp_Params);

        let secretKey = process.env.VNP_HASHSECRET;
        let signData = qs.stringify(vnp_Params, { encode: false });
        let hmac = crypto.createHmac("sha512", secretKey);
        let signed = hmac.update(new Buffer.from(signData, 'utf-8')).digest("hex");     

        // Kiểm tra chữ ký xem có bị Hacker sửa giá tiền không
        if (secureHash === signed) {
            let vnp_ResponseCode = vnp_Params['vnp_ResponseCode'];
            let orderIdRaw = vnp_Params['vnp_TxnRef'];
            let orderId = orderIdRaw.split('_')[0]; // Lấy lại mã Order gốc

            if (vnp_ResponseCode === '00') {
                // Thành công: Đổi status trong DB và bay về trang thành công
                await orderModel.updateOrderStatus(orderId, 'paid');
                res.redirect('/success?orderId=' + orderId);
            } else {
                // Thất bại / Hủy: Đổi status trong DB và bay về trang thất bại
                await orderModel.updateOrderStatus(orderId, 'cancelled');
                res.redirect('/failed');
            }
        } else {
            res.redirect('/failed?reason=invalid_signature');
        }
    } catch (error) {
        console.error('Lỗi VNPay Return:', error);
        res.redirect('/failed');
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

        const validStatuses = ['pending', 'confirmed', 'paid', 'shipping', 'delivered', 'cancelled'];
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

module.exports = { 
    placeOrder, 
    vnpayReturn, // Đừng quên export hàm này!
    getMyOrders, 
    updateStatus 
};