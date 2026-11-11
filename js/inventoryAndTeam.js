(() => {
  "use strict";

  const POS = (window.POS = window.POS || {});
  const { $, state, DEFAULT_TIRES, saveState, escapeHtml, formatMoney, formatDate, getTireById, getMemberById, getStockBadgeInfo, showToast, bindBackdropClose } = POS;

  function renderInventory() {
    const totalUnits = state.inventory.reduce((acc, t) => acc + t.stock, 0);
    const lowStock = state.inventory.filter((t) => t.stock > 0 && t.stock <= 4).length;
    const outStock = state.inventory.filter((t) => t.stock <= 0).length;
    const value = state.inventory.reduce((acc, t) => acc + t.price * t.stock, 0);

    $("inventory-summary").innerHTML = `
      <div class="summary-card"><span>Modelos registrados</span><strong>${state.inventory.length}</strong></div>
      <div class="summary-card"><span>Unidades totales</span><strong>${totalUnits}</strong></div>
      <div class="summary-card"><span>Stock bajo (≤ 4)</span><strong>${lowStock}</strong></div>
      <div class="summary-card"><span>Agotadas</span><strong>${outStock}</strong></div>
      <div class="summary-card"><span>Valor total del stock (MXN)</span><strong>${formatMoney(value)}</strong></div>`;

    const tbody = $("inventory-tbody");
    if (state.inventory.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center" style="padding:2rem;color:var(--ink-soft);">No hay llantas registradas.</td></tr>`;
      return;
    }

    tbody.innerHTML = state.inventory
      .map((tire) => {
        const badge = getStockBadgeInfo(tire.stock);
        return `
          <tr>
            <td><strong>${escapeHtml(tire.brand)}</strong><br /><span>${escapeHtml(tire.model)}</span></td>
            <td><span class="tire-size-badge" style="margin:0;">${escapeHtml(tire.size)}</span></td>
            <td>${escapeHtml(tire.category)}</td>
            <td class="desc-cell">${escapeHtml(tire.description)}</td>
            <td class="text-right"><strong>${formatMoney(tire.price)}</strong></td>
            <td class="text-center"><span class="stock-badge ${badge.className}">${badge.label}</span></td>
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
    $("shipment-tire").innerHTML = state.inventory
      .map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.brand)} ${escapeHtml(t.model)} (${escapeHtml(t.size)}) — Stock actual: ${t.stock}</option>`)
      .join("");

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
              <div class="cart-item-meta">${escapeHtml(sh.supplier)} · ${escapeHtml(formatDate(sh.createdAt))}</div>
              ${sh.notes ? `<div class="cart-item-meta">${escapeHtml(sh.notes)}</div>` : ""}
            </div>
          </div>
          <span class="stock-badge stock-low">+${sh.qty} uds</span>
        </div>`
      )
      .join("");
  }

  function renderTeam() {
    const grid = $("team-grid");
    if (state.team.length === 0) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><img src="Imagenes/Equipo%20de%20trabajo.png" alt="Equipo vacío" /><span>Agrega integrantes del equipo.</span></div>`;
      return;
    }

    grid.innerHTML = state.team
      .map(
        (m) => `
        <article class="team-card">
          <div>
            <div class="team-card-head">
              <div><h3>${escapeHtml(m.name)}</h3><span class="team-role">${escapeHtml(m.role)}</span></div>
              <span class="stock-badge ${m.active ? "stock-ok" : "stock-zero"}">${m.active ? "Activo" : "Inactivo"}</span>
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
        </article>`
      )
      .join("");
  }

  function openTireModal(tireId = null) {
    if (tireId) {
      const tire = getTireById(tireId);
      if (!tire) return;
      $("tire-modal-title").textContent = "Editar Llanta";
      $("tire-id").value = tire.id;
      $("tire-brand").value = tire.brand;
      $("tire-model").value = tire.model;
      $("tire-size").value = tire.size;
      $("tire-category").value = tire.category;
      $("tire-price").value = tire.price;
      $("tire-stock").value = tire.stock;
      $("tire-specs").value = tire.specs || "";
      $("tire-photo").value = tire.photo || "";
      $("tire-description").value = tire.description;
    } else {
      $("tire-modal-title").textContent = "Agregar Nueva Llanta";
      $("tire-form").reset();
      $("tire-id").value = "";
    }
    $("tire-modal").hidden = false;
    $("tire-brand").focus();
  }

  const closeTireModal = () => {
    $("tire-modal").hidden = true;
  };

  function handleTireSubmit(e) {
    e.preventDefault();
    const id = $("tire-id").value.trim();
    const data = {
      brand: $("tire-brand").value.trim(),
      model: $("tire-model").value.trim(),
      size: $("tire-size").value.trim(),
      category: $("tire-category").value,
      price: Number($("tire-price").value),
      stock: Number.parseInt($("tire-stock").value, 10),
      specs: $("tire-specs").value.trim(),
      photo: $("tire-photo").value.trim(),
      description: $("tire-description").value.trim(),
    };

    if (!data.brand || !data.model || !data.size || !data.description || Number.isNaN(data.price) || data.price <= 0 || Number.isNaN(data.stock) || data.stock < 0) {
      return showToast("Completa todos los campos con valores válidos.");
    }

    if (id) {
      const tire = getTireById(id);
      if (!tire) return;
      Object.assign(tire, data);
      state.cart = state.cart
        .map((c) => (c.tireId === id && c.qty > data.stock ? { ...c, qty: data.stock } : c))
        .filter((c) => c.qty > 0);
      showToast(`Llanta ${data.brand} ${data.model} actualizada.`);
    } else {
      state.inventory.unshift({ id: `tire-${Date.now()}`, ...data });
      showToast(`Llanta ${data.brand} ${data.model} agregada al inventario.`);
    }

    saveState();
    closeTireModal();
    POS.renderAll();
  }

  function openMemberModal(memberId = null) {
    if (memberId) {
      const m = getMemberById(memberId);
      if (!m) return;
      $("member-modal-title").textContent = "Editar Datos de Integrante";
      $("member-id").value = m.id;
      $("member-name").value = m.name;
      $("member-role").value = m.role;
      $("member-phone").value = m.phone;
      $("member-shift").value = m.shift;
      $("member-active").checked = Boolean(m.active);
    } else {
      $("member-modal-title").textContent = "Agregar Integrante al Equipo";
      $("member-form").reset();
      $("member-id").value = "";
      $("member-active").checked = true;
    }
    $("member-modal").hidden = false;
    $("member-name").focus();
  }

  const closeMemberModal = () => {
    $("member-modal").hidden = true;
  };

  function handleMemberSubmit(e) {
    e.preventDefault();
    const id = $("member-id").value.trim();
    const data = {
      name: $("member-name").value.trim(),
      role: $("member-role").value,
      phone: $("member-phone").value.trim(),
      shift: $("member-shift").value,
      active: $("member-active").checked,
    };

    if (!data.name || !data.phone) return showToast("Completa el nombre y teléfono del integrante.");

    if (id) {
      const m = getMemberById(id);
      if (!m) return;
      Object.assign(m, data);
      showToast(`Datos de ${data.name} actualizados.`);
    } else {
      state.team.push({ id: `emp-${Date.now()}`, ...data });
      showToast(`${data.name} agregado al equipo de trabajo.`);
    }

    saveState();
    closeMemberModal();
    POS.renderAll();
  }

  function handleShipmentSubmit(e) {
    e.preventDefault();
    const tire = getTireById($("shipment-tire").value);
    const qty = Number.parseInt($("shipment-qty").value, 10);
    const supplier = $("shipment-supplier").value.trim();
    const notes = $("shipment-notes").value.trim();

    if (!tire || Number.isNaN(qty) || qty <= 0 || !supplier) {
      return showToast("Selecciona una llanta, cantidad mayor a 0 y proveedor.");
    }

    tire.stock += qty;
    state.shipments.unshift({
      id: `ship-${Date.now()}`,
      createdAt: new Date().toISOString(),
      tireId: tire.id,
      tireLabel: `${tire.brand} ${tire.model} (${tire.size})`,
      qty,
      supplier,
      notes,
    });

    $("shipment-form").reset();
    saveState();
    POS.renderAll();
    showToast(`Cargamento guardado: +${qty} unidades de ${tire.brand} ${tire.model}.`);
  }

  function bindInventoryAndTeamEvents() {
    $("open-add-modal-btn").addEventListener("click", () => openTireModal(null));
    $("reset-demo-btn").addEventListener("click", () => {
      if (!window.confirm("¿Restaurar el catálogo de llantas de ejemplo? Se reemplazarán los productos actuales.")) return;
      state.inventory = structuredClone(DEFAULT_TIRES);
      state.cart = [];
      saveState();
      POS.renderAll();
      showToast("Catálogo base restaurado.");
    });

    $("inventory-tbody").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-tire]");
      if (editBtn) return openTireModal(editBtn.dataset.editTire);
      const delBtn = e.target.closest("[data-delete-tire]");
      if (delBtn) {
        const tire = getTireById(delBtn.dataset.deleteTire);
        if (!tire || !window.confirm(`¿Eliminar "${tire.brand} ${tire.model} (${tire.size})" del inventario?`)) return;
        state.inventory = state.inventory.filter((t) => t.id !== tire.id);
        state.cart = state.cart.filter((c) => c.tireId !== tire.id);
        saveState();
        POS.renderAll();
        showToast("Llanta eliminada del inventario.");
      }
    });

    $("shipment-form").addEventListener("submit", handleShipmentSubmit);
    $("open-member-modal-btn").addEventListener("click", () => openMemberModal(null));

    $("team-grid").addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-member]");
      if (editBtn) return openMemberModal(editBtn.dataset.editMember);
      const delBtn = e.target.closest("[data-delete-member]");
      if (delBtn) {
        const m = getMemberById(delBtn.dataset.deleteMember);
        if (!m || !window.confirm(`¿Eliminar a "${m.name}" del equipo de trabajo?`)) return;
        state.team = state.team.filter((item) => item.id !== m.id);
        saveState();
        POS.renderAll();
        showToast("Integrante eliminado.");
      }
    });

    $("tire-form").addEventListener("submit", handleTireSubmit);
    $("close-tire-modal").addEventListener("click", closeTireModal);
    $("cancel-tire-modal").addEventListener("click", closeTireModal);
    bindBackdropClose($("tire-modal"), closeTireModal);

    $("member-form").addEventListener("submit", handleMemberSubmit);
    $("close-member-modal").addEventListener("click", closeMemberModal);
    $("cancel-member-modal").addEventListener("click", closeMemberModal);
    bindBackdropClose($("member-modal"), closeMemberModal);
  }

  POS.renderInventory = renderInventory;
  POS.renderShipments = renderShipments;
  POS.renderTeam = renderTeam;
  POS.closeTireModal = closeTireModal;
  POS.closeMemberModal = closeMemberModal;
  POS.bindInventoryAndTeamEvents = bindInventoryAndTeamEvents;
})();

