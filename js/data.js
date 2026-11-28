(() => {
  "use strict";

  const POS = (window.POS = window.POS || {});

  POS.STORAGE_KEYS = {
    INVENTORY: "llantera_hernandez_inventory_v1",
    SALES: "llantera_hernandez_sales_v1",
    ORDERS: "llantera_hernandez_orders_v1",
    SHIPMENTS: "llantera_hernandez_shipments_v1",
    TEAM: "llantera_hernandez_team_v1",
    FOLIO: "llantera_hernandez_folio_v1",
    STORE: "llantera_hernandez_selected_store_v1",
  };

  POS.STORES = [
    "LTM",
    "123",
    "Ozumbilla",
    "Tizayuca",
    "Tepojaco",
    "Zumpango",
    "Full Tires",
    "Palomas",
    "Herradura",
  ];

  // Helper para generar precios diferenciados realistas para cada tienda
  POS.createDefaultPricesByStore = (basePrice) => ({
    "LTM": basePrice,
    "123": Math.max(100, Math.round((basePrice * 0.98) / 10) * 10),
    "Ozumbilla": Math.round((basePrice * 1.025) / 10) * 10,
    "Tizayuca": Math.round((basePrice * 0.99) / 10) * 10,
    "Tepojaco": Math.round((basePrice * 1.015) / 10) * 10,
    "Zumpango": Math.round((basePrice * 0.995) / 10) * 10,
    "Full Tires": Math.max(100, Math.round((basePrice * 0.96) / 10) * 10),
    "Palomas": Math.round((basePrice * 1.03) / 10) * 10,
    "Herradura": Math.round((basePrice * 1.02) / 10) * 10,
  });

  POS.ORDER_STATUS_META = {
    Pendiente: {
      label: "Pendiente",
      icon: "Imagenes/Pendientes.png",
      next: "Cargando",
      nextLabel: "Pasar a En proceso",
    },
    Cargando: {
      label: "En proceso",
      icon: "Imagenes/Cargando.png",
      next: "Espera de entregar",
      nextLabel: "Listo para entregar",
    },
    "Espera de entregar": {
      label: "Espera de entregar",
      icon: "Imagenes/Espera%20de%20entregar.png",
      next: "Entregado",
      nextLabel: "Marcar Entregado",
    },
    Entregado: {
      label: "Entregado",
      icon: "Imagenes/Entregado.png",
      next: null,
      nextLabel: null,
    },
  };

  POS.DEFAULT_TIRES = [
    {
      id: "tire-1",
      brand: "Michelin",
      model: "Primacy 4+",
      size: "205/55 R16",
      category: "Auto",
      price: 2650,
      pricesByStore: POS.createDefaultPricesByStore(2650),
      stock: 12,
      description:
        "Llanta de turismo para sedán y hatchback. Máximo frenado en piso mojado y larga vida útil (91V).",
    },
    {
      id: "tire-2",
      brand: "Goodyear",
      model: "Assurance MaxLife",
      size: "195/65 R15",
      category: "Auto",
      price: 1890,
      pricesByStore: POS.createDefaultPricesByStore(1890),
      stock: 16,
      description:
        "Diseñada para uso diario en ciudad y carretera con compuesto de alto kilometraje y manejo silencioso.",
    },
    {
      id: "tire-3",
      brand: "Bridgestone",
      model: "Turanza T005",
      size: "225/45 R17",
      category: "Auto",
      price: 2980,
      pricesByStore: POS.createDefaultPricesByStore(2980),
      stock: 4,
      description:
        "Alto desempeño en curvas y lluvia, ideal para autos compactos deportivos y sedanes medianos (94W).",
    },
    {
      id: "tire-4",
      brand: "Pirelli",
      model: "Scorpion Verde All Season",
      size: "225/65 R17",
      category: "Camioneta / SUV",
      price: 3150,
      pricesByStore: POS.createDefaultPricesByStore(3150),
      stock: 8,
      description:
        "Para SUV y crossover. Reduce la resistencia al rodamiento y ofrece gran estabilidad en pavimento.",
    },
    {
      id: "tire-5",
      brand: "BFGoodrich",
      model: "All-Terrain T/A KO2",
      size: "265/70 R17",
      category: "Todo Terreno",
      price: 4850,
      pricesByStore: POS.createDefaultPricesByStore(4850),
      stock: 6,
      description:
        "Llanta todoterreno reforzada contra cortes en flanco. Tracción superior en terracería, lodo y asfalto.",
    },
    {
      id: "tire-6",
      brand: "Continental",
      model: "ContiPowerContact",
      size: "185/60 R15",
      category: "Auto",
      price: 1650,
      pricesByStore: POS.createDefaultPricesByStore(1650),
      stock: 10,
      description:
        "Económica y confiable para autos subcompactos. Excelente absorción de baches y ahorro de combustible.",
    },
    {
      id: "tire-7",
      brand: "Firestone",
      model: "Destination A/T2",
      size: "245/70 R16",
      category: "Todo Terreno",
      price: 3420,
      pricesByStore: POS.createDefaultPricesByStore(3420),
      stock: 3,
      description:
        "Todo terreno versátil para pickup y SUV 4x4, gran tracción en grava y camino húmedo.",
    },
    {
      id: "tire-8",
      brand: "Hankook",
      model: "Vantra LT RA18",
      size: "195/70 R15C",
      category: "Carga",
      price: 2390,
      pricesByStore: POS.createDefaultPricesByStore(2390),
      stock: 0,
      description:
        "Llanta reforzada de 8 capas (104/102R) para camionetas de reparto, vans y carga ligera.",
    },
  ];

  POS.DEFAULT_TEAM = [
    { id: "emp-1", name: "Roberto Hernández", role: "Encargado de Turno", phone: "55 4120 8890", shift: "Completo", active: true },
    { id: "emp-2", name: "Miguel Ángel Torres", role: "Técnico Llantero", phone: "55 7831 2045", shift: "Matutino", active: true },
    { id: "emp-3", name: "Sofía Morales", role: "Caja y Ventas", phone: "55 6390 1124", shift: "Vespertino", active: true },
  ];

  POS.DEFAULT_ORDERS = [
    {
      id: "ord-demo-1",
      folio: 901,
      createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      customer: "Taller Los Pinos",
      store: "Tizayuca",
      assignee: "Miguel Ángel Torres",
      paymentMethod: "Transferencia",
      status: "Pendiente",
      items: [{ tireId: "tire-1", name: "Michelin Primacy 4+", size: "205/55 R16", unitPrice: 2620, qty: 2, lineTotal: 5240 }],
      totalUnits: 2,
      subtotal: 5240,
      discountPct: 0,
      discountAmount: 0,
      total: 5240,
      cashReceived: 5240,
      change: 0,
    },
    {
      id: "ord-demo-2",
      folio: 902,
      createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
      customer: "Jorge Méndez",
      store: "Zumpango",
      assignee: "Roberto Hernández",
      paymentMethod: "Efectivo",
      status: "Cargando",
      items: [{ tireId: "tire-5", name: "BFGoodrich All-Terrain T/A KO2", size: "265/70 R17", unitPrice: 4830, qty: 2, lineTotal: 9660 }],
      totalUnits: 2,
      subtotal: 9660,
      discountPct: 0,
      discountAmount: 0,
      total: 9660,
      cashReceived: 10000,
      change: 340,
    },
    {
      id: "ord-demo-3",
      folio: 903,
      createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      customer: "Laura Navarro",
      store: "Full Tires",
      assignee: "Sofía Morales",
      paymentMethod: "Tarjeta",
      status: "Espera de entregar",
      items: [{ tireId: "tire-2", name: "Goodyear Assurance MaxLife", size: "195/65 R15", unitPrice: 1810, qty: 4, lineTotal: 7240 }],
      totalUnits: 4,
      subtotal: 7240,
      discountPct: 5,
      discountAmount: 362,
      total: 6878,
      cashReceived: 6878,
      change: 0,
    },
  ];

  POS.DEFAULT_SHIPMENTS = [
    {
      id: "ship-demo-1",
      createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
      tireId: "tire-1",
      tireLabel: "Michelin Primacy 4+ (205/55 R16)",
      qty: 8,
      supplier: "Distribuidora Central de Llantas",
      notes: "Lote DOT 2026 en perfecto estado",
    },
  ];
})();
