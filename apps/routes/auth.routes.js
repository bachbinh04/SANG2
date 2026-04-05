const express = require('express');
const router = express.Router();
const passport = require('passport');
const jwt = require('jsonwebtoken');

// Lấy controller tương ứng
const authController = require('../controllers/authController');

// Khai báo chuẩn phương thức POST
router.post('/register', authController.register);
router.post('/login', authController.login);

// 1. Tuyến đường đưa người dùng sang Google
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

// 2. Tuyến đường Google trả người dùng về
router.get('/google/callback',
    passport.authenticate('google', { failureRedirect: '/login' }),
    (req, res) => {
        // Tạo Token JWT
        const token = jwt.sign(
            { id: req.user.UserId, role: req.user.RoleId },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
        );

        // Lưu vào Cookie
        res.cookie('token', token, { httpOnly: true });

        // [TÍNH NĂNG MỚI] Phân luồng Admin và User
        // Nhìn vào Database của ZME: RoleId = 1 (hoặc Role = 'admin') là Quản trị viên
        if (req.user.Role === 'admin' || req.user.RoleId === 1) {
            res.redirect('/admin'); // Trải thảm đỏ vào thẳng Dashboard
        } else {
            res.redirect('/'); // Khách thì ra ngoài Cửa hàng mua sắm
        }
    }
);

router.get('/logout', (req, res, next) => {
    req.logout((err) => {
        if (err) return next(err);
        res.clearCookie('token'); // Xóa luôn token (nếu có)
        res.redirect('/'); // Xóa xong đá về trang chủ
    });
});

// Xuất router ra để app.js dùng được
module.exports = router;