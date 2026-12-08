(async function () {
  // Espera a que la nube sincronice los datos (modo local resuelve al instante)
  await (window.__novaReady || Promise.resolve());

  // ===== Tema claro/oscuro (claro es el primario/por defecto) =====
  (function () {
    const btn = document.getElementById("themeToggle");
    if (!btn) return;
    function apply(theme) {
      if (theme === "dark") {
        document.documentElement.setAttribute("data-theme", "dark");
        btn.setAttribute("aria-checked", "true");
      } else {
        document.documentElement.removeAttribute("data-theme");
        btn.setAttribute("aria-checked", "false");
      }
    }
    let current = "light";
    try {
      current = localStorage.getItem("trylaTheme") === "dark" ? "dark" : "light";
    } catch (e) {}
    apply(current);
    btn.addEventListener("click", () => {
      current = current === "dark" ? "light" : "dark";
      apply(current);
      try { localStorage.setItem("trylaTheme", current); } catch (e) {}
    });
  })();

  // ===== Idioma de la cotizacion: toggle coqueton ES/EN sobre el <select> real =====
  (function () {
    const toggle = document.getElementById("langToggle");
    const thumb = document.getElementById("langThumb");
    const select = document.getElementById("fIdioma");
    if (!toggle || !select) return;
    function reflect() {
      const isEn = select.value === "en";
      toggle.setAttribute("aria-checked", isEn ? "true" : "false");
      thumb.textContent = isEn ? "EN" : "ES";
    }
    toggle.addEventListener("click", () => {
      select.value = select.value === "en" ? "es" : "en";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      reflect();
    });
    select.addEventListener("change", reflect);
    reflect();
  })();

  // Guarda en localStorage y, si la nube está activa, también la sube.
  // guardWrites=true revisa primero si otro dispositivo cambio este dato desde
  // que se cargo la pagina, y avisa antes de sobreescribirlo (clientes/cotizaciones).
  // Para datos de bajo riesgo (precios, log de actividad) se sube directo.
  function syncSet(key, value, guardWrites) {
    localStorage.setItem(key, value);
    if (!(window.NovaCloud && window.NovaCloud.enabled)) return;
    if (!guardWrites || typeof window.NovaCloud.checkConflict !== "function") {
      window.NovaCloud.push(key, value);
      return;
    }
    window.NovaCloud.checkConflict(key).then((result) => {
      if (result && result.conflict) {
        const proceed = confirm(
          "Estos datos se modificaron en otro dispositivo/navegador desde que cargaste esta pagina.\n\n" +
          "Si guardas ahora, tu version puede sobreescribir esos cambios.\n\n" +
          "Recomendado: cancela y recarga la pagina (F5) para traer lo mas reciente antes de continuar.\n\n" +
          "¿Guardar de todas formas?"
        );
        if (!proceed) return;
      }
      window.NovaCloud.push(key, value);
    });
  }

  const catalogEl = document.getElementById("catalog");
  const lineItemsEl = document.getElementById("lineItems");
  const sizePresetEl = document.getElementById("fSizePreset");
  const specsEl = document.getElementById("fSpecs");

  const fClientSelect = document.getElementById("fClientSelect");
  const fCliente = document.getElementById("fCliente");
  const fContacto = document.getElementById("fContacto");
  const fNumero = document.getElementById("fNumero");
  const fEntrega = document.getElementById("fEntrega");
  const fFecha = document.getElementById("fFecha");
  const fGarantia = document.getElementById("fGarantia");
  const fIdioma = document.getElementById("fIdioma");

  const tSubtotal = document.getElementById("tSubtotal");

  const previewWrap = document.getElementById("previewWrap");
  const previewDoc = document.getElementById("previewDoc");

  const quickAddInput = document.getElementById("quickAddInput");
  const quickAddPrice = document.getElementById("quickAddPrice");
  const catalogList = document.getElementById("catalogList");

  const finPrincipal = document.getElementById("finPrincipal");
  const finTasa = document.getElementById("finTasa");
  const finPlazo = document.getElementById("finPlazo");
  const finIncluirPdf = document.getElementById("finIncluirPdf");
  const finUseSaldoBtn = document.getElementById("finUseSaldoBtn");
  const finSummary = document.getElementById("finSummary");
  const finPagoMensual = document.getElementById("finPagoMensual");
  const finTotalIntereses = document.getElementById("finTotalIntereses");
  const finTotalPagar = document.getElementById("finTotalPagar");
  const finTableWrap = document.getElementById("finTableWrap");
  const finTableBody = document.getElementById("finTableBody");
  const finExhibitBtn = document.getElementById("finExhibitBtn");
  const finQuoteSelect = document.getElementById("finQuoteSelect");
  const finControls = document.getElementById("finControls");
  const finSaveBtn = document.getElementById("finSaveBtn");

  const invQuoteSelect = document.getElementById("invQuoteSelect");
  const invConvertBtn = document.getElementById("invConvertBtn");
  const invActivePanel = document.getElementById("invActivePanel");
  const invActiveLabel = document.getElementById("invActiveLabel");
  const payFecha = document.getElementById("payFecha");
  const payMonto = document.getElementById("payMonto");
  const payConcepto = document.getElementById("payConcepto");
  const payAddBtn = document.getElementById("payAddBtn");
  const payCancelEditBtn = document.getElementById("payCancelEditBtn");

  const clientsSearch = document.getElementById("clientsSearch");
  const clientsDateFrom = document.getElementById("clientsDateFrom");
  const clientsDateTo = document.getElementById("clientsDateTo");
  const pipelineSearch = document.getElementById("pipelineSearch");
  const pipelineDateFrom = document.getElementById("pipelineDateFrom");
  const pipelineDateTo = document.getElementById("pipelineDateTo");
  const pipelineAssigneeFilter = document.getElementById("pipelineAssigneeFilter");
  const pipelineMyLeadsBtn = document.getElementById("pipelineMyLeads");
  let pipelineMyLeadsOnly = false;
  const clientsSortDateBtn = document.getElementById("clientsSortDate");
  const pipelineSortDateBtn = document.getElementById("pipelineSortDate");
  const clientsFilterToggle = document.getElementById("clientsFilterToggle");
  const pipelineFilterToggle = document.getElementById("pipelineFilterToggle");
  const clientsFilterName = document.getElementById("clientsFilterName");
  const clientsFilterContacto = document.getElementById("clientsFilterContacto");
  const clientsFilterNegocio = document.getElementById("clientsFilterNegocio");
  const clientsFilterCiudad = document.getElementById("clientsFilterCiudad");
  const clientsFilterEstatus = document.getElementById("clientsFilterEstatus");
  const clientsFilterNotas = document.getElementById("clientsFilterNotas");
  const pipelineFilterCliente = document.getElementById("pipelineFilterCliente");
  const pipelineFilterTelefono = document.getElementById("pipelineFilterTelefono");
  const pipelineFilterCiudad = document.getElementById("pipelineFilterCiudad");
  const pipelineFilterEtapa = document.getElementById("pipelineFilterEtapa");
  const pipelineFilterNotas = document.getElementById("pipelineFilterNotas");
  const quotesSearch = document.getElementById("quotesSearch");
  const invoicesSearch = document.getElementById("invoicesSearch");
  const payTableWrap = document.getElementById("payTableWrap");
  const payTableBody = document.getElementById("payTableBody");
  const payTotalVenta = document.getElementById("payTotalVenta");
  const payTotalPagado = document.getElementById("payTotalPagado");
  const paySaldo = document.getElementById("paySaldo");
  const payInvoiceBtn = document.getElementById("payInvoiceBtn");

  const PRICES_KEY = "novaCatalogPrices";
  const CLIENTS_KEY = "novaClients";
  const QUOTES_KEY = "novaQuotes";
  const ACTIVITY_KEY = "novaActivityLog";
  const ACTIVITY_MAX = 200;
  const CUSTOM_FIELDS_KEY = "novaCustomFields";
  const SEQUENCES_KEY = "novaSequences";

  // Etapas del pipeline de leads (columnas del Kanban y opciones de estatus del cliente)
  const PIPELINE_STAGES = ["Cold", "Warm", "HOT", "Closed", "HOLD", "Lost", "Trash"];
  // Trash = basura (no interesados, numeros malos, duplicados): no cuenta en el embudo ni genera avisos de tareas
  // HOLD = en pausa (mismas sub-etapas que HOT): tampoco es parte del embudo
  const FUNNEL_STAGES = PIPELINE_STAGES.filter((s) => s !== "Trash" && s !== "HOLD");
  // Grupo/campana: leads con c.grupo === "Utah Colds" viven en su propio pipeline ("Utah").
  // Es una etiqueta permanente: el estatus (Cold/Warm/...) se maneja aparte y el grupo no cambia al mover etapas.
  const COLD_GROUP = "Utah Colds";
  const PIPELINE_SCOPE_KEY = "trylaPipelineScope";
  const PIPELINE_PERIOD_KEY = "trylaPipelinePeriod";
  const PIPELINE_LIMIT_KEY = "trylaPipelineLimit";
  const pipelineLimitEl = document.getElementById("pipelineLimit");
  const pipelineQuoteEl = document.getElementById("pipelineQuote");
  if (pipelineQuoteEl) pipelineQuoteEl.addEventListener("change", () => { renderPipeline(); });
  let plScrollTo = null;
  let plAnimStage = null; // columna a la que se le aplica la animacion
  let plAnim = null; // animacion de la siguiente render: "expand" | "collapse" | "filter"
  const pipelineExtra = {}; // etapa -> tarjetas extra mostradas con "Ver mas"
  const pipelineScopeEl = document.getElementById("pipelineScope");
  const pipelinePeriodEl = document.getElementById("pipelinePeriod");

  const savedPrices = JSON.parse(localStorage.getItem(PRICES_KEY) || "{}");
  let clients = JSON.parse(localStorage.getItem(CLIENTS_KEY) || "[]");
  let customFieldDefs = JSON.parse(localStorage.getItem(CUSTOM_FIELDS_KEY) || "[]");
  function persistCustomFieldDefs() {
    syncSet(CUSTOM_FIELDS_KEY, JSON.stringify(customFieldDefs), true);
  }

  let sequenceTemplates = JSON.parse(
    localStorage.getItem(SEQUENCES_KEY) ||
      JSON.stringify([
        {
          id: "seq_estandar",
          name: "Seguimiento estandar",
          steps: [
            { text: "Llamar para presentarse y entender la necesidad", days: 0 },
            { text: "Enviar cotizacion por correo", days: 1 },
            { text: "Llamar de seguimiento", days: 3 },
            { text: "Revisar estatus / ultima llamada", days: 7 },
          ],
        },
      ])
  );
  function persistSequenceTemplates() {
    syncSet(SEQUENCES_KEY, JSON.stringify(sequenceTemplates), true);
  }

  // Migra clientes guardados con el esquema de etapas anterior (Lead/Contactado/Cotizado/
  // Negociacion/Aceptado/Perdido) al nuevo (Cold/Warm/HOT/Finance/Cash/Closed), una sola vez.
  (function migrateClientStatuses() {
    const STATUS_MIGRATION = { Lead: "Cold", Contactado: "Warm", Cotizado: "HOT", Negociacion: "HOT", Aceptado: "Closed", Perdido: "Cold" };
    let migrated = false;
    clients.forEach((c) => {
      if (c.status && PIPELINE_STAGES.indexOf(c.status) === -1 && STATUS_MIGRATION[c.status]) {
        c.status = STATUS_MIGRATION[c.status];
        migrated = true;
      }
    });
    // Finance y Cash ya no son columnas: ahora son sub-etapas dentro de HOT
    const LEGACY_HOT_SUB = { Finance: "Financiamiento", Cash: "Cash" };
    clients.forEach((c) => {
      if (LEGACY_HOT_SUB[c.status]) {
        c.substage = LEGACY_HOT_SUB[c.status];
        c.status = "HOT";
        c.subAt = c.movedAt || c.subAt || Date.now();
        if (c.substage === "Financiamiento") c.needsFinancing = true;
        migrated = true;
      }
    });
    if (migrated) syncSet(CLIENTS_KEY, JSON.stringify(clients));
  })();

  // Rellena createdAt en clientes que no lo tengan (de antes de que existiera el
  // campo): los creados manualmente llevan el timestamp escondido en su id
  // ("c" + Date.now()); los que vinieron del Sheet ("sheet-N") se quedan sin
  // fecha conocida -- no hay forma de recuperarla despues del hecho.
  (function backfillClientDates() {
    let migrated = false;
    clients.forEach((c) => {
      if (!c.createdAt && /^c\d+$/.test(c.id)) {
        c.createdAt = parseInt(c.id.slice(1), 10);
        migrated = true;
      }
    });
    if (migrated) syncSet(CLIENTS_KEY, JSON.stringify(clients));
  })();

  // ---- Fecha de un cliente (para mostrar y filtrar en Clientes/Pipeline) ----
  function formatClientDate(c) {
    return c.createdAt ? new Date(c.createdAt).toLocaleDateString("es-MX", { dateStyle: "medium" }) : "—";
  }
  // El filtro usa fechas (sin hora) en formato yyyy-mm-dd, como entregan los <input type="date">
  function clientInDateRange(c, fromStr, toStr) {
    if (!fromStr && !toStr) return true;
    if (!c.createdAt) return false; // sin fecha conocida: no se puede confirmar que caiga en el rango
    const day = new Date(c.createdAt).toISOString().slice(0, 10);
    if (fromStr && day < fromStr) return false;
    if (toStr && day > toStr) return false;
    return true;
  }

  // ---- Orden por fecha al hacer click en el encabezado "Fecha" -----------
  // Esto es solo un orden de lo que ya se muestra (no filtra nada). En
  // Clientes alterna mas-reciente/mas-antiguo; en Pipeline tambien puede
  // volver al orden normal (agrupado por etapa).
  let clientsDateSort = "desc"; // "desc" | "asc"
  let pipelineDateSort = null; // null (orden por etapa) | "desc" | "asc"

  function paintSortArrow(btn, dir) {
    if (!btn) return;
    const arrow = btn.querySelector(".sort-arrow");
    if (arrow) arrow.textContent = dir === "asc" ? "▲" : dir === "desc" ? "▼" : "";
  }

  // ---- Edicion rapida: click en una celda de texto para editarla ---------
  // Convierte el <td> en un <input>, guarda al perder el foco o con Enter,
  // y descarta el cambio con Escape (vuelve a pintar la tabla tal cual estaba).
  function makeEditableText(td, currentValue, onSave, onCancel) {
    td.classList.add("editable-cell");
    td.title = "Click para editar";
    td.addEventListener("click", (e) => {
      e.stopPropagation();
      if (td.querySelector("input")) return; // ya esta en edicion
      td.classList.remove("editable-cell");
      td.innerHTML = "";
      const input = document.createElement("input");
      input.type = "text";
      input.className = "cell-edit-input";
      input.value = currentValue || "";
      td.appendChild(input);
      input.focus();
      input.select();
      let done = false;
      input.addEventListener("blur", () => {
        if (done) return;
        done = true;
        onSave(input.value.trim());
      });
      input.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          input.blur();
        } else if (ev.key === "Escape") {
          ev.preventDefault();
          done = true;
          onCancel();
        }
      });
    });
  }

  let quotes = JSON.parse(localStorage.getItem(QUOTES_KEY) || "[]");
  let activityLog = JSON.parse(localStorage.getItem(ACTIVITY_KEY) || "[]");

  // Registra una accion en el historial (quien/cuando/que) y la persiste
  function logActivity(text) {
    const email = (window.NovaCloud && window.NovaCloud.email) || "local";
    activityLog.unshift({ ts: Date.now(), email, text });
    if (activityLog.length > ACTIVITY_MAX) activityLog.length = ACTIVITY_MAX;
    syncSet(ACTIVITY_KEY, JSON.stringify(activityLog));
  }

  function renderActivityTable() {
    const tbody = document.getElementById("activityTable");
    if (!tbody) return;
    if (activityLog.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3" style="text-align:center; color:#7c8aa6;">Sin actividad registrada todavia</td></tr>';
      return;
    }
    tbody.innerHTML = activityLog
      .slice(0, 25)
      .map((a) => {
        const d = new Date(a.ts);
        const when = isNaN(d) ? "" : d.toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" });
        return `
        <tr>
          <td>${escapeHtml(when)}</td>
          <td>${escapeHtml(a.email || "")}</td>
          <td>${escapeHtml(a.text || "")}</td>
        </tr>`;
      })
      .join("");
  }

  let lineItems = [];
  // Deposito historico de la cotizacion cargada (ya no editable desde el formulario;
  // se preserva solo para no romper el saldo de invoices ya facturados).
  let loadedDeposito = 0;
  let payments = []; // pagos de la cotizacion seleccionada en Invoices { id, fecha, monto, concepto }
  let currentQuoteId = null;
  let finSelectedQuoteId = null; // cotizacion seleccionada en la pestaña Financiamiento
  let invSelectedQuoteId = null; // cotizacion seleccionada en la pestaña Invoices
  let editingPaymentId = null; // pago que se esta editando (vs. registrando uno nuevo)
  let currentFinancePlan = null; // { principal, tasa, plazo, totalInterest, totalPayment, basePayment, schedule }

  // Totales derivados de un objeto cotizacion (no del formulario del Cotizador)
  function quoteTotals(q) {
    const subtotal = (q.lineItems || []).reduce((s, l) => s + (parseFloat(l.price) || 0) * (parseFloat(l.qty) || 1), 0);
    const deposito = parseFloat(q.deposito) || 0;
    return { subtotal, deposito, saldo: subtotal - deposito };
  }

  // ===== Traduccion del contenido de equipos (ES -> EN) =====
  const EQ_I18N = typeof EQUIPMENT_I18N !== "undefined" ? EQUIPMENT_I18N : {};
  // Devuelve el texto del equipo/spec en el idioma de la cotizacion.
  // El nombre canonico (espanol) se mantiene como clave de precio y como valor guardado.
  function trEquip(name) {
    if (fIdioma.value === "en" && EQ_I18N[name]) return EQ_I18N[name];
    return name;
  }

  // ===== Catalogo plano (para autocompletar / cotizacion rapida) =====
  const flatCatalog = [];
  COMPONENT_CATALOG.forEach((cat) => {
    cat.items.forEach((item) => {
      flatCatalog.push({ category: cat.category, name: item.name, price: item.price });
    });
  });

  // ===== Catalogo de componentes (panel) =====
  function renderCatalog() {
    catalogEl.innerHTML = "";
    COMPONENT_CATALOG.forEach((cat) => {
      const catDiv = document.createElement("div");
      catDiv.className = "catalog-cat";

      const h3 = document.createElement("h3");
      h3.textContent = trEquip(cat.category);
      catDiv.appendChild(h3);

      cat.items.forEach((item) => {
        const key = `${cat.category}::${item.name}`;
        const price = savedPrices[key] !== undefined ? savedPrices[key] : item.price;
        item.price = price; // mantener catalogo en memoria sincronizado con precios guardados

        const row = document.createElement("div");
        row.className = "catalog-item";

        const name = document.createElement("span");
        name.className = "name";
        name.textContent = trEquip(item.name);

        const priceInput = document.createElement("input");
        priceInput.type = "number";
        priceInput.className = "price";
        priceInput.min = "0";
        priceInput.step = "10";
        priceInput.value = price;
        priceInput.addEventListener("change", () => {
          const val = parseFloat(priceInput.value) || 0;
          savedPrices[key] = val;
          item.price = val;
          syncSet(PRICES_KEY, JSON.stringify(savedPrices));
        });

        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.textContent = "+";
        addBtn.title = "Agregar a la cotizacion";
        addBtn.addEventListener("click", () => {
          addLineItem(trEquip(item.name), parseFloat(priceInput.value) || 0);
        });

        row.appendChild(name);
        row.appendChild(priceInput);
        row.appendChild(addBtn);
        catDiv.appendChild(row);
      });

      catalogEl.appendChild(catDiv);
    });
  }

  // Datalist para cotizacion rapida (en el idioma seleccionado)
  function renderDatalist() {
    catalogList.innerHTML = "";
    flatCatalog.forEach((item) => {
      const opt = document.createElement("option");
      opt.value = trEquip(item.name);
      opt.label = `${trEquip(item.name)} - $${item.price}`;
      catalogList.appendChild(opt);
    });
  }

  quickAddInput.addEventListener("input", () => {
    const val = quickAddInput.value.toLowerCase();
    const match = flatCatalog.find(
      (i) => i.name.toLowerCase() === val || trEquip(i.name).toLowerCase() === val
    );
    if (match) {
      quickAddPrice.value = match.price;
    }
  });

  // Re-renderiza el catalogo y el autocompletado cuando cambia el idioma
  fIdioma.addEventListener("change", () => {
    renderCatalog();
    renderDatalist();
  });

  document.getElementById("quickAddBtn").addEventListener("click", () => {
    const desc = quickAddInput.value.trim();
    if (!desc) return;
    const price = parseFloat(quickAddPrice.value) || 0;
    addLineItem(desc, price);
    quickAddInput.value = "";
    quickAddPrice.value = 0;
    quickAddInput.focus();
  });

  quickAddInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      document.getElementById("quickAddBtn").click();
    }
  });

  // ===== Presets de tamano (specs / equipo como lineas con precio) =====
  TRAILER_SIZES.forEach((size) => {
    const opt = document.createElement("option");
    opt.value = size.id;
    opt.textContent = `Tryla ${size.label}`;
    sizePresetEl.appendChild(opt);
  });

  sizePresetEl.addEventListener("change", () => {
    const size = TRAILER_SIZES.find((s) => s.id === sizePresetEl.value);
    if (!size) return;
    // Precio de cada linea = el del catalogo del CRM (incluye ediciones guardadas); 0 si no esta en el catalogo
    const catPrice = (name, fallback) => {
      for (const cat of COMPONENT_CATALOG) {
        const it = cat.items.find((i) => i.name === name);
        if (it) return Number(it.price) || 0;
      }
      return fallback || 0;
    };
    addLineItem(trEquip(`8' x ${size.length}' Food Trailer - Unidad base`), size.price);
    size.specs.forEach((s) => addLineItem(trEquip(s), catPrice(s)));
    size.equipment.back.forEach((i) => addLineItem(trEquip(i.name), catPrice(i.name)));
    addLineItem(trEquip("Sistema contra incendios"), catPrice("Sistema contra incendios", 3500));
    sizePresetEl.value = "";
  });

  // ===== Lineas de la cotizacion =====
  function addLineItem(desc, price, qty) {
    lineItems.push({ desc, price, qty: qty || 1 });
    renderLineItems();
  }

  let dragSrcIndex = null;

  function renderLineItems() {
    lineItemsEl.innerHTML = "";
    lineItems.forEach((line, idx) => {
      const tr = document.createElement("tr");
      tr.draggable = true;

      tr.addEventListener("dragstart", (e) => {
        dragSrcIndex = idx;
        tr.classList.add("dragging");
        e.dataTransfer.effectAllowed = "move";
      });
      tr.addEventListener("dragend", () => {
        tr.classList.remove("dragging");
      });
      tr.addEventListener("dragover", (e) => {
        e.preventDefault();
        tr.classList.add("drag-over");
      });
      tr.addEventListener("dragleave", () => {
        tr.classList.remove("drag-over");
      });
      tr.addEventListener("drop", (e) => {
        e.preventDefault();
        tr.classList.remove("drag-over");
        if (dragSrcIndex === null || dragSrcIndex === idx) return;
        const moved = lineItems.splice(dragSrcIndex, 1)[0];
        lineItems.splice(idx, 0, moved);
        dragSrcIndex = null;
        renderLineItems();
      });

      const tdHandle = document.createElement("td");
      tdHandle.className = "drag-handle";
      tdHandle.textContent = "⠇";
      tdHandle.title = "Arrastrar para reordenar";
      tr.appendChild(tdHandle);

      const tdDesc = document.createElement("td");
      const descInput = document.createElement("input");
      descInput.type = "text";
      descInput.className = "line-desc";
      descInput.value = line.desc;
      descInput.addEventListener("input", () => {
        lineItems[idx].desc = descInput.value;
      });
      tdDesc.appendChild(descInput);

      const tdQty = document.createElement("td");
      tdQty.className = "num";
      tdQty.dataset.label = "Cant.";
      const qtyInput = document.createElement("input");
      qtyInput.type = "number";
      qtyInput.className = "line-qty";
      qtyInput.min = "1";
      qtyInput.step = "1";
      qtyInput.value = line.qty || 1;
      qtyInput.addEventListener("input", () => {
        lineItems[idx].qty = parseFloat(qtyInput.value) || 1;
        tdSubtotal.textContent = formatMoney((parseFloat(lineItems[idx].price) || 0) * (parseFloat(lineItems[idx].qty) || 1));
        updateTotals();
      });
      tdQty.appendChild(qtyInput);

      const tdPrice = document.createElement("td");
      tdPrice.className = "num";
      tdPrice.dataset.label = "Precio";
      const priceInput = document.createElement("input");
      priceInput.type = "number";
      priceInput.className = "line-price";
      priceInput.min = "0";
      priceInput.step = "10";
      priceInput.value = line.price;
      priceInput.addEventListener("input", () => {
        lineItems[idx].price = parseFloat(priceInput.value) || 0;
        tdSubtotal.textContent = formatMoney((parseFloat(lineItems[idx].price) || 0) * (parseFloat(lineItems[idx].qty) || 1));
        updateTotals();
      });
      tdPrice.appendChild(priceInput);

      const tdSubtotal = document.createElement("td");
      tdSubtotal.className = "num line-subtotal";
      tdSubtotal.dataset.label = "Subtotal";
      tdSubtotal.textContent = formatMoney((parseFloat(line.price) || 0) * (parseFloat(line.qty) || 1));

      const tdRemove = document.createElement("td");
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "remove";
      removeBtn.textContent = "x";
      removeBtn.addEventListener("click", () => {
        lineItems.splice(idx, 1);
        renderLineItems();
      });
      tdRemove.appendChild(removeBtn);

      tr.appendChild(tdDesc);
      tr.appendChild(tdQty);
      tr.appendChild(tdPrice);
      tr.appendChild(tdSubtotal);
      tr.appendChild(tdRemove);
      lineItemsEl.appendChild(tr);
    });
    updateTotals();
  }

  function updateTotals() {
    const subtotal = lineItems.reduce((sum, l) => sum + (parseFloat(l.price) || 0) * (parseFloat(l.qty) || 1), 0);
    const deposito = loadedDeposito || 0;
    const saldo = subtotal - deposito;
    tSubtotal.textContent = formatMoney(subtotal);
    return { subtotal, deposito, saldo };
  }

  document.getElementById("addCustomLine").addEventListener("click", () => {
    addLineItem("", 0);
  });

  function formatMoney(n) {
    return `$${(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  // ===== Pagos del cliente (abonos) e invoice — pestaña Invoices =====
  // Una cotizacion NO es un invoice hasta que se convierte explicitamente
  // (boton "Convertir a Invoice" en Cotizaciones guardadas / esta pestaña),
  // o hasta que se le registra su primer pago (conversion automatica).
  function isInvoice(q) {
    return !!(q && q.invoiceCreated);
  }

  // Figuras de un invoice: total de la venta, pagado (deposito + abonos) y saldo (mismas cuentas que la pestana Invoices)
  function invoiceFigures(q) {
    const t = quoteTotals(q);
    const pagado = t.deposito + (q.payments || []).reduce((s, p) => s + (parseFloat(p.monto) || 0), 0);
    return { total: t.subtotal, pagado, saldo: t.subtotal - pagado };
  }
  // Invoices de un cliente (mas reciente primero) con sus figuras
  function clientInvoices(c) {
    return quotes
      .filter((q) => q.clientId === c.id && isInvoice(q))
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .map((q) => Object.assign({ q }, invoiceFigures(q)));
  }
  // Estado de cobro de un cliente: "sin" (no hay invoice), "saldo" (le falta pagar) o "liquidado"
  function clientPayState(c) {
    const inv = clientInvoices(c);
    if (!inv.length) return "sin";
    return inv.some((i) => i.saldo > 0.005) ? "saldo" : "liquidado";
  }

  function paymentsTotal() {
    return payments.reduce((sum, p) => sum + (parseFloat(p.monto) || 0), 0);
  }

  function invSelectedQuote() {
    return quotes.find((q) => q.id === invSelectedQuoteId) || null;
  }

  // Guarda los pagos actuales en la cotizacion seleccionada y persiste
  function persistInvoicePayments() {
    const q = invSelectedQuote();
    if (!q) return;
    q.payments = payments.map((p) => ({ ...p }));
    q.updatedAt = Date.now();
    persistQuotes();
    renderInvoicesTable();
    renderInvoiceQuoteSelect();
    renderQuotesTable();
  }

  function renderPaymentsTable() {
    payTableBody.innerHTML = "";
    if (payments.length === 0) {
      payTableWrap.style.display = "none";
    } else {
      payTableWrap.style.display = "block";
      payments.forEach((p) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${escapeHtml(p.fecha || "")}</td>
          <td>${escapeHtml(p.concepto || "")}</td>
          <td class="num">${formatMoney(parseFloat(p.monto) || 0)}</td>
          <td class="actions-cell"></td>
        `;
        const actionsTd = tr.children[3];

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "btn-small";
        editBtn.textContent = "Editar";
        editBtn.title = "Editar este pago";
        editBtn.addEventListener("click", () => startEditPayment(p.id));

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "remove";
        delBtn.textContent = "x";
        delBtn.title = "Eliminar pago";
        delBtn.addEventListener("click", () => {
          if (!confirm(`Eliminar el pago de ${formatMoney(parseFloat(p.monto) || 0)} (${p.fecha || ""})?`)) return;
          const q = invSelectedQuote();
          payments = payments.filter((x) => x.id !== p.id);
          if (editingPaymentId === p.id) cancelEditPayment();
          logActivity(`Elimino un pago de ${formatMoney(parseFloat(p.monto) || 0)} de "${q ? q.cliente || q.number : ""}"`);
          renderPaymentsTable();
          updatePaymentsSummary();
          persistInvoicePayments();
        });

        actionsTd.appendChild(editBtn);
        actionsTd.appendChild(delBtn);
        payTableBody.appendChild(tr);
      });
    }
  }

  function startEditPayment(id) {
    const p = payments.find((x) => x.id === id);
    if (!p) return;
    editingPaymentId = id;
    payFecha.value = p.fecha || new Date().toISOString().slice(0, 10);
    payMonto.value = p.monto || 0;
    payConcepto.value = p.concepto || "";
    payAddBtn.textContent = "Guardar cambios";
    payCancelEditBtn.style.display = "block";
    payAddBtn.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function cancelEditPayment() {
    editingPaymentId = null;
    payFecha.value = new Date().toISOString().slice(0, 10);
    payMonto.value = 0;
    payConcepto.value = "";
    payAddBtn.textContent = "+ Registrar pago";
    payCancelEditBtn.style.display = "none";
  }

  function updatePaymentsSummary() {
    const q = invSelectedQuote();
    const totals = q ? quoteTotals(q) : { subtotal: 0, deposito: 0 };
    const totalPagado = (parseFloat(totals.deposito) || 0) + paymentsTotal();
    const saldo = totals.subtotal - totalPagado;
    payTotalVenta.textContent = formatMoney(totals.subtotal);
    payTotalPagado.textContent = formatMoney(totalPagado);
    paySaldo.textContent = formatMoney(saldo);
  }

  // Selector "Convertir cotizacion a invoice": solo cotizaciones SIN invoice todavia
  function renderInvoiceQuoteSelect() {
    const prev = invQuoteSelect.value;
    invQuoteSelect.innerHTML = '<option value="">-- selecciona una cotizacion --</option>';
    quotes
      .filter((q) => !isInvoice(q))
      .slice()
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .forEach((q) => {
        const opt = document.createElement("option");
        opt.value = q.id;
        opt.textContent = `${q.number || "(sin no.)"} — ${q.cliente || "sin cliente"}`;
        invQuoteSelect.appendChild(opt);
      });
    invQuoteSelect.value = prev && quotes.some((q) => q.id === prev && !isInvoice(q)) ? prev : "";
  }

  // Carga una cotizacion (ya convertida o no) en el panel de pagos activo
  function loadActiveInvoice(id) {
    invSelectedQuoteId = id || null;
    const q = invSelectedQuote();
    if (!q) {
      invActivePanel.style.display = "none";
      payments = [];
      return;
    }
    invActivePanel.style.display = "block";
    invActiveLabel.textContent = `${q.number || "(sin no.)"} — ${q.cliente || "sin cliente"}`;
    payments = (q.payments || []).map((p) => ({ ...p }));
    cancelEditPayment();
    renderPaymentsTable();
    updatePaymentsSummary();
  }

  // Convierte una cotizacion en invoice (idempotente) y la deja activa para registrar pagos
  function convertQuoteToInvoice(id) {
    const q = quotes.find((x) => x.id === id);
    if (!q) return;
    if (!isInvoice(q)) {
      q.invoiceCreated = true;
      q.invoiceCreatedAt = Date.now();
      q.updatedAt = Date.now();
      logActivity(`Convirtio a invoice la cotizacion ${q.number || ""} (${q.cliente || ""})`);
      persistQuotes();
      renderQuotesTable();
      renderInvoiceQuoteSelect();
      renderInvoicesTable();
    }
    loadActiveInvoice(q.id);
  }

  invConvertBtn.addEventListener("click", () => {
    if (!invQuoteSelect.value) {
      alert("Selecciona una cotizacion para convertir.");
      return;
    }
    convertQuoteToInvoice(invQuoteSelect.value);
    invActivePanel.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  payAddBtn.addEventListener("click", () => {
    const q = invSelectedQuote();
    if (!q) {
      alert("Selecciona o convierte una cotizacion primero.");
      return;
    }
    const monto = parseFloat(payMonto.value) || 0;
    if (monto <= 0) {
      alert("Escribe un monto de pago mayor a cero.");
      return;
    }
    if (editingPaymentId) {
      const p = payments.find((x) => x.id === editingPaymentId);
      if (p) {
        p.fecha = payFecha.value || new Date().toISOString().slice(0, 10);
        p.monto = monto;
        p.concepto = payConcepto.value.trim();
      }
      logActivity(`Edito un pago de ${formatMoney(monto)} de "${q.cliente || q.number || ""}"`);
    } else {
      payments.push({
        id: "p" + Date.now(),
        fecha: payFecha.value || new Date().toISOString().slice(0, 10),
        monto: monto,
        concepto: payConcepto.value.trim(),
      });
      logActivity(`Registro un pago de ${formatMoney(monto)} de "${q.cliente || q.number || ""}"`);
    }
    // Registrar el primer pago convierte la cotizacion en invoice automaticamente
    if (!isInvoice(q)) {
      q.invoiceCreated = true;
      q.invoiceCreatedAt = Date.now();
    }
    cancelEditPayment();
    renderPaymentsTable();
    updatePaymentsSummary();
    persistInvoicePayments();
  });

  payCancelEditBtn.addEventListener("click", cancelEditPayment);

  // Lista de invoices / saldos por cliente — solo cotizaciones ya convertidas
  function renderInvoicesTable() {
    const tbody = document.getElementById("invoicesTable");
    tbody.innerHTML = "";
    const invoiced = quotes.filter(isInvoice);
    if (invoiced.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#7c8aa6;">Sin invoices todavia. Convierte una cotizacion o registra su primer pago arriba.</td></tr>';
      return;
    }
    const search = (invoicesSearch.value || "").trim().toLowerCase();
    const filtered = search
      ? invoiced.filter((q) => [q.cliente, q.number].some((f) => (f || "").toLowerCase().includes(search)))
      : invoiced;
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#7c8aa6;">Sin resultados para tu busqueda</td></tr>';
      return;
    }
    filtered
      .slice()
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .forEach((q) => {
        const totals = quoteTotals(q);
        const pagado = totals.deposito + (q.payments || []).reduce((s, p) => s + (parseFloat(p.monto) || 0), 0);
        const saldo = totals.subtotal - pagado;
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${escapeHtml(q.cliente || "")}</td>
          <td>${escapeHtml(q.number || "")}</td>
          <td>${formatMoney(totals.subtotal)}</td>
          <td>${formatMoney(pagado)}</td>
          <td>${formatMoney(saldo)}</td>
          <td class="actions-cell"></td>
        `;
        const actionsTd = tr.children[5];

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "btn-small";
        editBtn.textContent = "Registrar pago";
        editBtn.addEventListener("click", () => {
          loadActiveInvoice(q.id);
          invActivePanel.scrollIntoView({ behavior: "smooth", block: "center" });
        });

        const invBtn = document.createElement("button");
        invBtn.type = "button";
        invBtn.className = "btn-small";
        invBtn.textContent = "Ver invoice";
        invBtn.addEventListener("click", () => {
          loadActiveInvoice(q.id);
          buildInvoice(q);
          previewWrap.scrollIntoView({ behavior: "smooth" });
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn-small";
        delBtn.textContent = "Eliminar invoice";
        delBtn.title = "Quita el invoice y borra su historial de pagos (la cotizacion en si no se elimina)";
        delBtn.addEventListener("click", () => {
          const warn = pagado > 0
            ? ` Esta invoice tiene ${formatMoney(pagado)} en pagos registrados que tambien se borraran.`
            : "";
          if (!confirm(`Eliminar el invoice de "${q.cliente || q.number || ""}"?${warn} La cotizacion no se borra, solo deja de ser invoice.`)) return;
          q.invoiceCreated = false;
          q.invoiceCreatedAt = null;
          q.payments = [];
          q.updatedAt = Date.now();
          logActivity(`Elimino el invoice de "${q.cliente || q.number || ""}"`);
          persistQuotes();
          if (invSelectedQuoteId === q.id) {
            invActivePanel.style.display = "none";
            invSelectedQuoteId = null;
            payments = [];
            cancelEditPayment();
          }
          renderInvoicesTable();
          renderInvoiceQuoteSelect();
          renderQuotesTable();
        });

        actionsTd.appendChild(editBtn);
        actionsTd.appendChild(invBtn);
        actionsTd.appendChild(delBtn);
        tbody.appendChild(tr);
      });
  }

  // ===== Financiamiento interno (metodo add-on) =====
  // Interes total = capital * tasa% * (plazo/12), repartido en partes iguales entre los meses.
  // El ultimo mes absorbe el residuo de redondeo para que el saldo cierre exactamente en $0.00.
  // (Mismo metodo usado a mano en la tabla de amortizacion de Alex Robles.)
  function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  function computeAddOnAmortization(principal, ratePct, months) {
    const P = Math.max(0, parseFloat(principal) || 0);
    const n = Math.max(1, Math.round(parseFloat(months) || 1));
    const rate = Math.max(0, parseFloat(ratePct) || 0);
    const totalInterest = round2(P * (rate / 100) * (n / 12));
    const totalToPay = round2(P + totalInterest);
    const baseCapital = round2(P / n);
    const baseInterest = round2(totalInterest / n);
    const basePayment = round2(baseCapital + baseInterest);

    const schedule = [];
    let balance = P;
    let paidCapital = 0;
    let paidInterest = 0;
    let paidTotal = 0;

    for (let i = 1; i <= n; i++) {
      let capital, interes, pago;
      if (i < n) {
        capital = baseCapital;
        interes = baseInterest;
        pago = basePayment;
      } else {
        // Ultimo mes: ajusta por el redondeo acumulado de los meses anteriores
        capital = round2(P - paidCapital);
        interes = round2(totalInterest - paidInterest);
        pago = round2(capital + interes);
      }
      balance = i < n ? round2(balance - capital) : 0;
      paidCapital = round2(paidCapital + capital);
      paidInterest = round2(paidInterest + interes);
      paidTotal = round2(paidTotal + pago);
      schedule.push({ n: i, pago, capital, interes, balance, adjusted: i === n });
    }

    const lastAdjust = round2(schedule[schedule.length - 1].pago - basePayment);

    return {
      principal: P,
      ratePct: rate,
      months: n,
      basePayment,
      totalInterest: paidInterest,
      totalToPay: paidTotal,
      lastAdjust,
      schedule,
    };
  }

  function renderFinancePlanTable(plan) {
    if (!plan || plan.principal <= 0 || plan.schedule.length === 0) {
      finSummary.style.display = "none";
      finTableWrap.style.display = "none";
      finTableBody.innerHTML = "";
      return;
    }
    finPagoMensual.textContent = formatMoney(plan.basePayment);
    finTotalIntereses.textContent = formatMoney(plan.totalInterest);
    finTotalPagar.textContent = formatMoney(plan.totalToPay);
    finSummary.style.display = "block";

    finTableBody.innerHTML = plan.schedule
      .map(
        (row) => `
        <tr>
          <td>${row.n}${row.adjusted ? " <span style=\"color:#7c8aa6; font-size:11px;\">(ajuste redondeo)</span>" : ""}</td>
          <td class="num">${formatMoney(row.pago)}</td>
          <td class="num">${formatMoney(row.capital)}</td>
          <td class="num">${formatMoney(row.interes)}</td>
          <td class="num">${formatMoney(row.balance)}</td>
        </tr>`
      )
      .join("");
    finTableWrap.style.display = "block";
  }

  function recalcFinance() {
    const principal = parseFloat(finPrincipal.value) || 0;
    const ratePct = parseFloat(finTasa.value) || 0;
    const months = parseInt(finPlazo.value, 10) || 1;
    if (principal <= 0 || ratePct <= 0) {
      currentFinancePlan = null;
      renderFinancePlanTable(null);
      return;
    }
    currentFinancePlan = computeAddOnAmortization(principal, ratePct, months);
    renderFinancePlanTable(currentFinancePlan);
  }

  finPrincipal.addEventListener("input", recalcFinance);
  finTasa.addEventListener("input", recalcFinance);
  finPlazo.addEventListener("input", recalcFinance);

  function finSelectedQuote() {
    return quotes.find((q) => q.id === finSelectedQuoteId) || null;
  }

  finUseSaldoBtn.addEventListener("click", () => {
    const q = finSelectedQuote();
    if (!q) return;
    const saldo = quoteTotals(q).saldo;
    finPrincipal.value = saldo > 0 ? saldo.toFixed(2) : "0";
    recalcFinance();
  });

  // Poblar el selector de cotizaciones de la pestaña Financiamiento
  function renderFinanceQuoteSelect() {
    const prev = finQuoteSelect.value;
    finQuoteSelect.innerHTML = '<option value="">-- selecciona una cotizacion guardada --</option>';
    quotes
      .slice()
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .forEach((q) => {
        const opt = document.createElement("option");
        opt.value = q.id;
        opt.textContent = `${q.number || "(sin no.)"} — ${q.cliente || "sin cliente"}`;
        finQuoteSelect.appendChild(opt);
      });
    finQuoteSelect.value = prev && quotes.some((q) => q.id === prev) ? prev : "";
  }

  function loadFinanceQuote(id) {
    finSelectedQuoteId = id || null;
    const q = finSelectedQuote();
    if (!q) {
      finControls.style.display = "none";
      currentFinancePlan = null;
      return;
    }
    finControls.style.display = "block";
    const saldo = quoteTotals(q).saldo;
    const fin = q.finance || {};
    // Capital: usa el guardado si existe (>0), si no el saldo de la cotizacion
    const principal = (parseFloat(fin.principal) || 0) > 0 ? fin.principal : (saldo > 0 ? saldo : 0);
    finPrincipal.value = (parseFloat(principal) || 0).toFixed(2);
    finTasa.value = parseFloat(fin.ratePct) || 0;
    finPlazo.value = parseInt(fin.months, 10) || 12;
    finIncluirPdf.checked = !!fin.incluirPdf;
    recalcFinance();
  }

  finQuoteSelect.addEventListener("change", () => {
    loadFinanceQuote(finQuoteSelect.value);
  });

  finSaveBtn.addEventListener("click", () => {
    const q = finSelectedQuote();
    if (!q) {
      alert("Selecciona una cotizacion primero.");
      return;
    }
    q.finance = {
      principal: parseFloat(finPrincipal.value) || 0,
      ratePct: parseFloat(finTasa.value) || 0,
      months: parseInt(finPlazo.value, 10) || 12,
      incluirPdf: finIncluirPdf.checked,
    };
    q.updatedAt = Date.now();
    logActivity(`Guardo el plan de financiamiento de "${q.cliente || q.number || ""}" (${formatMoney(q.finance.principal)} a ${q.finance.ratePct}%)`);
    persistQuotes();
    renderFinanceTable();
    renderQuotesTable();
    alert("Plan de financiamiento guardado en la cotizacion.");
  });

  // ===== CRM: clientes =====
  function persistClients() {
    syncSet(CLIENTS_KEY, JSON.stringify(clients), true);
    if (window.refreshTaskReminders) window.refreshTaskReminders();
  }

  function renderClientSelect() {
    fClientSelect.innerHTML = '<option value="">-- nuevo cliente --</option>';
    clients.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = c.name;
      fClientSelect.appendChild(opt);
    });
  }

  // Estatus del pipeline desde la cotizacion: editable solo si el cliente es nuevo;
  // si ya existe, muestra su etapa actual (se cambia desde el Pipeline).
  const fEstatus = document.getElementById("fEstatus");
  const fEstatusHint = document.getElementById("fEstatusHint");
  PIPELINE_STAGES.forEach((s) => {
    const o = document.createElement("option");
    o.value = s;
    o.textContent = s;
    fEstatus.appendChild(o);
  });
  fEstatus.value = "Warm";
  function refreshEstatusField() {
    const name = normalizeName(fCliente.value);
    const existing = name ? clients.find((c) => normalizeName(c.name) === name) : null;
    if (existing) {
      fEstatus.value = existing.status || "Cold";
      fEstatus.disabled = true;
      fEstatusHint.textContent = "Cliente existente: su etapa se cambia desde el Pipeline.";
    } else {
      fEstatus.disabled = false;
      if (!fEstatus.value) fEstatus.value = "Warm";
      fEstatusHint.textContent = name ? "Cliente nuevo: se crea en esta etapa." : "";
    }
  }
  fCliente.addEventListener("input", refreshEstatusField);

  fClientSelect.addEventListener("change", () => {
    const client = clients.find((c) => c.id === fClientSelect.value);
    if (!client) {
      refreshEstatusField();
      return;
    }
    fCliente.value = client.name;
    fContacto.value = client.contacto || "";
    fEntrega.value = client.ciudad || "";
    refreshEstatusField();
  });

  function renderClientsTable() {
    const tbody = document.getElementById("clientsTable");
    tbody.innerHTML = "";
    paintSortArrow(clientsSortDateBtn, clientsDateSort);
    if (clients.length === 0) {
      tbody.innerHTML = '<tr><td colspan="9" style="text-align:center; color:#7c8aa6;">Sin clientes todavia</td></tr>';
      return;
    }
    const q = (clientsSearch.value || "").trim().toLowerCase();
    const fromStr = clientsDateFrom.value;
    const toStr = clientsDateTo.value;
    const fName = (clientsFilterName.value || "").trim().toLowerCase();
    const fContacto = (clientsFilterContacto.value || "").trim().toLowerCase();
    const fNegocio = (clientsFilterNegocio.value || "").trim().toLowerCase();
    const fCiudad = (clientsFilterCiudad.value || "").trim().toLowerCase();
    const fEstatus = clientsFilterEstatus.value;
    const fNotas = (clientsFilterNotas.value || "").trim().toLowerCase();
    const filtered = clients.filter((c) => {
      const matchesSearch = !q || [c.name, c.contacto, c.negocio, c.ciudad, c.notas, c.fuente].some((f) => (f || "").toLowerCase().includes(q));
      if (!matchesSearch || !clientInDateRange(c, fromStr, toStr)) return false;
      if (fName && !(c.name || "").toLowerCase().includes(fName)) return false;
      if (fContacto && !(c.contacto || "").toLowerCase().includes(fContacto)) return false;
      if (fNegocio && !(c.negocio || "").toLowerCase().includes(fNegocio)) return false;
      if (fCiudad && !(c.ciudad || "").toLowerCase().includes(fCiudad)) return false;
      if (fEstatus && (c.status || "Cold") !== fEstatus) return false;
      if (fNotas && !(c.notas || "").toLowerCase().includes(fNotas)) return false;
      return true;
    });
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="9" style="text-align:center; color:#7c8aa6;">Sin resultados para tu busqueda</td></tr>';
      return;
    }
    filtered
      .slice()
      .sort((a, b) => (clientsDateSort === "asc" ? (a.createdAt || 0) - (b.createdAt || 0) : (b.createdAt || 0) - (a.createdAt || 0)))
      .forEach((c) => {
      const tr = document.createElement("tr");
      const quoteCount = quotes.filter((q) => q.clientId === c.id).length;
      tr.innerHTML = `
        <td style="white-space:nowrap; color:var(--text2); font-size:11.5px;">${formatClientDate(c)}</td>
        <td>${escapeHtml(c.name)}</td>
        <td>${escapeHtml(c.contacto || "")}</td>
        <td>${escapeHtml(c.negocio || "")}</td>
        <td>${escapeHtml(c.ciudad || "")}${c.fuente ? ` <span style="color:var(--text2);font-size:10.5px;">· ${escapeHtml(c.fuente)}</span>` : ""}</td>
        <td></td>
        <td>${escapeHtml(c.notas || "")}</td>
        <td>${quoteCount}</td>
        <td class="actions-cell"></td>
      `;

      makeEditableText(tr.children[1], c.name, (val) => {
        c.name = val || c.name; // el nombre no puede quedar vacio
        persistClients();
        renderClientsTable();
        renderPipeline();
        renderClientSelect();
      }, renderClientsTable);
      makeEditableText(tr.children[2], c.contacto || "", (val) => {
        c.contacto = val;
        persistClients();
        renderClientsTable();
        renderPipeline();
      }, renderClientsTable);
      makeEditableText(tr.children[3], c.negocio || "", (val) => {
        c.negocio = val;
        persistClients();
        renderClientsTable();
        renderPipeline();
      }, renderClientsTable);
      makeEditableText(tr.children[4], c.ciudad || "", (val) => {
        c.ciudad = val;
        persistClients();
        renderClientsTable();
        renderPipeline();
      }, renderClientsTable);
      makeEditableText(tr.children[6], c.notas || "", (val) => {
        c.notas = val;
        persistClients();
        renderClientsTable();
        renderPipeline();
      }, renderClientsTable);

      const statusTd = tr.children[5];
      const statusSelect = document.createElement("select");
      PIPELINE_STAGES.forEach((s) => {
        const o = document.createElement("option");
        o.value = s;
        o.textContent = s;
        if (s === c.status) o.selected = true;
        statusSelect.appendChild(o);
      });
      setStatusClass(statusSelect, c.status || "Cold");
      statusSelect.addEventListener("change", () => {
        c.status = statusSelect.value;
        setStatusClass(statusSelect, c.status);
        persistClients();
      });
      statusTd.appendChild(statusSelect);

      const actionsTd = tr.children[8];
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-small";
      editBtn.textContent = "Editar";
      editBtn.addEventListener("click", () => startEditClient(c.id));
      actionsTd.appendChild(editBtn);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-small";
      delBtn.textContent = "Eliminar";
      delBtn.addEventListener("click", () => {
        if (!confirm(`Eliminar al cliente "${c.name}"?`)) return;
        clients = clients.filter((x) => x.id !== c.id);
        persistClients();
        if (editingClientId === c.id) cancelEditClient();
        renderClientsTable();
        renderClientSelect();
      });
      actionsTd.appendChild(delBtn);

      tbody.appendChild(tr);
    });
  }

  // ===== Campos personalizados (custom fields por cliente) =====
  function slugifyFieldLabel(label) {
    const base = label
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    let id = base || "campo";
    let n = 1;
    while (customFieldDefs.some((f) => f.id === id)) id = `${base}_${++n}`;
    return id;
  }

  function renderCustomFieldsManager() {
    const list = document.getElementById("customFieldsManagerList");
    if (!list) return;
    const typeLabels = { text: "Texto", number: "Numero", date: "Fecha" };
    list.innerHTML = customFieldDefs
      .map(
        (f) => `
      <div class="cf-manager-row" data-id="${escapeHtml(f.id)}">
        <span class="cf-label">${escapeHtml(f.label)}</span>
        <span class="cf-type">${typeLabels[f.type] || "Texto"}</span>
        <button type="button" class="cf-del" data-id="${escapeHtml(f.id)}">Eliminar</button>
      </div>`
      )
      .join("");
    list.querySelectorAll(".cf-del").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        const def = customFieldDefs.find((f) => f.id === id);
        if (!def) return;
        if (!confirm(`Eliminar el campo "${def.label}"? Los valores ya guardados en clientes no se borran, solo dejara de mostrarse.`)) return;
        customFieldDefs = customFieldDefs.filter((f) => f.id !== id);
        persistCustomFieldDefs();
        renderCustomFieldsManager();
        renderCustomFieldInputs();
      });
    });
  }

  function renderCustomFieldInputs() {
    const row = document.getElementById("newClientCustomFields");
    if (!row) return;
    row.innerHTML = customFieldDefs
      .map(
        (f) => `
      <div class="field">
        <label>${escapeHtml(f.label)}</label>
        <input type="${f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}" id="cf_${escapeHtml(f.id)}" data-cf-id="${escapeHtml(f.id)}">
      </div>`
      )
      .join("");
  }

  const cfAddBtn = document.getElementById("cfAddBtn");
  if (cfAddBtn) {
    cfAddBtn.addEventListener("click", () => {
      const labelInput = document.getElementById("cfNewLabel");
      const label = labelInput.value.trim();
      if (!label) {
        alert("Escribe el nombre del campo");
        return;
      }
      const type = document.getElementById("cfNewType").value;
      customFieldDefs.push({ id: slugifyFieldLabel(label), label, type });
      persistCustomFieldDefs();
      labelInput.value = "";
      renderCustomFieldsManager();
      renderCustomFieldInputs();
    });
  }

  renderCustomFieldsManager();
  renderCustomFieldInputs();

  // ===== Secuencias de seguimiento (manager + constructor de pasos) =====
  function renderSequencesManager() {
    const list = document.getElementById("sequencesManagerList");
    if (!list) return;
    list.innerHTML = sequenceTemplates.length
      ? sequenceTemplates
          .map(
            (t) => `
      <div class="seq-manager-row" data-id="${escapeHtml(t.id)}">
        <div class="seq-manager-head">
          <span class="seq-name">${escapeHtml(t.name)}</span>
          <button type="button" class="seq-del" data-id="${escapeHtml(t.id)}">Eliminar</button>
        </div>
        <div class="seq-manager-steps">
          ${t.steps.map((s) => `<div class="seq-step-view">Dia ${s.days}: ${escapeHtml(s.text)}</div>`).join("")}
        </div>
      </div>`
          )
          .join("")
      : `<div style="font-size:12px; color:var(--text2);">Sin secuencias guardadas todavia</div>`;
    list.querySelectorAll(".seq-del").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        const tpl = sequenceTemplates.find((t) => t.id === id);
        if (!tpl) return;
        if (!confirm(`Eliminar la secuencia "${tpl.name}"? Las tareas ya creadas con ella no se borran.`)) return;
        sequenceTemplates = sequenceTemplates.filter((t) => t.id !== id);
        persistSequenceTemplates();
        renderSequencesManager();
      });
    });
  }

  let newSeqSteps = [{ text: "", days: 0 }];
  function renderSeqStepsBuilder() {
    const wrap = document.getElementById("seqNewSteps");
    if (!wrap) return;
    wrap.innerHTML = newSeqSteps
      .map(
        (s, i) => `
      <div class="seq-step-row" data-idx="${i}">
        <input type="text" class="seq-step-text" placeholder="Ej. Llamar para seguimiento" value="${escapeHtml(s.text)}">
        <input type="number" class="seq-step-days" min="0" value="${s.days}">
        <span>dias</span>
        <button type="button" class="seq-step-del">&times;</button>
      </div>`
      )
      .join("");
    wrap.querySelectorAll(".seq-step-text").forEach((inp, i) => {
      inp.addEventListener("input", () => { newSeqSteps[i].text = inp.value; });
    });
    wrap.querySelectorAll(".seq-step-days").forEach((inp, i) => {
      inp.addEventListener("input", () => { newSeqSteps[i].days = parseInt(inp.value, 10) || 0; });
    });
    wrap.querySelectorAll(".seq-step-del").forEach((btn, i) => {
      btn.addEventListener("click", () => {
        newSeqSteps.splice(i, 1);
        if (!newSeqSteps.length) newSeqSteps.push({ text: "", days: 0 });
        renderSeqStepsBuilder();
      });
    });
  }

  const seqAddStepBtn = document.getElementById("seqAddStepBtn");
  if (seqAddStepBtn) {
    seqAddStepBtn.addEventListener("click", () => {
      newSeqSteps.push({ text: "", days: 0 });
      renderSeqStepsBuilder();
    });
  }

  const seqSaveBtn = document.getElementById("seqSaveBtn");
  if (seqSaveBtn) {
    seqSaveBtn.addEventListener("click", () => {
      const nameInput = document.getElementById("seqNewName");
      const name = nameInput.value.trim();
      if (!name) {
        alert("Escribe el nombre de la secuencia");
        return;
      }
      const steps = newSeqSteps.filter((s) => s.text.trim()).map((s) => ({ text: s.text.trim(), days: s.days || 0 }));
      if (!steps.length) {
        alert("Agrega al menos un paso con texto");
        return;
      }
      sequenceTemplates.push({ id: "seq" + Date.now(), name, steps });
      persistSequenceTemplates();
      nameInput.value = "";
      newSeqSteps = [{ text: "", days: 0 }];
      renderSeqStepsBuilder();
      renderSequencesManager();
    });
  }

  renderSequencesManager();
  renderSeqStepsBuilder();

  let editingClientId = null;
  const btnAddClient = document.getElementById("btnAddClient");
  const btnCancelEditClient = document.getElementById("btnCancelEditClient");

  function startEditClient(id) {
    const c = clients.find((x) => x.id === id);
    if (!c) return;
    editingClientId = id;
    document.getElementById("cNombre").value = c.name || "";
    document.getElementById("cContacto").value = c.contacto || "";
    document.getElementById("cNegocio").value = c.negocio || "";
    document.getElementById("cCiudad").value = c.ciudad || "";
    document.getElementById("cEstatus").value = c.status || "Cold";
    document.getElementById("cAsignado").value = c.assignedTo || "";
    document.getElementById("cNotas").value = c.notas || "";
    customFieldDefs.forEach((f) => {
      const input = document.getElementById(`cf_${f.id}`);
      if (input) input.value = (c.customFields && c.customFields[f.id]) || "";
    });
    const newClientPanel = document.getElementById("newClientPanel");
    if (newClientPanel) newClientPanel.classList.add("open");
    btnAddClient.textContent = "Guardar cambios";
    btnCancelEditClient.style.display = "inline-block";
    document.getElementById("cNombre").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function cancelEditClient() {
    editingClientId = null;
    document.getElementById("cNombre").value = "";
    document.getElementById("cContacto").value = "";
    document.getElementById("cNegocio").value = "";
    document.getElementById("cCiudad").value = "";
    document.getElementById("cEstatus").value = "Cold";
    document.getElementById("cAsignado").value = "";
    document.getElementById("cNotas").value = "";
    customFieldDefs.forEach((f) => {
      const input = document.getElementById(`cf_${f.id}`);
      if (input) input.value = "";
    });
    btnAddClient.textContent = "+ Agregar cliente";
    btnCancelEditClient.style.display = "none";
  }

  btnCancelEditClient.addEventListener("click", cancelEditClient);

  // Normaliza un nombre para comparar (espacios/mayusculas no cuentan como cliente distinto)
  function normalizeName(s) {
    return (s || "").trim().replace(/\s+/g, " ").toLowerCase();
  }

  // Busca un cliente con nombre igual o muy parecido (para avisar antes de duplicar)
  function findSimilarClient(name, excludeId) {
    const norm = normalizeName(name);
    if (!norm) return null;
    return (
      clients.find((c) => {
        if (excludeId && c.id === excludeId) return false;
        const cn = normalizeName(c.name);
        if (cn === norm) return true;
        if (norm.length >= 4 && (cn.includes(norm) || norm.includes(cn))) return true;
        return false;
      }) || null
    );
  }

  // Descarga todos los clientes visibles como CSV (respeta busqueda y fechas activas)
  function csvEscape(v) {
    let s = String(v == null ? "" : v);
    // Evita inyeccion de formulas en Excel/Sheets: celdas que empiezan con = + - @ se prefijan con '
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }
  // Inverso de la proteccion anterior al importar un CSV exportado por nosotros
  function csvUnguard(v) {
    return typeof v === "string" ? v.replace(/^'(?=[=+\-@\t\r])/, "") : v;
  }
  function exportClientsCsv() {
    const rows = clients;
    const header = ["Nombre", "Contacto", "Negocio", "Ciudad", "Estatus", "Grupo", "Asignado a", "Fuente", "Notas", "Fecha creacion"].concat(
      customFieldDefs.map((f) => f.label)
    );
    const lines = [header.join(",")];
    rows.forEach((c) => {
      const base = [c.name, c.contacto, c.negocio, c.ciudad, c.status, c.grupo || "", c.assignedTo, c.fuente, c.notas, c.createdAt ? formatClientDate(c) : ""];
      const custom = customFieldDefs.map((f) => (c.customFields && c.customFields[f.id]) || "");
      lines.push(base.concat(custom).map(csvEscape).join(","));
    });
    const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tryla-clientes-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // Parser CSV minimo (RFC4180: comillas, comas y saltos de linea dentro de campos)
  function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;
    let i = 0;
    const len = text.length;
    while (i < len) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
          inQuotes = false; i++; continue;
        }
        field += ch; i++; continue;
      }
      if (ch === '"') { inQuotes = true; i++; continue; }
      if (ch === ",") { row.push(field); field = ""; i++; continue; }
      if (ch === "\r") { i++; continue; }
      if (ch === "\n") { row.push(field); rows.push(row); row = []; field = ""; i++; continue; }
      field += ch; i++;
    }
    if (field.length || row.length) { row.push(field); rows.push(row); }
    return rows.filter((r) => !(r.length === 1 && r[0].trim() === ""));
  }

  // Importa clientes desde un CSV (mismo formato que exportClientsCsv).
  // Omite filas cuyo nombre ya coincida con un cliente existente (ver findSimilarClient).
  function importClientsCsv(text) {
    const rows = parseCsv(text.replace(/^﻿/, "")).map((r) => r.map(csvUnguard));
    if (!rows.length) {
      alert("El archivo esta vacio.");
      return;
    }
    const header = rows[0].map((h) => h.trim());
    const idx = (label) => header.indexOf(label);
    const iName = idx("Nombre");
    if (iName === -1) {
      alert("El CSV debe tener una columna 'Nombre' (usa el mismo formato que 'Exportar CSV').");
      return;
    }
    const iContacto = idx("Contacto");
    const iNegocio = idx("Negocio");
    const iCiudad = idx("Ciudad");
    const iEstatus = idx("Estatus");
    const iGrupo = idx("Grupo");
    const iAsignado = idx("Asignado a");
    const iFuente = idx("Fuente");
    const iNotas = idx("Notas");
    const customIdx = customFieldDefs.map((f) => ({ f, idx: idx(f.label) }));

    let created = 0;
    let skipped = 0;
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const name = (row[iName] || "").trim();
      if (!name) continue;
      const phoneDigits = ((iContacto !== -1 ? row[iContacto] : "") || "").replace(/\D/g, "").slice(-10);
      if (findSimilarClient(name) || (phoneDigits.length === 10 && clients.some((c) => (c.contacto || "").replace(/\D/g, "").slice(-10) === phoneDigits))) {
        skipped++;
        continue;
      }
      const rawStatus = iEstatus !== -1 ? (row[iEstatus] === "Finance" || row[iEstatus] === "Cash" ? "HOT" : row[iEstatus]) : "";
      const status = PIPELINE_STAGES.indexOf(rawStatus) !== -1 ? rawStatus : "Cold";
      const customFields = {};
      customIdx.forEach(({ f, idx }) => {
        if (idx !== -1 && row[idx]) customFields[f.id] = row[idx].trim();
      });
      clients.push({
        id: "cimp" + Date.now() + "_" + r,
        name,
        contacto: iContacto !== -1 ? (row[iContacto] || "").trim() : "",
        negocio: iNegocio !== -1 ? (row[iNegocio] || "").trim() : "",
        ciudad: iCiudad !== -1 ? (row[iCiudad] || "").trim() : "",
        status,
        grupo: iGrupo !== -1 && status === "Cold" ? (row[iGrupo] || "").trim() : "",
        assignedTo: iAsignado !== -1 ? (row[iAsignado] || "").trim() : "",
        fuente: iFuente !== -1 ? (row[iFuente] || "").trim() : "",
        notas: iNotas !== -1 ? (row[iNotas] || "").trim() : "",
        createdAt: Date.now(),
        stageHistory: [{ stage: status, at: Date.now() }],
        customFields,
      });
      created++;
    }
    persistClients();
    renderClientsTable();
    renderClientSelect();
    renderPipeline();
    logActivity(`Importo ${created} cliente(s) desde CSV${skipped ? ` (${skipped} omitidos por duplicado)` : ""}`);
    alert(`Importacion completa.\n\nCreados: ${created}\nOmitidos (ya existian): ${skipped}`);
  }

  function readCustomFieldsFromForm() {
    const out = {};
    customFieldDefs.forEach((f) => {
      const input = document.getElementById(`cf_${f.id}`);
      if (input && input.value.trim()) out[f.id] = input.value.trim();
    });
    return out;
  }

  btnAddClient.addEventListener("click", () => {
    const name = document.getElementById("cNombre").value.trim();
    if (!name) {
      alert("Escribe el nombre del cliente");
      return;
    }
    if (!editingClientId) {
      const dup = findSimilarClient(name);
      if (dup) {
        const seguir = confirm(
          `Ya existe un cliente parecido: "${dup.name}"${dup.contacto ? ` (${dup.contacto})` : ""}.\n\n` +
          `Si es el mismo cliente, cancela esto y usa "Editar" en su fila en vez de crear uno nuevo.\n\n` +
          `¿Crear "${name}" de todas formas como cliente separado?`
        );
        if (!seguir) return;
      }
    }
    if (editingClientId) {
      const c = clients.find((x) => x.id === editingClientId);
      if (c) {
        c.name = name;
        c.contacto = document.getElementById("cContacto").value.trim();
        c.negocio = document.getElementById("cNegocio").value.trim();
        c.ciudad = document.getElementById("cCiudad").value.trim();
        c.status = document.getElementById("cEstatus").value;
        c.assignedTo = document.getElementById("cAsignado").value.trim();
        c.notas = document.getElementById("cNotas").value.trim();
        c.customFields = readCustomFieldsFromForm();
      }
      logActivity(`Edito el cliente "${name}"`);
    } else {
      clients.push({
        id: "c" + Date.now(),
        name,
        contacto: document.getElementById("cContacto").value.trim(),
        negocio: document.getElementById("cNegocio").value.trim(),
        ciudad: document.getElementById("cCiudad").value.trim(),
        status: document.getElementById("cEstatus").value,
        assignedTo: document.getElementById("cAsignado").value.trim() || ((window.NovaCloud && window.NovaCloud.email !== "local" && window.NovaCloud.email) || ""),
        notas: document.getElementById("cNotas").value.trim(),
        createdAt: Date.now(),
        stageHistory: [{ stage: document.getElementById("cEstatus").value, at: Date.now() }],
        customFields: readCustomFieldsFromForm(),
      });
      logActivity(`Creo el cliente "${name}"`);
    }
    persistClients();
    cancelEditClient();
    renderClientsTable();
    renderClientSelect();
  });

  function findOrCreateClient(name, contacto, ciudad, status) {
    if (!name) return null;
    const norm = normalizeName(name);
    let client = clients.find((c) => normalizeName(c.name) === norm);
    if (!client) {
      const stage = PIPELINE_STAGES.indexOf(status) !== -1 ? status : "HOT";
      client = {
        id: "c" + Date.now(),
        name,
        contacto: contacto || "",
        ciudad: ciudad || "",
        status: stage,
        notas: "",
        createdAt: Date.now(),
        stageHistory: [{ stage, at: Date.now() }],
      };
      clients.push(client);
    } else {
      if (contacto) client.contacto = contacto;
      if (ciudad) client.ciudad = ciudad;
      if (client.status === "Cold") client.status = "HOT";
    }
    persistClients();
    return client;
  }

  // ===== Pipeline (kanban de leads, estilo HubSpot) =====
  // Valor en pipeline de un cliente: suma de sus cotizaciones abiertas (sin invoice).
  function clientPipelineValue(c) {
    return quotes
      .filter((q) => q.clientId === c.id && !isInvoice(q))
      .reduce((s, q) => s + quoteTotals(q).subtotal, 0);
  }

  // ---- Prioridad por inactividad: ultima vez que paso algo con este cliente ----
  // Toma lo mas reciente entre: nota en el historial, llamada, o creacion del lead.
  function lastActivity(c) {
    let at = c.createdAt || 0;
    let label = "Lead creado";
    if (c.lastCallAt && c.lastCallAt > at) {
      at = c.lastCallAt;
      label = "Llamada";
    }
    const note = (c.noteLog || [])[0];
    if (note && note.at > at) {
      at = note.at;
      label = note.type === "email" ? "Correo" : "Nota";
    }
    if (c.movedAt && c.movedAt > at) {
      at = c.movedAt;
      label = "Movido";
    }
    return { at, label };
  }
  function daysInactive(c) {
    const { at } = lastActivity(c);
    if (!at) return null;
    return Math.max(0, Math.floor((Date.now() - at) / 86400000));
  }
  // ok: movimiento reciente -- warn: se esta enfriando -- danger: lleva mucho sin tocarse
  function priorityLevel(days) {
    if (days === null) return "none";
    if (days >= 7) return "danger";
    if (days >= 3) return "warn";
    return "ok";
  }
  function relativeDayStr(days) {
    return days === 0 ? "hoy" : days === 1 ? "hace 1 dia" : `hace ${days} dias`;
  }
  function priorityDotTitle(days, label) {
    if (days === null) return "Sin actividad registrada";
    return `Ultima actividad: ${label} · ${relativeDayStr(days)}`;
  }
  // Linea corta y siempre visible en la tarjeta (no solo al pasar el mouse)
  function lastActivityLineHtml(c) {
    const inactiveDays = daysInactive(c);
    const { label } = lastActivity(c);
    const priority = priorityLevel(inactiveDays);
    const dotHtml = priority !== "none" ? `<span class="pc-priority-dot pc-priority-${priority}"></span>` : `<span class="pc-priority-dot pc-priority-unknown"></span>`;
    const text = inactiveDays === null ? "Sin actividad" : `${escapeHtml(label)} · ${relativeDayStr(inactiveDays)}`;
    return `<div class="pc-last-activity pc-last-activity-${priority}">${dotHtml}${text}</div>`;
  }

  function clientInitials(name) {
    const parts = (name || "?").trim().split(/\s+/).filter(Boolean).slice(0, 2);
    return (parts.map((p) => p[0]).join("") || "?").toUpperCase();
  }

  // Iniciales de 1-2 letras para el chip de "asignado a" -- a partir del correo
  // (toma lo de antes de la @, separado por . o _)
  function assigneeInitials(email) {
    const local = (email || "").split("@")[0];
    const parts = local.split(/[._-]+/).filter(Boolean).slice(0, 2);
    return (parts.map((p) => p[0]).join("") || "?").toUpperCase();
  }

  let dragSrcClientId = null;
  // Id del cliente que se acaba de mover, para animar solo esa tarjeta al
  // reconstruir el board (no todas las que ya estaban ahi)
  let lastMovedClientId = null;
  let pipelineView = "board"; // "board" | "list"
  // Id del cliente cuyo drawer esta abierto ahorita, o null -- para saber si
  // hay que refrescar su historial de notas en vivo cuando cambia desde otro lado
  let currentDrawerClientId = null;

  // Pinta un <select> de etapa con los colores de status-<Etapa> (igual a los chips del sheet)
  function setStatusClass(el, status) {
    PIPELINE_STAGES.forEach((s) => el.classList.remove("status-" + s));
    el.classList.add("status-" + status);
  }

  // Deja solo digitos y "+" -- un tel: href no debe llevar texto libre, y de
  // paso evita que el numero rompa el atributo href si trae caracteres raros
  function telHref(contacto) {
    const digits = String(contacto || "").replace(/[^0-9+]/g, "");
    return digits ? "tel:" + digits : "";
  }

  function logCallAttempt(c) {
    c.callCount = (c.callCount || 0) + 1;
    c.lastCallAt = Date.now();
    persistClients();
    logActivity(`Llamo a "${c.name}"`);
  }

  // ---- Notas con fecha (historial, separado del campo "notas" de perfil) ----
  function addNote(c, text) {
    const trimmed = (text || "").trim();
    if (!trimmed) return;
    c.noteLog = c.noteLog || [];
    c.noteLog.unshift({ text: trimmed, at: Date.now() });
    persistClients();
    logActivity(`Nota en "${c.name}": ${trimmed.slice(0, 60)}${trimmed.length > 60 ? "..." : ""}`);
  }

  // ---- Actividad de correo (bitacora manual -- no hay API de envio conectada) ----
  function logEmailActivity(c, subject) {
    c.emailCount = (c.emailCount || 0) + 1;
    c.lastEmailAt = Date.now();
    c.noteLog = c.noteLog || [];
    const trimmedSubject = (subject || "").trim();
    c.noteLog.unshift({ text: trimmedSubject ? `Correo: ${trimmedSubject}` : "Correo enviado", at: Date.now(), type: "email" });
    persistClients();
    logActivity(`Registro un correo a "${c.name}"${trimmedSubject ? ": " + trimmedSubject : ""}`);
  }

  function formatNoteDate(ts) {
    return new Date(ts).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" });
  }
  function noteLogHtml(c) {
    const noteLog = c.noteLog || [];
    return noteLog.length
      ? noteLog
          .map(
            (n) => `<div class="ld-note-entry">
        <div class="ld-note-date">${n.type === "email" ? "✉️ " : "📝 "}${formatNoteDate(n.at)}</div>
        <div class="ld-note-text">${escapeHtml(n.text)}</div>
      </div>`
          )
          .join("")
      : `<div style="font-size:12px; color:var(--text2);">Sin notas en el historial todavia</div>`;
  }

  // ---- Tareas y recordatorios ----
  function addTask(c, text, dueAt) {
    const trimmed = (text || "").trim();
    if (!trimmed) return;
    c.tasks = c.tasks || [];
    c.tasks.push({ id: "t" + Date.now() + Math.random().toString(36).slice(2, 6), text: trimmed, dueAt: dueAt || null, done: false, createdAt: Date.now() });
    persistClients();
    logActivity(`Tarea para "${c.name}": ${trimmed.slice(0, 60)}${trimmed.length > 60 ? "..." : ""}`);
  }
  function toggleTask(c, taskId) {
    const t = (c.tasks || []).find((x) => x.id === taskId);
    if (!t) return;
    t.done = !t.done;
    t.completedAt = t.done ? Date.now() : null;
    persistClients();
  }
  function deleteTask(c, taskId) {
    c.tasks = (c.tasks || []).filter((x) => x.id !== taskId);
    persistClients();
  }

  // ---- Secuencias de seguimiento: crea un lote de tareas con fecha a partir de una plantilla ----
  function applySequenceToClient(c, templateId) {
    const tpl = sequenceTemplates.find((t) => t.id === templateId);
    if (!tpl) return;
    const today = new Date();
    tpl.steps.forEach((step) => {
      const due = new Date(today);
      due.setDate(due.getDate() + (parseInt(step.days, 10) || 0));
      addTask(c, step.text, due.toISOString().slice(0, 10));
    });
    logActivity(`Aplico la secuencia "${tpl.name}" a "${c.name}"`);
  }
  function openTasksOf(c) {
    return (c.tasks || []).filter((t) => !t.done);
  }
  function taskDueLabel(dueAt) {
    if (!dueAt) return { text: "Sin fecha", overdue: false, today: false };
    const due = new Date(dueAt + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.round((due - today) / 86400000);
    const dateStr = due.toLocaleDateString("es-MX", { day: "numeric", month: "short" });
    if (diffDays < 0) return { text: `Vencida · ${dateStr}`, overdue: true, today: false };
    if (diffDays === 0) return { text: `Hoy`, overdue: false, today: true };
    if (diffDays === 1) return { text: `Manana`, overdue: false, today: false };
    return { text: dateStr, overdue: false, today: false };
  }
  // Todas las tareas abiertas de todos los clientes, ordenadas por fecha limite
  // (sin fecha al final; entre las con fecha, las mas vencidas primero)
  function allOpenTasks() {
    const out = [];
    clients.forEach((c) => {
      if (c.status === "Trash") return;
      openTasksOf(c).forEach((t) => out.push({ client: c, task: t }));
    });
    out.sort((a, b) => {
      if (!a.task.dueAt && !b.task.dueAt) return b.task.createdAt - a.task.createdAt;
      if (!a.task.dueAt) return 1;
      if (!b.task.dueAt) return -1;
      return a.task.dueAt < b.task.dueAt ? -1 : a.task.dueAt > b.task.dueAt ? 1 : 0;
    });
    return out;
  }
  function taskListHtml(c) {
    const tasks = (c.tasks || []).slice().sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (!a.dueAt && !b.dueAt) return b.createdAt - a.createdAt;
      if (!a.dueAt) return 1;
      if (!b.dueAt) return -1;
      return a.dueAt < b.dueAt ? -1 : 1;
    });
    if (!tasks.length) return `<div style="font-size:12px; color:var(--text2);">Sin tareas todavia</div>`;
    return tasks
      .map((t) => {
        const due = taskDueLabel(t.dueAt);
        const dueClass = t.done ? "" : due.overdue ? "ld-task-overdue" : due.today ? "ld-task-today" : "";
        return `<div class="ld-task-entry ${t.done ? "ld-task-done" : ""}" data-task-id="${t.id}">
          <input type="checkbox" class="ld-task-check" ${t.done ? "checked" : ""}>
          <span class="ld-task-text">${escapeHtml(t.text)}</span>
          <span class="ld-task-due ${dueClass}">${t.dueAt ? escapeHtml(due.text) : ""}</span>
          <button type="button" class="ld-task-del" title="Eliminar tarea">&times;</button>
        </div>`;
      })
      .join("");
  }

  // ---- Tab global de Tareas: todas las tareas de todos los clientes ----
  let tasksShowDone = false;
  function renderTasksTab() {
    const listEl = document.getElementById("tasksList");
    if (!listEl) return;
    const q = ((document.getElementById("tasksSearch") || {}).value || "").trim().toLowerCase();

    let rows = [];
    clients.forEach((c) => {
      (c.tasks || []).forEach((t) => {
        if (!tasksShowDone && t.done) return;
        rows.push({ client: c, task: t });
      });
    });
    if (q) {
      rows = rows.filter(({ client, task }) => (client.name || "").toLowerCase().includes(q) || (task.text || "").toLowerCase().includes(q));
    }
    rows.sort((a, b) => {
      if (a.task.done !== b.task.done) return a.task.done ? 1 : -1;
      if (!a.task.dueAt && !b.task.dueAt) return b.task.createdAt - a.task.createdAt;
      if (!a.task.dueAt) return 1;
      if (!b.task.dueAt) return -1;
      return a.task.dueAt < b.task.dueAt ? -1 : 1;
    });

    if (!rows.length) {
      listEl.innerHTML = `<div style="font-size:13px; color:var(--text2); padding:16px 0;">${tasksShowDone ? "No hay tareas." : "No hay tareas pendientes. 🎉"}</div>`;
      return;
    }

    listEl.innerHTML = rows
      .map(({ client, task }) => {
        const due = taskDueLabel(task.dueAt);
        const dueClass = task.done ? "" : due.overdue ? "ld-task-overdue" : due.today ? "ld-task-today" : "";
        return `<div class="task-row ${task.done ? "ld-task-done" : ""}" data-client-id="${client.id}" data-task-id="${task.id}">
          <input type="checkbox" class="ld-task-check" ${task.done ? "checked" : ""}>
          <span class="task-row-client">${escapeHtml(client.name)}</span>
          <span class="ld-task-text">${escapeHtml(task.text)}</span>
          <span class="ld-task-due ${dueClass}">${task.dueAt ? escapeHtml(due.text) : "Sin fecha"}</span>
        </div>`;
      })
      .join("");

    listEl.querySelectorAll(".task-row").forEach((row) => {
      const clientId = row.dataset.clientId;
      const taskId = row.dataset.taskId;
      const c = clients.find((x) => x.id === clientId);
      if (!c) return;
      row.querySelector(".ld-task-check").addEventListener("click", (e) => {
        e.stopPropagation();
        toggleTask(c, taskId);
        renderTasksTab();
        renderPipeline();
      });
      row.querySelector(".task-row-client").addEventListener("click", () => openLeadDrawer(c));
    });
  }

  // ---- Popover de resultado de llamada (sale al darle click a 📞) ----
  let callOutcomeCloseHandler = null;
  function showCallOutcomePopover(anchorEl, c) {
    const pop = document.getElementById("callOutcomePopover");
    if (!pop) return;
    pop.innerHTML = `
      <div class="cop-title">Resultado de la llamada</div>
      <button type="button" class="cop-btn" data-outcome="Contestó">✅ Contestó</button>
      <button type="button" class="cop-btn" data-outcome="No contestó">🔇 No contestó</button>
      <button type="button" class="cop-btn" data-outcome="Buzón">📬 Buzón</button>
      <button type="button" class="cop-btn" data-outcome="nota">📝 Dejar nota</button>
    `;
    pop.querySelectorAll(".cop-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.outcome === "nota") {
          pop.innerHTML = `
            <div class="cop-title">Nota de la llamada</div>
            <textarea placeholder="Que paso en la llamada..."></textarea>
            <button type="button" class="cop-save">Guardar</button>
          `;
          const ta = pop.querySelector("textarea");
          ta.focus();
          pop.querySelector(".cop-save").addEventListener("click", () => {
            addNote(c, "Llamada: " + ta.value.trim());
            hideCallOutcomePopover();
            afterNoteOrCallChange(c);
          });
        } else {
          addNote(c, "Llamada: " + btn.dataset.outcome);
          hideCallOutcomePopover();
          afterNoteOrCallChange(c);
        }
      });
    });

    const rect = anchorEl.getBoundingClientRect();
    pop.style.left = Math.max(10, Math.min(rect.left, window.innerWidth - 220)) + "px";
    pop.style.top = rect.bottom + 8 + "px";
    pop.classList.add("show");

    setTimeout(() => {
      callOutcomeCloseHandler = (e) => {
        if (!pop.contains(e.target) && e.target !== anchorEl) hideCallOutcomePopover();
      };
      document.addEventListener("click", callOutcomeCloseHandler);
    }, 0);
  }
  function hideCallOutcomePopover() {
    const pop = document.getElementById("callOutcomePopover");
    if (pop) pop.classList.remove("show");
    if (callOutcomeCloseHandler) {
      document.removeEventListener("click", callOutcomeCloseHandler);
      callOutcomeCloseHandler = null;
    }
  }

  // Refresca el board y, si esta abierto, el historial de notas del drawer
  // de este mismo cliente -- sin repintar todo el drawer (perderia lo que
  // se este escribiendo en el campo de notas de perfil a medio editar)
  function afterNoteOrCallChange(c) {
    renderPipeline();
    if (currentDrawerClientId === c.id) {
      const logEl = document.querySelector("#leadDrawer .ld-notelog");
      if (logEl) logEl.innerHTML = noteLogHtml(c);
    }
  }

  // ---- Tooltip flotante al dejar el mouse sobre una tarjeta ----
  // Delay de "puente" al salir, para que de tiempo de mover el mouse
  // de la tarjeta al tooltip (para poder escribir una nota ahi) sin que
  // se cierre antes de llegar.
  let tooltipShowTimer = null;
  let tooltipHideTimer = null;
  function renderCardTooltip(card, c) {
    const tip = document.getElementById("cardTooltip");
    if (!tip) return;
    const value = clientPipelineValue(c);
    const quoteCount = quotes.filter((q) => q.clientId === c.id).length;
    const inactiveDays = daysInactive(c);
    const { label: lastActLabel } = lastActivity(c);
    const priority = priorityLevel(inactiveDays);
    const recentNotes = (c.noteLog || []).slice(0, 3);
    tip.innerHTML = `
      <div><b>${escapeHtml(c.name)}</b></div>
      ${priority !== "none" ? `<div class="tip-activity tip-activity-${priority}"><span class="pc-priority-dot pc-priority-${priority}"></span>${escapeHtml(priorityDotTitle(inactiveDays, lastActLabel))}</div>` : ""}
      ${c.contacto ? `<div>${escapeHtml(c.contacto)}</div>` : ""}
      ${c.negocio ? `<div>${escapeHtml(c.negocio)}</div>` : ""}
      ${c.ciudad || c.fuente ? `<div>${escapeHtml(c.ciudad || "")}${c.ciudad && c.fuente ? " · " : ""}${escapeHtml(c.fuente || "")}</div>` : ""}
      ${c.notas ? `<div style="margin-top:6px;">${escapeHtml(c.notas)}</div>` : ""}
      ${c.downpayment ? `<div style="margin-top:6px;"><b>DP:</b> ${escapeHtml(c.downpayment)}</div>` : ""}
      ${value > 0 ? `<div style="margin-top:6px;"><b>Valor:</b> ${formatMoney(value)}</div>` : ""}
      <div style="margin-top:6px; opacity:.75;">${quoteCount} cotizaci${quoteCount === 1 ? "on" : "ones"}${c.callCount ? " · " + c.callCount + " llamada" + (c.callCount === 1 ? "" : "s") : ""}${c.noteLog && c.noteLog.length ? " · " + c.noteLog.length + " nota" + (c.noteLog.length === 1 ? "" : "s") : ""}</div>
      ${recentNotes.length ? `<div class="tip-recent-activity">${recentNotes.map((n) => `<div class="tip-recent-entry"><span class="tip-recent-date">${formatNoteDate(n.at)}</span>${escapeHtml(n.text.slice(0, 80))}${n.text.length > 80 ? "..." : ""}</div>`).join("")}</div>` : ""}
      <textarea placeholder="Agregar nota rapida..."></textarea>
      <button type="button" class="tip-note-save">Guardar nota</button>
    `;
    tip.querySelector(".tip-note-save").addEventListener("click", () => {
      const ta = tip.querySelector("textarea");
      addNote(c, ta.value);
      ta.value = "";
      renderPipeline();
    });
    const rect = card.getBoundingClientRect();
    tip.style.left = Math.max(10, Math.min(rect.right + 10, window.innerWidth - 270)) + "px";
    tip.style.top = Math.max(10, rect.top) + "px";
    tip.classList.add("show");
  }
  function showCardTooltipFor(card, c) {
    clearTimeout(tooltipHideTimer);
    clearTimeout(tooltipShowTimer);
    tooltipShowTimer = setTimeout(() => renderCardTooltip(card, c), 350);
  }
  function hideCardTooltipSoon() {
    clearTimeout(tooltipShowTimer);
    clearTimeout(tooltipHideTimer);
    tooltipHideTimer = setTimeout(hideCardTooltip, 150);
  }
  function hideCardTooltip() {
    clearTimeout(tooltipShowTimer);
    clearTimeout(tooltipHideTimer);
    const tip = document.getElementById("cardTooltip");
    if (tip) tip.classList.remove("show");
  }

  // ---- Panel lateral: toda la info de un lead ----
  // ---- Cotizaciones de un cliente dentro del panel lateral + visor ----
  function clientQuotesList(c) {
    return quotes.filter((q) => q.clientId === c.id).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }
  function clientQuotesHtml(c) {
    const list = clientQuotesList(c);
    if (!list.length) return `<div style="font-size:12px; color:var(--text2);">Sin cotizaciones todavia</div>`;
    return list
      .map((q) => {
        let meta = [q.fecha || "", isInvoice(q) ? "Invoice" : q.status || ""].filter(Boolean).join(" · ");
        if (isInvoice(q)) { const f = invoiceFigures(q); meta += f.total > 0 && f.saldo <= 0.005 ? " · Liquidado" : " · Saldo " + formatMoney(Math.max(0, f.saldo)); }
        return `<button type="button" class="ld-quote-item" data-qid="${escapeHtml(q.id)}" data-qmode="${isInvoice(q) ? "invoice" : "quote"}">
          <span class="lq-main"><span class="lq-num">${escapeHtml(q.number || "(sin no.)")}</span><span class="lq-meta">${escapeHtml(meta)}</span></span>
          <span class="lq-total">${formatMoney(quoteTotals(q).subtotal)}</span>
          <span class="lq-view">Ver</span>
        </button>`;
      })
      .join("");
  }
  let qvQuoteId = null;
  let qvMode = "quote"; // "quote" | "invoice"
  function quoteDocHtmlFor(q) {
    return quoteDocHtml({
      idioma: q.idioma || "es",
      fecha: q.fecha,
      number: q.number,
      cliente: q.cliente,
      contacto: q.contacto,
      entrega: q.entrega,
      garantia: q.garantia,
      lineItems: q.lineItems || [],
      notas: q.notas || [],
      subtotal: quoteTotals(q).subtotal,
    });
  }
  function openQuoteView(id, mode) {
    const q = quotes.find((x) => x.id === id);
    if (!q) return;
    qvQuoteId = id;
    qvMode = mode === "invoice" && isInvoice(q) ? "invoice" : "quote";
    const inv = qvMode === "invoice";
    document.getElementById("qvTitle").textContent = docTitleFor(inv ? "Invoice" : "Quote", q.cliente) + (q.number ? ` · ${q.number}` : "");
    const editBtn = document.getElementById("qvEdit");
    if (editBtn) editBtn.textContent = inv ? "Registrar pago" : "Editar en Cotizador";
    document.getElementById("qvDoc").innerHTML = `<div class="qv-fit">${inv ? invoiceDocHtml(q) : quoteDocHtmlFor(q)}</div>`;
    fitQuoteViewDoc();
    document.getElementById("qvDoc").scrollTop = 0;
    const view = document.getElementById("quoteView");
    view.classList.add("open");
    view.setAttribute("aria-hidden", "false");
    document.getElementById("quoteViewBackdrop").classList.add("open");
  }
  // Movil: el documento del visor se reduce al ancho de la pantalla (igual que la vista previa)
  function fitQuoteViewDoc() {
    const host = document.getElementById("qvDoc");
    const fit = host && host.querySelector(".qv-fit");
    if (!fit) return;
    if (window.innerWidth <= 600) {
      const DESIGN_W = 660;
      const cs = getComputedStyle(host);
      const avail = Math.max(240, host.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0));
      fit.style.width = DESIGN_W + "px";
      fit.style.zoom = String(Math.min(1, avail / DESIGN_W));
    } else {
      fit.style.width = ""; fit.style.zoom = "";
    }
  }
  window.addEventListener("resize", fitQuoteViewDoc);
  function closeQuoteView() {
    qvMode = "quote";
    qvQuoteId = null;
    const view = document.getElementById("quoteView");
    if (!view) return;
    view.classList.remove("open");
    view.setAttribute("aria-hidden", "true");
    document.getElementById("quoteViewBackdrop").classList.remove("open");
  }

  function openLeadDrawer(c) {
    hideCardTooltip();
    hideCallOutcomePopover();
    const drawer = document.getElementById("leadDrawer");
    const backdrop = document.getElementById("leadDrawerBackdrop");
    if (!drawer || !backdrop) return;
    currentDrawerClientId = c.id;

    document.getElementById("ldAvatar").textContent = clientInitials(c.name);
    document.getElementById("ldName").textContent = c.name;
    document.getElementById("ldNegocio").textContent = c.negocio || "";

    const value = clientPipelineValue(c);
    const quoteCount = quotes.filter((q) => q.clientId === c.id).length;
    const needsFinancing = clientSub(c) === "Financiamiento" || !!c.needsFinancing;
    const href = telHref(c.contacto);

    const body = document.getElementById("ldBody");
    body.innerHTML = `
      <div class="ld-row"><span class="ld-label">Etapa</span><span class="ld-value"><span class="status-pill status-${escapeHtml(c.status || "Cold")}" style="display:inline-block;">${escapeHtml(c.status || "Cold")}</span></span></div>
      ${c.ciudad ? `<div class="ld-row"><span class="ld-label">Ciudad</span><span class="ld-value">${escapeHtml(c.ciudad)}</span></div>` : ""}
      ${c.fuente ? `<div class="ld-row"><span class="ld-label">Fuente</span><span class="ld-value">${escapeHtml(c.fuente)}</span></div>` : ""}
      ${c.contacto ? `<div class="ld-row"><span class="ld-label">Telefono / contacto</span><span class="ld-value">${escapeHtml(c.contacto)}</span></div>` : ""}
      ${needsFinancing ? `<div class="ld-row"><span class="ld-label">Financiamiento</span><span class="ld-value">🏦 Si${c.downpayment ? " · DP: " + escapeHtml(c.downpayment) : ""}</span></div>` : ""}
      ${value > 0 ? `<div class="ld-row"><span class="ld-label">Valor en pipeline</span><span class="ld-value">${formatMoney(value)}</span></div>` : ""}
      <div class="ld-row">
        <span class="ld-label">Cotizaciones (${quoteCount})</span>
        <div class="ld-quotes">${clientQuotesHtml(c)}</div>
      </div>
      ${customFieldDefs
        .filter((f) => c.customFields && c.customFields[f.id])
        .map((f) => `<div class="ld-row"><span class="ld-label">${escapeHtml(f.label)}</span><span class="ld-value">${escapeHtml(c.customFields[f.id])}</span></div>`)
        .join("")}
      ${c.callCount ? `<div class="ld-row"><span class="ld-label">Llamadas</span><span class="ld-value">${c.callCount} intento${c.callCount === 1 ? "" : "s"}${c.lastCallAt ? " · ultima: " + formatNoteDate(c.lastCallAt) : ""}</span></div>` : ""}
      ${c.emailCount ? `<div class="ld-row"><span class="ld-label">Correos</span><span class="ld-value">${c.emailCount} registrado${c.emailCount === 1 ? "" : "s"}${c.lastEmailAt ? " · ultimo: " + formatNoteDate(c.lastEmailAt) : ""}</span></div>` : ""}
      <div class="ld-row">
        <span class="ld-label">Notas de perfil</span>
        <textarea id="ldNotasField" placeholder="Notas generales de este cliente...">${escapeHtml(c.notas || "")}</textarea>
      </div>
      <div class="ld-row">
        <span class="ld-label">Tareas y recordatorios</span>
        <div class="ld-tasklist">${taskListHtml(c)}</div>
        <div class="ld-task-form">
          <input type="text" id="ldNewTaskText" placeholder="Ej. Llamar para seguimiento...">
          <input type="date" id="ldNewTaskDate">
          <button type="button" id="ldAddTask">+ Agregar tarea</button>
        </div>
        <div class="ld-seq-apply">
          <select id="ldSeqSelect">
            <option value="">Aplicar secuencia...</option>
            ${sequenceTemplates.map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`).join("")}
          </select>
          <button type="button" id="ldSeqApplyBtn">Aplicar</button>
        </div>
      </div>
      <div class="ld-row">
        <span class="ld-label">Historial de notas</span>
        <div class="ld-notelog">${noteLogHtml(c)}</div>
        <div class="ld-note-form">
          <textarea id="ldNewNote" placeholder="Agregar una nota fechada..."></textarea>
          <button type="button" id="ldAddNote">+ Agregar nota</button>
        </div>
      </div>
      <div class="ld-actions">
        ${href ? `<a href="${href}" class="ld-call">📞 Llamar</a>` : `<button type="button" class="ld-call ld-call-logonly">📞 Registrar llamada</button>`}
        <button type="button" class="ld-email">✉️ Registrar correo</button>
        <button type="button" class="ld-quote">🧾 Hacer cotizacion</button>
        <button type="button" class="ld-edit">Editar cliente</button>
      </div>
    `;

    const notasField = document.getElementById("ldNotasField");
    notasField.addEventListener("change", () => {
      c.notas = notasField.value.trim();
      persistClients();
    });

    document.getElementById("ldAddNote").addEventListener("click", () => {
      const ta = document.getElementById("ldNewNote");
      if (!ta.value.trim()) return;
      addNote(c, ta.value);
      ta.value = "";
      const logEl = body.querySelector(".ld-notelog");
      if (logEl) logEl.innerHTML = noteLogHtml(c);
      renderPipeline();
    });

    function refreshTaskList() {
      const listEl = body.querySelector(".ld-tasklist");
      if (listEl) listEl.innerHTML = taskListHtml(c);
      renderPipeline();
      if (document.getElementById("tab-tasks") && document.getElementById("tab-tasks").classList.contains("active")) renderTasksTab();
    }
    document.getElementById("ldAddTask").addEventListener("click", () => {
      const textEl = document.getElementById("ldNewTaskText");
      const dateEl = document.getElementById("ldNewTaskDate");
      if (!textEl.value.trim()) return;
      addTask(c, textEl.value, dateEl.value || null);
      textEl.value = "";
      dateEl.value = "";
      refreshTaskList();
    });
    document.getElementById("ldSeqApplyBtn").addEventListener("click", () => {
      const sel = document.getElementById("ldSeqSelect");
      if (!sel.value) return;
      applySequenceToClient(c, sel.value);
      sel.value = "";
      refreshTaskList();
    });
    body.querySelector(".ld-tasklist").addEventListener("click", (e) => {
      const entry = e.target.closest(".ld-task-entry");
      if (!entry) return;
      const taskId = entry.dataset.taskId;
      if (e.target.classList.contains("ld-task-check")) {
        toggleTask(c, taskId);
        refreshTaskList();
      } else if (e.target.classList.contains("ld-task-del")) {
        deleteTask(c, taskId);
        refreshTaskList();
      }
    });

    body.querySelector(".ld-call").addEventListener("click", (e) => {
      if (!href) e.preventDefault();
      logCallAttempt(c);
      showCallOutcomePopover(body.querySelector(".ld-call"), c);
    });
    body.querySelectorAll(".ld-quote-item").forEach((btn) => {
      btn.addEventListener("click", () => openQuoteView(btn.dataset.qid, btn.dataset.qmode));
    });
    body.querySelector(".ld-email").addEventListener("click", () => {
      const subject = prompt(`Asunto del correo enviado a "${c.name}" (opcional):`, "");
      if (subject === null) return;
      logEmailActivity(c, subject);
      const logEl = body.querySelector(".ld-notelog");
      if (logEl) logEl.innerHTML = noteLogHtml(c);
      renderPipeline();
    });
    body.querySelector(".ld-quote").addEventListener("click", () => {
      closeLeadDrawer();
      switchTab("quote");
      fClientSelect.value = c.id;
      fClientSelect.dispatchEvent(new Event("change"));
    });
    body.querySelector(".ld-edit").addEventListener("click", () => {
      closeLeadDrawer();
      switchTab("clients");
      startEditClient(c.id);
    });

    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    backdrop.classList.add("open");
  }
  function closeLeadDrawer() {
    currentDrawerClientId = null;
    const drawer = document.getElementById("leadDrawer");
    const backdrop = document.getElementById("leadDrawerBackdrop");
    if (drawer) {
      drawer.classList.remove("open");
      drawer.setAttribute("aria-hidden", "true");
    }
    if (backdrop) backdrop.classList.remove("open");
  }

  // Bloque de cobro de las tarjetas de Closed: invoice, pagado, saldo y accesos rapidos
  function buildClosedPayBlock(c) {
    const wrap = document.createElement("div");
    wrap.className = "pc-pay";
    const stop = (el) => { ["click", "mousedown", "dragstart"].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation())); };
    const invs = clientInvoices(c);
    if (!invs.length) {
      const lastQ = quotes.filter((q) => q.clientId === c.id).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
      wrap.classList.add("none");
      wrap.innerHTML = `<div class="pc-pay-head"><span class="pc-pay-title">&#129534; Sin invoice</span></div>
        <div class="pc-pay-note">${lastQ ? `Tiene la cotizacion ${escapeHtml(lastQ.number || "")}. Conviertela en invoice para llevar sus pagos.` : "Todavia no tiene cotizacion. Haz una y conviertela en invoice para llevar sus pagos."}</div>
        <div class="pc-pay-btns"><button type="button" class="pc-pay-make">${lastQ ? "Crear invoice" : "Hacer cotizacion"}</button></div>`;
      wrap.querySelector(".pc-pay-make").addEventListener("click", () => {
        if (lastQ) {
          convertQuoteToInvoice(lastQ.id);
          switchTab("invoices");
          invActivePanel.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          switchTab("quote");
          fClientSelect.value = c.id;
          fClientSelect.dispatchEvent(new Event("change"));
        }
      });
      stop(wrap);
      return wrap;
    }
    invs.slice(0, 3).forEach(({ q, total, pagado, saldo }) => {
      const paid = total > 0 && saldo <= 0.005;
      const cls = paid ? "paid" : pagado > 0 ? "due" : "none";
      const label = paid ? "Liquidado" : pagado > 0 ? "Con saldo" : "Sin pagos";
      const pct = total > 0 ? Math.max(0, Math.min(100, Math.round((pagado / total) * 100))) : 0;
      const sec = document.createElement("div");
      sec.className = "pc-pay-inv " + cls;
      sec.innerHTML = `
        <div class="pc-pay-head"><span class="pc-pay-title">&#129534; <span>Invoice</span> ${escapeHtml(q.number || "")}</span><span class="pc-pay-badge ${cls}">${label}</span></div>
        <div class="pc-pay-barrow"><div class="pc-pay-bar" role="img" aria-label="${pct}%"><i style="width:${pct}%"></i></div><b>${pct}%</b></div>
        <div class="pc-pay-line"><span>Pagado</span><b>${formatMoney(pagado)} / ${formatMoney(total)}</b></div>
        <div class="pc-pay-bal"><span>Saldo</span><b>${paid ? "$0.00" : formatMoney(Math.max(0, saldo))}</b></div>
        <div class="pc-pay-btns"><button type="button" class="pc-pay-view">Ver invoice</button><button type="button" class="pc-pay-add">+ Pago</button></div>`;
      sec.querySelector(".pc-pay-view").addEventListener("click", () => openQuoteView(q.id, "invoice"));
      sec.querySelector(".pc-pay-add").addEventListener("click", () => goRegisterPayment(q.id));
      wrap.appendChild(sec);
    });
    if (invs.length > 3) {
      const more = document.createElement("div");
      more.className = "pc-pay-note";
      more.textContent = `+${invs.length - 3} invoice${invs.length - 3 === 1 ? "" : "s"} mas en la pestana Invoices`;
      wrap.appendChild(more);
    }
    stop(wrap);
    return wrap;
  }
  // Lleva a la pestana Invoices con ese invoice abierto y el campo de monto listo
  function goRegisterPayment(quoteId) {
    closeLeadDrawer();
    closeQuoteView();
    switchTab("invoices");
    loadActiveInvoice(quoteId);
    invActivePanel.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => { try { payMonto.focus(); payMonto.select(); } catch (e) { /* sin foco */ } }, 400);
  }

  function buildPipelineCard(c) {
    const card = document.createElement("div");
    const needsFinancing = clientSub(c) === "Financiamiento" || !!c.needsFinancing;
    // HOT + ya marcado que necesita financiamiento: tarjeta "apilada" --
    // el detras asoma para decir "esto tambien requiere lo otro"
    const stacked = c.status === "HOT" && !!c.needsFinancing && clientSub(c) !== "Financiamiento";
    card.className = "pipeline-card" + (stacked ? " pipeline-card-stacked" : "");
    card.draggable = true;
    if (c.id === lastMovedClientId) {
      card.classList.add("card-enter");
      lastMovedClientId = null;
    }

    const value = clientPipelineValue(c);
    const quoteCount = quotes.filter((q) => q.clientId === c.id).length;
    const href = telHref(c.contacto);
    const bpNums = quotes.filter((q) => q.clientId === c.id).map((q) => q.number);
    const bpCount = window.TrylaBlueprints && window.TrylaBlueprints.count ? window.TrylaBlueprints.count(c.name, bpNums) : 0;

    card.innerHTML = `
      ${stacked ? `<span class="pc-finance-tag">+ Finance</span>` : ""}
      <div class="pc-top">
        <span class="pc-avatar">${escapeHtml(clientInitials(c.name))}</span>
        <span class="pc-name">${escapeHtml(c.name)}</span>
        ${c.assignedTo ? `<span class="pc-assignee" title="Asignado a ${escapeHtml(c.assignedTo)}">${escapeHtml(assigneeInitials(c.assignedTo))}</span>` : ""}
      </div>
      ${c.negocio ? `<div class="pc-negocio">${escapeHtml(c.negocio)}</div>` : ""}
      ${c.ciudad || c.fuente ? `<div class="pc-meta">${escapeHtml(c.ciudad || "")}${c.ciudad && c.fuente ? " · " : ""}${escapeHtml(c.fuente || "")}${c.grupo === COLD_GROUP ? " · Utah" : ""}</div>` : ""}
      ${lastActivityLineHtml(c)}
      ${c.createdAt ? `<div class="pc-date">${formatClientDate(c)}${quoteCount ? '<span class="pc-quoted" title="Ya tiene cotizacion">&#128196; Cotizado</span>' : ""}${subDaysOver(c) ? `<span class="pc-over" title="Paso el tiempo maximo de la etapa ${escapeHtml(clientSub(c) || "")}">&#9201; +${subDaysOver(c)}d</span>` : ""}</div>` : ""}
      ${value > 0 ? `<div class="pc-value">${formatMoney(value)}</div>` : ""}
      <div class="pc-finance" style="display:none;">
        <span class="pc-finance-label">🏦 Financiamiento</span>
      </div>
      <div class="pc-foot">
        <span>${quoteCount} cotizaci${quoteCount === 1 ? "on" : "ones"}</span>
        ${href ? `<a href="${href}" class="pc-call" title="Llamar">📞${c.callCount ? ` <span class="pc-call-count">${c.callCount}x</span>` : ""}</a>` : ""}
        <button type="button" class="pc-note-btn" title="Agregar nota">📝${c.noteLog && c.noteLog.length ? ` <span class="pc-note-count">${c.noteLog.length}</span>` : ""}</button>
        ${(() => {
          const open = openTasksOf(c);
          if (!open.length) return "";
          const hasOverdue = open.some((t) => t.dueAt && taskDueLabel(t.dueAt).overdue);
          return `<button type="button" class="pc-task-btn${hasOverdue ? " pc-task-overdue" : ""}" title="${open.length} tarea${open.length === 1 ? "" : "s"} pendiente${open.length === 1 ? "" : "s"}">✅ <span class="pc-task-count">${open.length}</span></button>`;
        })()}
        <button type="button" class="pc-bp ${bpCount ? "has" : "none"}" title="${bpCount ? "Has a blueprint — click to see it" : "No blueprint yet — click to create one"}">📐</button>
        <button type="button" class="pc-finance-toggle" title="Marcar/quitar que necesita financiamiento">🏦</button>
      </div>
      <div class="pc-note-form" style="display:none;">
        <textarea placeholder="Nota rapida con fecha..."></textarea>
        <button type="button">Guardar</button>
      </div>
      <div class="pc-actions-row">
        <select class="pc-move" aria-label="Mover a otra etapa"></select>
        ${subsFor(c.status || "Cold").length ? '<select class="pc-sub-select" aria-label="Sub-etapa"></select>' : ""}
        <button type="button" class="pc-edit">Editar</button>
        <button type="button" class="pc-delete" title="${c.status === "Trash" ? "Eliminar definitivamente" : "Mandar a Trash"}">🗑</button>
      </div>
    `;

    if ((c.status || "Cold") === "Closed") {
      const foot = card.querySelector(".pc-foot");
      if (foot) foot.before(buildClosedPayBlock(c));
    }

    const moveSelect = card.querySelector(".pc-move");
    PIPELINE_STAGES.forEach((s) => {
      const o = document.createElement("option");
      o.value = s;
      o.textContent = s;
      if (s === c.status) o.selected = true;
      moveSelect.appendChild(o);
    });
    const subSelect = card.querySelector(".pc-sub-select");
    if (subSelect) {
      const cardBase = baseOf(c.status || "Cold");
      if (cardBase) {
        const o = document.createElement("option");
        o.value = "__base";
        o.textContent = cardBase.label;
        if (clientSub(c) === null) o.selected = true;
        subSelect.appendChild(o);
      }
      subsFor(c.status || "Cold").forEach((sb) => {
        const o = document.createElement("option");
        o.value = sb;
        o.textContent = sb;
        if (sb === clientSub(c)) o.selected = true;
        subSelect.appendChild(o);
      });
      subSelect.addEventListener("change", () => moveClientToStage(c.id, c.status || "Cold", subSelect.value));
    }
    setStatusClass(moveSelect, c.status || "Cold");
    moveSelect.addEventListener("change", () => {
      setStatusClass(moveSelect, moveSelect.value);
      moveClientToStage(c.id, moveSelect.value);
    });

    const bpBtn = card.querySelector(".pc-bp");
    if (bpBtn) {
      bpBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!window.TrylaBlueprints) return;
        switchTab("blueprints");
        if (bpCount) window.TrylaBlueprints.showFor(c.name, bpNums); else window.TrylaBlueprints.newFor(c.name);
      });
      bpBtn.addEventListener("mousedown", (e) => e.stopPropagation());
    }

    const financeToggle = card.querySelector(".pc-finance-toggle");
    financeToggle.classList.toggle("active", !!c.needsFinancing);
    financeToggle.addEventListener("click", () => {
      c.needsFinancing = !c.needsFinancing;
      persistClients();
      renderPipeline();
    });

    const financeBlock = card.querySelector(".pc-finance");
    if (needsFinancing) {
      financeBlock.style.display = "";
      const dpInput = document.createElement("input");
      dpInput.type = "text";
      dpInput.className = "pc-dp-input";
      dpInput.placeholder = "DP: $0";
      dpInput.setAttribute("aria-label", "Enganche / downpayment");
      dpInput.value = c.downpayment || "";
      dpInput.addEventListener("click", (e) => e.stopPropagation());
      dpInput.addEventListener("change", () => {
        c.downpayment = dpInput.value.trim();
        persistClients();
      });
      financeBlock.appendChild(dpInput);
    }

    card.querySelector(".pc-edit").addEventListener("click", () => {
      switchTab("clients");
      startEditClient(c.id);
    });

    card.querySelector(".pc-delete").addEventListener("click", (e) => {
      e.stopPropagation();
      // Fuera de Trash, la basura solo mueve la tarjeta a la columna Trash (se puede recuperar);
      // dentro de Trash elimina de verdad.
      if (c.status !== "Trash") {
        moveClientToStage(c.id, "Trash");
        return;
      }
      if (!confirm(`Eliminar al cliente "${c.name}"? Esto no se puede deshacer.`)) return;
      clients = clients.filter((x) => x.id !== c.id);
      persistClients();
      if (editingClientId === c.id) cancelEditClient();
      if (currentDrawerClientId === c.id) closeLeadDrawer();
      renderPipeline();
      renderClientsTable();
      renderClientSelect();
    });

    const callLink = card.querySelector(".pc-call");
    if (callLink) {
      callLink.addEventListener("click", (e) => {
        e.stopPropagation();
        logCallAttempt(c);
        showCallOutcomePopover(callLink, c);
      });
    }

    const taskBtn = card.querySelector(".pc-task-btn");
    if (taskBtn) {
      taskBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openLeadDrawer(c);
      });
    }

    const noteBtn = card.querySelector(".pc-note-btn");
    const noteForm = card.querySelector(".pc-note-form");
    noteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const showing = noteForm.style.display !== "none";
      noteForm.style.display = showing ? "none" : "flex";
      if (!showing) noteForm.querySelector("textarea").focus();
    });
    noteForm.querySelector("textarea").addEventListener("click", (e) => e.stopPropagation());
    noteForm.querySelector("button").addEventListener("click", (e) => {
      e.stopPropagation();
      const ta = noteForm.querySelector("textarea");
      if (!ta.value.trim()) return;
      addNote(c, ta.value);
      renderPipeline();
    });


    card.addEventListener("dragstart", (e) => {
      dragSrcClientId = c.id;
      card.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
    });
    card.addEventListener("dragend", () => {
      card.classList.remove("dragging");
      dragSrcClientId = null;
    });

    // (Se quito el pop up azul al pasar el cursor: la info completa sale al hacer clic en la tarjeta)
    card.addEventListener("click", (e) => {
      if (e.target.closest("select, input, button, a")) return;
      openLeadDrawer(c);
    });

    return card;
  }

  // clientId, stage -- se llama tanto al cambiar de etapa (select o soltar en otra
  // columna) como al soltar en la MISMA columna (reordenar) -- en ambos casos cuenta
  // como actividad y la tarjeta sube al tope de su columna.
  // ===== Sub-etapas del metodo comercial (data/method.js) =====
  const METHOD = window.TRYLA_METHOD || { columns: {}, stages: {} };
  const VIEWS_KEY = "trylaPipelineSubView";
  let subViews = {};
  try { subViews = JSON.parse(localStorage.getItem(VIEWS_KEY) || "{}") || {}; } catch (e) { subViews = {}; }
  const viewOf = (stage) => subViews[stage] || (subViews[stage] = { expanded: false, filter: null, sel: null });
  const saveViews = () => { try { localStorage.setItem(VIEWS_KEY, JSON.stringify(subViews)); } catch (e) {} };
  const subsRulesOpen = {};
  function subsFor(stage) { return METHOD.columns[stage] || []; }
  // Columna base de HOT/HOLD (leads sin Financiamiento/Cash definido): { label, rules } o null
  function baseOf(stage) { return (METHOD.base && METHOD.base[stage]) || null; }
  function clientSub(c) {
    const stage = c.status || "Cold";
    const subs = subsFor(stage);
    if (!subs.length) return null;
    if (subs.indexOf(c.substage) !== -1) return c.substage;
    return baseOf(stage) ? null : subs[0];
  }
  function subDaysOver(c) {
    const sub = clientSub(c) || (baseOf(c.status || "Cold") || {}).rules;
    const st = sub && METHOD.stages[sub];
    if (!st || !st.maxDias || !c.subAt) return 0;
    const d = (Date.now() - c.subAt) / 86400000;
    return d > st.maxDias ? Math.floor(d - st.maxDias) : 0;
  }

  function moveClientToStage(clientId, stage, sub) {
    const c = clients.find((x) => x.id === clientId);
    if (!c) return;
    const stageChanged = c.status !== stage;
    const prevSub = clientSub(c);
    c.status = stage;
    const subs = subsFor(stage);
    c.substage = subs.length ? (subs.indexOf(sub) !== -1 ? sub : baseOf(stage) ? null : subs[0]) : null;
    const subChanged = (c.substage || null) !== (stageChanged ? null : prevSub);
    if (stageChanged || subChanged) c.subAt = Date.now();
    c.movedAt = Date.now();
    if (stageChanged) {
      c.stageHistory = c.stageHistory || [];
      c.stageHistory.push({ stage, at: Date.now() });
    }
    persistClients();
    if (stageChanged) logActivity(`Movio a "${c.name}" a la etapa "${stage}"${c.substage ? " (" + c.substage + ")" : ""}`);
    else if (subChanged) logActivity(`Movio a "${c.name}" a la sub-etapa "${c.substage}"`);
    lastMovedClientId = clientId;
    renderPipeline();
    renderClientsTable();
  }

  // Busqueda de texto + rango de fechas, compartido entre el tablero y la lista del Pipeline
  function filterPipelineClients() {
    const q = (pipelineSearch.value || "").trim().toLowerCase();
    const fromStr = pipelineDateFrom.value;
    const toStr = pipelineDateTo.value;
    const assignee = pipelineAssigneeFilter ? pipelineAssigneeFilter.value : "";
    const myEmail = (window.NovaCloud && window.NovaCloud.email !== "local" && window.NovaCloud.email) || "";
    const scope = pipelineScopeEl ? pipelineScopeEl.value : "all";
    const periodDays = pipelinePeriodEl ? parseInt(pipelinePeriodEl.value, 10) || 0 : 0;
    const periodCutoff = periodDays ? Date.now() - periodDays * 86400000 : 0;
    return clients.filter((c) => {
      const isUtah = c.grupo === COLD_GROUP;
      if (scope === "main" && isUtah) return false;
      if (scope === "utah" && !isUtah) return false;
      if (periodCutoff && !(c.createdAt && c.createdAt >= periodCutoff)) return false;
      const matchesSearch = !q || [c.name, c.contacto, c.negocio, c.ciudad, c.notas, c.fuente].some((f) => (f || "").toLowerCase().includes(q));
      const matchesAssignee = !assignee || c.assignedTo === assignee;
      const matchesMine = !pipelineMyLeadsOnly || (myEmail && c.assignedTo === myEmail);
      const qf = pipelineQuoteEl ? pipelineQuoteEl.value : "";
      if (qf) {
        const hasQuote = quotes.some((q) => q.clientId === c.id);
        if ((qf === "with") !== hasQuote) return false;
      }
      return matchesSearch && clientInDateRange(c, fromStr, toStr) && matchesAssignee && matchesMine;
    });
  }

  // Llena el <select> de "Asignado a" con los correos que ya aparecen en los clientes
  function renderAssigneeFilterOptions() {
    if (!pipelineAssigneeFilter) return;
    const current = pipelineAssigneeFilter.value;
    const assignees = Array.from(new Set(clients.map((c) => (c.assignedTo || "").trim()).filter(Boolean))).sort();
    pipelineAssigneeFilter.innerHTML = '<option value="">Todos</option>' + assignees.map((a) => `<option value="${escapeHtml(a)}">${escapeHtml(a)}</option>`).join("");
    if (assignees.includes(current)) pipelineAssigneeFilter.value = current;
  }

  // Filtros por columna de la vista de lista (no aplican al tablero: ahi las
  // etapas ya estan separadas por columna, filtrar por etapa no tendria caso).
  function filterPipelineClientsForList() {
    const fCliente = (pipelineFilterCliente.value || "").trim().toLowerCase();
    const fTelefono = (pipelineFilterTelefono.value || "").trim().toLowerCase();
    const fCiudad = (pipelineFilterCiudad.value || "").trim().toLowerCase();
    const fEtapa = pipelineFilterEtapa.value;
    const fNotas = (pipelineFilterNotas.value || "").trim().toLowerCase();
    return filterPipelineClients().filter((c) => {
      if (fCliente && !(c.name || "").toLowerCase().includes(fCliente)) return false;
      if (fTelefono && !(c.contacto || "").toLowerCase().includes(fTelefono)) return false;
      if (fCiudad && !(c.ciudad || "").toLowerCase().includes(fCiudad) && !(c.fuente || "").toLowerCase().includes(fCiudad)) return false;
      if (fEtapa && (c.status || "Cold") !== fEtapa) return false;
      if (fNotas && !(c.notas || "").toLowerCase().includes(fNotas)) return false;
      return true;
    });
  }

  // Pone el conteo de leads en cada opcion del selector de pipeline (Principal / Utah / Todos)
  function updatePipelineScopeLabels() {
    if (!pipelineScopeEl) return;
    const utah = clients.filter((c) => c.grupo === COLD_GROUP).length;
    const labels = { main: `Principal (${clients.length - utah})`, utah: `Utah (${utah})`, all: `Todos (${clients.length})` };
    Array.from(pipelineScopeEl.options).forEach((o) => { if (labels[o.value]) o.textContent = labels[o.value]; });
  }

  // Cada columna del tablero tiene su propia barra de scroll, con el alto que
  // queda de pantalla debajo del encabezado fijo del pipeline.
  function fitPipelineColumns() {
    const board = document.getElementById("pipelineBoard");
    const panel = document.querySelector("#tab-pipeline > div > .panel");
    if (!board || !panel) return;
    const tabsWrap = document.querySelector(".tabs-wrap");
    const stuck = window.innerWidth > 900 && tabsWrap ? tabsWrap.offsetHeight : 0;
    document.documentElement.style.setProperty("--pl-top", stuck + "px");
    const fit = !pipelineLimitEl || pipelineLimitEl.value === "fit";
    const pipelineOpen = !!document.querySelector("#tab-pipeline.active");
    // En modo "Ajustar" el pie de pagina se oculta para que las columnas lleguen hasta abajo
    document.body.classList.toggle("pl-fit", fit && pipelineOpen);
    // Alto: lo que queda de pantalla debajo de las pestanas y el encabezado fijos,
    // menos lo que ocupan el titulo y los paddings de la columna (se mide en vivo).
    let extra = 0;
    Array.from(board.children).forEach((top) => {
      const bd = top.querySelector(".pipeline-col-body");
      if (bd) extra = Math.max(extra, top.offsetHeight - bd.clientHeight);
    });
    if (!extra) extra = 100;
    extra = Math.max(60, extra);
    const fitH = Math.max(260, window.innerHeight - stuck - panel.offsetHeight - extra - 40);
    // "tall": cada columna es mucho mas alta que la pantalla (la pagina baja para verlas) y aun asi tiene su propia barra
    const h = pipelineLimitEl && pipelineLimitEl.value === "tall" ? Math.max(fitH, window.innerHeight * 3) : fitH;
    board.style.setProperty("--pl-body-h", h + "px");
  }
  window.addEventListener("resize", fitPipelineColumns);

  function renderPipeline() {
    const board = document.getElementById("pipelineBoard");
    if (!board) return;
    fitPipelineColumns();
    renderAssigneeFilterOptions();
    updatePipelineScopeLabels();
    const filtered = filterPipelineClients();

    // Conservar la posicion al repintar: scroll de la pagina, del tablero y de cada columna
    const keepY = window.scrollY, keepX = board.scrollLeft;
    const keepCols = {};
    board.querySelectorAll(".pipeline-col-body[data-key]").forEach((b) => { keepCols[b.dataset.key] = b.scrollTop; });
    const stageKey = (el) => el.dataset.stage || ((el.querySelector('[class*="status-"]') || {}).className || "").replace(/^.*status-(\S+).*$/, "$1");
    const firstLefts = {};
    const flipOn = plAnim === "expand" || plAnim === "collapse" || plAnim === "toggle";
    const recordLefts = () => {
      Array.from(board.children).forEach((el) => { firstLefts["T:" + stageKey(el)] = el.getBoundingClientRect().left; });
      board.querySelectorAll(".pipeline-subcol[data-key]").forEach((el) => { firstLefts["S:" + el.dataset.key] = el.getBoundingClientRect().left; });
    };
    if (flipOn) recordLefts();
    board.style.minHeight = board.offsetHeight + "px";
    board.innerHTML = "";
    board.classList.toggle("pl-expanded", !!pipelineLimitEl && pipelineLimitEl.value !== "fit" && pipelineLimitEl.value !== "tall");
    const mode = pipelineLimitEl ? pipelineLimitEl.value : "fit";
    const baseLimit = /^\d+$/.test(mode) ? parseInt(mode, 10) : Infinity;
    const appendCards = (container, list, key) => {
      const shown = baseLimit === Infinity ? list.length : Math.min(list.length, baseLimit + (pipelineExtra[key] || 0));
      list.slice(0, shown).forEach((c) => container.appendChild(buildPipelineCard(c)));
      if (shown < list.length) {
        const left = list.length - shown;
        const more = document.createElement("div");
        more.className = "pc-more";
        more.innerHTML = `<button type="button" data-n="25">Ver mas (+${Math.min(25, left)})</button><button type="button" data-n="all">Ver todos (${left} mas)</button>`;
        more.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
          pipelineExtra[key] = (pipelineExtra[key] || 0) + (b.dataset.n === "all" ? left : 25);
          renderPipeline();
        }));
        container.appendChild(more);
      }
    };
    const rulesHtml = (keys) => keys.map((k) => {
      const st = METHOD.stages[k] || {};
      const rows = [
        ["Quienes llegan", st.llegan], ["Objetivo", st.objetivo], ["Responsable", st.responsable],
        ["Maximo de negocios", st.maxNegocios ? String(st.maxNegocios) : (st.llegan ? "Ilimitado" : "")],
        ["Tiempo maximo en la etapa", st.maxDias ? st.maxDias + " dias" : ""], ["Tiempo de descuido", st.descuido],
        ["Actividades antes de enviar a perdido", st.actividades], ["Tipificaciones de perdidos", st.perdidos],
        ["Entregables al cliente", st.entregables], ["Recibimos del cliente", st.recibimos], ["Automatizaciones", st.automatizaciones],
        ["Tasa de conversion a la siguiente", st.conversion ? Math.round(st.conversion * 100) + "%" : ""],
      ].filter((r) => r[1]);
      return `<div class="pc-rule-block"><h4>${escapeHtml(k)}</h4>${rows.map((r) => `<b>${escapeHtml(r[0])}</b>${escapeHtml(r[1])}`).join("")}</div>`;
    }).join("");

    // Una columna (completa o sub-etapa) con su encabezado, info "i", cuerpo con scroll y zona de arrastre
    const makeCol = (o) => {
      const col = document.createElement("div");
      col.className = "pipeline-col" + (o.sub ? " pipeline-subcol" : "");
      col.dataset.key = o.key;
      const maxN = o.max || 0;
      const over = maxN && o.list.length > maxN;
      const late = o.list.filter((c) => subDaysOver(c) > 0).length;
      const hasInfo = o.infoKeys && o.infoKeys.some((k) => METHOD.stages[k]);
      col.innerHTML = `
        <div class="pipeline-col-head">
          <span class="pipeline-col-title ${o.sub ? "sub-title" : "status-" + escapeHtml(o.stage)}">${escapeHtml(o.title)}</span>
          ${late ? `<span class="pc-over" title="${late} lead(s) pasaron el tiempo maximo de esta etapa">&#9201; ${late}</span>` : ""}
          ${hasInfo ? '<button type="button" class="pc-info" title="Ver reglas del metodo comercial">i</button>' : ""}
          ${o.canExpand ? '<button type="button" class="pc-expand" title="Desplegar las sub-etapas como columnas">&#8644;</button>' : ""}
          ${o.canCollapse ? '<button type="button" class="pc-expand on" title="Plegar las sub-etapas en una sola columna">&#8646;</button>' : ""}
          <span class="pipeline-col-count${over ? " over" : ""}" title="${over ? "Pasaste el maximo de negocios de esta etapa" : "Leads"}">${o.list.length}${maxN ? "/" + maxN : ""}</span>
        </div>
        <div class="pipeline-col-value">${o.valueHtml != null ? o.valueHtml : o.value > 0 ? formatMoney(o.value) : ""}</div>
        <div class="pc-rules-panel${subsRulesOpen[o.key] ? " open" : ""}">${hasInfo ? rulesHtml(o.infoKeys) : ""}</div>
        <div class="pipeline-col-body"></div>
      `;
      if (o.chips) col.querySelector(".pipeline-col-value").after(o.chips);
      const body = col.querySelector(".pipeline-col-body");
      body.dataset.key = o.key;
      if (!o.list.length) body.innerHTML = '<div class="pipeline-empty">Sin leads aqui</div>';
      else appendCards(body, o.list, o.key);
      const info = col.querySelector(".pc-info");
      if (info) info.addEventListener("click", () => {
        subsRulesOpen[o.key] = !subsRulesOpen[o.key];
        col.querySelector(".pc-rules-panel").classList.toggle("open", !!subsRulesOpen[o.key]);
      });
      const ex = col.querySelector(".pc-expand");
      if (ex) ex.addEventListener("click", () => { const v = viewOf(o.stage); v.expanded = !v.expanded; plAnim = v.expanded ? "expand" : "collapse"; plAnimStage = o.stage; plScrollTo = o.stage; saveViews(); renderPipeline(); });
      body.addEventListener("dragover", (e) => { e.preventDefault(); body.classList.add("drag-over"); });
      body.addEventListener("dragleave", () => body.classList.remove("drag-over"));
      body.addEventListener("drop", (e) => {
        e.preventDefault();
        body.classList.remove("drag-over");
        if (dragSrcClientId) moveClientToStage(dragSrcClientId, o.stage, o.dropSub || null);
      });
      return col;
    };

    PIPELINE_STAGES.forEach((stage) => {
      // Mas reciente (nota, llamada, o arrastrada) arriba de la columna
      const stageClients = filtered
        .filter((c) => (c.status || "Cold") === stage)
        .sort((a, b) => lastActivity(b).at - lastActivity(a).at);
      const sumValue = (list) => list.reduce((s, c) => s + clientPipelineValue(c), 0);
      const subsReal = subsFor(stage);
      const baseDef = baseOf(stage);
      // Si la etapa tiene columna base (HOT/HOLD), va primero: clave "__base"
      const subs = baseDef && subsReal.length ? ["__base"].concat(subsReal) : subsReal;
      const subLabel = (sb) => (sb === "__base" ? baseDef.label : sb);
      const ruleKey = (sb) => (sb === "__base" ? baseDef.rules : sb);
      const subKey = (c) => clientSub(c) || "__base";
      const infoKeys = METHOD.info && METHOD.info[stage] ? METHOD.info[stage] : subs.map(ruleKey);
      if (stage === "Closed") {
        // Closed = ya pago (anticipo o total): se ve el cobro de cada invoice y cuanto falta por cobrar
        const view = viewOf("Closed");
        const state = new Map(stageClients.map((c) => [c.id, clientPayState(c)]));
        const countOf = (k) => stageClients.filter((c) => state.get(c.id) === k).length;
        const chips = document.createElement("div");
        chips.className = "pc-chips";
        const addChip = (label, key, title) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "pc-chip" + ((view.filter || null) === key ? " on" : "");
          b.textContent = label;
          if (title) b.title = title;
          b.addEventListener("click", () => { view.filter = view.filter === key ? null : key; plAnim = "filter"; plAnimStage = stage; saveViews(); renderPipeline(); });
          chips.appendChild(b);
        };
        addChip(`Todos ${stageClients.length}`, null);
        addChip(`Con saldo ${countOf("saldo")}`, "saldo", "Les falta por pagar");
        addChip(`Liquidados ${countOf("liquidado")}`, "liquidado", "Ya pagaron todo");
        if (countOf("sin")) addChip(`Sin invoice ${countOf("sin")}`, "sin", "Cerrados que todavia no tienen invoice");
        const shown = view.filter ? stageClients.filter((c) => state.get(c.id) === view.filter) : stageClients;
        let tot = 0, paid = 0, due = 0, n = 0;
        stageClients.forEach((c) => clientInvoices(c).forEach((i) => { tot += i.total; paid += i.pagado; due += Math.max(0, i.saldo); n++; }));
        const valueHtml = n
          ? `<span class="pc-bal-main" title="Suma de los saldos de los invoices de esta columna"><span>Por cobrar</span> <b>${formatMoney(due)}</b></span><span class="pc-bal-sub"><span>Cobrado</span> ${formatMoney(paid)} / ${formatMoney(tot)}</span>`
          : "";
        board.appendChild(makeCol({ stage, title: stage, key: stage, list: shown, value: 0, valueHtml, chips, infoKeys }));
        return;
      }
      if (!subs.length) {
        board.appendChild(makeCol({ stage, title: stage, key: stage, list: stageClients, value: sumValue(stageClients), infoKeys }));
        return;
      }
      const view = viewOf(stage);
      const counts = {};
      subs.forEach((sb) => { counts[sb] = stageClients.filter((c) => subKey(c) === sb).length; });
      // Selector de sub-etapas: filtra (columna plegada) o elige que columnas ver (desplegada)
      const chips = document.createElement("div");
      chips.className = "pc-chips";
      const visible = view.sel && view.sel.length ? subs.filter((sb) => view.sel.indexOf(sb) !== -1) : subs.slice();
      const addChip = (label, active, onClick, title) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pc-chip" + (active ? " on" : "");
        b.textContent = label;
        if (title) b.title = title;
        b.addEventListener("click", onClick);
        chips.appendChild(b);
      };
      if (view.expanded) {
        subs.forEach((sb) => addChip(`${subLabel(sb)} ${counts[sb]}`, visible.indexOf(sb) !== -1, () => {
          const cur = visible.slice();
          const i = cur.indexOf(sb);
          if (i !== -1) { if (cur.length > 1) cur.splice(i, 1); } else cur.push(sb);
          view.sel = cur.length === subs.length ? null : cur;
          plAnim = "toggle"; plAnimStage = stage; saveViews(); renderPipeline();
        }, "Mostrar u ocultar esta columna"));
      } else {
        addChip(`Todos ${stageClients.length}`, !view.filter, () => { view.filter = null; plAnim = "filter"; plAnimStage = stage; saveViews(); renderPipeline(); });
        subs.forEach((sb) => addChip(`${subLabel(sb)} ${counts[sb]}`, view.filter === sb, () => { view.filter = view.filter === sb ? null : sb; plAnim = "filter"; plAnimStage = stage; saveViews(); renderPipeline(); }, "Ver solo esta sub-etapa"));
      }

      if (!view.expanded) {
        const flat = view.filter ? stageClients.filter((c) => subKey(c) === view.filter) : stageClients;
        board.appendChild(makeCol({ stage, title: stage, key: stage, list: flat, value: sumValue(flat), chips, canExpand: true, dropSub: view.filter, infoKeys: view.filter ? [ruleKey(view.filter)] : subs.map(ruleKey) }));
        return;
      }
      // Desplegada: cada sub-etapa es una columna al lado, con el mismo tamano
      const group = document.createElement("div");
      group.className = "pipeline-group";
      const head = document.createElement("div");
      head.className = "pipeline-group-head";
      head.innerHTML = `<span class="pipeline-col-title status-${escapeHtml(stage)}">${escapeHtml(stage)}</span><span class="pipeline-col-count">${stageClients.length}</span>`;
      const back = document.createElement("button");
      back.type = "button";
      back.className = "pc-expand on";
      back.title = "Plegar las sub-etapas en una sola columna";
      back.innerHTML = "&#8646; Plegar";
      back.addEventListener("click", () => { view.expanded = false; plAnim = "collapse"; plAnimStage = stage; plScrollTo = stage; saveViews(); renderPipeline(); });
      head.appendChild(back);
      head.appendChild(chips);
      group.appendChild(head);
      const cols = document.createElement("div");
      cols.className = "pipeline-group-cols";
      visible.forEach((sb) => {
        const list = stageClients.filter((c) => subKey(c) === sb);
        const st = METHOD.stages[ruleKey(sb)] || {};
        const subIdx = cols.children.length;
        cols.appendChild(makeCol({ stage, sub: sb, title: subLabel(sb), key: `${stage}|${sb}`, list, value: sumValue(list), max: st.maxNegocios, dropSub: sb, infoKeys: [ruleKey(sb)] }));
      });
      Array.from(cols.children).forEach((c, i) => c.style.setProperty("--i", i));
      group.appendChild(cols);
      group.dataset.stage = stage;
      board.appendChild(group);
    });

    fitPipelineColumns();
    // Animaciones suaves segun lo que se hizo
    if (plAnim && plAnimStage) {
      const mine = Array.from(board.children).filter((c) => c.querySelector(".status-" + plAnimStage));
      mine.forEach((c) => {
        if (plAnim === "expand" && c.classList.contains("pipeline-group")) c.classList.add("anim-in");
        else if (plAnim === "collapse" && c.classList.contains("pipeline-col")) c.classList.add("anim-in");
        else if (plAnim === "filter") c.querySelectorAll(".pipeline-col-body").forEach((b) => b.classList.add("anim-fade"));
      });
    }
    // Restaurar posiciones (sin saltos) y, si se desplego/plego, acercar la columna de forma horizontal
    board.querySelectorAll(".pipeline-col-body[data-key]").forEach((b) => { if (keepCols[b.dataset.key]) b.scrollTop = keepCols[b.dataset.key]; });
    board.style.minHeight = "";
    window.scrollTo(0, keepY);
    board.style.scrollBehavior = "auto";
    board.scrollLeft = keepX;
    board.style.scrollBehavior = "";
    // Las demas columnas (y las sub-columnas) se recorren y descorren suavemente a su nueva posicion
    if (flipOn && board.animate && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      const slide = (el, key) => {
        if (!(key in firstLefts)) return false;
        const dx = firstLefts[key] - el.getBoundingClientRect().left;
        if (Math.abs(dx) > 1) el.animate([{ transform: `translateX(${dx}px)` }, { transform: "translateX(0)" }], { duration: 460, easing: "cubic-bezier(.22,.9,.3,1)" });
        return true;
      };
      Array.from(board.children).forEach((el) => { const k = stageKey(el); if (k !== plAnimStage || plAnim === "toggle") slide(el, "T:" + k); });
      board.querySelectorAll(".pipeline-subcol[data-key]").forEach((el) => {
        const known = slide(el, "S:" + el.dataset.key);
        if (!known && plAnim === "toggle") el.classList.add("anim-in");
      });
    }
    if (plScrollTo) {
      const target = Array.from(board.children).find((c) => c.querySelector(".status-" + plScrollTo));
      if (target) {
        const bl = board.getBoundingClientRect().left, tl = target.getBoundingClientRect().left - bl + board.scrollLeft;
        const want = Math.max(0, Math.min(tl - 12, board.scrollWidth - board.clientWidth));
        const tr = target.getBoundingClientRect().right - bl + board.scrollLeft;
        if (tl < board.scrollLeft || tr > board.scrollLeft + board.clientWidth) board.scrollTo({ left: want, behavior: "smooth" });
      }
    }
    plAnim = null;
    plAnimStage = null;
    plScrollTo = null;
    renderPipelineList();
  }

  function renderPipelineList() {
    const tbody = document.getElementById("pipelineListTable");
    if (!tbody) return;
    paintSortArrow(pipelineSortDateBtn, pipelineDateSort);
    const filtered = filterPipelineClientsForList();
    const sorted = filtered.slice().sort((a, b) => {
      if (pipelineDateSort) {
        return pipelineDateSort === "asc" ? (a.createdAt || 0) - (b.createdAt || 0) : (b.createdAt || 0) - (a.createdAt || 0);
      }
      const ai = PIPELINE_STAGES.indexOf(a.status || "Cold");
      const bi = PIPELINE_STAGES.indexOf(b.status || "Cold");
      if (ai !== bi) return ai - bi;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    if (!sorted.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#7c8aa6;">Sin leads todavia</td></tr>';
      return;
    }

    tbody.innerHTML = "";
    sorted.forEach((c) => {
      const value = clientPipelineValue(c);
      const href = telHref(c.contacto);
      const tr = document.createElement("tr");
      tr.dataset.clientId = c.id;
      tr.className = "pipeline-list-row";
      tr.innerHTML = `
        <td style="white-space:nowrap; color:var(--text2); font-size:11.5px;">${formatClientDate(c)}</td>
        <td>${escapeHtml(c.name)}</td>
        <td><span class="pc-call-wrap">${href ? `<a href="${href}" class="pc-call" title="Llamar">📞</a>` : ""}<span class="cell-text">${escapeHtml(c.contacto || "")}</span></span></td>
        <td>${escapeHtml(c.ciudad || "")}${c.ciudad && c.fuente ? " · " : ""}${escapeHtml(c.fuente || "")}</td>
        <td></td>
        <td>${value > 0 ? formatMoney(value) : ""}</td>
        <td>${escapeHtml(c.notas || "")}</td>
      `;

      makeEditableText(tr.children[1], c.name, (val) => {
        c.name = val || c.name;
        persistClients();
        renderPipeline();
        renderClientsTable();
        renderClientSelect();
      }, renderPipelineList);
      makeEditableText(tr.children[2].querySelector(".cell-text"), c.contacto || "", (val) => {
        c.contacto = val;
        persistClients();
        renderPipeline();
        renderClientsTable();
      }, renderPipelineList);
      makeEditableText(tr.children[3], c.ciudad || "", (val) => {
        c.ciudad = val;
        persistClients();
        renderPipeline();
        renderClientsTable();
      }, renderPipelineList);
      makeEditableText(tr.children[6], c.notas || "", (val) => {
        c.notas = val;
        persistClients();
        renderPipeline();
        renderClientsTable();
      }, renderPipelineList);

      const etapaTd = tr.children[4];
      const etapaSelect = document.createElement("select");
      PIPELINE_STAGES.forEach((s) => {
        const o = document.createElement("option");
        o.value = s;
        o.textContent = s;
        if (s === (c.status || "Cold")) o.selected = true;
        etapaSelect.appendChild(o);
      });
      setStatusClass(etapaSelect, c.status || "Cold");
      etapaSelect.addEventListener("click", (e) => e.stopPropagation());
      etapaSelect.addEventListener("change", () => moveClientToStage(c.id, etapaSelect.value));
      etapaTd.appendChild(etapaSelect);

      tbody.appendChild(tr);
    });

    tbody.querySelectorAll(".pipeline-list-row").forEach((tr) => {
      tr.addEventListener("click", (e) => {
        if (e.target.closest("a, button, select, input")) return;
        const c = clients.find((x) => x.id === tr.dataset.clientId);
        if (c) openLeadDrawer(c);
      });
    });
  }

  // ===== Portal de Fundadores (solo lectura) =====
  function buildFounderLeadCard(c) {
    const card = document.createElement("div");
    const needsFinancing = clientSub(c) === "Financiamiento" || !!c.needsFinancing;
    const stacked = c.status === "HOT" && !!c.needsFinancing && clientSub(c) !== "Financiamiento";
    card.className = "pipeline-card" + (stacked ? " pipeline-card-stacked" : "");

    const value = clientPipelineValue(c);
    const quoteCount = quotes.filter((q) => q.clientId === c.id).length;

    card.innerHTML = `
      <div class="pc-top">
        <span class="pc-avatar">${escapeHtml(clientInitials(c.name))}</span>
        <span class="pc-name">${escapeHtml(c.name)}</span>
      </div>
      ${c.negocio ? `<div class="pc-negocio">${escapeHtml(c.negocio)}</div>` : ""}
      ${c.ciudad || c.fuente ? `<div class="pc-meta">${escapeHtml(c.ciudad || "")}${c.ciudad && c.fuente ? " · " : ""}${escapeHtml(c.fuente || "")}${c.grupo === COLD_GROUP ? " · Utah" : ""}</div>` : ""}
      ${lastActivityLineHtml(c)}
      ${c.createdAt ? `<div class="pc-date">${formatClientDate(c)}</div>` : ""}
      ${value > 0 ? `<div class="pc-value">${formatMoney(value)}</div>` : ""}
      ${needsFinancing ? `<div class="pc-finance"><span class="pc-finance-label">🏦 Financiamiento${c.downpayment ? " · DP: " + escapeHtml(c.downpayment) : ""}</span></div>` : ""}
      <div class="pc-foot"><span>${quoteCount} cotizaci${quoteCount === 1 ? "on" : "ones"}</span></div>
    `;
    return card;
  }

  function renderFounderLeads() {
    const board = document.getElementById("founderLeadsBoard");
    if (!board) return;
    board.innerHTML = "";
    PIPELINE_STAGES.forEach((stage) => {
      const stageClients = clients.filter((c) => (c.status || "Cold") === stage);
      const col = document.createElement("div");
      col.className = "pipeline-col";
      col.innerHTML = `
        <div class="pipeline-col-head">
          <span class="pipeline-col-title status-${escapeHtml(stage)}">${escapeHtml(stage)}</span>
          <span class="pipeline-col-count">${stageClients.length}</span>
        </div>
        <div class="pipeline-col-body"></div>
      `;
      const body = col.querySelector(".pipeline-col-body");
      if (!stageClients.length) {
        body.innerHTML = '<div class="pipeline-empty">Sin leads aqui</div>';
      } else {
        stageClients.forEach((c) => body.appendChild(buildFounderLeadCard(c)));
      }
      board.appendChild(col);
    });
  }

  // ===== Cotizaciones guardadas =====
  function persistQuotes() {
    syncSet(QUOTES_KEY, JSON.stringify(quotes), true);
  }

  // Sugiere el siguiente numero de cotizacion: NFT-<año>-XXX (consecutivo por año)
  function nextQuoteNumber() {
    const year = new Date().getFullYear();
    const prefix = `NFT-${year}-`;
    const re = new RegExp(`^${prefix}(\\d+)$`);
    let maxN = 0;
    quotes.forEach((q) => {
      const m = re.exec((q.number || "").trim());
      if (m) maxN = Math.max(maxN, parseInt(m[1], 10));
    });
    return prefix + String(maxN + 1).padStart(3, "0");
  }

  function renderQuotesTable() {
    const tbody = document.getElementById("quotesTable");
    tbody.innerHTML = "";
    if (quotes.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#7c8aa6;">Sin cotizaciones guardadas todavia</td></tr>';
      return;
    }
    const search = (quotesSearch.value || "").trim().toLowerCase();
    const filtered = search
      ? quotes.filter((q) => [q.cliente, q.number].some((f) => (f || "").toLowerCase().includes(search)))
      : quotes;
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#7c8aa6;">Sin resultados para tu busqueda</td></tr>';
      return;
    }
    filtered
      .slice()
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .forEach((q) => {
        const subtotal = q.lineItems.reduce((sum, l) => sum + (parseFloat(l.price) || 0) * (parseFloat(l.qty) || 1), 0);
        const saldo = subtotal - (parseFloat(q.deposito) || 0);

        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${escapeHtml(q.number || "")}</td>
          <td>${escapeHtml(q.cliente || "")}</td>
          <td>${escapeHtml(q.fecha || "")}</td>
          <td>${formatMoney(subtotal)}</td>
          <td>${formatMoney(saldo)}</td>
          <td></td>
          <td class="actions-cell"></td>
        `;

        const statusTd = tr.children[5];
        const statusSelect = document.createElement("select");
        ["Borrador", "Enviada", "Aceptado", "Rechazada"].forEach((s) => {
          const o = document.createElement("option");
          o.value = s;
          o.textContent = s;
          if (s === q.status) o.selected = true;
          statusSelect.appendChild(o);
        });
        statusSelect.addEventListener("change", () => {
          q.status = statusSelect.value;
          q.updatedAt = Date.now();
          persistQuotes();
        });
        statusTd.appendChild(statusSelect);

        const actionsTd = tr.children[6];
        const loadBtn = document.createElement("button");
        loadBtn.type = "button";
        loadBtn.className = "btn-small";
        loadBtn.textContent = "Cargar";
        loadBtn.addEventListener("click", () => loadQuote(q.id));

        const dupBtn = document.createElement("button");
        dupBtn.type = "button";
        dupBtn.className = "btn-small";
        dupBtn.textContent = "Duplicar";
        dupBtn.addEventListener("click", () => duplicateQuote(q.id));

        const invoiceBtn = document.createElement("button");
        invoiceBtn.type = "button";
        invoiceBtn.className = "btn-small";
        invoiceBtn.textContent = isInvoice(q) ? "Ver invoice" : "Convertir a Invoice";
        invoiceBtn.addEventListener("click", () => {
          convertQuoteToInvoice(q.id);
          switchTab("invoices");
          if (isInvoice(q)) {
            buildInvoice(quotes.find((x) => x.id === q.id));
            previewWrap.scrollIntoView({ behavior: "smooth" });
          } else {
            invActivePanel.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        });

        const shareBtn = document.createElement("button");
        shareBtn.type = "button";
        shareBtn.className = "btn-small";
        shareBtn.textContent = q.sharedQuoteId ? "Actualizar link" : "Compartir";
        shareBtn.addEventListener("click", () => shareQuote(q.id));

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn-small";
        delBtn.textContent = "Eliminar";
        delBtn.addEventListener("click", () => {
          const pagadoTotal = (parseFloat(q.deposito) || 0) + (q.payments || []).reduce((s, p) => s + (parseFloat(p.monto) || 0), 0);
          const warn = isInvoice(q)
            ? ` Esta cotizacion tiene un invoice con ${formatMoney(pagadoTotal)} en pagos registrados — tambien se borraran.`
            : "";
          if (!confirm(`Eliminar la cotizacion ${q.number || ""}?${warn}`)) return;
          quotes = quotes.filter((x) => x.id !== q.id);
          if (finSelectedQuoteId === q.id) { finSelectedQuoteId = null; finControls.style.display = "none"; }
          if (invSelectedQuoteId === q.id) { invSelectedQuoteId = null; invActivePanel.style.display = "none"; cancelEditPayment(); }
          persistQuotes();
          renderQuotesTable();
          renderFinanceTable();
          renderFinanceQuoteSelect();
          renderInvoiceQuoteSelect();
          renderInvoicesTable();
          renderClientsTable();
        });

        actionsTd.appendChild(loadBtn);
        actionsTd.appendChild(dupBtn);
        actionsTd.appendChild(invoiceBtn);
        actionsTd.appendChild(shareBtn);
        actionsTd.appendChild(delBtn);

        tbody.appendChild(tr);
      });
  }

  // ===== Financiamiento: lista de planes activos (uno por cotizacion) =====
  function renderFinanceTable() {
    const tbody = document.getElementById("financeTable");
    tbody.innerHTML = "";
    const financed = quotes.filter(
      (q) => q.finance && (parseFloat(q.finance.principal) || 0) > 0 && (parseFloat(q.finance.ratePct) || 0) > 0
    );
    if (financed.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#7c8aa6;">Sin planes de financiamiento todavia. Captura capital, tasa add-on y plazo en una cotizacion y guardala.</td></tr>';
      return;
    }
    financed
      .slice()
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .forEach((q) => {
        const plan = computeAddOnAmortization(q.finance.principal, q.finance.ratePct, q.finance.months);
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${escapeHtml(q.cliente || "")}</td>
          <td>${escapeHtml(q.number || "")}</td>
          <td>${formatMoney(plan.principal)}</td>
          <td>${plan.ratePct}% / ${plan.months} m</td>
          <td>${formatMoney(plan.basePayment)}</td>
          <td>${formatMoney(plan.totalToPay)}</td>
          <td class="actions-cell"></td>
        `;
        const actionsTd = tr.children[6];

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "btn-small";
        editBtn.textContent = "Editar plan";
        editBtn.addEventListener("click", () => {
          finQuoteSelect.value = q.id;
          loadFinanceQuote(q.id);
          finControls.scrollIntoView({ behavior: "smooth", block: "center" });
        });

        const exhibitBtn = document.createElement("button");
        exhibitBtn.type = "button";
        exhibitBtn.className = "btn-small";
        exhibitBtn.textContent = "Ver Exhibit C";
        exhibitBtn.addEventListener("click", () => {
          finQuoteSelect.value = q.id;
          loadFinanceQuote(q.id);
          if (buildFinanceExhibit(q) !== false) {
            previewWrap.scrollIntoView({ behavior: "smooth" });
          }
        });

        actionsTd.appendChild(editBtn);
        actionsTd.appendChild(exhibitBtn);
        tbody.appendChild(tr);
      });
  }

  function loadQuote(id) {
    const q = quotes.find((x) => x.id === id);
    if (!q) return;
    currentQuoteId = q.id;
    fCliente.value = q.cliente || "";
    fContacto.value = q.contacto || "";
    fNumero.value = q.number || "";
    fEntrega.value = q.entrega || "";
    fFecha.value = q.fecha || "";
    fGarantia.value = q.garantia || "1 Año — Tryla";
    loadedDeposito = q.deposito || 0;
    fIdioma.value = q.idioma || "es";
    fIdioma.dispatchEvent(new Event("change"));
    fClientSelect.value = q.clientId || "";
    refreshEstatusField();
    specsEl.value = (q.notas || []).join("\n");
    lineItems = (q.lineItems || []).map((l) => ({ ...l }));
    renderCatalog();
    renderDatalist();
    renderLineItems();
    updateTotals();

    switchTab("quote");
    previewWrap.classList.remove("show");
  }

  function duplicateQuote(id) {
    const q = quotes.find((x) => x.id === id);
    if (!q) return;
    loadQuote(id);
    currentQuoteId = null;
    fNumero.value = nextQuoteNumber();
    fFecha.value = new Date().toISOString().slice(0, 10);
    updateTotals();
  }

  // Movil: la vista previa del documento se reduce al ancho de la pantalla (zoom) en vez de aplastar las tablas
  function fitPreviewDoc() {
    const doc = document.getElementById("previewDoc");
    if (!doc) return;
    if (window.innerWidth <= 600) {
      const DESIGN_W = 660;
      const avail = Math.max(260, previewWrap.clientWidth || (window.innerWidth - 28));
      doc.style.width = DESIGN_W + "px";
      doc.style.maxWidth = "none";
      doc.style.margin = "0";
      doc.style.zoom = String(Math.min(1, avail / DESIGN_W));
    } else {
      doc.style.width = ""; doc.style.maxWidth = ""; doc.style.margin = ""; doc.style.zoom = "";
    }
  }
  window.addEventListener("resize", fitPreviewDoc);
  new MutationObserver(fitPreviewDoc).observe(previewWrap, { attributes: true, attributeFilter: ["class"] });
  fitPreviewDoc();

  // Aviso corto que no interrumpe (para guardados automaticos)
  function quickToast(msg) {
    let t = document.getElementById("quickToast");
    if (!t) {
      t = document.createElement("div");
      t.id = "quickToast";
      t.style.cssText = "position:fixed;left:50%;bottom:" + (window.innerWidth <= 600 ? "calc(76px + env(safe-area-inset-bottom, 0px))" : "28px") + ";transform:translateX(-50%) translateY(12px);background:rgba(6,3,141,.92);color:#fff;padding:9px 16px;border-radius:999px;font:600 13px Barlow,Arial,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.3);opacity:0;transition:opacity .25s ease, transform .25s ease;z-index:99999;pointer-events:none;";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.opacity = "1";
    t.style.transform = "translateX(-50%) translateY(0)";
    clearTimeout(t._h);
    t._h = setTimeout(() => { t.style.opacity = "0"; t.style.transform = "translateX(-50%) translateY(12px)"; }, 2200);
  }
  // El aviso nunca debe salir en un PDF/impresion: se oculta al abrir el dialogo de imprimir
  window.addEventListener("beforeprint", () => {
    const t = document.getElementById("quickToast");
    if (t) { clearTimeout(t._h); t.style.display = "none"; t.style.opacity = "0"; }
  });
  window.addEventListener("afterprint", () => {
    const t = document.getElementById("quickToast");
    if (t) t.style.display = "";
  });

  // Guarda la cotizacion actual. silent=true: sin alert (al generar el PDF o la vista previa)
  function saveCurrentQuote(silent) {
    // Nada que guardar si esta vacia
    if (silent && !fCliente.value.trim() && !lineItems.length) return null;
    const { subtotal, deposito, saldo } = updateTotals();
    const client = findOrCreateClient(fCliente.value.trim(), fContacto.value.trim(), fEntrega.value.trim(), fEstatus.value);

    // Preserva financiamiento y pagos existentes (se editan en sus propias pestañas)
    const existing = quotes.find((x) => x.id === currentQuoteId);

    const quoteData = {
      id: currentQuoteId || "q" + Date.now(),
      number: fNumero.value.trim(),
      clientId: client ? client.id : (fClientSelect.value || null),
      cliente: fCliente.value.trim(),
      contacto: fContacto.value.trim(),
      entrega: fEntrega.value.trim(),
      fecha: fFecha.value,
      garantia: fGarantia.value,
      idioma: fIdioma.value,
      deposito,
      lineItems: lineItems.map((l) => ({ ...l })),
      notas: specsEl.value.split("\n").map((s) => s.trim()).filter((s) => s !== ""),
      finance: existing && existing.finance ? existing.finance : null,
      payments: existing && existing.payments ? existing.payments : [],
      invoiceCreated: existing ? !!existing.invoiceCreated : false,
      invoiceCreatedAt: existing ? existing.invoiceCreatedAt : null,
      sharedQuoteId: existing ? existing.sharedQuoteId || null : null,
      status: "Borrador",
      updatedAt: Date.now(),
    };

    const existingIdx = quotes.findIndex((x) => x.id === quoteData.id);
    if (existingIdx >= 0) {
      quoteData.status = quotes[existingIdx].status;
      quotes[existingIdx] = quoteData;
      logActivity(`Actualizo la cotizacion ${quoteData.number || ""} (${quoteData.cliente || ""})`);
    } else {
      quotes.push(quoteData);
      logActivity(`Creo la cotizacion ${quoteData.number || ""} (${quoteData.cliente || ""})`);
    }
    currentQuoteId = quoteData.id;
    persistQuotes();
    renderQuotesTable();
    renderFinanceTable();
    renderFinanceQuoteSelect();
    renderInvoiceQuoteSelect();
    renderInvoicesTable();
    renderClientSelect();
    renderClientsTable();
    refreshEstatusField();
    if (silent) quickToast("Cotizacion guardada");
    else alert("Cotizacion guardada.");
    return quoteData;
  }
  document.getElementById("btnSave").addEventListener("click", () => saveCurrentQuote(false));

  // ===== Traducciones del documento =====
  const I18N = {
    es: {
      locale: "es-MX",
      title: "COTIZACION DE VENTA",
      preparedBy: "PREPARADO POR",
      company: "EMPRESA",
      companyName: "Tryla",
      companyAddress: "1111 Ellenwood St, Dallas, TX 75217",
      date: "FECHA",
      quoteNo: "NO. DE COTIZACION",
      clientInfo: "Informacion del cliente",
      client: "CLIENTE",
      contact: "CONTACTO",
      deliverTo: "ENTREGA EN",
      warranty: "GARANTIA",
      components: "Componentes de la cotizacion",
      qty: "CANT",
      description: "DESCRIPCION",
      unitPrice: "PRECIO UNIT.",
      total: "TOTAL",
      noComponents: "Sin componentes agregados",
      notesTitle: "Notas y especificaciones adicionales",
      priceSummary: "Resumen de precio",
      subtotal: "Subtotal",
      termsTitle: "Terminos y notas",
      warrantyNoteTitle: "Garantia",
      warrantyNoteText: "Este trailer incluye la garantia indicada arriba, gestionada a traves de Tryla, cubriendo defectos de fabricacion. La garantia no cubre mal uso, danos accidentales ni desgaste normal.",
      paymentScheduleTitle: "Calendario de pagos",
      paymentScheduleText: "La forma de pago se acuerda directamente entre Tryla y el cliente antes de iniciar la construccion. El pago completo debe realizarse antes de la entrega.",
      constructionTitle: "Construccion y entrega",
      constructionText: (dest) => `La entrega estimada es en ${dest} una vez completada la construccion y liquidado el pago.`,
      destinationFallback: "el destino acordado",
      signaturesTitle: "Aceptacion y firmas",
      signaturesText: "Al firmar a continuacion, ambas partes aceptan los terminos descritos en esta cotizacion.",
      sellerSig: "Marcelo Ramos Schiaffino — Tryla",
      clientSig: "Cliente",
      clientSigFallback: "Cliente",
      financingTitle: "Financiamiento interno — Tabla de amortizacion",
      financingDocTitle: "TABLA DE AMORTIZACION",
      finExhibitLabel: "Exhibit C — Financiamiento a",
      finDebtor: "DEUDOR",
      finPrincipalLabel: "CAPITAL FINANCIADO",
      finRateTerm: "TASA ADD-ON / PLAZO",
      finInterestLabel: "INTERES TOTAL",
      finTotalLabel: "TOTAL A PAGAR",
      finTableMonth: "MES",
      finTablePayment: "PAGO",
      finTableCapital: "CAPITAL",
      finTableInterest: "INTERES",
      finTableBalance: "SALDO RESTANTE",
      finMonthsShort: "meses",
      finAdjustLabel: "ajuste redondeo",
      finAdjustTitle: "Ajuste por redondeo",
      finAdjustText: (month, amt) => `El pago del mes ${month} se ajusta en ${amt} para saldar el capital exactamente en cero, por el redondeo acumulado de los pagos mensuales.`,
      finConfidential: "Documento privado y confidencial",
      finPageLabel: (name) => `Pagina 1 de 1 — Tabla de Amortizacion (${escapeHtml(name || "Cliente")})`,
      invoiceDocTitle: "ESTADO DE CUENTA / INVOICE",
      invLabelFor: "Cuenta de",
      invDate: "FECHA",
      invQuoteNo: "NO. DE COTIZACION",
      invClient: "CLIENTE",
      invContact: "CONTACTO",
      invPaymentsTitle: "Pagos recibidos",
      invColDate: "FECHA",
      invColConcept: "CONCEPTO",
      invColAmount: "MONTO",
      invSummaryTitle: "Resumen",
      invTotalSale: "Total de la venta",
      invTotalPaid: "Total pagado",
      invBalance: "SALDO RESTANTE",
      invNoPayments: "Sin pagos registrados",
      invPageLabel: (name) => `Estado de cuenta — ${escapeHtml(name || "Cliente")}`,
    },
    en: {
      locale: "en-US",
      title: "SALES QUOTE",
      preparedBy: "PREPARED BY",
      company: "COMPANY",
      companyName: "Tryla",
      companyAddress: "1111 Ellenwood St, Dallas, TX 75217",
      date: "DATE",
      quoteNo: "QUOTE NO.",
      clientInfo: "Customer information",
      client: "CUSTOMER",
      contact: "CONTACT",
      deliverTo: "DELIVERY TO",
      warranty: "WARRANTY",
      components: "Quote components",
      qty: "QTY",
      description: "DESCRIPTION",
      unitPrice: "UNIT PRICE",
      total: "TOTAL",
      noComponents: "No components added",
      notesTitle: "Additional notes and specifications",
      priceSummary: "Price summary",
      subtotal: "Subtotal",
      termsTitle: "Terms and notes",
      warrantyNoteTitle: "Warranty",
      warrantyNoteText: "This trailer includes the warranty indicated above, handled through Tryla, covering manufacturing defects. The warranty does not cover misuse, accidental damage or normal wear and tear.",
      paymentScheduleTitle: "Payment schedule",
      paymentScheduleText: "Payment terms are agreed directly between Tryla and the customer before construction begins. Full payment must be made before delivery.",
      constructionTitle: "Construction and delivery",
      constructionText: (dest) => `Estimated delivery is in ${dest} once construction is complete and payment is settled.`,
      destinationFallback: "the agreed destination",
      signaturesTitle: "Acceptance and signatures",
      signaturesText: "By signing below, both parties accept the terms described in this quote.",
      sellerSig: "Marcelo Ramos Schiaffino — Tryla",
      clientSig: "Customer",
      clientSigFallback: "Customer",
      financingTitle: "In-house financing — Amortization schedule",
      financingDocTitle: "AMORTIZATION SCHEDULE",
      finExhibitLabel: "Exhibit C — Financing for",
      finDebtor: "BORROWER",
      finPrincipalLabel: "FINANCED PRINCIPAL",
      finRateTerm: "ADD-ON RATE / TERM",
      finInterestLabel: "TOTAL INTEREST",
      finTotalLabel: "TOTAL TO PAY",
      finTableMonth: "MONTH",
      finTablePayment: "PAYMENT",
      finTableCapital: "PRINCIPAL",
      finTableInterest: "INTEREST",
      finTableBalance: "REMAINING BALANCE",
      finMonthsShort: "months",
      finAdjustLabel: "rounding adjustment",
      finAdjustTitle: "Rounding adjustment",
      finAdjustText: (month, amt) => `The month ${month} payment is adjusted by ${amt} to settle the principal at exactly zero, due to accumulated rounding in the monthly payments.`,
      finConfidential: "Private and confidential document",
      finPageLabel: (name) => `Page 1 of 1 — Amortization Schedule (${escapeHtml(name || "Customer")})`,
      invoiceDocTitle: "STATEMENT / INVOICE",
      invLabelFor: "Account for",
      invDate: "DATE",
      invQuoteNo: "QUOTE NO.",
      invClient: "CUSTOMER",
      invContact: "CONTACT",
      invPaymentsTitle: "Payments received",
      invColDate: "DATE",
      invColConcept: "CONCEPT",
      invColAmount: "AMOUNT",
      invSummaryTitle: "Summary",
      invTotalSale: "Total sale",
      invTotalPaid: "Total paid",
      invBalance: "REMAINING BALANCE",
      invNoPayments: "No payments recorded",
      invPageLabel: (name) => `Statement — ${escapeHtml(name || "Customer")}`,
    },
  };

  // ===== Bloque de financiamiento interno (Exhibit C) para el documento =====
  function financeExhibitBody(t, plan, clienteName, opts) {
    if (!plan) return "";
    opts = opts || {};
    const rateTermText = `${plan.ratePct}% / ${plan.months} ${t.finMonthsShort}`;

    const rows = plan.schedule
      .map(
        (row) => `
        <tr>
          <td>${row.n}${row.adjusted ? ` <span style="color:#7c8aa6; font-size:10.5px;">(${t.finAdjustLabel})</span>` : ""}</td>
          <td class="num">${formatMoney(row.pago)}</td>
          <td class="num">${formatMoney(row.capital)}</td>
          <td class="num">${formatMoney(row.interes)}</td>
          <td class="num">${formatMoney(row.balance)}</td>
        </tr>`
      )
      .join("");

    const adjustNote =
      Math.abs(plan.lastAdjust) >= 0.01
        ? `<div class="doc-note"><b>${t.finAdjustTitle}</b>${t.finAdjustText(plan.months, formatMoney(Math.abs(plan.lastAdjust)))}</div>`
        : "";

    return `
      ${opts.hideTitle ? "" : `<div class="doc-section">${t.financingTitle}</div>`}
      <table class="doc-client">
        <tr><td class="label">${t.finDebtor}</td><td>${escapeHtml(clienteName || "-")}</td></tr>
        <tr><td class="label">${t.finPrincipalLabel}</td><td>${formatMoney(plan.principal)}</td></tr>
        <tr><td class="label">${t.finRateTerm}</td><td>${rateTermText}</td></tr>
        <tr><td class="label">${t.finInterestLabel}</td><td>${formatMoney(plan.totalInterest)}</td></tr>
        <tr><td class="label">${t.finTotalLabel}</td><td>${formatMoney(plan.totalToPay)}</td></tr>
      </table>
      <table class="doc-product" style="margin-top:10px;">
        <tr><th>${t.finTableMonth}</th><th class="num">${t.finTablePayment}</th><th class="num">${t.finTableCapital}</th><th class="num">${t.finTableInterest}</th><th class="num">${t.finTableBalance}</th></tr>
        ${rows}
        <tr style="font-weight:800; background:var(--light);">
          <td>${t.total}</td>
          <td class="num">${formatMoney(plan.totalToPay)}</td>
          <td class="num">${formatMoney(plan.principal)}</td>
          <td class="num">${formatMoney(plan.totalInterest)}</td>
          <td class="num"></td>
        </tr>
      </table>
      ${adjustNote}
    `;
  }

  // Nombre sugerido al guardar como PDF = titulo de la pagina durante la impresion.
  // Formato: "<Tipo> - <Cliente>" (ej. "Quote - Alexis"), igual que el nombre en el CRM.
  let currentDocTitle = "";
  function docTitleFor(kind, cliente) {
    // caracteres no validos en nombres de archivo -> "-"
    const name = String(cliente || "").replace(/[\\/:*?"<>|]+/g, "-").trim();
    return name ? `${kind} - ${name}` : kind;
  }
  function printWithTitle(title) {
    const original = document.title;
    if (title) document.title = title;
    const restore = () => {
      document.title = original;
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
    setTimeout(restore, 1500);
  }

  function buildFinanceExhibit(q) {
    if (!currentFinancePlan) {
      alert("Captura capital, tasa add-on y plazo (mayores a cero) para calcular el plan de financiamiento antes de generar el Exhibit C.");
      return false;
    }
    const cliente = q ? q.cliente : (finSelectedQuote() ? finSelectedQuote().cliente : "");
    const t = I18N[(q && q.idioma) || "es"] || I18N.es;
    previewDoc.innerHTML = `
      <div class="doc-header">
        <img src="../assets/tryla_logo.png" alt="Tryla">
        <h1>TRYLA<span style="font-size:0.4em;vertical-align:super;">&reg;</span></h1>
      </div>
      <div style="text-align:center; font-size:11px; letter-spacing:1.5px; color:#5b6b8c; margin:-4px 0 10px;">
        MARCELO RAMOS SCHIAFFINO — DBA TRYLA<br>Dallas County, Texas
      </div>
      <div class="doc-title">${t.financingDocTitle}</div>
      <div style="text-align:center; font-size:12px; color:var(--blue); font-weight:700; margin-bottom:18px;">
        ${t.finExhibitLabel} ${escapeHtml(cliente || "-")}
      </div>
      ${financeExhibitBody(t, currentFinancePlan, cliente, { hideTitle: true })}
      <div class="doc-footer">
        <b>Tryla</b> &middot; ${t.companyAddress} &middot; ${t.finConfidential} &middot; ${t.finPageLabel(cliente)}
      </div>
    `;
    currentDocTitle = docTitleFor("Exhibit C", cliente);
    previewWrap.classList.add("show");
    return true;
  }

  finExhibitBtn.addEventListener("click", () => {
    const q = finSelectedQuote();
    if (!q) {
      alert("Selecciona una cotizacion primero.");
      return;
    }
    if (buildFinanceExhibit(q) !== false) {
      previewWrap.scrollIntoView({ behavior: "smooth" });
    }
  });

  // ===== Generar invoice / estado de cuenta =====
  // q = objeto cotizacion. Lee todo del objeto (no del formulario del Cotizador).
  // HTML del documento invoice (se usa en la vista previa de Invoices y en el visor del Pipeline)
  function invoiceDocHtml(q) {
    const t = I18N[q.idioma] || I18N.es;
    const totals = quoteTotals(q);
    const subtotal = totals.subtotal;
    const deposito = totals.deposito;
    const qPayments = q.payments || [];
    const pagadoAbonos = qPayments.reduce((s, p) => s + (parseFloat(p.monto) || 0), 0);
    const totalPagado = deposito + pagadoAbonos;
    const saldo = subtotal - totalPagado;

    const fechaHoy = new Date().toLocaleDateString(t.locale, { year: "numeric", month: "long", day: "numeric" });

    // Filas: cada abono registrado (el deposito historico, si lo hay, no se
    // desglosa como linea; solo se descuenta del saldo final).
    const rows = [];
    qPayments.forEach((p) => {
      rows.push(`
        <tr>
          <td>${escapeHtml(p.fecha || "")}</td>
          <td>${escapeHtml(p.concepto || "")}</td>
          <td class="num">${formatMoney(parseFloat(p.monto) || 0)}</td>
        </tr>`);
    });
    const rowsHtml = rows.length
      ? rows.join("")
      : `<tr><td colspan="3" style="text-align:center; color:#7c8aa6;">${t.invNoPayments}</td></tr>`;

    // Lo que incluye la cotizacion (mismos componentes que la cotizacion, con precio)
    const productRows = buildProductRows(true, q.lineItems || []);
    const includesSection = productRows
      ? `
      <div class="doc-section">${t.components}</div>
      <table class="doc-product">
        <tr><th>${t.qty}</th><th>${t.description}</th><th class="num">${t.unitPrice}</th><th class="num">${t.total}</th></tr>
        ${productRows}
      </table>`
      : "";

    // Notas / especificaciones sin precio (si hay)
    const specLines = (q.notas || [])
      .map((s) => (s || "").trim())
      .filter((s) => s !== "")
      .map((s) => `<li>${escapeHtml(s)}</li>`)
      .join("");
    const notesSection = specLines
      ? `<div class="doc-section">${t.notesTitle}</div><ul class="doc-list">${specLines}</ul>`
      : "";

    return `
      <div class="doc-header">
        <img src="../assets/tryla_logo.png" alt="Tryla">
        <h1>TRYLA<span style="font-size:0.4em;vertical-align:super;">&reg;</span></h1>
      </div>
      <div class="doc-title">${t.invoiceDocTitle}</div>
      <div style="text-align:center; font-size:12px; color:var(--blue); font-weight:700; margin-bottom:18px;">
        ${t.invLabelFor} ${escapeHtml(q.cliente || "-")}
      </div>

      <div class="doc-meta">
        <div>
          <div class="label">${t.invClient}</div>
          <div class="value">${escapeHtml(q.cliente || "-")}</div>
          <div class="label" style="margin-top:6px;">${t.invContact}</div>
          <div class="value">${escapeHtml(q.contacto || "-")}</div>
        </div>
        <div style="text-align:right;">
          <div class="label">${t.invDate}</div>
          <div class="value">${escapeHtml(fechaHoy)}</div>
          <div class="label" style="margin-top:6px;">${t.invQuoteNo}</div>
          <div class="value">${escapeHtml(q.number || "-")}</div>
        </div>
      </div>

      ${includesSection}
      ${notesSection}

      <div class="doc-section">${t.invPaymentsTitle}</div>
      <table class="doc-product">
        <tr><th>${t.invColDate}</th><th>${t.invColConcept}</th><th class="num">${t.invColAmount}</th></tr>
        ${rowsHtml}
      </table>

      <div class="doc-section">${t.invSummaryTitle}</div>
      <table class="doc-pricing">
        <tr><td class="label">${t.invTotalSale}</td><td style="width:150px;">${formatMoney(subtotal)}</td></tr>
        <tr><td class="label">${t.invTotalPaid}</td><td>- ${formatMoney(totalPagado)}</td></tr>
        <tr class="total"><td class="label">${t.invBalance}</td><td>${formatMoney(saldo)}</td></tr>
      </table>

      <div class="doc-footer">
        <b>Tryla</b> &middot; ${t.companyAddress} &middot; ${t.finConfidential} &middot; ${t.invPageLabel(q.cliente)}
      </div>
    `;
  }

  function buildInvoice(q) {
    if (!q) return false;
    previewDoc.innerHTML = invoiceDocHtml(q);
    currentDocTitle = docTitleFor("Invoice", q.cliente);
    previewWrap.classList.add("show");
    return true;
  }

  payInvoiceBtn.addEventListener("click", () => {
    const q = invSelectedQuote();
    if (!q) {
      alert("Selecciona una cotizacion primero.");
      return;
    }
    buildInvoice(q);
    previewWrap.scrollIntoView({ behavior: "smooth" });
  });

  // ===== Generar documento de cotizacion =====
  // Arma las filas del producto agrupando la unidad base con sus incluidos ($0).
  // showPrice=false oculta las columnas de precio (para el invoice, que solo lista lo incluido).
  function buildProductRows(showPrice, items) {
    const src = items || lineItems;
    const filtered = src.filter((l) => (l.desc || "").trim() !== "");
    const rows = [];
    let i = 0;
    while (i < filtered.length) {
      const l = filtered[i];
      const descLower = l.desc.toLowerCase();
      const qty = parseFloat(l.qty) || 1;
      const unitPrice = parseFloat(l.price) || 0;
      const priceCells = showPrice
        ? `<td class="num">${formatMoney(unitPrice)}</td><td class="num">${formatMoney(unitPrice * qty)}</td>`
        : "";
      if (descLower.includes("unidad base") || descLower.includes("base unit")) {
        const included = [];
        let j = i + 1;
        while (j < filtered.length && (parseFloat(filtered[j].price) || 0) === 0) {
          included.push(filtered[j].desc);
          j++;
        }
        const subList = included.length
          ? `<div class="inc-list">${included.map((d) => escapeHtml(d)).join(" &middot; ")}</div>`
          : "";
        rows.push(`
        <tr>
          <td>${qty}</td>
          <td>${escapeHtml(l.desc)}${subList}</td>
          ${priceCells}
        </tr>`);
        i = j;
      } else {
        rows.push(`
        <tr>
          <td>${qty}</td>
          <td>${escapeHtml(l.desc)}</td>
          ${priceCells}
        </tr>`);
        i++;
      }
    }
    return rows.join("");
  }

  // Documento de cotizacion (HTML) a partir de datos, sin depender del formulario.
  function quoteDocHtml(d) {
    const subtotal = d.subtotal;
    const t = I18N[d.idioma] || I18N.es;

    const fechaVal = d.fecha
      ? new Date(d.fecha + "T00:00:00").toLocaleDateString(t.locale, { year: "numeric", month: "long", day: "numeric" })
      : "";

    const rowsHtml = buildProductRows(true, d.lineItems);

    const specLines = (d.notas || [])
      .map((s) => String(s).trim())
      .filter((s) => s !== "")
      .map((s) => `<li>${escapeHtml(s)}</li>`)
      .join("");

    return `
      <div class="doc-header">
        <img src="../assets/tryla_logo.png" alt="Tryla">
        <h1>TRYLA<span style="font-size:0.4em;vertical-align:super;">&reg;</span></h1>
      </div>
      <div class="doc-title">${t.title}</div>

      <div class="doc-meta">
        <div>
          <div class="label">${t.preparedBy}</div>
          <div class="value">Marcelo Ramos Schiaffino</div>
          <div class="label" style="margin-top:6px;">${t.company}</div>
          <div class="value">${t.companyName}</div>
          <div style="font-size:11px; color:#5b6b8c; margin-top:2px;">${t.companyAddress}</div>
        </div>
        <div style="text-align:right;">
          <div class="label">${t.date}</div>
          <div class="value">${escapeHtml(fechaVal)}</div>
          <div class="label" style="margin-top:6px;">${t.quoteNo}</div>
          <div class="value">${escapeHtml(d.number)}</div>
        </div>
      </div>

      <div class="doc-section">${t.clientInfo}</div>
      <table class="doc-client doc-client2">
        <tr><td class="label">${t.client}</td><td>${escapeHtml(d.cliente)}</td><td class="label">${t.contact}</td><td>${escapeHtml(d.contacto)}</td></tr>
        <tr><td class="label">${t.deliverTo}</td><td>${escapeHtml(d.entrega)}</td><td class="label">${t.warranty}</td><td>${escapeHtml(d.garantia)}</td></tr>
      </table>

      <div class="doc-section">${t.components}</div>
      <table class="doc-product">
        <tr><th>${t.qty}</th><th>${t.description}</th><th class="num">${t.unitPrice}</th><th class="num">${t.total}</th></tr>
        ${rowsHtml || `<tr><td colspan="4" style="text-align:center; color:#7c8aa6;">${t.noComponents}</td></tr>`}
      </table>

      ${specLines ? `
      <div class="doc-section">${t.notesTitle}</div>
      <ul class="doc-list">${specLines}</ul>
      ` : ""}

      <div class="doc-section">${t.priceSummary}</div>
      <table class="doc-pricing">
        <tr class="total"><td class="label">${t.total}</td><td style="width:140px;">${formatMoney(subtotal)}</td></tr>
      </table>

      ${finIncluirPdf.checked && currentFinancePlan ? financeExhibitBody(t, currentFinancePlan, d.cliente) : ""}

      <div class="doc-section">${t.termsTitle}</div>
      <div class="doc-note">
        <b>${t.warrantyNoteTitle}</b>
        ${t.warrantyNoteText}
      </div>
      <div class="doc-note">
        <b>${t.paymentScheduleTitle}</b>
        ${t.paymentScheduleText}
      </div>
      <div class="doc-note">
        <b>${t.constructionTitle}</b>
        ${t.constructionText(escapeHtml(d.entrega || t.destinationFallback))}
      </div>

      <div class="doc-section">${t.signaturesTitle}</div>
      <p style="font-size:12.5px; color:#5b6b8c;">${t.signaturesText}</p>
      <div class="doc-signatures">
        <div class="doc-sig">${t.sellerSig}</div>
        <div class="doc-sig">${escapeHtml(d.cliente || t.clientSigFallback)} — ${t.clientSig}</div>
      </div>

      <div class="doc-footer">
        <b>Tryla</b> &middot; 1111 Ellenwood St, Dallas, TX 75217 &middot; marcelo.ramos@thetryla.com<br>
        <span class="doc-footer-phone">Marcelo Ramos Schiaffino &middot; <b>+1 (645) 235-3186</b></span>
      </div>
    `;

  }

  function buildPreview() {
    const { subtotal } = updateTotals();
    previewDoc.innerHTML = quoteDocHtml({
      idioma: fIdioma.value,
      fecha: fFecha.value,
      number: fNumero.value,
      cliente: fCliente.value,
      contacto: fContacto.value,
      entrega: fEntrega.value,
      garantia: fGarantia.value,
      lineItems,
      notas: specsEl.value.split("\n"),
      subtotal,
    });
    currentDocTitle = docTitleFor("Quote", fCliente.value);
    previewWrap.classList.add("show");
  }


  // ===== Compartir cotizacion por link publico (thetryla.com/?quote=<id>) =====
  async function shareQuote(id) {
    const q = quotes.find((x) => x.id === id);
    if (!q) return;
    if (!window.SharedQuotes || !window.SharedQuotes.ready) {
      alert("Compartir requiere estar conectado a la nube (Supabase).");
      return;
    }
    loadQuote(id);
    buildPreview();
    const html = previewDoc.innerHTML.replace(
      'src="../assets/tryla_logo.png"',
      'src="https://thetryla.app/assets/tryla_logo.png"'
    );
    try {
      const shareId = await window.SharedQuotes.save(html, q.cliente, q.number, q.sharedQuoteId);
      q.sharedQuoteId = shareId;
      persistQuotes();
      renderQuotesTable();
      const link = `https://thetryla.com/?quote=${shareId}`;
      try {
        await navigator.clipboard.writeText(link);
        alert("Link copiado al portapapeles:\n" + link);
      } catch (e) {
        prompt("Copia este link para compartir:", link);
      }
    } catch (e) {
      alert("No se pudo compartir la cotizacion: " + (e.message || e));
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  document.getElementById("btnPreview").addEventListener("click", () => {
    saveCurrentQuote(true);
    buildPreview();
    previewWrap.scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("btnPrint").addEventListener("click", () => {
    saveCurrentQuote(true);
    buildPreview();
    printWithTitle(currentDocTitle);
  });

  // Boton generico en el panel de documento compartido: imprime/descarga lo
  // que este actualmente mostrado (cotizacion, invoice/estado de cuenta o
  // Exhibit C), sin importar desde que pestana se genero.
  document.getElementById("btnPrintDoc").addEventListener("click", () => {
    printWithTitle(currentDocTitle);
  });

  document.getElementById("btnReset").addEventListener("click", () => {
    if (!confirm("Esto borrara los datos de la cotizacion actual (no afecta el catalogo, clientes ni cotizaciones guardadas). Continuar?")) return;
    lineItems = [];
    currentQuoteId = null;
    renderLineItems();
    fCliente.value = "";
    fContacto.value = "";
    fNumero.value = nextQuoteNumber();
    fEntrega.value = "";
    fFecha.value = new Date().toISOString().slice(0, 10);
    loadedDeposito = 0;
    fIdioma.value = "es";
    fIdioma.dispatchEvent(new Event("change"));
    fClientSelect.value = "";
    fEstatus.value = "Warm";
    refreshEstatusField();
    specsEl.value = "";
    sizePresetEl.value = "";
    renderCatalog();
    renderDatalist();
    previewWrap.classList.remove("show");
    updateTotals();
  });

  // ===== Tabs =====
  function switchTab(name) {
    // El documento (cotizacion / invoice) solo se ve en la pestana donde se genero
    const prevPanel = document.querySelector(".tab-panel.active");
    if (prevPanel && prevPanel.id !== `tab-${name}` && previewWrap) previewWrap.classList.remove("show");
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      const isActive = btn.dataset.tab === name;
      btn.classList.toggle("active", isActive);
      // En el tab bar movil (scroll horizontal) deja la pestana activa visible,
      // centrada si se puede, sin mover la pagina verticalmente.
      if (isActive) btn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-${name}`);
    });

    // Tab bar inferior tipo app (movil): resalta el item si es uno de los
    // principales, o el boton "Mas" si la seccion vive dentro de esa hoja.
    const BOTTOM_NAV_PRIMARY = ["quote", "pipeline", "tasks", "clients"];
    document.querySelectorAll(".bn-item[data-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === name);
    });
    const bnMoreBtn = document.getElementById("bnMoreBtn");
    if (bnMoreBtn) bnMoreBtn.classList.toggle("active", !BOTTOM_NAV_PRIMARY.includes(name));
    document.querySelectorAll(".bn-sheet-item[data-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === name);
    });

    if (name === "dashboard") renderDashboard();
    if (name === "report" && window.TrylaWeeklyReport) window.TrylaWeeklyReport.render();
    if (name === "mypanel" && window.TrylaMyPanel) window.TrylaMyPanel.render();
    if (name === "pipeline") renderPipeline();
    else document.body.classList.remove("pl-fit");
    if (name === "tasks") renderTasksTab();
    if (name === "intel") {
      requestAnimationFrame(() => {
        if (window.TrylaLocationIntel) window.TrylaLocationIntel.invalidateMap(document.getElementById("liMap"));
      });
    }
  }

  // API minima para que otros modulos (Blueprint) agreguen lineas al cotizador
  // Datos del CRM para el Reporte semanal (solo lectura)
  window.TrylaCRM = {
    data: function () { return { clients: clients, quotes: quotes, activityLog: activityLog }; },
    value: clientPipelineValue,
    totals: quoteTotals,
    isInvoice: isInvoice,
    syncSet: function (k, v) { syncSet(k, v); },
    // Muestra un documento HTML ya armado en el visor compartido (para imprimir / guardar como PDF)
    showDocument: function (html, title) {
      previewDoc.innerHTML = html;
      currentDocTitle = title || "Documento";
      previewWrap.classList.add("show");
      previewWrap.scrollIntoView({ behavior: "smooth" });
    },
    // Para "Mi Panel": tareas abiertas del CRM y leads calientes sin tocar (mismas reglas que los Avisos)
    tasks: function () {
      return allOpenTasks().map(function (it) { return { clientId: it.client.id, client: it.client.name, id: it.task.id, text: it.task.text, dueAt: it.task.dueAt || "" }; });
    },
    hotUntouched: function () {
      const out = [];
      clients.forEach(function (c) {
        if (c.status !== "HOT") return;
        const d = daysInactive(c);
        if (d !== null && d >= 3) out.push({ id: c.id, name: c.name, days: d });
      });
      return out.sort(function (a, b) { return b.days - a.days; });
    },
    toggleTask: function (clientId, taskId) {
      const c = clients.find(function (x) { return x.id === clientId; });
      if (!c) return;
      toggleTask(c, taskId);
      renderPipeline();
      renderTasksTab();
      if (window.refreshTaskReminders) window.refreshTaskReminders();
    },
    openClient: function (clientId) {
      const c = clients.find(function (x) { return x.id === clientId; });
      if (c) openLeadDrawer(c);
    },
  };

  window.TrylaQuote = {
    addLineItem: addLineItem,
    switchTab: switchTab,
    getLineItems: function () { return lineItems.map((l) => ({ desc: l.desc, price: l.price, qty: l.qty })); },
    getMeta: function () { const n = document.getElementById("fNumero"); return { cliente: fCliente ? fCliente.value.trim() : "", numero: n ? n.value.trim() : "", id: currentQuoteId || null }; },
    setClient: function (name) {
      if (fCliente && name && !fCliente.value.trim()) {
        fCliente.value = name;
        fCliente.dispatchEvent(new Event("input", { bubbles: true }));
      }
    },
  };

  // ===== Resumen / dashboard =====
  function computeStageReports() {
    const funnelCounts = {};
    const stageDurations = {};
    FUNNEL_STAGES.forEach((s) => {
      funnelCounts[s] = 0;
      stageDurations[s] = [];
    });

    const funnelClients = clients.filter((c) => c.status !== "Trash");
    funnelClients.forEach((c) => {
      const hist = c.stageHistory && c.stageHistory.length
        ? c.stageHistory
        : [{ stage: c.status, at: c.createdAt || Date.now() }];
      const reached = new Set(hist.map((h) => h.stage));
      reached.add(c.status);
      reached.forEach((s) => {
        if (funnelCounts[s] !== undefined) funnelCounts[s]++;
      });
      for (let i = 0; i < hist.length; i++) {
        const entry = hist[i];
        const next = hist[i + 1];
        const endAt = next ? next.at : Date.now();
        const dur = endAt - entry.at;
        if (dur >= 0 && stageDurations[entry.stage]) stageDurations[entry.stage].push(dur);
      }
    });

    const totalClients = funnelClients.length || 1;
    const funnel = FUNNEL_STAGES.map((s) => ({
      stage: s,
      count: funnelCounts[s],
      pct: Math.round((funnelCounts[s] / totalClients) * 100),
    }));

    const avgTime = FUNNEL_STAGES.map((s) => {
      const arr = stageDurations[s];
      const avgMs = arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
      return { stage: s, avgDays: arr.length ? Math.round((avgMs / 86400000) * 10) / 10 : 0, n: arr.length };
    });

    const bySourceMap = {};
    clients.forEach((c) => {
      const src = c.fuente && c.fuente.trim() ? c.fuente.trim() : "Sin fuente";
      bySourceMap[src] = (bySourceMap[src] || 0) + 1;
    });
    const bySource = Object.entries(bySourceMap)
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count);

    return { funnel, avgTime, bySource };
  }

  function renderDashboard() {
    const nonInvoiced = quotes.filter((q) => !isInvoice(q));
    const invoiced = quotes.filter(isInvoice);

    const pipeline = nonInvoiced.reduce((s, q) => s + quoteTotals(q).subtotal, 0);
    const facturado = invoiced.reduce((s, q) => s + quoteTotals(q).subtotal, 0);
    const balances = invoiced.map((q) => {
      const t = quoteTotals(q);
      const pagosSum = (q.payments || []).reduce((ss, p) => ss + (parseFloat(p.monto) || 0), 0);
      const pagado = t.deposito + pagosSum;
      return { q, subtotal: t.subtotal, pagado, saldo: t.subtotal - pagado };
    });
    const cobrado = balances.reduce((s, b) => s + b.pagado, 0);
    const pendiente = facturado - cobrado;

    document.getElementById("dashPipeline").textContent = formatMoney(pipeline);
    document.getElementById("dashFacturado").textContent = formatMoney(facturado);
    document.getElementById("dashCobrado").textContent = formatMoney(cobrado);
    document.getElementById("dashPendiente").textContent = formatMoney(pendiente);

    const statusOrder = PIPELINE_STAGES;
    const counts = {};
    statusOrder.forEach((s) => (counts[s] = 0));
    clients.forEach((c) => {
      counts[c.status] = (counts[c.status] || 0) + 1;
    });
    document.getElementById("dashClientStatus").innerHTML = statusOrder
      .map((s) => `<div class="dash-card"><div class="n">${counts[s] || 0}</div><div class="l">${escapeHtml(s)}</div></div>`)
      .join("");

    const { funnel, avgTime, bySource } = computeStageReports();
    const dashFunnelEl = document.getElementById("dashFunnel");
    if (dashFunnelEl) {
      // Embudo de verdad: cada etapa es un trapecio centrado que se angosta hacia la siguiente
      const n = funnel.length;
      const lerp = (a2, b2, t) => Math.round(a2 + (b2 - a2) * t);
      dashFunnelEl.className = "funnel-v";
      dashFunnelEl.innerHTML = funnel
        .map(({ stage, count, pct }, i) => {
          const w = Math.max(7, pct);
          const nextPct = i < n - 1 ? Math.max(5, funnel[i + 1].pct) : Math.max(4, w * 0.65);
          const bottom = Math.min(w, nextPct);
          const inset = ((w - bottom) / 2 / w) * 100;
          const t = n > 1 ? i / (n - 1) : 0;
          const col = `rgb(${lerp(110, 6, t)},${lerp(104, 3, t)},${lerp(255, 141, t)})`;
          return `
        <div class="fv-row">
          <div class="fv-label">${escapeHtml(stage)}</div>
          <div class="fv-wrap"><div class="fv-shape" style="--i:${i}; width:${w}%; background:${col}; clip-path:polygon(0 0,100% 0,${(100 - inset).toFixed(1)}% 100%,${inset.toFixed(1)}% 100%);"></div></div>
          <div class="fv-pct"><b>${pct}%</b> (${count})</div>
        </div>`;
        })
        .join("");
    }
    const dashAvgTimeEl = document.getElementById("dashAvgTime");
    if (dashAvgTimeEl) {
      dashAvgTimeEl.innerHTML = avgTime
        .map(
          ({ stage, avgDays, n }) => `
        <tr>
          <td>${escapeHtml(stage)}</td>
          <td>${n ? avgDays + " dias" : "-"}</td>
          <td>${n}</td>
        </tr>`
        )
        .join("");
    }
    const dashBySourceEl = document.getElementById("dashBySource");
    if (dashBySourceEl) {
      const totalLeads = clients.length || 1;
      dashBySourceEl.innerHTML = bySource.length
        ? bySource
            .map(
              ({ source, count }) => `
        <tr>
          <td>${escapeHtml(source)}</td>
          <td>${count}</td>
          <td>${Math.round((count / totalLeads) * 100)}%</td>
        </tr>`
            )
            .join("")
        : '<tr><td colspan="3" style="text-align:center; color:#7c8aa6;">Sin datos</td></tr>';
    }

    const topBalances = balances
      .filter((b) => b.saldo > 0)
      .sort((a, b) => b.saldo - a.saldo)
      .slice(0, 5);
    const tbody = document.getElementById("dashTopBalances");
    tbody.innerHTML = topBalances.length
      ? topBalances
          .map(
            ({ q, subtotal, pagado, saldo }) => `
        <tr>
          <td>${escapeHtml(q.cliente || "")}</td>
          <td>${escapeHtml(q.number || "")}</td>
          <td>${formatMoney(subtotal)}</td>
          <td>${formatMoney(pagado)}</td>
          <td>${formatMoney(saldo)}</td>
        </tr>`
          )
          .join("")
      : '<tr><td colspan="5" style="text-align:center; color:#7c8aa6;">Sin saldos pendientes</td></tr>';

    renderActivityTable();
  }

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // ===== Tab bar inferior tipo app (movil) y hoja "Mas" =====
  (function wireBottomNav() {
    const bnSheet = document.getElementById("bnSheet");
    const bnSheetBackdrop = document.getElementById("bnSheetBackdrop");
    const bnMoreBtn = document.getElementById("bnMoreBtn");
    if (!bnSheet || !bnSheetBackdrop || !bnMoreBtn) return;

    function openSheet() {
      bnSheet.classList.add("open");
      bnSheetBackdrop.classList.add("open");
      bnMoreBtn.setAttribute("aria-expanded", "true");
    }
    function closeSheet() {
      bnSheet.classList.remove("open");
      bnSheetBackdrop.classList.remove("open");
      bnMoreBtn.setAttribute("aria-expanded", "false");
    }

    document.querySelectorAll(".bn-item[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });
    document.querySelectorAll(".bn-sheet-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.dataset.tab);
        closeSheet();
      });
    });
    bnMoreBtn.addEventListener("click", () => {
      if (bnSheet.classList.contains("open")) closeSheet();
      else openSheet();
    });
    bnSheetBackdrop.addEventListener("click", closeSheet);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeSheet();
    });
  })();


  // Movil: las tablas del CRM (clientes, cotizaciones, invoices...) se ven como tarjetas; cada celda
  // lleva el titulo de su columna (data-label) tomado del encabezado, tambien al cambiar de idioma.
  (function wireCardTables() {
    document.querySelectorAll("table.crm-cards").forEach((table) => {
      const tbody = table.tBodies[0];
      if (!tbody) return;
      const titleCol = parseInt(table.dataset.titleCol || "-1", 10);
      const run = () => {
        const heads = Array.from(table.querySelectorAll("thead tr:first-child th")).map((th) => th.textContent.replace(/[^\p{L}\p{N}\s./%()-]/gu, "").trim());
        Array.from(tbody.rows).forEach((tr) => {
          Array.from(tr.cells).forEach((td, i) => {
            if (td.colSpan > 1) return;
            td.setAttribute("data-label", heads[i] || "");
            td.classList.toggle("cell-title", i === titleCol);
            td.classList.toggle("cell-wide", i !== titleCol && !td.querySelector("select,button,input") && (td.textContent || "").trim().length > 26);
          });
        });
      };
      new MutationObserver(run).observe(tbody, { childList: true });
      if (table.tHead) new MutationObserver(run).observe(table.tHead, { subtree: true, childList: true, characterData: true });
      run();
    });
    // Paneles plegables en movil (el CSS solo los pliega en pantallas chicas)
    document.addEventListener("click", (e) => {
      const h = e.target.closest(".m-collapsible > h2");
      if (h) h.parentElement.classList.toggle("open");
    });
    // Botones "Filtros" de las barras plegables en movil
    document.addEventListener("click", (e) => {
      const b = e.target.closest(".tb-more-btn");
      if (!b) return;
      const row = b.closest(".field-row.tb");
      if (!row) return;
      const open = row.classList.toggle("tb-open");
      b.setAttribute("aria-expanded", open ? "true" : "false");
    });
  })();

  // Catalogo plegable en movil (el CSS solo lo oculta en pantallas chicas)
  (function wireCatalogToggle() {
    const panel = document.getElementById("catalogPanel");
    const head = document.getElementById("catalogToggle");
    if (!panel || !head) return;
    head.addEventListener("click", () => panel.classList.toggle("open"));
  })();

  // Degradados a los lados del tab bar (solo se notan en movil, donde hace
  // scroll horizontal) que avisan si hay mas pestanas ocultas de ese lado.
  (function wireTabsScrollFade() {
    const tabsBar = document.getElementById("tabsBar");
    const wrap = tabsBar && tabsBar.closest(".tabs-wrap");
    if (!tabsBar || !wrap) return;
    function update() {
      const atStart = tabsBar.scrollLeft <= 2;
      const atEnd = tabsBar.scrollLeft + tabsBar.clientWidth >= tabsBar.scrollWidth - 2;
      wrap.classList.toggle("fade-left", !atStart);
      wrap.classList.toggle("fade-right", !atEnd);
    }
    tabsBar.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  })();

  // Fecha y numero de cotizacion por defecto
  fFecha.value = new Date().toISOString().slice(0, 10);
  fNumero.value = nextQuoteNumber();
  payFecha.value = new Date().toISOString().slice(0, 10);

  clientsSearch.addEventListener("input", renderClientsTable);
  clientsDateFrom.addEventListener("change", renderClientsTable);
  clientsDateTo.addEventListener("change", renderClientsTable);
  document.getElementById("clientsDateClear").addEventListener("click", () => {
    clientsDateFrom.value = "";
    clientsDateTo.value = "";
    renderClientsTable();
  });
  const clientsExportCsvBtn = document.getElementById("clientsExportCsv");
  if (clientsExportCsvBtn) clientsExportCsvBtn.addEventListener("click", exportClientsCsv);
  const clientsImportCsvBtn = document.getElementById("clientsImportCsv");
  const clientsImportCsvFile = document.getElementById("clientsImportCsvFile");
  if (clientsImportCsvBtn && clientsImportCsvFile) {
    clientsImportCsvBtn.addEventListener("click", () => clientsImportCsvFile.click());
    clientsImportCsvFile.addEventListener("change", () => {
      const file = clientsImportCsvFile.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        importClientsCsv(String(reader.result));
        clientsImportCsvFile.value = "";
      };
      reader.readAsText(file);
    });
  }
  if (clientsSortDateBtn) {
    clientsSortDateBtn.addEventListener("click", () => {
      clientsDateSort = clientsDateSort === "desc" ? "asc" : "desc";
      renderClientsTable();
    });
  }
  try {
    const sv = localStorage.getItem(PIPELINE_SCOPE_KEY);
    if (pipelineScopeEl && ["main", "utah", "all"].indexOf(sv) !== -1) pipelineScopeEl.value = sv;
    const pv = localStorage.getItem(PIPELINE_PERIOD_KEY);
    if (pipelinePeriodEl && ["", "7", "30", "90"].indexOf(pv) !== -1 && pv !== null) pipelinePeriodEl.value = pv;
  } catch (e) { /* sin storage: valores por defecto */ }
  if (pipelineScopeEl) {
    pipelineScopeEl.addEventListener("change", () => {
      try { localStorage.setItem(PIPELINE_SCOPE_KEY, pipelineScopeEl.value); } catch (e) {}
      renderPipeline();
    });
  }
  if (pipelineLimitEl) {
    const lv = localStorage.getItem(PIPELINE_LIMIT_KEY);
    if (lv && ["tall", "fit", "10", "25", "50", "all"].indexOf(lv) !== -1) pipelineLimitEl.value = lv;
    pipelineLimitEl.addEventListener("change", () => {
      try { localStorage.setItem(PIPELINE_LIMIT_KEY, pipelineLimitEl.value); } catch (e) {}
      Object.keys(pipelineExtra).forEach((k) => delete pipelineExtra[k]);
      renderPipeline();
    });
  }
  if (pipelinePeriodEl) {
    pipelinePeriodEl.addEventListener("change", () => {
      try { localStorage.setItem(PIPELINE_PERIOD_KEY, pipelinePeriodEl.value); } catch (e) {}
      renderPipeline();
    });
  }
  pipelineSearch.addEventListener("input", renderPipeline);

  // Movil: el boton "Filtros" despliega/pliega el resto de filtros; la insignia cuenta los que estan activos
  const pipelineMoreBtn = document.getElementById("pipelineMoreBtn");
  function updatePipelineFilterBadge() {
    const badge = document.getElementById("pipelineMoreBadge");
    if (!badge) return;
    const val = (id) => { const el = document.getElementById(id); return el ? el.value : ""; };
    const n = [val("pipelineScope") !== "main", val("pipelinePeriod") !== "", val("pipelineQuote") !== "",
      val("pipelineDateFrom") !== "", val("pipelineDateTo") !== "", val("pipelineAssigneeFilter") !== "", pipelineMyLeadsOnly].filter(Boolean).length;
    badge.textContent = String(n);
    badge.hidden = n === 0;
  }
  if (pipelineMoreBtn) {
    pipelineMoreBtn.addEventListener("click", () => {
      const tb = document.getElementById("pipelineToolbar");
      const open = tb.classList.toggle("pl-open");
      pipelineMoreBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    ["pipelineScope", "pipelinePeriod", "pipelineQuote", "pipelineDateFrom", "pipelineDateTo", "pipelineAssigneeFilter", "pipelineMyLeads", "pipelineDateClear"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(id === "pipelineMyLeads" || id === "pipelineDateClear" ? "click" : "change", () => setTimeout(updatePipelineFilterBadge, 0));
    });
    updatePipelineFilterBadge();
  }
  pipelineDateFrom.addEventListener("change", renderPipeline);
  pipelineDateTo.addEventListener("change", renderPipeline);
  if (pipelineAssigneeFilter) pipelineAssigneeFilter.addEventListener("change", renderPipeline);
  const tasksSearchEl = document.getElementById("tasksSearch");
  const tasksShowDoneBtn = document.getElementById("tasksShowDone");
  if (tasksSearchEl) tasksSearchEl.addEventListener("input", renderTasksTab);
  if (tasksShowDoneBtn) {
    tasksShowDoneBtn.addEventListener("click", () => {
      tasksShowDone = !tasksShowDone;
      tasksShowDoneBtn.classList.toggle("active", tasksShowDone);
      tasksShowDoneBtn.textContent = tasksShowDone ? "Ocultar completadas" : "Ver completadas";
      renderTasksTab();
    });
  }
  if (pipelineMyLeadsBtn) {
    pipelineMyLeadsBtn.addEventListener("click", () => {
      pipelineMyLeadsOnly = !pipelineMyLeadsOnly;
      pipelineMyLeadsBtn.classList.toggle("active", pipelineMyLeadsOnly);
      renderPipeline();
    });
  }
  document.getElementById("pipelineDateClear").addEventListener("click", () => {
    pipelineDateFrom.value = "";
    pipelineDateTo.value = "";
    renderPipeline();
  });
  if (pipelineSortDateBtn) {
    pipelineSortDateBtn.addEventListener("click", () => {
      // Cicla: orden normal (por etapa) -> mas reciente -> mas antiguo -> normal
      pipelineDateSort = pipelineDateSort === null ? "desc" : pipelineDateSort === "desc" ? "asc" : null;
      renderPipelineList();
    });
  }

  // ---- Filtros por columna (fila bajo el encabezado, Clientes y Pipeline) ----
  [clientsFilterEstatus, pipelineFilterEtapa].forEach((sel) => {
    if (!sel) return;
    PIPELINE_STAGES.forEach((s) => {
      const o = document.createElement("option");
      o.value = s;
      o.textContent = s;
      sel.appendChild(o);
    });
  });
  [
    clientsFilterName, clientsFilterContacto, clientsFilterNegocio, clientsFilterCiudad, clientsFilterEstatus, clientsFilterNotas,
  ].forEach((el) => el && el.addEventListener("input", renderClientsTable));
  if (clientsFilterEstatus) clientsFilterEstatus.addEventListener("change", renderClientsTable);
  [
    pipelineFilterCliente, pipelineFilterTelefono, pipelineFilterCiudad, pipelineFilterNotas,
  ].forEach((el) => el && el.addEventListener("input", renderPipelineList));
  if (pipelineFilterEtapa) pipelineFilterEtapa.addEventListener("change", renderPipelineList);

  // Boton "Filtros": muestra/oculta la fila de filtros por columna, para no
  // tener un cuadro de busqueda permanente en cada encabezado.
  function wireFilterToggle(btn, rowSelector) {
    if (!btn) return;
    btn.addEventListener("click", () => {
      const row = document.querySelector(rowSelector);
      if (!row) return;
      const open = row.classList.toggle("open");
      btn.classList.toggle("active", open);
    });
  }
  wireFilterToggle(clientsFilterToggle, "#tab-clients .filter-row");
  wireFilterToggle(pipelineFilterToggle, "#tab-pipeline .filter-row");

  quotesSearch.addEventListener("input", renderQuotesTable);
  invoicesSearch.addEventListener("input", renderInvoicesTable);

  // ===== Toggle tablero / lista del Pipeline =====
  document.querySelectorAll(".view-toggle-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      pipelineView = btn.dataset.view;
      document.querySelectorAll(".view-toggle-btn").forEach((b) => b.classList.toggle("active", b === btn));
      const board = document.getElementById("pipelineBoard");
      const listWrap = document.getElementById("pipelineListWrap");
      if (board) board.style.display = pipelineView === "board" ? "" : "none";
      if (listWrap) listWrap.style.display = pipelineView === "list" ? "" : "none";
    });
  });

  // ===== Panel lateral de un lead: cerrar con la X, el fondo, o Escape =====
  const ldCloseBtn = document.getElementById("ldClose");
  const ldBackdrop = document.getElementById("leadDrawerBackdrop");
  if (ldCloseBtn) ldCloseBtn.addEventListener("click", closeLeadDrawer);
  if (ldBackdrop) ldBackdrop.addEventListener("click", closeLeadDrawer);
  const qvCloseBtn = document.getElementById("qvClose");
  if (qvCloseBtn) qvCloseBtn.addEventListener("click", closeQuoteView);
  const qvBackdrop = document.getElementById("quoteViewBackdrop");
  if (qvBackdrop) qvBackdrop.addEventListener("click", closeQuoteView);
  const qvEditBtn = document.getElementById("qvEdit");
  if (qvEditBtn) {
    qvEditBtn.addEventListener("click", () => {
      const id = qvQuoteId;
      if (!id) return;
      if (qvMode === "invoice") { goRegisterPayment(id); return; }
      closeQuoteView();
      closeLeadDrawer();
      loadQuote(id);
    });
  }
  const qvPrintBtn = document.getElementById("qvPrint");
  if (qvPrintBtn) {
    qvPrintBtn.addEventListener("click", () => {
      const q = quotes.find((x) => x.id === qvQuoteId);
      if (!q) return;
      // La impresion usa el documento compartido (#previewDoc), el resto de la pagina se oculta
      if (qvMode === "invoice") {
        previewDoc.innerHTML = invoiceDocHtml(q);
        printWithTitle(docTitleFor("Invoice", q.cliente));
        return;
      }
      previewDoc.innerHTML = quoteDocHtmlFor(q);
      printWithTitle(docTitleFor("Quote", q.cliente));
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (qvQuoteId) {
        closeQuoteView();
        return;
      }
      closeLeadDrawer();
      hideCallOutcomePopover();
    }
  });

  // El tooltip mismo tambien pausa su cierre al pasarle el mouse encima,
  // para poder llegar hasta su textarea y escribir una nota sin que se cierre
  const cardTooltipEl = document.getElementById("cardTooltip");
  if (cardTooltipEl) {
    cardTooltipEl.addEventListener("mouseenter", () => clearTimeout(tooltipHideTimer));
    cardTooltipEl.addEventListener("mouseleave", hideCardTooltipSoon);
  }

  // ===== Location Intelligence: meter el analisis en la cotizacion =====
  const liIncludeQuoteBtn = document.getElementById("liIncludeQuoteBtn");
  if (liIncludeQuoteBtn) {
    liIncludeQuoteBtn.addEventListener("click", () => {
      const address = (document.getElementById("liAddress").value || "").trim();
      const cuisine = document.getElementById("liCuisine").value;
      const clientName = (document.getElementById("liClientName").value || "").trim();
      const scoreText = document.getElementById("liScoreNum").textContent;
      const tierText = document.getElementById("liScoreSub").textContent;
      const traffic = document.getElementById("liMetricTraffic").textContent;
      const space = document.getElementById("liMetricComp").textContent;
      const demo = document.getElementById("liMetricDemo").textContent;
      const gap = document.getElementById("liMetricGap").textContent;
      const insights = Array.from(document.querySelectorAll("#liInsights .li-insight")).map((el) => "- " + el.textContent);
      const lsEl = document.getElementById("liLsNum");
      const lsText = lsEl ? lsEl.textContent.trim() : "";
      const lsLine = lsText && lsText !== "\u2014" ? `TRYLA Location Score: ${lsText}${lsEl.dataset.provisional ? " (provisional, faltan criterios)" : ""}` : null;

      const block = [
        `Analisis de ubicacion — ${address || "(sin direccion)"}`,
        `Score: ${scoreText} (${tierText}) — ${cuisine}`,
        `Trafico ${traffic} · Espacio ${space} · Demografia ${demo} · Gap ${gap}`,
        ...(lsLine ? [lsLine] : []),
        ...insights,
      ].join("\n");

      switchTab("quote");
      specsEl.value = specsEl.value.trim() ? specsEl.value.trim() + "\n\n" + block : block;
      if (clientName && !fCliente.value.trim()) {
        fCliente.value = clientName;
        refreshEstatusField();
      }
      if (address && !fEntrega.value.trim()) fEntrega.value = address;
      logActivity(`Incluyo el analisis de "${address}" en una cotizacion`);
    });
  }

  renderCatalog();
  renderDatalist();
  renderLineItems();
  renderClientSelect();
  renderClientsTable();
  renderQuotesTable();
  renderFinanceTable();
  renderFinanceQuoteSelect();
  renderInvoiceQuoteSelect();
  renderInvoicesTable();


  // ===== Avisos del dia: recuadro al abrir el CRM (tareas de hoy, vencidas y leads calientes sin tocar) =====
  (function avisos() {
    const bar = document.getElementById("taskReminder");
    const modal = document.getElementById("avisosModal");
    const backdrop = document.getElementById("avisosBackdrop");
    if (!bar || !modal || !backdrop) return;
    const barText = document.getElementById("taskReminderText");
    const bodyEl = document.getElementById("avisosBody");
    const summaryEl = document.getElementById("avisosSummary");
    const baseTitle = document.title.replace(/^\(\d+\)\s*/, "");
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

    function collect() {
      const today = [], overdue = [], cold = [];
      allOpenTasks().forEach((it) => {
        if (!it.task.dueAt) return;
        const l = taskDueLabel(it.task.dueAt);
        if (l.overdue) overdue.push(it);
        else if (l.today) today.push(it);
      });
      clients.forEach((c) => {
        if (c.status !== "HOT") return;
        const d = daysInactive(c);
        if (d !== null && d >= 3) cold.push({ client: c, days: d });
      });
      cold.sort((a, b) => b.days - a.days);
      return { today, overdue, cold };
    }
    function summaryText(g) {
      const parts = [];
      if (g.today.length) parts.push(plural(g.today.length, "tarea para hoy", "tareas para hoy"));
      if (g.overdue.length) parts.push(plural(g.overdue.length, "vencida", "vencidas"));
      if (g.cold.length) parts.push(plural(g.cold.length, "lead caliente sin tocar", "leads calientes sin tocar"));
      return parts.join(" · ");
    }
    function section(title, rowsHtml) {
      return rowsHtml ? `<div class="avisos-sec"><h3>${title}</h3>${rowsHtml}</div>` : "";
    }
    function taskRow(it, late) {
      const l = taskDueLabel(it.task.dueAt);
      return `<div class="avisos-row${late ? " is-late" : ""}">
        <input type="checkbox" class="av-check" data-client="${escapeHtml(it.client.id)}" data-task="${escapeHtml(it.task.id)}" title="Marcar como hecha">
        <span class="av-text"><button type="button" class="av-name" data-open="${escapeHtml(it.client.id)}">${escapeHtml(it.client.name)}</button> · ${escapeHtml(it.task.text)}</span>
        <span class="av-when">${escapeHtml(l.text)}</span></div>`;
    }
    function render() {
      const g = collect();
      const urgent = g.today.length + g.overdue.length;
      document.title = urgent ? `(${urgent}) ${baseTitle}` : baseTitle;
      const badge = document.getElementById("bnTasksBadge");
      if (badge) {
        badge.hidden = !urgent;
        badge.textContent = urgent > 9 ? "9+" : String(urgent);
      }
      if (!urgent && !g.cold.length) { bar.hidden = true; return false; }
      barText.textContent = "🔔 " + summaryText(g);
      bar.classList.toggle("is-overdue", g.overdue.length > 0);
      bar.hidden = false;
      summaryEl.textContent = summaryText(g);
      document.getElementById("avisosDate").textContent = new Date().toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
      bodyEl.innerHTML =
        section("Vencidas", g.overdue.map((it) => taskRow(it, true)).join("")) +
        section("Para hoy", g.today.map((it) => taskRow(it, false)).join("")) +
        section("Leads calientes sin tocar", g.cold.map(({ client, days }) =>
          `<div class="avisos-row"><span class="av-text"><button type="button" class="av-name" data-open="${escapeHtml(client.id)}">${escapeHtml(client.name)}</button> · ${escapeHtml(client.status)}${client.contacto ? " · " + escapeHtml(client.contacto) : ""}</span><span class="av-when">${escapeHtml(relativeDayStr(days))}</span></div>`).join(""));
      return true;
    }
    function open() {
      if (!render()) return;
      modal.classList.add("open");
      backdrop.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
    }
    function close() {
      modal.classList.remove("open");
      backdrop.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
    }
    bodyEl.addEventListener("click", (e) => {
      const nameBtn = e.target.closest("[data-open]");
      if (nameBtn) {
        const c = clients.find((x) => x.id === nameBtn.dataset.open);
        if (c) {
          close();
          openLeadDrawer(c);
        }
        return;
      }
      const chk = e.target.closest(".av-check");
      if (chk) {
        const c = clients.find((x) => x.id === chk.dataset.client);
        if (!c) return;
        toggleTask(c, chk.dataset.task);
        renderPipeline();
        renderTasksTab();
        if (!render()) close();
      }
    });
    ["avisosClose", "avisosOk"].forEach((id) => document.getElementById(id).addEventListener("click", close));
    backdrop.addEventListener("click", close);
    document.getElementById("avisosAllTasks").addEventListener("click", () => {
      close();
      switchTab("tasks");
    });
    document.getElementById("taskReminderOpen").addEventListener("click", open);
    document.getElementById("taskReminderClose").addEventListener("click", () => { bar.hidden = true; });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("open")) close();
    });

    // Al abrir el CRM: recuadro una sola vez; despues queda la barra y el boton "Ver avisos".
    setTimeout(open, 800);
    setInterval(render, 10 * 60 * 1000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });
    window.refreshTaskReminders = render;
  })();

  // ===== Portal de Fundadores: cuenta de solo lectura, un solo tab =====
  if (window.NovaCloud && window.NovaCloud.isFounder) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      if (btn.dataset.tab !== "dashboard") btn.style.display = "none";
    });
    const dashBtn = document.querySelector('.tab-btn[data-tab="dashboard"]');
    if (dashBtn) dashBtn.textContent = "Portal de Fundadores";
    const activityPanel = document.getElementById("activityPanel");
    if (activityPanel) activityPanel.style.display = "none";
    const founderLeadsSection = document.getElementById("founderLeadsSection");
    if (founderLeadsSection) founderLeadsSection.style.display = "";
    switchTab("dashboard");
    renderFounderLeads();
  }
})();
