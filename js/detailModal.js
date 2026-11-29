(() => {
  "use strict";

  const POS = (window.POS = window.POS || {});
  const {
    $,
    state,
    STORES,
    escapeHtml,
    formatMoney,
    parseTireSize,
    getStockBadgeInfo,
    getTireById,
    getCartQty,
    getTirePrice,
    getTireStock,
    buildTireGallery,
    showToast,
    bindBackdropClose,
  } = POS;

  function getRecommendedTires(current) {
    const currentRim = parseTireSize(current.size).rim;
    return state.inventory
      .filter((item) => item.id !== current.id)
      .map((item) => ({
        item,
        score:
          (item.category === current.category ? 3 : 0) +
          (parseTireSize(item.size).rim === currentRim ? 2 : 0) +
          (item.stock > 0 ? 1 : 0),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((entry) => entry.item);
  }

  function renderTireDetail() {
    const tire = getTireById(state.activeDetailTireId);
    if (!tire) return closeTireDetailModal();

    const currentStore = state.selectedStore;
    const currentPrice = getTirePrice(tire, currentStore);
    const storeStock = getTireStock(tire, currentStore);
    const gallery = buildTireGallery(tire);
    const safeIdx = Math.min(state.detailPhotoIndex, gallery.length - 1);
    const activePhoto = gallery[safeIdx];
    const dims = parseTireSize(tire.size);
    const badge = getStockBadgeInfo(storeStock);
    const inCart = getCartQty(tire.id);
    const maxAddable = Math.max(0, storeStock - inCart);

    state.detailQty = maxAddable === 0 ? 0 : Math.min(maxAddable, Math.max(1, state.detailQty));
    $("detail-breadcrumb").textContent = `Catálogo > ${tire.category} > ${tire.brand} ${tire.model} (${tire.size})`;

    const thumbsHtml = gallery
      .map(
        (photo, idx) => `
        <button class="detail-thumb-btn ${idx === safeIdx ? "active" : ""}" type="button" data-detail-thumb="${idx}" aria-label="${escapeHtml(photo.caption)}">
          <img src="${photo.src}" alt="${escapeHtml(photo.caption)}" />
        </button>`
      )
      .join("");

    const relatedHtml = getRecommendedTires(tire)
      .map((rel) => {
        const relStock = getTireStock(rel, currentStore);
        const relBadge = getStockBadgeInfo(relStock);
        const relPrice = getTirePrice(rel, currentStore);
        return `
          <button class="related-card" type="button" data-related-tire="${escapeHtml(rel.id)}">
            <div>
              <div class="related-thumb"><img src="${buildTireGallery(rel)[0].src}" alt="${escapeHtml(rel.model)}" /></div>
              <span class="tire-brand" style="display:block;margin-top:0.5rem;">${escapeHtml(rel.brand)}</span>
              <strong style="display:block;font-size:0.95rem;">${escapeHtml(rel.model)}</strong>
              <span class="tire-size-badge">${escapeHtml(rel.size)}</span>
            </div>
            <div style="margin-top:0.45rem;">
              <div class="related-price">${formatMoney(relPrice)}</div>
              <span class="stock-badge ${relBadge.className}" style="display:inline-block;margin-top:0.25rem;">${relBadge.label}</span>
            </div>
          </button>`;
      })
      .join("");

    const storeRowsHtml = STORES.map((s) => {
      const p = getTirePrice(tire, s);
      const isSelected = s === currentStore;
      return `
        <tr class="${isSelected ? "active-store-row" : ""}">
          <td>
            <strong>${escapeHtml(s)}</strong>
            ${isSelected ? '<span class="active-store-pill">Activa</span>' : ""}
          </td>
          <td class="text-right"><strong>${formatMoney(p)}</strong></td>
          <td class="text-right">
            ${
              isSelected
                ? '<span class="cart-item-meta">Seleccionada</span>'
                : `<button class="btn-ghost btn-xs" type="button" data-switch-detail-store="${escapeHtml(s)}">Elegir</button>`
            }
          </td>
        </tr>`;
    }).join("");

    $("tire-detail-body").innerHTML = `
      <div class="detail-main-grid">
        <div class="detail-gallery">
          <div class="detail-thumbs">${thumbsHtml}</div>
          <div class="detail-stage">
            <img src="${activePhoto.src}" alt="${escapeHtml(tire.brand)} ${escapeHtml(tire.model)}" />
            <span class="detail-stage-caption">${escapeHtml(activePhoto.caption)}</span>
          </div>
        </div>

        <div class="detail-buy-box">
          <div class="detail-top-tags">
            <span class="detail-condition">Llanta nueva · ${escapeHtml(tire.category)}</span>
            <span class="detail-store-badge">Tienda: <strong>${escapeHtml(currentStore)}</strong></span>
          </div>
          <h2 id="detail-title" class="detail-title">${escapeHtml(tire.brand)} ${escapeHtml(tire.model)} — ${escapeHtml(tire.size)}</h2>
          <div class="detail-price-wrap">
            <span class="detail-price">${formatMoney(currentPrice)}</span>
            <span class="detail-pack-price">Juego de 4 llantas: ${formatMoney(currentPrice * 4)}</span>
          </div>
          <div class="price-stock-row">
            <span class="stock-badge ${badge.className}">${badge.label}</span>
            ${inCart > 0 ? `<span class="cart-item-meta">Ya tienes <strong>${inCart}</strong> en el ticket</span>` : ""}
          </div>
          <div class="detail-qty-row">
            <div>
              <strong style="font-size:0.9rem;">Cantidad</strong>
              <div class="cart-item-meta">Máx. ${maxAddable} disponibles para agregar</div>
            </div>
            <div class="qty-stepper">
              <button type="button" data-detail-step="-1" ${state.detailQty <= 1 ? "disabled" : ""}>−</button>
              <span>${state.detailQty}</span>
              <button type="button" data-detail-step="1" ${state.detailQty >= maxAddable ? "disabled" : ""}>+</button>
            </div>
          </div>
          <div class="detail-quick-qty">
            ${[
              [1, "1 llanta"],
              [2, "Par (2)"],
              [4, "Juego completo (4)"],
            ]
              .map(
                ([qty, label]) =>
                  `<button class="chip ${state.detailQty === qty ? "active" : ""}" type="button" data-detail-set-qty="${qty}" ${maxAddable < qty ? "disabled" : ""}>${label}</button>`
              )
              .join("")}
          </div>
          <div class="checkout-actions">
            <button class="btn-primary btn-checkout" type="button" id="detail-buy-now-btn" ${maxAddable <= 0 ? "disabled" : ""}>
              ${maxAddable <= 0 ? "Sin existencias disponibles" : `Comprar ahora (${state.detailQty})`}
            </button>
            <button class="btn-dark btn-checkout-secondary" type="button" id="detail-add-ticket-btn" ${maxAddable <= 0 ? "disabled" : ""}>
              Agregar al ticket
            </button>
          </div>
          <ul class="detail-benefits">
            <li>Montaje, válvula y balanceo disponibles en Llantera Hernández.</li>
            <li>Entrega inmediata en mostrador o asignación a pedido pendiente.</li>
            <li>Garantía contra defectos de fabricación.</li>
          </ul>
        </div>
      </div>

      <div class="detail-specs-section">
        <div>
          <h4>Precios en las 9 Sucursales</h4>
          <p class="cart-item-meta" style="margin-bottom:0.75rem;">Cada sucursal cuenta con su propia lista de precios:</p>
          <div class="detail-stores-table-wrap">
            <table class="specs-table">
              <thead>
                <tr>
                  <th>Sucursal</th>
                  <th class="text-right">Precio Unitario</th>
                  <th class="text-right">Acción</th>
                </tr>
              </thead>
              <tbody>${storeRowsHtml}</tbody>
            </table>
          </div>

          <h4 style="margin-top:1.5rem;">Descripción del producto</h4>
          <p style="margin:0;color:var(--ink-muted);font-size:0.94rem;line-height:1.6;">${escapeHtml(tire.description)}</p>
        </div>
        <div>
          <h4>Características principales</h4>
          <table class="specs-table"><tbody>
            <tr><th>Marca</th><td>${escapeHtml(tire.brand)}</td></tr>
            <tr><th>Modelo</th><td>${escapeHtml(tire.model)}</td></tr>
            <tr><th>Medida</th><td><strong>${escapeHtml(tire.size)}</strong></td></tr>
            <tr><th>Ancho de sección</th><td>${escapeHtml(dims.width)}</td></tr>
            <tr><th>Perfil / Serie</th><td>${escapeHtml(dims.profile)}</td></tr>
            <tr><th>Diámetro de rin</th><td>${escapeHtml(dims.rim)}</td></tr>
            <tr><th>Categoría / Uso</th><td>${escapeHtml(tire.category)}</td></tr>
            <tr><th>Índice / Construcción</th><td>${escapeHtml(tire.specs || "Radial Tubeless (Sin cámara)")}</td></tr>
            <tr><th>Stock en sucursal activa (${escapeHtml(currentStore)})</th><td><strong style="color:var(--accent-red);">${storeStock} unidades</strong></td></tr>
            <tr><th>Stock total en cadena (9 tiendas)</th><td>${tire.stock || 0} unidades</td></tr>
          </tbody></table>
        </div>
      </div>

      <div class="related-section">
        <div class="related-header">
          <h4>Opciones que te podrían interesar</h4>
          <span>Basado en tipo de vehículo y medida similar</span>
        </div>
        <div class="related-grid">${relatedHtml}</div>
      </div>`;
  }

  function openTireDetailModal(tireId) {
    const tire = getTireById(tireId);
    if (!tire) return;
    state.activeDetailTireId = tire.id;
    state.detailPhotoIndex = 0;
    const storeStock = getTireStock(tire, state.selectedStore);
    state.detailQty = storeStock - getCartQty(tire.id) > 0 ? 1 : 0;
    renderTireDetail();
    $("tire-detail-modal").hidden = false;
    $("tire-detail-body").scrollTop = 0;
  }

  function closeTireDetailModal() {
    $("tire-detail-modal").hidden = true;
    state.activeDetailTireId = null;
  }

  function bindDetailModalEvents() {
    $("close-detail-modal").addEventListener("click", closeTireDetailModal);
    bindBackdropClose($("tire-detail-modal"), closeTireDetailModal);

    $("tire-detail-body").addEventListener("click", (e) => {
      const thumb = e.target.closest("[data-detail-thumb]");
      if (thumb) {
        state.detailPhotoIndex = Number(thumb.dataset.detailThumb);
        return renderTireDetail();
      }
      const step = e.target.closest("[data-detail-step]");
      if (step) {
        state.detailQty += Number(step.dataset.detailStep);
        return renderTireDetail();
      }
      const quick = e.target.closest("[data-detail-set-qty]");
      if (quick) {
        state.detailQty = Number(quick.dataset.detailSetQty);
        return renderTireDetail();
      }
      const switchStoreBtn = e.target.closest("[data-switch-detail-store]");
      if (switchStoreBtn) {
        POS.setStore(switchStoreBtn.dataset.switchDetailStore);
        return renderTireDetail();
      }
      if (e.target.closest("#detail-add-ticket-btn") && state.activeDetailTireId && state.detailQty > 0) {
        POS.addToCart(state.activeDetailTireId, state.detailQty);
        showToast(`Agregadas ${state.detailQty} unidad(es) al ticket.`);
        return renderTireDetail();
      }
      if (e.target.closest("#detail-buy-now-btn") && state.activeDetailTireId && state.detailQty > 0) {
        POS.addToCart(state.activeDetailTireId, state.detailQty);
        closeTireDetailModal();
        showToast("Llantas listas en el ticket para cobrar.");
        return $("checkout-btn").scrollIntoView({ behavior: "smooth", block: "center" });
      }
      const related = e.target.closest("[data-related-tire]");
      if (related) openTireDetailModal(related.dataset.relatedTire);
    });
  }

  POS.renderTireDetail = renderTireDetail;
  POS.openTireDetailModal = openTireDetailModal;
  POS.closeTireDetailModal = closeTireDetailModal;
  POS.bindDetailModalEvents = bindDetailModalEvents;
})();
