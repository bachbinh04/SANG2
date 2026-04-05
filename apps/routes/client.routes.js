const express = require('express');
const router = express.Router();
const productModel = require('../models/productModel');
const categoryModel = require('../models/categoryModel');
const newsModel = require('../models/newsModel');

// 1. [THÊM MỚI] Hàm đệ quy tạo Cây danh mục
const buildCategoryTree = (categories, parentId = null) => {
    return categories
        .filter(category => category.ParentId === parentId)
        .map(category => ({
            ...category,
            children: buildCategoryTree(categories, category.CategoryId)
        }));
};

// 2. [NÂNG CẤP] Middleware tự động ép Cây và truyền cho toàn bộ giao diện
const loadCommonData = async (req, res, next) => {
    try {
        // Lấy danh sách phẳng từ Database
        const rawCategories = await categoryModel.getAllCategories();
        
        // Truyền danh sách phẳng cũ (Phòng trường hợp chỗ nào đó trong code vẫn đang xài)
        res.locals.categories = rawCategories; 
        
        // Truyền Cây danh mục phân cấp cho Mega Menu
        res.locals.categoryTree = buildCategoryTree(rawCategories, null); 
        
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
router.get('/success', (req, res) => res.render('client/success', { title: 'Đặt hàng thành công' }));
router.get('/failed', (req, res) => res.render('client/failed', { title: 'Thanh toán thất bại' }));

// 5. Trang Đăng nhập / Đăng ký
router.get('/login', (req, res) => res.render('client/login', { title: 'Đăng nhập' }));
router.get('/register', (req, res) => res.render('client/register', { title: 'Đăng ký' }));

// 6. Trang Danh sách Tin tức & Khuyến mãi
router.get('/news', async (req, res) => {
    try {
        const newsList = await newsModel.getAllNews();
        res.render('client/news', { title: 'Tin tức & Khuyến mãi - Polaris', newsList });
    } catch (error) {
        console.error(error);
        res.status(500).send("Lỗi tải trang tin tức");
    }
});

// 7. Trang Chi tiết bài viết
router.get('/news/:slug', async (req, res) => {
    try {
        const article = await newsModel.getNewsBySlug(req.params.slug);
        if (!article) return res.status(404).send("Không tìm thấy bài viết");
        res.render('client/news-detail', { title: article.Title, article });
    } catch (error) {
        res.status(500).send("Lỗi tải bài viết");
    }
});

// 8. Lọc sản phẩm theo danh mục
router.get('/category/:id', async (req, res) => {
    try {
        const categoryId = req.params.id;
        
        // Gọi hàm ở Model để lôi đồ ra
        const products = await productModel.getProductsByCategoryId(categoryId);
        
        // Render ra giao diện (dùng lại giao diện của trang shop)
        res.render('client/shop', { 
            title: `Danh mục sản phẩm - Polaris`, 
            products: products 
        });

    } catch (error) {
        console.error("Lỗi khi tải danh mục:", error);
        res.status(500).send("Lỗi Server");
    }
});

//9. Tìm kiếm sản phẩm
router.get('/search', async (req, res) => {
    try {
        // Lấy từ khóa và danh mục từ URL khi user bấm nút Kính lúp
        // Lưu ý: chữ 'keyword' và 'categoryId' phải khớp với thuộc tính 'name' trong thẻ HTML
        const keyword = req.query.keyword || ''; 
        const categoryId = req.query.categoryId || ''; 

        // Đóng gói thành cục filters để đưa cho Model
        const filters = {
            keyword: keyword,
            // Nếu người dùng chọn "Tất cả danh mục" (thường value là rỗng hoặc 'all'), thì ta gán bằng null để tìm toàn bộ
            categoryId: (categoryId && categoryId !== 'all') ? categoryId : null 
        };

        // Gọi hàm searchProducts sẵn có của ZME
        const products = await productModel.searchProducts(filters);

        // Trả kết quả về lại trang Cửa hàng (Shop)
        res.render('client/shop', { 
            title: `Tìm kiếm: ${keyword} - Polaris`, 
            products: products 
        });

    } catch (error) {
        console.error("Lỗi khi tìm kiếm:", error);
        res.status(500).send("Lỗi Server");
    }
});

module.exports = router;