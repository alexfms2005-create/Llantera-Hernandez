"""
Servidor Web Principal en Python (Flask)
Llantera Hernández - Punto de Venta
"""

import os
from flask import Flask, jsonify, request, send_from_directory, Response

from data import STORES
import database
import inventory
import pos
import orders
import team

app = Flask(__name__, static_folder=".", static_url_path="")


def ensure_database():
    """Inicializa la base de datos MySQL 8 si está disponible (Railway o local)."""
    try:
        import database_mysql
        if database_mysql.is_mysql_available():
            database_mysql.init_mysql_database()
            db = database_mysql.load_db_from_mysql()
            if not db.get("inventory"):
                database_mysql.migrate_json_to_mysql()
                print("-> Base de datos MySQL 8 inicializada y poblada automáticamente.")
    except Exception as e:
        print(f"Aviso inicializando MySQL: {e}")


ensure_database()


@app.route("/")
def index():
    """Sirve la página web principal del Punto de Venta."""
    return send_from_directory(".", "index.html")


@app.route("/favicon.ico")
def favicon():
    """Sirve el logo oficial como favicon de la pestaña."""
    return send_from_directory("Imagenes", "Logo.jpeg", mimetype="image/jpeg")


@app.route("/<path:filename>")
def static_files(filename):
    """Sirve imágenes, estilos CSS y scripts JavaScript."""
    return send_from_directory(".", filename)


# ==============================================================================
# RUTAS DE LA API REST (CONTROLADORES EN PYTHON)
# ==============================================================================


@app.route("/api/data", methods=["GET"])
def get_all_data():
    """Devuelve el estado completo del sistema desde database.json."""
    return jsonify(database.load_db())


@app.route("/api/store", methods=["POST"])
def set_store():
    """Actualiza la sucursal activa en el servidor."""
    body = request.get_json() or {}
    new_store = body.get("store")
    if not new_store or new_store not in STORES:
        return jsonify({"error": f"Sucursal '{new_store}' no es válida."}), 400

    db = database.load_db()
    db["selectedStore"] = new_store
    database.save_db(db)
    return jsonify({"success": True, "selectedStore": new_store})


# --- LLANTAS E INVENTARIO (inventory.py) ---


@app.route("/api/tires", methods=["GET"])
def list_tires():
    """Obtiene el catálogo de llantas."""
    return jsonify(inventory.get_inventory())


@app.route("/api/tires", methods=["POST"])
def create_tire():
    """Registra una nueva llanta con precios para las 9 sucursales."""
    body = request.get_json() or {}
    tire, err = inventory.add_tire(body)
    if err:
        return jsonify({"error": err}), 400
    return jsonify({"success": True, "tire": tire})


@app.route("/api/tires/<tire_id>", methods=["PUT"])
def update_tire(tire_id):
    """Actualiza los datos y precios diferenciados de una llanta."""
    body = request.get_json() or {}
    tire, err = inventory.update_tire(tire_id, body)
    if err:
        return jsonify({"error": err}), 400
    return jsonify({"success": True, "tire": tire})


@app.route("/api/tires/<tire_id>", methods=["DELETE"])
def remove_tire(tire_id):
    """Elimina una llanta del catálogo."""
    ok = inventory.delete_tire(tire_id)
    if not ok:
        return jsonify({"error": "Llanta no encontrada."}), 404
    return jsonify({"success": True, "deletedId": tire_id})


@app.route("/api/shipments", methods=["POST"])
def receive_shipment():
    """Registra llegada de mercancía y suma existencias."""
    body = request.get_json() or {}
    tire_id = body.get("tireId")
    qty = int(body.get("qty", 0))
    supplier = body.get("supplier", "Proveedor General")
    notes = body.get("notes", "")
    store = body.get("store")

    shipment, err = inventory.add_shipment(tire_id, qty, supplier, notes, store)
    if err:
        return jsonify({"error": err}), 400
    return jsonify({"success": True, "shipment": shipment, "db": database.load_db()})


