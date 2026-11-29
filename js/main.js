(() => {
  "use strict";

  const POS = (window.POS = window.POS || {});
  const { $, state } = POS;

  const views = {
    pos: $("view-pos"),
    orders: $("view-orders"),
    inventory: $("view-inventory"),
    shipments: $("view-shipments"),
    team: $("view-team"),
    history: $("view-history"),
  };

  POS.switchView = (viewName) => {
    state.activeView = viewName;
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });
    Object.entries(views).forEach(([key, section]) => {
      section.hidden = key !== viewName;
      section.classList.toggle("active", key === viewName);
    });
  };

  POS.renderAll = () => {
    POS.renderTopbarStats();
    POS.renderPOS();
    POS.renderOrders();
    POS.renderInventory();
    POS.renderShipments();
    POS.renderTeam();
    POS.renderHistory();
  };

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => POS.switchView(btn.dataset.view));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("tire-detail-modal").hidden) POS.closeTireDetailModal();
    if (!$("tire-modal").hidden) POS.closeTireModal();
    if (!$("member-modal").hidden) POS.closeMemberModal();
    if (!$("receipt-modal").hidden) POS.closeReceiptModal();
  });

  POS.bindPosEvents();
  POS.bindDetailModalEvents();
  POS.bindOrdersAndHistoryEvents();
  POS.bindInventoryAndTeamEvents();

  // Carga inicial desde el servidor Python Flask
  function showInitialStoreModal() {
    if (typeof POS.openWelcomeStoreModal === "function") {
      POS.openWelcomeStoreModal();
    }
  }

  if (POS.api && typeof POS.api.loadAllData === "function") {
    POS.api.loadAllData().then(() => {
      POS.renderAll();
      showInitialStoreModal();
    });
  } else {
    POS.renderAll();
    showInitialStoreModal();
  }
})();

