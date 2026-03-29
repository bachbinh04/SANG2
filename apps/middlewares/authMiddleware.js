const jwt = require('jsonwebtoken');
require('dotenv').config();

// 1. Kiểm tra xem người dùng có gửi Token hợp lệ không
const verifyToken = (req, res, next) => {
    // Lấy token từ header 'Authorization: Bearer <token>'
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ success: false, message: 'Không tìm thấy Token. Vui lòng đăng nhập!' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decodedUser) => {
        if (err) {
            return res.status(403).json({ success: false, message: 'Token không hợp lệ hoặc đã hết hạn!' });
        }
        
        // Lưu thông tin giải mã vào req để các bước sau sử dụng
        req.user = decodedUser; 
        next(); 
    });
};

// 2. Kiểm tra xem người dùng có phải là Admin không
const isAdmin = (req, res, next) => {
    // SỬA Ở ĐÂY: Dùng req.user.role thay vì roleName. 
    // Dùng toLowerCase() để chấp nhận cả 'Admin' lẫn 'admin'
    if (req.user && req.user.role && req.user.role.toLowerCase() === 'admin') {
        next();
    } else {
        return res.status(403).json({ success: false, message: "Bạn không có quyền truy cập!" });
    }
};

module.exports = { verifyToken, isAdmin };