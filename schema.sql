-- ==============================================================================
-- BASE DE DATOS LLANTERA HERNÁNDEZ PARA MYSQL 8 (RAILWAY / PRODUCCIÓN)
-- Compatible con MySQL 8.0+, MariaDB 10.4+, AWS RDS, DigitalOcean, Railway
-- ==============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. SUCURSALES
CREATE TABLE IF NOT EXISTS `sucursales` (
  `nombre` VARCHAR(50) NOT NULL PRIMARY KEY,
  `slug` VARCHAR(50) NOT NULL,
  `folio_actual` INT NOT NULL DEFAULT 1001,
  `activo` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. CONFIGURACIÓN DEL SISTEMA
CREATE TABLE IF NOT EXISTS `configuracion_sistema` (
  `clave` VARCHAR(50) NOT NULL PRIMARY KEY,
  `valor` TEXT NOT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. LLANTAS / CATÁLOGO MAESTRO
CREATE TABLE IF NOT EXISTS `llantas` (
  `id` VARCHAR(50) NOT NULL PRIMARY KEY,
  `marca` VARCHAR(100) NOT NULL,
  `modelo` VARCHAR(100) NOT NULL,
  `medida` VARCHAR(50) NOT NULL,
  `categoria` VARCHAR(50) NOT NULL,
  `precio_base` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `stock_total` INT NOT NULL DEFAULT 0,
  `specs` VARCHAR(150) DEFAULT NULL,
  `photo` TEXT DEFAULT NULL,
  `descripcion` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_marca_modelo` (`marca`, `modelo`),
  INDEX `idx_medida` (`medida`),
  INDEX `idx_categoria` (`categoria`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. PRECIOS DIFERENCIADOS POR SUCURSAL
CREATE TABLE IF NOT EXISTS `llanta_precios` (
  `llanta_id` VARCHAR(50) NOT NULL,
  `sucursal` VARCHAR(50) NOT NULL,
  `precio` DECIMAL(10, 2) NOT NULL,
  PRIMARY KEY (`llanta_id`, `sucursal`),
  CONSTRAINT `fk_precios_llanta` FOREIGN KEY (`llanta_id`) REFERENCES `llantas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_precios_sucursal` FOREIGN KEY (`sucursal`) REFERENCES `sucursales` (`nombre`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. EXISTENCIAS FÍSICAS POR SUCURSAL
CREATE TABLE IF NOT EXISTS `llanta_existencias` (
  `llanta_id` VARCHAR(50) NOT NULL,
  `sucursal` VARCHAR(50) NOT NULL,
  `stock` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`llanta_id`, `sucursal`),
  CONSTRAINT `fk_stock_llanta` FOREIGN KEY (`llanta_id`) REFERENCES `llantas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_stock_sucursal` FOREIGN KEY (`sucursal`) REFERENCES `sucursales` (`nombre`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. EQUIPO DE TRABAJO
CREATE TABLE IF NOT EXISTS `equipo` (
  `id` VARCHAR(50) NOT NULL PRIMARY KEY,
  `nombre` VARCHAR(100) NOT NULL,
  `puesto` VARCHAR(100) NOT NULL,
  `sucursal` VARCHAR(50) NOT NULL,
  `telefono` VARCHAR(30) DEFAULT NULL,
  `turno` VARCHAR(50) NOT NULL,
  `activo` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_equipo_sucursal` (`sucursal`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. PEDIDOS Y VENTAS
CREATE TABLE IF NOT EXISTS `pedidos` (
  `id` VARCHAR(50) NOT NULL PRIMARY KEY,
  `folio` INT NOT NULL,
  `created_at` VARCHAR(50) NOT NULL,
  `cliente` VARCHAR(150) NOT NULL,
  `sucursal` VARCHAR(50) NOT NULL,
  `encargado` VARCHAR(100) DEFAULT NULL,
  `metodo_pago` VARCHAR(50) NOT NULL,
  `estado` VARCHAR(50) NOT NULL DEFAULT 'En espera',
  `total_unidades` INT NOT NULL DEFAULT 0,
  `subtotal` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `descuento_pct` DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  `descuento_monto` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `total` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `efectivo_recibido` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `cambio` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `es_venta` TINYINT(1) NOT NULL DEFAULT 0,
  INDEX `idx_pedidos_sucursal` (`sucursal`),
  INDEX `idx_pedidos_estado` (`estado`),
  INDEX `idx_pedidos_folio` (`folio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. DETALLE ITEMS DE PEDIDOS
CREATE TABLE IF NOT EXISTS `pedido_items` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `pedido_id` VARCHAR(50) NOT NULL,
  `llanta_id` VARCHAR(50) NOT NULL,
  `nombre` VARCHAR(150) NOT NULL,
  `medida` VARCHAR(50) NOT NULL,
  `precio_unitario` DECIMAL(10, 2) NOT NULL,
  `cantidad` INT NOT NULL,
  `total_linea` DECIMAL(10, 2) NOT NULL,
  INDEX `idx_item_pedido` (`pedido_id`),
  CONSTRAINT `fk_items_pedido` FOREIGN KEY (`pedido_id`) REFERENCES `pedidos` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. CARGAMIENTOS
CREATE TABLE IF NOT EXISTS `cargamentos` (
  `id` VARCHAR(50) NOT NULL PRIMARY KEY,
  `created_at` VARCHAR(50) NOT NULL,
  `llanta_id` VARCHAR(50) NOT NULL,
  `etiqueta_llanta` VARCHAR(150) NOT NULL,
  `sucursal` VARCHAR(50) NOT NULL,
  `cantidad` INT NOT NULL,
  `proveedor` VARCHAR(150) NOT NULL,
  `notas` TEXT DEFAULT NULL,
  INDEX `idx_cargamentos_sucursal` (`sucursal`),
  CONSTRAINT `fk_cargamento_llanta` FOREIGN KEY (`llanta_id`) REFERENCES `llantas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- CARGA INICIAL DE DATOS (MIGRACIÓN COMPLETA PARA RAILWAY)
-- ==============================================================================

-- Sucursales
INSERT INTO `sucursales` (`nombre`, `slug`, `folio_actual`) VALUES ('123', '123', 1001) ON DUPLICATE KEY UPDATE `folio_actual` = VALUES(`folio_actual`);
INSERT INTO `sucursales` (`nombre`, `slug`, `folio_actual`) VALUES ('Full Tires', 'full-tires', 1001) ON DUPLICATE KEY UPDATE `folio_actual` = VALUES(`folio_actual`);
INSERT INTO `sucursales` (`nombre`, `slug`, `folio_actual`) VALUES ('Herradura', 'herradura', 1001) ON DUPLICATE KEY UPDATE `folio_actual` = VALUES(`folio_actual`);
INSERT INTO `sucursales` (`nombre`, `slug`, `folio_actual`) VALUES ('LTM', 'ltm', 1001) ON DUPLICATE KEY UPDATE `folio_actual` = VALUES(`folio_actual`);
INSERT INTO `sucursales` (`nombre`, `slug`, `folio_actual`) VALUES ('Ozumbilla', 'ozumbilla', 1001) ON DUPLICATE KEY UPDATE `folio_actual` = VALUES(`folio_actual`);
INSERT INTO `sucursales` (`nombre`, `slug`, `folio_actual`) VALUES ('Palomas', 'palomas', 1001) ON DUPLICATE KEY UPDATE `folio_actual` = VALUES(`folio_actual`);
INSERT INTO `sucursales` (`nombre`, `slug`, `folio_actual`) VALUES ('Tepojaco', 'tepojaco', 1001) ON DUPLICATE KEY UPDATE `folio_actual` = VALUES(`folio_actual`);
INSERT INTO `sucursales` (`nombre`, `slug`, `folio_actual`) VALUES ('Tizayuca', 'tizayuca', 1002) ON DUPLICATE KEY UPDATE `folio_actual` = VALUES(`folio_actual`);
INSERT INTO `sucursales` (`nombre`, `slug`, `folio_actual`) VALUES ('Zumpango', 'zumpango', 1001) ON DUPLICATE KEY UPDATE `folio_actual` = VALUES(`folio_actual`);

-- Configuración
INSERT INTO `configuracion_sistema` (`clave`, `valor`) VALUES ('selectedStore', 'Ozumbilla') ON DUPLICATE KEY UPDATE `valor` = VALUES(`valor`);
INSERT INTO `configuracion_sistema` (`clave`, `valor`) VALUES ('nextFolio', '1002') ON DUPLICATE KEY UPDATE `valor` = VALUES(`valor`);

-- Llantas (Catálogo)
INSERT INTO `llantas` (`id`, `marca`, `modelo`, `medida`, `categoria`, `precio_base`, `stock_total`, `specs`, `photo`, `descripcion`) VALUES ('tire-5', 'BFGoodrich', 'All-Terrain T/A KO2', '265/70 R17', 'Todo Terreno', 4850.0, 46, '121/118S · CoreGard 3 capas', '', 'Llanta todoterreno reforzada contra cortes en flanco. Tracción superior en terracería, lodo y asfalto.') ON DUPLICATE KEY UPDATE `precio_base` = VALUES(`precio_base`), `stock_total` = VALUES(`stock_total`);
INSERT INTO `llantas` (`id`, `marca`, `modelo`, `medida`, `categoria`, `precio_base`, `stock_total`, `specs`, `photo`, `descripcion`) VALUES ('tire-3', 'Bridgestone', 'Turanza T005', '225/45 R17', 'Auto', 2980.0, 29, '94W · Confort y agarre', '', 'Alto desempeño en curvas y lluvia, ideal para autos compactos deportivos y sedanes medianos (94W).') ON DUPLICATE KEY UPDATE `precio_base` = VALUES(`precio_base`), `stock_total` = VALUES(`stock_total`);
INSERT INTO `llantas` (`id`, `marca`, `modelo`, `medida`, `categoria`, `precio_base`, `stock_total`, `specs`, `photo`, `descripcion`) VALUES ('tire-6', 'Continental', 'ContiPowerContact', '185/60 R15', 'Auto', 1650.0, 84, '84H · EcoPlus Technology', '', 'Económica y confiable para autos subcompactos. Excelente absorción de baches y ahorro de combustible.') ON DUPLICATE KEY UPDATE `precio_base` = VALUES(`precio_base`), `stock_total` = VALUES(`stock_total`);
INSERT INTO `llantas` (`id`, `marca`, `modelo`, `medida`, `categoria`, `precio_base`, `stock_total`, `specs`, `photo`, `descripcion`) VALUES ('tire-7', 'Firestone', 'Destination A/T2', '245/70 R16', 'Todo Terreno', 3420.0, 22, '111T · Agarre agresivo', '', 'Todo terreno versátil para pickup y SUV 4x4, gran tracción en grava y camino húmedo.') ON DUPLICATE KEY UPDATE `precio_base` = VALUES(`precio_base`), `stock_total` = VALUES(`stock_total`);
INSERT INTO `llantas` (`id`, `marca`, `modelo`, `medida`, `categoria`, `precio_base`, `stock_total`, `specs`, `photo`, `descripcion`) VALUES ('tire-2', 'Goodyear', 'Assurance MaxLife', '195/65 R15', 'Auto', 1890.0, 137, '91H · Radial', '', 'Diseñada para uso diario en ciudad y carretera con compuesto de alto kilometraje y manejo silencioso.') ON DUPLICATE KEY UPDATE `precio_base` = VALUES(`precio_base`), `stock_total` = VALUES(`stock_total`);
INSERT INTO `llantas` (`id`, `marca`, `modelo`, `medida`, `categoria`, `precio_base`, `stock_total`, `specs`, `photo`, `descripcion`) VALUES ('tire-8', 'Hankook', 'Vantra LT RA18', '195/70 R15C', 'Carga', 2390.0, 15, '104/102R · 8 Capas (Carga)', '', 'Llanta reforzada de 8 capas (104/102R) para camionetas de reparto, vans y carga ligera.') ON DUPLICATE KEY UPDATE `precio_base` = VALUES(`precio_base`), `stock_total` = VALUES(`stock_total`);
INSERT INTO `llantas` (`id`, `marca`, `modelo`, `medida`, `categoria`, `precio_base`, `stock_total`, `specs`, `photo`, `descripcion`) VALUES ('tire-1', 'Michelin', 'Primacy 4+', '205/55 R16', 'Auto', 2650.0, 103, '91V · Radial Tubeless', '', 'Llanta de turismo para sedán y hatchback. Máximo frenado en piso mojado y larga vida útil (91V).') ON DUPLICATE KEY UPDATE `precio_base` = VALUES(`precio_base`), `stock_total` = VALUES(`stock_total`);
INSERT INTO `llantas` (`id`, `marca`, `modelo`, `medida`, `categoria`, `precio_base`, `stock_total`, `specs`, `photo`, `descripcion`) VALUES ('tire-4', 'Pirelli', 'Scorpion Verde All Season', '225/65 R17', 'Camioneta / SUV', 3150.0, 68, '102H · Green Performance', '', 'Para SUV y crossover. Reduce la resistencia al rodamiento y ofrece gran estabilidad en pavimento.') ON DUPLICATE KEY UPDATE `precio_base` = VALUES(`precio_base`), `stock_total` = VALUES(`stock_total`);

-- Precios diferenciados por sucursal
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-5', '123', 4750.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-5', 'Full Tires', 4660.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-5', 'Herradura', 4950.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-5', 'LTM', 4850.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-5', 'Ozumbilla', 4970.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-5', 'Palomas', 5000.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-5', 'Tepojaco', 4920.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-5', 'Tizayuca', 4800.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-5', 'Zumpango', 4830.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-3', '123', 2920.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-3', 'Full Tires', 2860.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-3', 'Herradura', 3040.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-3', 'LTM', 2980.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-3', 'Ozumbilla', 3050.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-3', 'Palomas', 3070.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-3', 'Tepojaco', 3020.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-3', 'Tizayuca', 2950.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-3', 'Zumpango', 2970.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-6', '123', 1620.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-6', 'Full Tires', 1580.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-6', 'Herradura', 1680.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-6', 'LTM', 1650.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-6', 'Ozumbilla', 1690.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-6', 'Palomas', 1700.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-6', 'Tepojaco', 1670.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-6', 'Tizayuca', 1630.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-6', 'Zumpango', 1640.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-7', '123', 3350.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-7', 'Full Tires', 3280.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-7', 'Herradura', 3490.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-7', 'LTM', 3420.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-7', 'Ozumbilla', 3510.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-7', 'Palomas', 3520.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-7', 'Tepojaco', 3470.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-7', 'Tizayuca', 3390.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-7', 'Zumpango', 3400.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-2', '123', 1850.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-2', 'Full Tires', 1810.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-2', 'Herradura', 1930.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-2', 'LTM', 1890.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-2', 'Ozumbilla', 1940.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-2', 'Palomas', 1950.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-2', 'Tepojaco', 1920.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-2', 'Tizayuca', 1870.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-2', 'Zumpango', 1880.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-8', '123', 2340.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-8', 'Full Tires', 2290.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-8', 'Herradura', 2440.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-8', 'LTM', 2390.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-8', 'Ozumbilla', 2450.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-8', 'Palomas', 2460.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-8', 'Tepojaco', 2430.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-8', 'Tizayuca', 2370.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-8', 'Zumpango', 2380.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-1', '123', 2600.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-1', 'Full Tires', 2540.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-1', 'Herradura', 2700.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-1', 'LTM', 2650.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-1', 'Ozumbilla', 2720.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-1', 'Palomas', 2730.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-1', 'Tepojaco', 2690.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-1', 'Tizayuca', 2620.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-1', 'Zumpango', 2640.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-4', '123', 3090.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-4', 'Full Tires', 3020.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-4', 'Herradura', 3210.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-4', 'LTM', 3150.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-4', 'Ozumbilla', 3230.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-4', 'Palomas', 3240.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-4', 'Tepojaco', 3200.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-4', 'Tizayuca', 3120.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);
INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ('tire-4', 'Zumpango', 3130.0) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);

-- Existencias físicas por sucursal
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-5', '123', 4) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-5', 'Full Tires', 8) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-5', 'Herradura', 4) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-5', 'LTM', 6) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-5', 'Ozumbilla', 7) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-5', 'Palomas', 5) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-5', 'Tepojaco', 2) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-5', 'Tizayuca', 5) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-5', 'Zumpango', 5) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-3', '123', 2) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-3', 'Full Tires', 6) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-3', 'Herradura', 2) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-3', 'LTM', 4) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-3', 'Ozumbilla', 5) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-3', 'Palomas', 2) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-3', 'Tepojaco', 2) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-3', 'Tizayuca', 3) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-3', 'Zumpango', 3) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-6', '123', 11) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-6', 'Full Tires', 14) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-6', 'Herradura', 7) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-6', 'LTM', 10) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-6', 'Ozumbilla', 11) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-6', 'Palomas', 8) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-6', 'Tepojaco', 8) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-6', 'Tizayuca', 7) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-6', 'Zumpango', 8) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-7', '123', 1) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-7', 'Full Tires', 5) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-7', 'Herradura', 1) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-7', 'LTM', 3) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-7', 'Ozumbilla', 5) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-7', 'Palomas', 2) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-7', 'Tepojaco', 1) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-7', 'Tizayuca', 2) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-7', 'Zumpango', 2) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-2', '123', 17) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-2', 'Full Tires', 20) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-2', 'Herradura', 13) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-2', 'LTM', 16) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-2', 'Ozumbilla', 17) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-2', 'Palomas', 15) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-2', 'Tepojaco', 12) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-2', 'Tizayuca', 13) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-2', 'Zumpango', 14) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-8', '123', 3) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-8', 'Full Tires', 6) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-8', 'Herradura', 0) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-8', 'LTM', 2) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-8', 'Ozumbilla', 3) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-8', 'Palomas', 1) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-8', 'Tepojaco', 0) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-8', 'Tizayuca', 0) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-8', 'Zumpango', 0) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-1', '123', 10) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-1', 'Full Tires', 14) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-1', 'Herradura', 10) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-1', 'LTM', 12) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-1', 'Ozumbilla', 14) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-1', 'Palomas', 11) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-1', 'Tepojaco', 10) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-1', 'Tizayuca', 11) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-1', 'Zumpango', 11) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-4', '123', 9) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-4', 'Full Tires', 12) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-4', 'Herradura', 5) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-4', 'LTM', 8) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-4', 'Ozumbilla', 10) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-4', 'Palomas', 7) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-4', 'Tepojaco', 6) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-4', 'Tizayuca', 5) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);
INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ('tire-4', 'Zumpango', 6) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);

