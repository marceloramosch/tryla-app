// ===== TrylApp — Location Intelligence (demo module) =====
// This is a self-contained, illustrative scoring tool: no external APIs for the
// score itself, no real geographic/demographic data behind the numbers. Scores
// are generated from a deterministic hash of the address + cuisine, so the same
// input always returns the same result. Geocoding (turning the address into a
// map pin) IS real, via OpenStreetMap's free Nominatim service.
//
// Exposes window.TrylaLocationIntel so both the internal CRM (crm/index.html) and the
// client-facing TrylApp (index.html) can share the exact same scoring logic and
// map rendering instead of two copies drifting apart.
(function () {
  function hashString(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) {
      h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    var t = seed;
    return function () {
      t += 0x6d2b79f5;
      var r = Math.imul(t ^ (t >>> 15), t | 1);
      r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function scoreFor(address, cuisine) {
    var seed = hashString(address.trim().toLowerCase() + "|" + cuisine);
    var rand = mulberry32(seed);
    var traffic = Math.round(clamp(38 + rand() * 55 + rand() * 10, 8, 97));
    var competitorsNearby = Math.round(rand() * 9);
    var space = Math.round(clamp(100 - competitorsNearby * 9 - rand() * 12, 6, 96));
    var demo = Math.round(clamp(35 + rand() * 58, 10, 96));
    var gap = Math.round(clamp(30 + rand() * 62, 8, 97));
    var overall10 = (traffic * 0.3 + space * 0.25 + demo * 0.25 + gap * 0.2) / 10;
    return {
      traffic: traffic,
      space: space,
      competitorsNearby: competitorsNearby,
      demo: demo,
      gap: gap,
      overall10: Math.round(overall10 * 10) / 10,
    };
  }

  // Distancia en millas entre dos puntos lat/lon (formula haversine).
  function milesBetween(a, b) {
    var R = 3958.8;
    var dLat = (b.lat - a.lat) * Math.PI / 180;
    var dLon = (b.lon - a.lon) * Math.PI / 180;
    var lat1 = a.lat * Math.PI / 180, lat2 = b.lat * Math.PI / 180;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.asin(Math.sqrt(h));
  }

  var REAL_RADIUS_MILES = 1.5;
  // Empleos (Census LEHD LODES) dentro del radio que equivalen a demanda de gente "completa" (100).
  // Valor inicial: centro de Dallas ~192,000, Las Colinas ~63,000, Frisco ~18,000, Mesquite ~13,000. Ajustar con mas puntos.
  var JOBS_FULL = 60000;

  // ===== Motor location-core (demanda vs oferta + TRYLA Location Score) =====
  // Los modulos viven en /location-core/ y se cargan una sola vez, cuando hace falta.
  // Si no cargan (sin red, navegador viejo), todo lo demas sigue funcionando igual.
  // El ?v=... del propio script se reusa para que el codigo nuevo llegue junto con este archivo.
  var SELF_SRC = (document.currentScript && document.currentScript.src) || "";
  var coreLoad = null, coreMods = null;
  function loadCore() {
    if (coreLoad) return coreLoad;
    if (!SELF_SRC) { coreLoad = Promise.resolve(null); return coreLoad; }
    var q = SELF_SRC.indexOf("?") === -1 ? "" : SELF_SRC.slice(SELF_SRC.indexOf("?"));
    var u = function (file) { return new URL("location-core/" + file + q, SELF_SRC).href; };
    coreLoad = Promise.all([
      import(u("analyze-location.mjs")),
      import(u("location-score.mjs")),
      import(u("providers/mapeo.mjs")),
      import(u("location-report.mjs")),
      fetch(u("model-params.json")).then(function (r) { if (!r.ok) throw new Error("model-params.json " + r.status); return r.json(); }),
    ]).then(function (a) {
      coreMods = { analizar: a[0].analizarUbicacion, calcularScore: a[1].calcularLocationScore, mapeo: a[2], reportHtml: a[3].locationReportHtml, params: a[4] };
      return coreMods;
    }).catch(function (e) {
      console.warn("Motor location-core no disponible:", e);
      return null;
    });
    return coreLoad;
  }

  // Zonas de cobertura de lugares (li_coverage_areas): casi nunca cambian, se leen una vez por sesion.
  var coverageCache = null;
  async function loadCoverage(sbClient) {
    if (coverageCache) return coverageCache;
    var res = await sbClient.from("li_coverage_areas").select("area_name,bbox,pulled_at");
    if (res.error) throw res.error;
    coverageCache = res.data || [];
    return coverageCache;
  }

  // Corre el motor con los datos que scoreForReal YA trajo (no repite consultas).
  // Devuelve { core, locationScore } o null si el motor no esta disponible.
  async function runCore(sbClient, point, cuisine, address, got) {
    var cm = await loadCore();
    if (!cm) return null;
    var label = (address && String(address).trim()) || "Punto en el mapa";
    var acs = async function () { return cm.mapeo.mapearAcsCensusLookup(got.census); };
    acs.porPunto = true; // el tract se resolvio por coordenadas en census-lookup
    var proveedores = {
      geocode: async function () {
        return {
          data: { lat: point.lat, lon: point.lon, direccion_normalizada: label.slice(0, 200), tract: null, condado: null, confianza: 1 },
          evidencia: { fuente: "Punto elegido (mapa o dirección buscada)", dataset: "coordenadas", version: "n/a", url: "https://nominatim.openstreetmap.org/" },
        };
      },
      places: async function () { return { data: got.places, evidencia: cm.mapeo.EVIDENCIA_LUGARES }; },
      coverage: async function () { return cm.mapeo.mapearCobertura(await loadCoverage(sbClient), point.lat, point.lon); },
      acs: acs,
      jobs: async function () { return cm.mapeo.mapearFilaEmpleos(got.jobsRow); },
    };
    var core = await cm.analizar({ direccion: label.slice(0, 200), punto: point, cocina: cuisine || null }, proveedores, { params: cm.params });
    return core && core.ok ? core : null;
  }

  // TRYLA Location Score (0-100) a partir de un resultado de scoreForReal y los criterios manuales.
  // Se puede volver a llamar cada vez que cambia un valor manual, sin repetir el analisis.
  function locationScoreFor(r, manuales) {
    if (!coreMods || !r) return null;
    return coreMods.calcularScore({
      core: r.core || null,
      senales: { flujo_peatonal_0_10: r.real && typeof r.traffic === "number" ? r.traffic / 10 : null },
      manuales: manuales || {},
    }, coreMods.params);
  }

  // El <select> de cocina muestra la etiqueta traducida (ES/EN) como su
  // propio "value" — para comparar contra el tag cuisine=... de OpenStreetMap
  // (siempre en ingles, ej. "mexican", "bbq") hace falta este mapeo, ademas
  // del match directo por si acaso coinciden.
  var CUISINE_ALIASES = {
    "tacos / mexicana": ["mexican", "tex-mex", "taco"],
    "tacos / mexican": ["mexican", "tex-mex", "taco"],
    "bbq": ["barbecue", "bbq"],
    "café / postres": ["coffee_shop", "cafe", "dessert", "ice_cream"],
    "coffee / desserts": ["coffee_shop", "cafe", "dessert", "ice_cream"],
    "pizza": ["pizza"],
    "hamburguesas": ["burger"],
    "burgers": ["burger"],
    "asiática": ["asian", "chinese", "japanese", "thai", "vietnamese", "korean", "sushi"],
    "asian": ["asian", "chinese", "japanese", "thai", "vietnamese", "korean", "sushi"],
    "mariscos": ["seafood"],
    "seafood": ["seafood"],
    "vegana / saludable": ["vegan", "vegetarian", "healthy"],
    "vegan / healthy": ["vegan", "vegetarian", "healthy"],
  };

  // Todo el texto que arma este modulo (insights, tier, etiquetas del mapa)
  // vive aqui en vez de usar el sistema de traduccion de index.html — este
  // archivo lo comparte tambien crm/index.html (solo en espanol, sin toggle
  // de idioma), por eso cada funcion que genera texto recibe un "lang"
  // opcional y cae a espanol si no se lo mandan.
  var L10N = {
    es: {
      tier_high: "Alta oportunidad", tier_mid: "Oportunidad moderada", tier_low: "Requiere mas analisis",
      cat: {
        restaurant: "Restaurante", food_park: "Food park", construction: "Construcción nueva",
        fuel: "Gasolinera", worship: "Templo / iglesia", bar: "Bar / antro",
        mall: "Centro comercial", stadium: "Estadio", entertainment: "Cine / teatro", other: "Otro",
      },
      foodPark: function (n) { return n + (n === 1 ? " food park/food court cerca" : " food parks/food courts cerca") + " — gente que ya va especificamente a comer ahi, con hambre y lista para gastar. Mas trafico suele pesar mas que la competencia extra."; },
      bar: function (n) { return n + (n === 1 ? " bar cerca" : " bares cerca") + " — una de las mejores ubicaciones para un trailer en horario nocturno."; },
      noCompetition: function (radius) { return "No hay restaurantes ni food parks en " + radius + " millas a la redonda — zona sin competencia directa."; },
      restaurants: function (n, sameCuisine) { return n + " restaurante(s) cerca; " + sameCuisine + " del mismo tipo de cocina."; },
      construction: function (n) { return n + " obra(s) de construccion nueva cerca — senal de colonias/desarrollos en crecimiento."; },
      anchors: function (n) { return n + " otros puntos de interes cerca (gasolineras, templos, plazas, estadios, cines) que generan trafico peatonal."; },
      census: function (pop, income) { return "Zona censal con " + pop.toLocaleString("es-MX") + " habitantes y un ingreso mediano por hogar de $" + income.toLocaleString("es-MX") + " (datos del Census Bureau de USA)."; },
      jobs: function (n, food) { return "Alrededor de " + n.toLocaleString("es-MX") + " empleos a menos de " + REAL_RADIUS_MILES + " millas" + (food ? " (" + food.toLocaleString("es-MX") + " en comida y hospedaje)" : "") + ": gente que trabaja aqui y come fuera durante el dia (Census LODES)."; },
      trafficHigh: "Trafico peatonal y de vehiculos estimado como alto para este punto — buena exposicion para venta al paso.",
      trafficLow: "Trafico estimado bajo-medio. Conviene reforzar visibilidad (senalizacion, redes, horario) mas que depender solo de paso.",
      noCompetitorsEst: function (cuisine) { return "No se detectaron conceptos similares de " + cuisine + " cerca en este estimado — posible espacio abierto."; },
      lowCompetitorsEst: function (n) { return "Competencia directa estimada baja (" + n + " conceptos similares) — el mercado no esta saturado."; },
      someCompetitorsEst: function (n, cuisine) { return "Se estiman " + n + " conceptos similares de " + cuisine + " en la zona — diferenciacion de menu o precio sera clave."; },
      demoHighEst: "El perfil demografico estimado (densidad, ingreso, flujo de commuters) favorece este tipo de negocio.",
      gapHighEst: function (cuisine) { return "Brecha de oferta estimada alta para " + cuisine + " en esta zona frente a lo que ya existe."; },
      gapLowEst: function (cuisine) { return "La oferta de " + cuisine + " ya esta relativamente cubierta aqui — considera un angulo de menu distinto."; },
    },
    en: {
      tier_high: "High opportunity", tier_mid: "Moderate opportunity", tier_low: "Needs more analysis",
      cat: {
        restaurant: "Restaurant", food_park: "Food park", construction: "New construction",
        fuel: "Gas station", worship: "Place of worship", bar: "Bar / club",
        mall: "Shopping mall", stadium: "Stadium", entertainment: "Movie theater", other: "Other",
      },
      foodPark: function (n) { return n + (n === 1 ? " food park/food court nearby" : " food parks/food courts nearby") + " — people who already came specifically to eat, hungry and ready to spend. More foot traffic usually outweighs the extra competition."; },
      bar: function (n) { return n + (n === 1 ? " bar nearby" : " bars nearby") + " — one of the best spots for a trailer during night hours."; },
      noCompetition: function (radius) { return "No restaurants or food parks within " + radius + " miles — no direct competition in the area."; },
      restaurants: function (n, sameCuisine) { return n + " restaurant(s) nearby; " + sameCuisine + " of the same cuisine type."; },
      construction: function (n) { return n + " new construction project(s) nearby — a sign of growing neighborhoods/developments."; },
      anchors: function (n) { return n + " other points of interest nearby (gas stations, places of worship, plazas, stadiums, theaters) that drive foot traffic."; },
      census: function (pop, income) { return "Census area with " + pop.toLocaleString("en-US") + " residents and a median household income of $" + income.toLocaleString("en-US") + " (US Census Bureau data)."; },
      jobs: function (n, food) { return "About " + n.toLocaleString("en-US") + " jobs within " + REAL_RADIUS_MILES + " miles" + (food ? " (" + food.toLocaleString("en-US") + " in food and accommodation)" : "") + ": people who work here and eat out during the day (Census LODES)."; },
      trafficHigh: "Estimated foot and vehicle traffic is high for this spot — good exposure for walk-up sales.",
      trafficLow: "Estimated traffic is low-to-medium. Lean on visibility (signage, social media, hours) rather than just foot traffic.",
      noCompetitorsEst: function (cuisine) { return "No similar " + cuisine + " concepts detected nearby in this estimate — possible open space."; },
      lowCompetitorsEst: function (n) { return "Estimated direct competition is low (" + n + " similar concepts) — the market isn't saturated."; },
      someCompetitorsEst: function (n, cuisine) { return "An estimated " + n + " similar " + cuisine + " concepts in the area — menu or price differentiation will be key."; },
      demoHighEst: "The estimated demographic profile (density, income, commuter flow) favors this type of business.",
      gapHighEst: function (cuisine) { return "High estimated supply gap for " + cuisine + " in this area versus what already exists."; },
      gapLowEst: function (cuisine) { return cuisine + " supply is already relatively covered here — consider a different menu angle."; },
    },
  };
  function l10n(lang) { return L10N[lang === "en" ? "en" : "es"]; }

  // Score con datos reales de li_places (OpenStreetMap), si la zona ya fue
  // sincronizada. Regresa null si no hay cobertura ahi todavia — quien
  // llama debe caer de vuelta a scoreFor() (el estimado) en ese caso.
  // "sbClient" es el cliente de Supabase ya creado por quien llama
  // (index.html / crm/index.html), li_places es de lectura publica.
  var ANCHOR_CATEGORIES = ["fuel", "worship", "stadium", "mall", "entertainment"];

  // Calcula espacio/trafico/brecha a partir de los lugares reales cercanos
  // a un punto — compartido entre el analisis de un solo pin (scoreForReal)
  // y la cuadricula de oportunidad (plotOpportunityGrid), para que nunca se
  // desincronicen los criterios entre los dos.
  function computeDemandFactors(nearby, cuisine) {
    var restaurants = nearby.filter(function (p) { return p.category === "restaurant"; });
    var foodParks = nearby.filter(function (p) { return p.category === "food_park"; });
    var bars = nearby.filter(function (p) { return p.category === "bar"; });
    var construction = nearby.filter(function (p) { return p.category === "construction"; });
    var anchors = nearby.filter(function (p) { return ANCHOR_CATEGORIES.indexOf(p.category) !== -1; });
    var aliasKeywords = CUISINE_ALIASES[(cuisine || "").toLowerCase()] || [];
    var sameCuisine = restaurants.filter(function (p) {
      if (!p.cuisine) return false;
      var pc = p.cuisine.toLowerCase();
      if (aliasKeywords.some(function (k) { return pc.indexOf(k) !== -1; })) return true;
      return !!cuisine && pc.indexOf(cuisine.toLowerCase()) !== -1;
    });

    // Espacio vs competencia: un restaurante mas es competencia directa,
    // PERO un downtown con 200 restaurantes cerca no es "200 veces peor"
    // que uno con 20 — esa cantidad de restaurantes ES la prueba de que
    // ahi hay muchisima gente comiendo, no solo saturacion. Penalizacion
    // lineal normal hasta 20 restaurantes (zona ya calibrada contra datos
    // reales), y despues raiz cuadrada — cada restaurante extra pesa cada
    // vez menos. Un food park tampoco se castiga igual de fuerte aqui —
    // ahi abajo en "trafico" se refleja que lo que de verdad importa de un
    // food park es la cantidad de gente que atrae, no solo que haya mas
    // trailers. Pesos base calibrados contra una muestra real de 45 puntos
    // en Dallas, Chicago y Houston (restaurantes van de 0 a 268 cerca de
    // un punto cualquiera).
    var RESTAURANT_LINEAR_CAP = 20;
    var restaurantPenalty = restaurants.length <= RESTAURANT_LINEAR_CAP
      ? restaurants.length * 0.7
      : RESTAURANT_LINEAR_CAP * 0.7 + Math.sqrt(restaurants.length - RESTAURANT_LINEAR_CAP) * 3.4;
    var space = clamp(100 - restaurantPenalty - foodParks.length * 4, 10, 96);
    // Brecha de cocina: pocos sirviendo lo mismo cerca = brecha (oportunidad) alta.
    // Esta SI se queda estricta — muchos competidores de tu mismo tipo de
    // cocina especificamente es una señal real de que hace falta
    // diferenciarte, sin importar cuanta gente ande por la zona.
    var gap = clamp(100 - sameCuisine.length * 15, 10, 95);
    // Trafico/demanda: los bares pesan mas que una ancla generica — un
    // trailer afuera de un bar en la noche es de las mejores ubicaciones
    // que hay. Un food park cerca pesa todavia mas — es gente que ya fue
    // ahi especificamente a comer, con hambre y lista para gastar; eso
    // importa mas que contarlo solo como "mas competencia". Construccion
    // nueva cerca tambien suma — demanda futura (colonias/desarrollos). La
    // cantidad de restaurantes tambien suma aqui (con raiz cuadrada, para
    // que no dispare el numero sin control) — un corredor con 200
    // restaurantes es, el mismo, evidencia de trafico peatonal alto.
    var traffic = clamp(
      anchors.length * 2 + bars.length * 3 + foodParks.length * 12 + construction.length * 5 + Math.sqrt(restaurants.length) * 1.5,
      10,
      95
    );
    return {
      restaurants: restaurants, foodParks: foodParks, bars: bars, construction: construction,
      anchors: anchors, sameCuisine: sameCuisine, space: space, gap: gap, traffic: traffic,
    };
  }

  // Pisos de "alta demanda" — reglas de negocio explicitas, no solo
  // matematica del promedio ponderado: la cantidad de gente real compensa
  // casi cualquier otra cosa (competencia, brecha de nicho). Los dos pisos
  // escalan de forma continua dentro de su rango (nunca saltan de golpe a
  // un numero fijo) para que la diferencia entre "cumple apenas" y "cumple
  // por mucho" se siga notando en el score. "demo" puede venir null (la
  // cuadricula de oportunidad no hace una llamada a Census por celda) — en
  // ese caso el piso 1 solo se evalua con trafico.
  function applyHighDemandFloors(overall10, traffic, demo, nearby, point) {
    // 1) Zona de alta demanda en general (downtown, zonas muy saturadas de
    // trafico, o con poblacion real muy alta): piso de 8.0 a 9.0, segun que
    // tan por encima del umbral esta el tráfico o la demografia real.
    var HIGH_DEMAND_FLOOR_MIN = 8.0, HIGH_DEMAND_FLOOR_MAX = 9.0;
    if (traffic >= 85) {
      var trafficExcess = clamp((traffic - 85) / (95 - 85), 0, 1);
      overall10 = Math.max(overall10, HIGH_DEMAND_FLOOR_MIN + trafficExcess * (HIGH_DEMAND_FLOOR_MAX - HIGH_DEMAND_FLOOR_MIN));
    } else if (demo != null && demo >= 75) {
      var demoExcess = clamp((demo - 75) / (100 - 75), 0, 1);
      overall10 = Math.max(overall10, HIGH_DEMAND_FLOOR_MIN + demoExcess * (HIGH_DEMAND_FLOOR_MAX - HIGH_DEMAND_FLOOR_MIN));
    }

    // 2) Justo al lado de un ancla fuerte (gasolinera, plaza/mall o bar) a
    // menos de un cuarto de milla real — tráfico garantizado, todo el dia,
    // sin depender de que el resto de la zona tambien este saturada. Piso
    // mas bajo que el general de arriba (7.0 a 8.0) — una sola ancla pesa
    // menos que un cluster completo tipo downtown — escalando con la
    // distancia real al ancla mas cercana (mas cerca = mas alto).
    var PROXIMITY_CATEGORIES = ["fuel", "mall", "bar"];
    var PROXIMITY_RADIUS_MILES = 0.25;
    var PROXIMITY_FLOOR_MIN = 7.0, PROXIMITY_FLOOR_MAX = 8.0;
    var closeAnchors = nearby.filter(function (p) { return PROXIMITY_CATEGORIES.indexOf(p.category) !== -1; });
    if (closeAnchors.length) {
      var nearestAnchorMiles = Math.min.apply(null, closeAnchors.map(function (p) { return milesBetween(point, p); }));
      if (nearestAnchorMiles <= PROXIMITY_RADIUS_MILES) {
        var closeness = clamp(1 - nearestAnchorMiles / PROXIMITY_RADIUS_MILES, 0, 1);
        overall10 = Math.max(overall10, PROXIMITY_FLOOR_MIN + closeness * (PROXIMITY_FLOOR_MAX - PROXIMITY_FLOOR_MIN));
      }
    }
    return overall10;
  }

  async function scoreForReal(sbClient, point, cuisine, address) {
    var latDelta = REAL_RADIUS_MILES / 69;
    var lonDelta = REAL_RADIUS_MILES / (69 * Math.cos(point.lat * Math.PI / 180));
    var res = await sbClient
      .from("li_places")
      .select("category,cuisine,name,lat,lon")
      .gte("lat", point.lat - latDelta).lte("lat", point.lat + latDelta)
      .gte("lon", point.lon - lonDelta).lte("lon", point.lon + lonDelta);
    if (res.error || !res.data || !res.data.length) return null;

    var nearby = res.data.filter(function (p) { return milesBetween(point, p) <= REAL_RADIUS_MILES; });
    if (!nearby.length) return null;

    var f = computeDemandFactors(nearby, cuisine);

    // Demografico: poblacion e ingreso mediano real del census tract (US
    // Census Bureau, ACS5), via la Edge Function census-lookup. Si falla
    // (zona sin cobertura, Census caido, etc.) cae a un valor neutro — no
    // tira el resto del score real que ya calculamos arriba.
    var demo = 55;
    var censusBody = null, jobsRow = null;
    var censusPopulation = null;
    var censusIncome = null;
    try {
      // Si Census tarda mas de 8s (o se cuelga), seguimos con el valor
      // neutro en vez de dejar el score entero esperando para siempre.
      var censusTimeout = new Promise(function (resolve) { setTimeout(function () { resolve({ timedOut: true }); }, 8000); });
      var censusRes = await Promise.race([
        sbClient.functions.invoke("census-lookup", { body: { lat: point.lat, lon: point.lon } }),
        censusTimeout,
      ]);
      if (censusRes.timedOut) console.warn("Census tardo demasiado, uso demografico neutral.");
      if (!censusRes.timedOut && !censusRes.error && censusRes.data && typeof censusRes.data.demo === "number") {
        demo = censusRes.data.demo;
        censusPopulation = censusRes.data.population;
        censusIncome = censusRes.data.medianIncome;
        censusBody = censusRes.data;
      }
    } catch (e) {
      console.warn("Census no disponible, uso demografico neutral:", e);
    }

    // Demanda laboral (empleos cercanos, Census LEHD LODES) via la funcion SQL li_jobs_near.
    // Si la tabla/funcion aun no existe o falla, se ignora y el score queda como antes.
    var jobsTotal = null, jobsFood = null, jobsRetail = null, workScore = null;
    try {
      var jr = await sbClient.rpc("li_jobs_near", { p_lat: point.lat, p_lon: point.lon, p_miles: REAL_RADIUS_MILES });
      var jrow = !jr.error && Array.isArray(jr.data) ? jr.data[0] : null;
      if (jrow && Number(jrow.blocks) > 0) {
        jobsRow = jrow;
        jobsTotal = Number(jrow.jobs) || 0;
        jobsFood = Number(jrow.food_jobs) || 0;
        jobsRetail = Number(jrow.retail_jobs) || 0;
        workScore = clamp(jobsTotal / JOBS_FULL * 100, 0, 100);
        // Una zona es fuerte si mucha gente VIVE o TRABAJA ahi (la mayor de las dos), junto con el ingreso.
        var popScore = censusPopulation != null ? clamp(censusPopulation / 8000 * 100, 0, 100) : 0;
        var incomeScore = censusIncome != null ? clamp(censusIncome / 120000 * 100, 0, 100) : 55;
        demo = Math.round((Math.max(popScore, workScore) + incomeScore) / 2);
      }
    } catch (e) {
      console.warn("Empleos (LODES) no disponibles, se usa solo el Census residencial:", e);
    }

    var overall10 = (f.traffic * 0.3 + f.space * 0.25 + demo * 0.25 + f.gap * 0.2) / 10;
    overall10 = applyHighDemandFloors(overall10, f.traffic, demo, nearby, point);

    // Motor location-core: demanda vs oferta con fuentes. Si falla no afecta el score de arriba.
    var core = null;
    try {
      core = await runCore(sbClient, point, cuisine, address, { places: res.data, census: censusBody, jobsRow: jobsRow });
    } catch (e) {
      console.warn("Motor location-core fallo, se muestra solo el score de siempre:", e);
    }

    return {
      core: core,
      traffic: Math.round(f.traffic),
      space: Math.round(f.space),
      competitorsNearby: f.restaurants.length,
      demo: Math.round(demo),
      gap: Math.round(f.gap),
      overall10: Math.round(overall10 * 10) / 10,
      real: true,
      nearby: nearby,
      nearbyCount: nearby.length,
      anchorCount: f.anchors.length,
      barCount: f.bars.length,
      restaurantCount: f.restaurants.length,
      sameCuisineCount: f.sameCuisine.length,
      foodParkCount: f.foodParks.length,
      constructionCount: f.construction.length,
      censusPopulation: censusPopulation,
      censusIncome: censusIncome,
      jobsNearby: jobsTotal,
      foodJobsNearby: jobsFood,
      retailJobsNearby: jobsRetail,
      workScore: workScore,
    };
  }

  // Frases de insight especificas para el score real (a diferencia de
  // insightsFor(), que es generica y trabaja con el estimado simulado).
  function insightsForReal(r, lang) {
    var s = l10n(lang);
    var out = [];
    if (r.foodParkCount > 0) out.push(s.foodPark(r.foodParkCount));
    if (r.barCount > 0) out.push(s.bar(r.barCount));
    if (r.restaurantCount === 0 && r.foodParkCount === 0) {
      out.push(s.noCompetition(REAL_RADIUS_MILES));
    } else if (r.restaurantCount > 0) {
      out.push(s.restaurants(r.restaurantCount, r.sameCuisineCount));
    }
    if (r.constructionCount > 0) out.push(s.construction(r.constructionCount));
    if (r.anchorCount > 0) out.push(s.anchors(r.anchorCount));
    if (r.censusPopulation != null && r.censusIncome != null) {
      out.push(s.census(r.censusPopulation, Math.round(r.censusIncome)));
    }
    if (r.jobsNearby != null && r.jobsNearby > 0 && s.jobs) out.push(s.jobs(r.jobsNearby, r.foodJobsNearby));
    return out;
  }

  function tier(overall10, lang) {
    var s = l10n(lang);
    if (overall10 >= 8) return { label: s.tier_high, cls: "high", color: "#1CAD5A" };
    if (overall10 >= 6) return { label: s.tier_mid, cls: "mid", color: "#E0A94C" };
    return { label: s.tier_low, cls: "low", color: "#C0392B" };
  }

  function insightsFor(r, cuisine, lang) {
    var s = l10n(lang);
    var cuisineLabel = (cuisine || "").toLowerCase();
    var list = [];
    if (r.traffic >= 70) list.push(s.trafficHigh);
    else if (r.traffic < 45) list.push(s.trafficLow);
    if (r.competitorsNearby === 0) list.push(s.noCompetitorsEst(cuisineLabel));
    else if (r.competitorsNearby <= 2) list.push(s.lowCompetitorsEst(r.competitorsNearby));
    else list.push(s.someCompetitorsEst(r.competitorsNearby, cuisineLabel));
    if (r.demo >= 70) list.push(s.demoHighEst);
    if (r.gap >= 70) list.push(s.gapHighEst(cuisineLabel));
    else if (r.gap < 40) list.push(s.gapLowEst(cuisineLabel));
    return list;
  }

  // Real geocoding via OpenStreetMap Nominatim (free, no key). Returns
  // {lat, lon, label} or null if the address can't be resolved.
  async function geocode(address) {
    var url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q=" + encodeURIComponent(address);
    try {
      var res = await fetch(url, { headers: { Accept: "application/json" } });
      var data = await res.json();
      if (!data || !data[0]) return null;
      return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon), label: data[0].display_name };
    } catch (e) {
      return null;
    }
  }

  // Lat/lon -> direccion legible. Se usa cuando el usuario da click directo
  // en el mapa en vez de escribir una direccion.
  async function reverseGeocode(lat, lon) {
    var url = "https://nominatim.openstreetmap.org/reverse?format=json&lat=" + lat + "&lon=" + lon;
    try {
      var res = await fetch(url, { headers: { Accept: "application/json" } });
      var data = await res.json();
      return (data && data.display_name) || null;
    } catch (e) {
      console.warn("Reverse geocode (Nominatim) fallo, muestro coordenadas:", e);
      return null;
    }
  }

  // Leaflet loads via a static <script>/<link> tag in the page's <head> (same
  // page, before this file) — far more reliable than injecting it at call
  // time. This just waits for it to be ready, with a short-lived fallback
  // dynamic load in case the static tags are ever missing from a page.
  function ensureLeaflet() {
    if (window.L) return Promise.resolve();
    if (window.__leafletLoading) return window.__leafletLoading;
    window.__leafletLoading = new Promise(function (resolve, reject) {
      var tries = 0;
      var poll = setInterval(function () {
        if (window.L) {
          clearInterval(poll);
          resolve();
          return;
        }
        tries++;
        if (tries > 100) {
          clearInterval(poll);
          // Static tag never showed up — fall back to a dynamic load.
          var script = document.createElement("script");
          script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        }
      }, 30);
    });
    return window.__leafletLoading;
  }

  function trailerDivIcon(scoreObj) {
    var t = tier(scoreObj.overall10);
    var html =
      '<div class="tli-marker-wrap">' +
        '<div class="tli-marker-badge" style="background:' + t.color + '">' + scoreObj.overall10.toFixed(1) + '</div>' +
        '<svg class="tli-marker-trailer" width="46" height="30" viewBox="0 0 92 60" xmlns="http://www.w3.org/2000/svg">' +
          '<rect x="4" y="10" width="72" height="34" rx="4" fill="#5B54FF"/>' +
          '<rect x="4" y="10" width="72" height="10" fill="#3B36D6"/>' +
          '<rect x="12" y="24" width="20" height="14" rx="1.5" fill="#EAF6FF"/>' +
          '<rect x="38" y="22" width="18" height="18" rx="4" fill="#3B36D6"/>' +
          '<g transform="translate(37.2,21.9) scale(0.152)">' +
            '<polygon points="21.6,25.8 98.3,25.8 106.9,45.0 30.2,45.0" fill="#fff"/>' +
            '<polygon points="57.9,45.0 79.2,45.0 100.5,94.2 79.2,94.2" fill="#fff"/>' +
          '</g>' +
          '<rect x="76" y="16" width="10" height="20" rx="2" fill="#3B36D6"/>' +
          '<line x1="0" y1="44" x2="4" y2="44" stroke="#171433" stroke-width="3"/>' +
          '<circle cx="20" cy="48" r="7" fill="#171433"/><circle cx="20" cy="48" r="3" fill="#8B87A6"/>' +
          '<circle cx="56" cy="48" r="7" fill="#171433"/><circle cx="56" cy="48" r="3" fill="#8B87A6"/>' +
        '</svg>' +
      '</div>';
    return window.L.divIcon({ html: html, className: "tli-marker", iconSize: [72, 60], iconAnchor: [36, 50] });
  }

  var mapInstances = new WeakMap();
  // Dallas, TX — centro por defecto del mapa cuando aun no hay direccion
  // ni pin (nuestro mercado base hoy).
  var DEFAULT_CENTER = { lat: 32.7767, lon: -96.797 };

  var EXPAND_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#171433" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>';
  var COLLAPSE_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#171433" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/></svg>';

  // Boton para ver el mapa a pantalla completa con un click — clave en
  // movil, donde el mapa embebido es chico. Alterna una clase CSS en el
  // contenedor (position:fixed cubriendo toda la pantalla) y le pide a
  // Leaflet que recalcule su tamano despues del cambio.
  function addExpandControl(map, container) {
    var L = window.L;
    var ExpandControl = L.Control.extend({
      options: { position: "topright" },
      onAdd: function () {
        var btn = L.DomUtil.create("button", "tli-expand-btn");
        btn.type = "button";
        btn.innerHTML = EXPAND_ICON;
        btn.setAttribute("aria-label", "Expandir mapa");
        L.DomEvent.disableClickPropagation(btn);

        function setFullscreen(isFull) {
          container.classList.toggle("tli-map-fullscreen", isFull);
          btn.innerHTML = isFull ? COLLAPSE_ICON : EXPAND_ICON;
          btn.setAttribute("aria-label", isFull ? "Cerrar mapa completo" : "Expandir mapa");
          document.body.classList.toggle("tli-map-open", isFull);
          requestAnimationFrame(function () { map.invalidateSize(); });
        }

        L.DomEvent.on(btn, "click", function () {
          setFullscreen(!container.classList.contains("tli-map-fullscreen"));
        });
        // Tecla Escape como salida de emergencia, por si en algun momento
        // el boton de cerrar no es facil de encontrar/tocar.
        document.addEventListener("keydown", function (e) {
          if (e.key === "Escape" && container.classList.contains("tli-map-fullscreen")) {
            setFullscreen(false);
          }
        });
        return btn;
      },
    });
    map.addControl(new ExpandControl());
  }

  // Fuerza a Leaflet a recalcular su tamano. Necesario cuando el mapa se
  // monta mientras su contenedor esta oculto (display:none) — por ejemplo,
  // la pestana de Location Intelligence cuando Home es la pestana activa
  // por default. Sin esto, Leaflet calcula un tamano de 0 al montarse y el
  // grid de tiles queda roto/parcial hasta que algo (como redimensionar la
  // ventana) lo fuerce a recalcular. Quien llama debe invocar esto cuando
  // el contenedor del mapa se vuelve visible (ej. al cambiar de pestana).
  function invalidateMap(container) {
    var map = mapInstances.get(container);
    if (map) map.invalidateSize();
  }

  // Mounts (or reuses) a Leaflet map in `container`. With a `point`, flies to
  // {lat, lon} and drops an animated trailer marker badged with the score.
  // Without one, shows a pickable base map centered on Dallas. Safe to call
  // again on the same container for a new analysis — it reuses the map
  // instance. `onPick(point)` (optional) fires once per map instance when
  // the user clicks anywhere on the map to drop/move the pin themselves.
  async function mountMap(container, point, scoreObj, onPick) {
    await ensureLeaflet();
    var L = window.L;
    var center = point || DEFAULT_CENTER;
    var zoom = point ? 15 : 11;
    var map = mapInstances.get(container);
    if (!map) {
      map = L.map(container, { zoomControl: true, attributionControl: true }).setView([center.lat, center.lon], zoom);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap",
      }).addTo(map);
      addExpandControl(map, container);
      mapInstances.set(container, map);
    } else {
      map.invalidateSize();
      map.flyTo([center.lat, center.lon], zoom, { duration: 0.8 });
      if (map.__trailerMarker) { map.removeLayer(map.__trailerMarker); map.__trailerMarker = null; }
    }
    if (point) {
      var marker = L.marker([point.lat, point.lon], { icon: trailerDivIcon(scoreObj) }).addTo(map);
      map.__trailerMarker = marker;
      setTimeout(function () {
        var el = marker.getElement();
        if (el) el.classList.add("tli-drop-in");
      }, 30);
    }
    if (onPick && !map.__pickWired) {
      map.__pickWired = true;
      map.on("click", function (e) {
        onPick({ lat: e.latlng.lat, lon: e.latlng.lng });
      });
    }
    return map;
  }

  var nearbyLayers = new WeakMap();
  // Un color distinto por categoria, para poder diferenciarlas de un
  // vistazo en el mapa (no solo con el nombre al pasar el mouse).
  var CATEGORY_COLORS = {
    restaurant: "#C0392B",
    food_park: "#7A0C0C",
    construction: "#E0A94C",
    fuel: "#2D7DD2",
    worship: "#8E44AD",
    bar: "#D6336C",
    mall: "#E67E22",
    stadium: "#16A085",
    entertainment: "#34495E",
    other: "#8B87A6",
  };
  // Glyphs chicos y rellenos (no de linea) — a 13px adentro de un circulo de
  // 22px, un icono de trazos finos no se alcanza a leer; uno solido si.
  var CATEGORY_ICONS = {
    restaurant: '<path fill="#fff" d="M7 2a1 1 0 0 1 1 1v5.17a2 2 0 0 1-.59 1.41L6 11v10a1 1 0 0 1-2 0V11L2.59 9.58A2 2 0 0 1 2 8.17V3a1 1 0 0 1 2 0v5h1V3a1 1 0 0 1 1-1h1zM16 2c-1.66 0-3 2.24-3 5s1.34 5 3 5v9a1 1 0 0 0 2 0V3a1 1 0 0 0-2-1z"/>',
    fuel: '<path fill="#fff" d="M14 3H6a1 1 0 0 0-1 1v16h10V9h1a2 2 0 0 1 2 2v5.5a1.5 1.5 0 0 0 3 0V8l-3-3v2a1 1 0 0 1-1 1h-1V4a1 1 0 0 0-1-1zM7 6h5v4H7V6z"/>',
    worship: '<path fill="#fff" d="M13 2h-2v3H8v2h3v3H8v2h3v8h2v-8h3v-2h-3V7h3V5h-3V2z"/>',
    bar: '<path fill="#fff" d="M4 4h16l-7 8v6h4v2H7v-2h4v-6L4 4zm3.2 2 3.4 3.9L14 6H7.2z"/>',
    mall: '<path fill="#fff" d="M7 7V6a5 5 0 0 1 10 0v1h2l1 14H4L5 7h2zm2 0h6V6a3 3 0 0 0-6 0v1z"/>',
    stadium: '<path fill="#fff" d="M12 4c-5 0-9 2.2-9 5v6c0 2.8 4 5 9 5s9-2.2 9-5V9c0-2.8-4-5-9-5zm0 2c4.2 0 7 1.7 7 3s-2.8 3-7 3-7-1.7-7-3 2.8-3 7-3z"/>',
    entertainment: '<path fill="#fff" d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm-2 5.5 6 3.5-6 3.5v-7z"/>',
    construction: '<path fill="#fff" d="M12 3 2 21h20L12 3zm-1 8h2v4h-2v-4zm0 5h2v2h-2v-2z"/>',
    other: '<circle fill="#fff" cx="12" cy="12" r="5"/>',
  };
  CATEGORY_ICONS.food_park = CATEGORY_ICONS.restaurant;

  function nearbyDivIcon(category) {
    var color = CATEGORY_COLORS[category] || CATEGORY_COLORS.other;
    var glyph = CATEGORY_ICONS[category] || CATEGORY_ICONS.other;
    var html =
      '<div class="tli-poi-marker" style="background:' + color + '">' +
        '<svg viewBox="0 0 24 24" width="13" height="13">' + glyph + "</svg>" +
      "</div>";
    return window.L.divIcon({ html: html, className: "tli-poi-icon", iconSize: [22, 22], iconAnchor: [11, 11] });
  }

  function nearbyTooltipText(p, lang) {
    var cat = l10n(lang).cat;
    var catLabel = cat[p.category] || cat.other;
    if (!p.name) return catLabel;
    if (p.category === "restaurant" && p.cuisine) return p.name + " · " + p.cuisine;
    return p.name + " · " + catLabel;
  }

  // Pinta los lugares reales cercanos (competencia, food parks, construccion,
  // anclas de trafico) con un icono por categoria alrededor del pin
  // principal — para poder VER el panorama (que es cada cosa, y el nicho de
  // cada restaurante) y no solo leer el score. Reemplaza la capa anterior
  // si ya existia (evita duplicados al re-analizar en el mismo mapa).
  function plotNearby(map, nearby, lang) {
    var L = window.L;
    var old = nearbyLayers.get(map);
    if (old) map.removeLayer(old);
    if (!nearby || !nearby.length) return;
    var group = L.layerGroup();
    nearby.forEach(function (p) {
      var marker = L.marker([p.lat, p.lon], { icon: nearbyDivIcon(p.category) });
      marker.bindTooltip(nearbyTooltipText(p, lang), { direction: "top" });
      group.addLayer(marker);
    });
    group.addTo(map);
    nearbyLayers.set(map, group);
  }

  function getMap(container) {
    return mapInstances.get(container);
  }

  var opportunityLayers = new WeakMap();
  var OPPORTUNITY_GRID_STEP_MILES = 0.3;
  var OPPORTUNITY_MAX_CELLS = 700;
  var OPPORTUNITY_THRESHOLD = 8;

  function clearOpportunityGrid(map) {
    var old = opportunityLayers.get(map);
    if (old) {
      map.removeLayer(old);
      opportunityLayers.delete(map);
    }
  }

  // Pinta en verde las zonas (dentro de lo visible del mapa) donde el score
  // de oportunidad para "cuisine" daria 8-10. Jala los lugares reales UNA
  // sola vez para todo el area visible (no uno por celda) y calcula cada
  // celda en memoria con computeDemandFactors/applyHighDemandFloors — los
  // mismos criterios que usa el analisis de un solo pin. No hace una
  // llamada a Census por celda (seria demasiado lento: cientos de celdas x
  // una llamada externa cada una) — por eso el demografico se deja fuera
  // aqui y se reescalan los otros 3 pesos para que sigan sumando 100%.
  async function plotOpportunityGrid(sbClient, map, cuisine) {
    var L = window.L;
    var bounds = map.getBounds();
    var south = bounds.getSouth(), north = bounds.getNorth();
    var west = bounds.getWest(), east = bounds.getEast();

    // Se agranda el area de busqueda por el radio de analisis, para que las
    // celdas cerca del borde visible tambien vean todo su radio de lugares
    // reales (si no, saldrian con menos "nearby" del que en realidad hay).
    var latPad = REAL_RADIUS_MILES / 69;
    var midLat = (south + north) / 2;
    var lonPad = REAL_RADIUS_MILES / (69 * Math.cos(midLat * Math.PI / 180));

    var res = await sbClient
      .from("li_places")
      .select("category,cuisine,lat,lon")
      .gte("lat", south - latPad).lte("lat", north + latPad)
      .gte("lon", west - lonPad).lte("lon", east + lonPad);
    if (res.error || !res.data) throw res.error || new Error("No se pudieron cargar los lugares reales.");
    var allPlaces = res.data;

    var latStep = OPPORTUNITY_GRID_STEP_MILES / 69;
    var lonStep = OPPORTUNITY_GRID_STEP_MILES / (69 * Math.cos(midLat * Math.PI / 180));

    var cells = [];
    for (var lat = south; lat <= north && cells.length < OPPORTUNITY_MAX_CELLS; lat += latStep) {
      for (var lon = west; lon <= east && cells.length < OPPORTUNITY_MAX_CELLS; lon += lonStep) {
        cells.push({ lat: lat, lon: lon });
      }
    }

    var group = L.layerGroup();
    cells.forEach(function (cell) {
      var nearbyAtCell = allPlaces.filter(function (p) { return milesBetween(cell, p) <= REAL_RADIUS_MILES; });
      if (!nearbyAtCell.length) return;
      var f = computeDemandFactors(nearbyAtCell, cuisine);
      // Pesos originales sin demografico (0.3 trafico / 0.25 espacio / 0.2
      // brecha, de 0.75 en total) reescalados para que sumen 1 otra vez.
      var overallNoDemo = (f.traffic * 0.4 + f.space * (0.25 / 0.75) + f.gap * (0.2 / 0.75)) / 10;
      overallNoDemo = applyHighDemandFloors(overallNoDemo, f.traffic, null, nearbyAtCell, cell);
      if (overallNoDemo >= OPPORTUNITY_THRESHOLD) {
        var marker = L.circleMarker([cell.lat, cell.lon], {
          radius: 16,
          stroke: false,
          fillColor: "#1CAD5A",
          fillOpacity: 0.3,
          interactive: false,
        });
        group.addLayer(marker);
      }
    });

    clearOpportunityGrid(map);
    group.addTo(map);
    opportunityLayers.set(map, group);
    return { cellsChecked: cells.length, cellsGreen: group.getLayers().length };
  }


  // ===== Mapa de calor (capas: empleos, empleos de comida, lugares que generan trafico, competencia) =====
  // Capa propia sobre canvas (sin plugins externos). Los datos se piden solo para lo que se ve en el mapa
  // y solo a partir de cierto acercamiento, para que no se ponga lenta.
  var HEAT_MIN_ZOOM = 12;
  var HEAT_PAGE = 1000;
  var HEAT_KINDS = {
    jobs: {
      label: "Empleos", origin: "medido", maxPages: 6, radiusM: 330,
      source: "Census LEHD LODES 2024. Muestra donde trabaja la gente, no por donde pasa.",
      unit: "bloques", note: "los bloques con mas empleos de la vista",
    },
    foodjobs: {
      label: "Empleos de comida", origin: "medido", maxPages: 6, radiusM: 330,
      source: "Census LEHD LODES 2024, alojamiento y servicio de comida. Muestra donde trabaja la gente, no por donde pasa.",
      unit: "bloques", note: "los bloques con mas empleos de comida de la vista",
    },
    traffic: {
      label: "Lugares que generan trafico", origin: "indirecto", maxPages: 8, radiusM: 280,
      source: "OpenStreetMap: gasolineras, bares, plazas, templos, estadios y entretenimiento. No son conteos de personas.",
      unit: "lugares", note: "los primeros lugares de la vista",
    },
    compete: {
      label: "Competencia (restaurantes)", origin: "oferta", maxPages: 8, radiusM: 280,
      source: "OpenStreetMap: restaurantes. Mas calor = zona mas saturada de oferta.",
      unit: "restaurantes", note: "los primeros restaurantes de la vista",
    },
  };
  var HEAT_TRAFFIC_CATEGORIES = ["fuel", "worship", "stadium", "mall", "entertainment", "bar", "nightclub"];

  // Paleta del frio al caliente (azul de la marca -> turquesa -> amarillo -> naranja -> rojo).
  var HEAT_STOPS = [
    [0.00, [91, 84, 255, 0]], [0.12, [91, 84, 255, 70]], [0.35, [61, 200, 215, 130]],
    [0.58, [246, 212, 74, 175]], [0.80, [242, 140, 40, 205]], [1.00, [215, 38, 61, 225]],
  ];
  var heatPalette = null;
  function getHeatPalette() {
    if (heatPalette) return heatPalette;
    heatPalette = [];
    for (var i = 0; i < 256; i++) {
      var x = i / 255, a = HEAT_STOPS[0], b = HEAT_STOPS[HEAT_STOPS.length - 1];
      for (var s = 1; s < HEAT_STOPS.length; s++) {
        if (x <= HEAT_STOPS[s][0]) { a = HEAT_STOPS[s - 1]; b = HEAT_STOPS[s]; break; }
      }
      var f = b[0] === a[0] ? 0 : (x - a[0]) / (b[0] - a[0]);
      heatPalette.push([0, 1, 2, 3].map(function (k) { return Math.round(a[1][k] + (b[1][k] - a[1][k]) * f); }));
    }
    return heatPalette;
  }
  function heatGradientCss() {
    return "linear-gradient(90deg," + HEAT_STOPS.map(function (s) {
      var c = s[1];
      return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + Math.max(0.15, c[3] / 255).toFixed(2) + ") " + Math.round(s[0] * 100) + "%";
    }).join(",") + ")";
  }

  var heatLayers = new WeakMap();
  var HeatClass = null;
  function getHeatClass() {
    if (HeatClass) return HeatClass;
    var L = window.L;
    HeatClass = L.Layer.extend({
      initialize: function (points, opts) { this._points = points || []; this._opts = opts || {}; },
      setPoints: function (points) { this._points = points || []; if (this._map) this._draw(); },
      onAdd: function (map) {
        this._map = map;
        this._canvas = L.DomUtil.create("canvas", "tli-heat leaflet-zoom-hide");
        map.getPane("overlayPane").appendChild(this._canvas);
        map.on("moveend zoomend resize", this._reset, this);
        this._reset();
      },
      onRemove: function (map) {
        map.off("moveend zoomend resize", this._reset, this);
        if (this._canvas && this._canvas.parentNode) this._canvas.parentNode.removeChild(this._canvas);
        this._canvas = null;
      },
      _reset: function () {
        if (!this._canvas) return;
        var size = this._map.getSize();
        this._canvas.width = size.x;
        this._canvas.height = size.y;
        L.DomUtil.setPosition(this._canvas, this._map.containerPointToLayerPoint([0, 0]));
        this._draw();
      },
      _draw: function () {
        var map = this._map, cv = this._canvas;
        if (!cv) return;
        var size = map.getSize(), w = size.x, h = size.y, ctx = cv.getContext("2d", { willReadFrequently: true });
        ctx.clearRect(0, 0, w, h);
        var pts = this._points;
        if (!pts.length || !w || !h) return;
        var mpp = 156543.03392 * Math.cos(map.getCenter().lat * Math.PI / 180) / Math.pow(2, map.getZoom());
        var r = clamp((this._opts.radiusM || 300) / mpp, 7, 70), R = Math.ceil(r), K = 2 * R + 1;
        // Nucleo suave (cuartico): cada punto reparte su peso en un circulo de radio r.
        var kernel = new Float32Array(K * K);
        for (var ky = -R; ky <= R; ky++) {
          for (var kx = -R; kx <= R; kx++) {
            var dd = Math.sqrt(kx * kx + ky * ky) / r;
            kernel[(ky + R) * K + (kx + R)] = dd < 1 ? (1 - dd * dd) * (1 - dd * dd) : 0;
          }
        }
        // Peso de cada punto relativo al percentil 95 (un solo bloque enorme no apaga a los demas).
        var ws = pts.map(function (p) { return p.w; }).sort(function (a, b) { return a - b; });
        var ref = ws[Math.min(ws.length - 1, Math.floor(ws.length * 0.95))] || 1;
        var acc = new Float32Array(w * h), max = 0;
        pts.forEach(function (p) {
          var pt = map.latLngToContainerPoint([p.lat, p.lon]);
          var cx = Math.round(pt.x), cy = Math.round(pt.y);
          if (cx < -R || cy < -R || cx > w + R || cy > h + R) return;
          var wn = clamp(p.w / ref, 0.05, 1);
          for (var dy = -R; dy <= R; dy++) {
            var y = cy + dy;
            if (y < 0 || y >= h) continue;
            for (var dx = -R; dx <= R; dx++) {
              var x = cx + dx;
              if (x < 0 || x >= w) continue;
              var kv = kernel[(dy + R) * K + (dx + R)];
              if (kv) { var v = (acc[y * w + x] += kv * wn); if (v > max) max = v; }
            }
          }
        });
        if (!max) return;
        // Escala automatica: el percentil 98 de lo que se ve llega al rojo, asi siempre hay contraste.
        var BINS = 512, hist = new Uint32Array(BINS), total = 0;
        for (var i = 0; i < acc.length; i++) {
          if (acc[i] > 0) { hist[Math.min(BINS - 1, Math.floor(acc[i] / max * BINS))]++; total++; }
        }
        var cut = total * 0.98, run = 0, top = BINS - 1;
        for (var bI = 0; bI < BINS; bI++) { run += hist[bI]; if (run >= cut) { top = bI + 1; break; } }
        var scale = (top / BINS) * max || max;
        var img = ctx.createImageData(w, h), d = img.data, pal = getHeatPalette();
        for (var j = 0; j < acc.length; j++) {
          var val = acc[j];
          if (!val) continue;
          var c = pal[Math.round(Math.pow(Math.min(1, val / scale), 0.85) * 255)];
          var o = j * 4;
          d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = c[3];
        }
        ctx.putImageData(img, 0, 0);
      },
    });
    return HeatClass;
  }

  async function fetchPaged(build, maxPages) {
    var rows = [];
    for (var i = 0; i < maxPages; i++) {
      var r = await build().range(i * HEAT_PAGE, (i + 1) * HEAT_PAGE - 1);
      if (r.error) throw r.error;
      var got = r.data || [];
      rows = rows.concat(got);
      if (got.length < HEAT_PAGE) return { rows: rows, truncated: false };
    }
    return { rows: rows, truncated: true };
  }

  // Pide los datos de lo que se ve (con un margen) y los convierte a puntos { lat, lon, w }.
  async function fetchHeatPoints(sbClient, kind, bounds) {
    var cfg = HEAT_KINDS[kind];
    var padLat = (bounds.getNorth() - bounds.getSouth()) * 0.15, padLon = (bounds.getEast() - bounds.getWest()) * 0.15;
    var s = bounds.getSouth() - padLat, n = bounds.getNorth() + padLat, w = bounds.getWest() - padLon, e = bounds.getEast() + padLon;
    var out;
    if (kind === "jobs" || kind === "foodjobs") {
      var col = kind === "jobs" ? "jobs" : "food_jobs";
      out = await fetchPaged(function () {
        return sbClient.from("li_jobs").select("lat,lon,jobs,food_jobs")
          .gte("lat", s).lte("lat", n).gte("lon", w).lte("lon", e).gt(col, 0)
          .order(col, { ascending: false });
      }, cfg.maxPages);
      return { points: out.rows.map(function (r) { return { lat: r.lat, lon: r.lon, w: Number(r[col]) || 0 }; }), truncated: out.truncated };
    }
    out = await fetchPaged(function () {
      var q = sbClient.from("li_places").select("category,lat,lon")
        .gte("lat", s).lte("lat", n).gte("lon", w).lte("lon", e);
      q = kind === "compete" ? q.eq("category", "restaurant") : q.in("category", HEAT_TRAFFIC_CATEGORIES);
      return q.order("id", { ascending: true });
    }, cfg.maxPages);
    return { points: out.rows.map(function (r) { return { lat: r.lat, lon: r.lon, w: 1 }; }), truncated: out.truncated };
  }

  function clearHeat(map) {
    var old = heatLayers.get(map);
    if (old) { map.removeLayer(old); heatLayers.delete(map); }
  }

  // Dibuja la capa pedida para lo que se ve ahora. Devuelve { ok, reason?, count, truncated }.
  async function setHeat(sbClient, map, kind) {
    var cfg = HEAT_KINDS[kind];
    if (!cfg) { clearHeat(map); return { ok: false, reason: "kind" }; }
    if (map.getZoom() < HEAT_MIN_ZOOM) { clearHeat(map); return { ok: false, reason: "zoom", minZoom: HEAT_MIN_ZOOM }; }
    var res = await fetchHeatPoints(sbClient, kind, map.getBounds());
    if (map.getZoom() < HEAT_MIN_ZOOM) { clearHeat(map); return { ok: false, reason: "zoom", minZoom: HEAT_MIN_ZOOM }; }
    var layer = heatLayers.get(map);
    if (!layer) {
      layer = new (getHeatClass())(res.points, { radiusM: cfg.radiusM });
      heatLayers.set(map, layer);
      layer.addTo(map);
    } else {
      layer._opts.radiusM = cfg.radiusM;
      layer.setPoints(res.points);
    }
    return { ok: true, count: res.points.length, truncated: res.truncated };
  }

  window.TrylaLocationIntel = {
    scoreFor: scoreFor,
    scoreForReal: scoreForReal,
    locationScoreFor: locationScoreFor,
    // HTML del reporte de una ubicacion (null si el motor no cargo).
    reportHtml: function (d) { return coreMods ? coreMods.reportHtml(d) : null; },
    insightsForReal: insightsForReal,
    tier: tier,
    insightsFor: insightsFor,
    geocode: geocode,
    reverseGeocode: reverseGeocode,
    mountMap: mountMap,
    plotNearby: plotNearby,
    ensureLeaflet: ensureLeaflet,
    invalidateMap: invalidateMap,
    getMap: getMap,
    plotOpportunityGrid: plotOpportunityGrid,
    clearOpportunityGrid: clearOpportunityGrid,
    setHeat: setHeat,
    clearHeat: clearHeat,
    HEAT_KINDS: HEAT_KINDS,
    HEAT_MIN_ZOOM: HEAT_MIN_ZOOM,
    heatGradientCss: heatGradientCss,
  };
})();

