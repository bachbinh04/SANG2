const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 1. Tự động tạo thư mục nếu chưa có
const productsDir = 'public/uploads/products/';
const tempDir = 'public/uploads/temp/';
const newsDir = 'public/img/';

if (!fs.existsSync(productsDir)) fs.mkdirSync(productsDir, { recursive: true });
if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });
if (!fs.existsSync(newsDir)) fs.mkdirSync(newsDir, { recursive: true });

// 2. Cấu hình lưu Ảnh sản phẩm
const productStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, productsDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: productStorage });

// 3. Cấu hình lưu file Excel
const excelStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, tempDir);
    },
    filename: function (req, file, cb) {
        cb(null, 'import-' + Date.now() + path.extname(file.originalname));
    }
});
const excelFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.xlsx' || ext === '.xls' || ext === '.csv') {
        cb(null, true);
    } else {
        cb(new Error('Chỉ chấp nhận file Excel'), false);
    }
};
const uploadExcel = multer({ storage: excelStorage, fileFilter: excelFilter });

// 4. Cấu hình lưu Ảnh tin tức (Phần đã bị bỏ quên)
const newsStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, newsDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'news-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const uploadNews = multer({ storage: newsStorage });

// 5. Xuất toàn bộ đồ nghề ra
module.exports = {
    upload,
    uploadExcel,
    uploadNews
};