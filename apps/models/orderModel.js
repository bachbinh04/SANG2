const pool = require('../config/db');

// 1. Tạo đơn hàng (Transaction: Check kho -> Trừ kho -> Tạo Order -> Tạo OrderItems)
const createOrderTransaction = async (userId, cartItems, shippingAddress, paymentMethod) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        
        let totalAmount = 0;
        const processedItems = [];

        for (let item of cartItems) {
            // SỬA Ở ĐÂY: Dùng item.id thay vì item.productId
            const [products] = await connection.query(
                'SELECT * FROM Products WHERE ProductId = ? AND IsDeleted = 0 FOR UPDATE', 
                [item.id] 
            );

            if (products.length === 0) throw new Error(`Sản phẩm ID ${item.id} không tồn tại.`);

            const product = products[0];
            if (product.Stock < item.quantity) {
                throw new Error(`Sản phẩm "${product.Name}" không đủ tồn kho.`);
            }

            totalAmount += product.Price * item.quantity;
            
            processedItems.push({
                productId: product.ProductId,
                productName: product.Name,
                price: product.Price,
                quantity: item.quantity,
                specifications: product.Specifications
            });
        }

        const [orderResult] = await connection.query(
            `INSERT INTO Orders (UserId, TotalAmount, ShippingAddress, PaymentMethod) VALUES (?, ?, ?, ?)`,
            [userId, totalAmount, JSON.stringify(shippingAddress), paymentMethod]
        );
        const orderId = orderResult.insertId;

        for (let item of processedItems) {
            await connection.query(
                `INSERT INTO OrderItems (OrderId, ProductId, ProductName, Price, Quantity, Specifications) 
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [orderId, item.productId, item.productName, item.price, item.quantity, JSON.stringify(item.specifications)]
            );

            await connection.query(
                `UPDATE Products SET Stock = Stock - ? WHERE ProductId = ?`,
                [item.quantity, item.productId]
            );
        }

        await connection.commit();
        return orderId;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};
// 2. Lấy đơn hàng theo User (Cho trang lịch sử mua hàng)
const getUserOrders = async (userId) => {
    const [rows] = await pool.query(
        'SELECT * FROM Orders WHERE UserId = ? ORDER BY CreatedAt DESC',
        [userId]
    );
    return rows;
};

// 3. Lấy TẤT CẢ đơn hàng (Cho Admin quản lý)
const getAllOrdersForAdmin = async () => {
    const [rows] = await pool.query(
        `SELECT o.*, u.Name as UserName 
         FROM Orders o 
         JOIN Users u ON o.UserId = u.UserId 
         ORDER BY o.CreatedAt DESC`
    );
    return rows;
};

// 4. Cập nhật trạng thái & Hoàn kho nếu hủy đơn
const updateOrderStatus = async (orderId, newStatus) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const [orders] = await connection.query('SELECT Status FROM Orders WHERE OrderId = ? FOR UPDATE', [orderId]);
        if (orders.length === 0) throw new Error('Không tìm thấy đơn hàng!');
        
        const currentStatus = orders[0].Status;
        if (currentStatus === 'cancelled') throw new Error('Đơn hàng đã hủy không thể đổi trạng thái.');

        await connection.query('UPDATE Orders SET Status = ? WHERE OrderId = ?', [newStatus, orderId]);

        if (newStatus === 'cancelled') {
            const [items] = await connection.query('SELECT ProductId, Quantity FROM OrderItems WHERE OrderId = ?', [orderId]);
            for (let item of items) {
                if (item.ProductId) {
                    await connection.query(
                        'UPDATE Products SET Stock = Stock + ? WHERE ProductId = ?',
                        [item.Quantity, item.ProductId]
                    );
                }
            }
        }

        await connection.commit();
        return true;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};
// Lấy thông tin chung của 1 đơn hàng (Đã sửa lại tên cột cho khớp CSDL)
const getOrderById = async (id) => {
    try {
        // Đã sửa u.UserName thành u.Name as UserName
        const [rows] = await pool.query(`
            SELECT o.*, u.Name as UserName 
            FROM orders o 
            LEFT JOIN users u ON o.UserId = u.UserId 
            WHERE o.OrderId = ?
        `, [id]);
        return rows[0];
    } catch (error) {
        throw error;
    }
};
// Lấy danh sách sản phẩm trong đơn hàng đó
const getOrderItems = async (orderId) => {
    try {
        // Nối bảng orderitems với products để lấy tên và ảnh sản phẩm
        const [rows] = await pool.query(`
            SELECT oi.*, p.Name as ProductName, p.Images 
            FROM orderitems oi
            JOIN products p ON oi.ProductId = p.ProductId
            WHERE oi.OrderId = ?
        `, [orderId]);
        return rows;
    } catch (error) {
        throw error;
    }
};

// 5. Tìm đơn hàng theo ID (Dùng để kiểm tra trước khi thanh toán VNPay)
const findByTxnRef = async (orderId) => {
    try {
        const [rows] = await pool.query('SELECT * FROM Orders WHERE OrderId = ?', [orderId]);
        return rows[0];
    } catch (error) {
        throw error;
    }
};

// 6. Cập nhật trạng thái thanh toán từ VNPay (Dùng cho IPN và Return URL)
const updatePaymentStatus = async (orderId, status) => {
    try {
        // status truyền vào có thể là: 'paid' (thanh toán thành công) hoặc 'failed' (thất bại)
        // Lưu ý: Tùy vào cách bạn định nghĩa cột Status trong DB là String hay Int
        const [result] = await pool.query(
            'UPDATE Orders SET Status = ?, updatedAt = NOW() WHERE OrderId = ?',
            [status, orderId]
        );
        return result.affectedRows > 0;
    } catch (error) {
        throw error;
    }
};

// NHỚ THÊM VÀO module.exports:
// module.exports = { ..., getOrderById, getOrderItems };
// EXPORT DUY NHẤT 1 LẦN Ở CUỐI FILE
module.exports = { 
    createOrderTransaction, 
    getUserOrders, 
    getAllOrdersForAdmin,
    updateOrderStatus,
    getOrderById,
    getOrderItems,
    findByTxnRef,      
    updatePaymentStatus
};