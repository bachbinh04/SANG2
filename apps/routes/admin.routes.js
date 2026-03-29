const express = require('express');
const router = express.Router();

// --- GỌI MIDDLEWARE UPLOAD TỪ FILE DÙNG CHUNG ---
const { uploadNews } = require('../middlewares/uploadMiddleware');

// Import các Models để lấy dữ liệu đổ ra giao diện
const categoryModel = require('../models/categoryModel');
const productModel = require('../models/productModel');
const orderModel = require('../models/orderModel');
const newsModel = require('../models/newsModel');

// Import Controllers 
const adminNewsController = require('../controllers/adminNewsController');
const productController = require('../controllers/productController');
const categoryController = require('../controllers/categoryController'); 

// --- CÁC ROUTE TIN TỨC (Dùng chung tiền tố /admin từ app.js) ---
router.get('/news/create', adminNewsController.renderCreateForm);
// ĐÃ SỬA: Đổi upload.single thành uploadNews.single
router.post('/news/create', uploadNews.single('imageFile'), adminNewsController.createNews);


// --- CÁC ROUTE QUẢN LÝ KHÁC ---

// 1. TRANG DASHBOARD (TỔNG QUAN)
router.get('/', (req, res) => {
    res.render('admin/dashboard', { 
        title: 'Bảng điều khiển',
        path: 'dashboard' 
    });
});

router.get('/categories', async (req, res) => {
    try {
        const categories = await categoryModel.getAllCategories();
        res.render('admin/categories', { 
            title: 'Quản lý danh mục', 
            categories: categories,
            path: 'categories'
        });
    } catch (error) {
        res.status(500).send("Lỗi lấy danh sách danh mục");
    }
});

// Các Route Sửa và Xóa Danh mục
router.get('/categories/edit/:id', categoryController.showEditForm);
router.post('/categories/edit/:id', categoryController.updateCategory);
router.post('/categories/delete/:id', categoryController.deleteCategory);

router.get('/products', async (req, res) => {
    try {
        const products = await productModel.getActiveProducts();
        const categories = await categoryModel.getAllCategories();
        res.render('admin/products', { 
            title: 'Quản lý sản phẩm', 
            products: products,
            categories: categories,
            path: 'products'
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Lỗi lấy danh sách sản phẩm");
    }
});

// Các Route Sửa và Xóa Sản phẩm
router.get('/products/edit/:id', productController.showEditForm);
router.post('/products/edit/:id', productController.updateProduct);
router.post('/products/delete/:id', productController.deleteProduct);


// 4. TRANG QUẢN LÝ ĐƠN HÀNG
router.get('/orders', async (req, res) => {
    try {
        const orders = await orderModel.getAllOrdersForAdmin();
        res.render('admin/orders', { 
            title: 'Quản lý đơn hàng', 
            orders: orders,
            path: 'orders'
        });
    } catch (error) {
        res.status(500).send("Lỗi lấy danh sách đơn hàng");
    }
});

// 5. TRANG QUẢN LÝ TIN TỨC / KHUYẾN MÃI
router.get('/news', async (req, res) => {
    try {
        const newsList = await newsModel.getAllNews(); 
        res.render('admin/news', { 
            title: 'Quản lý tin tức', 
            news: newsList,
            path: 'news'
        });
    } catch (error) {
        res.status(500).send("Lỗi lấy danh sách tin tức");
    }
});

// 6. TRANG LOGIN ADMIN (Giao diện đăng nhập)
router.get('/login', (req, res) => {
    res.render('admin/login', { layout: false }); 
});
module.exports = router;