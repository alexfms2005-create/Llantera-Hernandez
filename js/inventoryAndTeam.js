(() => {
  "use strict";

  const POS = (window.POS = window.POS || {});
  const {
    $,
    state,
    STORES,
    saveState,
    escapeHtml,
    formatMoney,
    formatDate,
    getTireById,
    getMemberById,
    getStockBadgeInfo,
    getTirePrice,
    getTireStock,
    createDefaultPricesByStore,
    createDefaultStockByStore,
    showToast,
    bindBackdropClose,
  } = POS;

  function renderInventory() {
    const currentStore = state.selectedStore || STORES[0];
    const totalUnitsInStore = state.inventory.reduce((acc, t) => acc + (getTireStock(t, currentStore) || 0), 0);
    const lowStock = state.inventory.filter((t) => {
      const s = getTireStock(t, currentStore);
      return s > 0 && s <= 4;
    }).length;
    const outStock = state.inventory.filter((t) => getTireStock(t, currentStore) <= 0).length;
    const value = state.inventory.reduce((acc, t) => acc + getTirePrice(t, currentStore) * (getTireStock(t, currentStore) || 0), 0);

    $("inventory-summary").innerHTML = `
      <div class="summary-card"><span>Modelos registrados</span><strong>${state.inventory.length}</strong></div>
      <div class="summary-card"><span>Unidades en ${escapeHtml(currentStore)}</span><strong>${totalUnitsInStore} unidades</strong></div>
      <div class="summary-card"><span>Stock bajo en ${escapeHtml(currentStore)} (≤ 4)</span><strong>${lowStock}</strong></div>
      <div class="summary-card"><span>Agotadas en ${escapeHtml(currentStore)}</span><strong>${outStock}</strong></div>
      <div class="summary-card"><span>Valor inventario en ${escapeHtml(currentStore)} (MXN)</span><strong>${formatMoney(value)}</strong></div>`;

    // Actualizar encabezado de la tabla con la tienda activa
    const priceHeader = $("inventory-price-th") || document.querySelector("th.price-col-header");
    if (priceHeader) {
      priceHeader.textContent = `Precio (${currentStore})`;
    }

    const tbody = $("inventory-tbody");
    if (state.inventory.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center" style="padding:2rem;color:var(--ink-soft);">No hay llantas registradas.</td></tr>`;
      return;
    }

    tbody.innerHTML = state.inventory
      .map((tire) => {
        const storeStock = getTireStock(tire, currentStore);
        const badge = getStockBadgeInfo(storeStock);
        const storePrice = getTirePrice(tire, currentStore);
        return `
          <tr>
            <td><strong>${escapeHtml(tire.brand)}</strong><br /><span>${escapeHtml(tire.model)}</span></td>
            <td><span class="tire-size-badge" style="margin:0;">${escapeHtml(tire.size)}</span></td>
            <td>${escapeHtml(tire.category)}</td>
            <td class="desc-cell">${escapeHtml(tire.description)}</td>
            <td class="text-right">
              <strong>${formatMoney(storePrice)}</strong>
              <div class="cart-item-meta" style="font-size:0.75rem;">Base: ${formatMoney(tire.price)}</div>
            </td>
            <td class="text-center">
              <span class="stock-badge ${badge.className}">${badge.label}</span>
              <div class="cart-item-meta" style="font-size:0.75rem;margin-top:0.2rem;">Cadena: ${tire.stock || 0} uds</div>
            </td>
            <td class="text-right">
              <div class="table-actions">
                <button class="btn-secondary btn-sm btn-with-icon" type="button" data-edit-tire="${escapeHtml(tire.id)}">
                  <img class="btn-icon" src="Imagenes/Editar%20datos%20de%20u.png" alt="" />Editar
                </button>
                <button class="btn-danger-sm" type="button" data-delete-tire="${escapeHtml(tire.id)}">Eliminar</button>
              </div>
            </td>
          </tr>`;
      })
      .join("");
  }

  function renderShipments() {
    const currentStore = state.selectedStore || STORES[0];
    const tireSelect = $("shipment-tire");
    const labelEl = $("shipment-selected-tire-label");
    const stockEl = $("shipment-selected-tire-stock");
    const optionsList = $("custom-tire-options-list");
    const countEl = $("custom-tire-menu-count");

    if (countEl) {
      countEl.textContent = `CATÁLOGO (${state.inventory.length} LLANTAS)`;
    }

    if (tireSelect) {
      tireSelect.innerHTML = state.inventory
        .map((t) => {
          const storeStock = getTireStock(t, currentStore);
          const unitWord = storeStock === 1 ? "unidad" : "unidades";
          return `<option value="${escapeHtml(t.id)}">${escapeHtml(t.brand)} ${escapeHtml(t.model)} (${escapeHtml(t.size)}) — ${storeStock} ${unitWord} en ${escapeHtml(currentStore)}</option>`;
        })
        .join("");

      if (!tireSelect.value && state.inventory.length > 0) {
        tireSelect.value = state.inventory[0].id;
      }
    }

    const currentSelectedId = tireSelect ? tireSelect.value : (state.inventory[0] ? state.inventory[0].id : null);
    const currentTire = state.inventory.find((t) => t.id === currentSelectedId) || state.inventory[0];

    if (currentTire) {
      const storeStock = getTireStock(currentTire, currentStore);
      const unitWord = storeStock === 1 ? "unidad" : "unidades";
      if (labelEl) {
        labelEl.textContent = `${currentTire.brand} ${currentTire.model} (${currentTire.size})`;
      }
      if (stockEl) {
        stockEl.textContent = `${storeStock} ${unitWord}`;
      }
    } else {
      if (labelEl) labelEl.textContent = "Sin llantas en catálogo";
      if (stockEl) stockEl.textContent = "0 unidades";
    }

    if (optionsList) {
      optionsList.innerHTML = state.inventory
        .map((t) => {
          const isSelected = t.id === currentSelectedId;
          const storeStock = getTireStock(t, currentStore);
          const unitWord = storeStock === 1 ? "unidad" : "unidades";
          return `
            <button type="button" class="custom-tire-item ${isSelected ? "active" : ""}" data-choose-tire="${escapeHtml(t.id)}">
              <span class="tire-item-left">
                <span class="store-dot ${isSelected ? "active" : ""}"></span>
                <strong class="tire-item-name">${escapeHtml(t.brand)} ${escapeHtml(t.model)}</strong>
                <span class="tire-item-size-tag">${escapeHtml(t.size)}</span>
              </span>
              <span class="tire-item-right">
                <span class="tire-item-stock-pill">${storeStock} ${unitWord}</span>
                ${isSelected ? '<span class="store-active-pill">ACTIVA</span>' : '<span class="store-select-hint">Elegir</span>'}
              </span>
            </button>`;
        })
        .join("");
    }

    const storeSelect = $("shipment-store");
    if (storeSelect) {
      storeSelect.innerHTML = STORES.map((s) => `<option value="${escapeHtml(s)}" ${s === currentStore ? "selected" : ""}>${escapeHtml(s)}</option>`).join("");
    }

    const list = $("shipments-list");
    if (state.shipments.length === 0) {
      list.innerHTML = `<div class="empty-state"><img src="Imagenes/Cargamento%20shadow.png" alt="Sin cargamentos" /><span>No hay cargamentos registrados todavía.</span></div>`;
      return;
    }

    list.innerHTML = state.shipments
      .map(
        (sh) => `
        <div class="shipment-item">
          <div class="shipment-item-left">
            <span class="icon-frame"><img src="Imagenes/Cargamento.png" alt="" /></span>
            <div>
              <strong>${escapeHtml(sh.tireLabel)}</strong>
              <div class="cart-item-meta">${escapeHtml(sh.store ? `Destino: ${sh.store}` : "Sucursal: LTM")} · ${escapeHtml(sh.supplier)} · ${escapeHtml(formatDate(sh.createdAt))}</div>
              ${sh.notes ? `<div class="cart-item-meta">${escapeHtml(sh.notes)}</div>` : ""}
            </div>
          </div>
          <span class="stock-badge stock-low">+${sh.qty} ${sh.qty === 1 ? "unidad" : "unidades"}</span>
        </div>`
      )
      .join("");
  }

  function renderTeam() {
    const grid = $("team-grid");
    const currentStore = state.selectedStore || "LTM";
    const filterByStore = state.storeFilterOnly !== false;
    const toggleTeamText = $("toggle-team-store-text");
    if (toggleTeamText) {
      toggleTeamText.textContent = filterByStore ? `📍 Solo ${currentStore}` : "🌐 Todas las sucursales";
    }

    const baseTeam = filterByStore
      ? state.team.filter((m) => !m.store || m.store === currentStore || m.store === "Todas")
      : state.team;

    if (baseTeam.length === 0) {
      const scopeMsg = filterByStore
        ? `No hay integrantes asignados a la sucursal ${escapeHtml(currentStore)}.`
        : "Agrega integrantes del equipo.";
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><img src="Imagenes/Equipo%20de%20trabajo.png" alt="Equipo vacío" /><span>${scopeMsg}</span></div>`;
      return;
    }

    grid.innerHTML = baseTeam
      .map(
        (m) => {
          const mStore = m.store || "LTM";
          const sTheme = POS.getStoreTheme ? POS.getStoreTheme(mStore) : { slug: "ltm", tag: "Sucursal" };
          return `
          <article class="team-card">
            <div>
              <div class="team-card-head">
                <div>
                  <h3>${escapeHtml(m.name)}</h3>
                  <span class="team-role">${escapeHtml(m.role)}</span>
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:0.3rem;">
                  <span class="stock-badge ${m.active ? "stock-ok" : "stock-zero"}">${m.active ? "Activo" : "Inactivo"}</span>
                  <span class="tire-store-tag" data-store-theme="${sTheme.slug}">Tienda: <strong>${escapeHtml(mStore)}</strong></span>
                </div>
              </div>
              <div class="team-meta" style="margin-top:0.7rem;">
                <span>Tel: <strong>${escapeHtml(m.phone)}</strong></span>
                <span>Turno: <strong>${escapeHtml(m.shift)}</strong></span>
              </div>
            </div>
            <div class="team-actions">
              <button class="btn-secondary btn-sm btn-with-icon" type="button" data-edit-member="${escapeHtml(m.id)}">
                <img class="btn-icon" src="Imagenes/Editar%20datos%20de%20u.png" alt="" />Editar datos
              </button>
              <button class="btn-danger-sm" type="button" data-delete-member="${escapeHtml(m.id)}">Eliminar</button>
            </div>
          </article>`;
        }
      )
      .join("");
  }

  function renderStorePriceInputs(pricesByStore = {}) {
    const container = $("tire-store-prices-inputs");
    if (!container) return;

    container.innerHTML = STORES.map((s) => {
      const val = pricesByStore[s] != null ? pricesByStore[s] : "";
      const sTheme = POS.getStoreTheme ? POS.getStoreTheme(s) : { slug: "ltm" };
      return `
        <div class="store-price-field" data-store-theme="${sTheme.slug}">
          <label for="store-price-${escapeHtml(s)}">${escapeHtml(s)}</label>
          <div class="input-with-symbol">
            <span>$</span>
            <input
              id="store-price-${escapeHtml(s)}"
              data-store-input="${escapeHtml(s)}"
              type="number"
              min="1"
              step="0.01"
              placeholder="0.00"
              value="${val}"
            />
          </div>
        </div>`;
    }).join("");
  }

  function renderStoreStockInputs(stockByStore = {}) {
    const container = $("tire-store-stock-inputs");
    if (!container) return;

    container.innerHTML = STORES.map((s) => {
      const val = stockByStore[s] != null ? stockByStore[s] : "";
      const sTheme = POS.getStoreTheme ? POS.getStoreTheme(s) : { slug: "ltm" };
      return `
        <div class="store-price-field" data-store-theme="${sTheme.slug}">
          <label for="store-stock-${escapeHtml(s)}">${escapeHtml(s)}</label>
          <div class="input-with-symbol">
            <span style="font-size:0.75rem;color:var(--store-accent-light, #a1a1aa);">uds</span>
            <input
              id="store-stock-${escapeHtml(s)}"
              data-store-stock-input="${escapeHtml(s)}"
              type="number"
              min="0"
              step="1"
              placeholder="0"
              value="${val}"
            />
          </div>
        </div>`;
    }).join("");
  }

  function openTireModal(tireId = null) {
    const currentStore = state.selectedStore || STORES[0];
    const priceLabel = $("tire-price-label");
    const stockLabel = $("tire-stock-label");
    if (priceLabel) priceLabel.innerHTML = `Precio en <strong>${escapeHtml(currentStore)}</strong> (MXN $) *`;
    if (stockLabel) stockLabel.innerHTML = `Unidades disponibles en <strong>${escapeHtml(currentStore)}</strong> *`;

    const multiPanel = $("all-stores-config-panel");
    const toggleBtnText = $("toggle-all-stores-fields-text");
    if (multiPanel) multiPanel.hidden = true;
    if (toggleBtnText) toggleBtnText.textContent = "⚙️ Configurar precios y existencias en las demás sucursales";

    if (tireId) {
      const tire = getTireById(tireId);
      if (!tire) return;
      $("tire-modal-title").textContent = "Editar Llanta";
      $("tire-id").value = tire.id;
      $("tire-brand").value = tire.brand;
      $("tire-model").value = tire.model;
      $("tire-size").value = tire.size;
      $("tire-category").value = tire.category;
      $("tire-price").value = getTirePrice(tire, currentStore);
      $("tire-stock").value = getTireStock(tire, currentStore);
      $("tire-specs").value = tire.specs || "";
      $("tire-photo").value = tire.photo || "";
      $("tire-description").value = tire.description;
      renderStorePriceInputs(tire.pricesByStore || createDefaultPricesByStore(tire.price));
      renderStoreStockInputs(tire.stockByStore || createDefaultStockByStore(tire.stock));
    } else {
      $("tire-modal-title").textContent = "Agregar Nueva Llanta";
      $("tire-form").reset();
      $("tire-id").value = "";
      $("tire-stock").value = "0";
      renderStorePriceInputs({});
      renderStoreStockInputs({});
    }
    $("tire-modal").hidden = false;
    $("tire-brand").focus();
  }

  const closeTireModal = () => {
    $("tire-modal").hidden = true;
  };

  async function handleTireSubmit(e) {
    e.preventDefault();
    const id = $("tire-id").value.trim();
    const currentStore = state.selectedStore || STORES[0];
    const storePrice = Number($("tire-price").value);
    const storeStock = Number.parseInt($("tire-stock").value, 10);

    const existingTire = id ? getTireById(id) : null;

    // Recolectar o inicializar precios por tienda
    let pricesByStore = existingTire && existingTire.pricesByStore
      ? { ...existingTire.pricesByStore }
      : createDefaultPricesByStore(storePrice);

    // Recolectar o inicializar existencias por tienda
    let stockByStore = existingTire && existingTire.stockByStore
      ? { ...existingTire.stockByStore }
      : createDefaultStockByStore(0);

    // Si el panel de todas las tiendas estuvo abierto y se editaron inputs individuales:
    const panel = $("all-stores-config-panel");
    if (panel && !panel.hidden) {
      STORES.forEach((s) => {
        const input = document.querySelector(`[data-store-input="${s}"]`);
        const val = input ? Number(input.value) : NaN;
        if (!Number.isNaN(val) && val > 0) pricesByStore[s] = val;

        const sInput = document.querySelector(`[data-store-stock-input="${s}"]`);
        const sVal = sInput ? Number.parseInt(sInput.value, 10) : NaN;
        if (!Number.isNaN(sVal) && sVal >= 0) stockByStore[s] = sVal;
      });
    }

    // La sucursal activa siempre toma el valor exacto de los campos principales
    pricesByStore[currentStore] = storePrice;
    stockByStore[currentStore] = storeStock;

    // Calcular el stock total sumando todas las tiendas
    const totalCalculatedStock = Object.values(stockByStore).reduce((a, b) => a + Number(b), 0);
    const basePrice = pricesByStore[currentStore] || storePrice;

    const data = {
      brand: $("tire-brand").value.trim(),
      model: $("tire-model").value.trim(),
      size: $("tire-size").value.trim(),
      category: $("tire-category").value,
      price: basePrice,
      pricesByStore,
      stock: totalCalculatedStock,
      stockByStore,
      specs: $("tire-specs").value.trim(),
      photo: $("tire-photo").value.trim(),
      description: $("tire-description").value.trim(),
    };

    if (!data.brand || !data.model || !data.size || !data.description || Number.isNaN(data.price) || data.price <= 0 || Number.isNaN(storeStock) || storeStock < 0) {
      return showToast("Completa todos los campos con valores válidos.");
    }

    if (id) {
      if (POS.api && typeof POS.api.updateTire === "function") {
        await POS.api.updateTire(id, data);
      }
      const tire = getTireById(id);
      if (tire) Object.assign(tire, data);
      state.cart = state.cart
        .map((c) => {
          const currentStoreStock = getTireStock(tire, state.selectedStore);
          return (c.tireId === id && c.qty > currentStoreStock ? { ...c, qty: currentStoreStock } : c);
        })
        .filter((c) => c.qty > 0);
      showToast(`Llanta ${data.brand} ${data.model} guardada en Python.`);
    } else {
      if (POS.api && typeof POS.api.addTire === "function") {
        const res = await POS.api.addTire(data);
        if (res && res.tire) {
          state.inventory.unshift(res.tire);
        } else {
          state.inventory.unshift({ id: `tire-${Date.now()}`, ...data });
        }
      } else {
        state.inventory.unshift({ id: `tire-${Date.now()}`, ...data });
      }
      showToast(`Llanta ${data.brand} ${data.model} agregada en Python.`);
    }

    saveState();
    closeTireModal();
    POS.renderAll();
  }

  function openMemberModal(memberId = null) {
    const storeSelect = $("member-store");
    if (storeSelect) {
      storeSelect.innerHTML = [
        ...STORES.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`),
        `<option value="Todas">Todas (General)</option>`,
      ].join("");
    }

    if (memberId) {
      const m = getMemberById(memberId);
      if (!m) return;
      $("member-modal-title").textContent = "Editar Datos de Integrante";
      $("member-id").value = m.id;
      $("member-name").value = m.name;
      $("member-role").value = m.role;
      if (storeSelect) storeSelect.value = m.store || state.selectedStore;
      $("member-phone").value = m.phone;
      $("member-shift").value = m.shift;
      $("member-active").checked = Boolean(m.active);
    } else {
      $("member-modal-title").textContent = "Agregar Integrante al Equipo";
      $("member-form").reset();
      $("member-id").value = "";
      if (storeSelect) storeSelect.value = state.selectedStore;
      $("member-active").checked = true;
    }
    $("member-modal").hidden = false;
    $("member-name").focus();
  }

  const closeMemberModal = () => {
    $("member-modal").hidden = true;
  };

  async function handleMemberSubmit(e) {
    e.preventDefault();
    const id = $("member-id").value.trim();
    const storeVal = $("member-store") ? $("member-store").value : (state.selectedStore || "LTM");
    const data = {
      name: $("member-name").value.trim(),
      role: $("member-role").value,
      store: storeVal,
      phone: $("member-phone").value.trim(),
      shift: $("member-shift").value,
      active: $("member-active").checked,
    };

    if (!data.name || !data.phone) return showToast("Completa el nombre y teléfono del integrante.");

    if (id) {
      if (POS.api && typeof POS.api.updateTeamMember === "function") {
        await POS.api.updateTeamMember(id, data);
      }
      const m = getMemberById(id);
      if (m) Object.assign(m, data);
      showToast(`Datos de ${data.name} actualizados en Python.`);
    } else {
      if (POS.api && typeof POS.api.addTeamMember === "function") {
        const res = await POS.api.addTeamMember(data);
        if (res && res.member) state.team.push(res.member);
        else state.team.push({ id: `emp-${Date.now()}`, ...data });
      } else {
        state.team.push({ id: `emp-${Date.now()}`, ...data });
      }
      showToast(`Integrante ${data.name} guardado en Python.`);
    }

    saveState();
    closeMemberModal();
    POS.renderAll();
  }

  async function handleShipmentSubmit(e) {
    e.preventDefault();
    const tireId = $("shipment-tire").value;
    const qty = Number.parseInt($("shipment-qty").value, 10);
    const supplier = $("shipment-supplier").value.trim() || "Proveedor General";
    const notes = $("shipment-notes").value.trim();
    const targetStore = $("shipment-store") ? $("shipment-store").value : (state.selectedStore || STORES[0]);

    if (!tireId || Number.isNaN(qty) || qty <= 0) {
      return showToast("Selecciona una llanta e ingresa una cantidad mayor a cero.");
    }

    const tire = getTireById(tireId);
    if (!tire) return;

    if (POS.api && typeof POS.api.addShipment === "function") {
      const res = await POS.api.addShipment({ tireId, qty, supplier, notes, store: targetStore });
      if (res && res.db) {
        state.inventory = res.db.inventory;
        state.shipments = res.db.shipments;
        saveState();
        $("shipment-form").reset();
        showToast(`Cargamento registrado en Python (+${qty} ${qty === 1 ? "unidad" : "unidades"} en ${targetStore}).`);
        return POS.renderAll();
      }
    }

    if (!tire.stockByStore || typeof tire.stockByStore !== "object") {
      tire.stockByStore = createDefaultStockByStore(tire.stock || 0);
    }
    tire.stockByStore[targetStore] = (tire.stockByStore[targetStore] || 0) + qty;
    tire.stock = Object.values(tire.stockByStore).reduce((a, b) => a + Number(b), 0);

    state.shipments.unshift({
      id: `ship-${Date.now()}`,
      tireId: tire.id,
      tireLabel: `${tire.brand} ${tire.model} (${tire.size})`,
      qty,
      store: targetStore,
      supplier,
      notes,
      createdAt: new Date().toISOString(),
    });

    saveState();
    $("shipment-form").reset();
    showToast(`Se sumaron +${qty} unidades a ${tire.brand} ${tire.model} en ${targetStore}.`);
    POS.renderAll();
  }

  function bindInventoryAndTeamEvents() {
    const addTireBtn = $("open-add-modal-btn") || $("add-tire-btn");
    if (addTireBtn) addTireBtn.addEventListener("click", () => openTireModal());

    $("cancel-tire-modal").addEventListener("click", closeTireModal);
    $("close-tire-modal").addEventListener("click", closeTireModal);
    $("tire-form").addEventListener("submit", handleTireSubmit);
    bindBackdropClose($("tire-modal"), closeTireModal);

    const toggleAllStoresBtn = $("toggle-all-stores-fields-btn");
    if (toggleAllStoresBtn) {
      toggleAllStoresBtn.addEventListener("click", () => {
        const panel = $("all-stores-config-panel");
        const txt = $("toggle-all-stores-fields-text");
        if (!panel) return;
        const willShow = panel.hidden;
        panel.hidden = !willShow;
        if (txt) {
          txt.textContent = willShow
            ? "▲ Ocultar configuración de las demás sucursales"
            : "⚙️ Configurar precios y existencias en las demás sucursales";
        }
      });
    }

    // Botón para autocompletar precios de tiendas en el modal
    const recalcBtn = $("recalc-store-prices-btn");
    if (recalcBtn) {
      recalcBtn.addEventListener("click", () => {
        const basePrice = Number($("tire-price").value);
        if (Number.isNaN(basePrice) || basePrice <= 0) {
          showToast("Ingresa primero un precio base unitario.");
          return;
        }
        const calc = createDefaultPricesByStore(basePrice);
        STORES.forEach((s) => {
          const input = document.querySelector(`[data-store-input="${s}"]`);
          if (input) input.value = calc[s] || basePrice;
        });
        showToast("Precios diferenciados calculados según el precio base.");
      });
    }

    // Botón para repartir existencias base entre las 9 tiendas
    const distributeStockBtn = $("distribute-store-stock-btn");
    if (distributeStockBtn) {
      distributeStockBtn.addEventListener("click", () => {
        const baseStock = Number.parseInt($("tire-stock").value, 10);
        if (Number.isNaN(baseStock) || baseStock < 0) {
          showToast("Ingresa primero las unidades disponibles base.");
          return;
        }
        const calcStock = createDefaultStockByStore(baseStock);
        STORES.forEach((s) => {
          const input = document.querySelector(`[data-store-stock-input="${s}"]`);
          if (input) input.value = calcStock[s] != null ? calcStock[s] : baseStock;
        });
        showToast("Existencias distribuidas entre las 9 sucursales.");
      });
    }

    const addMemberBtn = $("open-member-modal-btn") || $("add-member-btn");
    if (addMemberBtn) addMemberBtn.addEventListener("click", () => openMemberModal());

    const toggleTeamBtn = $("toggle-team-store-btn");
    if (toggleTeamBtn) {
      toggleTeamBtn.addEventListener("click", () => {
        state.storeFilterOnly = !state.storeFilterOnly;
        POS.renderAll();
        showToast(state.storeFilterOnly ? `Mostrando solo colaboradores de ${state.selectedStore}` : "Mostrando colaboradores de todas las sucursales");
      });
    }

    $("cancel-member-modal").addEventListener("click", closeMemberModal);
    $("close-member-modal").addEventListener("click", closeMemberModal);
    $("member-form").addEventListener("submit", handleMemberSubmit);
    bindBackdropClose($("member-modal"), closeMemberModal);

    $("shipment-form").addEventListener("submit", handleShipmentSubmit);

    // Custom Tire Select Dropdown en Cargamentos
    const tireTrigger = $("custom-tire-trigger");
    const tireMenu = $("custom-tire-menu");
    if (tireTrigger && tireMenu) {
      tireTrigger.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = !tireMenu.hidden;
        tireMenu.hidden = isOpen;
        tireTrigger.setAttribute("aria-expanded", String(!isOpen));
        tireTrigger.classList.toggle("menu-open", !isOpen);
        if (!isOpen) {
          const list = $("custom-tire-options-list");
          if (list) list.scrollTop = 0;
        }
      });

      document.addEventListener("click", (e) => {
        if (!e.target.closest("#shipment-tire-select-wrap") && !tireMenu.hidden) {
          tireMenu.hidden = true;
          tireTrigger.setAttribute("aria-expanded", "false");
          tireTrigger.classList.remove("menu-open");
        }
      });

      tireMenu.addEventListener("click", (e) => {
        const item = e.target.closest("[data-choose-tire]");
        if (!item) return;
        const chosenId = item.dataset.chooseTire;
        const tireSelect = $("shipment-tire");
        if (tireSelect) tireSelect.value = chosenId;
        tireMenu.hidden = true;
        tireTrigger.setAttribute("aria-expanded", "false");
        tireTrigger.classList.remove("menu-open");
        renderShipments();
      });
    }

    const openAddTireFromShipment = (e) => {
      e.stopPropagation();
      if (tireMenu) tireMenu.hidden = true;
      if (tireTrigger) {
        tireTrigger.setAttribute("aria-expanded", "false");
        tireTrigger.classList.remove("menu-open");
      }
      openTireModal();
    };

    const newTireBtn = $("shipment-new-tire-btn");
    if (newTireBtn) newTireBtn.addEventListener("click", openAddTireFromShipment);

    const menuAddTireBtn = $("menu-add-tire-btn");
    if (menuAddTireBtn) menuAddTireBtn.addEventListener("click", openAddTireFromShipment);

    $("inventory-tbody").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-tire]");
      if (editBtn) return openTireModal(editBtn.dataset.editTire);

      const delBtn = e.target.closest("[data-delete-tire]");
      if (delBtn) {
        const tire = getTireById(delBtn.dataset.deleteTire);
        if (!tire || !window.confirm(`¿Seguro que deseas eliminar la llanta ${tire.brand} ${tire.model}?`)) return;
        if (POS.api && typeof POS.api.deleteTire === "function") {
          await POS.api.deleteTire(tire.id);
        }
        state.inventory = state.inventory.filter((t) => t.id !== tire.id);
        state.cart = state.cart.filter((c) => c.tireId !== tire.id);
        saveState();
        POS.renderAll();
        showToast(`Llanta eliminada en Python y del catálogo.`);
      }
    });

    $("team-grid").addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-member]");
      if (editBtn) return openMemberModal(editBtn.dataset.editMember);

      const delBtn = e.target.closest("[data-delete-member]");
      if (delBtn) {
        const m = getMemberById(delBtn.dataset.deleteMember);
        if (!m || !window.confirm(`¿Seguro que deseas eliminar a ${m.name} del equipo?`)) return;
        if (POS.api && typeof POS.api.deleteTeamMember === "function") {
          await POS.api.deleteTeamMember(m.id);
        }
        state.team = state.team.filter((x) => x.id !== m.id);
        saveState();
        POS.renderAll();
        showToast(`Integrante eliminado en Python.`);
      }
    });

    $("reset-demo-btn").addEventListener("click", async () => {
      if (!window.confirm("¿Restaurar catálogo y datos demo de Llantera Hernández con precios por sucursal?")) return;
      if (POS.api && typeof POS.api.resetDatabase === "function") {
        const res = await POS.api.resetDatabase();
        if (res && res.db) {
          state.inventory = res.db.inventory;
          state.team = res.db.team;
          state.orders = res.db.orders;
          state.sales = res.db.sales;
          state.shipments = res.db.shipments;
          state.selectedStore = res.db.selectedStore || "LTM";
          state.cart = [];
          saveState();
          POS.renderAll();
          showToast("Datos iniciales restaurados en servidor Python.");
          return;
        }
      }
      localStorage.clear();
      state.cart = [];
      state.selectedStore = "LTM";
      saveState();
      POS.renderAll();
      showToast("Datos iniciales restaurados.");
    });
  }

  POS.renderInventory = renderInventory;
  POS.renderShipments = renderShipments;
  POS.renderTeam = renderTeam;
  POS.openTireModal = openTireModal;
  POS.closeTireModal = closeTireModal;
  POS.openMemberModal = openMemberModal;
  POS.closeMemberModal = closeMemberModal;
  POS.bindInventoryAndTeamEvents = bindInventoryAndTeamEvents;
})();
