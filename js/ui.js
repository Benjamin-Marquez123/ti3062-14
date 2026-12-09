"use strict";
/* Interfaz: secciones, tablas, formularios modales, matriz cloud, selector NIST, evidencias y documento. */
const fieldIn = (path, f) => {
  const full = path ? path + "." + f.k : f.k, v = getP(APP.data, full) ?? "";
  const id = "p-" + full.replace(/\./g, "-");
  const inp = f.t === "textarea" ? `<textarea id="${id}" data-path="${full}" rows="${f.rows || 4}">${esc(v)}</textarea>` : `<input id="${id}" data-path="${full}" value="${esc(v)}" placeholder="${esc(f.ph || "")}">`;
  return `<div class="f ${f.full ? "full" : ""}"><label for="${id}">${esc(f.l)}</label>${inp}</div>`;
};
const formBlock = (title, path, fields, hint) => `<section class="card"><header class="ch"><h2>${title}</h2></header>${hint ? `<p class="muted">${hint}</p>` : ""}<div class="fg">${fields.map(f => fieldIn(path, f)).join("")}</div></section>`;

function tableBlock(key, o = {}) {
  const c = COLS[key], rows = (arrOf(c) || []).filter(o.filter || (() => true)), idk = c.idKey || "id";
  const head = c.cols.map(x => `<th>${esc(x[1])}</th>`).join("") + "<th></th>";
  const body = rows.map(r => `<tr>${c.cols.map(x => `<td>${x[2] ? x[2](r) : `<div class="cl">${esc(r[x[0]])}</div>`}</td>`).join("")}<td class="act"><button class="ib" data-act="edit" data-col="${key}" data-id="${esc(r[idk])}">Editar</button>${c.fixed ? "" : `<button class="ib dz" data-act="del" data-col="${key}" data-id="${esc(r[idk])}">Eliminar</button>`}</td></tr>`).join("");
  return `<section class="card"><header class="ch"><h2>${o.title || c.t}</h2>${c.fixed ? "" : `<button class="btn" data-act="add" data-col="${key}" ${o.tipo ? `data-tipo="${o.tipo}"` : ""}>＋ Añadir ${c.s}</button>`}</header>${o.hint ? `<p class="muted">${o.hint}</p>` : ""}
  ${rows.length ? `<div class="tw"><table class="t"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>` : `<p class="empty">Aún no hay registros. Usa el botón “Añadir” para crear el primero.</p>`}</section>`;
}

/* ---------- cronograma ---------- */
function ganttHTML() {
  const ts = APP.data.tareas.filter(t => t.inicio && t.termino);
  if (!ts.length) return `<section class="card"><h2>Cronograma</h2><p class="empty">Registra tareas con fechas para ver el cronograma.</p></section>`;
  const D = s => +new Date(s + "T00:00:00"), min = Math.min(...ts.map(t => D(t.inicio))), max = Math.max(...ts.map(t => D(t.termino))) + 864e5, span = max - min;
  const ticks = []; for (let d = new Date(min); d <= max; d = new Date(d.getFullYear(), d.getMonth() + (d.getDate() === 1 ? 1 : 1), 1)) { if (+d >= min) ticks.push(d); if (ticks.length > 40) break; }
  const rc = { "administración": "g-a", "desarrollo": "g-d", "auditoría": "g-u" };
  return `<section class="card"><header class="ch"><h2>Cronograma</h2><span class="legend"><i class="g-a"></i>administración <i class="g-d"></i>desarrollo <i class="g-u"></i>auditoría</span></header>
  <div class="tw"><div class="gantt"><div class="gax">${ticks.map(d => `<span style="left:${(+d - min) / span * 100}%">${d.toLocaleDateString("es-CL", { month: "short", year: "2-digit" })}</span>`).join("")}</div>
  ${ts.sort((a, b) => D(a.inicio) - D(b.inicio)).map(t => `<div class="gr"><span class="gl" title="${esc(t.titulo)}">${esc(t.id)} · ${esc(short(t.titulo, 44))}</span><div class="gtrack"><i class="${rc[t.rol] || "g-d"} st-${badgeCls(t.estado)}" style="left:${(D(t.inicio) - min) / span * 100}%;width:${Math.max(1.2, (D(t.termino) + 864e5 - D(t.inicio)) / span * 100)}%" title="${fdate(t.inicio)} → ${fdate(t.termino)} · ${esc(t.estado)}"></i></div></div>`).join("")}</div></div></section>`;
}

