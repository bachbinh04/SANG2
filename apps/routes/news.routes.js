const express = require('express');
const router = express.Router();
const newsController = require('../controllers/newsController');
const { verifyToken, isAdmin } = require('../middlewares/authMiddleware');

// Xem tin tức: http://localhost:3000/api/news?type=promotion
router.get('/', newsController.getAllNews);

// Admin đăng tin
router.post('/add', verifyToken, isAdmin, newsController.addNews);

module.exports = router;