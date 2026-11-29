(() => {
  "use strict";

  const POS = (window.POS = window.POS || {});
  const {
    $,
    state,
    STORES,
    saveState,
    formatMoney,
    formatFolio,
    escapeHtml,
    showToast,
    getTireById,
    getCartQty,
    getStockBadgeInfo,
    getCartTotals,
    getTirePrice,
    getTireStock,
    createDefaultStockByStore,
    buildTireGallery,
  } = POS;

  function renderTopbarStats() {
    const todayStr = new Date().toDateString();
    const currentStore = state.selectedStore || STORES[0];
    const todayTotal = state.sales
      .filter((s) => (s.store || "LTM") === currentStore && new Date(s.createdAt).toDateString() === todayStr)
      .reduce((acc, s) => acc + s.total, 0);

    $("stat-sales-today").textContent = formatMoney(todayTotal);
    const totalUnits = state.inventory.reduce((acc, t) => acc + (getTireStock(t, currentStore) || 0), 0);
    $("stat-total-units").textContent = `${totalUnits} ${totalUnits === 1 ? "unidad" : "unidades"}`;
    $("nav-orders-badge").textContent = String(state.orders.filter((o) => (o.store || "LTM") === currentStore && o.status !== "Entregado").length);
  }

  function renderStoreSelectors() {
    const topSelect = $("store-select");
    const cartSelect = $("cart-store-select");
    const label = $("selected-store-label");
    const cartLabel = $("cart-store-name-label");
    const optionsList = $("custom-store-options-list");
    const trigger = $("custom-store-trigger");
    const cartBanner = $("cart-store-banner");
    const currentTheme = POS.getStoreTheme ? POS.getStoreTheme(state.selectedStore) : { slug: "ltm", tag: "Matriz Central", badgeShort: "SUCURSAL" };

    if (trigger) {
      trigger.setAttribute("data-store-theme", currentTheme.slug);
      const topBadge = trigger.querySelector(".store-badge-tag");
      if (topBadge) topBadge.textContent = currentTheme.badgeShort;
    }

    if (cartBanner) {
      cartBanner.setAttribute("data-store-theme", currentTheme.slug);
      const cartPill = cartBanner.querySelector(".cart-store-pill-tag");
      if (cartPill) cartPill.textContent = `SUCURSAL ASIGNADA · ${currentTheme.tag.toUpperCase()}`;
      const cartDesc = cartBanner.querySelector(".cart-store-desc");
      if (cartDesc) cartDesc.textContent = `Precios y catálogo oficial de ${state.selectedStore} aplicados`;
    }

    if (label) {
      label.textContent = state.selectedStore;
    }
    if (cartLabel) {
      cartLabel.textContent = state.selectedStore;
    }

    if (optionsList) {
      optionsList.innerHTML = STORES.map((s) => {
        const isSelected = s === state.selectedStore;
        const sTheme = POS.getStoreTheme ? POS.getStoreTheme(s) : { slug: "ltm", tag: "Sucursal" };
        return `
          <button type="button" class="custom-store-item ${isSelected ? "active" : ""}" data-choose-store="${escapeHtml(s)}" data-store-theme="${sTheme.slug}">
            <span class="store-item-left">
              <span class="store-dot ${isSelected ? "active" : ""}"></span>
              <strong class="store-item-name">${escapeHtml(s)}</strong>
              <span class="store-item-theme-tag">${escapeHtml(sTheme.tag)}</span>
            </span>
            ${isSelected ? '<span class="store-active-pill">ACTIVA</span>' : '<span class="store-select-hint">Elegir</span>'}
          </button>`;
      }).join("");
    }

    const optionsHtml = STORES.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");

    if (topSelect && (!topSelect.options || topSelect.options.length !== STORES.length)) {
      topSelect.innerHTML = optionsHtml;
    }
    if (topSelect) topSelect.value = state.selectedStore;

    if (cartSelect && (!cartSelect.options || cartSelect.options.length !== STORES.length)) {
      cartSelect.innerHTML = optionsHtml;
    }
    if (cartSelect) cartSelect.value = state.selectedStore;
  }

  function renderAssigneeSelect() {
    const select = $("order-assignee");
    if (!select) return;
    const currentStore = state.selectedStore || STORES[0];
    const active = state.team.filter(
      (m) => m.active && (!m.store || m.store === currentStore || m.store === "Todas")
    );
    const prev = select.value;

    select.innerHTML = active.length
      ? active.map((m) => `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)} (${escapeHtml(m.role)})</option>`).join("")
      : `<option value="Mostrador">Mostrador (${escapeHtml(currentStore)})</option>`;

    if (prev && [...select.options].some((o) => o.value === prev)) select.value = prev;
  }

  function renderCatalog() {
    const grid = $("catalog-grid");
    const q = state.searchQuery.trim().toLowerCase();
    const currentStore = state.selectedStore || STORES[0];

    const filtered = state.inventory.filter((tire) => {
      const storeStock = getTireStock(tire, currentStore);
      if (state.selectedCategory !== "Todas" && tire.category !== state.selectedCategory) return false;
      if (state.onlyAvailable && storeStock <= 0) return false;
      if (!q) return true;
      return `${tire.brand} ${tire.model} ${tire.size} ${tire.category} ${tire.description}`.toLowerCase().includes(q);
    });

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <img src="Imagenes/Buscar.png" alt="Sin resultados" />
          <span>No se encontraron llantas con los filtros actuales.</span>
        </div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((tire) => {
        const storeStock = getTireStock(tire, currentStore);
        const badge = getStockBadgeInfo(storeStock);
        const inCart = getCartQty(tire.id);
        const remaining = storeStock - inCart;
        const gallery = buildTireGallery(tire);
        const price = getTirePrice(tire, currentStore);
        const btnText =
          storeStock <= 0
            ? "Sin existencias"
            : remaining <= 0
            ? `En ticket (${inCart})`
            : inCart > 0
            ? `+ Agregar (${inCart} en ticket)`
            : "+ Agregar al ticket";

        const currentTheme = POS.getStoreTheme ? POS.getStoreTheme(currentStore) : { slug: "ltm" };
        return `
          <article class="tire-card tire-card-clickable ${storeStock <= 0 ? "out-of-stock" : ""}" data-open-detail="${escapeHtml(tire.id)}">
            <div>
              <div class="tire-card-thumb">
                <img src="${gallery[0].src}" alt="${escapeHtml(tire.brand)} ${escapeHtml(tire.model)}" />
                <span class="tire-detail-hint">Ver fotos y detalles</span>
              </div>
              <div class="tire-card-top">
                <div>
                  <span class="tire-brand">${escapeHtml(tire.brand)}</span>
                  <h3 class="tire-title">${escapeHtml(tire.model)}</h3>
                </div>
                <span class="tire-category-tag">${escapeHtml(tire.category)}</span>
              </div>
              <span class="tire-size-badge">${escapeHtml(tire.size)}</span>
              <p class="tire-description" title="${escapeHtml(tire.description)}" style="margin-top:0.6rem;">${escapeHtml(tire.description)}</p>
            </div>
            <div class="tire-card-bottom">
              <div class="price-stock-row">
                <div class="price-stack">
                  <span class="tire-price">${formatMoney(price)}</span>
                  <span class="tire-store-tag" data-store-theme="${currentTheme.slug}">Tienda: <strong>${escapeHtml(currentStore)}</strong></span>
                </div>
                <span class="stock-badge ${badge.className}">${badge.label}</span>
              </div>
              <button class="btn-primary btn-add-tire" type="button" data-add-tire="${escapeHtml(tire.id)}" ${remaining <= 0 ? "disabled" : ""}>
                ${btnText}
              </button>
            </div>
          </article>`;
      })
      .join("");
  }

  function updateCashChange(totalAmount) {
    const raw = $("cash-received").value.trim();
    const received = Number(raw);
    if (!raw || Number.isNaN(received)) {
      $("cash-change").textContent = formatMoney(0);
      return;
    }
    const diff = received - totalAmount;
    $("cash-change").textContent = diff >= 0 ? formatMoney(diff) : `Falta ${formatMoney(Math.abs(diff))}`;
  }

  function renderCart() {
    const currentStore = state.selectedStore || STORES[0];
    const folioStr = POS.formatStoreFolio ? POS.formatStoreFolio(currentStore) : formatFolio(state.nextFolio);
    $("next-folio").textContent = `Folio ${folioStr}`;
    state.cart = state.cart.filter((item) => Boolean(getTireById(item.tireId)));

    const cartEl = $("cart-items");
    if (state.cart.length === 0) {
      cartEl.innerHTML = `
        <div class="cart-empty">
          <img src="Imagenes/Iniciar%20pedido.png" alt="Iniciar pedido" />
          <span>Selecciona llantas del catálogo para iniciar un pedido o venta en <strong>${escapeHtml(state.selectedStore)}</strong>.</span>
        </div>`;
    } else {
      cartEl.innerHTML = state.cart
        .map((item) => {
          const tire = getTireById(item.tireId);
          const currentStore = state.selectedStore || STORES[0];
          const unitPrice = getTirePrice(tire, currentStore);
          const storeStock = getTireStock(tire, currentStore);
          return `
            <div class="cart-item">
              <div class="cart-item-head">
                <div>
                  <div class="cart-item-name">${escapeHtml(tire.brand)} ${escapeHtml(tire.model)}</div>
                  <div class="cart-item-meta">${escapeHtml(tire.size)} · ${formatMoney(unitPrice)} c/u (${escapeHtml(currentStore)}) · Stock: ${storeStock}</div>
                </div>
                <button class="icon-btn" type="button" title="Quitar" data-remove-tire="${escapeHtml(tire.id)}">&times;</button>
              </div>
              <div class="cart-item-controls">
                <div class="qty-stepper">
                  <button type="button" data-step-tire="${escapeHtml(tire.id)}" data-delta="-1">−</button>
                  <span>${item.qty}</span>
                  <button type="button" data-step-tire="${escapeHtml(tire.id)}" data-delta="1" ${item.qty >= storeStock ? "disabled" : ""}>+</button>
                </div>
                <span class="cart-item-subtotal">${formatMoney(unitPrice * item.qty)}</span>
              </div>
            </div>`;
        })
        .join("");
    }

    const totals = getCartTotals();
    $("cart-count").textContent = String(totals.totalUnits);
    $("cart-subtotal").textContent = formatMoney(totals.subtotal);
    $("cart-total").textContent = formatMoney(totals.total);

    const discountLine = $("discount-line");
    discountLine.hidden = totals.discountAmount <= 0;
    if (!discountLine.hidden) {
      $("cart-discount").textContent = `-${formatMoney(totals.discountAmount)} (${totals.discountPct}%)`;
    }

    $("cash-received-row").hidden = $("payment-method").value !== "Efectivo";
    updateCashChange(totals.total);

    const empty = state.cart.length === 0;
    $("checkout-btn").disabled = empty;
    $("save-order-btn").disabled = empty;
  }

  function addToCart(tireId, amount = 1) {
    const tire = getTireById(tireId);
    const currentStore = state.selectedStore || STORES[0];
    const storeStock = getTireStock(tire, currentStore);
    if (!tire || storeStock <= 0) return showToast(`Esta llanta está agotada en sucursal ${currentStore}.`);

    const existing = state.cart.find((item) => item.tireId === tireId);
    const desired = (existing ? existing.qty : 0) + amount;
    if (desired > storeStock) {
      return showToast(`Solo hay ${storeStock} unidades disponibles en ${currentStore} de ${tire.brand} ${tire.model}.`);
    }

    if (existing) existing.qty = desired;
    else state.cart.push({ tireId, qty: amount });

    renderPOS();
  }

  function updateCartQty(tireId, delta) {
    const idx = state.cart.findIndex((item) => item.tireId === tireId);
    if (idx === -1) return;
    const tire = getTireById(tireId);
    if (!tire) {
      state.cart.splice(idx, 1);
      return renderPOS();
    }

    const currentStore = state.selectedStore || STORES[0];
    const storeStock = getTireStock(tire, currentStore);
    const next = state.cart[idx].qty + delta;
    if (next <= 0) state.cart.splice(idx, 1);
    else if (next > storeStock) return showToast(`Máximo ${storeStock} unidades disponibles en ${currentStore}.`);
    else state.cart[idx].qty = next;

    renderPOS();
  }

  function clearCart() {
    if (state.cart.length === 0) return;
    state.cart = [];
    $("cash-received").value = "";
    $("discount-percent").value = "0";
    $("customer-name").value = "";
    renderPOS();
  }

  function buildPayload() {
    const currentStore = state.selectedStore || STORES[0];

    for (const item of state.cart) {
      const tire = getTireById(item.tireId);
      const storeStock = getTireStock(tire, currentStore);
      if (!tire || storeStock < item.qty) {
        showToast(`Stock insuficiente en sucursal ${currentStore} para ${tire ? tire.model : "el producto"}.`);
        renderPOS();
        return null;
      }
    }

    const totals = getCartTotals();
    const method = $("payment-method").value;
    const cashInput = $("cash-received");
    let cashReceived = totals.total;
    let change = 0;

    if (method === "Efectivo" && cashInput.value.trim() !== "") {
      cashReceived = Number(cashInput.value);
      if (Number.isNaN(cashReceived) || cashReceived < totals.total) {
        showToast("El efectivo recibido es menor al total a pagar.");
        cashInput.focus();
        return null;
      }
      change = cashReceived - totals.total;
    }

    const items = state.cart.map((item) => {
      const tire = getTireById(item.tireId);
      if (!tire.stockByStore || typeof tire.stockByStore !== "object") {
        tire.stockByStore = createDefaultStockByStore(tire.stock || 0);
      }
      tire.stockByStore[currentStore] = Math.max(0, (tire.stockByStore[currentStore] || 0) - item.qty);
      tire.stock = Object.values(tire.stockByStore).reduce((a, b) => a + Number(b), 0);

      const unitPrice = getTirePrice(tire, currentStore);
      return {
        tireId: tire.id,
        name: `${tire.brand} ${tire.model}`,
        size: tire.size,
        unitPrice,
        qty: item.qty,
        lineTotal: unitPrice * item.qty,
      };
    });

    const storeFolioNum = POS.getStoreFolio ? POS.getStoreFolio(currentStore) : (state.nextFolio || 1001);
    const storeMeta = POS.getStoreMeta ? POS.getStoreMeta(currentStore) : { code: currentStore };
    const folioCode = `${storeMeta.code}-${storeFolioNum}`;

    if (state.nextFoliosByStore && typeof state.nextFoliosByStore === "object") {
      state.nextFoliosByStore[currentStore] = storeFolioNum + 1;
    }
    state.nextFolio = (state.nextFolio || 1001) + 1;

    const payload = {
      folio: storeFolioNum,
      folioCode: folioCode,
      createdAt: new Date().toISOString(),
      customer: $("customer-name").value.trim() || "Público en general",
      store: currentStore,
      assignee: $("order-assignee")?.value || "Mostrador",
      paymentMethod: method,
      items,
      ...totals,
      cashReceived,
      change,
    };

    state.cart = [];
    $("customer-name").value = "";
    $("discount-percent").value = "0";
    cashInput.value = "";
    return payload;
  }

  async function completeSale() {
    if (state.cart.length === 0) return;
    const payload = buildPayload();
    if (!payload) return;

    if (POS.api && typeof POS.api.processSale === "function") {
      const res = await POS.api.processSale({ ...payload, isOrder: false });
      if (res && res.record) {
        state.sales.unshift(res.record);
        saveState();
        POS.renderAll();
        POS.openReceiptModal(res.record);
        showToast(`Venta ${formatFolio(res.record.folio)} guardada en servidor Python (${res.record.store}).`);
        return;
      }
    }

    const sale = { id: `sale-${Date.now()}`, ...payload };
    state.sales.unshift(sale);
    saveState();
    POS.renderAll();
    POS.openReceiptModal(sale);
    showToast(`Venta ${formatFolio(sale.folio)} registrada (${sale.store}).`);
  }

  async function createPendingOrder() {
    if (state.cart.length === 0) return;
    const payload = buildPayload();
    if (!payload) return;

    if (POS.api && typeof POS.api.processSale === "function") {
      const res = await POS.api.processSale({ ...payload, isOrder: true });
      if (res && res.record) {
        state.orders.unshift(res.record);
        saveState();
        POS.renderAll();
        showToast(`Pedido ${formatFolio(res.record.folio)} guardado en Python para ${res.record.store}.`);
        POS.switchView("orders");
        return;
      }
    }

    const order = { id: `ord-${Date.now()}`, status: "Pendiente", ...payload };
    state.orders.unshift(order);
    saveState();
    POS.renderAll();
    showToast(`Pedido ${formatFolio(order.folio)} guardado para ${order.store}.`);
    POS.switchView("orders");
  }

  let tempSelectedStore = state.selectedStore || STORES[0];

  function renderWelcomeStoreGrid() {
    const grid = $("welcome-stores-grid");
    if (!grid) return;
    grid.innerHTML = STORES.map((s) => {
      const isSelected = s === tempSelectedStore;
      const sTheme = POS.getStoreTheme ? POS.getStoreTheme(s) : { slug: "ltm", tag: "Sucursal" };
      return `
        <button type="button" class="welcome-store-card ${isSelected ? "active" : ""}" data-welcome-store="${escapeHtml(s)}" data-store-theme="${sTheme.slug}">
          <div class="welcome-card-header">
            <span class="welcome-card-icon"></span>
            <span class="welcome-card-badge">${isSelected ? "SELECCIONADA" : escapeHtml(sTheme.tag)}</span>
          </div>
          <strong class="welcome-card-name">${escapeHtml(s)}</strong>
          <span class="welcome-card-desc">${escapeHtml(sTheme.tag)} · Precios oficiales</span>
        </button>
      `;
    }).join("");

    const btnText = $("welcome-selected-store-btn-text");
    if (btnText) btnText.textContent = tempSelectedStore;

    const confirmBtn = $("welcome-confirm-btn");
    if (confirmBtn) {
      const activeTheme = POS.getStoreTheme ? POS.getStoreTheme(tempSelectedStore) : { slug: "ltm" };
      confirmBtn.setAttribute("data-store-theme", activeTheme.slug);
    }
  }

  function openWelcomeStoreModal() {
    const modal = $("store-welcome-modal");
    if (!modal) return;
    tempSelectedStore = state.selectedStore || STORES[0];
    renderWelcomeStoreGrid();
    modal.hidden = false;
  }

  function closeWelcomeStoreModal() {
    const modal = $("store-welcome-modal");
    if (modal) modal.hidden = true;
  }

  function confirmWelcomeStoreSelection() {
    if (tempSelectedStore) {
      POS.setStore(tempSelectedStore);
      sessionStorage.setItem("llantera_session_store_selected", tempSelectedStore);
      sessionStorage.setItem("llantera_welcome_shown", "1");
    }
    closeWelcomeStoreModal();
  }

  function renderPOS() {
    renderStoreSelectors();
    renderAssigneeSelect();
    renderCatalog();
    renderCart();
  }

  function bindPosEvents() {
    $("search-input").addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderCatalog();
    });

    $("category-filters").addEventListener("click", (e) => {
      const chip = e.target.closest("[data-category]");
      if (!chip) return;
      state.selectedCategory = chip.dataset.category;
      $("category-filters").querySelectorAll(".chip").forEach((el) => el.classList.toggle("active", el === chip));
      renderCatalog();
    });

    $("only-available-checkbox").addEventListener("change", (e) => {
      state.onlyAvailable = e.target.checked;
      renderCatalog();
    });

    const trigger = $("custom-store-trigger");
    const menu = $("custom-store-menu");
    if (trigger && menu) {
      trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = !menu.hidden;
        menu.hidden = isOpen;
        trigger.setAttribute("aria-expanded", String(!isOpen));
        trigger.classList.toggle("menu-open", !isOpen);
      });

      document.addEventListener("click", (e) => {
        if (!e.target.closest("#topbar-store-wrapper") && !menu.hidden) {
          menu.hidden = true;
          trigger.setAttribute("aria-expanded", "false");
          trigger.classList.remove("menu-open");
        }
      });

      menu.addEventListener("click", (e) => {
        const item = e.target.closest("[data-choose-store]");
        if (!item) return;
        const chosen = item.dataset.chooseStore;
        POS.setStore(chosen);
        menu.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
        trigger.classList.remove("menu-open");
      });
    }

    const cartChangeBtn = $("cart-change-store-btn");
    if (cartChangeBtn && trigger && menu) {
      cartChangeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        menu.hidden = false;
        trigger.setAttribute("aria-expanded", "true");
        trigger.classList.add("menu-open");
        trigger.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }

    const topStoreSelect = $("store-select");
    if (topStoreSelect) {
      topStoreSelect.addEventListener("change", (e) => {
        POS.setStore(e.target.value);
      });
    }

    const cartStoreSelect = $("cart-store-select");
    if (cartStoreSelect) {
      cartStoreSelect.addEventListener("change", (e) => {
        POS.setStore(e.target.value);
      });
    }

    $("catalog-grid").addEventListener("click", (e) => {
      const addBtn = e.target.closest("[data-add-tire]");
      if (addBtn) return addToCart(addBtn.dataset.addTire, 1);
      const card = e.target.closest("[data-open-detail]");
      if (card) POS.openTireDetailModal(card.dataset.openDetail);
    });

    $("cart-items").addEventListener("click", (e) => {
      const stepBtn = e.target.closest("[data-step-tire]");
      if (stepBtn) return updateCartQty(stepBtn.dataset.stepTire, Number(stepBtn.dataset.delta));
      const remBtn = e.target.closest("[data-remove-tire]");
      if (remBtn) {
        state.cart = state.cart.filter((i) => i.tireId !== remBtn.dataset.removeTire);
        renderPOS();
      }
    });

    $("clear-cart-btn").addEventListener("click", clearCart);
    $("payment-method").addEventListener("change", renderCart);
    $("discount-percent").addEventListener("input", renderCart);
    $("cash-received").addEventListener("input", () => updateCashChange(getCartTotals().total));
    $("checkout-btn").addEventListener("click", completeSale);
    $("save-order-btn").addEventListener("click", createPendingOrder);

    // Eventos del Modal de Bienvenida (Selección de Sucursal al abrir el sistema)
    const welcomeGrid = $("welcome-stores-grid");
    if (welcomeGrid) {
      welcomeGrid.addEventListener("click", (e) => {
        const card = e.target.closest("[data-welcome-store]");
        if (!card) return;
        tempSelectedStore = card.dataset.welcomeStore;
        renderWelcomeStoreGrid();
      });

      welcomeGrid.addEventListener("dblclick", (e) => {
        const card = e.target.closest("[data-welcome-store]");
        if (!card) return;
        tempSelectedStore = card.dataset.welcomeStore;
        confirmWelcomeStoreSelection();
      });
    }

    const welcomeConfirmBtn = $("welcome-confirm-btn");
    if (welcomeConfirmBtn) {
      welcomeConfirmBtn.addEventListener("click", confirmWelcomeStoreSelection);
    }

    const cartBanner = $("cart-store-banner");
    if (cartBanner) {
      cartBanner.style.cursor = "pointer";
      cartBanner.title = "Haz clic para cambiar de sucursal";
      cartBanner.addEventListener("click", () => {
        openWelcomeStoreModal();
      });
    }
  }

  POS.renderTopbarStats = renderTopbarStats;
  POS.renderStoreSelectors = renderStoreSelectors;
  POS.renderPOS = renderPOS;
  POS.addToCart = addToCart;
  POS.openWelcomeStoreModal = openWelcomeStoreModal;
  POS.closeWelcomeStoreModal = closeWelcomeStoreModal;
  POS.bindPosEvents = bindPosEvents;
})();
