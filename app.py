import json
import os
import time
from datetime import datetime
from flask import Flask, jsonify, request, send_from_directory

app = Flask(__name__, static_folder=".", static_url_path="")

DB_FILE = os.path.join(os.path.dirname(__file__), "database.json")

STORES = [
    "LTM",
    "123",
    "Ozumbilla",
    "Tizayuca",
    "Tepojaco",
    "Zumpango",
    "Full Tires",
    "Palomas",
    "Herradura",
]


def create_default_prices(base_price: float) -> dict:
    return {
        "LTM": round(base_price, 2),
        "123": max(100.0, round((base_price * 0.98) / 10) * 10),
        "Ozumbilla": round((base_price * 1.025) / 10) * 10,
        "Tizayuca": round((base_price * 0.99) / 10) * 10,
        "Tepojaco": round((base_price * 1.015) / 10) * 10,
        "Zumpango": round((base_price * 0.995) / 10) * 10,
        "Full Tires": max(100.0, round((base_price * 0.96) / 10) * 10),
        "Palomas": round((base_price * 1.03) / 10) * 10,
        "Herradura": round((base_price * 1.02) / 10) * 10,
    }


def get_default_database() -> dict:
    tires = [
        {
            "id": "tire-1",
            "brand": "Michelin",
            "model": "Primacy 4+",
            "size": "205/55 R16",
            "category": "Auto",
            "price": 2650.0,
            "pricesByStore": create_default_prices(2650.0),
            "stock": 12,
            "description": "Llanta de turismo para sedán y hatchback. Máximo frenado en piso mojado y larga vida útil (91V).",
            "specs": "91V · Radial Tubeless",
            "photo": "",
        },
        {
            "id": "tire-2",
            "brand": "Goodyear",
            "model": "Assurance MaxLife",
            "size": "195/65 R15",
            "category": "Auto",
            "price": 1890.0,
            "pricesByStore": create_default_prices(1890.0),
            "stock": 16,
            "description": "Diseñada para uso diario en ciudad y carretera con compuesto de alto kilometraje y manejo silencioso.",
            "specs": "91H · Radial",
            "photo": "",
        },
        {
            "id": "tire-3",
            "brand": "Bridgestone",
            "model": "Turanza T005",
            "size": "225/45 R17",
            "category": "Auto",
            "price": 2980.0,
            "pricesByStore": create_default_prices(2980.0),
            "stock": 4,
            "description": "Alto desempeño en curvas y lluvia, ideal para autos compactos deportivos y sedanes medianos (94W).",
            "specs": "94W · Confort y agarre",
            "photo": "",
        },
        {
            "id": "tire-4",
            "brand": "Pirelli",
            "model": "Scorpion Verde All Season",
            "size": "225/65 R17",
            "category": "Camioneta / SUV",
            "price": 3150.0,
            "pricesByStore": create_default_prices(3150.0),
            "stock": 8,
            "description": "Para SUV y crossover. Reduce la resistencia al rodamiento y ofrece gran estabilidad en pavimento.",
            "specs": "102H · Green Performance",
            "photo": "",
        },
        {
            "id": "tire-5",
            "brand": "BFGoodrich",
            "model": "All-Terrain T/A KO2",
            "size": "265/70 R17",
            "category": "Todo Terreno",
            "price": 4850.0,
            "pricesByStore": create_default_prices(4850.0),
            "stock": 6,
            "description": "Llanta todoterreno reforzada contra cortes en flanco. Tracción superior en terracería, lodo y asfalto.",
            "specs": "121/118S · CoreGard 3 capas",
            "photo": "",
        },
        {
            "id": "tire-6",
            "brand": "Continental",
            "model": "ContiPowerContact",
            "size": "185/60 R15",
            "category": "Auto",
            "price": 1650.0,
            "pricesByStore": create_default_prices(1650.0),
            "stock": 10,
            "description": "Económica y confiable para autos subcompactos. Excelente absorción de baches y ahorro de combustible.",
            "specs": "84H · EcoPlus Technology",
            "photo": "",
        },
        {
            "id": "tire-7",
            "brand": "Firestone",
            "model": "Destination A/T2",
            "size": "245/70 R16",
            "category": "Todo Terreno",
            "price": 3420.0,
            "pricesByStore": create_default_prices(3420.0),
            "stock": 3,
            "description": "Todo terreno versátil para pickup y SUV 4x4, gran tracción en grava y camino húmedo.",
            "specs": "111T · Agarre agresivo",
            "photo": "",
        },
        {
            "id": "tire-8",
            "brand": "Hankook",
            "model": "Vantra LT RA18",
            "size": "195/70 R15C",
            "category": "Carga",
            "price": 2390.0,
            "pricesByStore": create_default_prices(2390.0),
            "stock": 0,
            "description": "Llanta reforzada de 8 capas (104/102R) para camionetas de reparto, vans y carga ligera.",
            "specs": "104/102R · 8 Capas (Carga)",
            "photo": "",
        },
    ]

    team = [
        {"id": "emp-1", "name": "Roberto Hernández", "role": "Encargado de Turno", "phone": "55 4120 8890", "shift": "Completo", "active": True},
        {"id": "emp-2", "name": "Miguel Ángel Torres", "role": "Técnico Llantero", "phone": "55 7831 2045", "shift": "Matutino", "active": True},
        {"id": "emp-3", "name": "Sofía Morales", "role": "Caja y Ventas", "phone": "55 6390 1124", "shift": "Vespertino", "active": True},
    ]

    now_iso = datetime.now().isoformat()
    orders = [
        {
            "id": "ord-demo-1",
            "folio": 901,
            "createdAt": now_iso,
            "customer": "Taller Los Pinos",
            "store": "Tizayuca",
            "assignee": "Miguel Ángel Torres",
            "paymentMethod": "Transferencia",
            "status": "Pendiente",
            "items": [{"tireId": "tire-1", "name": "Michelin Primacy 4+", "size": "205/55 R16", "unitPrice": 2620.0, "qty": 2, "lineTotal": 5240.0}],
            "totalUnits": 2,
            "subtotal": 5240.0,
            "discountPct": 0,
            "discountAmount": 0,
            "total": 5240.0,
            "cashReceived": 5240.0,
            "change": 0,
        },
        {
            "id": "ord-demo-2",
            "folio": 902,
            "createdAt": now_iso,
            "customer": "Jorge Méndez",
            "store": "Zumpango",
            "assignee": "Roberto Hernández",
            "paymentMethod": "Efectivo",
            "status": "Cargando",
            "items": [{"tireId": "tire-5", "name": "BFGoodrich All-Terrain T/A KO2", "size": "265/70 R17", "unitPrice": 4830.0, "qty": 2, "lineTotal": 9660.0}],
            "totalUnits": 2,
            "subtotal": 9660.0,
            "discountPct": 0,
            "discountAmount": 0,
            "total": 9660.0,
            "cashReceived": 10000.0,
            "change": 340.0,
        },
        {
            "id": "ord-demo-3",
            "folio": 903,
            "createdAt": now_iso,
            "customer": "Laura Navarro",
            "store": "Full Tires",
            "assignee": "Sofía Morales",
            "paymentMethod": "Tarjeta",
            "status": "Espera de entregar",
            "items": [{"tireId": "tire-2", "name": "Goodyear Assurance MaxLife", "size": "195/65 R15", "unitPrice": 1810.0, "qty": 4, "lineTotal": 7240.0}],
            "totalUnits": 4,
            "subtotal": 7240.0,
            "discountPct": 5,
            "discountAmount": 362.0,
            "total": 6878.0,
            "cashReceived": 6878.0,
            "change": 0,
        },
    ]

    shipments = [
        {
            "id": "ship-demo-1",
            "createdAt": now_iso,
            "tireId": "tire-1",
            "tireLabel": "Michelin Primacy 4+ (205/55 R16)",
            "qty": 8,
            "supplier": "Distribuidora Central de Llantas",
            "notes": "Lote DOT 2026 en perfecto estado",
        }
    ]

    return {
        "stores": STORES,
        "selectedStore": "LTM",
        "nextFolio": 1001,
        "inventory": tires,
        "team": team,
        "orders": orders,
        "sales": [],
        "shipments": shipments,
    }


