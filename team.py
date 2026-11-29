"""
Módulo de Gestión del Equipo de Trabajo (Python)
Llantera Hernández - Punto de Venta
"""

import time
from database import load_db, save_db


def get_team() -> list:
    """Devuelve la lista de integrantes del equipo registrados."""
    db = load_db()
    return db.get("team", [])


def get_member_by_id(member_id: str) -> dict | None:
    """Busca un colaborador por su identificador único."""
    team = get_team()
    return next((m for m in team if m["id"] == member_id), None)


def add_member(data: dict) -> tuple[dict | None, str | None]:
    """Registra a un nuevo integrante del equipo."""
    name = data.get("name", "").strip()
    role = data.get("role", "Caja y Ventas")
    store = data.get("store", "LTM").strip()
    phone = data.get("phone", "").strip()
    shift = data.get("shift", "Completo")
    active = bool(data.get("active", True))

    if not name or not phone:
        return None, "El nombre y el teléfono son campos obligatorios."

    member = {
        "id": f"emp-{int(time.time() * 1000)}",
        "name": name,
        "role": role,
        "store": store,
        "phone": phone,
        "shift": shift,
        "active": active,
    }

    db = load_db()
    db["team"].append(member)
    save_db(db)
    return member, None


def update_member(member_id: str, data: dict) -> tuple[dict | None, str | None]:
    """Actualiza la información laboral de un colaborador."""
    db = load_db()
    member = next((m for m in db.get("team", []) if m["id"] == member_id), None)
    if not member:
        return None, "Colaborador no encontrado."

    name = data.get("name", member["name"]).strip()
    phone = data.get("phone", member["phone"]).strip()

    if not name or not phone:
        return None, "El nombre y el teléfono no pueden estar vacíos."

    member["name"] = name
    member["role"] = data.get("role", member["role"])
    if "store" in data:
        member["store"] = data.get("store", member.get("store", "LTM"))
    member["phone"] = phone
    member["shift"] = data.get("shift", member["shift"])
    member["active"] = bool(data.get("active", member["active"]))

    save_db(db)
    return member, None


def delete_member(member_id: str) -> bool:
    """Elimina a un colaborador del equipo."""
    db = load_db()
    team = db.get("team", [])
    original_len = len(team)
    db["team"] = [m for m in team if m["id"] != member_id]
    if len(db["team"]) == original_len:
        return False
    save_db(db)
    return True
