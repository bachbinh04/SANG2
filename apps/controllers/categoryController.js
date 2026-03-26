const categoryModel = require('../models/categoryModel');

// Hàm Helper: Tự động chuyển Tiếng Việt có dấu thành Slug 
const generateSlug = (str) => {
    return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').replace(/([^0-9a-z-\s])/g, '').replace(/(\s+)/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
};

// [POST] Thêm mới danh mục
const addCategory = async (req, res) => {
    try {
        console.log("===> DỮ LIỆU TỪ FORM GỬI LÊN:", req.body); // Check xem Form có gửi đúng biến không

        let { name, slug, parentId } = req.body;

        if (!name) {
            return res.status(400).json({ success: false, message: 'Tên danh mục không được để trống!' });
        }

        if (!slug) {
            slug = generateSlug(name);
        }

        // SỬA LỖI Ở ĐÂY: Thay vì null, dùng 0 cho danh mục chính để tránh lỗi NOT NULL của MySQL
        const pId = (parentId && parentId !== "") ? parseInt(parentId) : null;
        let level = 1;
        let path = slug;

        if (pId !== null) {
            level = 2; // Nếu có cha thì là cấp 2
        }

        const newId = await categoryModel.createCategory(name, slug, pId, level, path);
        res.status(201).json({ success: true, message: 'Tạo danh mục thành công!', categoryId: newId });

    } catch (error) {
        console.error('===> LỖI MYSQL:', error.message); // IN LỖI RA TERMINAL

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ success: false, message: 'Danh mục này đã tồn tại!' });
        }
        // Gửi thẳng câu lỗi của MySQL lên giao diện để bạn dễ thấy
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

        // Gọi hàm đệ quy để build tree từ mảng gốc
        const categoryTree = buildCategoryTree(categories, null);

        res.json({ success: true, data: categoryTree });
    } catch (error) {
        console.error('Lỗi lấy danh mục:', error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

// [GET] Mở form sửa danh mục
const showEditForm = async (req, res) => {
    try {
        const id = req.params.id;
        // Tạm thời hiển thị chữ để test vì bạn chưa tạo file giao diện categories-edit.ejs
        res.send(`
            <div style="font-family: Arial, sans-serif; text-align: center; margin-top: 50px;">
                <h2 style="color: #696cff;">Đang xây dựng giao diện Sửa cho Danh mục ID: ${id}</h2>
                <a href="/admin/categories" style="padding: 10px 20px; background: #696cff; color: white; text-decoration: none; border-radius: 5px;">Quay lại danh sách</a>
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
        // Logic gọi Model để update CSDL sẽ viết ở đây
        // ...

        res.redirect('/admin/categories'); // Làm xong thì quay về trang danh sách
    } catch (error) {
        console.error(error);
        res.status(500).send("Lỗi cập nhật danh mục");
    }
};

// [POST] Xóa danh mục
const deleteCategory = async (req, res) => {
    try {
        const id = req.params.id;
        
        // 1. Lệnh này sẽ thực sự xóa dữ liệu trong MySQL
        // (Lưu ý: Bạn kiểm tra lại xem trong file categoryModel.js của bạn hàm xóa tên là gì nhé. 
        // Thường là deleteCategory hoặc delete)
        await categoryModel.deleteCategory(id); 
        
        // 2. Xóa xong thì load lại trang
        const backURL = req.get('Referer') || '/admin/categories';
        res.redirect(backURL);
    } catch (error) {
        console.error("Lỗi xóa danh mục:", error);
        res.status(500).send("Lỗi xóa danh mục");
    }
};

module.exports = { addCategory, getCategories, showEditForm, updateCategory, deleteCategory };