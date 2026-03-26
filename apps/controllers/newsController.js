const newsModel = require('../models/newsModel');

// [POST] Thêm tin tức (Admin)
const addNews = async (req, res) => {
    try {
        const newsData = req.body;
        const newId = await newsModel.createNews(newsData);
        res.status(201).json({ success: true, message: 'Đăng tin tức thành công!', newsId: newId });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ success: false, message: 'Slug tin tức này đã tồn tại!' });
        }
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

// [GET] Lấy danh sách tin tức (Public)
const getAllNews = async (req, res) => {
    try {
        const { type } = req.query; // Lọc theo 'tech' hoặc 'promotion'
        const news = await newsModel.getActiveNews(type);
        res.json({ success: true, data: news });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi lấy tin tức' });
    }
};

module.exports = { addNews, getAllNews };