/* ---------- análisis cloud ---------- */
const CALCS = [["AWS", "https://calculator.aws/"], ["Azure", "https://azure.microsoft.com/pricing/calculator/"], ["Google Cloud", "https://cloud.google.com/products/calculator"]];
const scoreTotal = p => { const K = APP.data.cloud.criterios, w = K.reduce((a, k) => a + (+k.peso || 0), 0); return w ? Math.round(100 * K.reduce((a, k) => a + (+k.peso || 0) * (+(p.scores || {})[k.id] || 0), 0) / (w * 5)) : 0; };
function matrixHTML() {
  const P = APP.data.cloud.proveedores, K = APP.data.cloud.criterios;
  if (!P.length || !K.length) return "";
  return `<section class="card"><header class="ch"><h2>Matriz de decisión</h2><span class="muted">Puntaje de 0 a 5 por criterio; el total pondera por el peso de cada criterio.</span></header>
  <div class="tw"><table class="t mx"><thead><tr><th>Criterio</th><th>Peso</th>${P.map(p => `<th>${esc(p.proveedor)}</th>`).join("")}</tr></thead><tbody>
  ${K.map(k => `<tr><td>${esc(k.nombre)}</td><td>${esc(k.peso)}</td>${P.map(p => `<td><input class="sc" type="number" min="0" max="5" step="1" data-score="${esc(p.id)}|${esc(k.id)}" value="${esc((p.scores || {})[k.id] ?? "")}" aria-label="${esc(k.nombre)} · ${esc(p.proveedor)}"></td>`).join("")}</tr>`).join("")}
  <tr class="tot"><td colspan="2"><b>Total ponderado (0 a 100)</b></td>${P.map(p => `<td><b data-total="${esc(p.id)}">${scoreTotal(p)}</b></td>`).join("")}</tr></tbody></table></div></section>`;
}
function cloudHTML() {
  const sel = APP.data.cloud.seleccion, pv = APP.data.cloud.proveedores.find(p => p.id === sel.proveedor);
  return `<section class="card"><header class="ch"><h2>Alternativas de proveedores cloud</h2></header>
  <p class="muted">El costo mensual se calcula con los precios que registres en cada proveedor (por hora × 730 h o por mes). Para que tenga validez, obtén los precios en la calculadora oficial del proveedor y anota la fecha de consulta.</p>
  <div class="calcs">${CALCS.map(c => `<a class="btn ghost" href="${c[1]}" target="_blank" rel="noopener">Calculadora oficial de ${c[0]} ↗</a>`).join("")}</div></section>
  ${tableBlock("proveedores", { title: "Proveedores evaluados" })}${tableBlock("criterios", { title: "Criterios de comparación" })}${matrixHTML()}
  <section class="card"><header class="ch"><h2>Selección y justificación</h2><button class="btn" data-act="edit" data-col="seleccion">Editar selección</button></header>
  <p><b>Proveedor seleccionado:</b> ${pv ? esc(pv.proveedor) : '<span class="muted">sin seleccionar</span>'}</p><p style="white-space:pre-line">${esc(sel.justificacion) || '<span class="muted">Sin justificación.</span>'}</p>
  <p><b>Requerimientos que respalda:</b> ${chips(sel.reqs)}</p></section>`;
}

