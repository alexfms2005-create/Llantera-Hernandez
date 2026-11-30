-- ==============================================================================
-- BASE DE DATOS RELACIONAL: LLANTERA HERNÁNDEZ
-- Motor: MySQL 5.7+ / MariaDB 10.3+ (XAMPP)
-- ==============================================================================

CREATE DATABASE IF NOT EXISTS `llantera_hernandez`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `llantera_hernandez`;

-- ------------------------------------------------------------------------------
-- 1. TABLA: sucursales
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `sucursales` (
  `nombre` VARCHAR(50) NOT NULL PRIMARY KEY,
  `slug` VARCHAR(50) NOT NULL,
  `folio_actual` INT NOT NULL DEFAULT 1001,
  `activo` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 2. TABLA: configuracion_sistema
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `configuracion_sistema` (
  `clave` VARCHAR(50) NOT NULL PRIMARY KEY,
  `valor` TEXT NOT NULL,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 3. TABLA: llantas (Catálogo e inventario maestro)
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- 4. TABLA: llanta_precios (Precios diferenciados por sucursal)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `llanta_precios` (
  `llanta_id` VARCHAR(50) NOT NULL,
  `sucursal` VARCHAR(50) NOT NULL,
  `precio` DECIMAL(10, 2) NOT NULL,
  PRIMARY KEY (`llanta_id`, `sucursal`),
  CONSTRAINT `fk_precios_llanta` FOREIGN KEY (`llanta_id`) REFERENCES `llantas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_precios_sucursal` FOREIGN KEY (`sucursal`) REFERENCES `sucursales` (`nombre`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 5. TABLA: llanta_existencias (Stock físico independiente por sucursal)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `llanta_existencias` (
  `llanta_id` VARCHAR(50) NOT NULL,
  `sucursal` VARCHAR(50) NOT NULL,
  `stock` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`llanta_id`, `sucursal`),
  CONSTRAINT `fk_stock_llanta` FOREIGN KEY (`llanta_id`) REFERENCES `llantas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_stock_sucursal` FOREIGN KEY (`sucursal`) REFERENCES `sucursales` (`nombre`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 6. TABLA: equipo (Integrantes y colaboradores)
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- 7. TABLA: pedidos (Pedidos activos e historial de ventas)
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- 8. TABLA: pedido_items (Detalle de llantas por pedido)
-- ------------------------------------------------------------------------------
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

-- ------------------------------------------------------------------------------
-- 9. TABLA: cargamentos (Llegada y reabastecimiento de llantas)
-- ------------------------------------------------------------------------------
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
