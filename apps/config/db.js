const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root', // Mặc định của XAMPP
    password: '',   // Mặc định của XAMPP thường để trống
    database: 'thamkhonglienhiep', // Đặt tên DB bạn muốn
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

pool.getConnection()
    .then(conn => {
        console.log('🚀 Đã kết nối Database Localhost thành công!');
        conn.release();
    })
    .catch(err => {
        console.error('❌ Lỗi: Hãy đảm bảo bạn đã mở XAMPP và tạo DB phù hợp!');
    });

module.exports = pool;