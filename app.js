const dotenvResult = require('dotenv').config({ override: true });

if (dotenvResult.error) {
    console.error("❌ KHÔNG TÌM THẤY HOẶC LỖI ĐỌC FILE .ENV:", dotenvResult.error);
} else {
    console.log("✅ ĐÃ NẠP FILE .ENV THÀNH CÔNG!");
    console.log("👉 CLIENT ID SAU KHI NẠP LÀ:", process.env.GOOGLE_CLIENT_ID);
}

const express = require('express');
const path = require('path');
const cors = require('cors');
const session = require('express-session');
const passport = require('passport');
require('dotenv').config();

console.log("👉 CLIENT ID ĐANG DÙNG LÀ:", process.env.GOOGLE_CLIENT_ID);

const app = express();
const PORT = process.env.PORT || 3000;

// 1. Kích hoạt kết nối Database
require('./apps/config/db');
require('./apps/config/passport');

// 2. Middlewares cơ bản
app.use(cors()); 
app.use(express.json()); 
app.use(express.urlencoded({ extended: true })); 

app.use(session({
    secret: process.env.JWT_SECRET,
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }
}));
app.use(passport.initialize());
app.use(passport.session());

app.use((req, res, next) => {
    // Nếu Passport đã xác nhận người dùng, truyền nó vào biến 'user' của EJS
    res.locals.user = req.user || null;
    next();
});

// 3. Cấu hình file tĩnh (Public chứa CSS/JS của template)
app.use(express.static(path.join(__dirname, 'public')));
// Cấu hình đường dẫn cho ảnh upload sản phẩm
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads'))); 

// 4. Cấu hình Template Engine (EJS)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'apps/views'));

// 5. KHAI BÁO ROUTES

// --- A. Các Route API (Dành cho xử lý dữ liệu JSON) ---
const authRoutes = require('./apps/routes/auth.routes');
const categoryRoutes = require('./apps/routes/category.routes');
const productRoutes = require('./apps/routes/product.routes');
const orderRoutes = require('./apps/routes/order.routes');
const newsRoutes = require('./apps/routes/news.routes');

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/admin/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/news', newsRoutes);

// --- B. Các Route Giao diện (Dành cho hiển thị UI/Render EJS) ---
// PHẦN QUAN TRỌNG ĐỂ HẾT LỖI "CANNOT GET /ADMIN/LOGIN"
const adminRoutes = require('./apps/routes/admin.routes');
const clientRoutes = require('./apps/routes/client.routes');

app.use('/admin', adminRoutes); // Quản lý Dashboard, Sản phẩm, Đơn hàng
app.use('/', clientRoutes);     // Trang chủ Polaris, Giỏ hàng cho khách

// 6. Chạy Server
app.listen(PORT, () => {
    console.log(`\n=================================================`);
    console.log(`SERVER ĐANG CHẠY TẠI: http://localhost:${PORT}`);
    console.log(` Giao diện Khách: http://localhost:${PORT}`);
    console.log(` Giao diện Admin: http://localhost:${PORT}/admin/login`);
    console.log(`=================================================\n`);
});