/* ---------- controles NIST ---------- */
function catListHTML() {
  const n = APP.ui.nist, q = n.q.toLowerCase(), ap = new Set(APP.data.controles.map(c => c.codigo));
  const list = APP.cat.filter(c => (!n.fam || c.familia === n.fam) && (!n.capa || c.capa === n.capa) && (!q || (c.codigo + " " + c.nombre + " " + c.descripcion).toLowerCase().includes(q)));
  if (!list.length) return `<p class="empty">Ningún control coincide con el filtro.</p>`;
  return list.map(c => { const a = ap.has(c.codigo); return `<div class="ci ${a ? "ap" : ""}" ${a ? "" : 'draggable="true"'} data-code="${esc(c.codigo)}">
  <label><input type="checkbox" data-sel="${esc(c.codigo)}" ${a ? "disabled" : ""} ${n.sel.has(c.codigo) ? "checked" : ""}> <b class="mono">${esc(c.codigo)}</b> <span>${esc(c.nombre)}</span></label>
  <p>${esc(c.descripcion)}</p><footer><span class="chip">${esc(c.familia)}</span><span class="chip">capa sugerida: ${esc(c.capa)}</span>${a ? '<span class="chip okc">Aplicado ✓</span>' : `<button class="ib" data-act="nist-add" data-code="${esc(c.codigo)}">Aplicar</button>`}</footer></div>`; }).join("");
}
function appliedHTML() {
  const L = [...APP.data.controles].sort((a, b) => CAPAS.indexOf(a.capa) - CAPAS.indexOf(b.capa) || a.codigo.localeCompare(b.codigo, "es", { numeric: true }));
  if (!L.length) return `<p class="empty dropmsg">Arrastra aquí los controles que estás aplicando.</p>`;
  return L.map(c => `<article class="ac"><header><b class="mono">${esc(c.codigo)}</b> <span>${esc(c.nombre)}</span> ${badge(c.estado)}<span class="chip">${esc(c.capa)}</span></header>
  <p class="desc">${esc(c.descripcion)}</p><dl><dt>Riesgo que mitiga</dt><dd>${esc(c.riesgo) || '<span class="warn">sin completar</span>'}</dd><dt>Punto de aplicación</dt><dd>${esc(c.punto) || '<span class="warn">sin completar</span>'}</dd><dt>Requerimientos</dt><dd>${(c.reqs || []).length ? chips(c.reqs) : '<span class="warn">sin vincular</span>'}</dd></dl>
  <footer><button class="ib" data-act="edit" data-col="controles" data-id="${esc(c.codigo)}">Describir / editar</button><button class="ib dz" data-act="del" data-col="controles" data-id="${esc(c.codigo)}">Quitar</button></footer></article>`).join("");
}
function nistHTML() {
  const n = APP.ui.nist, fams = [...new Set(APP.cat.map(c => c.familia))].sort((a, b) => a.localeCompare(b, "es"));
  const per = CAPAS.map(c => `<span class="chip">${c}: ${APP.data.controles.filter(x => x.capa === c).length}</span>`).join("");
  return `<section class="card"><header class="ch"><h2>Controles NIST SP 800-53 Rev. 5</h2><button class="btn ghost" data-act="nist-custom">＋ Control fuera del catálogo</button></header>
  <p class="muted">Arrastra un control del catálogo hacia “Controles aplicados”, o márcalos y pulsa “Añadir seleccionados”. Al aplicarlo, describe el riesgo que mitiga y dónde lo aplicas.</p>
  <div class="nist"><div class="np"><h3>Catálogo (${APP.cat.length})</h3>
  <div class="nf"><input id="nq" type="search" placeholder="Buscar por código, nombre o descripción" value="${esc(n.q)}" aria-label="Buscar control">
  <select id="nfam" aria-label="Familia"><option value="">Todas las familias</option>${fams.map(f => `<option ${n.fam === f ? "selected" : ""}>${esc(f)}</option>`).join("")}</select>
  <select id="ncapa" aria-label="Capa"><option value="">Todas las capas</option>${CAPAS.map(f => `<option ${n.capa === f ? "selected" : ""}>${f}</option>`).join("")}</select>
  <button class="btn" data-act="nist-addsel">Añadir seleccionados (<span id="nsel">${n.sel.size}</span>)</button></div><div id="nist-list" class="nl">${catListHTML()}</div></div>
  <div class="np drop" id="np-app"><h3>Controles aplicados (<span id="napn">${APP.data.controles.length}</span>)</h3><div class="chips">${per}</div><div id="nist-applied">${appliedHTML()}</div></div></div></section>
  ${tableBlock("capas", { title: "Integración por capas", hint: "Define el rol técnico de cada capa; los controles se listan automáticamente según la capa que les asignaste." })}
  ${tableBlock("componentes", { title: "Componentes con control de acceso" })}`;
}
function addControls(codes) {
  const added = [];
  codes.forEach(code => {
    if (ctlByCode(code)) return;
    const c = APP.cat.find(x => x.codigo === code); if (!c) return;
    APP.data.controles.push({ codigo: c.codigo, nombre: c.nombre, descripcion: c.descripcion, familia: c.familia, capa: c.capa, riesgo: "", punto: "", reqs: [], estado: "Planificado", justificacion: "", impacto: "" });
    added.push(code);
  });
  APP.ui.nist.sel.clear(); save(); return added;
}

