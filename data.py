"""
Módulo de Datos Iniciales y Constantes del Negocio (Python)
Llantera Hernández - Punto de Venta
"""

from datetime import datetime

# 9 Sucursales oficiales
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

ORDER_STATUS_META = {
    "Pendiente": {
        "label": "Pendiente",
        "icon": "Imagenes/Pendientes.png",
        "next": "Cargando",
        "nextLabel": "Pasar a En proceso",
    },
    "Cargando": {
        "label": "En proceso",
        "icon": "Imagenes/Cargando.png",
        "next": "Espera de entregar",
        "nextLabel": "Listo para entregar",
    },
    "Espera de entregar": {
        "label": "Espera de entregar",
        "icon": "Imagenes/Espera%20de%20entregar.png",
        "next": "Entregado",
        "nextLabel": "Marcar Entregado",
    },
    "Entregado": {
        "label": "Entregado",
        "icon": "Imagenes/Entregado.png",
        "next": None,
        "nextLabel": None,
    },
}


def create_default_prices_by_store(base_price: float) -> dict:
    """Calcula precios diferenciados realistas en Pesos Mexicanos para cada una de las 9 sucursales."""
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


def create_default_stock_by_store(base_stock: int, offset: int = 0) -> dict:
    """Distribuye o genera existencias iniciales diferenciadas para cada una de las 9 sucursales."""
    b = max(0, int(base_stock))
    return {
        "LTM": b,
        "123": max(0, b - 2 if offset % 2 == 0 else b + 1),
        "Ozumbilla": max(0, b + 2 if offset % 3 == 0 else b + 1),
        "Tizayuca": max(0, b - 3 if offset % 2 == 1 else b - 1),
        "Tepojaco": max(0, b - 4 if offset % 3 == 1 else b - 2),
        "Zumpango": max(0, b - 1 if offset % 2 == 0 else b - 2),
        "Full Tires": max(0, b + 4 if offset % 2 == 1 else b + 2),
        "Palomas": max(0, b - 2 if offset % 3 == 2 else b - 1),
        "Herradura": max(0, b - 3 if offset % 2 == 1 else b - 2),
    }


def get_default_tires() -> list:
    """Catálogo inicial de llantas con especificaciones técnicas, precios y stock por sucursal."""
    return [
        {
            "id": "tire-1",
            "brand": "Michelin",
            "model": "Primacy 4+",
            "size": "205/55 R16",
            "category": "Auto",
            "price": 2650.0,
            "pricesByStore": create_default_prices_by_store(2650.0),
            "stock": 12,
            "stockByStore": create_default_stock_by_store(12, 0),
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
            "pricesByStore": create_default_prices_by_store(1890.0),
            "stock": 16,
            "stockByStore": create_default_stock_by_store(16, 1),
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
            "pricesByStore": create_default_prices_by_store(2980.0),
            "stock": 4,
            "stockByStore": create_default_stock_by_store(4, 2),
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
            "pricesByStore": create_default_prices_by_store(3150.0),
            "stock": 8,
            "stockByStore": create_default_stock_by_store(8, 3),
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
            "pricesByStore": create_default_prices_by_store(4850.0),
            "stock": 6,
            "stockByStore": create_default_stock_by_store(6, 4),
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
            "pricesByStore": create_default_prices_by_store(1650.0),
            "stock": 10,
            "stockByStore": create_default_stock_by_store(10, 5),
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
            "pricesByStore": create_default_prices_by_store(3420.0),
            "stock": 3,
            "stockByStore": create_default_stock_by_store(3, 6),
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
            "pricesByStore": create_default_prices_by_store(2390.0),
            "stock": 0,
            "stockByStore": create_default_stock_by_store(0, 7),
            "description": "Llanta reforzada de 8 capas (104/102R) para camionetas de reparto, vans y carga ligera.",
            "specs": "104/102R · 8 Capas (Carga)",
            "photo": "",
        },
    ]


def get_default_team() -> list:
    """Equipo de trabajo inicial."""
    return [
        {"id": "emp-1", "name": "Roberto Hernández", "role": "Encargado de Turno", "phone": "55 4120 8890", "shift": "Completo", "active": True},
        {"id": "emp-2", "name": "Miguel Ángel Torres", "role": "Técnico Llantero", "phone": "55 7831 2045", "shift": "Matutino", "active": True},
        {"id": "emp-3", "name": "Sofía Morales", "role": "Caja y Ventas", "phone": "55 6390 1124", "shift": "Vespertino", "active": True},
    ]


def get_default_orders() -> list:
    """Pedidos demo iniciales."""
    now_iso = datetime.now().isoformat()
    return [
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


def get_default_shipments() -> list:
    """Cargamentos demo iniciales."""
    return [
        {
            "id": "ship-demo-1",
            "createdAt": datetime.now().isoformat(),
            "tireId": "tire-1",
            "tireLabel": "Michelin Primacy 4+ (205/55 R16)",
            "qty": 8,
            "supplier": "Distribuidora Central de Llantas",
            "notes": "Lote DOT 2026 en perfecto estado",
        }
    ]
