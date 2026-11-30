"""
Módulo de Integración con Base de Datos MySQL / MariaDB (XAMPP)
Llantera Hernández - Punto de Venta
"""

import os
import json
import logging
from typing import Optional, Dict, Any, List
import mysql.connector
from mysql.connector import errorcode

from data import (
    STORES,
    STORE_METADATA,
    get_default_tires,
    get_default_team,
    get_default_orders,
    get_default_shipments,
    create_default_folios_by_store,
)

from urllib.parse import urlparse

logger = logging.getLogger(__name__)


def get_mysql_config():
    """Obtiene la configuración de conexión admitiendo XAMPP local y variables de Railway."""
    db_url = os.environ.get("MYSQL_URL") or os.environ.get("DATABASE_URL")
    if db_url and ("mysql" in db_url):
        try:
            parsed = urlparse(db_url)
            return {
                "host": parsed.hostname or "127.0.0.1",
                "port": parsed.port or 3306,
                "user": parsed.username or "root",
                "password": parsed.password or "",
                "database": (parsed.path or "").lstrip("/") or "llantera_hernandez",
                "charset": "utf8mb4",
                "use_unicode": True,
                "autocommit": True,
            }
        except Exception as e:
            logger.warning("Error parseando MYSQL_URL: %s", e)

    return {
        "host": os.environ.get("MYSQLHOST") or os.environ.get("MYSQL_HOST") or "127.0.0.1",
        "port": int(os.environ.get("MYSQLPORT") or os.environ.get("MYSQL_PORT") or 3306),
        "user": os.environ.get("MYSQLUSER") or os.environ.get("MYSQL_USER") or "root",
        "password": os.environ.get("MYSQLPASSWORD") or os.environ.get("MYSQL_PASSWORD") or "",
        "database": os.environ.get("MYSQLDATABASE") or os.environ.get("MYSQL_DATABASE") or "llantera_hernandez",
        "charset": "utf8mb4",
        "use_unicode": True,
        "autocommit": True,
    }


def get_mysql_connection(include_database: bool = True):
    """Crea una conexión a MySQL/MariaDB."""
    config = get_mysql_config()
    if not include_database:
        config.pop("database", None)
    return mysql.connector.connect(**config)


def is_mysql_available() -> bool:
    """Comprueba si el servidor MySQL en XAMPP está disponible y respondiendo."""
    try:
        conn = get_mysql_connection(include_database=False)
        conn.close()
        return True
    except Exception:
        return False


