const productModel = require('../models/productModel');
const db = require('../config/db'); // Trỏ đúng file cấu hình MySQL của bạn
const ExcelJS = require('exceljs');

// [POST] Thêm sản phẩm (Có xử lý Upload ảnh và Thông số JSON)
const addProduct = async (req, res) => {
    try {
        const productData = req.body; 

        // 1. Xử lý logic ảnh nếu có dùng Multer
        if (req.files && req.files.length > 0) {
            const imagePaths = req.files.map(file => `/uploads/products/${file.filename}`);
            productData.images = JSON.stringify(imagePaths); 
        } else {
            productData.images = JSON.stringify([]);
        }

        // 2. Xử lý Specifications từ form Data (string -> JSON object)
        if (typeof productData.specifications === 'string') {
            try {
                productData.specifications = JSON.parse(productData.specifications);
            } catch (e) {
                productData.specifications = {};
            }
        }

        // Tạo Slug nếu form không có
        if (!productData.slug && productData.name) {
            productData.slug = productData.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/([^0-9a-z-\s])/g, '').replace(/(\s+)/g, '-');
        }

        await productModel.createProduct(productData);
        res.status(201).json({ success: true, message: 'Thêm sản phẩm thành công!' });

    } catch (error) {
        console.error('Lỗi thêm sản phẩm:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ success: false, message: 'Slug sản phẩm đã tồn tại!' });
        }
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

const getProducts = async (req, res) => {
    try {
        // 1. Lấy danh sách sản phẩm (Bỏ IsDeleted)
        const [products] = await db.query(`
            SELECT p.*, c.Name as CategoryName 
            FROM products p 
            LEFT JOIN categories c ON p.CategoryId = c.CategoryId
            ORDER BY p.ProductId DESC
        `);

        // 2. Lấy danh sách danh mục (Bỏ IsDeleted)
        const [categories] = await db.query('SELECT * FROM categories');

        // 3. Render giao diện
        res.render('admin/products', { 
            products: products,
            categories: categories 
        });

    } catch (error) {
        console.error('Lỗi lấy dữ liệu trang sản phẩm:', error);
        res.status(500).send('Lỗi máy chủ khi tải dữ liệu');
    }
};

// [GET] Xuất file Excel kho hàng (Dùng Query DB thuần cho tối ưu)
const exportToExcel = async (req, res) => {
    try {
        const [products] = await db.query(`
            SELECT p.ProductId, p.Name, p.Slug, p.Price, p.Stock, c.Name as CategoryName 
            FROM products p 
            LEFT JOIN categories c ON p.CategoryId = c.CategoryId
            WHERE p.IsDeleted = 0
        `);

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('KhoHang');

        worksheet.columns = [
            { header: 'ID', key: 'ProductId', width: 10 },
            { header: 'Tên sản phẩm', key: 'Name', width: 40 },
            { header: 'Danh mục', key: 'CategoryName', width: 25 },
            { header: 'Giá', key: 'Price', width: 15 },
            { header: 'Tồn kho', key: 'Stock', width: 10 }
        ];

        products.forEach(p => worksheet.addRow(p));

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=KhoHang_Polaris.xlsx');

        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error("Lỗi Export Excel:", error);
        res.status(500).json({ success: false, message: 'Lỗi máy chủ khi xuất file' });
    }
};

// [POST] Nhập file Excel vào Kho
const importFromExcel = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ success: false, message: 'Vui lòng chọn file Excel!' });

        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.readFile(req.file.path);
        const worksheet = workbook.getWorksheet(1); // Đọc Sheet đầu tiên
        
        let successCount = 0;

        // Hàm helper tự tạo slug
        const makeSlug = (str) => {
            if(!str) return '';
            return str.toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9 -]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
        };

        for (let i = 2; i <= worksheet.rowCount; i++) {
            const row = worksheet.getRow(i);
            
            const nameCell = row.getCell(2).value; // Cột 2: Tên sản phẩm
            const name = nameCell ? nameCell.toString().trim() : '';

            if (name) {
                const slug = makeSlug(name);
                const catName = row.getCell(3).value ? row.getCell(3).value.toString().trim() : ''; // Cột 3: Tên Danh mục
                const price = parseFloat(row.getCell(4).value) || 0; // Cột 4: Giá
                const stock = parseInt(row.getCell(5).value) || 0;   // Cột 5: Tồn kho
                
                // Tự động dò tìm CategoryId từ Tên Danh Mục trong Database
                let categoryId = 1; 
                if (catName) {
                    const [cats] = await db.query('SELECT CategoryId FROM categories WHERE Name = ? LIMIT 1', [catName]);
                    if (cats.length > 0) categoryId = cats[0].CategoryId;
                }

                try {
                    // Logic chuẩn: Có thì Cộng dồn Kho & Cập nhật giá, Chưa có thì Thêm mới
                    await db.query(`
                        INSERT INTO products (Name, Slug, CategoryId, Price, Stock, Images, Specifications) 
                        VALUES (?, ?, ?, ?, ?, '[]', '{}')
                        ON DUPLICATE KEY UPDATE 
                            Price = VALUES(Price),
                            Stock = Stock + VALUES(Stock),
                            CategoryId = VALUES(CategoryId)
                    `, [name, slug, categoryId, price, stock]);
                    
                    successCount++;
                } catch (dbError) {
                    console.error(`Lỗi DB khi insert dòng ${i}:`, dbError.message);
                }
            }
        }

        res.json({ success: true, message: `Đã xử lý thành công ${successCount} sản phẩm từ file Excel!` });
    } catch (error) {
        console.error("Lỗi Import Excel:", error);
        res.status(500).json({ success: false, message: 'Lỗi cấu trúc file Excel hoặc định dạng không đúng' });
    }
};

