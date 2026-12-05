import { mapearFilaEmpleos } from "./mapeo.mjs";
// Empleos (LODES) desde Supabase con la funcion li_jobs_near. Requiere sesion (JWT de un usuario autenticado).
export function crearJobsRpc({ url, key, jwt, fetchImpl = fetch }) {
  return async function jobs(lat, lon, radio) {
    if (!jwt) throw new Error("Falta la sesion (JWT) para leer li_jobs");
    const res = await fetchImpl(`${url}/rest/v1/rpc/li_jobs_near`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_lat: lat, p_lon: lon, p_miles: radio }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(`li_jobs_near respondio ${res.status}`);
    return mapearFilaEmpleos((await res.json())[0]);
  };
}
