"""
Módulo de Persistencia y Base de Datos (Python)
Llantera Hernández - Punto de Venta
"""

import json
import os
import threading
import logging
from data import (
    STORES,
    get_default_tires,
    get_default_team,
    get_default_orders,
    get_default_shipments,
    create_default_folios_by_store,
)

logger = logging.getLogger(__name__)

DB_FILE = os.path.join(os.path.dirname(__file__), "database.json")
_db_lock = threading.Lock()


def _get_mysql_module():
    """Importa dinámicamente el módulo de MySQL si está disponible."""
    try:
        import database_mysql
        return database_mysql
    except Exception as e:
        logger.debug("Módulo database_mysql no cargado: %s", e)
        return None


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
    """
    Carga los datos desde MySQL si está disponible en XAMPP.
    Si MySQL no está disponible, utiliza database.json como respaldo seguro.
    """
    with _db_lock:
        mysql_mod = _get_mysql_module()
        if mysql_mod and mysql_mod.is_mysql_available():
            try:
                db_data = mysql_mod.load_db_from_mysql()
                # Mantener sincronizado el archivo de respaldo JSON local
                _save_unlocked(db_data)
                return db_data
            except Exception as e:
                logger.warning("Error cargando desde MySQL, usando respaldo local: %s", e)

        # Fallback a database.json
        if not os.path.exists(DB_FILE):
            db = get_default_database()
            _save_unlocked(db)
            return db
        try:
            with open(DB_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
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
    """
    Guarda los datos en database.json y en MySQL (si está disponible).
    """
    with _db_lock:
        _save_unlocked(data)
        mysql_mod = _get_mysql_module()
        if mysql_mod and mysql_mod.is_mysql_available():
            try:
                mysql_mod.migrate_json_to_mysql(DB_FILE)
            except Exception as e:
                logger.warning("No se pudo sincronizar a MySQL: %s", e)


def reset_db() -> dict:
    """Restaura la base de datos a sus valores iniciales."""
    with _db_lock:
        db = get_default_database()
        _save_unlocked(db)
        mysql_mod = _get_mysql_module()
        if mysql_mod and mysql_mod.is_mysql_available():
            try:
                mysql_mod.migrate_json_to_mysql(DB_FILE)
            except Exception as e:
                logger.warning("No se pudo resetear MySQL: %s", e)
        return db
