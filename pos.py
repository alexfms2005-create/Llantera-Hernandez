"""
Módulo de Punto de Venta, Cobro y Tickets (Python)
Llantera Hernández - Punto de Venta
"""

import time
from datetime import datetime
from data import STORES, STORE_METADATA, create_default_stock_by_store, create_default_folios_by_store
from database import load_db, save_db
from inventory import get_tire_price, get_tire_stock


def process_sale_transaction(payload: dict) -> tuple[dict | None, str | None]:
    """
    Procesa una venta completa o creación de pedido en el servidor Python:
    - Valida existencia y suficiencia de stock.
    - Calcula precios diferenciados según la sucursal seleccionada.
    - Descuenta las unidades vendidas del inventario de forma atómica.
    - Asigna folio incremental y calcula totales y cambio.
    """
    items = payload.get("items", [])
    if not items:
        return None, "El carrito / ticket no contiene llantas."

    db = load_db()
    store = payload.get("store") or db.get("selectedStore", "LTM")
    customer = payload.get("customer", "").strip() or "Público en general"
    assignee = payload.get("assignee", "Mostrador")
    payment_method = payload.get("paymentMethod", "Efectivo")
    is_order = bool(payload.get("isOrder", False))

    try:
        discount_pct = max(0.0, min(100.0, float(payload.get("discountPct", 0))))
    except (ValueError, TypeError):
        discount_pct = 0.0

    try:
        cash_received = float(payload.get("cashReceived", 0))
    except (ValueError, TypeError):
        cash_received = 0.0

    processed_items = []
    subtotal = 0.0

    # 1. Validación de stock previo a descontar
    for item in items:
        tire_id = item.get("tireId")
        try:
            qty = int(item.get("qty", 1))
        except (ValueError, TypeError):
            qty = 1

        if qty <= 0:
            continue

        tire = next((t for t in db["inventory"] if t["id"] == tire_id), None)
        if not tire:
            return None, f"Llanta {tire_id} no encontrada en inventario."

        available_in_store = get_tire_stock(tire, store)
        if available_in_store < qty:
            return None, f"Stock insuficiente en sucursal {store} para {tire['brand']} {tire['model']} (Disponibles en {store}: {available_in_store} unidades)."

        unit_price = get_tire_price(tire, store)
        line_total = round(unit_price * qty, 2)
        subtotal += line_total

        # Descontar del inventario de la sucursal de forma atómica
        if "stockByStore" not in tire or not isinstance(tire["stockByStore"], dict):
            tire["stockByStore"] = create_default_stock_by_store(tire.get("stock", 0))

        tire["stockByStore"][store] = max(0, int(tire["stockByStore"].get(store, 0)) - qty)
        tire["stock"] = sum(int(v) for v in tire["stockByStore"].values())

        processed_items.append({
            "tireId": tire["id"],
            "name": f"{tire['brand']} {tire['model']}",
            "size": tire["size"],
            "unitPrice": unit_price,
            "qty": qty,
            "lineTotal": line_total,
        })

    if not processed_items:
        return None, "No se procesó ningún artículo válido."

    subtotal = round(subtotal, 2)
    discount_amount = round(subtotal * (discount_pct / 100.0), 2)
    total = max(0.0, round(subtotal - discount_amount, 2))

    if payment_method == "Efectivo":
        if cash_received < total:
            return None, f"El efectivo recibido (${cash_received:.2f}) es menor al total (${total:.2f})."
        change = round(cash_received - total, 2)
    else:
        cash_received = total
        change = 0.0

    if "nextFoliosByStore" not in db or not isinstance(db["nextFoliosByStore"], dict):
        db["nextFoliosByStore"] = create_default_folios_by_store()
    
    folio_num = db["nextFoliosByStore"].get(store, 1001)
    db["nextFoliosByStore"][store] = folio_num + 1
    db["nextFolio"] = db.get("nextFolio", 1001) + 1

    store_meta = STORE_METADATA.get(store, {
        "name": f"Sucursal {store}",
        "code": store,
        "address": "",
        "city": "",
        "phone": "",
        "manager": "Encargado de Turno",
    })
    folio_code = f"{store_meta.get('code', store)}-{folio_num}"

    record = {
        "id": f"{'ord' if is_order else 'sale'}-{int(time.time() * 1000)}",
        "folio": folio_num,
        "folioCode": folio_code,
        "createdAt": datetime.now().isoformat(),
        "customer": customer,
        "store": store,
        "assignee": assignee,
        "paymentMethod": payment_method,
        "items": processed_items,
        "totalUnits": sum(it["qty"] for it in processed_items),
        "subtotal": subtotal,
        "discountPct": discount_pct,
        "discountAmount": discount_amount,
        "total": total,
        "cashReceived": cash_received,
        "change": change,
    }

    if is_order:
        record["status"] = "Pendiente"
        db["orders"].insert(0, record)
    else:
        db["sales"].insert(0, record)

    save_db(db)
    return record, None


def generate_ticket_text(sale: dict) -> str:
    """Genera el contenido en texto plano para el ticket descargable o de impresora térmica."""
    store_name = sale.get("store", "LTM")
    meta = STORE_METADATA.get(store_name, {
        "name": f"Llantera Hernández {store_name}",
        "code": store_name,
        "address": "Av. Central #100, Col. Centro",
        "city": "Tecámac, Edo. Méx.",
        "phone": "55 4120 8890",
        "manager": "Encargado de Turno",
    })

    folio_display = sale.get("folioCode") or f"{meta.get('code', store_name)}-{sale.get('folio', 0)}"

    lines = [
        "========================================",
        "          LLANTERA HERNANDEZ",
        "   Venta de llantas y servicio automotriz",
        "========================================",
        f"Sucursal: {meta.get('name', store_name)}",
        f"Direccion: {meta.get('address', '')}, {meta.get('city', '')}",
        f"Telefono: {meta.get('phone', '')}",
        f"Folio:    {folio_display}",
        f"Fecha:    {sale.get('createdAt', '')}",
        f"Cliente:  {sale.get('customer', 'Público en general')}",
        f"Atendió:  {sale.get('assignee', 'Mostrador')}",
        f"Pago:     {sale.get('paymentMethod', 'Efectivo')}",
        "----------------------------------------",
    ]

    for it in sale.get("items", []):
        lines.append(f"{it['qty']}x {it['name']} ({it.get('size', '')})")
        lines.append(f"    ${it['unitPrice']:.2f} c/u -> ${it['lineTotal']:.2f}")

    lines.append("----------------------------------------")
    total_units = sale.get("totalUnits", 0)
    unit_label = "unidad" if total_units == 1 else "unidades"
    lines.append(f"Subtotal ({total_units} {unit_label}): ${sale.get('subtotal', 0.0):.2f}")
    if sale.get("discountAmount", 0) > 0:
        lines.append(f"Descuento ({sale.get('discountPct', 0)}%): -${sale.get('discountAmount', 0.0):.2f}")
    lines.append(f"TOTAL: ${sale.get('total', 0.0):.2f}")

    if sale.get("paymentMethod") == "Efectivo":
        lines.append(f"Recibido: ${sale.get('cashReceived', 0.0):.2f} | Cambio: ${sale.get('change', 0.0):.2f}")

    lines.extend([
        "----------------------------------------",
        f"Gerencia / Encargado: {meta.get('manager', 'Encargado')}",
        "========================================",
        "       ¡Gracias por su preferencia!",
        "========================================",
    ])
    return "\n".join(lines)
