"""
Exportador de Base de Datos para MySQL 8 (Railway / Producción)
Llantera Hernández - Punto de Venta
"""

import json
import os


def generate_mysql8_sql():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    json_path = os.path.join(base_dir, "database.json")

    with open(json_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    def esc(val):
        if val is None:
            return "NULL"
        if isinstance(val, (int, float)):
            return str(val)
        if isinstance(val, bool):
            return "1" if val else "0"
        s = str(val).replace("\\", "\\\\").replace("'", "''")
        return f"'{s}'"

    lines = []
    lines.append("-- ==============================================================================")
    lines.append("-- BASE DE DATOS LLANTERA HERNÁNDEZ PARA MYSQL 8 (RAILWAY / PRODUCCIÓN)")
    lines.append("-- Compatible con MySQL 8.0+, MariaDB 10.4+, AWS RDS, DigitalOcean, Railway")
    lines.append("-- ==============================================================================\n")

    lines.append("SET NAMES utf8mb4;")
    lines.append("SET FOREIGN_KEY_CHECKS = 0;\n")

    # Tablas
    lines.append("""-- 1. SUCURSALES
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
""")

    lines.append("-- ==============================================================================")
    lines.append("-- CARGA INICIAL DE DATOS (MIGRACIÓN COMPLETA PARA RAILWAY)")
    lines.append("-- ==============================================================================\n")

    # Sucursales
    lines.append("-- Sucursales")
    for st in data["stores"]:
        folio = data.get("nextFoliosByStore", {}).get(st, 1001)
        slug = st.lower().replace(" ", "-")
        lines.append(f"INSERT INTO `sucursales` (`nombre`, `slug`, `folio_actual`) VALUES ({esc(st)}, {esc(slug)}, {folio}) ON DUPLICATE KEY UPDATE `folio_actual` = VALUES(`folio_actual`);")

    # Config
    lines.append("\n-- Configuración")
    selected_store = data.get("selectedStore", "Ozumbilla")
    next_folio = data.get("nextFolio", 1002)
    lines.append(f"INSERT INTO `configuracion_sistema` (`clave`, `valor`) VALUES ('selectedStore', {esc(selected_store)}) ON DUPLICATE KEY UPDATE `valor` = VALUES(`valor`);")
    lines.append(f"INSERT INTO `configuracion_sistema` (`clave`, `valor`) VALUES ('nextFolio', {esc(str(next_folio))}) ON DUPLICATE KEY UPDATE `valor` = VALUES(`valor`);")

    # Llantas
    lines.append("\n-- Llantas (Catálogo)")
    for t in data["inventory"]:
        lines.append(
            f"INSERT INTO `llantas` (`id`, `marca`, `modelo`, `medida`, `categoria`, `precio_base`, `stock_total`, `specs`, `photo`, `descripcion`) "
            f"VALUES ({esc(t['id'])}, {esc(t['brand'])}, {esc(t['model'])}, {esc(t['size'])}, {esc(t['category'])}, {esc(t['price'])}, {esc(t['stock'])}, {esc(t.get('specs', ''))}, {esc(t.get('photo', ''))}, {esc(t.get('description', ''))}) "
            f"ON DUPLICATE KEY UPDATE `precio_base` = VALUES(`precio_base`), `stock_total` = VALUES(`stock_total`);"
        )

    # Precios por sucursal
    lines.append("\n-- Precios diferenciados por sucursal")
    for t in data["inventory"]:
        for st, pr in t.get("pricesByStore", {}).items():
            if st in data["stores"]:
                lines.append(f"INSERT INTO `llanta_precios` (`llanta_id`, `sucursal`, `precio`) VALUES ({esc(t['id'])}, {esc(st)}, {esc(pr)}) ON DUPLICATE KEY UPDATE `precio` = VALUES(`precio`);")

    # Existencias por sucursal
    lines.append("\n-- Existencias físicas por sucursal")
    for t in data["inventory"]:
        for st, sk in t.get("stockByStore", {}).items():
            if st in data["stores"]:
                lines.append(f"INSERT INTO `llanta_existencias` (`llanta_id`, `sucursal`, `stock`) VALUES ({esc(t['id'])}, {esc(st)}, {esc(sk)}) ON DUPLICATE KEY UPDATE `stock` = VALUES(`stock`);")

    # Equipo
    lines.append("\n-- Equipo de trabajo")
    for m in data["team"]:
        lines.append(
            f"INSERT INTO `equipo` (`id`, `nombre`, `puesto`, `sucursal`, `telefono`, `turno`, `activo`) "
            f"VALUES ({esc(m['id'])}, {esc(m['name'])}, {esc(m['role'])}, {esc(m.get('store', 'LTM'))}, {esc(m.get('phone', ''))}, {esc(m.get('shift', 'Matutino'))}, {esc(m.get('active', True))}) "
            f"ON DUPLICATE KEY UPDATE `nombre` = VALUES(`nombre`), `puesto` = VALUES(`puesto`), `sucursal` = VALUES(`sucursal`);"
        )

    # Pedidos y Ventas
    lines.append("\n-- Pedidos y Ventas")
    all_orders = data.get("orders", []) + data.get("sales", [])
    for o in all_orders:
        is_sale = 1 if (o in data.get("sales", []) or o.get("status") == "Entregado") else 0
        lines.append(
            f"INSERT INTO `pedidos` (`id`, `folio`, `created_at`, `cliente`, `sucursal`, `encargado`, `metodo_pago`, `estado`, `total_unidades`, `subtotal`, `descuento_pct`, `descuento_monto`, `total`, `efectivo_recibido`, `cambio`, `es_venta`) "
            f"VALUES ({esc(o['id'])}, {esc(o['folio'])}, {esc(o['createdAt'])}, {esc(o.get('customer', 'Público en general'))}, {esc(o.get('store', 'LTM'))}, {esc(o.get('assignee', ''))}, {esc(o.get('paymentMethod', 'Efectivo'))}, {esc(o.get('status', 'En espera'))}, {esc(o.get('totalUnits', 0))}, {esc(o.get('subtotal', 0.0))}, {esc(o.get('discountPct', 0.0))}, {esc(o.get('discountAmount', 0.0))}, {esc(o.get('total', 0.0))}, {esc(o.get('cashReceived', 0.0))}, {esc(o.get('change', 0.0))}, {is_sale}) "
            f"ON DUPLICATE KEY UPDATE `estado` = VALUES(`estado`), `es_venta` = VALUES(`es_venta`);"
        )
        for it in o.get("items", []):
            lines.append(
                f"INSERT INTO `pedido_items` (`pedido_id`, `llanta_id`, `nombre`, `medida`, `precio_unitario`, `cantidad`, `total_linea`) "
                f"VALUES ({esc(o['id'])}, {esc(it['tireId'])}, {esc(it['name'])}, {esc(it['size'])}, {esc(it['unitPrice'])}, {esc(it['qty'])}, {esc(it['lineTotal'])});"
            )

    # Cargamentos
    lines.append("\n-- Cargamentos")
    for s in data.get("shipments", []):
        lines.append(
            f"INSERT INTO `cargamentos` (`id`, `created_at`, `llanta_id`, `etiqueta_llanta`, `sucursal`, `cantidad`, `proveedor`, `notas`) "
            f"VALUES ({esc(s['id'])}, {esc(s['createdAt'])}, {esc(s['tireId'])}, {esc(s['tireLabel'])}, {esc(s.get('store', 'Ozumbilla'))}, {esc(s['qty'])}, {esc(s['supplier'])}, {esc(s.get('notes', ''))}) "
            f"ON DUPLICATE KEY UPDATE `cantidad` = VALUES(`cantidad`);"
        )

    lines.append("\nSET FOREIGN_KEY_CHECKS = 1;")
    lines.append("-- FIN DEL SCRIPT")

    full_sql = "\n".join(lines) + "\n"

    out1 = os.path.join(base_dir, "schema.sql")
    out2 = os.path.join(base_dir, "railway_mysql8.sql")

    with open(out1, "w", encoding="utf-8") as f:
        f.write(full_sql)

    with open(out2, "w", encoding="utf-8") as f:
        f.write(full_sql)

    print("Scripts generados exitosamente:")
    print(f" -> {out1}")
    print(f" -> {out2}")


if __name__ == "__main__":
    generate_mysql8_sql()
