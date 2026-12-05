import { EVIDENCIA_LUGARES, mapearCobertura } from "./mapeo.mjs";
// Lugares (li_places) y zonas cubiertas (li_coverage_areas) desde Supabase.
// Usa la llave PUBLICA (anon): estas dos tablas son de lectura abierta.
const MI_POR_GRADO_LAT = 69;

async function leerTodo(fetchImpl, url, headers, pagina = 1000) {
  const filas = [];
  for (let off = 0; ; off += pagina) {
    const res = await fetchImpl(`${url}&limit=${pagina}&offset=${off}`, { headers, signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`Supabase respondio ${res.status}`);
    const lote = await res.json();
    filas.push(...lote);
    if (lote.length < pagina) return filas;
  }
}

export function crearSupabasePlaces({ url, key, fetchImpl = fetch }) {
  const headers = { apikey: key, Authorization: `Bearer ${key}` };
  let zonas = null;
  return {
    async places(lat, lon, radio) {
      const dLat = radio / MI_POR_GRADO_LAT;
      const dLon = radio / (MI_POR_GRADO_LAT * Math.cos((lat * Math.PI) / 180));
      const q = new URLSearchParams({ select: "category,cuisine,name,lat,lon", order: "id" });
      q.append("lat", `gte.${lat - dLat}`); q.append("lat", `lte.${lat + dLat}`);
      q.append("lon", `gte.${lon - dLon}`); q.append("lon", `lte.${lon + dLon}`);
      const data = await leerTodo(fetchImpl, `${url}/rest/v1/li_places?${q}`, headers);
      return {
        data,
        evidencia: EVIDENCIA_LUGARES,
      };
    },
    async coverage(lat, lon) {
      if (!zonas) zonas = await leerTodo(fetchImpl, `${url}/rest/v1/li_coverage_areas?select=area_name,bbox,pulled_at&order=area_name`, headers);
      return mapearCobertura(zonas, lat, lon);
    },
  };
}
