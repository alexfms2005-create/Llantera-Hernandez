(() => {
  "use strict";

  const POS = (window.POS = window.POS || {});

  const STORES = (POS.STORES = [
    "LTM",
    "123",
    "Ozumbilla",
    "Tizayuca",
    "Tepojaco",
    "Zumpango",
    "Full Tires",
    "Palomas",
    "Herradura",
  ]);

  const createDefaultPricesByStore = (POS.createDefaultPricesByStore = (basePrice) => ({
    "LTM": basePrice,
    "123": Math.max(100, Math.round((basePrice * 0.98) / 10) * 10),
    "Ozumbilla": Math.round((basePrice * 1.025) / 10) * 10,
    "Tizayuca": Math.round((basePrice * 0.99) / 10) * 10,
    "Tepojaco": Math.round((basePrice * 1.015) / 10) * 10,
    "Zumpango": Math.round((basePrice * 0.995) / 10) * 10,
    "Full Tires": Math.max(100, Math.round((basePrice * 0.96) / 10) * 10),
    "Palomas": Math.round((basePrice * 1.03) / 10) * 10,
    "Herradura": Math.round((basePrice * 1.02) / 10) * 10,
  }));

  const createDefaultStockByStore = (POS.createDefaultStockByStore = (baseStock, offset = 0) => {
    const b = Math.max(0, Math.floor(Number(baseStock || 0)));
    return {
      "LTM": b,
      "123": Math.max(0, offset % 2 === 0 ? b - 2 : b + 1),
      "Ozumbilla": Math.max(0, offset % 3 === 0 ? b + 2 : b + 1),
      "Tizayuca": Math.max(0, offset % 2 === 1 ? b - 3 : b - 1),
      "Tepojaco": Math.max(0, offset % 3 === 1 ? b - 4 : b - 2),
      "Zumpango": Math.max(0, offset % 2 === 0 ? b - 1 : b - 2),
      "Full Tires": Math.max(0, offset % 2 === 1 ? b + 4 : b + 2),
      "Palomas": Math.max(0, offset % 3 === 2 ? b - 2 : b - 1),
      "Herradura": Math.max(0, offset % 2 === 1 ? b - 3 : b - 2),
    };
  });

  const createDefaultFoliosByStore = (POS.createDefaultFoliosByStore = () => {
    const res = {};
    STORES.forEach((s) => {
      res[s] = 1001;
    });
    return res;
  });

  const STORE_METADATA = (POS.STORE_METADATA = {
    "LTM": {
      name: "LTM - Matriz Central",
      code: "LTM",
      address: "Av. Central #100, Col. Centro",
      city: "Tecámac, Edo. Méx.",
      phone: "55 4120 8890",
      manager: "Roberto Hernández",
      badgeShort: "MATRIZ",
    },
    "123": {
      name: "123 - Sucursal Exprés",
      code: "123",
      address: "Carretera México-Pachuca Km 123.5",
      city: "Tecámac, Edo. Méx.",
      phone: "55 7831 2045",
      manager: "Carlos Méndez",
      badgeShort: "EXPRÉS",
    },
    "Ozumbilla": {
      name: "Ozumbilla - Sucursal Centro",
      code: "OZU",
      address: "Blvd. Ozumbilla #45",
      city: "Tecámac, Edo. Méx.",
      phone: "55 6390 1124",
      manager: "Sofía Morales",
      badgeShort: "CENTRO",
    },
    "Tizayuca": {
      name: "Tizayuca - Corredor Norte",
      code: "TIZ",
      address: "Av. Juárez Sur #210",
      city: "Tizayuca, Hgo.",
      phone: "779 100 2345",
      manager: "Miguel Ángel Torres",
      badgeShort: "NORTE",
    },
    "Tepojaco": {
      name: "Tepojaco - Distrito Sur",
      code: "TEP",
      address: "Plaza Principal Tepojaco #12",
      city: "Tizayuca, Hgo.",
      phone: "779 102 3344",
      manager: "Alejandro Ruiz",
      badgeShort: "SUR",
    },
    "Zumpango": {
      name: "Zumpango - Zona Poniente",
      code: "ZUM",
      address: "Carretera a Zumpango #88",
      city: "Zumpango, Edo. Méx.",
      phone: "591 915 6789",
      manager: "Jorge Morales",
      badgeShort: "PONIENTE",
    },
    "Full Tires": {
      name: "Full Tires - Alta Gama / Sport",
      code: "FUL",
      address: "Blvd. San Jerónimo #300",
      city: "Ojo de Agua, Edo. Méx.",
      phone: "55 8890 1234",
      manager: "Ricardo Varela",
      badgeShort: "SPORT",
    },
    "Palomas": {
      name: "Palomas - Eje Oriente",
      code: "PAL",
      address: "Av. Las Palomas #50",
      city: "Ecatepec, Edo. Méx.",
      phone: "55 3344 5566",
      manager: "Daniela Cruz",
      badgeShort: "ORIENTE",
    },
    "Herradura": {
      name: "Herradura - Parque Industrial",
      code: "HER",
      address: "Parque Industrial La Herradura, Nave 4",
      city: "Tizayuca, Hgo.",
      phone: "779 104 5566",
      manager: "Ernesto Gómez",
      badgeShort: "INDUSTRIAL",
    },
  });

  POS.getStoreMeta = (storeName) => {
    return STORE_METADATA[storeName] || STORE_METADATA["LTM"];
  };

  const STORE_THEMES = (POS.STORE_THEMES = {
    "LTM": {
      slug: "ltm",
      tag: "Matriz Central",
      badgeShort: "MATRIZ",
      color: "#ff2a4b",
      colorLight: "#ff4d6d",
      glow: "rgba(255, 42, 75, 0.45)",
      fontFamily: "'Impact', 'Arial Black', sans-serif",
    },
    "123": {
      slug: "123",
      tag: "Sucursal Exprés",
      badgeShort: "EXPRÉS",
      color: "#ff7700",
      colorLight: "#ffa033",
      glow: "rgba(255, 119, 0, 0.45)",
      fontFamily: "'Trebuchet MS', 'Arial Black', sans-serif",
    },
    "Ozumbilla": {
      slug: "ozumbilla",
      tag: "Sucursal Centro",
      badgeShort: "CENTRO",
      color: "#10b981",
      colorLight: "#34d399",
      glow: "rgba(16, 185, 129, 0.45)",
      fontFamily: "'Century Gothic', 'Segoe UI', sans-serif",
    },
    "Tizayuca": {
      slug: "tizayuca",
      tag: "Corredor Norte",
      badgeShort: "NORTE",
      color: "#00c4ee",
      colorLight: "#38d9fa",
      glow: "rgba(0, 196, 238, 0.45)",
      fontFamily: "'Copperplate', 'Consolas', monospace",
    },
    "Tepojaco": {
      slug: "tepojaco",
      tag: "Distrito Sur",
      badgeShort: "SUR",
      color: "#a855f7",
      colorLight: "#c084fc",
      glow: "rgba(168, 85, 247, 0.45)",
      fontFamily: "'Verdana', sans-serif",
    },
    "Zumpango": {
      slug: "zumpango",
      tag: "Zona Poniente",
      badgeShort: "PONIENTE",
      color: "#eab308",
      colorLight: "#facc15",
      glow: "rgba(234, 179, 8, 0.45)",
      fontFamily: "'Franklin Gothic Medium', 'Arial Narrow', sans-serif",
    },
    "Full Tires": {
      slug: "full-tires",
      tag: "Alta Gama / Sport",
      badgeShort: "SPORT",
      color: "#2563eb",
      colorLight: "#60a5fa",
      glow: "rgba(37, 99, 235, 0.45)",
      fontFamily: "'Arial Black', sans-serif",
    },
    "Palomas": {
      slug: "palomas",
      tag: "Eje Oriente",
      badgeShort: "ORIENTE",
      color: "#ec4899",
      colorLight: "#f472b6",
      glow: "rgba(236, 72, 153, 0.45)",
      fontFamily: "'Georgia', 'Cambria', serif",
    },
    "Herradura": {
      slug: "herradura",
      tag: "Parque Industrial",
      badgeShort: "INDUSTRIAL",
      color: "#84cc16",
      colorLight: "#a3e635",
      glow: "rgba(132, 204, 22, 0.45)",
      fontFamily: "'Lucida Console', 'Courier New', monospace",
    },
  });

  POS.getStoreTheme = (storeName) => {
    return STORE_THEMES[storeName] || STORE_THEMES["LTM"];
  };

  const STORAGE_KEYS = {
    INVENTORY: "llantera_hernandez_inventory_v1",
    SALES: "llantera_hernandez_sales_v1",
    ORDERS: "llantera_hernandez_orders_v1",
    SHIPMENTS: "llantera_hernandez_shipments_v1",
    TEAM: "llantera_hernandez_team_v1",
    FOLIO: "llantera_hernandez_folio_v1",
    FOLIOS_BY_STORE: "llantera_hernandez_folios_by_store_v1",
    STORE: "llantera_hernandez_selected_store_v1",
  };

  const { $ } = POS;

  function loadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  const loadedInventory = loadStorage(STORAGE_KEYS.INVENTORY, []);
  const savedStore = loadStorage(STORAGE_KEYS.STORE, STORES[0]);
  const initialStore = STORES.includes(savedStore) ? savedStore : STORES[0];

  POS.state = {
    inventory: loadedInventory,
    sales: loadStorage(STORAGE_KEYS.SALES, []),
    orders: loadStorage(STORAGE_KEYS.ORDERS, []),
    shipments: loadStorage(STORAGE_KEYS.SHIPMENTS, []),
    team: loadStorage(STORAGE_KEYS.TEAM, []),
    nextFolio: loadStorage(STORAGE_KEYS.FOLIO, 1001),
    nextFoliosByStore: loadStorage(STORAGE_KEYS.FOLIOS_BY_STORE, createDefaultFoliosByStore()),
    selectedStore: initialStore,
    storeFilterOnly: true, // Por defecto aislar cada sucursal en pedidos, historial y equipo
    cart: [],
    searchQuery: "",
    selectedCategory: "Todas",
    onlyAvailable: false,
    orderFilter: "Todos",
    activeView: "pos",
    activeReceiptSale: null,
    activeDetailTireId: null,
    detailQty: 1,
    detailPhotoIndex: 0,
  };

  POS.getStoreFolio = (storeName) => {
    const store = storeName || POS.state.selectedStore || STORES[0];
    if (!POS.state.nextFoliosByStore || typeof POS.state.nextFoliosByStore !== "object") {
      POS.state.nextFoliosByStore = createDefaultFoliosByStore();
    }
    return Number(POS.state.nextFoliosByStore[store]) || 1001;
  };

  POS.formatStoreFolio = (storeName, folioNum) => {
    const meta = POS.getStoreMeta(storeName);
    const code = meta ? meta.code : (storeName || "LTM");
    const num = folioNum != null ? folioNum : POS.getStoreFolio(storeName);
    return `${code}-${num}`;
  };

  POS.saveState = () => {
    const { state } = POS;
    localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(state.inventory));
    localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(state.sales));
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(state.orders));
    localStorage.setItem(STORAGE_KEYS.SHIPMENTS, JSON.stringify(state.shipments));
    localStorage.setItem(STORAGE_KEYS.TEAM, JSON.stringify(state.team));
    localStorage.setItem(STORAGE_KEYS.FOLIO, JSON.stringify(state.nextFolio));
    localStorage.setItem(STORAGE_KEYS.FOLIOS_BY_STORE, JSON.stringify(state.nextFoliosByStore));
    localStorage.setItem(STORAGE_KEYS.STORE, JSON.stringify(state.selectedStore));
  };

  POS.getTireById = (id) => POS.state.inventory.find((item) => item.id === id);
  POS.getMemberById = (id) => POS.state.team.find((m) => m.id === id);

  POS.getTirePrice = (tire, storeName) => {
    if (!tire) return 0;
    const store = storeName || POS.state.selectedStore || STORES[0];
    if (tire.pricesByStore && tire.pricesByStore[store] !== undefined && tire.pricesByStore[store] !== null && tire.pricesByStore[store] !== "") {
      const p = Number(tire.pricesByStore[store]);
      if (!Number.isNaN(p) && p > 0) return p;
    }
    return Number(tire.price || 0);
  };

  POS.getTireStock = (tire, storeName) => {
    if (!tire) return 0;
    const store = storeName || POS.state.selectedStore || STORES[0];
    if (tire.stockByStore && tire.stockByStore[store] !== undefined && tire.stockByStore[store] !== null && tire.stockByStore[store] !== "") {
      const s = Number(tire.stockByStore[store]);
      if (!Number.isNaN(s) && s >= 0) return Math.floor(s);
    }
    return Math.max(0, Math.floor(Number(tire.stock || 0)));
  };

  POS.setStore = (newStore) => {
    if (!STORES.includes(newStore)) return;
    POS.state.selectedStore = newStore;
    const topSelect = $("store-select");
    const cartSelect = $("cart-store-select");
    if (topSelect && topSelect.value !== newStore) topSelect.value = newStore;
    if (cartSelect && cartSelect.value !== newStore) cartSelect.value = newStore;
    POS.saveState();
    if (POS.api && typeof POS.api.setStore === "function") {
      POS.api.setStore(newStore);
    }
    POS.renderAll();
    POS.showToast(`Sucursal activa: ${newStore} (precios e inventario actualizados)`);
  };

  POS.getCartQty = (tireId) => {
    const entry = POS.state.cart.find((item) => item.tireId === tireId);
    return entry ? entry.qty : 0;
  };

  POS.getCartTotals = () => {
    let subtotal = 0;
    let totalUnits = 0;

    for (const item of POS.state.cart) {
      const tire = POS.getTireById(item.tireId);
      if (!tire) continue;
      const unitPrice = POS.getTirePrice(tire, POS.state.selectedStore);
      subtotal += unitPrice * item.qty;
      totalUnits += item.qty;
    }

    const discountPct = Math.min(100, Math.max(0, Number($("discount-percent")?.value) || 0));
    const discountAmount = subtotal * (discountPct / 100);
    return {
      subtotal,
      totalUnits,
      discountPct,
      discountAmount,
      total: Math.max(0, subtotal - discountAmount),
    };
  };
})();
