"""
Módulo de Persistencia y Base de Datos (Python)
Llantera Hernández - Punto de Venta
"""

import json
import os
import threading
from data import (
    STORES,
    get_default_tires,
    get_default_team,
    get_default_orders,
    get_default_shipments,
    create_default_folios_by_store,
)

DB_FILE = os.path.join(os.path.dirname(__file__), "database.json")
_db_lock = threading.Lock()


def get_default_database() -> dict:
    """Estructura completa de la base de datos con datos de fábrica."""
    return {
        "stores": STORES,
        "selectedStore": "LTM",
        "nextFolio": 1001,
        "nextFoliosByStore": create_default_folios_by_store(),
        "inventory": get_default_tires(),
        "team": get_default_team(),
        "orders": get_default_orders(),
        "sales": [],
        "shipments": get_default_shipments(),
    }


def load_db() -> dict:
    """Carga los datos desde database.json o crea la base de datos si no existe."""
    with _db_lock:
        if not os.path.exists(DB_FILE):
            db = get_default_database()
            _save_unlocked(db)
            return db
        try:
            with open(DB_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                # Asegurar llaves críticas
                if "stores" not in data or not data["stores"]:
                    data["stores"] = STORES
                if "selectedStore" not in data or not data["selectedStore"]:
                    data["selectedStore"] = "LTM"
                if "inventory" not in data:
                    data["inventory"] = get_default_tires()
                if "orders" not in data:
                    data["orders"] = []
                if "sales" not in data:
                    data["sales"] = []
                if "team" not in data:
                    data["team"] = get_default_team()
                if "shipments" not in data:
                    data["shipments"] = []
                if "nextFolio" not in data:
                    data["nextFolio"] = 1001
                if "nextFoliosByStore" not in data or not isinstance(data["nextFoliosByStore"], dict):
                    data["nextFoliosByStore"] = create_default_folios_by_store()
                else:
                    for s in STORES:
                        if s not in data["nextFoliosByStore"]:
                            data["nextFoliosByStore"][s] = 1001
                return data
        except Exception:
            db = get_default_database()
            _save_unlocked(db)
            return db


def _save_unlocked(data: dict):
    """Guarda internamente sin adquirir lock (para uso dentro de funciones que ya tienen el lock)."""
    with open(DB_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def save_db(data: dict):
    """Guarda los datos en database.json de forma segura."""
    with _db_lock:
        _save_unlocked(data)


def reset_db() -> dict:
    """Restaura la base de datos a sus valores iniciales."""
    with _db_lock:
        db = get_default_database()
        _save_unlocked(db)
        return db
