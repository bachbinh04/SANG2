const pool = require('../config/db');

// Tìm người dùng theo Email
const findByEmail = async (email) => {
    // Dùng query chuẩn bị sẵn (?) để chống SQL Injection
    const [rows] = await pool.query('SELECT * FROM Users WHERE Email = ?', [email]);
    return rows[0]; // Trả về user đầu tiên tìm thấy hoặc undefined
};

// Tạo người dùng mới
const createUser = async (name, email, passwordHash) => {
    const [result] = await pool.query(
        'INSERT INTO Users (Name, Email, PasswordHash, Role) VALUES (?, ?, ?, ?)',
        [name, email, passwordHash, 'user'] // Mặc định đăng ký là 'user'
    );
    return result.insertId; // Trả về ID của user vừa tạo
};

// Tìm user theo email kèm tên Role
const getUserByEmail = async (email) => {
    const [rows] = await db.execute(
        `SELECT u.*, r.RoleName 
         FROM Users u 
         JOIN Roles r ON u.RoleId = r.RoleId 
         WHERE u.Email = ?`, 
        [email]
    );
    return rows[0];
};

module.exports = {
    findByEmail,
    createUser,
    getUserByEmail
};