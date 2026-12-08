import test from "node:test";
import assert from "node:assert/strict";
import { locationReportHtml, esc } from "../location-report.mjs";
import { calcularLocationScore } from "../location-score.mjs";
import { params } from "../params-node.mjs";

const core = {
  ok: true, version_modelo: "0.2.0-sin-calibrar",
  demanda: { poblacion: 3707, ingreso_mediano: 64333, empleos: 4691, empleos_comida: 335, empleos_comercio: 600, gasto_residentes_usd: 5149916, gasto_trabajadores_usd: 5629200, gasto_total_usd: 10779116 },
  oferta: { restaurantes: 14, misma_cocina: 3, bares: 4, anclas: 6, ventas_estimadas_por_lugares_usd: 12600000, ventas_estimadas_por_empleos_usd: 18425000, ventas_usadas_usd: 18425000 },
  brecha: { razon_demanda_oferta: 0.585, score_0_10: 3.4, nivel: "baja" },
  evidencia: [{ fuente: "US Census Bureau", dataset: "ACS 5-year", version: "2023", url: "u", fecha_consulta: "2026-12-08T10:00:00.000Z" }],
  calidad: { datos: "completos", faltantes: [], advertencias: [], confianza_0_1: 1 },
};
const ls = calcularLocationScore({ core, senales: { flujo_peatonal_0_10: 3 }, manuales: {} }, params);
const base = { fecha: new Date("2026-12-08T12:00:00Z"), direccion: "1500 Marilla St, Dallas", cocina: "Pizza", cliente: "Ana", assetBase: "https://thetryla.app/", op: { overall10: 7.7, tierLabel: "Oportunidad moderada" }, core, ls };

test("incluye numeros clave, secciones y el formato Tryla", () => {
  const h = locationReportHtml(base);
  for (const s of ["Análisis de ubicación", "1500 Marilla St, Dallas", "Cocina: Pizza", "Cliente: Ana", "7.7 / 10", "3.4 / 10", "$10,779,116", "$18,425,000", "4,691", "0.58x", "Criterios del Location Score", "Fuentes de los datos", "US Census Bureau", "consultado 2026-12-08", "Los permisos y la autorización del propietario", "not endorsed or certified by the Census Bureau", "tryla_logo_full.png", "#06038D", "#F1F0FF"]) assert.ok(h.includes(s), "falta: " + s);
  assert.equal((h.match(/<tr><td>[^<]*<\/td><td class="r">\d+%<\/td>/g) || []).length, 8, "8 criterios");
});

test("score provisional: lo dice y lista los criterios sin valor", () => {
  const h = locationReportHtml(base);
  assert.ok(/Provisional/.test(h));
  assert.ok(/Criterios sin valor en el Location Score: flujo vehicular, costo de renta/.test(h));
  assert.ok(/se reescala con el 60% de los pesos/.test(h));
});

test("score completo no dice provisional", () => {
  const full = calcularLocationScore({ core, senales: { flujo_peatonal_0_10: 3 }, manuales: { flujo_vehicular: 8, renta: 7, accesibilidad: 9, infraestructura: 8 } }, params);
  const h = locationReportHtml({ ...base, ls: full });
  assert.ok(!/Provisional/.test(h));
  assert.ok(!/Criterios sin valor/.test(h));
});

test("escapa todo texto de datos (sin inyeccion de HTML)", () => {
  const mal = '<img src=x onerror=alert(1)>"&\'';
  const h = locationReportHtml({ ...base, direccion: mal, cliente: mal, cocina: mal, op: { overall10: 5, tierLabel: mal }, core: { ...core, evidencia: [{ fuente: mal, dataset: mal, version: mal }], calidad: { ...core.calidad, advertencias: [mal] } } });
  assert.ok(!h.includes("<img src=x"), "no debe quedar la etiqueta sin escapar");
  assert.ok(!/onerror=alert/.test(h.replace(/&lt;img src=x onerror=alert\(1\)&gt;/g, "")));
  assert.ok(h.includes("&lt;img src=x onerror=alert(1)&gt;&quot;&amp;&#39;"));
  assert.equal(esc(null), "");
});

test("sin motor (core null) y sin score: sigue generando el reporte y lo avisa", () => {
  const h = locationReportHtml({ ...base, core: null, ls: null });
  assert.ok(h.includes("No se pudo calcular el modelo de demanda vs oferta"));
  assert.ok(h.includes("7.7 / 10"));
  assert.ok(!h.includes("Criterios del Location Score"));
});

test("entrada vacia o rara no truena", () => {
  for (const d of [undefined, null, {}, { op: null }, { direccion: 5, fecha: "no-es-fecha" }]) assert.ok(locationReportHtml(d).includes("lir"));
});

test("sin assetBase usa el nombre en texto en vez de una imagen rota", () => {
  const h = locationReportHtml({ ...base, assetBase: "" });
  assert.ok(!h.includes("<img"));
  assert.ok(h.includes(">TRYLA<"));
});

test("faltantes del motor se muestran con nombre legible", () => {
  const h = locationReportHtml({ ...base, core: { ...core, calidad: { datos: "parciales", faltantes: ["acs", "empleos"], advertencias: [], confianza_0_1: 0.6 } } });
  assert.ok(h.includes("Falta: población e ingreso (Census), empleos (LODES)"));
});
