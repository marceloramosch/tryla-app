/* Mi Panel: agenda diaria personal dentro del CRM (gratitud, visión del día, lo que viene,
   enfoque cronometrado y mind dump). Los datos viven en la clave "novaMyPanel"
   (localStorage + nube), nunca en el repo. Todo texto del usuario entra con textContent. */
(function () {
  "use strict";
  var KEY = "novaMyPanel";
  var MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var DEF_GRAT = ["Hoy doy gracias por tener trabajo y oportunidades.", "Hoy doy gracias por estar vivo y tener salud.", "Hoy doy gracias por tener techo y tener comida."];
  var DEF_VIS = "Hoy espero que sea un día lleno de oportunidades y de buenas noticias.";
  var CHECK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.2 3L13 4.5"/></svg>';

  var CSS = [
    "#tab-mypanel{--pm-ink:var(--text);--pm-ink2:var(--text2);--pm-line:var(--border);--pm-card:var(--panel);--pm-soft:#ECEEF8;--pm-acc:var(--blue);--pm-accsoft:#E9E8FF;--pm-gold:#B7791F;--pm-goldsoft:#FBF0DA;--pm-red:#C8372D;--pm-redsoft:#FBE6E3;--pm-warn:#A8640A;--pm-warnsoft:#FCEFD6;--pm-ok:#1F8A5B}",
    ":root[data-theme='dark'] #tab-mypanel{--pm-soft:#1E2340;--pm-acc:#8C87FF;--pm-accsoft:#25285A;--pm-gold:#E8B658;--pm-goldsoft:#34290F;--pm-red:#FF7A6E;--pm-redsoft:#3F1D1B;--pm-warn:#F0B35A;--pm-warnsoft:#3A2A0D;--pm-ok:#58D39B}",
    "#tab-mypanel .pm-top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:12px}",
    "#tab-mypanel .pm-eyebrow{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--pm-acc)}",
    "#tab-mypanel .pm-top h2{margin:2px 0 0;font-size:24px}",
    "#tab-mypanel .pm-date{text-align:right;line-height:1.25}#tab-mypanel .pm-dow{display:block;font-size:20px;font-weight:700;text-transform:capitalize}#tab-mypanel .pm-dmy,#tab-mypanel .pm-wk{display:block;font-size:13px;color:var(--pm-ink2)}",
    "#tab-mypanel .pm-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:12px}",
    "#tab-mypanel .pm-stat{background:var(--pm-card);border:1px solid var(--pm-line);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:5px;min-width:0}",
    "#tab-mypanel .pm-k{font-size:11px;color:var(--pm-ink2);text-transform:uppercase;letter-spacing:.06em;font-weight:700}#tab-mypanel .pm-v{font-size:20px;font-weight:700;line-height:1}#tab-mypanel .pm-v small{font-size:12px;color:var(--pm-ink2);font-weight:500}",
    "#tab-mypanel .pm-bar{height:5px;border-radius:3px;background:var(--pm-soft);overflow:hidden}#tab-mypanel .pm-bar i{display:block;height:100%;background:var(--pm-acc);border-radius:3px}",
    "#tab-mypanel .pm-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:12px}",
    "#tab-mypanel .pm-card{background:var(--pm-card);border:1px solid var(--pm-line);border-radius:14px;padding:16px;min-width:0;display:flex;flex-direction:column;gap:10px}",
    "#tab-mypanel .pm-c8{align-self:start}",
    "#tab-mypanel .pm-c7{grid-column:span 7}#tab-mypanel .pm-c5{grid-column:span 5}#tab-mypanel .pm-c8{grid-column:span 8}#tab-mypanel .pm-c4{grid-column:span 4}#tab-mypanel .pm-c12{grid-column:span 12}",
    "#tab-mypanel .pm-card h3{margin:0;font-size:16px}#tab-mypanel .pm-card-h{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap}#tab-mypanel .pm-sub{font-size:12.5px;color:var(--pm-ink2)}",
    "#tab-mypanel .pm-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px}",
    "#tab-mypanel .pm-g{display:flex;align-items:center;gap:9px}",
    "#tab-mypanel .pm-gnum{flex:none;width:32px;height:32px;border-radius:50%;border:1.5px solid var(--pm-gold);background:transparent;color:var(--pm-gold);font-weight:700;display:grid;place-items:center;cursor:pointer;padding:0}",
    "#tab-mypanel .pm-gnum[aria-pressed='true']{background:var(--pm-gold);color:var(--pm-card)}",
    "#tab-mypanel .pm-g input{flex:1;min-width:0;background:var(--pm-goldsoft);border:1px solid transparent;border-radius:10px;padding:9px 11px;color:var(--pm-ink);font:inherit}",
    "#tab-mypanel .pm-g input:focus{border-color:var(--pm-gold);outline:none}",
    "#tab-mypanel .pm-streak{font-size:12.5px;color:var(--pm-gold);font-weight:700}",
    "#tab-mypanel .pm-vision{flex:1;min-height:140px;width:100%;resize:vertical;background:var(--pm-accsoft);border:1px solid transparent;border-radius:12px;padding:12px;font:inherit;font-size:16px;font-weight:600;line-height:1.5;color:var(--pm-ink)}",
    "#tab-mypanel .pm-vision:focus{border-color:var(--pm-acc);outline:none}",
    "#tab-mypanel .pm-item{display:flex;align-items:center;gap:10px;border:1px solid var(--pm-line);border-radius:12px;padding:8px 10px}",
    "#tab-mypanel .pm-item.done{opacity:.55}#tab-mypanel .pm-item.done .pm-t{text-decoration:line-through}",
    "#tab-mypanel .pm-db{flex:none;width:44px;text-align:center;line-height:1.1;border-radius:9px;background:var(--pm-soft);padding:5px 0}#tab-mypanel .pm-db b{display:block;font-size:17px}#tab-mypanel .pm-db span{font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--pm-ink2)}",
    "#tab-mypanel .pm-body{flex:1;min-width:0}#tab-mypanel .pm-t{display:block;font-weight:600;overflow-wrap:anywhere}",
    "#tab-mypanel .pm-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:2px;font-size:12px;color:var(--pm-ink2)}",
    "#tab-mypanel .pm-pill{border-radius:999px;padding:1px 9px;font-size:11.5px;font-weight:700}#tab-mypanel .pm-pill.u{background:var(--pm-redsoft);color:var(--pm-red)}#tab-mypanel .pm-pill.i{background:var(--pm-warnsoft);color:var(--pm-warn)}",
    "#tab-mypanel .pm-late{color:var(--pm-red);font-weight:700}",
    "#tab-mypanel .pm-chk{flex:none;width:24px;height:24px;border-radius:7px;border:1.5px solid var(--pm-ink2);background:transparent;display:grid;place-items:center;padding:0;color:transparent;cursor:pointer}",
    "#tab-mypanel .pm-chk[aria-pressed='true']{background:var(--pm-ok);border-color:var(--pm-ok);color:#fff}#tab-mypanel .pm-chk svg{width:14px;height:14px}",
    "#tab-mypanel .pm-x{flex:none;border:0;background:transparent;color:var(--pm-ink2);width:28px;height:28px;border-radius:7px;font-size:18px;line-height:1;cursor:pointer}#tab-mypanel .pm-x:hover{color:var(--pm-red)}",
    "#tab-mypanel .pm-empty{color:var(--pm-ink2);font-size:13.5px;border:1px dashed var(--pm-line);border-radius:12px;padding:14px;text-align:center}",
    "#tab-mypanel .pm-form{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto auto auto;gap:7px;align-items:center}",
    "#tab-mypanel .pm-inp{background:var(--pm-soft);border:1px solid transparent;border-radius:10px;padding:8px 10px;min-width:0;color:var(--pm-ink);font:inherit}#tab-mypanel .pm-inp:focus{border-color:var(--pm-acc);outline:none}",
    "#tab-mypanel .pm-btn{border:1px solid var(--pm-line);background:var(--pm-soft);color:var(--pm-ink);border-radius:10px;padding:8px 13px;font:inherit;font-weight:600;cursor:pointer}",
    "#tab-mypanel .pm-btn.p{background:var(--pm-acc);border-color:var(--pm-acc);color:#fff}#tab-mypanel .pm-btn.g{background:transparent}#tab-mypanel .pm-btn:disabled{opacity:.5;cursor:default}",
    "#tab-mypanel .pm-ring{position:relative;width:min(100%,190px);aspect-ratio:1;margin:0 auto}#tab-mypanel .pm-ring svg{width:100%;height:100%;transform:rotate(-90deg)}",
    "#tab-mypanel .pm-tr{stroke:var(--pm-soft)}#tab-mypanel .pm-pr{stroke:var(--pm-acc);transition:stroke-dashoffset .25s linear}",
    "#tab-mypanel .pm-clock{position:absolute;inset:0;display:grid;place-content:center;text-align:center}#tab-mypanel .pm-clock b{font-size:34px;line-height:1;font-variant-numeric:tabular-nums}#tab-mypanel .pm-clock span{font-size:11px;color:var(--pm-ink2);margin-top:5px;text-transform:uppercase;letter-spacing:.06em}",
    "#tab-mypanel .pm-presets{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}#tab-mypanel .pm-presets button{border:1px solid var(--pm-line);background:var(--pm-soft);color:var(--pm-ink);border-radius:999px;padding:3px 11px;font:inherit;font-weight:600;font-size:12.5px;cursor:pointer}",
    "#tab-mypanel .pm-presets button[aria-pressed='true']{background:var(--pm-acc);border-color:var(--pm-acc);color:#fff}#tab-mypanel .pm-presets input{width:60px;text-align:center;padding:3px 6px;border-radius:999px}",
    "#tab-mypanel .pm-trow{display:flex;gap:7px;justify-content:center;flex-wrap:wrap}#tab-mypanel .pm-today{text-align:center;color:var(--pm-ink2);font-size:12.5px}",
    "#tab-mypanel .pm-dtop{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:start}#tab-mypanel .pm-dtop textarea{width:100%;min-height:72px;resize:vertical}",
    "#tab-mypanel .pm-dcols{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:space-between}",
    "#tab-mypanel .pm-dlist{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}",
    "#tab-mypanel .pm-seg{display:inline-flex;gap:4px;background:var(--pm-soft);border-radius:12px;padding:4px;margin-bottom:12px}",
    "#tab-mypanel .pm-seg button{border:0;background:transparent;color:var(--pm-ink2);font:inherit;font-weight:700;border-radius:9px;padding:7px 16px;cursor:pointer}",
    "#tab-mypanel .pm-seg button[aria-pressed='true']{background:var(--pm-card);color:var(--pm-ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}",
    "#tab-mypanel .pm-tag{border-radius:6px;padding:1px 7px;font-size:11px;font-weight:700;background:var(--pm-soft);color:var(--pm-ink2)}#tab-mypanel .pm-tag.tr{background:var(--pm-accsoft);color:var(--pm-acc)}",
    "#tab-mypanel .pm-link{border:0;background:transparent;color:var(--pm-acc);font:inherit;font-size:12px;font-weight:700;padding:0;cursor:pointer;text-decoration:underline}",
    "#tab-mypanel .pm-sec{font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--pm-ink2);margin-top:4px}",
    "#tab-mypanel .pm-moms{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}",
    "#tab-mypanel .pm-mom{border:1.5px solid var(--pm-line);background:transparent;color:var(--pm-ink);border-radius:12px;padding:8px 6px;font:inherit;font-weight:700;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;line-height:1.2}",
    "#tab-mypanel .pm-mom small{font-weight:500;font-size:11.5px;color:var(--pm-ink2)}",
    "#tab-mypanel .pm-mom[aria-pressed='true']{background:var(--pm-gold);border-color:var(--pm-gold);color:var(--pm-card)}#tab-mypanel .pm-mom[aria-pressed='true'] small{color:var(--pm-card)}",
    "#tab-mypanel .pm-mom.late{border-color:var(--pm-red);color:var(--pm-red)}#tab-mypanel .pm-mom.now{border-color:var(--pm-gold)}",
    "#tab-mypanel .pm-num{flex:none;width:26px;height:26px;border-radius:50%;background:var(--pm-gold);color:var(--pm-card);font-weight:700;font-size:13px;display:grid;place-items:center}",
    "#tab-mypanel .pm-det{border-top:1px solid var(--pm-line);padding-top:8px}#tab-mypanel .pm-det summary{cursor:pointer;font-weight:700;font-size:13px;color:var(--pm-ink2)}",
    "#tab-mypanel .pm-times{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0}#tab-mypanel .pm-times label{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--pm-ink2)}",
    "#tab-mypanel .pm-day{border:1px solid var(--pm-line);border-radius:10px;padding:8px 10px;margin-top:8px;font-size:13px}#tab-mypanel .pm-day b{display:block;text-transform:capitalize}",
    "#tab-mypanel .pm-day ol{margin:4px 0 4px 18px;padding:0}#tab-mypanel .pm-day .pm-q{color:var(--pm-ink2);font-style:italic}",
    ".pm-toast{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9999;max-width:min(360px,calc(100vw - 32px));background:#171927;color:#F1F0FF;border:1px solid #E8B658;border-radius:14px;padding:12px 14px;box-shadow:0 8px 28px rgba(0,0,0,.35);display:flex;flex-direction:column;gap:8px;font-family:inherit}",
    ".pm-toast[hidden]{display:none}",
    ".pm-toast b{font-size:15px}.pm-toast p{margin:0;font-size:13px;color:#C9CCE6}.pm-toast .pm-tb{display:flex;gap:8px;flex-wrap:wrap}.pm-toast button{border:1px solid #E8B658;background:transparent;color:#F1F0FF;border-radius:9px;padding:6px 11px;font:inherit;font-weight:600;cursor:pointer}.pm-toast button.pri{background:#E8B658;color:#171927}",
    "@media(max-width:900px){.pm-toast{bottom:calc(84px + env(safe-area-inset-bottom,0px))}}",
    "@media(max-width:900px){#tab-mypanel .pm-c7,#tab-mypanel .pm-c5,#tab-mypanel .pm-c8,#tab-mypanel .pm-c4,#tab-mypanel .pm-c12{grid-column:span 12}#tab-mypanel .pm-stats{grid-template-columns:repeat(2,minmax(0,1fr))}#tab-mypanel .pm-date{text-align:left}}",
    "@media(max-width:640px){#tab-mypanel .pm-form{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}#tab-mypanel .pm-form .pm-title,#tab-mypanel .pm-form .pm-btn{grid-column:1/-1}#tab-mypanel .pm-dtop{grid-template-columns:minmax(0,1fr)}#tab-mypanel .pm-dlist{grid-template-columns:minmax(0,1fr)}}"
  ].join("\n");

  var HTML = '' +
    '<div class="pm-top"><div><div class="pm-eyebrow" id="pmGreet"></div><h2>Panel de Marcelo</h2></div>' +
    '<div class="pm-date" aria-live="polite"><span class="pm-dow" id="pmDow"></span><span class="pm-dmy" id="pmDmy"></span><span class="pm-wk" id="pmWk"></span></div></div>' +
    '<div class="pm-seg" id="pmSeg" role="group" aria-label="Ver compromisos de"></div><div class="pm-stats" id="pmStats"></div>' +
    '<div class="pm-grid">' +
    '<section class="pm-card pm-c12"><div class="pm-card-h"><h3>Mind dump</h3><span class="pm-sub">Vacía tu cabeza: una idea o compromiso por línea. Nada se queda en el aire.</span></div>' +
    '<div class="pm-dtop"><textarea class="pm-inp" id="pmDumpIn" placeholder="Una idea o compromiso por línea" aria-label="Mind dump"></textarea><div style="display:flex;flex-direction:column;gap:6px"><select class="pm-inp" id="pmDumpArea" aria-label="Área"><option value="tryla">Tryla</option><option value="personal">Personal</option></select><button class="pm-btn p" id="pmDumpGo" type="button">Vaciar mente</button></div></div>' +
    '<div class="pm-dcols"><span class="pm-sub" id="pmDumpCount"></span><button class="pm-btn g" id="pmDumpClear" type="button">Limpiar los listos</button></div><ul class="pm-dlist pm-list" id="pmDump"></ul></section>' +
    '<section class="pm-card pm-c7"><div class="pm-card-h"><h3>Gratitud</h3><span class="pm-sub">Tus tres razones de hoy. Agradécelas en la mañana, por la tarde y antes de dormir.</span></div><div class="pm-list" id="pmGrat"></div><div class="pm-moms" id="pmMoms"></div><div class="pm-streak" id="pmStreak"></div>' +
    '<details class="pm-det"><summary>Horarios y avisos</summary><div class="pm-times" id="pmTimes"></div><div class="pm-sub" id="pmNotifSt"></div><button class="pm-btn" id="pmNotifBtn" type="button">Activar avisos del navegador</button></details>' +
    '<details class="pm-det"><summary>Historial</summary><div id="pmHist"></div></details></section>' +
    '<section class="pm-card pm-c5"><div class="pm-card-h"><h3>Visión del día</h3><span class="pm-sub">Lo que espero de hoy</span></div><textarea class="pm-vision" id="pmVision" aria-label="Visión del día" placeholder="Hoy espero que sea un día…"></textarea></section>' +
    '<section class="pm-card pm-c8"><div class="pm-card-h"><h3>Lo que viene</h3><span class="pm-sub">Importante y urgente en las próximas semanas</span></div><ul class="pm-list" id="pmUp"></ul><div class="pm-sec" id="pmHotH" hidden>Leads calientes sin tocar</div><ul class="pm-list" id="pmHot"></ul>' +
    '<form class="pm-form" id="pmUpForm"><input class="pm-inp pm-title" id="pmUpTitle" type="text" placeholder="Nuevo recordatorio (reunión, vuelo, entrega…)" aria-label="Título" autocomplete="off"><input class="pm-inp" id="pmUpDate" type="date" aria-label="Fecha"><input class="pm-inp" id="pmUpTime" type="time" aria-label="Hora"><select class="pm-inp" id="pmUpArea" aria-label="Área"><option value="tryla">Tryla</option><option value="personal">Personal</option></select><select class="pm-inp" id="pmUpLevel" aria-label="Prioridad"><option value="i">Importante</option><option value="u">Urgente</option></select><button class="pm-btn p" type="submit">Agregar</button></form></section>' +
    '<section class="pm-card pm-c4"><div class="pm-card-h"><h3>Enfoque</h3><span class="pm-sub">Sesiones cronometradas</span></div><input class="pm-inp" id="pmLabel" type="text" placeholder="¿En qué te vas a enfocar?" aria-label="Enfoque de la sesión" autocomplete="off">' +
    '<div class="pm-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="pm-tr" cx="50" cy="50" r="44" fill="none" stroke-width="6"/><circle class="pm-pr" id="pmRing" cx="50" cy="50" r="44" fill="none" stroke-width="6" stroke-linecap="round"/></svg><div class="pm-clock"><b id="pmClock" role="timer">25:00</b><span id="pmState">Listo</span></div></div>' +
    '<div class="pm-presets" id="pmPresets"></div><div class="pm-trow"><button class="pm-btn p" id="pmStart" type="button">Iniciar</button><button class="pm-btn" id="pmReset" type="button">Reiniciar</button><button class="pm-btn g" id="pmStop" type="button">Terminar</button></div><div class="pm-today" id="pmToday"></div></section>' +
    '</div>';

  function h(tag, props) {
    var e = document.createElement(tag); props = props || {};
    for (var k in props) { var v = props[k];
      if (k === "class") e.className = v; else if (k.indexOf("on") === 0) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v); }
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x != null) e.append(x.nodeType ? x : document.createTextNode(x)); });
      else e.append(c.nodeType ? c : document.createTextNode(c)); }
    return e;
  }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function keyOf(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function today() { return keyOf(new Date()); }
  function parse(k) { var p = k.split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function diff(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); }
  function uid() { var a = new Uint32Array(2); crypto.getRandomValues(a); return a[0].toString(36) + a[1].toString(36); }
  function checkBtn(on, label, fn) { var b = h("button", { class: "pm-chk", type: "button", "aria-pressed": on ? "true" : "false", "aria-label": label, onclick: fn }); b.innerHTML = CHECK; return b; }

  var root, state, q;
  function fresh() { return { v: 1, updated: 0, view: "all", gratitude: DEF_GRAT.slice(), gratPhrases: {}, gratTimes: { m: "08:00", t: "15:00", n: "21:30" }, gratDone: {}, visions: {}, upcoming: [], dump: [], focus: {} }; }
  function norm(s) {
    var f = fresh(); if (!s || typeof s !== "object") return f;
    var o = { v: 1, updated: +s.updated || 0, view: s.view === "personal" || s.view === "tryla" ? s.view : "all" };
    o.gratitude = Array.isArray(s.gratitude) && s.gratitude.length === 3 ? s.gratitude.map(String) : f.gratitude;
    o.gratDone = {};
    if (s.gratDone && typeof s.gratDone === "object") Object.keys(s.gratDone).forEach(function (k) {
      var v = s.gratDone[k]; o.gratDone[k] = Array.isArray(v) ? { m: !!v[0], t: !!v[1], n: !!v[2] } : { m: !!(v && v.m), t: !!(v && v.t), n: !!(v && v.n) }; });
    o.gratPhrases = s.gratPhrases && typeof s.gratPhrases === "object" ? s.gratPhrases : {};
    var gt = s.gratTimes || {}; o.gratTimes = { m: gt.m || "08:00", t: gt.t || "15:00", n: gt.n || "21:30" };
    o.visions = s.visions && typeof s.visions === "object" ? s.visions : {};
    o.upcoming = Array.isArray(s.upcoming) ? s.upcoming : [];
    o.dump = Array.isArray(s.dump) ? s.dump : [];
    o.focus = s.focus && typeof s.focus === "object" ? s.focus : {};
    var cut = today();
    [o.gratDone, o.gratPhrases, o.visions, o.focus].forEach(function (m) { Object.keys(m).forEach(function (k) { if (diff(k, cut) > 150) delete m[k]; }); });
    return o;
  }
  function load() { try { state = norm(JSON.parse(localStorage.getItem(KEY) || "null")); } catch (e) { state = fresh(); } }
  function save() {
    state.updated = Date.now();
    var v = JSON.stringify(state), crm = window.TrylaCRM;
    if (crm && crm.syncSet) crm.syncSet(KEY, v); else { try { localStorage.setItem(KEY, v); } catch (e) {} }
  }

  var AREAS = [["all", "Todo"], ["personal", "Personal"], ["tryla", "Tryla"]];
  function areaOf(it) { return it.area === "tryla" ? "tryla" : "personal"; }
  function inView(it) { return state.view === "all" || areaOf(it) === state.view; }
  function showCrm() { return state.view !== "personal"; }
  function crm() { return window.TrylaCRM || {}; }
  /* tareas abiertas del CRM con fecha: vencidas, hoy y las de las próximas 3 semanas */
  function crmTasks() {
    if (!showCrm() || !crm().tasks) return [];
    var t = today();
    return crm().tasks().filter(function (x) { return x.dueAt && diff(t, x.dueAt) <= 21; });
  }
  function crmHot() { return showCrm() && crm().hotUntouched ? crm().hotUntouched() : []; }
  function renderSeg() {
    var box = q("#pmSeg"); box.textContent = "";
    AREAS.forEach(function (a) {
      box.append(h("button", { type: "button", "aria-pressed": String(state.view === a[0]), onclick: function () { state.view = a[0]; save(); renderAll(); } }, a[1]));
    });
    var def = state.view === "personal" ? "personal" : "tryla";
    q("#pmUpArea").value = def; q("#pmDumpArea").value = def;
  }
  function isoWeek(d) { var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); var n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); var y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y) / 86400000 + 1) / 7); }
  function renderHead() {
    var d = new Date(), hr = d.getHours();
    q("#pmGreet").textContent = hr < 12 ? "Buenos días, Marcelo" : hr < 19 ? "Buenas tardes, Marcelo" : "Buenas noches, Marcelo";
    q("#pmDow").textContent = d.toLocaleDateString("es-MX", { weekday: "long" });
    q("#pmDmy").textContent = d.toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });
    q("#pmWk").textContent = "Semana " + isoWeek(d);
  }
  function stat(k, v, pct) { return h("div", { class: "pm-stat" }, h("span", { class: "pm-k" }, k), h("span", { class: "pm-v" }, v), h("div", { class: "pm-bar" }, h("i", { style: "width:" + Math.max(0, Math.min(100, pct)) + "%" }))); }
  function renderStats() {
    var t = today(), gd = state.gratDone[t] || {}, g = (gd.m ? 1 : 0) + (gd.t ? 1 : 0) + (gd.n ? 1 : 0);
    var mine = state.upcoming.concat(state.dump).filter(inView);
    var closed = mine.filter(function (x) { return x.done && x.doneAt === t; }).length;
    var open = mine.filter(function (x) { return !x.done; }).length + crmTasks().length;
    var f = state.focus[t] || { sessions: 0, min: 0 }, box = q("#pmStats"); box.textContent = "";
    box.append(stat("Gratitud", h("span", null, g + "/3"), g / 3 * 100),
      stat("Cerrado hoy", h("span", null, String(closed)), Math.min(100, closed * 20)),
      stat("Por resolver", h("span", null, String(open), " ", h("small", null, "abiertos")), open === 0 ? 100 : 0),
      stat("Enfoque hoy", h("span", null, String(f.min), " ", h("small", null, "min · " + f.sessions + (f.sessions === 1 ? " sesión" : " sesiones"))), f.min / 120 * 100));
  }
  function streak() {
    var n = 0, d = new Date(), k = keyOf(d);
    function full(k) { var a = state.gratDone[k]; return a && a.m && a.t && a.n; }
    if (!full(k)) d.setDate(d.getDate() - 1);
    for (;;) { k = keyOf(d); if (full(k)) { n++; d.setDate(d.getDate() - 1); } else break; if (n > 400) break; }
    return n;
  }
  var MOMS = [["m", "Mañana"], ["t", "Tarde"], ["n", "Antes de dormir"]];
  function phrasesFor(t) {
    if (state.gratPhrases[t]) return state.gratPhrases[t];
    var ks = Object.keys(state.gratPhrases).filter(function (k) { return k < t; }).sort();
    return ks.length ? state.gratPhrases[ks[ks.length - 1]] : state.gratitude;
  }
  function mins(hhmm) { var p = (hhmm || "0:0").split(":"); return (+p[0] || 0) * 60 + (+p[1] || 0); }
  function curMoment() {
    var d = new Date(), now = d.getHours() * 60 + d.getMinutes(), cur = null;
    MOMS.forEach(function (m) { if (now >= mins(state.gratTimes[m[0]])) cur = m[0]; });
    return cur;
  }
  function setMoment(k, val) {
    var t = today(), a = state.gratDone[t] || (state.gratDone[t] = { m: false, t: false, n: false }); a[k] = val; save();
  }
  function renderGrat() {
    var t = today(), box = q("#pmGrat"); box.textContent = "";
    var ph = phrasesFor(t);
    for (var i = 0; i < 3; i++) (function (i) {
      var inp = h("input", { type: "text", "aria-label": "Razón de gratitud " + (i + 1), oninput: function (e) {
        var cur = (state.gratPhrases[t] || (state.gratPhrases[t] = phrasesFor(t).slice())); cur[i] = e.target.value; save(); } });
      inp.value = ph[i];
      box.append(h("div", { class: "pm-g" }, h("span", { class: "pm-num" }, String(i + 1)), inp));
    })(i);
    var done = state.gratDone[t] || {}, now = curMoment(), moms = q("#pmMoms"); moms.textContent = "";
    MOMS.forEach(function (m, idx) {
      var late = !done[m[0]] && now && MOMS.findIndex(function (x) { return x[0] === now; }) > idx;
      moms.append(h("button", { class: "pm-mom" + (late ? " late" : "") + (now === m[0] && !done[m[0]] ? " now" : ""), type: "button", "aria-pressed": done[m[0]] ? "true" : "false",
        onclick: function () { setMoment(m[0], !done[m[0]]); hideToast(); renderGrat(); renderStats(); } },
        h("span", null, (done[m[0]] ? "✓ " : "") + m[1]), h("small", null, state.gratTimes[m[0]])));
    });
    var s = streak(); q("#pmStreak").textContent = s > 0 ? "Racha: " + s + (s === 1 ? " día" : " días") + " con los tres momentos agradecidos" : "";
    var tm = q("#pmTimes"); if (!tm.firstChild) MOMS.forEach(function (m) {
      var inp = h("input", { class: "pm-inp", type: "time", "aria-label": "Hora de " + m[1], onchange: function (e) { if (e.target.value) { state.gratTimes[m[0]] = e.target.value; save(); renderGrat(); } } });
      inp.value = state.gratTimes[m[0]]; tm.append(h("label", null, m[1], inp)); });
    renderNotifSt(); renderHist();
  }
  function renderHist() {
    var box = q("#pmHist"); box.textContent = ""; var t = today(), keys = {};
    [state.gratPhrases, state.gratDone, state.visions].forEach(function (m) { Object.keys(m).forEach(function (k) { if (k < t) keys[k] = 1; }); });
    var days = Object.keys(keys).sort().reverse().slice(0, 30);
    if (!days.length) { box.append(h("div", { class: "pm-empty", style: "margin-top:8px" }, "Aquí quedará el historial de tus frases de cada día.")); return; }
    days.forEach(function (k) {
      var d = new Date(k + "T12:00:00"), g = state.gratDone[k] || {}, ph = state.gratPhrases[k];
      var marks = MOMS.map(function (m) { return (g[m[0]] ? "✓ " : "– ") + m[1]; }).join("  ·  ");
      box.append(h("div", { class: "pm-day" }, h("b", null, d.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })),
        ph ? h("ol", null, ph.map(function (x) { return h("li", null, x); })) : null,
        state.visions[k] ? h("div", { class: "pm-q" }, "Visión: " + state.visions[k]) : null,
        h("div", { class: "pm-sub" }, marks)));
    });
  }

  /* avisos: mañana, tarde y antes de dormir (solo con el CRM abierto en el navegador) */
  var toastEl = null, lastNotif = {}, REPEAT = 45 * 60000;
  function hideToast() { if (toastEl) toastEl.hidden = true; }
  function notifSupported() { return typeof Notification !== "undefined"; }
  function renderNotifSt() {
    var st = q("#pmNotifSt"), btn = q("#pmNotifBtn");
    if (!notifSupported()) { st.textContent = "Este navegador solo muestra el aviso dentro del CRM."; btn.hidden = true; return; }
    var p = Notification.permission;
    st.textContent = p === "granted" ? "Avisos del navegador activados. Funcionan con el CRM abierto." : p === "denied" ? "Los avisos del navegador están bloqueados; verás el recuadro dentro del CRM." : "Siempre verás un recuadro dentro del CRM. Activa los avisos del navegador para recibirlos también fuera de la pestaña.";
    btn.hidden = p !== "default";
  }
  function showReminder(k) {
    var label = MOMS.filter(function (m) { return m[0] === k; })[0][1].toLowerCase();
    var msg = k === "n" ? "Antes de dormir, da gracias por tu día." : k === "m" ? "Empieza el día agradeciendo." : "Un momento para agradecer esta tarde.";
    if (!toastEl) { toastEl = h("div", { class: "pm-toast", role: "status", hidden: true }); document.body.appendChild(toastEl); }
    toastEl.textContent = "";
    toastEl.append(h("b", null, "🙏 Gratitud · " + label), h("p", null, msg),
      h("div", { class: "pm-tb" },
        h("button", { class: "pri", type: "button", onclick: function () { setMoment(k, true); hideToast(); if (root) { renderGrat(); renderStats(); } } }, "Ya agradecí"),
        h("button", { type: "button", onclick: function () { hideToast(); if (window.TrylaQuote && window.TrylaQuote.switchTab) window.TrylaQuote.switchTab("mypanel"); } }, "Ir al panel"),
        h("button", { type: "button", onclick: hideToast }, "Más tarde")));
    toastEl.hidden = false;
    if (notifSupported() && Notification.permission === "granted") { try { new Notification("Gratitud · " + label, { body: msg, tag: "pm-grat-" + k }); } catch (e) {} }
  }
  function checkReminders() {
    if (!state) return; var k = curMoment(); if (!k) return;
    var d = state.gratDone[today()] || {}; if (d[k]) return;
    var key = today() + k, last = lastNotif[key] || 0;
    if (Date.now() - last >= REPEAT) { lastNotif[key] = Date.now(); showReminder(k); }
  }

  function visionFor(t) {
    if (state.visions[t] != null) return state.visions[t];
    var ks = Object.keys(state.visions).filter(function (k) { return k < t; }).sort();
    return ks.length ? state.visions[ks[ks.length - 1]] : DEF_VIS;
  }
  function renderVision() { var v = q("#pmVision"); if (document.activeElement !== v) v.value = visionFor(today()); }
  function rel(date, done) {
    if (!date) return { text: "Sin fecha", late: false };
    var d = diff(today(), date);
    if (d === 0) return { text: "Hoy", late: false }; if (d === 1) return { text: "Mañana", late: false };
    if (d > 1) return { text: "En " + d + " días", late: false };
    return { text: done ? "Hace " + (-d) + " días" : "Vencido hace " + (-d) + (d === -1 ? " día" : " días"), late: !done };
  }
  function fmtTime(t) { if (!t) return ""; var p = t.split(":"), x = +p[0]; return (x % 12 || 12) + ":" + p[1] + (x < 12 ? " a. m." : " p. m."); }
  function renderUp() {
    var ul = q("#pmUp"); ul.textContent = "";
    var items = [];
    state.upcoming.filter(inView).forEach(function (it) { items.push({ m: it, date: it.date, time: it.time, done: !!it.done }); });
    crmTasks().forEach(function (c) { items.push({ c: c, date: c.dueAt, time: "", done: false }); });
    items.sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      var ka = (a.date || "9999") + (a.time || ""), kb = (b.date || "9999") + (b.time || ""); return ka < kb ? -1 : ka > kb ? 1 : 0; });
    if (!items.length) { ul.append(h("li", { class: "pm-empty" }, "Nada a la vista. Agrega reuniones, viajes y entregas que no quieres olvidar.")); }
    items.forEach(function (e) {
      var dd = e.date ? new Date(e.date + "T12:00:00") : null, r = rel(e.date, e.done), lv, title, tag, check, del = null, who = null;
      if (e.m) {
        var it = e.m; lv = it.level === "u" || it.level === "urgente"; title = it.title;
        tag = state.view === "all" ? h("span", { class: "pm-tag" + (areaOf(it) === "tryla" ? " tr" : "") }, areaOf(it) === "tryla" ? "Tryla" : "Personal") : null;
        check = checkBtn(!!it.done, "Marcar como hecho", function () { it.done = !it.done; it.doneAt = it.done ? today() : null; save(); renderUp(); renderStats(); });
        del = h("button", { class: "pm-x", type: "button", "aria-label": "Borrar recordatorio", onclick: function () { state.upcoming = state.upcoming.filter(function (x) { return x !== it; }); save(); renderUp(); renderStats(); } }, "×");
      } else {
        var c = e.c, dd2 = diff(today(), c.dueAt); lv = dd2 <= 0; title = c.text;
        tag = h("span", { class: "pm-tag tr" }, "CRM");
        who = h("button", { class: "pm-link", type: "button", onclick: function () { if (crm().openClient) crm().openClient(c.clientId); } }, c.client);
        check = checkBtn(false, "Marcar tarea del CRM como hecha", function () { if (crm().toggleTask) crm().toggleTask(c.clientId, c.id); renderUp(); renderStats(); renderHot(); });
      }
      var meta = h("div", { class: "pm-meta" }, h("span", { class: "pm-pill " + (lv ? "u" : "i") }, lv ? "Urgente" : "Importante"),
        h("span", { class: r.late ? "pm-late" : "" }, r.text), e.time ? h("span", null, "· " + fmtTime(e.time)) : null, tag, who);
      ul.append(h("li", { class: "pm-item" + (e.done ? " done" : "") }, check,
        h("div", { class: "pm-db" }, h("b", null, dd ? String(dd.getDate()) : "–"), h("span", null, dd ? MES[dd.getMonth()] : "s/f")),
        h("div", { class: "pm-body" }, h("span", { class: "pm-t" }, title), meta), del));
    });
  }
  function renderHot() {
    var ul = q("#pmHot"); ul.textContent = ""; var arr = crmHot();
    q("#pmHotH").hidden = !arr.length;
    arr.forEach(function (c) {
      ul.append(h("li", { class: "pm-item" },
        h("div", { class: "pm-db" }, h("b", null, String(c.days)), h("span", null, "días")),
        h("div", { class: "pm-body" }, h("span", { class: "pm-t" }, c.name), h("div", { class: "pm-meta" }, h("span", { class: "pm-pill u" }, "Urgente"), h("span", { class: "pm-tag tr" }, "CRM"), h("span", null, "Lead caliente sin contacto"))),
        h("button", { class: "pm-btn", type: "button", onclick: function () { if (crm().openClient) crm().openClient(c.id); } }, "Abrir")));
    });
  }
  function renderDump() {
    var ul = q("#pmDump"); ul.textContent = "";
    var list = state.dump.filter(inView);
    var arr = list.slice().sort(function (a, b) { return a.done === b.done ? 0 : a.done ? 1 : -1; });
    var open = list.filter(function (x) { return !x.done; }).length, dn = list.length - open;
    q("#pmDumpCount").textContent = open + " por resolver · " + dn + " listos"; q("#pmDumpClear").hidden = dn === 0;
    if (!arr.length) { ul.append(h("li", { class: "pm-empty", style: "grid-column:1/-1" }, "Tu mente está vacía. Escribe arriba todo lo que tengas pendiente.")); return; }
    arr.forEach(function (it) {
      ul.append(h("li", { class: "pm-item" + (it.done ? " done" : "") },
        checkBtn(!!it.done, "Marcar como hecho", function () { it.done = !it.done; it.doneAt = it.done ? today() : null; save(); renderDump(); renderStats(); }),
        h("div", { class: "pm-body" }, h("span", { class: "pm-t" }, it.text), state.view === "all" ? h("span", { class: "pm-tag" + (areaOf(it) === "tryla" ? " tr" : "") }, areaOf(it) === "tryla" ? "Tryla" : "Personal") : null),
        h("button", { class: "pm-x", type: "button", "aria-label": "Borrar", onclick: function () { state.dump = state.dump.filter(function (x) { return x !== it; }); save(); renderDump(); renderStats(); } }, "×")));
    });
  }

  /* temporizador (sigue corriendo aunque cambies de pestaña) */
  var T = { total: 25 * 60, remaining: 25 * 60, running: false, endAt: 0, iv: 0, audio: null }, C = 2 * Math.PI * 44, baseTitle = "";
  function mmss(s) { return pad(Math.floor(s / 60)) + ":" + pad(s % 60); }
  function paintTimer() {
    q("#pmClock").textContent = mmss(T.remaining);
    q("#pmRing").setAttribute("stroke-dashoffset", (C * (1 - T.remaining / T.total)).toFixed(2));
    q("#pmState").textContent = T.running ? "En marcha" : (T.remaining === T.total ? "Listo" : T.remaining === 0 ? "Terminada" : "En pausa");
    q("#pmStart").textContent = T.running ? "Pausar" : (T.remaining < T.total && T.remaining > 0 ? "Continuar" : "Iniciar");
    q("#pmStop").disabled = T.remaining === T.total;
    document.title = T.running ? mmss(T.remaining) + " · " + baseTitle : baseTitle;
    var f = state.focus[today()] || { sessions: 0, min: 0 };
    q("#pmToday").textContent = "Hoy: " + f.sessions + (f.sessions === 1 ? " sesión" : " sesiones") + " · " + f.min + " min de enfoque";
    root.querySelectorAll("#pmPresets button").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.m * 60 === T.total)); });
    root.querySelectorAll("#pmPresets button,#pmPresets input").forEach(function (x) { x.disabled = T.running; });
  }
  function addFocus(min, session) {
    if (min <= 0 && !session) return; var t = today(), f = state.focus[t] || (state.focus[t] = { sessions: 0, min: 0 });
    f.min += min; if (session) f.sessions += 1; save(); renderStats();
  }
  function beep() {
    try { var a = T.audio; if (!a) return; [0, .28, .56].forEach(function (dt, i) { var o = a.createOscillator(), g = a.createGain(); o.type = "sine"; o.frequency.value = i === 2 ? 988 : 784;
      g.gain.setValueAtTime(.0001, a.currentTime + dt); g.gain.exponentialRampToValueAtTime(.25, a.currentTime + dt + .03); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + dt + .25);
      o.connect(g); g.connect(a.destination); o.start(a.currentTime + dt); o.stop(a.currentTime + dt + .28); }); } catch (e) {}
  }
  function tick() {
    T.remaining = Math.max(0, Math.round((T.endAt - Date.now()) / 1000));
    if (T.remaining <= 0) { clearInterval(T.iv); T.running = false; T.remaining = 0; addFocus(Math.round(T.total / 60), true); beep(); paintTimer(); return; }
    paintTimer();
  }
  function setTotal(min) { min = Math.max(1, Math.min(180, Math.round(+min) || 25)); T.total = min * 60; T.remaining = T.total; paintTimer(); }

  function renderAll() { renderSeg(); renderHead(); renderStats(); renderGrat(); renderVision(); renderUp(); renderHot(); renderDump(); paintTimer(); }
  function editing() { var a = document.activeElement; return a && root.contains(a) && (a.tagName === "INPUT" || a.tagName === "TEXTAREA"); }

  function init() {
    root = document.getElementById("tab-mypanel"); if (!root) return;
    q = function (s) { return root.querySelector(s); };
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    root.innerHTML = HTML; baseTitle = document.title; load();
    q("#pmRing").setAttribute("stroke-dasharray", C.toFixed(2));
    q("#pmUpForm").addEventListener("submit", function (e) {
      e.preventDefault(); var t = q("#pmUpTitle").value.trim(); if (!t) { q("#pmUpTitle").focus(); return; }
      state.upcoming.push({ id: uid(), title: t, date: q("#pmUpDate").value, time: q("#pmUpTime").value, level: q("#pmUpLevel").value, area: q("#pmUpArea").value, done: false });
      q("#pmUpTitle").value = ""; q("#pmUpDate").value = ""; q("#pmUpTime").value = ""; save(); renderUp(); renderStats(); q("#pmUpTitle").focus();
    });
    q("#pmDumpGo").addEventListener("click", function () {
      var lines = q("#pmDumpIn").value.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (!lines.length) { q("#pmDumpIn").focus(); return; }
      lines.forEach(function (s) { state.dump.unshift({ id: uid(), text: s, area: q("#pmDumpArea").value, done: false }); });
      q("#pmDumpIn").value = ""; save(); renderDump(); renderStats(); q("#pmDumpIn").focus();
    });
    q("#pmDumpClear").addEventListener("click", function () { state.dump = state.dump.filter(function (x) { return !(x.done && inView(x)); }); save(); renderDump(); renderStats(); });
    q("#pmVision").addEventListener("input", function (e) { state.visions[today()] = e.target.value; save(); });
    q("#pmStart").addEventListener("click", function () {
      if (T.running) { clearInterval(T.iv); T.running = false; T.remaining = Math.max(0, Math.round((T.endAt - Date.now()) / 1000)); paintTimer(); return; }
      if (T.remaining <= 0) T.remaining = T.total;
      try { T.audio = T.audio || new (window.AudioContext || window.webkitAudioContext)(); if (T.audio.state === "suspended") T.audio.resume(); } catch (e) {}
      T.endAt = Date.now() + T.remaining * 1000; T.running = true; T.iv = setInterval(tick, 250); paintTimer();
    });
    q("#pmReset").addEventListener("click", function () { clearInterval(T.iv); T.running = false; T.remaining = T.total; paintTimer(); });
    q("#pmStop").addEventListener("click", function () {
      var left = T.running ? Math.max(0, Math.round((T.endAt - Date.now()) / 1000)) : T.remaining; clearInterval(T.iv); T.running = false;
      var done = Math.floor((T.total - left) / 60); if (left > 0 && done >= 1) addFocus(done, false); T.remaining = T.total; paintTimer();
    });
    var box = q("#pmPresets");
    [15, 25, 45, 60, 90].forEach(function (m) { box.append(h("button", { type: "button", "data-m": m, "aria-pressed": "false", onclick: function () { if (!T.running) setTotal(m); } }, m + " min")); });
    box.append(h("input", { class: "pm-inp", type: "number", min: "1", max: "180", placeholder: "otro", "aria-label": "Minutos personalizados", onchange: function (e) { if (!T.running && e.target.value) { setTotal(e.target.value); e.target.value = ""; } } }));
    q("#pmNotifBtn").addEventListener("click", function () { if (notifSupported()) Notification.requestPermission().then(renderNotifSt, renderNotifSt); });
    renderAll();
    setInterval(checkReminders, 30000); setTimeout(checkReminders, 4000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) checkReminders(); });
    var cur = today();
    setInterval(function () { var t = today(); if (t !== cur) { cur = t; renderAll(); } else renderHead(); }, 60000);
  }

  /* al abrir la pestaña vuelve a leer lo guardado (por si llegó algo de la nube) */
  window.TrylaMyPanel = { render: function () { if (!root || editing()) return; load(); renderAll(); }, init: init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