-- Equipo de trabajo
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-tep-1', 'Alejandro Ruiz', 'Encargado de Turno', 'Tepojaco', '779 102 3344', 'Completo', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-tiz-2', 'Arturo Vega', 'Técnico Llantero', 'Tizayuca', '779 100 2346', 'Matutino', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-ful-2', 'Brenda Ortiz', 'Caja y Asesoría', 'Full Tires', '55 8890 1235', 'Matutino', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-123-1', 'Carlos Méndez', 'Encargado de Turno', '123', '55 7831 2045', 'Completo', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-pal-1', 'Daniela Cruz', 'Encargada de Turno', 'Palomas', '55 3344 5566', 'Completo', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-ozu-2', 'Eduardo Neri', 'Técnico Llantero', 'Ozumbilla', '55 6390 1125', 'Completo', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-her-1', 'Ernesto Gómez', 'Encargado Industrial', 'Herradura', '779 104 5566', 'Completo', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-zum-2', 'Esteban Ramos', 'Técnico Llantero', 'Zumpango', '591 915 6790', 'Matutino', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-her-2', 'Fernando Castro', 'Técnico Pesado', 'Herradura', '779 104 5567', 'Matutino', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-tep-2', 'Gabriel Domínguez', 'Técnico Llantero', 'Tepojaco', '779 102 3345', 'Vespertino', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-zum-1', 'Jorge Morales', 'Encargado de Turno', 'Zumpango', '591 915 6789', 'Completo', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-123-2', 'Juan Pablo Salinas', 'Técnico Llantero', '123', '55 7831 2046', 'Vespertino', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-pal-2', 'Marco Antonio Solís', 'Técnico Llantero', 'Palomas', '55 3344 5567', 'Vespertino', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-tiz-1', 'Miguel Ángel Torres', 'Encargado de Turno', 'Tizayuca', '779 100 2345', 'Completo', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-ltm-2', 'Patricia Ríos', 'Caja y Ventas', 'LTM', '55 4120 8891', 'Matutino', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-ful-1', 'Ricardo Varela', 'Encargado Sport', 'Full Tires', '55 8890 1234', 'Completo', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-ltm-1', 'Roberto Hernández', 'Encargado de Turno', 'LTM', '55 4120 8890', 'Completo', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);
INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) VALUES ('emp-ozu-1', 'Sofía Morales', 'Caja y Ventas', 'Ozumbilla', '55 6390 1124', 'Matutino', True) ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);

