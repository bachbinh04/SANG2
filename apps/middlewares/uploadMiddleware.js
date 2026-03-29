const multer = require('multer');
const path = require('path');

// Cấu hình kho lưu trữ
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'public/uploads/products/'); // Ảnh sẽ lưu vào đây
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname)); // Tên file duy nhất
    }
});

const upload = multer({ storage: storage });
module.exports = upload;