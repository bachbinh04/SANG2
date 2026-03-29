(function ($) {
    "use strict";

    // Spinner
    var spinner = function () {
        setTimeout(function () {
            if ($('#spinner').length > 0) {
                $('#spinner').removeClass('show');
            }
        }, 1);
    };
    spinner(0);
    
    
    // Initiate the wowjs
    new WOW().init();


    // Sticky Navbar
    $(window).scroll(function () {
        if ($(this).scrollTop() > 45) {
            $('.nav-bar').addClass('sticky-top shadow-sm');
        } else {
            $('.nav-bar').removeClass('sticky-top shadow-sm');
        }
    });


    // Hero Header carousel
    $(".header-carousel").owlCarousel({
        items: 1,
        autoplay: true,
        smartSpeed: 2000,
        center: false,
        dots: false,
        loop: true,
        margin: 0,
        nav : true,
        navText : [
            '<i class="bi bi-arrow-left"></i>',
            '<i class="bi bi-arrow-right"></i>'
        ]
    });


    // ProductList carousel
    $(".productList-carousel").owlCarousel({
        autoplay: true,
        smartSpeed: 2000,
        dots: false,
        loop: true,
        margin: 25,
        nav : true,
        navText : [
            '<i class="fas fa-chevron-left"></i>',
            '<i class="fas fa-chevron-right"></i>'
        ],
        responsiveClass: true,
        responsive: {
            0:{
                items:1
            },
            576:{
                items:1
            },
            768:{
                items:2
            },
            992:{
                items:2
            },
            1200:{
                items:3
            }
        }
    });

    // ProductList categories carousel
    $(".productImg-carousel").owlCarousel({
        autoplay: true,
        smartSpeed: 1500,
        dots: false,
        loop: true,
        items: 1,
        margin: 25,
        nav : true,
        navText : [
            '<i class="bi bi-arrow-left"></i>',
            '<i class="bi bi-arrow-right"></i>'
        ]
    });


    // Single Products carousel
    $(".single-carousel").owlCarousel({
        autoplay: true,
        smartSpeed: 1500,
        dots: true,
        dotsData: true,
        loop: true,
        items: 1,
        nav : true,
        navText : [
            '<i class="bi bi-arrow-left"></i>',
            '<i class="bi bi-arrow-right"></i>'
        ]
    });


    // ProductList carousel
    $(".related-carousel").owlCarousel({
        autoplay: true,
        smartSpeed: 1500,
        dots: false,
        loop: true,
        margin: 25,
        nav : true,
        navText : [
            '<i class="fas fa-chevron-left"></i>',
            '<i class="fas fa-chevron-right"></i>'
        ],
        responsiveClass: true,
        responsive: {
            0:{
                items:1
            },
            576:{
                items:1
            },
            768:{
                items:2
            },
            992:{
                items:3
            },
            1200:{
                items:4
            }
        }
    });



    // Product Quantity
    $('.quantity button').on('click', function () {
        var button = $(this);
        var oldValue = button.parent().parent().find('input').val();
        if (button.hasClass('btn-plus')) {
            var newVal = parseFloat(oldValue) + 1;
        } else {
            if (oldValue > 0) {
                var newVal = parseFloat(oldValue) - 1;
            } else {
                newVal = 0;
            }
        }
        button.parent().parent().find('input').val(newVal);
    });


    
   // Back to top button
   $(window).scroll(function () {
    if ($(this).scrollTop() > 300) {
        $('.back-to-top').fadeIn('slow');
    } else {
        $('.back-to-top').fadeOut('slow');
    }
    });
    $('.back-to-top').click(function () {
        $('html, body').animate({scrollTop: 0}, 1500, 'easeInOutExpo');
        return false;
    });

})(jQuery);

// =========================================================
// XỬ LÝ TRẠNG THÁI ĐĂNG NHẬP & GIAO DIỆN (NẰM NGOÀI CÙNG FILE)
// =========================================================

// 1. Hàm Đăng xuất (Phải nằm ngoài khối jQuery để HTML gọi được)
function logoutUser() {
    if(confirm("Bạn có chắc chắn muốn đăng xuất?")) {
        // Xóa Token và Giỏ hàng
        localStorage.removeItem('token');
        localStorage.removeItem('cart'); 
        // Đẩy về trang đăng nhập
        window.location.href = '/login';
    }
}

// 2. Tự động kiểm tra Token và "Biến hình" Menu Tài khoản
document.addEventListener('DOMContentLoaded', function() {
    // Kiểm tra xem trình duyệt có đang giữ Token không
    const token = localStorage.getItem('token');

    // Tìm tất cả các link "/login" để xác định đâu là Menu Tài Khoản
    const loginLinks = document.querySelectorAll('a[href="/login"]');

    loginLinks.forEach(link => {
        // Lấy cái khung dropdown-menu chứa các link này
        const menu = link.parentElement; 
        
        if (token) {
            // NẾU ĐÃ ĐĂNG NHẬP: Chỉ hiện Giỏ hàng và Đăng xuất
            menu.innerHTML = `
                <a href="/cart" class="dropdown-item"> <i class="fas fa-shopping-cart"></i> Giỏ hàng</a>
                <a href="#" onclick="logoutUser()" class="dropdown-item text-danger"> <i class="fas fa-sign-out-alt"></i> Đăng xuất</a>
            `;
            
            // Tùy chọn: Đổi chữ "Tài khoản" thành "Đã đăng nhập" ở nút bấm gốc
            const parentDropdown = menu.parentElement.querySelector('.dropdown-toggle small');
            if (parentDropdown) parentDropdown.innerHTML = '<i class="fa fa-user-check me-2 text-success"></i> Đã đăng nhập';
            
        } else {
            // NẾU CHƯA ĐĂNG NHẬP: Hiện Đăng nhập, Đăng ký, Giỏ hàng
            menu.innerHTML = `
                <a href="/login" class="dropdown-item"> Đăng nhập</a>
                <a href="/register" class="dropdown-item"> Đăng ký</a>
                <a href="/cart" class="dropdown-item"> Giỏ hàng của tôi</a>
            `;
        }
    });
});