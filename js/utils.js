(() => {
  "use strict";

  const POS = (window.POS = window.POS || {});
  const moneyFmt = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  });

  let toastTimer = null;

  POS.$ = (id) => document.getElementById(id);

  POS.formatMoney = (amount) => `${moneyFmt.format(amount)} MXN`;

  POS.formatFolio = (num) => `#${String(num).padStart(4, "0")}`;

  POS.formatDate = (iso, dateStyle = "short") =>
    new Date(iso).toLocaleString("es-MX", { dateStyle, timeStyle: "short" });

  POS.escapeHtml = (text) => {
    const div = document.createElement("div");
    div.textContent = String(text ?? "");
    return div.innerHTML;
  };

  POS.showToast = (message) => {
    const toast = POS.$("toast");
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2800);
  };

  POS.parseTireSize = (sizeStr) => {
    const match = String(sizeStr || "").match(/(\d+)\s*\/\s*(\d+)\s*(R\d+\w*)/i);
    if (!match) return { width: "Estándar", profile: "Estándar", rim: String(sizeStr || "N/A") };
    return { width: `${match[1]} mm`, profile: `${match[2]}%`, rim: match[3].toUpperCase() };
  };

  POS.getStockBadgeInfo = (stock) => {
    if (stock <= 0) return { className: "stock-zero", label: "Agotado (0 unidades)" };
    if (stock <= 4) return { className: "stock-low", label: `Últimas ${stock} ${stock === 1 ? "unidad" : "unidades"}` };
    return { className: "stock-ok", label: `${stock} disponibles` };
  };

  POS.bindBackdropClose = (modalEl, closeFn) => {
    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) closeFn();
    });
  };
})();

