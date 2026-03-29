const newsModel = require('../models/newsModel');

// 1. Hiển thị Form đăng tin
const renderCreateForm = (req, res) => {
    res.render('admin/news-create', { 
        title: 'Đăng Bài Viết Mới',
        path: 'news' // Truyền path để Menu bên trái (nếu có) highlight nút Tin tức đang được chọn
    });
};

// 2. Xử lý lưu dữ liệu vào Database
const createNews = async (req, res) => {
    try {
        const { title, slug, content, type, isActive } = req.body;
        
        // Kiểm tra xem Multer có bắt được file ảnh tải lên không
        let imagePath = '/img/no-image.png'; // Ảnh mặc định nếu lỗi hoặc người dùng không tải lên
        if (req.file) {
            // Lấy tên file ảnh thực tế đã được Multer lưu và ghép đường dẫn
            imagePath = '/img/' + req.file.filename; 
        }

        // Gọi model lưu vào Database
        await newsModel.createNews(
            title, 
            slug, 
            content, 
            imagePath, // Truyền link ảnh động vào DB
            type, 
            isActive || 1
        );

        // Đăng bài thành công -> Bật thông báo và đẩy về danh sách tin tức của Admin
        res.send("<script>alert('Đăng bài thành công!'); window.location.href='/admin/news';</script>");
        
    } catch (error) {
        console.error("Lỗi đăng tin:", error);
        res.status(500).send("Lỗi: Không thể đăng bài viết. Có thể đường dẫn (Slug) đã bị trùng với bài khác!");
    }
};

module.exports = { renderCreateForm, createNews };