-- Pedidos y Ventas
INSERT INTO `pedidos` (`id`, `folio`, `created_at`, `cliente`, `sucursal`, `encargado`, `metodo_pago`, `estado`, `total_unidades`, `subtotal`, `descuento_pct`, `descuento_monto`, `total`, `efectivo_recibido`, `cambio`, `es_venta`) VALUES ('ord-demo-1', 901, '2026-11-28T16:58:11.935537', 'Taller Los Pinos', 'Tizayuca', 'Miguel Ángel Torres', 'Transferencia', 'Pendiente', 2, 5240.0, 0.0, 0.0, 5240.0, 5240.0, 0.0, 0) ON DUPLICATE KEY UPDATE `estado` = VALUES(`estado`), `es_venta` = VALUES(`es_venta`);
INSERT INTO `pedido_items` (`pedido_id`, `llanta_id`, `nombre`, `medida`, `precio_unitario`, `cantidad`, `total_linea`) VALUES ('ord-demo-1', 'tire-1', 'Michelin Primacy 4+', '205/55 R16', 2620.0, 2, 5240.0);
INSERT INTO `pedidos` (`id`, `folio`, `created_at`, `cliente`, `sucursal`, `encargado`, `metodo_pago`, `estado`, `total_unidades`, `subtotal`, `descuento_pct`, `descuento_monto`, `total`, `efectivo_recibido`, `cambio`, `es_venta`) VALUES ('ord-demo-2', 902, '2026-11-28T16:58:11.935537', 'Jorge Méndez', 'Zumpango', 'Roberto Hernández', 'Efectivo', 'Cargando', 2, 9660.0, 0.0, 0.0, 9660.0, 10000.0, 340.0, 0) ON DUPLICATE KEY UPDATE `estado` = VALUES(`estado`), `es_venta` = VALUES(`es_venta`);
INSERT INTO `pedido_items` (`pedido_id`, `llanta_id`, `nombre`, `medida`, `precio_unitario`, `cantidad`, `total_linea`) VALUES ('ord-demo-2', 'tire-5', 'BFGoodrich All-Terrain T/A KO2', '265/70 R17', 4830.0, 2, 9660.0);
INSERT INTO `pedidos` (`id`, `folio`, `created_at`, `cliente`, `sucursal`, `encargado`, `metodo_pago`, `estado`, `total_unidades`, `subtotal`, `descuento_pct`, `descuento_monto`, `total`, `efectivo_recibido`, `cambio`, `es_venta`) VALUES ('ord-demo-3', 903, '2026-11-28T16:58:11.935537', 'Laura Navarro', 'Full Tires', 'Sofía Morales', 'Tarjeta', 'Espera de entregar', 4, 7240.0, 5.0, 362.0, 6878.0, 6878.0, 0.0, 0) ON DUPLICATE KEY UPDATE `estado` = VALUES(`estado`), `es_venta` = VALUES(`es_venta`);
INSERT INTO `pedido_items` (`pedido_id`, `llanta_id`, `nombre`, `medida`, `precio_unitario`, `cantidad`, `total_linea`) VALUES ('ord-demo-3', 'tire-2', 'Goodyear Assurance MaxLife', '195/65 R15', 1810.0, 4, 7240.0);
INSERT INTO `pedidos` (`id`, `folio`, `created_at`, `cliente`, `sucursal`, `encargado`, `metodo_pago`, `estado`, `total_unidades`, `subtotal`, `descuento_pct`, `descuento_monto`, `total`, `efectivo_recibido`, `cambio`, `es_venta`) VALUES ('sale-1795911684960', 1001, '2026-11-28T18:21:24.960487', 'Público en general', 'Tizayuca', 'Roberto Hernández', 'Efectivo', 'En espera', 4, 10480.0, 0.0, 0.0, 10480.0, 10480.0, 0.0, 1) ON DUPLICATE KEY UPDATE `estado` = VALUES(`estado`), `es_venta` = VALUES(`es_venta`);
INSERT INTO `pedido_items` (`pedido_id`, `llanta_id`, `nombre`, `medida`, `precio_unitario`, `cantidad`, `total_linea`) VALUES ('sale-1795911684960', 'tire-1', 'Michelin Primacy 4+', '205/55 R16', 2620.0, 4, 10480.0);

-- Cargamentos
INSERT INTO `cargamentos` (`id`, `created_at`, `llanta_id`, `etiqueta_llanta`, `sucursal`, `cantidad`, `proveedor`, `notas`) VALUES ('ship-demo-1', '2026-11-28T16:58:11.935537', 'tire-1', 'Michelin Primacy 4+ (205/55 R16)', 'LTM', 8, 'Distribuidora Central de Llantas', 'Lote DOT 2026 en perfecto estado') ON DUPLICATE KEY UPDATE `cantidad` = VALUES(`cantidad`);

SET FOREIGN_KEY_CHECKS = 1;
-- FIN DEL SCRIPT
