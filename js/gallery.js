(() => {
  "use strict";

  const POS = (window.POS = window.POS || {});
  const { escapeHtml, parseTireSize } = POS;

  const toSvgUri = (svg) => `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;

  function buildTreadSvg(category) {
    if (category === "Todo Terreno") {
      const rows = [45, 90, 135, 180, 225];
      return rows
        .map(
          (y, i) => `
          <rect x="135" y="${y}" width="40" height="28" rx="4" fill="${i % 2 === 0 ? "#dc2626" : "#52525b"}"/>
          <rect x="188" y="${y + 8}" width="38" height="26" rx="4" fill="#3f3f46"/>
          <rect x="240" y="${y}" width="40" height="28" rx="4" fill="${i % 2 === 0 ? "#dc2626" : "#52525b"}"/>`
        )
        .join("");
    }
    if (category === "Carga") {
      return `
        <line x1="160" y1="45" x2="160" y2="255" stroke="#dc2626" stroke-width="6"/>
        <line x1="205" y1="45" x2="205" y2="255" stroke="#0a0a0a" stroke-width="7"/>
        <line x1="250" y1="45" x2="250" y2="255" stroke="#dc2626" stroke-width="6"/>
        <path d="M130 75H280M130 120H280M130 165H280M130 210H280M130 245H280" stroke="#52525b" stroke-width="3"/>`;
    }
    return `
      <path d="M135 60L178 90L135 120M135 125L178 155L135 185M135 190L178 220L135 250" stroke="#52525b" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M275 60L232 90L275 120M275 125L232 155L275 185M275 190L232 220L275 250" stroke="#52525b" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="194" y1="45" x2="194" y2="255" stroke="#dc2626" stroke-width="5"/>
      <line x1="216" y1="45" x2="216" y2="255" stroke="#dc2626" stroke-width="5"/>`;
  }

  POS.buildTireGallery = (tire) => {
    const brand = escapeHtml(tire.brand);
    const model = escapeHtml(tire.model);
    const size = escapeHtml(tire.size);
    const cat = escapeHtml(tire.category);
    const dims = parseTireSize(tire.size);

    const gallery = [
      {
        caption: "Vista principal · Rin deportivo",
        src: toSvgUri(`
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 300">
            <defs>
              <radialGradient id="bg" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="#27272a"/><stop offset="100%" stop-color="#09090b"/></radialGradient>
              <radialGradient id="rb" cx="50%" cy="50%" r="50%"><stop offset="68%" stop-color="#18181b"/><stop offset="88%" stop-color="#27272a"/><stop offset="100%" stop-color="#09090b"/></radialGradient>
            </defs>
            <rect width="420" height="300" fill="url(#bg)"/>
            <ellipse cx="210" cy="264" rx="115" ry="14" fill="#000" opacity="0.65"/>
            <circle cx="210" cy="146" r="108" fill="url(#rb)" stroke="#3f3f46" stroke-width="4"/>
            <circle cx="210" cy="146" r="88" fill="none" stroke="#52525b" stroke-width="2" stroke-dasharray="8 6"/>
            <circle cx="210" cy="146" r="64" fill="#18181b" stroke="#dc2626" stroke-width="4"/>
            <circle cx="210" cy="146" r="56" fill="#e4e4e7"/>
            <g stroke="#0a0a0a" stroke-width="9" stroke-linecap="round">
              <line x1="210" y1="92" x2="210" y2="200"/>
              <line x1="163" y1="119" x2="257" y2="173"/>
              <line x1="257" y1="119" x2="163" y2="173"/>
            </g>
            <circle cx="210" cy="146" r="18" fill="#0a0a0a" stroke="#dc2626" stroke-width="3"/>
            <circle cx="210" cy="146" r="5" fill="#fff"/>
            <rect x="16" y="16" width="142" height="28" rx="6" fill="#dc2626"/>
            <text x="87" y="35" text-anchor="middle" fill="#fff" font-family="Segoe UI,sans-serif" font-weight="700" font-size="13">${brand}</text>
            <rect x="280" y="252" width="124" height="30" rx="6" fill="#0a0a0a" stroke="#fff" stroke-opacity="0.25"/>
            <text x="342" y="272" text-anchor="middle" fill="#fff" font-family="monospace" font-weight="700" font-size="13">${size}</text>
          </svg>`),
      },
      {
        caption: `Cara lateral · Medida ${size}`,
        src: toSvgUri(`
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 300">
            <rect width="420" height="300" fill="#0a0a0a"/>
            <circle cx="210" cy="150" r="118" fill="#18181b" stroke="#27272a" stroke-width="8"/>
            <circle cx="210" cy="150" r="95" fill="none" stroke="#dc2626" stroke-width="2" stroke-dasharray="14 6"/>
            <circle cx="210" cy="150" r="68" fill="#09090b" stroke="#52525b" stroke-width="3"/>
            <text x="210" y="76" text-anchor="middle" fill="#fff" font-family="Segoe UI,sans-serif" font-weight="800" font-size="16" letter-spacing="2">${brand.toUpperCase()}</text>
            <text x="210" y="146" text-anchor="middle" fill="#fff" font-family="monospace" font-weight="800" font-size="19">${size}</text>
            <text x="210" y="168" text-anchor="middle" fill="#dc2626" font-family="Segoe UI,sans-serif" font-weight="700" font-size="12">${model}</text>
            <text x="210" y="240" text-anchor="middle" fill="#a1a1aa" font-family="Segoe UI,sans-serif" font-weight="700" font-size="12">RADIAL TUBELESS · ${cat.toUpperCase()}</text>
          </svg>`),
      },
      {
        caption: `Dibujo de banda · ${cat}`,
        src: toSvgUri(`
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 300">
            <rect width="420" height="300" fill="#18181b"/>
            <rect x="115" y="24" width="190" height="252" rx="18" fill="#27272a" stroke="#52525b" stroke-width="4"/>
            <rect x="128" y="34" width="164" height="232" rx="10" fill="#111"/>
            ${buildTreadSvg(tire.category)}
            <rect x="16" y="16" width="168" height="26" rx="6" fill="#0a0a0a" stroke="#dc2626"/>
            <text x="100" y="34" text-anchor="middle" fill="#fff" font-family="Segoe UI,sans-serif" font-weight="700" font-size="12">HUELLA ${cat.toUpperCase()}</text>
          </svg>`),
      },
      {
        caption: "Ficha visual de medidas",
        src: toSvgUri(`
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 300">
            <rect width="420" height="300" fill="#fff"/>
            <rect width="420" height="54" fill="#0a0a0a"/>
            <rect y="54" width="420" height="4" fill="#dc2626"/>
            <text x="24" y="34" fill="#fff" font-family="Segoe UI,sans-serif" font-weight="800" font-size="17">${brand} ${model}</text>
            <rect x="24" y="80" width="114" height="84" rx="10" fill="#f4f4f5" stroke="#e4e4e7"/>
            <text x="81" y="106" text-anchor="middle" fill="#71717a" font-family="Segoe UI,sans-serif" font-size="11" font-weight="700">ANCHO</text>
            <text x="81" y="138" text-anchor="middle" fill="#0a0a0a" font-family="monospace" font-size="20" font-weight="800">${escapeHtml(dims.width)}</text>
            <rect x="153" y="80" width="114" height="84" rx="10" fill="#f4f4f5" stroke="#e4e4e7"/>
            <text x="210" y="106" text-anchor="middle" fill="#71717a" font-family="Segoe UI,sans-serif" font-size="11" font-weight="700">PERFIL</text>
            <text x="210" y="138" text-anchor="middle" fill="#0a0a0a" font-family="monospace" font-size="20" font-weight="800">${escapeHtml(dims.profile)}</text>
            <rect x="282" y="80" width="114" height="84" rx="10" fill="#fef2f2" stroke="#fecaca"/>
            <text x="339" y="106" text-anchor="middle" fill="#b91c1c" font-family="Segoe UI,sans-serif" font-size="11" font-weight="700">RIN</text>
            <text x="339" y="138" text-anchor="middle" fill="#dc2626" font-family="monospace" font-size="20" font-weight="800">${escapeHtml(dims.rim)}</text>
            <rect x="24" y="186" width="372" height="84" rx="10" fill="#0a0a0a"/>
            <text x="210" y="218" text-anchor="middle" fill="#a1a1aa" font-family="Segoe UI,sans-serif" font-size="12" font-weight="600">MEDIDA COMPLETA</text>
            <text x="210" y="248" text-anchor="middle" fill="#fff" font-family="monospace" font-size="22" font-weight="800">${size}</text>
          </svg>`),
      },
    ];

    if (tire.photo && tire.photo.trim() !== "") {
      gallery.unshift({ caption: "Foto real del producto", src: tire.photo.trim() });
    }
    return gallery;
  };
})();

