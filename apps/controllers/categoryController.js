const categoryModel = require('../models/categoryModel');

// Hàm Helper: Tự động chuyển Tiếng Việt có dấu thành Slug (Đã Fix chuẩn)
const generateSlug = (str) => {
    return str
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .replace(/([^0-9a-z-\s])/g, '')
        .replace(/(\s+)/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-+|-+$/g, '');
};

// Hàm đệ quy giúp biến mảng phẳng từ CSDL thành Cây Danh Mục (Tree)
const buildCategoryTree = (categories, parentId = null) => {
    return categories
        .filter(category => category.ParentId === parentId)
        .map(category => ({
            ...category,
            children: buildCategoryTree(categories, category.CategoryId)
        }));
};

// [POST] Thêm mới danh mục
const addCategory = async (req, res) => {
    try {
        let { name, slug, parentId } = req.body;

        if (!name) {
            return res.status(400).json({ success: false, message: 'Tên danh mục không được để trống!' });
        }

        if (!slug) slug = generateSlug(name);

        const pId = (parentId && parentId !== "") ? parseInt(parentId) : null;
        let level = 1;
        let path = slug;

        if (pId !== null) {
            level = 2; // Nếu có cha thì là cấp 2 (Có thể phát triển thêm cấp 3 nếu cần)
        }

        const newId = await categoryModel.createCategory(name, slug, pId, level, path);
        
        // Trả về JSON chuẩn Web API
        res.status(201).json({ success: true, message: 'Tạo danh mục thành công!', categoryId: newId });

    } catch (error) {
        console.error('LỖI THÊM DANH MỤC:', error.message);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ success: false, message: 'Danh mục này đã tồn tại!' });
        }
        res.status(500).json({ success: false, message: 'Lỗi Database: ' + error.message });
    }
};

// [GET] Lấy danh sách cây danh mục (Trả về API)
const getCategories = async (req, res) => {
    try {
        const categories = await categoryModel.getAllCategories();
        const categoryTree = buildCategoryTree(categories, null);
        res.json({ success: true, data: categoryTree });
    } catch (error) {
        console.error('Lỗi lấy danh mục:', error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

// [GET] Mở form sửa danh mục (Dành cho Admin Render EJS)
const showEditForm = async (req, res) => {
    try {
        const id = req.params.id;
        // Gọi model lấy chi tiết danh mục (Ví dụ: await categoryModel.getCategoryById(id))
        // Nếu bạn chưa có EJS thì tạm render dòng chữ báo hiệu
        res.send(`
            <div style="text-align: center; margin-top: 50px;">
                <h2 style="color: #7b2cbf;">Đang xây dựng form SỬA danh mục ID: ${id}</h2>
                <a href="/admin/categories" style="padding: 10px; background: #7b2cbf; color: white;">Quay lại</a>
            </div>
        `);
    } catch (error) {
        console.error(error);
        res.status(500).send("Lỗi tải form sửa danh mục");
    }
};

// [POST] Cập nhật danh mục
const updateCategory = async (req, res) => {
    try {
        const id = req.params.id;
        // Logic gọi Model để update CSDL: await categoryModel.updateCategory(id, req.body);
        res.redirect('/admin/categories');
    } catch (error) {
        console.error(error);
        res.status(500).send("Lỗi cập nhật danh mục");
    }
};

// [POST] Xóa danh mục
const deleteCategory = async (req, res) => {
    try {
        const id = req.params.id;
        await categoryModel.deleteCategory(id); 
        const backURL = req.get('Referer') || '/admin/categories';
        res.redirect(backURL);
    } catch (error) {
        console.error("Lỗi xóa danh mục:", error);
        res.status(500).send("Lỗi xóa danh mục");
    }
};

module.exports = { 
    addCategory, 
    getCategories, 
    showEditForm, 
    updateCategory, 
    deleteCategory 
};