// [GET] Mở form sửa sản phẩm (Admin Render EJS)
const showEditForm = async (req, res) => {
    try {
        const id = req.params.id;
        
        // 1. Lấy thông tin sản phẩm cần sửa
        const [productData] = await db.query('SELECT * FROM products WHERE ProductId = ?', [id]);
        if (productData.length === 0) {
            return res.status(404).send("<h1>Không tìm thấy sản phẩm này trong kho Polaris!</h1>");
        }

        // 2. Lấy danh sách danh mục để đổ vào Dropdown chọn lựa
        const [categories] = await db.query('SELECT * FROM categories');

        // 3. Render ra giao diện EJS và truyền dữ liệu sang
        res.render('admin/edit-product', {
            product: productData[0],
            categories: categories
        });

    } catch (error) {
        console.error(error);
        res.status(500).send("Lỗi tải form sửa sản phẩm");
    }
};

// [POST] Cập nhật sản phẩm
const updateProduct = async (req, res) => {
    try {
        const id = req.params.id;
        const { name, categoryId, price, stock, description } = req.body;

        // Tạo lại slug mới dựa trên tên mới
        const slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-');
        await db.query(`
            UPDATE products 
            SET Name = ?, Slug = ?, CategoryId = ?, Price = ?, Stock = ?, Description = ?
            WHERE ProductId = ?
        `, [name, slug, categoryId, price, stock, description, id]);

        res.redirect('/admin/products');
    } catch (error) {
        console.error("Lỗi cập nhật sản phẩm:", error);
        res.status(500).send("Lỗi không thể cập nhật sản phẩm");
    }
};

// [POST] Xóa sản phẩm vĩnh viễn
const deleteProduct = async (req, res) => {
    try {
        const id = req.params.id;

        // Thực hiện lệnh DELETE trong SQL
        const [result] = await db.query('DELETE FROM products WHERE ProductId = ?', [id]);

        if (result.affectedRows > 0) {
            console.log(`✅ Đã xóa sản phẩm ID: ${id} thành công!`);
        }

        // Sau khi xóa xong, quay lại trang danh sách sản phẩm
        const backURL = req.get('Referer') || '/admin/products';
        res.redirect(backURL);

    } catch (error) {
        console.error("Lỗi xóa sản phẩm:", error);
        res.status(500).send("Không thể xóa sản phẩm này, có thể nó đang dính liên kết với đơn hàng!");
    }
};

module.exports = { 
    addProduct, 
    getProducts, 
    exportToExcel, 
    importFromExcel,
    showEditForm,
    updateProduct,
    deleteProduct 
};