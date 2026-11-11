(() => {
  "use strict";

  const POS = (window.POS = window.POS || {});
  const { STORAGE_KEYS, DEFAULT_TIRES, DEFAULT_TEAM, DEFAULT_ORDERS, DEFAULT_SHIPMENTS, $ } = POS;

  function loadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }

  POS.state = {
    inventory: loadStorage(STORAGE_KEYS.INVENTORY, DEFAULT_TIRES),
    sales: loadStorage(STORAGE_KEYS.SALES, []),
    orders: loadStorage(STORAGE_KEYS.ORDERS, DEFAULT_ORDERS),
    shipments: loadStorage(STORAGE_KEYS.SHIPMENTS, DEFAULT_SHIPMENTS),
    team: loadStorage(STORAGE_KEYS.TEAM, DEFAULT_TEAM),
    nextFolio: loadStorage(STORAGE_KEYS.FOLIO, 1),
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
  };

  POS.getTireById = (id) => POS.state.inventory.find((item) => item.id === id);
  POS.getMemberById = (id) => POS.state.team.find((m) => m.id === id);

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
      subtotal += tire.price * item.qty;
      totalUnits += item.qty;
    }

    const discountPct = Math.min(100, Math.max(0, Number($("discount-percent").value) || 0));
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

