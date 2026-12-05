import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { calcularLocationScore } from "../location-score.mjs";
import { analizarUbicacion } from "../analyze-location.mjs";
import { params } from "../params-node.mjs";
import { validar } from "./validate.mjs";

const schemaScore = JSON.parse(readFileSync(new URL("../schema-location-score.json", import.meta.url), "utf8"));
const unCriterio = (v) => calcularLocationScore({ manuales: { renta: v } }, { version: "t", location_score: { criterios: [{ id: "renta", nombre: "Renta", peso: 100, origen: "manual", fuente: "" }], umbral_alto: 80, umbral_medio: 65 } });

// Ejemplo del PDF (seccion 05): 9, 8, 9, 7, 8, 7, 9, 8 con pesos 25/15/15/10/10/10/10/5 = 83
const PDF = {
  core: { demanda: { empleos: 54000, ingreso_mediano: 84000 }, brecha: { score_0_10: 8 } },
  senales: { flujo_peatonal_0_10: 9 },
  manuales: { flujo_vehicular: 8, renta: 7, accesibilidad: 9, infraestructura: 8 },
};

test("los pesos del modelo suman 100", () => {
  assert.equal(params.location_score.criterios.reduce((a, c) => a + c.peso, 0), 100);
  assert.equal(params.location_score.criterios.length, 8);
});

test("reproduce el ejemplo del PDF: 83 puntos, nivel alto, sin faltantes", () => {
  const r = calcularLocationScore(PDF, params);
  assert.equal(r.score_0_100, 83);
  assert.equal(r.nivel, "alto");
  assert.equal(r.cobertura_pct, 100);
  assert.equal(r.provisional, false);
  assert.deepEqual(r.faltantes, []);
  assert.deepEqual(r.criterios.map((c) => c.puntos), [22.5, 12, 13.5, 7, 8, 7, 9, 4]);
});

test("sin los criterios manuales: score provisional reescalado, nunca inventa valores", () => {
  const r = calcularLocationScore({ core: PDF.core, senales: PDF.senales }, params);
  assert.equal(r.provisional, true);
  assert.deepEqual(r.faltantes, ["flujo_vehicular", "renta", "accesibilidad", "infraestructura"]);
  assert.equal(r.cobertura_pct, 60); // 25 + 15 + 10 + 10 = 60 de 100
  // (22.5 + 13.5 + 7 + 8) / 60 * 100 = 85
  assert.equal(r.score_0_100, 85);
  assert.ok(r.advertencias[0].includes("provisional"));
  assert.ok(r.criterios.filter((c) => c.origen === "manual").every((c) => c.valor_0_10 === null && c.puntos === null));
});

test("sin ningun dato: score null", () => {
  const r = calcularLocationScore({ core: null }, params);
  assert.equal(r.score_0_100, null);
  assert.equal(r.nivel, null);
  assert.equal(r.cobertura_pct, 0);
});

test("valores manuales invalidos se descartan (fuera de 0-10, texto, vacio)", () => {
  for (const malo of [11, -1, "abc", "", null, undefined, NaN]) {
    assert.equal(unCriterio(malo).score_0_100, null, `valor ${malo}`);
  }
  assert.equal(unCriterio("7.5").score_0_100, 75);
  assert.equal(unCriterio(0).score_0_100, 0);
});

test("limites de nivel: 80 alto, 79.9 medio, 65 medio, 64.9 bajo", () => {
  assert.equal(unCriterio(8).nivel, "alto");
  assert.equal(unCriterio(7.99).nivel, "medio");
  assert.equal(unCriterio(6.5).nivel, "medio");
  assert.equal(unCriterio(6.49).nivel, "bajo");
});

test("empleos e ingreso se topan en el valor pleno (nunca pasan de 10)", () => {
  const r = calcularLocationScore({ core: { demanda: { empleos: 900000, ingreso_mediano: 900000 }, brecha: { score_0_10: 10 } } }, params);
  const v = Object.fromEntries(r.criterios.map((c) => [c.id, c.valor_0_10]));
  assert.equal(v.concentracion_laboral, 10);
  assert.equal(v.capacidad_consumo, 10);
});

test("toda salida cumple schema-location-score.json", () => {
  for (const e of [PDF, { core: PDF.core }, { core: null }, {}]) assert.deepEqual(validar(calcularLocationScore(e, params), schemaScore), []);
});

test("es determinista", () => {
  assert.deepEqual(calcularLocationScore(PDF, params), calcularLocationScore(PDF, params));
});

// ---------- cambios del motor para el navegador ----------
const ev = (fuente) => ({ fuente, dataset: "d", version: "v", url: "u" });
const PUNTO = { lat: 32.7767, lon: -96.797 };

test("el motor exige los parametros (ya no lee JSON por su cuenta)", async () => {
  await assert.rejects(() => analizarUbicacion({ direccion: "x", ciudad: "y" }, {}), /parametros/);
});

