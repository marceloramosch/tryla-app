// ============================================================
//  locationReportHtml: reporte de una ubicacion (HTML listo para imprimir / guardar como PDF)
//
//  Funcion pura: recibe lo que ya calculo el analisis y devuelve el HTML (con su CSS). Todo texto que
//  viene de datos (direccion, cliente, fuentes, avisos) pasa por esc(); nada se inserta sin escapar.
//  Formato Tryla: barra azul arriba, logo, titulo en Sora azul marino, tablas lavanda y banda azul
//  marino al pie.
//
//  d = {
//    fecha, direccion, cocina, cliente, assetBase,      // assetBase: URL que termina en "/" donde esta assets/
//    op:   { overall10, tierLabel, nearbyCount },        // Opportunity Score del CRM (0-10)
//    core: resultado de analizarUbicacion | null,
//    ls:   resultado de calcularLocationScore | null,
//  }
// ============================================================
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ESC[c]);

const num = (n) => (typeof n === "number" && Number.isFinite(n) ? n : null);
const usd = (n) => (num(n) == null ? "—" : "$" + Math.round(n).toLocaleString("en-US"));
const int = (n) => (num(n) == null ? "—" : Math.round(n).toLocaleString("en-US"));
const dec = (n, d = 1) => (num(n) == null ? "—" : n.toFixed(d));

const NIVEL_LS = { alto: "Alto", medio: "Medio", bajo: "Bajo" };
const NIVEL_BRECHA = { alta: "alta", media: "media", baja: "baja" };
const ORIGEN = { medido: "Medido", estimado: "Estimado", manual: "Manual" };
const FALTANTE = {
  lugares: "lugares cercanos", cobertura: "cobertura de la zona", acs: "población e ingreso (Census)",
  empleos: "empleos (LODES)", ingreso: "ingreso mediano", lugares_en_radio: "lugares dentro del radio",
};

const CSS = `
.lir{font-family:'Barlow',Arial,sans-serif;color:#1A1A2E;width:100%;max-width:660px;margin:0 auto;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.lir *{box-sizing:border-box}
.lir .bar{height:7px;background:#5B54FF}
.lir .hd{display:flex;justify-content:space-between;align-items:flex-start;padding:12px 34px 4px}
.lir .hd img{height:34px;width:auto}
.lir .meta{text-align:right;font-size:10.5px;color:#5C6270;line-height:1.5}
.lir h1{font-family:'Sora',Arial,sans-serif;font-size:21px;color:#06038D;margin:4px 34px 2px;line-height:1.2}
.lir .sub{margin:0 34px 8px;font-size:12px;color:#5C6270;line-height:1.45}
.lir .sec{margin:9px 34px 0}
.lir h2{font-family:'Sora',Arial,sans-serif;font-size:12.5px;color:#06038D;margin:0 0 6px}
.lir table{width:100%;border-collapse:collapse;font-size:10.8px}
.lir th{background:#F1F0FF;color:#06038D;text-align:left;padding:3px 7px;border:1px solid #D6D3FF;font-weight:700}
.lir td{padding:3px 7px;border:1px solid #D6D3FF;vertical-align:top}
.lir .r{text-align:right}
.lir .kpis{display:flex;gap:9px}
.lir .kpi{flex:1;background:#F1F0FF;border:1px solid #D6D3FF;border-radius:8px;padding:7px 10px;min-width:0}
.lir .kpi b{display:block;font-family:'Sora',Arial,sans-serif;font-size:19px;color:#5B54FF;line-height:1.2}
.lir .kpi span{display:block;font-size:10px;color:#5C6270;line-height:1.35}
.lir .tag{display:inline-block;font-size:9px;font-weight:700;padding:1px 7px;border-radius:999px;text-transform:uppercase;letter-spacing:.03em}
.lir .t-medido{background:#DDF5E6;color:#0E7A3B}
.lir .t-estimado{background:#E6E4FF;color:#3B36D6}
.lir .t-manual{background:#FFF1D6;color:#8A5A00}
.lir .prov{background:#FFF1D6;color:#8A5A00}
.lir ul{margin:0;padding-left:16px;font-size:10.3px;line-height:1.42}
.lir .small{font-size:9.5px;color:#5C6270;line-height:1.5}
.lir .ft{background:#06038D;color:#fff;display:flex;justify-content:space-between;gap:16px;padding:10px 34px;font-size:9.5px;margin-top:12px;line-height:1.5}
.lir .ft div:last-child{text-align:right}
.lir tr{break-inside:avoid}
.lir .sec{break-inside:avoid}
`;

