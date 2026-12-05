// Funciones puras que convierten lo que devuelve cada fuente al formato { data, evidencia } del motor.
// Las comparten los proveedores de Node (providers/*.mjs) y el CRM en el navegador (location-intel.js),
// para que los dos lean los datos exactamente igual.
export const ANIO_LODES = 2024;

export const EVIDENCIA_LUGARES = {
  fuente: "OpenStreetMap via Geoapify", dataset: "li_places", version: "carga sep-oct 2026", url: "https://www.geoapify.com/places-api/",
};

// Fila de li_jobs_near: { jobs, food_jobs, retail_jobs, blocks }. Sin bloques = sin dato.
export function mapearFilaEmpleos(fila, anio = ANIO_LODES) {
  if (!fila || !(Number(fila.blocks) > 0)) return null;
  return {
    data: { empleos: Number(fila.jobs) || 0, empleos_comida: Number(fila.food_jobs) || 0, empleos_comercio: Number(fila.retail_jobs) || 0, bloques: Number(fila.blocks), anio },
    evidencia: { fuente: "US Census Bureau (LEHD)", dataset: "LODES8 WAC (S000, JT00)", version: String(anio), url: "https://lehd.ces.census.gov/data/lodes/" },
  };
}

// Zonas de li_coverage_areas: [{ area_name, bbox: {south,west,north,east}, pulled_at }].
export function mapearCobertura(zonas, lat, lon) {
  const z = (zonas || []).find((r) => r.bbox && lat >= r.bbox.south && lat <= r.bbox.north && lon >= r.bbox.west && lon <= r.bbox.east);
  if (!z) return null;
  return {
    data: { area_name: z.area_name, pulled_at: z.pulled_at },
    evidencia: { fuente: "Tryla", dataset: "li_coverage_areas", version: String(z.pulled_at).slice(0, 10), url: "supabase:li_coverage_areas" },
  };
}

// Respuesta de la Edge Function census-lookup: { population, medianIncome, year, demo }.
export function mapearAcsCensusLookup(body) {
  if (!body || !Number.isFinite(body.population)) return null;
  const anio = Number.isFinite(body.year) ? body.year : null;
  return {
    data: { poblacion: body.population, ingreso_mediano: Number.isFinite(body.medianIncome) && body.medianIncome > 0 ? body.medianIncome : null, anio },
    evidencia: { fuente: "US Census Bureau", dataset: "ACS 5-year (B01003, B19013)", version: String(anio == null ? "n/d" : anio), url: anio ? `https://api.census.gov/data/${anio}/acs/acs5` : "https://api.census.gov/data/" },
  };
}