/* ---------- evidencias ---------- */
function galleryHTML() {
  const E = APP.data.evidencias;
  return `<section class="card"><header class="ch"><h2>Evidencias</h2><button class="btn" data-act="add" data-col="evidencias">＋ Añadir evidencia</button></header>
  <div class="note"><b>Antes de subir una captura:</b> no debe mostrar llaves privadas, secretos MFA, códigos QR ni códigos de emergencia. Las IP públicas pueden ocultarse parcialmente. Cada evidencia necesita título, descripción y la tarea, control o prueba a la que corresponde. Las imágenes se reducen a 1500 px y se guardan en este navegador y en el JSON exportado.</div>
  ${E.length ? `<div class="gal">${E.map(e => `<figure class="ev"><img src="${esc(e.data || "")}" alt="${esc(e.titulo)}" loading="lazy"><figcaption><b class="mono">${esc(e.id)}</b> ${esc(e.titulo)}<small>${esc(short(e.descripcion, 140)) || '<span class="warn">sin descripción</span>'}</small>
  <small>${chips([e.tareaId, e.controlCodigo, e.pruebaId].filter(Boolean))}</small><span><button class="ib" data-act="edit" data-col="evidencias" data-id="${esc(e.id)}">Editar</button><button class="ib dz" data-act="del" data-col="evidencias" data-id="${esc(e.id)}">Eliminar</button></span></figcaption></figure>`).join("")}</div>` : `<p class="empty">Aún no hay evidencias. Se pueden subir aquí o directamente desde la bitácora y las pruebas.</p>`}</section>`;
}

/* ---------- documento y datos ---------- */
function documentHTML() {
  const ch = checks(), pend = ch.filter(c => !c.ok), sz = (JSON.stringify(APP.data).length / 1048576).toFixed(1);
  return `<section class="card"><header class="ch"><h2>Documento técnico (PDF)</h2></header>
  <p>El PDF se construye en el navegador solo con los datos registrados: si cambias un dato y vuelves a generarlo, el cambio aparece en el documento.</p>
  <div class="opts"><label><input type="checkbox" id="o-ip" checked> Ocultar parcialmente las IP públicas en el texto</label>
  <label><input type="checkbox" id="o-ev" checked> Incluir las imágenes de las evidencias</label></div>
  <p class="${pend.length ? "warn" : "okc"}">${pend.length ? `Hay ${pend.length} comprobaciones pendientes frente a la pauta (puedes generar el PDF igualmente). <a href="#resumen">Ver resumen</a>.` : "Todas las comprobaciones frente a la pauta están cumplidas."}</p>
  <div class="row"><button class="btn" data-act="pdf-view">Vista previa</button><button class="btn pri" data-act="pdf-down">Descargar PDF</button></div>
  <p class="muted" id="pdfst"></p><iframe id="pv" title="Vista previa del PDF" hidden></iframe></section>
  <section class="card"><header class="ch"><h2>Datos del proyecto</h2></header>
  <p>Todo se guarda automáticamente en este navegador (${sz} MB aproximadamente). Exporta el JSON para respaldarlo y subirlo al repositorio como <code>data/proyecto-${esc(APP.data.meta.nn || "NN")}.json</code>; al importarlo se restaura el proyecto completo, con sus evidencias.</p>
  <div class="row"><button class="btn" data-act="export">Exportar JSON</button><button class="btn ghost" data-act="import">Importar JSON…</button><button class="btn ghost dz" data-act="reset">Restaurar los datos del repositorio</button></div></section>`;
}

