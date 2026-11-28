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

  const STORAGE_KEYS = {
    INVENTORY: "llantera_hernandez_inventory_v1",
    SALES: "llantera_hernandez_sales_v1",
    ORDERS: "llantera_hernandez_orders_v1",
    SHIPMENTS: "llantera_hernandez_shipments_v1",
    TEAM: "llantera_hernandez_team_v1",
    FOLIO: "llantera_hernandez_folio_v1",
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
    selectedStore: initialStore,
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

  POS.saveState = () => {
    const { state } = POS;
    localStorage.setItem(STORAGE_KEYS.INVENTORY, JSON.stringify(state.inventory));
    localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(state.sales));
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(state.orders));
    localStorage.setItem(STORAGE_KEYS.SHIPMENTS, JSON.stringify(state.shipments));
    localStorage.setItem(STORAGE_KEYS.TEAM, JSON.stringify(state.team));
    localStorage.setItem(STORAGE_KEYS.FOLIO, JSON.stringify(state.nextFolio));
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
    POS.showToast(`Sucursal activa: ${newStore} (precios actualizados)`);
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
