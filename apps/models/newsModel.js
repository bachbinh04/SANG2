const pool = require('../config/db');

// Lấy danh sách tất cả tin tức & khuyến mãi (chỉ lấy bài IsActive = 1)
const getAllNews = async () => {
    const [rows] = await pool.query('SELECT * FROM `news` WHERE IsActive = 1 ORDER BY `CreatedAt` DESC');
    return rows;
};

// Lấy chi tiết 1 bài viết dựa vào đường dẫn (Slug)
const getNewsBySlug = async (slug) => {
    const [rows] = await pool.query('SELECT * FROM `news` WHERE `Slug` = ? AND IsActive = 1', [slug]);
    return rows[0];
};
// [THÊM MỚI] Hàm cho Admin thêm bài viết vào Database
const createNews = async (title, slug, content, image, type, isActive) => {
    const [result] = await pool.query(
        'INSERT INTO `news` (`Title`, `Slug`, `Content`, `Image`, `Type`, `IsActive`) VALUES (?, ?, ?, ?, ?, ?)',
        [title, slug, content, image, type, isActive]
    );
    return result.insertId;
};

module.exports = { getAllNews, getNewsBySlug, createNews };
