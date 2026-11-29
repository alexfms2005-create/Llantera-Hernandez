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
    const countBy = (status) => state.orders.filter((o) => o.status === status).length;
    $("count-order-all").textContent = String(state.orders.length);
    $("count-order-pending").textContent = String(countBy("Pendiente"));
    $("count-order-loading").textContent = String(countBy("Cargando"));
    $("count-order-waiting").textContent = String(countBy("Espera de entregar"));
    $("count-order-delivered").textContent = String(countBy("Entregado"));

    const list = state.orderFilter === "Todos" ? state.orders : state.orders.filter((o) => o.status === state.orderFilter);
    const grid = $("orders-grid");

    if (list.length === 0) {
      const icon = ORDER_STATUS_META[state.orderFilter]?.icon || "Imagenes/Pendientes.png";
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><img src="${icon}" alt="Sin pedidos" /><span>No hay pedidos en esta etapa.</span></div>`;
      return;
    }

    grid.innerHTML = list
      .map((order) => {
        const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.Pendiente;
        const itemsHtml = order.items
          .map((it) => `<div><strong>${it.qty}x</strong> ${escapeHtml(it.name)} (${escapeHtml(it.size)}) — ${formatMoney(it.lineTotal)}</div>`)
          .join("");

        return `
          <article class="order-card ${order.status === "Entregado" ? "status-delivered" : ""}">
            <div>
              <div class="order-card-head">
                <div>
                  <strong>Pedido ${formatFolio(order.folio)}</strong>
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
    if (state.sales.length === 0) {
      container.innerHTML = `<div class="empty-state"><img src="Imagenes/Descarga%20de%20ticket.png" alt="Sin ventas" /><span>Aún no se han registrado ventas.</span></div>`;
      return;
    }

    container.innerHTML = state.sales
      .map((sale) => {
        const summary = sale.items.map((it) => `${it.qty}x ${it.name} (${it.size})`).join(" · ");
        return `
          <article class="history-card">
            <div class="history-meta-wrap">
              <span class="icon-frame"><img src="Imagenes/7.%20Terminado.png" alt="Terminado" /></span>
              <div class="history-meta">
                <h3>Ticket ${formatFolio(sale.folio)} — ${escapeHtml(sale.customer)}</h3>
                <p>
                  ${escapeHtml(formatDate(sale.createdAt, "medium"))} · 
                  Sucursal: <strong class="order-store-highlight">${escapeHtml(sale.store || "LTM")}</strong> · 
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
    const lines = [
      "========================================",
      "          LLANTERA HERNANDEZ",
      "   Venta de llantas y servicio automotriz",
      "========================================",
      `Sucursal: ${sale.store || "LTM"}`,
      `Folio:    ${formatFolio(sale.folio)}`,
      `Fecha:    ${new Date(sale.createdAt).toLocaleString("es-MX")}`,
      `Cliente:  ${sale.customer}`,
      `Atendio:  ${sale.assignee || "Mostrador"}`,
      `Pago:     ${sale.paymentMethod}`,
      "----------------------------------------",
      ...sale.items.map((it) => `${it.qty}x ${it.name} (${it.size})\n    ${formatMoney(it.unitPrice)} c/u -> ${formatMoney(it.lineTotal)}`),
      "----------------------------------------",
      `Subtotal (${sale.totalUnits} ${sale.totalUnits === 1 ? "unidad" : "unidades"}): ${formatMoney(sale.subtotal)}`,
      sale.discountAmount > 0 ? `Descuento (${sale.discountPct}%): -${formatMoney(sale.discountAmount)}` : null,
      `TOTAL: ${formatMoney(sale.total)}`,
      sale.paymentMethod === "Efectivo" ? `Recibido: ${formatMoney(sale.cashReceived)} | Cambio: ${formatMoney(sale.change)}` : null,
      "========================================",
      "       ¡Gracias por su preferencia!",
    ].filter(Boolean);

    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `Ticket_Llantera_Hernandez_${String(sale.folio).padStart(4, "0")}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Ticket ${formatFolio(sale.folio)} descargado.`);
  }

  function openReceiptModal(sale) {
    state.activeReceiptSale = sale;
    const rowsHtml = sale.items
      .map(
        (it) => `<tr><td><strong>${escapeHtml(it.name)}</strong><br /><small>${escapeHtml(it.size)} · ${it.qty} x ${formatMoney(it.unitPrice)}</small></td><td>${formatMoney(it.lineTotal)}</td></tr>`
      )
      .join("");

    $("receipt-content").innerHTML = `
      <div class="receipt-head">
        <h4>LLANTERA HERNÁNDEZ</h4>
        <p>Venta de llantas nuevas y servicio automotriz</p>
      </div>
      <div class="receipt-info">
        <div><span>Sucursal:</span><strong>${escapeHtml(sale.store || "LTM")}</strong></div>
        <div><span>Folio:</span><strong>${formatFolio(sale.folio)}</strong></div>
        <div><span>Fecha:</span><span>${escapeHtml(formatDate(sale.createdAt))}</span></div>
        <div><span>Cliente:</span><span>${escapeHtml(sale.customer)}</span></div>
        <div><span>Atendió:</span><span>${escapeHtml(sale.assignee || "Mostrador")}</span></div>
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