def load_db() -> dict:
    if not os.path.exists(DB_FILE):
        db = get_default_database()
        save_db(db)
        return db
    try:
        with open(DB_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
            # Ensure stores exist
            if "stores" not in data or not data["stores"]:
                data["stores"] = STORES
            if "selectedStore" not in data or not data["selectedStore"]:
                data["selectedStore"] = "LTM"
            return data
    except Exception:
        db = get_default_database()
        save_db(db)
        return db


def save_db(data: dict):
    with open(DB_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


@app.route("/")
def index():
    return send_from_directory(".", "index.html")


@app.route("/<path:filename>")
def static_files(filename):
    return send_from_directory(".", filename)


# --- API ENDPOINTS ---


@app.route("/api/data", methods=["GET"])
def get_all_data():
    """Devuelve todo el estado del sistema desde el archivo JSON de Python."""
    return jsonify(load_db())


@app.route("/api/store", methods=["POST"])
def set_store():
    """Cambia la tienda activa."""
    body = request.get_json() or {}
    new_store = body.get("store")
    if not new_store or new_store not in STORES:
        return jsonify({"error": "Tienda no válida"}), 400

    db = load_db()
    db["selectedStore"] = new_store
    save_db(db)
    return jsonify({"success": True, "selectedStore": new_store})


@app.route("/api/tires", methods=["POST"])
def add_tire():
    """Agrega una nueva llanta al inventario."""
    body = request.get_json() or {}
    brand = body.get("brand", "").strip()
    model = body.get("model", "").strip()
    size = body.get("size", "").strip()
    category = body.get("category", "Auto")
    price = float(body.get("price", 0))
    stock = int(body.get("stock", 0))
    description = body.get("description", "").strip()

    if not brand or not model or not size or price <= 0:
        return jsonify({"error": "Datos de llanta incompletos o inválidos"}), 400

    prices_by_store = body.get("pricesByStore") or create_default_prices(price)

    new_tire = {
        "id": f"tire-{int(time.time() * 1000)}",
        "brand": brand,
        "model": model,
        "size": size,
        "category": category,
        "price": price,
        "pricesByStore": prices_by_store,
        "stock": stock,
        "description": description,
        "specs": body.get("specs", "").strip(),
        "photo": body.get("photo", "").strip(),
    }

    db = load_db()
    db["inventory"].insert(0, new_tire)
    save_db(db)
    return jsonify({"success": True, "tire": new_tire})


@app.route("/api/tires/<tire_id>", methods=["PUT"])
def update_tire(tire_id):
    """Actualiza una llanta existente."""
    body = request.get_json() or {}
    db = load_db()
    tire = next((t for t in db["inventory"] if t["id"] == tire_id), None)
    if not tire:
        return jsonify({"error": "Llanta no encontrada"}), 404

    base_price = float(body.get("price", tire["price"]))
    tire["brand"] = body.get("brand", tire["brand"]).strip()
    tire["model"] = body.get("model", tire["model"]).strip()
    tire["size"] = body.get("size", tire["size"]).strip()
    tire["category"] = body.get("category", tire["category"])
    tire["price"] = base_price
    tire["stock"] = int(body.get("stock", tire["stock"]))
    tire["description"] = body.get("description", tire["description"]).strip()
    tire["specs"] = body.get("specs", tire.get("specs", "")).strip()
    tire["photo"] = body.get("photo", tire.get("photo", "")).strip()

    prices_by_store = body.get("pricesByStore")
    if prices_by_store and isinstance(prices_by_store, dict):
        tire["pricesByStore"] = prices_by_store
    elif "pricesByStore" not in tire:
        tire["pricesByStore"] = create_default_prices(base_price)

    save_db(db)
    return jsonify({"success": True, "tire": tire})


@app.route("/api/tires/<tire_id>", methods=["DELETE"])
def delete_tire(tire_id):
    """Elimina una llanta del catálogo."""
    db = load_db()
    initial_len = len(db["inventory"])
    db["inventory"] = [t for t in db["inventory"] if t["id"] != tire_id]
    if len(db["inventory"]) == initial_len:
        return jsonify({"error": "Llanta no encontrada"}), 404

    save_db(db)
    return jsonify({"success": True, "deletedId": tire_id})


@app.route("/api/sales", methods=["POST"])
def process_sale():
    """Procesa una venta completa (ticket directo) o crea un pedido."""
    body = request.get_json() or {}
    items = body.get("items", [])
    if not items:
        return jsonify({"error": "El ticket no contiene llantas"}), 400

    db = load_db()
    store = body.get("store") or db.get("selectedStore", "LTM")
    customer = body.get("customer", "").strip() or "Público en general"
    assignee = body.get("assignee", "Mostrador")
    payment_method = body.get("paymentMethod", "Efectivo")
    discount_pct = float(body.get("discountPct", 0))
    cash_received = float(body.get("cashReceived", 0))
    is_order = bool(body.get("isOrder", False))

    # Verificar existencias y descontar inventario en Python
    processed_items = []
    subtotal = 0.0

    for item in items:
        t_id = item.get("tireId")
        qty = int(item.get("qty", 1))
        tire = next((t for t in db["inventory"] if t["id"] == t_id), None)
        if not tire:
            return jsonify({"error": f"Llanta {t_id} no encontrada"}), 400
        if tire["stock"] < qty:
            return jsonify({"error": f"Stock insuficiente para {tire['brand']} {tire['model']} (Disponibles: {tire['stock']})"}), 400

        # Obtener precio según tienda
        store_prices = tire.get("pricesByStore", {})
        unit_price = float(store_prices.get(store, tire["price"]))
        line_total = round(unit_price * qty, 2)
        subtotal += line_total

        # Descontar stock
        tire["stock"] -= qty

        processed_items.append({
            "tireId": tire["id"],
            "name": f"{tire['brand']} {tire['model']}",
            "size": tire["size"],
            "unitPrice": unit_price,
            "qty": qty,
            "lineTotal": line_total,
        })

    subtotal = round(subtotal, 2)
    discount_amount = round(subtotal * (discount_pct / 100.0), 2)
    total = max(0.0, round(subtotal - discount_amount, 2))
    change = max(0.0, round(cash_received - total, 2)) if payment_method == "Efectivo" else 0.0

    folio = db.get("nextFolio", 1001)
    db["nextFolio"] = folio + 1

    record = {
        "id": f"{'ord' if is_order else 'sale'}-{int(time.time() * 1000)}",
        "folio": folio,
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
        "cashReceived": cash_received if payment_method == "Efectivo" else total,
        "change": change,
    }

    if is_order:
        record["status"] = "Pendiente"
        db["orders"].insert(0, record)
    else:
        db["sales"].insert(0, record)

    save_db(db)
    return jsonify({"success": True, "record": record, "isOrder": is_order, "db": db})


@app.route("/api/orders/<order_id>/advance", methods=["POST"])
def advance_order(order_id):
    """Avanza la etapa de un pedido: Pendiente -> Cargando -> Espera de entregar -> Entregado."""
    db = load_db()
    order = next((o for o in db["orders"] if o["id"] == order_id), None)
    if not order:
        return jsonify({"error": "Pedido no encontrado"}), 404

    status_flow = {
        "Pendiente": "Cargando",
        "Cargando": "Espera de entregar",
        "Espera de entregar": "Entregado",
    }

    current = order.get("status", "Pendiente")
    next_status = status_flow.get(current)
    if not next_status:
        return jsonify({"error": "El pedido ya está en su fase final"}), 400

    order["status"] = next_status
    if next_status == "Entregado":
        sale_copy = dict(order)
        sale_copy["id"] = f"sale-from-{order['id']}"
        sale_copy["deliveredAt"] = datetime.now().isoformat()
        db["sales"].insert(0, sale_copy)

    save_db(db)
    return jsonify({"success": True, "order": order, "db": db})


@app.route("/api/shipments", methods=["POST"])
def add_shipment():
    """Registra la llegada de mercancía y suma stock automáticamente."""
    body = request.get_json() or {}
    tire_id = body.get("tireId")
    qty = int(body.get("qty", 0))
    supplier = body.get("supplier", "").strip() or "Proveedor General"
    notes = body.get("notes", "").strip()

    if not tire_id or qty <= 0:
        return jsonify({"error": "Datos de cargamento incompletos"}), 400

    db = load_db()
    tire = next((t for t in db["inventory"] if t["id"] == tire_id), None)
    if not tire:
        return jsonify({"error": "Llanta no encontrada"}), 404

    tire["stock"] += qty
    shipment = {
        "id": f"ship-{int(time.time() * 1000)}",
        "createdAt": datetime.now().isoformat(),
        "tireId": tire["id"],
        "tireLabel": f"{tire['brand']} {tire['model']} ({tire['size']})",
        "qty": qty,
        "supplier": supplier,
        "notes": notes,
    }
    db["shipments"].insert(0, shipment)
    save_db(db)
    return jsonify({"success": True, "shipment": shipment, "db": db})


@app.route("/api/team", methods=["POST"])
def add_team_member():
    """Agrega un integrante del equipo."""
    body = request.get_json() or {}
    name = body.get("name", "").strip()
    role = body.get("role", "Caja y Ventas")
    phone = body.get("phone", "").strip()
    shift = body.get("shift", "Completo")
    active = bool(body.get("active", True))

    if not name or not phone:
        return jsonify({"error": "Nombre y teléfono requeridos"}), 400

    member = {
        "id": f"emp-{int(time.time() * 1000)}",
        "name": name,
        "role": role,
        "phone": phone,
        "shift": shift,
        "active": active,
    }
    db = load_db()
    db["team"].append(member)
    save_db(db)
    return jsonify({"success": True, "member": member})


@app.route("/api/team/<member_id>", methods=["PUT"])
def update_team_member(member_id):
    """Actualiza los datos de un integrante."""
    body = request.get_json() or {}
    db = load_db()
    member = next((m for m in db["team"] if m["id"] == member_id), None)
    if not member:
        return jsonify({"error": "Integrante no encontrado"}), 404

    member["name"] = body.get("name", member["name"]).strip()
    member["role"] = body.get("role", member["role"])
    member["phone"] = body.get("phone", member["phone"]).strip()
    member["shift"] = body.get("shift", member["shift"])
    member["active"] = bool(body.get("active", member["active"]))

    save_db(db)
    return jsonify({"success": True, "member": member})


@app.route("/api/team/<member_id>", methods=["DELETE"])
def delete_team_member(member_id):
    """Elimina un integrante."""
    db = load_db()
    db["team"] = [m for m in db["team"] if m["id"] != member_id]
    save_db(db)
    return jsonify({"success": True, "deletedId": member_id})


@app.route("/api/history", methods=["DELETE"])
def clear_history():
    """Borra el historial de ventas."""
    db = load_db()
    db["sales"] = []
    save_db(db)
    return jsonify({"success": True})


@app.route("/api/reset", methods=["POST"])
def reset_database():
    """Restaura los datos iniciales de fábrica."""
    db = get_default_database()
    save_db(db)
    return jsonify({"success": True, "db": db})


if __name__ == "__main__":
    print("=====================================================")
    print("  LLANTERA HERNANDEZ - SERVIDOR PUNTO DE VENTA (PYTHON)")
    print("  Ejecutando en Flask: http://localhost:8080")
    print("=====================================================")
    app.run(host="0.0.0.0", port=8080, debug=False)