test("con punto de mapa no pide ciudad, y acs porPunto se llama sin tract", async () => {
  let args = null;
  const acs = async (tract, punto) => { args = [tract, punto]; return { data: { poblacion: 1000, ingreso_mediano: 60000, anio: 2023 }, evidencia: ev("acs") }; };
  acs.porPunto = true;
  const proveedores = {
    geocode: async () => ({ data: { ...PUNTO, direccion_normalizada: "Punto en el mapa", tract: null, condado: null, confianza: 1 }, evidencia: ev("mapa") }),
    places: async () => ({ data: [], evidencia: ev("lugares") }),
    acs,
  };
  const r = await analizarUbicacion({ direccion: "Punto en el mapa", punto: PUNTO }, proveedores, { params });
  assert.equal(r.ok, true);
  assert.equal(args[0], null);
  assert.deepEqual(args[1], PUNTO);
  assert.equal(r.demanda.poblacion, 1000);
  // sin punto y sin ciudad sigue siendo invalida
  const mala = await analizarUbicacion({ direccion: "x" }, proveedores, { params });
  assert.equal(mala.error.codigo, "ENTRADA_INVALIDA");
});

test("sin tract y sin porPunto el motor sigue avisando que no hay poblacion", async () => {
  const proveedores = {
    geocode: async () => ({ data: { ...PUNTO, direccion_normalizada: "x", tract: null, condado: null, confianza: 1 }, evidencia: ev("g") }),
    acs: async () => { throw new Error("no deberia llamarse"); },
  };
  const r = await analizarUbicacion({ direccion: "x", ciudad: "y" }, proveedores, { params });
  assert.ok(r.calidad.faltantes.includes("acs"));
});

// ---------- los ejemplos reales sirven de control del modelo ----------
import { readdirSync } from "node:fs";
const schemaMotor = JSON.parse(readFileSync(new URL("../schema.json", import.meta.url), "utf8"));
const carpeta = new URL("../examples/", import.meta.url);
for (const archivo of readdirSync(carpeta).filter((f) => f.endsWith(".json"))) {
  test(`ejemplo ${archivo}: cumple schema.json y su score sale de sus propios numeros`, () => {
    const ej = JSON.parse(readFileSync(new URL(archivo, carpeta), "utf8"));
    assert.deepEqual(validar(ej, schemaMotor), []);
    if (ej.ok && ej.brecha && ej.brecha.score_0_10 != null) {
      const razon = ej.demanda.gasto_total_usd / ej.oferta.ventas_usadas_usd;
      const score = 10 / (1 + Math.exp(-params.pendiente_logistica * Math.log(razon / params.razon_equilibrio)));
      assert.ok(Math.abs(score - ej.brecha.score_0_10) <= 0.1, `${archivo}: ${score.toFixed(2)} vs ${ej.brecha.score_0_10}`);
    }
  });
}

// ---------- mapeos compartidos con el CRM ----------
import { mapearFilaEmpleos, mapearCobertura, mapearAcsCensusLookup } from "../providers/mapeo.mjs";

test("mapeo de empleos: sin bloques es null; con bloques convierte y fija el ano", () => {
  assert.equal(mapearFilaEmpleos({ jobs: 5, food_jobs: 1, retail_jobs: 2, blocks: 0 }), null);
  assert.equal(mapearFilaEmpleos(undefined), null);
  const r = mapearFilaEmpleos({ jobs: "191998", food_jobs: "14727", retail_jobs: "3446", blocks: "488" });
  assert.deepEqual(r.data, { empleos: 191998, empleos_comida: 14727, empleos_comercio: 3446, bloques: 488, anio: 2024 });
  assert.equal(r.evidencia.version, "2024");
});

test("mapeo de cobertura: encuentra la zona que contiene el punto", () => {
  const zonas = [{ area_name: "dallas-city", pulled_at: "2026-09-30T10:00:00Z", bbox: { south: 32.6, west: -97.0, north: 33.0, east: -96.5 } }];
  assert.equal(mapearCobertura(zonas, 32.78, -96.8).data.area_name, "dallas-city");
  assert.equal(mapearCobertura(zonas, 29.7, -95.3), null);
  assert.equal(mapearCobertura(null, 1, 1), null);
});

test("mapeo de census-lookup: poblacion, ingreso y ano; ingreso invalido queda null", () => {
  const r = mapearAcsCensusLookup({ population: 3707, medianIncome: 64333, year: 2023, demo: 50 });
  assert.deepEqual(r.data, { poblacion: 3707, ingreso_mediano: 64333, anio: 2023 });
  assert.equal(r.evidencia.version, "2023");
  assert.equal(mapearAcsCensusLookup({ population: 100, medianIncome: -1, year: 2023 }).data.ingreso_mediano, null);
  assert.equal(mapearAcsCensusLookup({ demo: 55 }), null);
  assert.equal(mapearAcsCensusLookup(null), null);
});