function kpi(valor, etiqueta, extra) {
  return `<div class="kpi"><b>${valor}</b><span>${etiqueta}</span>${extra ? `<span>${extra}</span>` : ""}</div>`;
}

export function locationReportHtml(d) {
  d = d || {};
  const op = d.op || {}, core = d.core && d.core.ok ? d.core : null, ls = d.ls || null;
  const fecha = d.fecha instanceof Date ? d.fecha : new Date(d.fecha || Date.now());
  const fechaTxt = isNaN(fecha) ? "" : fecha.toLocaleDateString("es-MX", { year: "numeric", month: "long", day: "numeric" });
  const base = String(d.assetBase || "");
  const logo = base ? `<img src="${esc(base)}assets/tryla_logo_full.png" alt="TRYLA">` : `<b style="font-family:Sora,Arial,sans-serif;color:#06038D;font-size:18px">TRYLA</b>`;
  const dem = core ? core.demanda || {} : {}, ofe = core ? core.oferta || {} : {}, bre = core ? core.brecha || {} : {}, cal = core ? core.calidad || {} : {};

  const kpis = [];
  if (ls) {
    kpis.push(kpi(ls.score_0_100 == null ? "—" : dec(ls.score_0_100, 1) + " / 100", "TRYLA Location Score",
      (ls.nivel ? "Nivel " + NIVEL_LS[ls.nivel].toLowerCase() : "") + (ls.provisional ? ` <span class="tag prov">Provisional</span>` : "")));
  }
  kpis.push(kpi(num(op.overall10) == null ? "—" : dec(op.overall10, 1) + " / 10", "Opportunity Score", esc(op.tierLabel || "")));
  if (core) {
    kpis.push(kpi(bre.score_0_10 == null ? "—" : dec(bre.score_0_10, 1) + " / 10", "Brecha demanda vs oferta", bre.nivel ? "Oportunidad " + NIVEL_BRECHA[bre.nivel] : "Datos insuficientes"));
    kpis.push(kpi(Math.round((cal.confianza_0_1 || 0) * 100) + "%", "Confianza de los datos", cal.datos ? "Datos " + esc(cal.datos) : ""));
  }

  let criterios = "";
  if (ls) {
    const filas = ls.criterios.map((c) => `<tr><td>${esc(c.nombre)}</td><td class="r">${esc(c.peso)}%</td><td class="r">${c.valor_0_10 == null ? "—" : dec(c.valor_0_10, 1)}</td><td class="r">${c.puntos == null ? "—" : dec(c.puntos, 1)}</td><td><span class="tag t-${esc(c.origen)}">${esc(ORIGEN[c.origen] || c.origen)}</span></td></tr>`).join("");
    criterios = `<div class="sec"><h2>Criterios del Location Score</h2>
      <table><thead><tr><th>Criterio</th><th class="r">Peso</th><th class="r">Valor 0-10</th><th class="r">Puntos</th><th>Origen</th></tr></thead><tbody>${filas}</tbody></table>
      <p class="small" style="margin:5px 0 0">Un valor mayor siempre es más favorable (también en renta y competencia). 80 a 100 alto, 65 a 79.9 medio, menos de 65 bajo.${ls.provisional ? ` Score provisional: faltan ${ls.faltantes.length} de ${ls.criterios.length} criterios y se reescala con el ${Math.round(ls.cobertura_pct)}% de los pesos.` : ""}</p></div>`;
  }

  let modelo = "";
  if (core) {
    const f = (a, b, c, e) => `<tr><td>${a}</td><td class="r">${b}</td><td>${c}</td><td class="r">${e}</td></tr>`;
    modelo = `<div class="sec"><h2>Demanda vs oferta (radio de ${esc(dec(1.5, 1))} millas)</h2>
      <table><thead><tr><th>Demanda</th><th class="r">Valor</th><th>Oferta</th><th class="r">Valor</th></tr></thead><tbody>
      ${f("Población del census tract", int(dem.poblacion), "Restaurantes cercanos", int(ofe.restaurantes))}
      ${f("Ingreso mediano por hogar", usd(dem.ingreso_mediano), "De la misma cocina", int(ofe.misma_cocina))}
      ${f("Empleos cercanos", int(dem.empleos), "Bares", int(ofe.bares))}
      ${f("Empleos de comida", int(dem.empleos_comida), "Anclas de tráfico", int(ofe.anclas))}
      ${f("Gasto de residentes", usd(dem.gasto_residentes_usd), "Ventas estimadas por lugares", usd(ofe.ventas_estimadas_por_lugares_usd))}
      ${f("Gasto de trabajadores", usd(dem.gasto_trabajadores_usd), "Ventas estimadas por empleos de comida", usd(ofe.ventas_estimadas_por_empleos_usd))}
      ${f("<b>Gasto total estimado</b>", "<b>" + usd(dem.gasto_total_usd) + "</b>", "<b>Ventas de la oferta usadas</b>", "<b>" + usd(ofe.ventas_usadas_usd) + "</b>")}
      </tbody></table>
      <p class="small" style="margin:5px 0 0">Razón demanda / oferta: <b>${bre.razon_demanda_oferta == null ? "—" : dec(bre.razon_demanda_oferta, 2) + "x"}</b> (1.00x = equilibrio). Son estimaciones del modelo ${esc(core.version_modelo)}, todavía sin calibrar con ventas reales.</p></div>`;
  } else {
    modelo = `<div class="sec"><h2>Demanda vs oferta</h2><p class="small">No se pudo calcular el modelo de demanda vs oferta para este análisis.</p></div>`;
  }

  const avisos = [];
  if (core) {
    (cal.advertencias || []).forEach((a) => avisos.push(a));
    const falt = (cal.faltantes || []).filter((x) => x !== "lugares_en_radio").map((x) => FALTANTE[x] || x);
    if (falt.length) avisos.push("Falta: " + falt.join(", ") + ". No se inventan datos.");
  }
  if (ls && ls.faltantes.length) {
    const nombres = ls.criterios.filter((c) => c.valor_0_10 == null).map((c) => c.nombre.toLowerCase());
    avisos.push("Criterios sin valor en el Location Score: " + nombres.join(", ") + ".");
  }
  const bloqueAvisos = avisos.length ? `<div class="sec"><h2>Lo que falta o conviene verificar</h2><ul>${avisos.map((a) => `<li>${esc(a)}</li>`).join("")}</ul></div>` : "";

  const fuentes = core && core.evidencia && core.evidencia.length
    ? `<div class="sec"><h2>Fuentes de los datos</h2><ul>${core.evidencia.map((e) => `<li>${esc(e.fuente)} — ${esc(e.dataset)} (${esc(e.version)})${e.fecha_consulta ? ", consultado " + esc(String(e.fecha_consulta).slice(0, 10)) : ""}</li>`).join("")}</ul></div>`
    : "";

  return `<div class="lir"><style>${CSS}</style>
<div class="bar"></div>
<div class="hd">${logo}<div class="meta">${esc(fechaTxt)}<br>1111 Ellenwood St, Dallas, TX 75217</div></div>
<h1>Análisis de ubicación</h1>
<p class="sub"><b>${esc(d.direccion || "")}</b><br>${d.cocina ? "Cocina: " + esc(d.cocina) : ""}${d.cocina && d.cliente ? " · " : ""}${d.cliente ? "Cliente: " + esc(d.cliente) : ""}</p>
<div class="sec"><div class="kpis">${kpis.join("")}</div></div>
${criterios}
${modelo}
${bloqueAvisos}
${fuentes}
<div class="sec"><h2>Notas</h2><ul>
<li>Los permisos y la autorización del propietario son obligatorios, sin importar el puntaje.</li>
<li>El flujo peatonal se estima con los lugares que generan tráfico cerca (gasolineras, bares, plazas, templos, estadios). No son conteos de personas.</li>
<li>Los pesos y valores del modelo son iniciales y deben calibrarse con ventas reales. Usa este reporte para comparar ubicaciones, no como promesa de ventas.</li></ul>
<p class="small" style="margin:6px 0 0">This product uses the Census Bureau Data API but is not endorsed or certified by the Census Bureau.</p></div>
<div class="ft"><div>Marcelo Ramos Schiaffino · +1 (645) 235-3186<br>marcelo.ramos@thetryla.com</div><div>Documento confidencial<br>Tryla · Location Intelligence</div></div>
</div>`;
}
