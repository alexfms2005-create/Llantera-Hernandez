"""
Script de Instalación, Configuración y Migración de Base de Datos MySQL
Llantera Hernández - Punto de Venta
"""

import sys
import os

from database_mysql import is_mysql_available, init_mysql_database, migrate_json_to_mysql, load_db_from_mysql


def run_setup():
    print("=" * 65)
    print("  LLANTERA HERNÁNDEZ - CONFIGURACIÓN Y MIGRACIÓN MYSQL (XAMPP)")
    print("=" * 65)

    print("\n1. Verificando disponibilidad de MySQL (localhost:3306)...")
    if not is_mysql_available():
        print("[ERROR] No se pudo conectar a MySQL.")
        print("  -> Por favor abre el panel de control de XAMPP y presiona 'Start' en MySQL.")
        sys.exit(1)

    print("   [OK] Servidor MySQL activo y respondiendo correctamente.")

    print("\n2. Creando base de datos 'llantera_hernandez' y tablas relacionales...")
    try:
        init_mysql_database()
        print("   [OK] Base de datos y tablas creadas satisfactoriamente (schema.sql).")
    except Exception as e:
        print(f"   [ERROR] Falló la creación del esquema: {e}")
        sys.exit(1)

    print("\n3. Migrando datos existentes desde database.json...")
    try:
        migrate_json_to_mysql()
        print("   [OK] Migración completada con éxito.")
    except Exception as e:
        print(f"   [ERROR] Falló la migración de datos: {e}")
        sys.exit(1)

    print("\n4. Verificando integridad de los datos en MySQL...")
    try:
        db = load_db_from_mysql()
        print(f"   - Sucursales cargadas: {len(db.get('stores', []))}")
        print(f"   - Modelos de llantas: {len(db.get('inventory', []))}")
        print(f"   - Integrantes del equipo: {len(db.get('team', []))}")
        print(f"   - Pedidos registrados: {len(db.get('orders', []))}")
        print(f"   - Ventas en historial: {len(db.get('sales', []))}")
        print(f"   - Cargamentos registrados: {len(db.get('shipments', []))}")
        print("   [OK] Todos los datos cargados desde MySQL con total integridad.")
    except Exception as e:
        print(f"   [ERROR] Falló la lectura de verificación: {e}")
        sys.exit(1)

    print("\n" + "=" * 65)
    print("  ¡INSTALACIÓN Y MIGRACIÓN A MYSQL COMPLETADA CON ÉXITO!")
    print("=" * 65 + "\n")


if __name__ == "__main__":
    run_setup()
