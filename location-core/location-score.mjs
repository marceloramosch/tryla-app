// ============================================================
//  calcularLocationScore: TRYLA Location Score (0-100)
//
//  Funcion pura (sin red, sin interfaz). Combina los criterios del plan de
//  Location Intelligence. Cada criterio vale de 0 a 10 (mayor = mas favorable)
//  y lleva su origen: medido (dato oficial), estimado (indirecto) o manual
//  (lo captura una persona). Lo que no tenga valor NO se inventa: se omite,
//  el score se reescala sobre los pesos disponibles y queda marcado como
//  provisional, con la lista de criterios faltantes.
//
//  entrada: { core, senales, manuales }
//    core      resultado de analizarUbicacion (o null)
//    senales   { flujo_peatonal_0_10 }  (lo calcula el CRM con los lugares cercanos)
//    manuales  { flujo_vehicular, renta, accesibilidad, infraestructura }  (0 a 10)
//  params: model-params.json (usa params.location_score)
// ============================================================
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const redondear = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const esNum = (v) => typeof v === "number" && Number.isFinite(v);
const dato = (v) => (v === "" || v == null ? null : Number(v));

export function valorDeCriterio(id, { core, senales, manuales }, cfg) {
  const m = manuales || {}, s = senales || {};
  switch (id) {
    case "flujo_peatonal": return esNum(s.flujo_peatonal_0_10) ? clamp(s.flujo_peatonal_0_10, 0, 10) : null;
    case "concentracion_laboral": {
      const e = core && core.demanda ? core.demanda.empleos : null;
      return esNum(e) ? clamp((e / cfg.empleos_pleno) * 10, 0, 10) : null;
    }
    case "capacidad_consumo": {
      const i = core && core.demanda ? core.demanda.ingreso_mediano : null;
      return esNum(i) && i > 0 ? clamp((i / cfg.ingreso_pleno_usd) * 10, 0, 10) : null;
    }
    case "competencia": {
      const b = core && core.brecha ? core.brecha.score_0_10 : null;
      return esNum(b) ? clamp(b, 0, 10) : null;
    }
    default: { // criterios manuales: flujo_vehicular, renta, accesibilidad, infraestructura
      const v = dato(m[id]);
      return esNum(v) && v >= 0 && v <= 10 ? v : null;
    }
  }
}

export function calcularLocationScore(entrada, params) {
  const cfg = params && params.location_score;
  if (!cfg || !Array.isArray(cfg.criterios)) throw new Error("Faltan params.location_score");
  const pesoTotal = cfg.criterios.reduce((a, c) => a + c.peso, 0);
  let pesoPresente = 0, puntos = 0;
  const criterios = [], faltantes = [];
  for (const c of cfg.criterios) {
    const v = valorDeCriterio(c.id, entrada || {}, cfg);
    const pts = v == null ? null : (c.peso * v) / 10;
    if (v == null) faltantes.push(c.id);
    else { pesoPresente += c.peso; puntos += pts; }
    criterios.push({
      id: c.id, nombre: c.nombre, peso: c.peso, origen: c.origen, fuente: c.fuente,
      valor_0_10: v == null ? null : redondear(v, 1),
      puntos: pts == null ? null : redondear(pts, 1),
    });
  }
  const cobertura = pesoTotal ? (pesoPresente / pesoTotal) * 100 : 0;
  const score = pesoPresente ? redondear((puntos / pesoPresente) * 100, 1) : null;
  const nivel = score == null ? null : score >= cfg.umbral_alto ? "alto" : score >= cfg.umbral_medio ? "medio" : "bajo";
  const advertencias = [];
  if (faltantes.length) advertencias.push(`Score provisional: faltan ${faltantes.length} de ${cfg.criterios.length} criterios; se reescala sobre el ${redondear(cobertura, 0)}% de los pesos.`);
  return {
    version_modelo: params.version,
    score_0_100: score,
    nivel,
    cobertura_pct: redondear(cobertura, 1),
    provisional: faltantes.length > 0,
    criterios,
    faltantes,
    advertencias,
  };
}