// ===== CRM-specific auto-wiring (no-ops if this tab isn't on the page) =====
// Mismo flujo de datos reales que index.html (geocode -> scoreForReal con un
// cliente de Supabase ya logueado -> mapa real + insights reales), con caida
// automatica al estimado ilustrativo si no hay cobertura para la zona.
(function () {
  var HISTORY_KEY = "trylaLocationScores";
  var TLI = window.TrylaLocationIntel;

  var addressEl = document.getElementById("liAddress");
  var cuisineEl = document.getElementById("liCuisine");
  var clientNameEl = document.getElementById("liClientName");
  var analyzeBtn = document.getElementById("liAnalyzeBtn");
  var resultPanel = document.getElementById("liResultPanel");
  var dataBadge = document.getElementById("liDataBadge");
  var saveBtn = document.getElementById("liSaveBtn");
  var opportunityBtn = document.getElementById("liOpportunityToggle");
  var historyBody = document.getElementById("liHistoryTable");
  var mapEl = document.getElementById("liMap");
  if (!addressEl || !analyzeBtn) return; // this tab isn't on la pagina

  var lastResult = null;
  var lastManual = {};      // criterios manuales del Location Score del analisis en pantalla
  var opportunityActive = false;

  // El cliente de Supabase ya logueado (lo crea cloud-store.js) -- reusarlo
  // en vez de crear uno nuevo evita que dos clientes se peleen por la sesion.
  function getSbClient() {
    return window.NovaCloud && window.NovaCloud.sb;
  }

  // ----- Motor location-core: demanda vs oferta y TRYLA Location Score -----
  // Solo se arma con textContent / createElement (nada de innerHTML con datos).
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function usd(n) { return n == null ? "—" : "$" + Math.round(n).toLocaleString("en-US"); }
  var NIVEL_BRECHA = { alta: "Alta", media: "Media", baja: "Baja" };
  var NIVEL_SCORE = { alto: "Alto", medio: "Medio", bajo: "Bajo" };
  var ORIGEN_TXT = { medido: "medido", estimado: "estimado", manual: "manual" };
  var FALTANTE_TXT = {
    lugares: "lugares cercanos", cobertura: "cobertura de la zona", acs: "poblacion e ingreso (Census)",
    empleos: "empleos (LODES)", ingreso: "ingreso mediano", lugares_en_radio: "lugares dentro del radio",
  };

  function demandSection(core) {
    var d = core.demanda || {}, o = core.oferta || {}, b = core.brecha || {}, q = core.calidad || {};
    var sec = el("div", "li-core-sec");
    var head = el("div", "li-core-head");
    head.appendChild(el("h3", "li-core-h", "Demanda vs oferta"));
    head.appendChild(el("span", "li-core-ver", "Modelo " + core.version_modelo));
    sec.appendChild(head);

    var grid = el("div", "li-core-grid");
    function cell(label, value, sub) {
      var c = el("div", "li-core-cell");
      c.appendChild(el("div", "li-core-k", label));
      c.appendChild(el("div", "li-core-v", value));
      if (sub) c.appendChild(el("div", "li-core-s", sub));
      grid.appendChild(c);
    }
    cell("Gasto estimado en comida fuera", usd(d.gasto_total_usd), "Residentes " + usd(d.gasto_residentes_usd) + " · Trabajadores " + usd(d.gasto_trabajadores_usd));
    cell("Ventas de la oferta cercana", usd(o.ventas_usadas_usd), "Por lugares " + usd(o.ventas_estimadas_por_lugares_usd) + " · Por empleos de comida " + usd(o.ventas_estimadas_por_empleos_usd));
    cell("Demanda / oferta", b.razon_demanda_oferta == null ? "—" : b.razon_demanda_oferta.toFixed(2) + "x", "1.00x = equilibrio");
    cell("Score de brecha", b.score_0_10 == null ? "—" : b.score_0_10.toFixed(1) + " / 10", b.nivel ? "Oportunidad " + NIVEL_BRECHA[b.nivel].toLowerCase() : "Datos insuficientes");
    cell("Confianza de los datos", Math.round((q.confianza_0_1 || 0) * 100) + "%", q.datos ? "Datos " + q.datos : "");
    sec.appendChild(grid);

    var avisos = (q.advertencias || []).slice();
    var falt = (q.faltantes || []).filter(function (f) { return f !== "lugares_en_radio"; }).map(function (f) { return FALTANTE_TXT[f] || f; });
    if (falt.length) avisos.push("Falta: " + falt.join(", ") + ". No se inventan datos.");
    if (avisos.length) {
      var ul = el("ul", "li-core-warn");
      avisos.forEach(function (a) { ul.appendChild(el("li", null, a)); });
      sec.appendChild(ul);
    }

    if (core.evidencia && core.evidencia.length) {
      var det = el("details", "li-core-src");
      det.appendChild(el("summary", null, "Fuentes de cada dato (" + core.evidencia.length + ")"));
      var list = el("ul", "li-core-srclist");
      core.evidencia.forEach(function (e) {
        var when = e.fecha_consulta ? " · consultado " + String(e.fecha_consulta).slice(0, 10) : "";
        list.appendChild(el("li", null, e.fuente + " — " + e.dataset + " (" + e.version + ")" + when));
      });
      det.appendChild(list);
      sec.appendChild(det);
    }
    return sec;
  }

  function scoreSection(r) {
    var ls = TLI.locationScoreFor(r, lastManual);
    if (!ls) return null;
    var sec = el("div", "li-core-sec");
    var head = el("div", "li-core-head");
    head.appendChild(el("h3", "li-core-h", "TRYLA Location Score"));
    head.appendChild(el("span", "li-core-ver", "Modelo " + ls.version_modelo));
    sec.appendChild(head);

    var big = el("div", "li-ls-big");
    var num = el("b", "li-ls-num");
    num.id = "liLsNum";
    var lvl = el("span", "li-ls-lvl");
    var prov = el("span", "li-ls-prov");
    big.appendChild(num); big.appendChild(lvl); big.appendChild(prov);
    sec.appendChild(big);

    var tbl = el("table", "li-ls-table");
    var thead = el("thead"), hr = el("tr");
    ["Criterio", "Peso", "Valor 0-10", "Puntos", "Origen"].forEach(function (h) { hr.appendChild(el("th", null, h)); });
    thead.appendChild(hr); tbl.appendChild(thead);
    var tb = el("tbody");
    var cells = {};
    ls.criterios.forEach(function (c) {
      var tr = el("tr");
      tr.appendChild(el("td", "li-ls-name", c.nombre));
      tr.appendChild(el("td", null, c.peso + "%"));
      var tdVal = el("td", "li-ls-val");
      var valEl;
      if (c.origen === "manual") {
        valEl = document.createElement("input");
        valEl.type = "number"; valEl.min = "0"; valEl.max = "10"; valEl.step = "0.5";
        valEl.inputMode = "decimal"; valEl.placeholder = "0-10";
        valEl.className = "li-ls-input"; valEl.id = "liLs_" + c.id;
        valEl.setAttribute("aria-label", c.nombre + " (0 a 10)");
        if (lastManual[c.id] != null && lastManual[c.id] !== "") valEl.value = lastManual[c.id];
        valEl.addEventListener("input", function () {
          lastManual[c.id] = valEl.value;
          if (lastResult) lastResult.manuales = lastManual;
          refresh();
        });
        tdVal.appendChild(valEl);
      } else {
        valEl = el("span", null, "");
        tdVal.appendChild(valEl);
      }
      tr.appendChild(tdVal);
      var tdPts = el("td", "li-ls-pts", "");
      tr.appendChild(tdPts);
      var tdOr = el("td", null);
      var badge = el("span", "li-ls-badge li-ls-" + c.origen, ORIGEN_TXT[c.origen]);
      badge.title = c.fuente || "";
      tdOr.appendChild(badge);
      tr.appendChild(tdOr);
      tb.appendChild(tr);
      cells[c.id] = { val: valEl, pts: tdPts, manual: c.origen === "manual" };
    });
    tbl.appendChild(tb);
    var wrap = el("div", "li-ls-wrap");
    wrap.appendChild(tbl);
    sec.appendChild(wrap);

    var note = el("div", "li-ls-note");
    sec.appendChild(note);
    sec.appendChild(el("div", "hint li-ls-legend", "Escala 0 a 10: un valor mayor siempre es mas favorable (renta baja, buena competencia, buen acceso). 80 a 100 alto · 65 a 79.9 medio · menos de 65 bajo. Medido = dato oficial, estimado = indirecto, manual = lo captura una persona. Los permisos y la autorizacion del propietario son obligatorios sin importar el puntaje."));

    // Recalcula solo el score (no repite el analisis) y actualiza las celdas sin perder el foco.
    function refresh() {
      var cur = TLI.locationScoreFor(r, lastManual);
      num.textContent = cur.score_0_100 == null ? "—" : cur.score_0_100.toFixed(1) + " / 100";
      num.dataset.provisional = cur.provisional ? "1" : "";
      num.dataset.level = cur.nivel || "";
      lvl.textContent = cur.nivel ? NIVEL_SCORE[cur.nivel] : "";
      lvl.className = "li-ls-lvl" + (cur.nivel ? " li-ls-lvl-" + cur.nivel : "");
      prov.textContent = cur.provisional ? "Provisional" : "";
      cur.criterios.forEach(function (c) {
        var ce = cells[c.id];
        if (!ce.manual) ce.val.textContent = c.valor_0_10 == null ? "—" : c.valor_0_10.toFixed(1);
        ce.pts.textContent = c.puntos == null ? "—" : c.puntos.toFixed(1);
      });
      var falt = cur.criterios.filter(function (c) { return c.valor_0_10 == null; });
      note.textContent = falt.length
        ? "Provisional: faltan " + falt.length + " de " + cur.criterios.length + " criterios (" + falt.map(function (c) { return c.nombre.toLowerCase(); }).join(", ") + "). El score se reescala con el " + Math.round(cur.cobertura_pct) + "% de los pesos; captura los de origen manual para completarlo."
        : "Completo: los 8 criterios tienen valor.";
      lastResult && (lastResult.locationScore = cur);
    }
    refresh();
    return sec;
  }

  function renderCore(r) {
    var host = document.getElementById("liCoreBlock");
    if (!host) {
      host = el("div", "li-core");
      host.id = "liCoreBlock";
      var ins = document.getElementById("liInsights");
      ins.parentNode.insertBefore(host, ins.nextSibling);
    }
    host.textContent = "";
    if (!r || !r.real) return; // estimado ilustrativo: sin motor
    if (r.core) host.appendChild(demandSection(r.core));
    var s = scoreSection(r);
    if (s) host.appendChild(s);
  }

  function render(r, address, cuisine) {
    var t = TLI.tier(r.overall10);
    document.getElementById("liScoreNum").textContent = r.overall10.toFixed(1) + " / 10";
    document.getElementById("liScoreSub").textContent = t.label;
    document.getElementById("liMetricTraffic").textContent = r.traffic;
    document.getElementById("liMetricComp").textContent = r.space;
    document.getElementById("liMetricDemo").textContent = r.demo;
    document.getElementById("liMetricGap").textContent = r.gap;
    document.getElementById("liBarTraffic").style.width = r.traffic + "%";
    document.getElementById("liBarComp").style.width = r.space + "%";
    document.getElementById("liBarDemo").style.width = r.demo + "%";
    document.getElementById("liBarGap").style.width = r.gap + "%";

    if (dataBadge) {
      dataBadge.textContent = r.real
        ? "Datos reales — " + (r.nearbyCount || 0) + " lugares cercanos analizados"
        : "Estimado ilustrativo (sin cobertura de datos reales para esta zona todavia)";
    }

    var insightsEl = document.getElementById("liInsights");
    insightsEl.innerHTML = "";
    var insightTexts = r.real ? TLI.insightsForReal(r) : TLI.insightsFor(r, cuisine);
    insightTexts.forEach(function (text) {
      var div = document.createElement("div");
      div.className = "li-insight";
      div.textContent = text;
      insightsEl.appendChild(div);
    });

    renderCore(r);
    resultPanel.style.display = "block";
  }

  async function analyze(address, point) {
    var cuisine = cuisineEl.value;
    var r = null;
    var sbClient = getSbClient();
    if (point && sbClient) {
      try {
        r = await TLI.scoreForReal(sbClient, point, cuisine, address);
      } catch (e) {
        console.warn("Score real no disponible, uso estimado:", e);
      }
    }
    if (!r) r = TLI.scoreFor(address, cuisine);
    lastManual = {};
    lastResult = { r: r, address: address, cuisine: cuisine, point: point, manuales: lastManual };
    render(r, address, cuisine);
    resultPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });

    if (mapEl && point) {
      try {
        var mapInstance = await TLI.mountMap(mapEl, point, r, liOnMapPick);
        if (r.real && r.nearby) TLI.plotNearby(mapInstance, r.nearby);
      } catch (mapErr) {
        console.warn("No se pudo cargar el mapa:", mapErr);
      }
    }
  }

  // Click directo en el mapa en vez de escribir una direccion
  async function liOnMapPick(point) {
    var label = await TLI.reverseGeocode(point.lat, point.lon);
    var address = label || point.lat.toFixed(5) + ", " + point.lon.toFixed(5);
    addressEl.value = address;
    await analyze(address, point);
  }

  async function runOpportunityGrid() {
    var mapInstance = TLI.getMap(mapEl);
    if (!mapInstance || !opportunityBtn) return;
    var sbClient = getSbClient();
    if (!sbClient) {
      alert("Necesitas estar conectado a la nube para ver zonas de oportunidad.");
      return;
    }
    var cuisine = cuisineEl.value;
    opportunityBtn.disabled = true;
    var prevLabel = opportunityBtn.textContent;
    opportunityBtn.textContent = "Calculando zonas...";
    try {
      var result = await TLI.plotOpportunityGrid(sbClient, mapInstance, cuisine);
      if (result && result.cellsGreen === 0) alert("No se encontraron zonas 8-10 para esta cocina en el area visible del mapa.");
    } catch (e) {
      console.warn("No se pudo calcular la zona de oportunidad:", e);
    } finally {
      opportunityBtn.disabled = false;
      opportunityBtn.textContent = opportunityActive
        ? "Ocultar zonas de oportunidad"
        : prevLabel;
    }
  }

  if (opportunityBtn) {
    opportunityBtn.addEventListener("click", function () {
      var mapInstance = TLI.getMap(mapEl);
      if (!mapInstance) return;
      opportunityActive = !opportunityActive;
      opportunityBtn.classList.toggle("active", opportunityActive);
      opportunityBtn.textContent = opportunityActive
        ? "Ocultar zonas de oportunidad"
        : "Mostrar zonas de oportunidad (8-10) para esta cocina";
      if (opportunityActive) {
        runOpportunityGrid();
      } else {
        TLI.clearOpportunityGrid(mapInstance);
      }
    });
    cuisineEl.addEventListener("change", function () {
      if (opportunityActive) runOpportunityGrid();
    });
  }

  // ----- Mapa de calor: una capa a la vez, se actualiza al mover o acercar el mapa -----
  // ----- Reporte de la ubicacion (se muestra en el visor de documentos del CRM para imprimir / guardar PDF) -----
  var SELF_CRM = (document.currentScript && document.currentScript.src) || "";
  var reportBtn = document.getElementById("liReportBtn");
  if (reportBtn) {
    reportBtn.addEventListener("click", function () {
      if (!lastResult || !lastResult.r) return;
      var r = lastResult.r;
      if (!r.real) {
        alert("El reporte necesita datos reales de la zona. Este punto no tiene cobertura de datos todavia.");
        return;
      }
      var html = TLI.reportHtml({
        fecha: new Date(),
        direccion: lastResult.address,
        cocina: lastResult.cuisine,
        cliente: (clientNameEl.value || "").trim(),
        assetBase: SELF_CRM ? new URL("./", SELF_CRM).href : "",
        op: { overall10: r.overall10, tierLabel: TLI.tier(r.overall10).label },
        core: r.core || null,
        ls: lastResult.locationScore || TLI.locationScoreFor(r, lastManual),
      });
      if (!html) {
        alert("El reporte no esta disponible en este momento. Recarga la pagina e intenta de nuevo.");
        return;
      }
      var title = "Reporte de ubicacion - " + String(lastResult.address || "").replace(/[\\/:*?"<>|]+/g, "-").trim().slice(0, 60);
      if (window.TrylaCRM && window.TrylaCRM.showDocument) window.TrylaCRM.showDocument(html, title);
    });
  }

  var heatBox = document.getElementById("liHeat");
  var heatKind = null, heatSeq = 0, heatTimer = null;
  var HEAT_ORIGIN_TXT = { medido: "medido", indirecto: "indirecto", oferta: "oferta" };
  function heatStatus(msg) {
    var s = document.getElementById("liHeatStatus");
    if (s) s.textContent = msg || "";
  }
  function heatLegend(kind) {
    var box = document.getElementById("liHeatLegend");
    if (!box) return;
    if (!kind) { box.hidden = true; return; }
    var cfg = TLI.HEAT_KINDS[kind];
    document.getElementById("liHeatBar").style.background = TLI.heatGradientCss();
    var o = document.getElementById("liHeatOrigin");
    o.textContent = HEAT_ORIGIN_TXT[cfg.origin];
    o.className = "li-ls-badge li-ls-" + cfg.origin;
    document.getElementById("liHeatSrc").textContent = cfg.source;
    box.hidden = false;
  }
  async function refreshHeat() {
    if (!heatKind) return;
    var map = TLI.getMap(mapEl);
    if (!map) { heatStatus("El mapa todavia esta cargando, intenta de nuevo en un momento."); return; }
    bindHeatMap(map); // ya enlazado en clics anteriores: no hace nada
    var sb = getSbClient();
    if (!sb) { heatStatus("Necesitas estar conectado a la nube para ver el mapa de calor."); return; }
    var kind = heatKind, seq = ++heatSeq, cfg = TLI.HEAT_KINDS[kind];
    heatStatus("Cargando " + cfg.label.toLowerCase() + "...");
    try {
      var r = await TLI.setHeat(sb, map, kind);
      if (seq !== heatSeq || kind !== heatKind) return; // llego una peticion mas nueva
      if (!r.ok && r.reason === "zoom") heatStatus("Acerca el mapa (nivel " + r.minZoom + " o mas) para ver este mapa de calor.");
      else if (r.ok && r.count === 0) heatStatus("No hay datos de esta capa en lo que se ve del mapa.");
      else if (r.ok) heatStatus(r.count.toLocaleString("en-US") + " " + cfg.unit + " en la vista" + (r.truncated ? ". Hay mas de los que caben: se muestran " + cfg.note + "; acerca el mapa para ver mas detalle." : "."));
    } catch (e) {
      if (seq !== heatSeq) return;
      console.warn("No se pudo cargar el mapa de calor:", e);
      heatStatus("No se pudo cargar el mapa de calor. Revisa tu conexion e intenta de nuevo.");
    }
  }
  function bindHeatMap(map) {
    if (map.__heatWired) return;
    map.__heatWired = true;
    map.on("moveend", function () {
      if (!heatKind) return;
      clearTimeout(heatTimer);
      heatTimer = setTimeout(refreshHeat, 450);
    });
  }
  if (heatBox) {
    heatBox.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest(".li-heat-btn") : null;
      if (!btn) return;
      var map = TLI.getMap(mapEl);
      var kind = btn.getAttribute("data-heat");
      heatKind = heatKind === kind ? null : kind;
      Array.prototype.forEach.call(heatBox.querySelectorAll(".li-heat-btn"), function (b) {
        var on = b.getAttribute("data-heat") === heatKind;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      heatLegend(heatKind);
      if (!heatKind) {
        heatSeq++;
        if (map) TLI.clearHeat(map);
        heatStatus("");
        return;
      }
      refreshHeat();
    });
  }

  function loadHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    } catch (e) {
      return [];
    }
  }

  // Devuelve false si el navegador no pudo guardar (memoria llena o bloqueada).
  function saveHistory(list) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      console.warn("No se pudo guardar el historial:", e);
      return false;
    }
  }

  // Resultado sin la lista de lugares cercanos (pesa mucho y no se necesita en el historial).
  function slimMetrics(r) {
    var o = {};
    Object.keys(r).forEach(function (k) { if (k !== "nearby") o[k] = r[k]; });
    return o;
  }
  function makeItem(address, cuisine, point, r, ls, manuales, client) {
    return {
      id: "li" + Date.now() + Math.floor(Math.random() * 1000),
      ts: Date.now(),
      client: client || "",
      address: address,
      cuisine: cuisine,
      overall10: r.overall10,
      metrics: slimMetrics(r),
      locationScore: ls || null,
      manuales: Object.assign({}, manuales || {}),
      point: point ? { lat: point.lat, lon: point.lon } : null,
    };
  }

  function renderHistory() {
    var list = loadHistory();
    renderRank();
    if (!historyBody) return;
    if (list.length === 0) {
      historyBody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#7c8aa6;">Sin analisis guardados todavia</td></tr>';
      return;
    }
    historyBody.innerHTML = "";
    list
      .slice()
      .sort(function (a, b) {
        return b.ts - a.ts;
      })
      .forEach(function (item) {
        var tr = document.createElement("tr");
        var d = new Date(item.ts);
        var when = isNaN(d) ? "" : d.toLocaleDateString("es-MX");
        [when, item.client || "—", item.address, item.cuisine].forEach(function (txt) {
          var td = document.createElement("td");
          td.textContent = txt == null ? "" : String(txt);
          tr.appendChild(td);
        });
        var scoreTd = document.createElement("td");
        var scoreB = document.createElement("b");
        scoreB.textContent = item.overall10.toFixed(1) + "/10";
        scoreTd.appendChild(scoreB);
        var ls = item.locationScore;
        if (ls && typeof ls.score_0_100 === "number") {
          scoreTd.appendChild(document.createTextNode(" \u00b7 LS " + ls.score_0_100.toFixed(0) + (ls.provisional ? "*" : "")));
        }
        tr.appendChild(scoreTd);
        var actionsTd = document.createElement("td");
        actionsTd.className = "actions-cell";
        tr.appendChild(actionsTd);
        var delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn-small";
        delBtn.textContent = "Eliminar";
        delBtn.addEventListener("click", function () {
          var updated = loadHistory().filter(function (x) {
            return x.id !== item.id;
          });
          saveHistory(updated);
          renderHistory();
        });
        actionsTd.appendChild(delBtn);
        historyBody.appendChild(tr);
      });
  }


  // ----- Candidatas: ranking de los analisis guardados por Location Score -----
  function hasLs(i) { return !!(i.locationScore && typeof i.locationScore.score_0_100 === "number"); }
  function rankedItems() {
    var all = loadHistory(), ranked = all.filter(hasLs);
    var only = document.getElementById("liRankComplete");
    if (only && only.checked) ranked = ranked.filter(function (i) { return !i.locationScore.provisional; });
    ranked.sort(function (a, b) { return (b.locationScore.score_0_100 - a.locationScore.score_0_100) || ((b.overall10 || 0) - (a.overall10 || 0)); });
    return { list: ranked, total: all.length, without: all.filter(function (i) { return !hasLs(i); }).length };
  }
  function renderRank() {
    var body = document.getElementById("liRankTable");
    if (!body) return;
    var sel = document.getElementById("liRankTop");
    var limit = sel && sel.value === "all" ? Infinity : 10;
    var r = rankedItems();
    body.textContent = "";
    if (!r.list.length) {
      var tr0 = el("tr"), td0 = el("td", null, "Todavia no hay analisis con Location Score. Guarda un analisis o usa \"Analizar varias direcciones a la vez\".");
      td0.colSpan = 8; td0.style.textAlign = "center"; td0.style.color = "#7c8aa6";
      tr0.appendChild(td0); body.appendChild(tr0);
    }
    r.list.slice(0, limit).forEach(function (item, idx) {
      var tr = el("tr");
      var tdN = el("td", null, String(idx + 1));
      if (idx < 10) { tdN.appendChild(document.createTextNode(" ")); tdN.appendChild(el("span", "li-ls-badge li-ls-medido", "TOP")); }
      tr.appendChild(tdN);
      tr.appendChild(el("td", null, item.address || ""));
      tr.appendChild(el("td", null, item.client || "—"));
      tr.appendChild(el("td", null, item.cuisine || ""));
      var ls = item.locationScore;
      tr.appendChild(el("td", "li-rank-ls", ls.score_0_100.toFixed(1) + (ls.provisional ? "*" : "")));
      tr.appendChild(el("td", null, typeof item.overall10 === "number" ? item.overall10.toFixed(1) + "/10" : "—"));
      tr.appendChild(el("td", null, typeof ls.cobertura_pct === "number" ? Math.round(ls.cobertura_pct) + "%" : "—"));
      var tdA = el("td", "actions-cell");
      var ver = el("button", "btn-small", "Ver");
      ver.type = "button";
      ver.addEventListener("click", function () { openSaved(item); });
      tdA.appendChild(ver);
      tr.appendChild(tdA);
      body.appendChild(tr);
    });
    var note = document.getElementById("liRankNote");
    if (note) {
      var parts = [];
      if (r.list.length) parts.push("Mostrando " + Math.min(limit, r.list.length) + " de " + r.list.length + " candidatas con Location Score");
      if (r.without) parts.push(r.without + " guardadas sin Location Score (anteriores al score o sin datos reales)");
      note.textContent = parts.join(". ") + (parts.length ? "." : "");
    }
  }

  // Abre un analisis guardado: lo vuelve a correr (datos frescos) y recupera sus criterios manuales.
  async function openSaved(item) {
    addressEl.value = item.address || "";
    var point = item.point && Number.isFinite(item.point.lat) ? item.point : await TLI.geocode(item.address || "");
    await analyze(item.address || "", point);
    if (lastResult && item.manuales) {
      lastManual = Object.assign({}, item.manuales);
      lastResult.manuales = lastManual;
      if (lastResult.r && lastResult.r.real) renderCore(lastResult.r);
    }
    if (clientNameEl) clientNameEl.value = item.client || "";
  }

  function csvCell(v) {
    var s = String(v == null ? "" : v);
    // Evita inyeccion de formulas en Excel/Sheets: celdas que empiezan con = + - @ se prefijan con '
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function exportRankCsv() {
    var r = rankedItems();
    var rows = [["Posicion", "Direccion", "Cliente", "Cocina", "Location Score", "Provisional", "Cobertura %", "Opportunity 0-10", "Brecha demanda/oferta 0-10", "Empleos cercanos", "Fecha"]];
    r.list.forEach(function (i, idx) {
      var core = i.metrics && i.metrics.core;
      var d = new Date(i.ts);
      rows.push([idx + 1, i.address, i.client, i.cuisine, i.locationScore.score_0_100, i.locationScore.provisional ? "si" : "no",
        i.locationScore.cobertura_pct, i.overall10,
        core && core.brecha && core.brecha.score_0_10 != null ? core.brecha.score_0_10 : "",
        core && core.demanda && core.demanda.empleos != null ? core.demanda.empleos : "",
        isNaN(d) ? "" : d.toISOString().slice(0, 10)]);
    });
    var csv = "﻿" + rows.map(function (row) { return row.map(csvCell).join(","); }).join("\r\n");
    var url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    var a = document.createElement("a");
    a.href = url;
    a.download = "tryla-candidatas-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  // ----- Analizar varias direcciones: una por segundo (limite de Nominatim), cancelable -----
  var BATCH_MAX = 60, batchBusy = false, batchCancel = false;
  function batchStatus(msg, fails) {
    var s = document.getElementById("liBatchStatus"), ul = document.getElementById("liBatchFails");
    if (s) s.textContent = msg || "";
    if (ul) {
      ul.textContent = "";
      (fails || []).slice(0, 12).forEach(function (f) { ul.appendChild(el("li", null, f)); });
      if ((fails || []).length > 12) ul.appendChild(el("li", null, "y " + (fails.length - 12) + " mas"));
    }
  }
  async function runBatch() {
    if (batchBusy) return;
    var sb = getSbClient();
    if (!sb) { batchStatus("Necesitas estar conectado a la nube para analizar direcciones."); return; }
    var seen = {}, lines = [];
    (document.getElementById("liBatchText").value || "").split(/\r?\n/).forEach(function (l) {
      var a = l.trim(), k = a.toLowerCase();
      if (a && !seen[k]) { seen[k] = true; lines.push(a.slice(0, 200)); }
    });
    if (!lines.length) { batchStatus("Pega una direccion por linea."); return; }
    if (lines.length > BATCH_MAX) { batchStatus("Maximo " + BATCH_MAX + " direcciones por lote (pegaste " + lines.length + ")."); return; }
    batchBusy = true; batchCancel = false;
    document.getElementById("liBatchRun").disabled = true;
    document.getElementById("liBatchCancel").hidden = false;
    var cuisine = cuisineEl.value, done = 0, skipped = 0, failed = [], existing = {};
    loadHistory().forEach(function (i) { existing[String(i.address || "").toLowerCase()] = true; });
    for (var i = 0; i < lines.length && !batchCancel; i++) {
      var addr = lines[i];
      if (existing[addr.toLowerCase()]) { skipped++; continue; }
      batchStatus("Analizando " + (i + 1) + " de " + lines.length + ": " + addr, failed);
      var t0 = Date.now();
      try {
        var point = await TLI.geocode(addr);
        if (!point) {
          failed.push(addr + " (no se encontro la direccion)");
        } else {
          var r = await TLI.scoreForReal(sb, point, cuisine, addr);
          if (!r) {
            failed.push(addr + " (sin lugares cargados en esa zona)");
          } else {
            var list = loadHistory();
            list.push(makeItem(addr, cuisine, point, r, TLI.locationScoreFor(r, {}), {}, ""));
            if (!saveHistory(list)) { failed.push(addr + " (memoria del navegador llena; se detuvo el lote)"); break; }
            done++;
            renderHistory();
          }
        }
      } catch (e) {
        failed.push(addr + " (error: " + String(e && e.message ? e.message : "desconocido").slice(0, 80) + ")");
      }
      var wait = 1100 - (Date.now() - t0);
      if (wait > 0 && i < lines.length - 1 && !batchCancel) await new Promise(function (res) { setTimeout(res, wait); });
    }
    batchBusy = false;
    document.getElementById("liBatchRun").disabled = false;
    document.getElementById("liBatchCancel").hidden = true;
    batchStatus((batchCancel ? "Cancelado. " : "Listo. ") + done + " guardadas" + (skipped ? ", " + skipped + " ya estaban" : "") + (failed.length ? ", " + failed.length + " con problema" : "") + ".", failed);
  }
  var batchRunBtn = document.getElementById("liBatchRun");
  if (batchRunBtn) {
    batchRunBtn.addEventListener("click", runBatch);
    document.getElementById("liBatchCancel").addEventListener("click", function () { batchCancel = true; });
  }
  ["liRankComplete", "liRankTop"].forEach(function (id) {
    var e = document.getElementById(id);
    if (e) e.addEventListener("change", renderRank);
  });
  var rankCsvBtn = document.getElementById("liRankCsv");
  if (rankCsvBtn) rankCsvBtn.addEventListener("click", exportRankCsv);

  analyzeBtn.addEventListener("click", async function () {
    var address = (addressEl.value || "").trim();
    if (!address) {
      addressEl.focus();
      return;
    }
    var point = await TLI.geocode(address);
    await analyze(address, point);
  });

  addressEl.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      analyzeBtn.click();
    }
  });

  saveBtn.addEventListener("click", function () {
    if (!lastResult) return;
    var list = loadHistory();
    list.push(makeItem(lastResult.address, lastResult.cuisine, lastResult.point, lastResult.r, lastResult.locationScore, lastManual, (clientNameEl.value || "").trim()));
    if (!saveHistory(list)) {
      alert("No se pudo guardar: la memoria del navegador esta llena. Elimina analisis viejos e intenta de nuevo.");
      return;
    }
    renderHistory();
  });

  renderHistory();

  // Mapa clicable desde el inicio (centrado en Dallas), aun sin analizar nada.
  // El panel puede estar oculto si el tab no esta activo todavia -- se arregla
  // solo con el invalidateMap() que switchTab("intel") ya dispara en tryla-app.js.
  if (mapEl) {
    TLI.mountMap(mapEl, null, null, liOnMapPick).catch(function (e) {
      console.warn("No se pudo cargar el mapa inicial:", e);
    });
  }
})();
