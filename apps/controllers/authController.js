const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
require('dotenv').config();

// [POST] API Đăng ký
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // 1. Kiểm tra xem user đã tồn tại chưa
        const existingUser = await userModel.findByEmail(email);
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'Email này đã được sử dụng!' });
        }

        // 2. Mã hóa mật khẩu (Băm 10 vòng)
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        // 3. Lưu vào Database
        const userId = await userModel.createUser(name, email, passwordHash);

        res.status(201).json({ success: true, message: 'Đăng ký tài khoản thành công!', userId });
    } catch (error) {
        console.error('Lỗi đăng ký:', error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

// [POST] API Đăng nhập
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. Tìm user theo email
        const user = await userModel.findByEmail(email);
        if (!user) {
            return res.status(400).json({ success: false, message: 'Email hoặc mật khẩu không đúng!' });
        }

        // 2. So sánh mật khẩu nhập vào với mật khẩu đã băm trong DB
        const isMatch = await bcrypt.compare(password, user.PasswordHash);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Email hoặc mật khẩu không đúng!' });
        }

        // 3. Tạo JWT Token
        const payload = {
            userId: user.UserId,
            role: user.Role
        };
        const token = jwt.sign(payload, process.env.JWT_SECRET, {
            expiresIn: process.env.JWT_EXPIRES_IN // Lấy từ file .env (VD: 1d)
        });

        res.json({
            success: true,
            message: 'Đăng nhập thành công!',
            token: token,
            user: {
                id: user.UserId,
                name: user.Name,
                email: user.Email,
                role: user.Role
            }
        });
    } catch (error) {
        console.error('Lỗi đăng nhập:', error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

module.exports = { register, login };