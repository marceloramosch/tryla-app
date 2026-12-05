# location-core: funcion atomica `analizarUbicacion`

Recibe `{ direccion, ciudad, zona?, estado?, cocina? }` y devuelve un JSON con el schema de `schema.json`.
Sin interfaz y sin efectos secundarios: los datos entran por proveedores inyectados (`providers/`).
Lo que no se pueda obtener **no se inventa**: queda en `calidad.faltantes`, y cada numero lleva su fuente en `evidencia`.

```
node run.mjs "1500 Marilla St" "Dallas" --estado TX --cocina "tacos / mexicana"
node --test tests/analyze-location.test.mjs tests/location-score.test.mjs
```

Variables opcionales de `run.mjs`: `CENSUS_API_KEY` (poblacion e ingreso), `SUPABASE_USER_JWT` (empleos desde Supabase)
o `JOBS_CSV` (empleos desde los CSV de LODES, sin base de datos). Las llaves privadas nunca van en este repositorio.

`model-params.json` tiene los parametros del modelo. **Son iniciales y no estan calibrados** (version `0.1.0-sin-calibrar`).
`examples/` tiene resultados reales (sin ACS, porque la llave del Censo vive en Supabase). Ver el plan de verificacion para calibrar.

## Piezas

- `analyze-location.mjs`: el motor (demanda vs oferta). Recibe los parametros por `opciones.params`; en Node se leen con `params-node.mjs`, en el navegador con `fetch("model-params.json")`.
- `location-score.mjs`: TRYLA Location Score (0-100, 8 criterios del plan). Criterios medidos, estimados o manuales; lo que falta no se inventa y el score queda provisional.
- `model-params.json`: todos los valores del modelo y los pesos del score. Cambiar uno cambia el resultado: subir la version.
- `schema.json` y `schema-location-score.json`: el formato de los resultados (el CRM los guarda tal cual).
- `providers/mapeo.mjs`: convierte cada fuente al formato del motor; lo usan los proveedores de Node y el CRM, para que lean igual.
- `examples/`: resultados reales; las pruebas verifican que cumplen el schema y que su score sale de sus propios numeros.

El CRM (`location-intel.js`) carga estos modulos al analizar un punto y muestra "Demanda vs oferta" y el Location Score debajo del Opportunity Score.
