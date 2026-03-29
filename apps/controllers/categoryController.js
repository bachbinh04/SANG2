const categoryModel = require('../models/categoryModel');

// Hàm Helper: Tự động chuyển Tiếng Việt có dấu thành Slug 
const generateSlug = (str) => {
    return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').replace(/([^0-9a-z-\s])/g, '').replace(/(\s+)/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
};

// [POST] Thêm mới danh mục
const addCategory = async (req, res) => {
    try {
        let { name, slug, parentId } = req.body;
        if (!name) return res.status(400).json({ success: false, message: 'Tên danh mục không được để trống!' });
        if (!slug) slug = generateSlug(name);

        const pId = (parentId && parentId !== "") ? parseInt(parentId) : null;
        let level = pId !== null ? 2 : 1;
        let path = slug;

        const newId = await categoryModel.createCategory(name, slug, pId, level, path);
        res.status(201).json({ success: true, message: 'Tạo danh mục thành công!', categoryId: newId });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ success: false, message: 'Danh mục này đã tồn tại!' });
        }
        res.status(500).json({ success: false, message: 'Lỗi Database: ' + error.message });
    }
};

// Hàm đệ quy giúp biến mảng phẳng thành Cây (Tree)
const buildCategoryTree = (categories, parentId = null) => {
    return categories
        .filter(category => category.ParentId === parentId)
        .map(category => ({
            ...category,
            children: buildCategoryTree(categories, category.CategoryId)
        }));
};

// [GET] Lấy danh sách cây danh mục
const getCategories = async (req, res) => {
    try {
        const categories = await categoryModel.getAllCategories();
        const categoryTree = buildCategoryTree(categories, null);
        res.json({ success: true, data: categoryTree });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

// [GET] Mở form sửa danh mục
const showEditForm = async (req, res) => {
    try {
        const id = req.params.id;
        
        // Gọi Model để lấy dữ liệu
        const category = await categoryModel.getCategoryById(id);
        const categories = await categoryModel.getAllCategories(); 
        
        if (!category) {
            return res.status(404).send("Không tìm thấy danh mục này!");
        }

        // Render ra giao diện (File categories-edit.ejs)
        res.render('admin/categories-edit', { 
            category: category, 
            categories: categories 
        });
    } catch (error) {
        console.error("Lỗi tải form sửa danh mục:", error);
        res.status(500).send("Lỗi tải form sửa danh mục");
    }
};

// [POST] Cập nhật danh mục
const updateCategory = async (req, res) => {
    try {
        const id = req.params.id;
        let { name, parentId } = req.body;

        // Tạo slug mới dựa trên tên mới
        let slug = generateSlug(name);
        
        const pId = (parentId && parentId !== "") ? parseInt(parentId) : null;
        let level = pId !== null ? 2 : 1;
        let path = slug;

        // Gọi Model để lưu vào Database
        await categoryModel.updateCategory(id, name, slug, pId, level, path);

        // Chuyển hướng về trang danh sách
        res.redirect('/admin/categories'); 
    } catch (error) {
        console.error("Lỗi cập nhật danh mục:", error);
        res.status(500).send("Lỗi cập nhật danh mục");
    }
};

// [POST] Xóa thẳng tay danh mục và toàn bộ sản phẩm bên trong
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

module.exports = { addCategory, getCategories, showEditForm, updateCategory, deleteCategory };