const pool = require('../config/db');

// Tạo danh mục mới
const createCategory = async (name, slug, parentId, level, path) => {
    // Dùng dấu backtick ` để bọc tên bảng và cột, tránh xung đột từ khóa hệ thống
    const [result] = await pool.query(
        'INSERT INTO `categories` (`Name`, `Slug`, `ParentId`, `Level`, `Path`) VALUES (?, ?, ?, ?, ?)',
        [name, slug, parentId, level, path]
    );
    return result.insertId;
};

// Lấy danh sách toàn bộ cây danh mục
const getAllCategories = async () => {
    const [rows] = await pool.query('SELECT * FROM `categories` ORDER BY `Level` ASC, `ParentId` ASC');
    return rows;
};
// [DELETE] Xóa thẳng tay danh mục và toàn bộ sản phẩm bên trong
const deleteCategory = async (id) => {
    try {
        // Bước 1: Quét sạch không thương tiếc các sản phẩm thuộc danh mục này
        await pool.query('DELETE FROM products WHERE CategoryId = ?', [id]);
        
        // Bước 2: Đường đã quang, trảm luôn danh mục
        const [result] = await pool.query('DELETE FROM categories WHERE CategoryId = ?', [id]);
        return result;
    } catch (error) {
        throw error;
    }
};
// Lấy 1 danh mục theo ID
const getCategoryById = async (id) => {
    try {
        const [rows] = await pool.query('SELECT * FROM categories WHERE CategoryId = ?', [id]);
        return rows[0]; 
    } catch (error) {
        throw error;
    }
};

// Cập nhật thông tin danh mục
const updateCategory = async (id, name, slug, parentId, level, path) => {
    try {
        const [result] = await pool.query(
            `UPDATE categories 
             SET Name = ?, Slug = ?, ParentId = ?, Level = ?, Path = ? 
             WHERE CategoryId = ?`,
            [name, slug, parentId, level, path, id]
        );
        return result;
    } catch (error) {
        throw error;
    }
};
module.exports = {
    createCategory,
    getAllCategories,
    deleteCategory,
    getCategoryById,
    updateCategory
};