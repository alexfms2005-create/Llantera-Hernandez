(() => {
  "use strict";

  const POS = (window.POS = window.POS || {});

  const isServerAvailable = () => window.location.protocol.startsWith("http");

  async function fetchJson(url, options = {}) {
    if (!isServerAvailable()) return null;
    try {
      const resp = await fetch(url, {
        headers: { "Content-Type": "application/json" },
        ...options,
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        throw new Error(err.error || `HTTP error ${resp.status}`);
      }
      return await resp.json();
    } catch (err) {
      console.warn("Backend Python no disponible o error:", err.message);
      return null;
    }
  }

  POS.api = {
    async loadAllData() {
      const data = await fetchJson("/api/data");
      if (!data) return false;

      const { state } = POS;
      if (Array.isArray(data.inventory)) state.inventory = data.inventory;
      if (Array.isArray(data.orders)) state.orders = data.orders;
      if (Array.isArray(data.sales)) state.sales = data.sales;
      if (Array.isArray(data.shipments)) state.shipments = data.shipments;
      if (Array.isArray(data.team)) state.team = data.team;
      if (data.selectedStore) state.selectedStore = data.selectedStore;
      if (data.nextFolio) state.nextFolio = data.nextFolio;
      if (data.nextFoliosByStore && typeof data.nextFoliosByStore === "object") state.nextFoliosByStore = data.nextFoliosByStore;

      POS.saveState();
      return true;
    },

    async setStore(store) {
      return await fetchJson("/api/store", {
        method: "POST",
        body: JSON.stringify({ store }),
      });
    },

    async addTire(tireData) {
      return await fetchJson("/api/tires", {
        method: "POST",
        body: JSON.stringify(tireData),
      });
    },

    async updateTire(id, tireData) {
      return await fetchJson(`/api/tires/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(tireData),
      });
    },

    async deleteTire(id) {
      return await fetchJson(`/api/tires/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    },

    async processSale(salePayload) {
      return await fetchJson("/api/sales", {
        method: "POST",
        body: JSON.stringify(salePayload),
      });
    },

    async advanceOrder(orderId) {
      return await fetchJson(`/api/orders/${encodeURIComponent(orderId)}/advance`, {
        method: "POST",
      });
    },

    async addShipment(shipmentPayload) {
      return await fetchJson("/api/shipments", {
        method: "POST",
        body: JSON.stringify(shipmentPayload),
      });
    },

    async addTeamMember(memberPayload) {
      return await fetchJson("/api/team", {
        method: "POST",
        body: JSON.stringify(memberPayload),
      });
    },

    async updateTeamMember(id, memberPayload) {
      return await fetchJson(`/api/team/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(memberPayload),
      });
    },

    async deleteTeamMember(id) {
      return await fetchJson(`/api/team/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    },

    async clearHistory() {
      return await fetchJson("/api/history", {
        method: "DELETE",
      });
    },

    async resetDatabase() {
      return await fetchJson("/api/reset", {
        method: "POST",
      });
    },
  };
})();