# --- PUNTO DE VENTA Y VENTAS (pos.py) ---


@app.route("/api/sales", methods=["POST"])
def create_sale():
    """Procesa una venta completa o guarda un pedido."""
    body = request.get_json() or {}
    record, err = pos.process_sale_transaction(body)
    if err:
        return jsonify({"error": err}), 400

    return jsonify({
        "success": True,
        "record": record,
        "isOrder": bool(body.get("isOrder", False)),
        "db": database.load_db(),
    })


@app.route("/api/sales/<folio_or_id>/ticket", methods=["GET"])
def download_ticket(folio_or_id):
    """Genera y descarga el ticket de venta en texto plano."""
    sales = orders.get_sales_history()
    sale = next((s for s in sales if str(s.get("folio")) == str(folio_or_id) or s.get("id") == folio_or_id), None)
    if not sale:
        return jsonify({"error": "Venta no encontrada."}), 404

    ticket_text = pos.generate_ticket_text(sale)
    return Response(
        ticket_text,
        mimetype="text/plain;charset=utf-8",
        headers={"Content-Disposition": f"attachment;filename=Ticket_Llantera_Hernandez_{sale.get('folio', 0):04d}.txt"},
    )


# --- PEDIDOS E HISTORIAL (orders.py) ---


@app.route("/api/orders", methods=["GET"])
def list_orders():
    """Devuelve los pedidos activos."""
    status_filter = request.args.get("status", "Todos")
    return jsonify(orders.get_orders(status_filter))


@app.route("/api/orders/<order_id>/advance", methods=["POST"])
def advance_order_status(order_id):
    """Avanza la etapa del pedido en el flujo de trabajo."""
    order, err = orders.advance_order(order_id)
    if err:
        return jsonify({"error": err}), 400
    return jsonify({"success": True, "order": order, "db": database.load_db()})


@app.route("/api/history", methods=["DELETE"])
def delete_history():
    """Limpia el historial de ventas."""
    orders.clear_sales_history()
    return jsonify({"success": True})


# --- EQUIPO DE TRABAJO (team.py) ---


@app.route("/api/team", methods=["GET"])
def list_team():
    """Obtiene los integrantes del equipo."""
    return jsonify(team.get_team())


@app.route("/api/team", methods=["POST"])
def create_member():
    """Registra a un nuevo integrante."""
    body = request.get_json() or {}
    member, err = team.add_member(body)
    if err:
        return jsonify({"error": err}), 400
    return jsonify({"success": True, "member": member})


@app.route("/api/team/<member_id>", methods=["PUT"])
def edit_member(member_id):
    """Actualiza datos de un integrante."""
    body = request.get_json() or {}
    member, err = team.update_member(member_id, body)
    if err:
        return jsonify({"error": err}), 400
    return jsonify({"success": True, "member": member})


@app.route("/api/team/<member_id>", methods=["DELETE"])
def remove_member(member_id):
    """Elimina a un integrante."""
    ok = team.delete_member(member_id)
    if not ok:
        return jsonify({"error": "Colaborador no encontrado."}), 404
    return jsonify({"success": True, "deletedId": member_id})


# --- RESTAURACIÓN GENERAL ---


@app.route("/api/reset", methods=["POST"])
def reset_system():
    """Restaura todo el catálogo y configuración a valores iniciales."""
    db = database.reset_db()
    return jsonify({"success": True, "db": db})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8080))
    print("=====================================================")
    print("  LLANTERA HERNANDEZ - SERVIDOR PUNTO DE VENTA (PYTHON)")
    print("  Módulos cargados: data.py, database.py, inventory.py,")
    print("                    pos.py, orders.py, team.py")
    print(f"  Ejecutando en: http://0.0.0.0:{port}")
    print("=====================================================")
    app.run(host="0.0.0.0", port=port, debug=False)
