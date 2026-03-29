const productModel = require('../models/productModel');
const categoryModel = require('../models/categoryModel');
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

// Hàm Helper tạo Slug (Copy từ bên kia sang)
const generateSlug = (str) => {
    return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').replace(/([^0-9a-z-\s])/g, '').replace(/(\s+)/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '');
};

// [GET] Mở form sửa sản phẩm
const showEditForm = async (req, res) => {
    try {
        const id = req.params.id;
        
        // 1. Lấy thông tin sản phẩm cần sửa
        const product = await productModel.getProductById(id);
        
        // 2. Lấy danh sách danh mục để đổ vào thẻ <select>
        const categories = await categoryModel.getAllCategories();
        
        if (!product) {
            return res.status(404).send("Sản phẩm không tồn tại!");
        }

        // 3. Render ra giao diện
        res.render('admin/products-edit', { 
            product: product,
            categories: categories 
        });
    } catch (error) {
        console.error("Lỗi tải form sửa sản phẩm:", error);
        res.status(500).send("Lỗi tải form sửa sản phẩm");
    }
};

// [POST] Cập nhật sản phẩm
const updateProduct = async (req, res) => {
    try {
        const id = req.params.id;
        const { name, categoryId, price, stock, description } = req.body;
        
        // Tạo slug mới dựa trên tên
        const slug = generateSlug(name);

        // Gọi Model để update (Tạm thời bỏ qua phần update Hình ảnh và Specs phức tạp)
        await productModel.updateProduct(id, name, slug, description, categoryId, price, stock);

        res.redirect('/admin/products');
    } catch (error) {
        console.error("Lỗi cập nhật sản phẩm:", error);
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