/* ---------- secciones ---------- */
const F = (k, l, t, full) => ({ k, l, t, full });
const SECTIONS = [
  { id: "resumen", t: "Resumen", h: () => dashboardHTML() },
  { id: "proyecto", t: "Proyecto", h: () => formBlock("Datos del proyecto y de la portada", "meta", [F("titulo", "Título del documento", "text", 1), F("nombre", "Estudiante"), F("nn", "Número de lista (NN)"), F("institucion", "Institución"), F("sede", "Sede"), F("carrera", "Carrera"), F("asignatura", "Asignatura"), F("docente", "Docente"), F("urlSistema", "URL del sistema (Cloudflare Pages)", "text", 1), F("urlRepo", "URL del repositorio (GitHub)", "text", 1), F("urlApp", "URL de la aplicación del caso en AWS (opcional)", "text", 1)]) +
    formBlock("Infraestructura y direccionamiento", "infra", [F("vpcNombre", "VPC"), F("vpcCidr", "CIDR de la VPC"), F("subredPublica", "Subred pública"), F("subredPrivada", "Subred privada"), F("igw", "Internet Gateway"), F("region", "Región AWS"), F("hostWeb", "Instancia web"), F("ipWeb", "IP privada de la instancia web"), F("hostBd", "Instancia de base de datos"), F("ipBd", "IP privada de la base de datos"), F("az", "Zona de disponibilidad")], "Estos datos dibujan la topología del documento.") },
  { id: "planificacion", t: "Planificación", h: () => tableBlock("hitos") + tableBlock("tareas") + ganttHTML() },
  { id: "problematica", t: "Problemática", h: () => formBlock("Contexto e impacto", "contexto", [{ k: "contexto", l: "Contexto del problema", t: "textarea", full: 1, rows: 7 }, { k: "impacto", l: "Impacto del problema", t: "textarea", full: 1, rows: 5 }]) + tableBlock("actores") + tableBlock("procesos") + tableBlock("necesidades") + tableBlock("caracteristicas", { hint: "Entre 3 y 5, cada una ligada al diseño de la solución." }) },
  { id: "requerimientos", t: "Requerimientos", h: () => tableBlock("requerimientos", { title: "Requerimientos funcionales (RF)", filter: r => r.tipo === "RF", tipo: "RF" }) + tableBlock("requerimientos", { title: "Requerimientos no funcionales (RNF)", filter: r => r.tipo === "RNF", tipo: "RNF", hint: "Incluyen seguridad, disponibilidad y rendimiento. Los controles asociados se calculan desde la sección Controles NIST." }) + tableBlock("dependencias") + tableBlock("limitaciones") },
  { id: "cloud", t: "Análisis cloud", h: cloudHTML },
  { id: "nist", t: "Controles NIST", h: nistHTML },
  { id: "implementacion", t: "Implementación", h: () => tableBlock("sg", { hint: "Reglas de la pauta; el SSH y el puerto de la base de datos nunca deben abrirse a 0.0.0.0/0." }) + formBlock("Disponibilidad y respaldo", "disponibilidad", [{ k: "zona", l: "Zona de disponibilidad", t: "text" }, { k: "justificacion", l: "Justificación de la zona", t: "textarea", full: 1 }, { k: "respaldo", l: "Respaldo automatizado de la base de datos", t: "textarea", full: 1 }, { k: "restauracion", l: "Restauración probada", t: "textarea", full: 1 }, { k: "snapshots", l: "Snapshots de los volúmenes de ambas instancias", t: "textarea", full: 1 }]) + tableBlock("bitacora", { hint: "Registra cada configuración con su fecha, responsable, comando y evidencia." }) },
  { id: "evidencias", t: "Evidencias", h: galleryHTML },
  { id: "validacion", t: "Validación", h: () => tableBlock("pruebas", { title: "Pruebas de la pauta", filter: p => p.tipo === "Prueba de la pauta" }) + tableBlock("pruebas", { title: "Verificación de controles", filter: p => p.tipo === "Verificación de control", hint: "Pruebas adicionales para verificar cada control implementado." }) + tableBlock("hallazgos", { hint: "Una prueba fallida no resta si se documenta como hallazgo con su corrección o mejora." }) },
  { id: "cierre", t: "Evaluación final", h: () => tableBlock("cia") + tableBlock("riesgos") + tableBlock("mejoras") + tableBlock("gobti") + formBlock("Conclusión", "", [{ k: "conclusion", l: "Conclusión general del proyecto", t: "textarea", full: 1, rows: 7 }]) },
  { id: "documento", t: "Documento y datos", h: documentHTML }
];

