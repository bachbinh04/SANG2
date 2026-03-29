const express = require('express');
const router = express.Router();

// Lấy controller tương ứng
const authController = require('../controllers/authController');

// Khai báo chuẩn phương thức POST
router.post('/register', authController.register);
router.post('/login', authController.login);

// Xuất router ra để app.js dùng được
module.exports = router;