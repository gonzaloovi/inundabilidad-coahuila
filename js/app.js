// Mapa de zonas susceptibles de inundación en Coahuila (TR100).
// Sitio estático: todo corre en el navegador.
(() => {
  const ESTILO_MAPA = "https://tiles.openfreemap.org/styles/positron";
  const INICIO = { center: [-100.995, 25.43], zoom: 11.4 };
  const CORTES = [10, 20, 30, 40, 50];
  const COLORES = ["#fff7ec", "#fdd49e", "#fdbb84", "#fc8d59", "#e34a33", "#b30000"];
  const ETIQUETAS = ["<10", "10–20", "20–30", "30–40", "40–50", "≥50"];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n, d = 1) => Number(n).toLocaleString("es-MX", { minimumFractionDigits: d, maximumFractionDigits: d });
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const pasos = (prop) => ["step", ["get", prop], COLORES[0], ...CORTES.flatMap((c, i) => [c, COLORES[i + 1]])];
  const angosta = () => window.matchMedia("(max-width: 820px)").matches;

  // Leyenda de porcentajes
  $("escala").innerHTML = COLORES.map((c, i) => `<div><i style="background:${c};border:1px solid #e2d6c6"></i>${ETIQUETAS[i]}</div>`).join("");

  async function estiloBase() {
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch(ESTILO_MAPA, { signal: ctl.signal });
      clearTimeout(t);
      if (!r.ok) throw new Error(r.status);
      return { estilo: await r.json(), ok: true };
    } catch (e) {
      return { estilo: { version: 8, sources: {}, layers: [{ id: "fondo", type: "background", paint: { "background-color": "#eef1ec" } }] }, ok: false };
    }
  }
  const json = (u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); });

  function bbox(geom) {
    let b = [Infinity, Infinity, -Infinity, -Infinity];
    const recorre = (c) => {
      if (typeof c[0] === "number") { b = [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[0]), Math.max(b[3], c[1])]; return; }
      c.forEach(recorre);
    };
    recorre(geom.coordinates);
    return [[b[0], b[1]], [b[2], b[3]]];
  }

  async function iniciar() {
    const [{ estilo, ok }, capas, mun, cp, urb] = await Promise.all([
      estiloBase(), json("data/capas.json"), json("data/municipios.geojson"),
      json("data/codigos_postales.geojson"), json("data/localidades_urbanas.geojson"),
    ]);

    // Cifras de cabecera calculadas con los datos
    const tot = mun.features.reduce((a, f) => [a[0] + f.properties.inund_km2, a[1] + f.properties.area_km2], [0, 0]);
    $("k-estado").textContent = fmt((100 * tot[0]) / tot[1]) + " %";
    const salt = mun.features.find((f) => f.properties.cvegeo === "05030");
    if (salt) $("k-saltillo").textContent = fmt(salt.properties.urb_pct_inund, 0) + " %";

    const map = new maplibregl.Map({ container: "mapa", style: estilo, ...INICIO, maxZoom: 17, attributionControl: { compact: true, customAttribution: "Índice de inundabilidad: CENAPRED–CONAGUA · INEGI · SEPOMEX" } });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-right");
    if (!ok) {
      const a = document.createElement("div");
      a.className = "aviso-mapa";
      a.textContent = "No se pudo cargar el mapa base; las capas de datos funcionan igual.";
      $("mapa").appendChild(a);
    }

    const porCP = new Map(cp.features.map((f) => [f.properties.cp, f]));
    const porMun = new Map(mun.features.map((f) => [f.properties.cvegeo, f]));
    let popup = null;

    map.on("load", () => {
      const antes = (map.getStyle().layers.find((l) => l.type === "symbol") || {}).id;
      const add = (capa) => map.addLayer(capa, antes);

      map.addSource("mun", { type: "geojson", data: mun });
      map.addSource("cp", { type: "geojson", data: cp });
      map.addSource("urb", { type: "geojson", data: urb });

      add({ id: "mun-fill", type: "fill", source: "mun", layout: { visibility: "none" }, paint: { "fill-color": pasos("pct_inund"), "fill-opacity": 0.6 } });
      add({ id: "cp-fill", type: "fill", source: "cp", minzoom: 8.5, paint: { "fill-color": pasos("pct_inund"), "fill-opacity": ["interpolate", ["linear"], ["zoom"], 8.5, 0, 10, 0.45] } });

      map.addSource("estado", { type: "image", url: capas.estado.archivo, coordinates: capas.estado.coordenadas });
      add({ id: "inund-estado", type: "raster", source: "estado", paint: { "raster-opacity": 0.85, "raster-fade-duration": 0 } });
      capas.ciudades.forEach((c, i) => {
        map.addSource("ciudad" + i, { type: "image", url: c.archivo, coordinates: c.coordenadas });
        add({ id: "inund-ciudad" + i, type: "raster", source: "ciudad" + i, paint: { "raster-opacity": 0.8, "raster-resampling": "nearest", "raster-fade-duration": 0 } });
      });

      add({ id: "cp-line", type: "line", source: "cp", minzoom: 8.5, paint: { "line-color": "#7a6a58", "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.2, 13, 0.9], "line-opacity": ["interpolate", ["linear"], ["zoom"], 9, 0.2, 11, 0.7] } });
      add({ id: "cp-hover", type: "line", source: "cp", filter: ["==", ["id"], -1], paint: { "line-color": "#17212b", "line-width": 2 } });
      add({ id: "cp-sel", type: "line", source: "cp", filter: ["==", ["get", "cp"], ""], paint: { "line-color": "#17212b", "line-width": 3.2 } });
      add({ id: "mun-line", type: "line", source: "mun", paint: { "line-color": "#4a5560", "line-width": ["interpolate", ["linear"], ["zoom"], 6, 0.6, 11, 1.4], "line-opacity": 0.7 } });
      add({ id: "urb-line", type: "line", source: "urb", layout: { visibility: "none" }, paint: { "line-color": "#17212b", "line-width": 1.6, "line-dasharray": [3, 2] } });
      add({ id: "cp-hit", type: "fill", source: "cp", minzoom: 8.5, paint: { "fill-color": "#000", "fill-opacity": 0 } });
      add({ id: "mun-hit", type: "fill", source: "mun", paint: { "fill-color": "#000", "fill-opacity": 0 } });

      // Interacción
      let hover = -1;
      map.on("mousemove", "cp-hit", (e) => {
        const id = e.features[0].id;
        if (id !== hover) { hover = id; map.setFilter("cp-hover", ["==", ["id"], id]); }
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "cp-hit", () => { hover = -1; map.setFilter("cp-hover", ["==", ["id"], -1]); map.getCanvas().style.cursor = ""; });
      map.on("mouseenter", "mun-hit", () => { if (map.getZoom() < 8.5) map.getCanvas().style.cursor = "pointer"; });
      map.on("mouseleave", "mun-hit", () => { map.getCanvas().style.cursor = ""; });
      map.on("click", (e) => {
        if (map.getZoom() >= 8.5) {
          const f = map.queryRenderedFeatures(e.point, { layers: ["cp-hit"] })[0];
          if (f) { abrirCP(porCP.get(f.properties.cp), e.lngLat, false); return; }
        }
        const m = map.queryRenderedFeatures(e.point, { layers: ["mun-hit"] })[0];
        if (m) abrirMun(porMun.get(m.properties.cvegeo), e.lngLat, false);
      });

      // Capas
      const vis = (ids, on) => ids.forEach((id) => map.setLayoutProperty(id, "visibility", on ? "visible" : "none"));
      const inund = ["inund-estado", ...capas.ciudades.map((c, i) => "inund-ciudad" + i)];
      $("c-inund").addEventListener("change", (e) => vis(inund, e.target.checked));
      $("c-mun").addEventListener("change", (e) => vis(["mun-fill"], e.target.checked));
      $("c-urb").addEventListener("change", (e) => vis(["urb-line"], e.target.checked));
      $("c-cp").addEventListener("change", (e) => map.setPaintProperty("cp-fill", "fill-opacity", e.target.checked ? ["interpolate", ["linear"], ["zoom"], 8.5, 0, 10, 0.45] : 0));

      leerHash();
    });

    function cpHTML(p) {
      const a = (p.asentamientos || "").split(";").map((s) => s.trim()).filter(Boolean);
      return `<div class="pop"><div class="pop-t">CP ${esc(p.cp)}</div>
        <div class="pop-m">${esc(p.municipio_sepomex || "Código sin registro en el catálogo vigente")}${p.zona ? " · " + esc(p.zona) : ""}</div>
        <div class="pop-big">${fmt(p.pct_inund)} %</div>
        <div class="pop-m">de su superficie en zona susceptible · ${fmt(p.inund_ha, 0)} de ${fmt(p.area_ha, 0)} ha</div>
        ${a.length ? `<div style="margin-top:8px"><b>Asentamientos (${a.length})</b><ul>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}</div>`;
    }
    function munHTML(p) {
      return `<div class="pop"><div class="pop-t">${esc(p.municipio)}</div>
        <div class="pop-m">Población 2020: ${fmt(p.pob2020, 0)}</div>
        <div class="pop-big">${fmt(p.pct_inund)} %</div>
        <div class="pop-m">de la superficie municipal (${fmt(p.inund_km2, 0)} de ${fmt(p.area_km2, 0)} km²)</div>
        ${p.urb_pct_inund != null ? `<div style="margin-top:6px">Dentro de sus localidades urbanas: <b>${fmt(p.urb_pct_inund)} %</b></div>` : ""}</div>`;
    }
    function mostrar(html, lngLat) {
      if (popup) popup.remove();
      popup = new maplibregl.Popup({ maxWidth: "300px", focusAfterOpen: false }).setLngLat(lngLat).setHTML(html).addTo(map);
    }
    function alMapa() {
      if (angosta()) $("mapa").scrollIntoView({ behavior: "smooth", block: "start" });
    }
    function abrirCP(f, lngLat, volar = true) {
      if (!f) return;
      const p = f.properties;
      map.setFilter("cp-sel", ["==", ["get", "cp"], p.cp]);
      if (volar) { alMapa(); map.fitBounds(bbox(f.geometry), { padding: 60, maxZoom: 14.5, duration: 900 }); }
      mostrar(cpHTML(p), lngLat || [p.lon, p.lat]);
      history.replaceState(null, "", "#cp=" + p.cp);
    }
    function abrirMun(f, lngLat, volar = true) {
      if (!f) return;
      const p = f.properties;
      if (volar) { alMapa(); map.fitBounds(bbox(f.geometry), { padding: 40, duration: 900 }); }
      mostrar(munHTML(p), lngLat || [p.lon, p.lat]);
      history.replaceState(null, "", "#mun=" + p.cvegeo);
    }
    function leerHash() {
      const h = decodeURIComponent(location.hash.slice(1));
      const [k, v] = h.split("=");
      if (k === "cp" && porCP.has(v)) abrirCP(porCP.get(v));
      if (k === "mun" && porMun.has(v)) abrirMun(porMun.get(v));
    }
    window.addEventListener("hashchange", leerHash);

    // Buscador: botón y tecla Enter, sin formulario
    const indice = cp.features.map((f) => ({ f, t: norm(f.properties.asentamientos) }));
    function buscar() {
      const q = norm($("q").value);
      const res = $("resultados");
      res.textContent = "";
      if (!q) return;
      let hits;
      if (/^\d{4,5}$/.test(q)) {
        const f = porCP.get(q.padStart(5, "0"));
        hits = f ? [{ f }] : [];
      } else if (/^\d{2,3}$/.test(q)) {
        hits = indice.filter((o) => o.f.properties.cp.startsWith(q));
      } else {
        hits = indice.filter((o) => o.t.includes(q));
      }
      if (!hits.length) {
        const d = document.createElement("div");
        d.className = "aviso";
        d.textContent = /^\d+$/.test(q) ? "Ese código postal no aparece en Coahuila." : "No encontré esa colonia. Prueba con una parte del nombre.";
        res.appendChild(d);
        return;
      }
      if (hits.length === 1) { abrirCP(hits[0].f); return; }
      hits.sort((a, b) => b.f.properties.pct_inund - a.f.properties.pct_inund);
      hits.slice(0, 12).forEach((o) => {
        const p = o.f.properties;
        const nombres = (p.asentamientos || "").split(";").map((s) => s.trim()).filter((s) => !/^\d/.test(q) && norm(s).includes(q)).slice(0, 3).join(", ");
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = `CP ${p.cp} · ${p.municipio_sepomex || "sin municipio"}${nombres ? " · " + nombres : ""} · ${fmt(p.pct_inund, 0)} %`;
        b.addEventListener("click", () => abrirCP(o.f));
        res.appendChild(b);
      });
      if (hits.length > 12) {
        const d = document.createElement("div");
        d.className = "aviso";
        d.textContent = `y ${hits.length - 12} más; escribe más letras para afinar.`;
        res.appendChild(d);
      }
    }
    $("buscar").addEventListener("click", buscar);
    $("q").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); buscar(); } });
    $("q").addEventListener("search", buscar);

    // Listas
    function fila(n, nombre, detalle, valor, max, alClic) {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      const sN = document.createElement("span"); sN.className = "n"; sN.textContent = n;
      const sNom = document.createElement("span"); sNom.className = "nom"; sNom.textContent = nombre;
      if (detalle) { const sm = document.createElement("small"); sm.textContent = detalle; sNom.appendChild(sm); }
      const sV = document.createElement("span"); sV.className = "v"; sV.textContent = fmt(valor, 0) + " %";
      const barra = document.createElement("span"); barra.className = "barra";
      const i = document.createElement("i"); i.style.width = Math.min(100, (100 * valor) / max) + "%"; barra.appendChild(i);
      b.append(sN, sNom, sV, barra);
      b.addEventListener("click", alClic);
      li.appendChild(b);
      return li;
    }
    const topCP = cp.features
      .filter((f) => f.properties.cve_mun === "030" && /Urbano/.test(f.properties.zona) && f.properties.area_ha >= 20)
      .sort((a, b) => b.properties.pct_inund - a.properties.pct_inund).slice(0, 12);
    const maxCP = topCP.length ? topCP[0].properties.pct_inund : 100;
    topCP.forEach((f, i) => {
      const a = (f.properties.asentamientos || "").split(";").map((s) => s.trim()).filter(Boolean);
      const det = a.slice(0, 3).join(", ") + (a.length > 3 ? ` y ${a.length - 3} más` : "");
      $("lista-cp").appendChild(fila(i + 1, "CP " + f.properties.cp, det, f.properties.pct_inund, maxCP, () => abrirCP(f)));
    });
    const munOrd = [...mun.features].sort((a, b) => b.properties.pct_inund - a.properties.pct_inund);
    const maxMun = munOrd[0].properties.pct_inund;
    munOrd.forEach((f, i) => $("lista-mun").appendChild(fila(i + 1, f.properties.municipio, "", f.properties.pct_inund, maxMun, () => abrirMun(f))));
  }

  iniciar().catch((e) => {
    console.error(e);
    const a = document.createElement("div");
    a.className = "aviso-mapa";
    a.textContent = "No se pudieron cargar los datos del mapa. Recarga la página.";
    $("mapa").appendChild(a);
  });
})();