function render(keepScroll) {
  const s = SECTIONS.find(x => x.id === APP.page) || SECTIONS[0];
  $("#main").innerHTML = s.h();
  $$("#nav a").forEach(a => a.classList.toggle("on", a.dataset.id === s.id));
  document.title = s.t + " · Sistema de gestión TI3062-" + (APP.data.meta.nn || "NN");
  if (!keepScroll) window.scrollTo(0, 0);
}
function toast(m, bad) { const t = $("#toast"); t.textContent = m; t.className = "show" + (bad ? " bad" : ""); clearTimeout(toast.t); toast.t = setTimeout(() => t.className = "", 3800); }

/* ---------- formulario modal ---------- */
const optsOf = f => (typeof f.opts === "function" ? f.opts() : f.opts) || [];
function itemRow(i = {}) {
  return `<tr><td><input data-i="nombre" value="${esc(i.nombre || "")}" aria-label="Componente"></td><td><input type="number" step="any" min="0" data-i="cantidad" value="${esc(i.cantidad ?? 1)}" aria-label="Cantidad"></td>
  <td><input type="number" step="any" min="0" data-i="precio" value="${esc(i.precio ?? 0)}" aria-label="Precio unitario"></td><td><select data-i="unidad"><option value="hora" ${i.unidad === "hora" ? "selected" : ""}>por hora</option><option value="mes" ${i.unidad !== "hora" ? "selected" : ""}>por mes</option></select></td><td><button type="button" class="ib dz" data-act="item-del" aria-label="Quitar">✕</button></td></tr>`;
}
function fieldHTML(f, cur, isNew) {
  const v = cur[f.k] ?? "", req = f.req ? " *" : "", cls = "f" + (f.full ? " full" : "");
  const lbl = `<span class="fl">${esc(f.l)}${req}</span>`;
  switch (f.t) {
    case "textarea": return `<label class="${cls}">${lbl}<textarea name="f_${f.k}" rows="${f.rows || 3}" class="${f.mono ? "mono" : ""}">${esc(v)}</textarea></label>`;
    case "select": return `<label class="${cls}">${lbl}<select name="f_${f.k}">${optsOf(f).map(o => `<option value="${esc(o.v)}" ${String(o.v) === String(v) ? "selected" : ""}>${esc(o.l)}</option>`).join("")}</select></label>`;
    case "multi": return `<fieldset class="${cls}"><legend>${esc(f.l)}</legend><div class="chk">${optsOf(f).map(o => `<label><input type="checkbox" name="f_${f.k}" value="${esc(o.v)}" ${(v || []).includes(o.v) ? "checked" : ""}> ${esc(o.l)}</label>`).join("") || '<span class="muted">No hay opciones disponibles.</span>'}</div></fieldset>`;
    case "ro": return `<div class="${cls}">${lbl}<div class="ro">${esc(v)}</div></div>`;
    case "items": return `<div class="${cls}">${lbl}<table class="items"><thead><tr><th>Componente</th><th>Cantidad</th><th>Precio unitario (USD)</th><th>Unidad</th><th></th></tr></thead><tbody id="items-body">${(v || []).map(itemRow).join("")}</tbody></table>
      <button type="button" class="ib" data-act="item-add">＋ Añadir componente</button><p class="muted" id="items-total"></p></div>`;
    case "evid": return `<fieldset class="${cls}"><legend>${esc(f.l)}</legend><div class="chk">${APP.data.evidencias.map(e => `<label><input type="checkbox" name="f_evid" value="${esc(e.id)}" ${(v || []).includes(e.id) ? "checked" : ""}> ${esc(e.id)} · ${esc(short(e.titulo, 60))}</label>`).join("") || '<span class="muted">Aún no hay evidencias en la galería.</span>'}</div>
      <div id="ev-staged" class="stg"></div><label class="btn ghost up">＋ Subir capturas<input type="file" id="ev-file" accept="image/*" multiple hidden></label><p class="note sm">No subas llaves privadas, secretos MFA, códigos QR ni códigos de emergencia. Oculta parcialmente las IP públicas.</p></fieldset>`;
    case "file": return `<div class="${cls}">${lbl}<input type="file" id="f-file" accept="image/*">${cur.data ? `<img id="f-prev" class="prev" src="${esc(cur.data)}" alt="Vista previa">` : '<img id="f-prev" class="prev" hidden alt="Vista previa">'}</div>`;
    default: return `<label class="${cls}">${lbl}<input type="${f.t === "number" ? "number" : f.t === "date" ? "date" : "text"}" name="f_${f.k}" value="${esc(v)}" ${f.min != null ? `min="${f.min}" max="${f.max}"` : ""} ${f.lockEdit && !isNew ? "readonly" : ""} class="${f.mono ? "mono" : ""}"></label>`;
  }
}
function itemsTotal() {
  const rows = $$("#items-body tr"); if (!$("#items-total")) return;
  const t = rows.reduce((a, r) => { const g = k => r.querySelector(`[data-i=${k}]`).value; return a + costoItem({ cantidad: g("cantidad"), precio: g("precio"), unidad: g("unidad") }); }, 0);
  $("#items-total").innerHTML = `Costo mensual estimado: <b>${money(t)}</b> (precios por hora × 730 h).`;
}
function openForm(key, id, preset) {
  const c = COLS[key], idk = c.idKey || "id", arr = c.single ? null : arrOf(c);
  const item = c.single ? getP(APP.data, c.path) : (id != null ? arr.find(x => x[idk] === id) : null);
  const isNew = !item, cur = JSON.parse(JSON.stringify(item || Object.assign(c.defaults ? c.defaults() : {}, preset || {})));
  APP.ui.modal = { key, id, isNew, staged: [], cur, file: null };
  const dlg = $("#dlg");
  dlg.innerHTML = `<form id="mform" novalidate><header><h3>${isNew ? "Añadir" : "Editar"} ${esc(c.s)}</h3><button type="button" class="x" data-act="close" aria-label="Cerrar">✕</button></header>
  <div class="mb fg">${c.fields.map(f => fieldHTML(f, cur, isNew)).join("")}</div><footer><p class="err" id="merr" role="alert"></p><button type="button" class="btn ghost" data-act="close">Cancelar</button><button class="btn pri" type="submit">Guardar</button></footer></form>`;
  dlg.showModal(); itemsTotal();
  const first = $("#mform input:not([readonly]):not([type=checkbox]):not([type=file]),#mform textarea"); if (first) first.focus();
}
function renderStaged() {
  const b = $("#ev-staged"); if (!b) return;
  b.innerHTML = APP.ui.modal.staged.map((s, i) => `<span class="chip stc"><img src="${s.data}" alt=""> ${esc(short(s.name, 28))} <button type="button" data-act="stg-del" data-i="${i}" aria-label="Quitar">✕</button></span>`).join("");
}
function renameRef(oldId, newId) {
  const walk = o => { if (Array.isArray(o)) o.forEach((x, i) => { if (x === oldId) o[i] = newId; else walk(x); }); else if (o && typeof o === "object") for (const k in o) if (typeof o[k] !== "string") walk(o[k]); };
  walk(APP.data);
}
function purge(id) {
  const REF = ["tareaId", "dependencia", "hito", "prueba", "riesgo", "controlCodigo", "pruebaId", "proveedor", "tarea"];
  const walk = o => {
    if (Array.isArray(o)) { for (let i = o.length - 1; i >= 0; i--) { if (o[i] === id) o.splice(i, 1); else walk(o[i]); } }
    else if (o && typeof o === "object") for (const k in o) { const v = o[k]; if (typeof v === "string") { if (v === id && REF.includes(k)) o[k] = ""; } else walk(v); }
  };
  walk(APP.data);
}
async function submitForm(e) {
  try { await submitFormInner(e); } catch (x) { if (APP.ui.modal) APP.ui.modal.busy = false; console.error(x); const m = $("#merr"); if (m) m.textContent = "Error inesperado: " + x.message; else toast("Error: " + x.message, true); }
}
async function submitFormInner(e) {
  e.preventDefault();
  const M = APP.ui.modal;
  if (!M || !COLS[M.key]) { const d = $("#dlg"); if (d && d.open) d.close(); APP.ui.modal = null; return toast("El formulario ya se había cerrado. Ábrelo de nuevo si falta algo por guardar.", true); }
  if (M.busy) return; M.busy = true;
  const c = COLS[M.key], f = e.target, idk = c.idKey || "id", err = m => { $("#merr").textContent = m; };
  const obj = Object.assign({}, M.cur);
  for (const fl of c.fields) {
    if (fl.t === "ro" || fl.t === "file") continue;
    if (fl.t === "multi" || fl.t === "evid") { obj[fl.k] = $$(`input[name="f_${fl.k}"]:checked`, f).map(x => x.value); continue; }
    if (fl.t === "items") { obj[fl.k] = $$("#items-body tr").map(r => { const g = k => r.querySelector(`[data-i=${k}]`).value; return { nombre: g("nombre").trim(), cantidad: +g("cantidad") || 0, precio: +g("precio") || 0, unidad: g("unidad") }; }).filter(i => i.nombre); continue; }
    const el = f.elements["f_" + fl.k]; if (!el) continue;
    obj[fl.k] = fl.t === "number" ? (el.value === "" ? "" : +el.value) : el.value.trim();
  }
  const miss = c.fields.filter(fl => fl.req && !["ro", "file", "multi", "evid", "items"].includes(fl.t) && (obj[fl.k] === "" || obj[fl.k] == null)).map(fl => fl.l);
  const fail = m => { M.busy = false; err(m); };
  if (miss.length) return fail("Falta completar: " + miss.join(", "));
  if (M.key === "evidencias" && M.isNew && !M.file) return fail("Adjunta la imagen de la captura.");
  const arr = c.single ? null : arrOf(c);
  if (M.isNew) { if (!c.manualId && !c.single) obj[idk] = c.idFn ? c.idFn(obj, arr) : (c.prefix ? nextId(c.prefix, arr, 2, idk) : obj[idk]); }
  const bad = c.validate && c.validate(obj, { isNew: M.isNew }); if (bad) return fail(bad);
  if (M.key === "evidencias") { if (M.file) Object.assign(obj, { data: M.file.data, w: M.file.w, h: M.file.h, nombreArchivo: M.file.name }); if (M.isNew) obj.fecha = today(); }
  for (const s of M.staged) {
    const ev = { id: nextId("E", APP.data.evidencias), titulo: `${obj.titulo || obj.id || c.s}: ${s.name}`, descripcion: "", tareaId: obj.tarea || "", controlCodigo: (obj.controles || [])[0] || "", pruebaId: M.key === "pruebas" ? obj.id : (obj.prueba || ""), fecha: today(), data: s.data, w: s.w, h: s.h, nombreArchivo: s.name };
    APP.data.evidencias.push(ev); (obj.evid = obj.evid || []).push(ev.id);
  }
  if (c.single) setP(APP.data, c.path, obj);
  else if (M.isNew) arr.push(obj);
  else {
    const i = arr.findIndex(x => x[idk] === M.id);
    if (c.idFn && obj.tipo !== M.cur.tipo) { obj.id = c.idFn(obj, arr.filter((_, j) => j !== i)); renameRef(M.id, obj.id); }
    arr[i] = obj;
  }
  $("#dlg").close(); APP.ui.modal = null; save(); render(true);
  toast(M.staged.length ? `Guardado con ${M.staged.length} evidencia(s) nueva(s). Completa su descripción en Evidencias.` : "Guardado.");
}
