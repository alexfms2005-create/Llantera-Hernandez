"""
Módulo de Gestión de Inventario y Llantas (Python)
Llantera Hernández - Punto de Venta
"""

import time
from datetime import datetime
from data import STORES, create_default_prices_by_store, create_default_stock_by_store
from database import load_db, save_db


def get_inventory() -> list:
    """Devuelve la lista actual de llantas en inventario."""
    db = load_db()
    return db.get("inventory", [])


def get_tire_by_id(tire_id: str) -> dict | None:
    """Busca una llanta por su identificador único."""
    inventory = get_inventory()
    return next((t for t in inventory if t["id"] == tire_id), None)


def get_tire_price(tire: dict, store_name: str | None = None) -> float:
    """Obtiene el precio de una llanta según la sucursal indicada."""
    if not tire:
        return 0.0
    store = store_name or STORES[0]
    prices = tire.get("pricesByStore", {})
    if store in prices and prices[store] is not None:
        try:
            val = float(prices[store])
            if val > 0:
                return val
        except (ValueError, TypeError):
            pass
    return float(tire.get("price", 0.0))


def get_tire_stock(tire: dict, store_name: str | None = None) -> int:
    """Obtiene las existencias (unidades) de una llanta según la sucursal indicada."""
    if not tire:
        return 0
    store = store_name or STORES[0]
    stocks = tire.get("stockByStore", {})
    if isinstance(stocks, dict) and store in stocks and stocks[store] is not None:
        try:
            val = int(stocks[store])
            if val >= 0:
                return val
        except (ValueError, TypeError):
            pass
    return max(0, int(tire.get("stock", 0)))


def add_tire(data: dict) -> tuple[dict | None, str | None]:
    """Valida y registra una nueva llanta en el inventario."""
    brand = data.get("brand", "").strip()
    model = data.get("model", "").strip()
    size = data.get("size", "").strip()
    category = data.get("category", "Auto")
    try:
        price = float(data.get("price", 0))
    except (ValueError, TypeError):
        return None, "Precio inválido"

    try:
        stock = int(data.get("stock", 0))
    except (ValueError, TypeError):
        return None, "Stock inválido"

    description = data.get("description", "").strip()

    if not brand or not model or not size or not description or price <= 0 or stock < 0:
        return None, "Completa todos los campos obligatorios con valores válidos."

    prices_by_store = data.get("pricesByStore")
    if not isinstance(prices_by_store, dict) or not prices_by_store:
        prices_by_store = create_default_prices_by_store(price)

    stock_by_store = data.get("stockByStore")
    if not isinstance(stock_by_store, dict) or not stock_by_store:
        stock_by_store = create_default_stock_by_store(stock)
    else:
        # Asegurar todas las sucursales
        clean_stock = {}
        for s in STORES:
            try:
                clean_stock[s] = max(0, int(stock_by_store.get(s, stock)))
            except (ValueError, TypeError):
                clean_stock[s] = stock
        stock_by_store = clean_stock

    new_tire = {
        "id": f"tire-{int(time.time() * 1000)}",
        "brand": brand,
        "model": model,
        "size": size,
        "category": category,
        "price": price,
        "pricesByStore": prices_by_store,
        "stock": sum(stock_by_store.values()),
        "stockByStore": stock_by_store,
        "description": description,
        "specs": data.get("specs", "").strip(),
        "photo": data.get("photo", "").strip(),
    }

    db = load_db()
    db["inventory"].insert(0, new_tire)
    save_db(db)
    return new_tire, None


def update_tire(tire_id: str, data: dict) -> tuple[dict | None, str | None]:
    """Actualiza la información, precios y stock por sucursal de una llanta."""
    db = load_db()
    tire = next((t for t in db["inventory"] if t["id"] == tire_id), None)
    if not tire:
        return None, "Llanta no encontrada"

    try:
        base_price = float(data.get("price", tire["price"]))
    except (ValueError, TypeError):
        base_price = float(tire["price"])

    try:
        stock = int(data.get("stock", tire["stock"]))
    except (ValueError, TypeError):
        stock = int(tire["stock"])

    tire["brand"] = data.get("brand", tire["brand"]).strip()
    tire["model"] = data.get("model", tire["model"]).strip()
    tire["size"] = data.get("size", tire["size"]).strip()
    tire["category"] = data.get("category", tire["category"])
    tire["price"] = base_price
    tire["description"] = data.get("description", tire["description"]).strip()
    tire["specs"] = data.get("specs", tire.get("specs", "")).strip()
    tire["photo"] = data.get("photo", tire.get("photo", "")).strip()

    prices_by_store = data.get("pricesByStore")
    if isinstance(prices_by_store, dict) and prices_by_store:
        tire["pricesByStore"] = prices_by_store
    elif "pricesByStore" not in tire:
        tire["pricesByStore"] = create_default_prices_by_store(base_price)

    stock_by_store = data.get("stockByStore")
    if isinstance(stock_by_store, dict) and stock_by_store:
        clean_stock = {}
        for s in STORES:
            try:
                clean_stock[s] = max(0, int(stock_by_store.get(s, stock)))
            except (ValueError, TypeError):
                clean_stock[s] = stock
        tire["stockByStore"] = clean_stock
        tire["stock"] = sum(clean_stock.values())
    elif "stockByStore" not in tire:
        tire["stockByStore"] = create_default_stock_by_store(stock)
        tire["stock"] = max(0, stock)
    else:
        tire["stock"] = max(0, stock)

    save_db(db)
    return tire, None


def delete_tire(tire_id: str) -> bool:
    """Elimina una llanta del catálogo."""
    db = load_db()
    original_len = len(db["inventory"])
    db["inventory"] = [t for t in db["inventory"] if t["id"] != tire_id]
    if len(db["inventory"]) == original_len:
        return False
    save_db(db)
    return True


def add_shipment(tire_id: str, qty: int, supplier: str, notes: str, store_name: str | None = None) -> tuple[dict | None, str | None]:
    """Registra la llegada de mercancía y suma existencias a la sucursal indicada."""
    if not tire_id or qty <= 0:
        return None, "Datos de cargamento inválidos (la cantidad debe ser mayor a cero)."

    db = load_db()
    tire = next((t for t in db["inventory"] if t["id"] == tire_id), None)
    if not tire:
        return None, "Llanta no encontrada para asociar el cargamento."

    store = store_name if store_name in STORES else STORES[0]
    if "stockByStore" not in tire or not isinstance(tire["stockByStore"], dict):
        tire["stockByStore"] = create_default_stock_by_store(tire.get("stock", 0))

    tire["stockByStore"][store] = int(tire["stockByStore"].get(store, 0)) + qty
    tire["stock"] = sum(int(v) for v in tire["stockByStore"].values())

    shipment = {
        "id": f"ship-{int(time.time() * 1000)}",
        "createdAt": datetime.now().isoformat(),
        "tireId": tire["id"],
        "tireLabel": f"{tire['brand']} {tire['model']} ({tire['size']})",
        "qty": qty,
        "store": store,
        "supplier": supplier.strip() or "Proveedor General",
        "notes": notes.strip(),
    }
    db["shipments"].insert(0, shipment)
    save_db(db)
    return shipment, None
