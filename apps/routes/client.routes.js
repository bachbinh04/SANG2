const express = require('express');
const router = express.Router();
const productModel = require('../models/productModel');
const categoryModel = require('../models/categoryModel');
const newsModel = require('../models/newsModel'); // <== Thêm model tin tức

// Middleware hỗ trợ lấy danh mục cho tất cả các trang
const loadCommonData = async (req, res, next) => {
    try {
        res.locals.categories = await categoryModel.getAllCategories();
        next();
    } catch (error) {
        next(error);
    }
};
router.use(loadCommonData);

// 1. Trang chủ
router.get('/', async (req, res) => {
    const products = await productModel.getActiveProducts();
    res.render('client/index', { title: 'Trang chủ - Polaris', products });
});

// 2. Trang Cửa hàng
router.get('/shop', async (req, res) => {
    const products = await productModel.getActiveProducts();
    res.render('client/shop', { title: 'Cửa hàng - Polaris', products });
});

// 3. Trang Chi tiết sản phẩm
router.get('/product/:slug', async (req, res) => {
    try {
        const product = await productModel.getProductBySlug(req.params.slug);
        if (!product) return res.status(404).send("Không tìm thấy sản phẩm");
        res.render('client/product-detail', { title: product.Name, product });
    } catch (error) {
        res.status(500).send("Lỗi server");
    }
});

// 4. Trang Giỏ hàng và Thanh toán
router.get('/cart', (req, res) => res.render('client/cart', { title: 'Giỏ hàng' }));
router.get('/checkout', (req, res) => res.render('client/checkout', { title: 'Thanh toán' }));

// 5. Trang Đăng nhập / Đăng ký
router.get('/login', (req, res) => res.render('client/login', { title: 'Đăng nhập' }));
router.get('/register', (req, res) => res.render('client/register', { title: 'Đăng ký' }));

// 6. [THÊM MỚI] Trang Danh sách Tin tức & Khuyến mãi
router.get('/news', async (req, res) => {
    try {
        const newsList = await newsModel.getAllNews();
        res.render('client/news', { title: 'Tin tức & Khuyến mãi - Polaris', newsList });
    } catch (error) {
        console.error(error);
        res.status(500).send("Lỗi tải trang tin tức");
    }
});

// 7. [THÊM MỚI] Trang Chi tiết bài viết
router.get('/news/:slug', async (req, res) => {
    try {
        const article = await newsModel.getNewsBySlug(req.params.slug);
        if (!article) return res.status(404).send("Không tìm thấy bài viết");
        res.render('client/news-detail', { title: article.Title, article });
    } catch (error) {
        res.status(500).send("Lỗi tải bài viết");
    }
});

module.exports = router;