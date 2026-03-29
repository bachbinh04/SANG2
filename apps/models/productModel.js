const pool = require('../config/db');

// 1. Thêm sản phẩm mới
const createProduct = async (productData) => {
    const { name, slug, description, categoryId, price, stock, images, specifications } = productData;
    
    const imagesJson = JSON.stringify(images || []);
    const specsJson = JSON.stringify(specifications || {});

    const [result] = await pool.query(
        `INSERT INTO Products (Name, Slug, Description, CategoryId, Price, Stock, Images, Specifications) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [name, slug, description, categoryId, price, stock, imagesJson, specsJson]
    );
    return result.insertId;
};

// 2. Lấy danh sách sản phẩm (chủ yếu cho trang chủ/danh sách)
const getActiveProducts = async () => {
    const [rows] = await pool.query(
        `SELECT p.*, c.Name as CategoryName 
         FROM Products p 
         LEFT JOIN Categories c ON p.CategoryId = c.CategoryId 
         WHERE p.IsDeleted = 0 
         ORDER BY p.CreatedAt DESC`
    );
    return rows;
};

// 3. Chèn hàng loạt sản phẩm từ mảng dữ liệu Excel (Dùng Transaction)
const bulkCreateProducts = async (productsArray) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        for (let p of productsArray) {
            await connection.query(
                `INSERT INTO Products (Name, Slug, Description, CategoryId, Price, Stock, Images, Specifications) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [p.name, p.slug, p.description, p.categoryId, p.price, p.stock, JSON.stringify(p.images || []), JSON.stringify(p.specifications || {})]
            );
        }
        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

// 4. Tìm kiếm và Lọc nâng cao (Quan trọng cho web điện tử)
const searchProducts = async (filters) => {
    let query = `SELECT p.*, c.Name as CategoryName 
                 FROM Products p 
                 LEFT JOIN Categories c ON p.CategoryId = c.CategoryId 
                 WHERE p.IsDeleted = 0`;
    const params = [];

    if (filters.keyword) {
        query += ` AND p.Name LIKE ?`;
        params.push(`%${filters.keyword}%`);
    }
    if (filters.categoryId) {
        query += ` AND p.CategoryId = ?`;
        params.push(filters.categoryId);
    }
    if (filters.minPrice) {
        query += ` AND p.Price >= ?`;
        params.push(filters.minPrice);
    }
    if (filters.maxPrice) {
        query += ` AND p.Price <= ?`;
        params.push(filters.maxPrice);
    }

    // Lọc sâu vào JSON Specifications
    if (filters.specs) {
        try {
            const specs = typeof filters.specs === 'string' ? JSON.parse(filters.specs) : filters.specs;
            for (const [key, value] of Object.entries(specs)) {
                query += ` AND JSON_EXTRACT(p.Specifications, '$.${key}') = ?`;
                params.push(value);
            }
        } catch (e) {
            console.error("Lỗi parse JSON specs:", e);
        }
    }

    query += ` ORDER BY p.CreatedAt DESC`;
    const [rows] = await pool.query(query, params);
    return rows;
};

// 5. Xuất tất cả sản phẩm cho file Excel
const getAllProductsForExport = async () => {
    const [rows] = await pool.query('SELECT * FROM Products WHERE IsDeleted = 0');
    return rows;
};

// Lấy chi tiết 1 sản phẩm dựa vào Slug
const getProductBySlug = async (slug) => {
    // Lưu ý: Đảm bảo tên bảng 'products' và 'categories' khớp với Database của bạn
    const [rows] = await pool.query(
        `SELECT p.*, c.Name as CategoryName 
         FROM \`products\` p 
         LEFT JOIN \`categories\` c ON p.CategoryId = c.CategoryId 
         WHERE p.Slug = ?`, 
        [slug]
    );
    return rows[0]; // Trả về đúng 1 sản phẩm
};
// [UPDATE] Xóa mềm sản phẩm (Cập nhật IsDeleted = 1)
const deleteProduct = async (id) => {
    try {
        // Đã thay 'db.query' thành 'pool.query' để khớp với dòng 1
        const [result] = await pool.query('UPDATE Products SET IsDeleted = 1 WHERE ProductId = ?', [id]);
        return result;
        
        // NẾU BẠN MUỐN XÓA CỨNG (BAY MÀU LUÔN):
        // const [result] = await pool.query('DELETE FROM Products WHERE ProductId = ?', [id]);
        // return result;
    } catch (error) {
        throw error;
    }
};
// Lấy 1 sản phẩm theo ID
const getProductById = async (id) => {
    try {
        const [rows] = await pool.query('SELECT * FROM products WHERE ProductId = ? AND IsDeleted = 0', [id]);
        return rows[0];
    } catch (error) {
        throw error;
    }
};

// Cập nhật thông tin cơ bản của sản phẩm
const updateProduct = async (id, name, slug, description, categoryId, price, stock) => {
    try {
        const [result] = await pool.query(
            `UPDATE products 
             SET Name = ?, Slug = ?, Description = ?, CategoryId = ?, Price = ?, Stock = ? 
             WHERE ProductId = ?`,
            [name, slug, description, categoryId, price, stock, id]
        );
        return result;
    } catch (error) {
        throw error;
    }
};
// Gộp tất cả vào 1 lệnh export duy nhất
module.exports = { 
    createProduct, 
    getActiveProducts, 
    bulkCreateProducts, 
    searchProducts,
    getAllProductsForExport,
    getProductBySlug,
    deleteProduct,
    getProductById,
    updateProduct
};