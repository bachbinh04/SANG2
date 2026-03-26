-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Mar 15, 2026 at 04:42 AM
-- Server version: 8.4.3
-- PHP Version: 8.3.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `thamkhonglienhiep`
--

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE `categories` (
  `CategoryId` int NOT NULL,
  `Name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Slug` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ParentId` int DEFAULT NULL,
  `Level` int NOT NULL,
  `Path` text COLLATE utf8mb4_unicode_ci
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`CategoryId`, `Name`, `Slug`, `ParentId`, `Level`, `Path`) VALUES
(3, 'zs', 'zs', NULL, 1, 'zs');

-- --------------------------------------------------------

--
-- Table structure for table `news`
--

CREATE TABLE `news` (
  `NewsId` int NOT NULL,
  `Title` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Slug` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Content` text COLLATE utf8mb4_unicode_ci,
  `Image` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `Type` enum('tech','promotion') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `IsActive` tinyint(1) DEFAULT '1',
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `news`
--

INSERT INTO `news` (`NewsId`, `Title`, `Slug`, `Content`, `Image`, `Type`, `IsActive`, `CreatedAt`, `UpdatedAt`) VALUES
(3, 'Khuyến mãi tưng bừng - Giảm 50% Laptop Gaming', 'khuyen-mai-laptop-gaming', '<p>Đừng bỏ lỡ cơ hội sở hữu laptop gaming với giá cực sốc trong tháng này. Chi tiết chương trình khuyến mãi giảm giá laptop gaming đa dạng các hãng như Asus, Acer, MSI...</p>', '/img/product-banner-2.jpg', 'promotion', 1, '2026-03-15 03:59:32', '2026-03-15 03:59:32'),
(4, 'Top 5 điện thoại đáng mua nhất năm 2026', 'top-5-dien-thoai-2026', '<p>Tổng hợp những mẫu smartphone có camera đẹp, pin trâu và giá cả hợp lý nhất. Năm 2026 đánh dấu sự ra mắt của hàng loạt siêu phẩm đến từ Apple, Samsung, Xiaomi...</p>', '/img/product-banner-3.jpg', 'tech', 1, '2026-03-15 03:59:32', '2026-03-15 03:59:32'),
(5, 'ok', 'ok', '<p>sa</p>\r\n', '/img/no-image.png', 'tech', 1, '2026-03-15 04:27:55', '2026-03-15 04:27:55');

-- --------------------------------------------------------

--
-- Table structure for table `orderitems`
--

CREATE TABLE `orderitems` (
  `OrderItemId` int NOT NULL,
  `OrderId` int NOT NULL,
  `ProductId` int DEFAULT NULL,
  `ProductName` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Price` decimal(18,2) DEFAULT NULL,
  `Quantity` int DEFAULT NULL,
  `Specifications` json DEFAULT NULL
) ;

--
-- Dumping data for table `orderitems`
--

INSERT INTO `orderitems` (`OrderItemId`, `OrderId`, `ProductId`, `ProductName`, `Price`, `Quantity`, `Specifications`) VALUES
(1, 1, 1, 'ư', 200000.00, 8, '{\"ư\": \"1\"}');

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `OrderId` int NOT NULL,
  `UserId` int NOT NULL,
  `TotalAmount` decimal(18,2) DEFAULT NULL,
  `Status` enum('pending','confirmed','shipping','delivered','cancelled') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `ShippingAddress` json NOT NULL,
  `PaymentMethod` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `PaymentStatus` enum('unpaid','paid','refunded') COLLATE utf8mb4_unicode_ci DEFAULT 'unpaid',
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`OrderId`, `UserId`, `TotalAmount`, `Status`, `ShippingAddress`, `PaymentMethod`, `PaymentStatus`, `CreatedAt`, `UpdatedAt`) VALUES
(1, 4, 1600000.00, 'confirmed', '{\"phone\": \"0935717793\", \"address\": \"480/43 Binh Quoi To 15\\n480/43 Binh Quoi To 15\", \"receiverName\": \"Bạch Thế Bình\", \"paymentMethod\": \"COD\"}', 'COD', 'unpaid', '2026-03-15 03:40:47', '2026-03-15 03:41:25');

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE `products` (
  `ProductId` int NOT NULL,
  `Name` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Slug` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Description` text COLLATE utf8mb4_unicode_ci,
  `CategoryId` int NOT NULL,
  `Price` decimal(18,2) DEFAULT NULL,
  `Stock` int DEFAULT NULL,
  `Images` json DEFAULT NULL,
  `Specifications` json DEFAULT NULL,
  `IsDeleted` tinyint(1) DEFAULT '0',
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`ProductId`, `Name`, `Slug`, `Description`, `CategoryId`, `Price`, `Stock`, `Images`, `Specifications`, `IsDeleted`, `CreatedAt`, `UpdatedAt`) VALUES
(1, 'ư', 'u', 'ưq', 3, 200000.00, 2, '\"[\\\"/uploads/products/1773495513566-692995072.png\\\"]\"', '{\"ư\": \"1\"}', 0, '2026-03-14 13:38:33', '2026-03-15 03:40:47');

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `RoleId` int NOT NULL,
  `RoleName` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`RoleId`, `RoleName`) VALUES
