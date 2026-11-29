(() => {
  "use strict";

  const POS = (window.POS = window.POS || {});
  const { $, state, saveState, escapeHtml, formatMoney, formatFolio, formatDate, showToast, bindBackdropClose } = POS;

  const ORDER_STATUS_META = {
    Pendiente: { label: "Pendiente", icon: "Imagenes/Pendientes.png", next: "Cargando", nextLabel: "Pasar a En proceso" },
    Cargando: { label: "En proceso", icon: "Imagenes/Cargando.png", next: "Espera de entregar", nextLabel: "Listo para entregar" },
    "Espera de entregar": { label: "Espera de entregar", icon: "Imagenes/Espera%20de%20entregar.png", next: "Entregado", nextLabel: "Marcar Entregado" },
    Entregado: { label: "Entregado", icon: "Imagenes/Entregado.png", next: null, nextLabel: null },
  };

  function renderOrders() {
    const currentStore = state.selectedStore || "LTM";
    const filterByStore = state.storeFilterOnly !== false;
    const toggleBtnText = $("toggle-orders-store-text");
    if (toggleBtnText) {
      toggleBtnText.textContent = filterByStore ? `📍 Solo ${currentStore}` : "🌐 Todas las sucursales";
    }

    const baseOrders = filterByStore
      ? state.orders.filter((o) => (o.store || "LTM") === currentStore)
      : state.orders;

    const countBy = (status) => baseOrders.filter((o) => o.status === status).length;
    $("count-order-all").textContent = String(baseOrders.length);
    $("count-order-pending").textContent = String(countBy("Pendiente"));
    $("count-order-loading").textContent = String(countBy("Cargando"));
    $("count-order-waiting").textContent = String(countBy("Espera de entregar"));
    $("count-order-delivered").textContent = String(countBy("Entregado"));

    const list = state.orderFilter === "Todos" ? baseOrders : baseOrders.filter((o) => o.status === state.orderFilter);
    const grid = $("orders-grid");

    if (list.length === 0) {
      const icon = ORDER_STATUS_META[state.orderFilter]?.icon || "Imagenes/Pendientes.png";
      const scopeMsg = filterByStore
        ? `No hay pedidos para sucursal ${escapeHtml(currentStore)} en esta etapa.`
        : "No hay pedidos en esta etapa.";
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><img src="${icon}" alt="Sin pedidos" /><span>${scopeMsg}</span></div>`;
      return;
    }

    grid.innerHTML = list
      .map((order) => {
        const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.Pendiente;
        const itemsHtml = order.items
          .map((it) => `<div><strong>${it.qty}x</strong> ${escapeHtml(it.name)} (${escapeHtml(it.size)}) — ${formatMoney(it.lineTotal)}</div>`)
          .join("");

        const folioText = order.folioCode || (POS.formatStoreFolio ? POS.formatStoreFolio(order.store || "LTM", order.folio) : formatFolio(order.folio));

        return `
          <article class="order-card ${order.status === "Entregado" ? "status-delivered" : ""}">
            <div>
              <div class="order-card-head">
                <div>
                  <strong>Pedido #${escapeHtml(folioText)}</strong>
                  <div class="cart-item-meta">${escapeHtml(order.customer)} · ${escapeHtml(formatDate(order.createdAt))}</div>
                  <div class="cart-item-meta">Sucursal: <strong class="order-store-highlight">${escapeHtml(order.store || "LTM")}</strong> · Atiende: <strong>${escapeHtml(order.assignee || "Mostrador")}</strong></div>
                </div>
                <span class="order-status-pill"><img src="${meta.icon}" alt="" />${escapeHtml(meta.label)}</span>
              </div>
              <div class="order-items-box" style="margin-top:0.7rem;">${itemsHtml}</div>
            </div>
            <div class="order-card-footer">
              <div>
                <span class="cart-item-meta">${escapeHtml(order.paymentMethod)}</span><br />
                <strong>${formatMoney(order.total)}</strong>
              </div>
              <div class="table-actions">
                <button class="btn-secondary btn-sm" type="button" data-order-ticket="${escapeHtml(order.id)}">Ticket</button>
                ${
                  meta.next
                    ? `<button class="btn-primary btn-sm" type="button" data-advance-order="${escapeHtml(order.id)}">${escapeHtml(meta.nextLabel)}</button>`
                    : `<span class="order-status-pill"><img src="Imagenes/7.%20Terminado.png" alt="" /> Terminado</span>`
                }
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  async function advanceOrderStatus(orderId) {
    const order = state.orders.find((o) => o.id === orderId);
    const meta = order && ORDER_STATUS_META[order.status];
    if (!meta || !meta.next) return;

    if (POS.api && typeof POS.api.advanceOrder === "function") {
      const res = await POS.api.advanceOrder(orderId);
      if (res && res.order) {
        order.status = res.order.status;
        if (res.db) {
          state.orders = res.db.orders;
          state.sales = res.db.sales;
        }
        saveState();
        POS.renderAll();
        showToast(`Pedido ${formatFolio(order.folio)} actualizado en Python: "${ORDER_STATUS_META[order.status].label}".`);
        return;
      }
    }

    order.status = meta.next;
    if (order.status === "Entregado") {
      if (!state.sales.some((s) => s.id === `sale-from-${order.id}`)) {
        state.sales.unshift({ ...structuredClone(order), id: `sale-from-${order.id}`, deliveredAt: new Date().toISOString() });
      }
      showToast(`Pedido ${formatFolio(order.folio)} entregado y registrado en historial.`);
    } else {
      showToast(`Pedido ${formatFolio(order.folio)} pasó a "${ORDER_STATUS_META[order.status].label}".`);
    }
    saveState();
    POS.renderAll();
  }

  function renderHistory() {
    const container = $("history-list");
    const currentStore = state.selectedStore || "LTM";
    const filterByStore = state.storeFilterOnly !== false;
    const toggleHistoryText = $("toggle-history-store-text");
    if (toggleHistoryText) {
      toggleHistoryText.textContent = filterByStore ? `📍 Solo ${currentStore}` : "🌐 Todas las sucursales";
    }

    const baseSales = filterByStore
      ? state.sales.filter((s) => (s.store || "LTM") === currentStore)
      : state.sales;

    if (baseSales.length === 0) {
      const scopeMsg = filterByStore
        ? `Aún no se han registrado ventas en sucursal ${escapeHtml(currentStore)}.`
        : "Aún no se han registrado ventas.";
      container.innerHTML = `<div class="empty-state"><img src="Imagenes/Descarga%20de%20ticket.png" alt="Sin ventas" /><span>${scopeMsg}</span></div>`;
      return;
    }

    container.innerHTML = baseSales
      .map((sale) => {
        const summary = sale.items.map((it) => `${it.qty}x ${it.name} (${it.size})`).join(" · ");
        const folioText = sale.folioCode || (POS.formatStoreFolio ? POS.formatStoreFolio(sale.store || "LTM", sale.folio) : formatFolio(sale.folio));
        const meta = POS.getStoreMeta ? POS.getStoreMeta(sale.store || "LTM") : null;
        return `
          <article class="history-card">
            <div class="history-meta-wrap">
              <span class="icon-frame"><img src="Imagenes/7.%20Terminado.png" alt="Terminado" /></span>
              <div class="history-meta">
                <h3>Ticket #${escapeHtml(folioText)} — ${escapeHtml(sale.customer)}</h3>
                <p>
                  ${escapeHtml(formatDate(sale.createdAt, "medium"))} · 
                  Sucursal: <strong class="order-store-highlight">${escapeHtml(meta ? meta.name : (sale.store || "LTM"))}</strong> · 
                  Atendió: <strong>${escapeHtml(sale.assignee || "Mostrador")}</strong> · 
                  Pago: <strong>${escapeHtml(sale.paymentMethod)}</strong>
                </p>
                <p>${escapeHtml(summary)}</p>
              </div>
            </div>
            <div class="history-right">
              <span class="history-total">${formatMoney(sale.total)}</span>
              <button class="btn-dark btn-sm btn-with-icon" type="button" data-download-sale="${escapeHtml(sale.id)}">
                <img class="btn-icon" src="Imagenes/Descarga%20de%20ticket.png" alt="" />Descargar
              </button>
              <button class="btn-secondary btn-sm" type="button" data-view-sale="${escapeHtml(sale.id)}">Ver / Imprimir</button>
            </div>
          </article>`;
      })
      .join("");
  }

  function downloadReceiptFile(sale) {
    const storeName = sale.store || "LTM";
    const meta = POS.getStoreMeta ? POS.getStoreMeta(storeName) : { name: storeName, address: "", city: "", phone: "", manager: "Encargado" };
    const folioText = sale.folioCode || (POS.formatStoreFolio ? POS.formatStoreFolio(storeName, sale.folio) : formatFolio(sale.folio));

    const lines = [
      "========================================",
      "          LLANTERA HERNANDEZ",
      "   Venta de llantas y servicio automotriz",
      "========================================",
      `Sucursal:  ${meta.name || storeName}`,
      `Direccion: ${meta.address || ""}, ${meta.city || ""}`,
      `Telefono:  ${meta.phone || ""}`,
      `Folio:     #${folioText}`,
      `Fecha:     ${new Date(sale.createdAt).toLocaleString("es-MX")}`,
      `Cliente:   ${sale.customer}`,
      `Atendio:   ${sale.assignee || "Mostrador"}`,
      `Pago:      ${sale.paymentMethod}`,
      "----------------------------------------",
      ...sale.items.map((it) => `${it.qty}x ${it.name} (${it.size})\n    ${formatMoney(it.unitPrice)} c/u -> ${formatMoney(it.lineTotal)}`),
      "----------------------------------------",
      `Subtotal (${sale.totalUnits} ${sale.totalUnits === 1 ? "unidad" : "unidades"}): ${formatMoney(sale.subtotal)}`,
      sale.discountAmount > 0 ? `Descuento (${sale.discountPct}%): -${formatMoney(sale.discountAmount)}` : null,
      `TOTAL: ${formatMoney(sale.total)}`,
      sale.paymentMethod === "Efectivo" ? `Recibido: ${formatMoney(sale.cashReceived)} | Cambio: ${formatMoney(sale.change)}` : null,
      "----------------------------------------",
      `Encargado: ${meta.manager || "Gerencia"}`,
      "========================================",
      "       ¡Gracias por su preferencia!",
    ].filter(Boolean);

    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `Ticket_${storeName}_Folio_${folioText}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Ticket #${folioText} descargado.`);
  }

  function openReceiptModal(sale) {
    state.activeReceiptSale = sale;
    const storeName = sale.store || "LTM";
    const meta = POS.getStoreMeta ? POS.getStoreMeta(storeName) : { name: storeName, address: "", city: "", phone: "", manager: "Encargado" };
    const folioText = sale.folioCode || (POS.formatStoreFolio ? POS.formatStoreFolio(storeName, sale.folio) : formatFolio(sale.folio));

    const rowsHtml = sale.items
      .map(
        (it) => `<tr><td><strong>${escapeHtml(it.name)}</strong><br /><small>${escapeHtml(it.size)} · ${it.qty} x ${formatMoney(it.unitPrice)}</small></td><td>${formatMoney(it.lineTotal)}</td></tr>`
      )
      .join("");

    $("receipt-content").innerHTML = `
      <div class="receipt-head">
        <h4>LLANTERA HERNÁNDEZ</h4>
        <p>Venta de llantas nuevas y servicio automotriz</p>
        <div style="font-size:0.8rem;color:var(--ink-soft);margin-top:0.3rem;">
          <strong>${escapeHtml(meta.name || storeName)}</strong><br />
          ${escapeHtml(meta.address || "")}, ${escapeHtml(meta.city || "")}<br />
          Tel: ${escapeHtml(meta.phone || "")}
        </div>
      </div>
      <div class="receipt-info">
        <div><span>Folio:</span><strong>#${escapeHtml(folioText)}</strong></div>
        <div><span>Sucursal:</span><strong>${escapeHtml(storeName)}</strong></div>
        <div><span>Fecha:</span><span>${escapeHtml(formatDate(sale.createdAt))}</span></div>
        <div><span>Cliente:</span><span>${escapeHtml(sale.customer)}</span></div>
        <div><span>Atendió:</span><span>${escapeHtml(sale.assignee || "Mostrador")}</span></div>
        <div><span>Encargado:</span><span>${escapeHtml(meta.manager || "Gerencia")}</span></div>
        <div><span>Pago:</span><span>${escapeHtml(sale.paymentMethod)}</span></div>
      </div>
      <table class="receipt-items"><thead><tr><th>Descripción</th><th>Importe</th></tr></thead><tbody>${rowsHtml}</tbody></table>
      <div class="receipt-totals">
        <div><span>Subtotal (${sale.totalUnits} ${sale.totalUnits === 1 ? "unidad" : "unidades"})</span><span>${formatMoney(sale.subtotal)}</span></div>
        ${sale.discountAmount > 0 ? `<div><span>Descuento (${sale.discountPct}%)</span><span>-${formatMoney(sale.discountAmount)}</span></div>` : ""}
        <div class="receipt-grand"><span>TOTAL</span><span>${formatMoney(sale.total)}</span></div>
        ${sale.paymentMethod === "Efectivo" ? `<div><span>Efectivo recibido</span><span>${formatMoney(sale.cashReceived)}</span></div><div><span>Cambio</span><span>${formatMoney(sale.change)}</span></div>` : ""}
      </div>
      <p class="receipt-thanks">¡Gracias por su preferencia!</p>`;

    $("receipt-modal").hidden = false;
  }

  function closeReceiptModal() {
    $("receipt-modal").hidden = true;
    state.activeReceiptSale = null;
  }

  function bindOrdersAndHistoryEvents() {
    $("go-pos-order-btn").addEventListener("click", () => POS.switchView("pos"));

    const toggleOrdersBtn = $("toggle-orders-store-btn");
    if (toggleOrdersBtn) {
      toggleOrdersBtn.addEventListener("click", () => {
        state.storeFilterOnly = !state.storeFilterOnly;
        POS.renderAll();
        showToast(state.storeFilterOnly ? `Mostrando solo pedidos de ${state.selectedStore}` : "Mostrando pedidos de todas las sucursales");
      });
    }

    const toggleHistoryBtn = $("toggle-history-store-btn");
    if (toggleHistoryBtn) {
      toggleHistoryBtn.addEventListener("click", () => {
        state.storeFilterOnly = !state.storeFilterOnly;
        POS.renderAll();
        showToast(state.storeFilterOnly ? `Mostrando solo ventas de ${state.selectedStore}` : "Mostrando historial de todas las sucursales");
      });
    }

    $("order-status-tabs").addEventListener("click", (e) => {
      const card = e.target.closest("[data-status]");
      if (!card) return;
      state.orderFilter = card.dataset.status;
      $("order-status-tabs").querySelectorAll(".pipeline-card").forEach((el) => el.classList.toggle("active", el === card));
      renderOrders();
    });

    $("orders-grid").addEventListener("click", (e) => {
      const adv = e.target.closest("[data-advance-order]");
      if (adv) return advanceOrderStatus(adv.dataset.advanceOrder);
      const tkt = e.target.closest("[data-order-ticket]");
      if (tkt) {
        const order = state.orders.find((o) => o.id === tkt.dataset.orderTicket);
        if (order) openReceiptModal(order);
      }
    });

    $("history-list").addEventListener("click", (e) => {
      const viewBtn = e.target.closest("[data-view-sale]");
      if (viewBtn) {
        const sale = state.sales.find((s) => s.id === viewBtn.dataset.viewSale);
        if (sale) openReceiptModal(sale);
        return;
      }
      const dlBtn = e.target.closest("[data-download-sale]");
      if (dlBtn) {
        const sale = state.sales.find((s) => s.id === dlBtn.dataset.downloadSale);
        if (sale) downloadReceiptFile(sale);
      }
    });

    $("clear-history-btn").addEventListener("click", async () => {
      if (state.sales.length === 0 || !window.confirm("¿Seguro que deseas borrar todo el historial de ventas?")) return;
      if (POS.api && typeof POS.api.clearHistory === "function") {
        await POS.api.clearHistory();
      }
      state.sales = [];
      saveState();
      POS.renderAll();
      showToast("Historial eliminado en Python y localmente.");
    });

    $("close-receipt-modal").addEventListener("click", closeReceiptModal);
    $("close-receipt-btn").addEventListener("click", closeReceiptModal);
    $("download-receipt-btn").addEventListener("click", () => state.activeReceiptSale && downloadReceiptFile(state.activeReceiptSale));
    $("print-receipt-btn").addEventListener("click", () => window.print());
    bindBackdropClose($("receipt-modal"), closeReceiptModal);
  }

  POS.renderOrders = renderOrders;
  POS.renderHistory = renderHistory;
  POS.openReceiptModal = openReceiptModal;
  POS.closeReceiptModal = closeReceiptModal;
  POS.bindOrdersAndHistoryEvents = bindOrdersAndHistoryEvents;
})();
