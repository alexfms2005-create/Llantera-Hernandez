(() => {
  "use strict";

  const POS = (window.POS = window.POS || {});
  const {
    $,
    state,
    saveState,
    formatMoney,
    formatFolio,
    escapeHtml,
    showToast,
    getTireById,
    getCartQty,
    getStockBadgeInfo,
    getCartTotals,
    buildTireGallery,
  } = POS;

  function renderTopbarStats() {
    const todayStr = new Date().toDateString();
    const todayTotal = state.sales
      .filter((s) => new Date(s.createdAt).toDateString() === todayStr)
      .reduce((acc, s) => acc + s.total, 0);

    $("stat-sales-today").textContent = formatMoney(todayTotal);
    $("stat-total-units").textContent = `${state.inventory.reduce((acc, t) => acc + t.stock, 0)} uds`;
    $("nav-orders-badge").textContent = String(state.orders.filter((o) => o.status !== "Entregado").length);
  }

  function renderAssigneeSelect() {
    const select = $("order-assignee");
    const active = state.team.filter((m) => m.active);
    const prev = select.value;

    select.innerHTML = active.length
      ? active.map((m) => `<option value="${escapeHtml(m.name)}">${escapeHtml(m.name)} (${escapeHtml(m.role)})</option>`).join("")
      : `<option value="Mostrador">Mostrador</option>`;

    if (prev && [...select.options].some((o) => o.value === prev)) select.value = prev;
  }

  function renderCatalog() {
    const grid = $("catalog-grid");
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = state.inventory.filter((tire) => {
      if (state.selectedCategory !== "Todas" && tire.category !== state.selectedCategory) return false;
      if (state.onlyAvailable && tire.stock <= 0) return false;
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
        const badge = getStockBadgeInfo(tire.stock);
        const inCart = getCartQty(tire.id);
        const remaining = tire.stock - inCart;
        const gallery = buildTireGallery(tire);
        const btnText =
          tire.stock <= 0
            ? "Sin existencias"
            : remaining <= 0
            ? `En ticket (${inCart})`
            : inCart > 0
            ? `+ Agregar (${inCart} en ticket)`
            : "+ Agregar al ticket";

        return `
          <article class="tire-card tire-card-clickable ${tire.stock <= 0 ? "out-of-stock" : ""}" data-open-detail="${escapeHtml(tire.id)}">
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
                <span class="tire-price">${formatMoney(tire.price)}</span>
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
    $("next-folio").textContent = `Folio ${formatFolio(state.nextFolio)}`;
    state.cart = state.cart.filter((item) => Boolean(getTireById(item.tireId)));

    const cartEl = $("cart-items");
    if (state.cart.length === 0) {
      cartEl.innerHTML = `
        <div class="cart-empty">
          <img src="Imagenes/Iniciar%20pedido.png" alt="Iniciar pedido" />
          <span>Selecciona llantas del catálogo para iniciar un pedido o venta.</span>
        </div>`;
    } else {
      cartEl.innerHTML = state.cart
        .map((item) => {
          const tire = getTireById(item.tireId);
          return `
            <div class="cart-item">
              <div class="cart-item-head">
                <div>
                  <div class="cart-item-name">${escapeHtml(tire.brand)} ${escapeHtml(tire.model)}</div>
                  <div class="cart-item-meta">${escapeHtml(tire.size)} · ${formatMoney(tire.price)} c/u · Stock: ${tire.stock}</div>
                </div>
                <button class="icon-btn" type="button" title="Quitar" data-remove-tire="${escapeHtml(tire.id)}">&times;</button>
              </div>
              <div class="cart-item-controls">
                <div class="qty-stepper">
                  <button type="button" data-step-tire="${escapeHtml(tire.id)}" data-delta="-1">−</button>
                  <span>${item.qty}</span>
                  <button type="button" data-step-tire="${escapeHtml(tire.id)}" data-delta="1" ${item.qty >= tire.stock ? "disabled" : ""}>+</button>
                </div>
                <span class="cart-item-subtotal">${formatMoney(tire.price * item.qty)}</span>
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
    if (!tire || tire.stock <= 0) return showToast("Esta llanta está agotada.");

    const existing = state.cart.find((item) => item.tireId === tireId);
    const desired = (existing ? existing.qty : 0) + amount;
    if (desired > tire.stock) {
      return showToast(`Solo hay ${tire.stock} unidades disponibles de ${tire.brand} ${tire.model}.`);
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

    const next = state.cart[idx].qty + delta;
    if (next <= 0) state.cart.splice(idx, 1);
    else if (next > tire.stock) return showToast(`Máximo ${tire.stock} unidades disponibles.`);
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
    for (const item of state.cart) {
      const tire = getTireById(item.tireId);
      if (!tire || tire.stock < item.qty) {
        showToast("Stock insuficiente en uno o más artículos.");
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
      tire.stock -= item.qty;
      return {
        tireId: tire.id,
        name: `${tire.brand} ${tire.model}`,
        size: tire.size,
        unitPrice: tire.price,
        qty: item.qty,
        lineTotal: tire.price * item.qty,
      };
    });

    const payload = {
      folio: state.nextFolio++,
      createdAt: new Date().toISOString(),
      customer: $("customer-name").value.trim() || "Público en general",
      assignee: $("order-assignee").value || "Mostrador",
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

  function completeSale() {
    if (state.cart.length === 0) return;
    const payload = buildPayload();
    if (!payload) return;

    const sale = { id: `sale-${Date.now()}`, ...payload };
    state.sales.unshift(sale);
    saveState();
    POS.renderAll();
    POS.openReceiptModal(sale);
    showToast(`Venta ${formatFolio(sale.folio)} terminada.`);
  }

  function createPendingOrder() {
    if (state.cart.length === 0) return;
    const payload = buildPayload();
    if (!payload) return;

    const order = { id: `ord-${Date.now()}`, status: "Pendiente", ...payload };
    state.orders.unshift(order);
    saveState();
    POS.renderAll();
    showToast(`Pedido ${formatFolio(order.folio)} agregado a Pendientes.`);
    POS.switchView("orders");
  }

  function renderPOS() {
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
  }

  POS.renderTopbarStats = renderTopbarStats;
  POS.renderPOS = renderPOS;
  POS.addToCart = addToCart;
  POS.bindPosEvents = bindPosEvents;
})();