(1, 'Admin'),
(2, 'Customer');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `UserId` int NOT NULL,
  `Name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `PasswordHash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Role` enum('user','admin') COLLATE utf8mb4_unicode_ci DEFAULT 'user',
  `CreatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `RoleId` int DEFAULT '2'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`UserId`, `Name`, `Email`, `PasswordHash`, `Role`, `CreatedAt`, `UpdatedAt`, `RoleId`) VALUES
(2, 'Quản trị viên', 'admin@example.com', '$2b$10$EpjXNoSQuK9C1p.u4GZ47.qfFwz9/34LhIAnBvXv.VqL2D/m0yMmi', 'admin', '2026-03-14 10:20:00', '2026-03-14 10:20:00', 1),
(3, 'binh', 'binhlonely04@gmail.com', '$2b$10$0khWVWOZNio8aFF6krWRxusCMvMsurUJbewu7BpXxKxwojjbuOtAW', 'admin', '2026-03-14 10:23:54', '2026-03-14 10:24:21', 2),
(4, 'binh', 'bachbinh@gmail.com', '$2b$10$y0/xD4W.1V4LfiSQAJaRo.laNZNGxjgJxJzCqnlUTmFKOfMudHkn.', 'user', '2026-03-15 03:10:12', '2026-03-15 03:10:12', 2);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`CategoryId`),
  ADD UNIQUE KEY `Slug` (`Slug`),
  ADD KEY `ParentId` (`ParentId`);

--
-- Indexes for table `news`
--
ALTER TABLE `news`
  ADD PRIMARY KEY (`NewsId`),
  ADD UNIQUE KEY `Slug` (`Slug`);

--
-- Indexes for table `orderitems`
--
ALTER TABLE `orderitems`
  ADD PRIMARY KEY (`OrderItemId`),
  ADD KEY `OrderId` (`OrderId`),
  ADD KEY `ProductId` (`ProductId`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`OrderId`),
  ADD KEY `UserId` (`UserId`);

--
-- Indexes for table `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`ProductId`),
  ADD UNIQUE KEY `Slug` (`Slug`),
  ADD KEY `CategoryId` (`CategoryId`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`RoleId`),
  ADD UNIQUE KEY `RoleName` (`RoleName`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`UserId`),
  ADD UNIQUE KEY `Email` (`Email`),
  ADD KEY `fk_user_role` (`RoleId`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `categories`
--
ALTER TABLE `categories`
  MODIFY `CategoryId` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `news`
--
ALTER TABLE `news`
  MODIFY `NewsId` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `orderitems`
--
ALTER TABLE `orderitems`
  MODIFY `OrderItemId` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `OrderId` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `products`
--
ALTER TABLE `products`
  MODIFY `ProductId` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `roles`
--
ALTER TABLE `roles`
  MODIFY `RoleId` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `UserId` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `categories`
--
ALTER TABLE `categories`
  ADD CONSTRAINT `categories_ibfk_1` FOREIGN KEY (`ParentId`) REFERENCES `categories` (`CategoryId`) ON DELETE SET NULL;

--
-- Constraints for table `orderitems`
--
ALTER TABLE `orderitems`
  ADD CONSTRAINT `orderitems_ibfk_1` FOREIGN KEY (`OrderId`) REFERENCES `orders` (`OrderId`) ON DELETE CASCADE,
  ADD CONSTRAINT `orderitems_ibfk_2` FOREIGN KEY (`ProductId`) REFERENCES `products` (`ProductId`) ON DELETE SET NULL;

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`UserId`) REFERENCES `users` (`UserId`);

--
-- Constraints for table `products`
--
ALTER TABLE `products`
  ADD CONSTRAINT `products_ibfk_1` FOREIGN KEY (`CategoryId`) REFERENCES `categories` (`CategoryId`);

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `fk_user_role` FOREIGN KEY (`RoleId`) REFERENCES `roles` (`RoleId`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
