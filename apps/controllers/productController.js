const productModel = require('../models/productModel');
const ExcelJS = require('exceljs');

// [POST] Thêm sản phẩm (Dùng cho cả Form thông thường và Form có Upload ảnh)
const addProduct = async (req, res) => {
    try {
        const productData = req.body; 

        // 1. Xử lý logic ảnh nếu có dùng Multer (UploadMiddleware)
        if (req.files && req.files.length > 0) {
            const imagePaths = req.files.map(file => `/uploads/products/${file.filename}`);
            productData.images = JSON.stringify(imagePaths); 
        }

        // 2. Xử lý Specifications nếu nó là chuỗi (do FormData gửi lên)
        if (typeof productData.specifications === 'string') {
            try {
                productData.specifications = JSON.parse(productData.specifications);
            } catch (e) {
                productData.specifications = {};
            }
        }

        const newId = await productModel.createProduct(productData);
        res.status(201).json({ success: true, message: 'Thêm sản phẩm thành công!', productId: newId });
    } catch (error) {
        console.error('Lỗi thêm sản phẩm:', error);
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ success: false, message: 'Slug sản phẩm đã tồn tại!' });
        }
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

// [GET] Lấy danh sách sản phẩm hoạt động
const getProducts = async (req, res) => {
    try {
        const products = await productModel.getActiveProducts();
        res.json({ success: true, data: products });
    } catch (error) {
        console.error('Lỗi lấy sản phẩm:', error);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
};

// [GET] Xuất file Excel kho hàng
const exportToExcel = async (req, res) => {
    try {
        const products = await productModel.getAllProductsForExport();
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Products');

        worksheet.columns = [
            { header: 'ID', key: 'ProductId', width: 10 },
            { header: 'Tên sản phẩm', key: 'Name', width: 30 },
            { header: 'Giá', key: 'Price', width: 15 },
            { header: 'Tồn kho', key: 'Stock', width: 10 },
            { header: 'Danh mục ID', key: 'CategoryId', width: 15 }
        ];

        products.forEach(p => worksheet.addRow(p));

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=Inventory.xlsx');

        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        res.status(500).json({ success: false, message: 'Lỗi xuất file' });
    }
};

// [POST] Nhập file Excel
const importFromExcel = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'Vui lòng chọn file Excel!' });

        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.readFile(req.file.path);
        const worksheet = workbook.getWorksheet(1);
        const products = [];

        worksheet.eachRow((row, rowNumber) => {
            if (rowNumber > 1) {
                products.push({
                    name: row.getCell(1).value,
                    slug: row.getCell(2).value,
                    description: row.getCell(3).value,
                    categoryId: row.getCell(4).value,
                    price: row.getCell(5).value,
                    stock: row.getCell(6).value,
                    images: JSON.stringify([]),
                    specifications: JSON.stringify({})
                });
            }
        });

        await productModel.bulkCreateProducts(products);
        res.json({ success: true, message: `Đã nhập thành công ${products.length} sản phẩm!` });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Lỗi cấu trúc file Excel hoặc dữ liệu trùng lặp' });
    }
};

// [GET] Mở form sửa sản phẩm
const showEditForm = async (req, res) => {
    try {
        const id = req.params.id;
        // Lấy thông tin sản phẩm và danh mục để đổ ra giao diện sửa
        // (Tạm thời in ra màn hình để test nếu chưa có file products-edit.ejs)
        res.send(`
            <div style="font-family: Arial; text-align: center; margin-top: 50px;">
                <h2 style="color: #696cff;">Đang xây dựng giao diện Sửa cho Sản phẩm ID: ${id}</h2>
                <a href="/admin/products" style="padding: 10px 20px; background: #696cff; color: white; text-decoration: none; border-radius: 5px;">Quay lại danh sách</a>
            </div>
        `);
    } catch (error) {
        console.error(error);
        res.status(500).send("Lỗi tải form sửa sản phẩm");
    }
};

// [POST] Cập nhật sản phẩm
const updateProduct = async (req, res) => {
    try {
        const id = req.params.id;
        // Logic xử lý update vào CSDL sẽ viết ở đây
        // ...

        res.redirect('/admin/products');
    } catch (error) {
        console.error(error);
        res.status(500).send("Lỗi cập nhật sản phẩm");
    }
};

// [POST] Xóa sản phẩm
const deleteProduct = async (req, res) => {
    try {
        const id = req.params.id;
        
        // 1. Thực thi lệnh xóa trong MySQL
        // (Nếu Model của bạn đặt tên hàm là delete thì ghi là productModel.delete(id) nhé)
        await productModel.deleteProduct(id); 
        
        // 2. Quay về trang cũ an toàn
        const backURL = req.get('Referer') || '/admin/products';
        res.redirect(backURL);
    } catch (error) {
        console.error("Lỗi xóa sản phẩm:", error);
        res.status(500).send("Lỗi xóa sản phẩm");
    }
};
// EXPORT TẤT CẢ Ở ĐÂY - CHỈ 1 LẦN DUY NHẤT
module.exports = { 
    addProduct, 
    getProducts, 
    exportToExcel, 
    importFromExcel,
    showEditForm,
    updateProduct,
    deleteProduct 
};