"""
Módulo de Flujo de Pedidos e Historial de Ventas (Python)
Llantera Hernández - Punto de Venta
"""

from datetime import datetime
from database import load_db, save_db


STATUS_TRANSITIONS = {
    "Pendiente": "Cargando",
    "Cargando": "Espera de entregar",
    "Espera de entregar": "Entregado",
}


def get_orders(filter_status: str = "Todos") -> list:
    """Devuelve los pedidos activos o filtrados por estado."""
    db = load_db()
    orders = db.get("orders", [])
    if filter_status == "Todos":
        return orders
    return [o for o in orders if o.get("status") == filter_status]


def get_order_by_id(order_id: str) -> dict | None:
    """Busca un pedido por su identificador."""
    db = load_db()
    return next((o for o in db.get("orders", []) if o["id"] == order_id), None)


def advance_order(order_id: str) -> tuple[dict | None, str | None]:
    """
    Avanza un pedido a la siguiente fase de atención:
    Pendiente -> Cargando -> Espera de entregar -> Entregado.
    Al llegar a 'Entregado', se registra automáticamente en el historial de ventas.
    """
    db = load_db()
    order = next((o for o in db.get("orders", []) if o["id"] == order_id), None)
    if not order:
        return None, "Pedido no encontrado."

    current_status = order.get("status", "Pendiente")
    next_status = STATUS_TRANSITIONS.get(current_status)
    if not next_status:
        return None, "El pedido ya se encuentra en su fase final (Entregado)."

    order["status"] = next_status

    if next_status == "Entregado":
        sale_entry = dict(order)
        sale_entry["id"] = f"sale-from-{order['id']}"
        sale_entry["deliveredAt"] = datetime.now().isoformat()
        db["sales"].insert(0, sale_entry)

    save_db(db)
    return order, None


def get_sales_history() -> list:
    """Devuelve el historial cronológico de todas las ventas realizadas."""
    db = load_db()
    return db.get("sales", [])


def clear_sales_history() -> bool:
    """Elimina todo el historial de ventas registradas."""
    db = load_db()
    db["sales"] = []
    save_db(db)
    return True