def init_mysql_database(schema_path: Optional[str] = None):
    """
    Crea la base de datos y todas las tablas en MySQL ejecutando el archivo schema.sql.
    """
    if not is_mysql_available():
        raise ConnectionError("No se pudo conectar a MySQL en localhost:3306. Verifica que XAMPP esté encendido.")

    # 1. Crear base de datos si no existe
    cfg = get_mysql_config()
    root_conn = get_mysql_connection(include_database=False)
    cursor = root_conn.cursor()
    cursor.execute(f"CREATE DATABASE IF NOT EXISTS `{cfg['database']}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
    cursor.close()
    root_conn.close()

    # 2. Ejecutar script schema.sql
    if not schema_path:
        schema_path = os.path.join(os.path.dirname(__file__), "schema.sql")

    with open(schema_path, "r", encoding="utf-8") as f:
        sql_content = f.read()

    db_conn = get_mysql_connection(include_database=True)
    db_cursor = db_conn.cursor()

    # Limpiar líneas de comentarios
    clean_lines = []
    for line in sql_content.splitlines():
        trimmed = line.strip()
        if not trimmed.startswith("--") and not trimmed.startswith("/*"):
            clean_lines.append(line)
    clean_sql = "\n".join(clean_lines)

    statements = [s.strip() for s in clean_sql.split(";") if s.strip()]
    for stmt in statements:
        try:
            db_cursor.execute(stmt)
        except Exception as e:
            logger.warning("Error ejecutando statement: %s -> %s", stmt[:50], e)

    db_conn.commit()
    db_cursor.close()
    db_conn.close()


def migrate_json_to_mysql(json_path: Optional[str] = None):
    """
    Migra todos los datos actuales de database.json hacia la base de datos MySQL.
    Si ya hay datos en MySQL, los sincroniza/actualiza respetando existencias y folios.
    """
    init_mysql_database()

    if not json_path:
        json_path = os.path.join(os.path.dirname(__file__), "database.json")

    if not os.path.exists(json_path):
        return

    with open(json_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    conn = get_mysql_connection(include_database=True)
    cursor = conn.cursor()

    try:
        # 1. Sucursales y Folios
        stores = data.get("stores", STORES)
        next_folios = data.get("nextFoliosByStore", create_default_folios_by_store())
        for store in stores:
            slug = STORE_METADATA.get(store, {}).get("slug", store.lower().replace(" ", "-"))
            folio = next_folios.get(store, 1001)
            cursor.execute(
                """
                INSERT INTO sucursales (nombre, slug, folio_actual)
                VALUES (%s, %s, %s)
                ON DUPLICATE KEY UPDATE folio_actual = VALUES(folio_actual);
                """,
                (store, slug, folio),
            )

        # 2. Configuración general
        selected_store = data.get("selectedStore", "LTM")
        next_folio_global = data.get("nextFolio", 1001)
        cursor.execute(
            """
            INSERT INTO configuracion_sistema (clave, valor)
            VALUES ('selectedStore', %s)
            ON DUPLICATE KEY UPDATE valor = VALUES(valor);
            """,
            (selected_store,),
        )
        cursor.execute(
            """
            INSERT INTO configuracion_sistema (clave, valor)
            VALUES ('nextFolio', %s)
            ON DUPLICATE KEY UPDATE valor = VALUES(valor);
            """,
            (str(next_folio_global),),
        )

        # 3. Llantas, Precios y Stock por sucursal
        inventory = data.get("inventory", [])
        for tire in inventory:
            cursor.execute(
                """
                INSERT INTO llantas (id, marca, modelo, medida, categoria, precio_base, stock_total, specs, photo, descripcion)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE
                    marca = VALUES(marca),
                    modelo = VALUES(modelo),
                    medida = VALUES(medida),
                    categoria = VALUES(categoria),
                    precio_base = VALUES(precio_base),
                    stock_total = VALUES(stock_total),
                    specs = VALUES(specs),
                    photo = VALUES(photo),
                    descripcion = VALUES(descripcion);
                """,
                (
                    tire.get("id"),
                    tire.get("brand"),
                    tire.get("model"),
                    tire.get("size"),
                    tire.get("category"),
                    tire.get("price", 0.0),
                    tire.get("stock", 0),
                    tire.get("specs", ""),
                    tire.get("photo", ""),
                    tire.get("description", ""),
                ),
            )

            # Precios por sucursal
            prices = tire.get("pricesByStore", {})
            for s_name, price_val in prices.items():
                if s_name in stores:
                    cursor.execute(
                        """
                        INSERT INTO llanta_precios (llanta_id, sucursal, precio)
                        VALUES (%s, %s, %s)
                        ON DUPLICATE KEY UPDATE precio = VALUES(precio);
                        """,
                        (tire.get("id"), s_name, float(price_val)),
                    )

            # Existencias por sucursal
            stocks = tire.get("stockByStore", {})
            for s_name, stock_val in stocks.items():
                if s_name in stores:
                    cursor.execute(
                        """
                        INSERT INTO llanta_existencias (llanta_id, sucursal, stock)
                        VALUES (%s, %s, %s)
                        ON DUPLICATE KEY UPDATE stock = VALUES(stock);
                        """,
                        (tire.get("id"), s_name, int(stock_val)),
                    )

        # 4. Colaboradores / Equipo
        team = data.get("team", [])
        for m in team:
            cursor.execute(
                """
                INSERT INTO equipo (id, nombre, puesto, sucursal, telefono, turno, activo)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE
                    nombre = VALUES(nombre),
                    puesto = VALUES(puesto),
                    sucursal = VALUES(sucursal),
                    telefono = VALUES(telefono),
                    turno = VALUES(turno),
                    activo = VALUES(activo);
                """,
                (
                    m.get("id"),
                    m.get("name"),
                    m.get("role"),
                    m.get("store", "LTM"),
                    m.get("phone", ""),
                    m.get("shift", "Matutino"),
                    1 if m.get("active", True) else 0,
                ),
            )

        # 5. Pedidos y Ventas
        all_orders = data.get("orders", []) + data.get("sales", [])
        for ord_data in all_orders:
            is_sale = 1 if ord_data in data.get("sales", []) or ord_data.get("status") == "Entregado" else 0
            cursor.execute(
                """
                INSERT INTO pedidos (
                    id, folio, created_at, cliente, sucursal, encargado, metodo_pago, estado,
                    total_unidades, subtotal, descuento_pct, descuento_monto, total,
                    efectivo_recibido, cambio, es_venta
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE
                    estado = VALUES(estado),
                    es_venta = VALUES(es_venta);
                """,
                (
                    ord_data.get("id"),
                    ord_data.get("folio", 1001),
                    ord_data.get("createdAt", ""),
                    ord_data.get("customer", "Público en general"),
                    ord_data.get("store", "LTM"),
                    ord_data.get("assignee", ""),
                    ord_data.get("paymentMethod", "Efectivo"),
                    ord_data.get("status", "En espera"),
                    ord_data.get("totalUnits", 0),
                    ord_data.get("subtotal", 0.0),
                    ord_data.get("discountPct", 0.0),
                    ord_data.get("discountAmount", 0.0),
                    ord_data.get("total", 0.0),
                    ord_data.get("cashReceived", 0.0),
                    ord_data.get("change", 0.0),
                    is_sale,
                ),
            )

            # Items del pedido
            items = ord_data.get("items", [])
            # Limpiar items previos del pedido para evitar duplicación
            cursor.execute("DELETE FROM pedido_items WHERE pedido_id = %s;", (ord_data.get("id"),))
            for it in items:
                cursor.execute(
                    """
                    INSERT INTO pedido_items (
                        pedido_id, llanta_id, nombre, medida, precio_unitario, cantidad, total_linea
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s);
                    """,
                    (
                        ord_data.get("id"),
                        it.get("tireId", ""),
                        it.get("name", ""),
                        it.get("size", ""),
                        float(it.get("unitPrice", 0.0)),
                        int(it.get("qty", 1)),
                        float(it.get("lineTotal", 0.0)),
                    ),
                )

        # 6. Cargamentos
        shipments = data.get("shipments", [])
        for sh in shipments:
            cursor.execute(
                """
                INSERT INTO cargamentos (id, created_at, llanta_id, etiqueta_llanta, sucursal, cantidad, proveedor, notas)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE
                    etiqueta_llanta = VALUES(etiqueta_llanta),
                    sucursal = VALUES(sucursal),
                    cantidad = VALUES(cantidad),
                    proveedor = VALUES(proveedor),
                    notas = VALUES(notas);
                """,
                (
                    sh.get("id"),
                    sh.get("createdAt", ""),
                    sh.get("tireId", ""),
                    sh.get("tireLabel", ""),
                    sh.get("store", "LTM"),
                    int(sh.get("qty", 1)),
                    sh.get("supplier", ""),
                    sh.get("notes", ""),
                ),
            )

        conn.commit()
    finally:
        cursor.close()
        conn.close()


def load_db_from_mysql() -> Dict[str, Any]:
    """
    Carga todos los datos relacionales desde MySQL y los estructura
    exactamente en el formato esperado por el frontend.
    """
    conn = get_mysql_connection(include_database=True)
    cursor = conn.cursor(dictionary=True)

    try:
        # 1. Sucursales y Folios
        cursor.execute("SELECT nombre, folio_actual FROM sucursales ORDER BY nombre;")
        store_rows = cursor.fetchall()
        stores = [r["nombre"] for r in store_rows] if store_rows else STORES
        next_folios_by_store = {r["nombre"]: int(r["folio_actual"]) for r in store_rows} if store_rows else create_default_folios_by_store()

        # 2. Configuración
        cursor.execute("SELECT clave, valor FROM configuracion_sistema;")
        cfg_rows = cursor.fetchall()
        cfg_dict = {r["clave"]: r["valor"] for r in cfg_rows}
        selected_store = cfg_dict.get("selectedStore", stores[0] if stores else "LTM")
        next_folio = int(cfg_dict.get("nextFolio", 1001))

        # 3. Llantas
        cursor.execute("SELECT * FROM llantas ORDER BY marca, modelo;")
        tire_rows = cursor.fetchall()

        # Precios por sucursal
        cursor.execute("SELECT llanta_id, sucursal, precio FROM llanta_precios;")
        price_rows = cursor.fetchall()
        prices_map: Dict[str, Dict[str, float]] = {}
        for pr in price_rows:
            prices_map.setdefault(pr["llanta_id"], {})[pr["sucursal"]] = float(pr["precio"])

        # Existencias por sucursal
        cursor.execute("SELECT llanta_id, sucursal, stock FROM llanta_existencias;")
        stock_rows = cursor.fetchall()
        stocks_map: Dict[str, Dict[str, int]] = {}
        for st in stock_rows:
            stocks_map.setdefault(st["llanta_id"], {})[st["sucursal"]] = int(st["stock"])

        inventory = []
        for tr in tire_rows:
            t_id = tr["id"]
            inventory.append({
                "id": t_id,
                "brand": tr["marca"],
                "model": tr["modelo"],
                "size": tr["medida"],
                "category": tr["categoria"],
                "price": float(tr["precio_base"]),
                "stock": int(tr["stock_total"]),
                "specs": tr["specs"] or "",
                "photo": tr["photo"] or "",
                "description": tr["descripcion"] or "",
                "pricesByStore": prices_map.get(t_id, {}),
                "stockByStore": stocks_map.get(t_id, {}),
            })

        # 4. Equipo
        cursor.execute("SELECT * FROM equipo ORDER BY nombre;")
        team_rows = cursor.fetchall()
        team = []
        for em in team_rows:
            team.append({
                "id": em["id"],
                "name": em["nombre"],
                "role": em["puesto"],
                "store": em["sucursal"],
                "phone": em["telefono"] or "",
                "shift": em["turno"],
                "active": bool(em["activo"]),
            })

        # 5. Items de Pedidos
        cursor.execute("SELECT * FROM pedido_items ORDER BY id;")
        all_items_rows = cursor.fetchall()
        items_by_order: Dict[str, List[Dict[str, Any]]] = {}
        for it in all_items_rows:
            items_by_order.setdefault(it["pedido_id"], []).append({
                "tireId": it["llanta_id"],
                "name": it["nombre"],
                "size": it["medida"],
                "unitPrice": float(it["precio_unitario"]),
                "qty": int(it["cantidad"]),
                "lineTotal": float(it["total_linea"]),
            })

        # 6. Pedidos y Ventas
        cursor.execute("SELECT * FROM pedidos ORDER BY created_at DESC;")
        order_rows = cursor.fetchall()
        orders = []
        sales = []
        for od in order_rows:
            order_dict = {
                "id": od["id"],
                "folio": int(od["folio"]),
                "createdAt": od["created_at"],
                "customer": od["cliente"],
                "store": od["sucursal"],
                "assignee": od["encargado"] or "",
                "paymentMethod": od["metodo_pago"],
                "status": od["estado"],
                "totalUnits": int(od["total_unidades"]),
                "subtotal": float(od["subtotal"]),
                "discountPct": float(od["descuento_pct"]),
                "discountAmount": float(od["descuento_monto"]),
                "total": float(od["total"]),
                "cashReceived": float(od["efectivo_recibido"]),
                "change": float(od["cambio"]),
                "items": items_by_order.get(od["id"], []),
            }
            if od.get("es_venta") == 1 or od.get("estado") == "Entregado":
                sales.append(order_dict)
            else:
                orders.append(order_dict)

        # 7. Cargamentos
        cursor.execute("SELECT * FROM cargamentos ORDER BY created_at DESC;")
        shipment_rows = cursor.fetchall()
        shipments = []
        for sh in shipment_rows:
            shipments.append({
                "id": sh["id"],
                "createdAt": sh["created_at"],
                "tireId": sh["llanta_id"],
                "tireLabel": sh["etiqueta_llanta"],
                "store": sh["sucursal"],
                "qty": int(sh["cantidad"]),
                "supplier": sh["proveedor"],
                "notes": sh["notas"] or "",
            })

        return {
            "stores": stores,
            "selectedStore": selected_store,
            "nextFolio": next_folio,
            "nextFoliosByStore": next_folios_by_store,
            "inventory": inventory,
            "team": team,
            "orders": orders,
            "sales": sales,
            "shipments": shipments,
        }
    finally:
        cursor.close()
        conn.close()
