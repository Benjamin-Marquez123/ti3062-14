"use strict";
/* Indicadores calculados desde los datos y verificación de completitud frente a la pauta. */
function stats() {
  const d = APP.data, by = (arr, f) => arr.reduce((a, x) => { const k = f(x) || "—"; a[k] = (a[k] || 0) + 1; return a; }, {});
  const pr = d.pruebas;
  return {
    avance: taskPct(d.tareas), tareasN: d.tareas.length, tareasEstado: by(d.tareas, t => t.estado),
    ctlN: d.controles.length, ctlImpl: d.controles.filter(c => c.estado !== "Planificado").length, ctlEstado: by(d.controles, c => c.estado), ctlCapa: by(d.controles, c => c.capa),
    prOk: pr.filter(p => p.estado === "Aprobada").length, prFail: pr.filter(p => p.estado === "Fallida").length, prPend: pr.filter(p => p.estado === "Pendiente").length, prN: pr.length,
    riesgos: d.riesgos.length, riesgosNivel: by(d.riesgos, r => r.nivel), evid: d.evidencias.length, hallazgos: d.hallazgos.length
  };
}

function checks() {
  const d = APP.data, C = [];
  const add = (grupo, t, ok, msg, go) => C.push({ grupo, t, ok: !!ok, msg: ok ? "" : msg, go });
  const evOf = (...ids) => ids.length;
  add("Portada", "Datos de portada (estudiante, N° de lista, URL del sistema y del repositorio)", ["nombre", "nn", "urlSistema", "urlRepo"].every(k => nz(d.meta[k])), "Completa los datos del proyecto.", "proyecto");
  add("Planificación", "Todas las tareas tienen rol, responsable, fechas y estado", d.tareas.length > 0 && d.tareas.every(t => t.rol && nz(t.responsable) && t.inicio && t.termino && t.estado), "Hay tareas con datos incompletos.", "planificacion");
  add("Planificación", "Hay tareas de los tres roles (administración, desarrollo y auditoría)", ROLES.every(r => d.tareas.some(t => t.rol === r)), "Falta al menos un rol.", "planificacion");
  add("Contexto y actores", "Contexto, impacto y actores con su impacto", nz(d.contexto.contexto) && nz(d.contexto.impacto) && d.actores.length > 0 && d.actores.every(a => nz(a.impacto)) && d.procesos.length > 0 && d.necesidades.length > 0, "Completa contexto, actores, procesos y necesidades.", "problematica");
  add("Características", "3 a 5 características ligadas al diseño", d.caracteristicas.length >= 3 && d.caracteristicas.length <= 5 && d.caracteristicas.every(c => nz(c.vinculoDiseno)), "Debes tener entre 3 y 5 características, cada una con su vínculo al diseño.", "problematica");
  const cats = c => d.requerimientos.some(r => r.tipo === "RNF" && r.categoria === c);
  add("Requerimientos", "RF y RNF de seguridad, disponibilidad y rendimiento", d.requerimientos.some(r => r.tipo === "RF") && ["Seguridad", "Disponibilidad", "Rendimiento"].every(cats), "Falta algún tipo o categoría de requerimiento.", "requerimientos");
  const sinCtl = d.requerimientos.filter(r => !reqControles(r.id).length && r.tipo === "RNF");
  add("Requerimientos", "Cada RNF está ligado a algún control NIST", sinCtl.length === 0, `RNF sin control: ${sinCtl.map(r => r.id).join(", ")}.`, "nist");
  add("Dependencias y limitaciones", "Dependencias y limitaciones con impacto en la arquitectura", d.dependencias.length > 0 && d.limitaciones.length > 0 && d.dependencias.every(x => nz(x.impacto)) && d.limitaciones.every(x => nz(x.impacto)), "Completa el impacto de cada una.", "requerimientos");
  const P = d.cloud.proveedores;
  add("Análisis cloud", "Al menos 2 proveedores con servicio equivalente", P.length >= 2 && P.every(p => nz(p.servicioComputo)), "Agrega proveedores y su servicio equivalente.", "cloud");
  add("Análisis cloud", "Costo mensual con fuente de la calculadora oficial", P.length > 0 && P.every(p => costoProv(p) > 0 && /^https?:\/\//.test(p.fuente || "") && p.fechaConsulta), "Falta costo, fuente o fecha de consulta en algún proveedor.", "cloud");
  add("Análisis cloud", "Beneficios, limitaciones y riesgos por proveedor", P.length > 0 && P.every(p => nz(p.beneficios) && nz(p.limitaciones) && nz(p.riesgos)), "Completa beneficios, limitaciones y riesgos.", "cloud");
  add("Análisis cloud", "Selección justificada contra los requerimientos", nz(d.cloud.seleccion.proveedor) && nz(d.cloud.seleccion.justificacion) && (d.cloud.seleccion.reqs || []).length > 0, "Falta justificación, proveedor o requerimientos asociados.", "cloud");
  add("Controles NIST", "Al menos 3 controles con riesgo, punto de aplicación, capa y requerimiento", d.controles.filter(c => nz(c.riesgo) && nz(c.punto) && c.capa && (c.reqs || []).length).length >= 3, "Completa los datos de los controles.", "nist");
  const inc = d.controles.filter(c => !(nz(c.riesgo) && nz(c.punto) && (c.reqs || []).length));
  add("Controles NIST", "Todos los controles seleccionados están completos", d.controles.length > 0 && inc.length === 0, `Incompletos: ${inc.map(c => c.codigo).join(", ")}.`, "nist");
  add("Controles NIST", "Las cuatro capas tienen controles y rol técnico", CAPAS.every(c => d.controles.some(x => x.capa === c) && nz((d.capas.find(k => k.capa === c) || {}).rolTecnico)), "Alguna capa no tiene controles o rol técnico.", "nist");
  add("Controles NIST", "Componentes con control de acceso (usuarios, roles, API, BD)", ["Usuarios", "Roles", "API / endpoints", "Base de datos"].every(t => d.componentes.some(c => c.tipo === t && nz(c.controlAcceso))), "Faltan componentes de acceso.", "nist");
  add("Implementación", "Bitácora con fecha, responsable y evidencia", d.bitacora.length > 0 && d.bitacora.every(b => b.fecha && nz(b.responsable) && (b.evid || []).length), "Hay registros sin evidencia adjunta o sin responsable.", "implementacion");
  add("Implementación", "Reglas de Security Groups registradas", d.sg.length >= 4, "Registra las reglas de la pauta.", "implementacion");
  const A = d.disponibilidad;
  add("Disponibilidad", "Zona de disponibilidad justificada, respaldo, restauración y snapshots", ["zona", "justificacion", "respaldo", "restauracion", "snapshots"].every(k => nz(A[k])), "Completa la sección de disponibilidad.", "implementacion");
  const evBad = d.evidencias.filter(e => !(nz(e.titulo) && nz(e.descripcion) && (e.tareaId || e.controlCodigo || e.pruebaId) && e.data));
  add("Evidencias", "Cada evidencia tiene título, descripción, referencia e imagen", d.evidencias.length > 0 && evBad.length === 0, d.evidencias.length ? `Incompletas: ${evBad.map(e => e.id).join(", ")}.` : "Aún no hay evidencias.", "evidencias");
  const pa = d.pruebas.filter(p => p.tipo === "Prueba de la pauta"), pres = d.pruebas.filter(p => p.estado !== "Pendiente" && nz(p.obtenido) && (p.evid || []).length);
  add("Validación", "Las 8 pruebas de la pauta ejecutadas, con resultado y captura", pa.length >= 8 && pa.every(p => p.estado !== "Pendiente" && nz(p.obtenido) && (p.evid || []).length), "Ejecuta y documenta las pruebas P1 a P8.", "validacion");
  add("Validación", "Verificaciones de varios controles (roles, MFA, ACL, cifrado)", d.pruebas.filter(p => p.tipo === "Verificación de control" && p.estado !== "Pendiente").length >= 3, "Ejecuta más verificaciones de controles.", "validacion");
  const hz = d.hallazgos.filter(h => !(h.clasificacion && (h.reqs || []).length && (h.controles || []).length && nz(h.riesgo || h.impacto)));
  add("Validación", "Hallazgos clasificados y vinculados a RF/RNF y a NIST", d.hallazgos.length > 0 && hz.length === 0, d.hallazgos.length ? `Incompletos: ${hz.map(h => h.id).join(", ")}.` : "Registra los hallazgos.", "validacion");
  add("Evaluación final", "Análisis CIA con controles e impacto operativo", d.cia.length === 3 && d.cia.every(c => (c.controles || []).length && nz(c.impactoOperativo)), "Completa la confidencialidad, integridad y disponibilidad.", "cierre");
  add("Evaluación final", "Riesgos residuales con impacto", d.riesgos.length > 0 && d.riesgos.every(r => nz(r.impacto)), "Registra los riesgos y su impacto.", "cierre");
  const sinM = d.riesgos.filter(r => !d.mejoras.some(m => m.riesgo === r.id && (m.controles || []).length));
  add("Evaluación final", "Cada riesgo residual tiene una mejora con control NIST", d.riesgos.length > 0 && sinM.length === 0, `Sin mejora: ${sinM.map(r => r.id).join(", ")}.`, "cierre");
  add("Evaluación final", "Gobierno TI: identidad, acceso, monitoreo, continuidad y respaldo", d.gobti.length >= 5 && d.gobti.every(g => nz(g.coherencia)), "Completa los cinco dominios.", "cierre");
  return C;
}

function dashboardHTML() {
  const s = stats(), ch = checks(), ok = ch.filter(c => c.ok).length, pct = Math.round(100 * ok / ch.length);
  const kpi = (v, l, sub) => `<div class="kpi"><b>${v}</b><span>${l}</span><small>${sub || ""}</small></div>`;
  const bars = (obj, order) => (order || Object.keys(obj)).map(k => `<div class="hb"><span>${esc(k)}</span><div class="bar"><i style="width:${(obj[k] || 0) / Math.max(1, ...Object.values(obj)) * 100}%"></i></div><b>${obj[k] || 0}</b></div>`).join("");
  const groups = {}; ch.forEach(c => (groups[c.grupo] = groups[c.grupo] || []).push(c));
  return `<section class="card"><header class="ch"><h2>Panel de resumen</h2><span class="muted">Se calcula automáticamente desde los datos registrados</span></header>
  <div class="kpis">${kpi(s.avance + " %", "Avance del proyecto", `${s.tareasEstado.Completada || 0} de ${s.tareasN} tareas completadas`)}
  ${kpi(`${s.ctlImpl} / ${s.ctlN}`, "Controles implementados o validados", `${s.ctlEstado.Planificado || 0} planificados`)}
  ${kpi(`${s.prOk} / ${s.prFail}`, "Pruebas aprobadas / fallidas", `${s.prPend} pendientes de ${s.prN}`)}
  ${kpi(s.riesgos, "Riesgos residuales", `Alto: ${s.riesgosNivel.Alto || 0} · Medio: ${s.riesgosNivel.Medio || 0} · Bajo: ${s.riesgosNivel.Bajo || 0}`)}
  ${kpi(s.evid, "Evidencias adjuntas", `${s.hallazgos} hallazgos registrados`)}</div></section>
  <div class="grid2"><section class="card"><h3>Tareas por estado</h3>${bars(s.tareasEstado, ESTADO_T)}</section>
  <section class="card"><h3>Controles por capa</h3>${bars(s.ctlCapa, CAPAS)}</section></div>
  <section class="card"><header class="ch"><h2>Verificación frente a la pauta</h2><span class="${pct === 100 ? "okc" : "muted"}"><b>${ok} de ${ch.length}</b> comprobaciones cumplidas (${pct} %)</span></header>
  <p class="muted">Lo que no esté evidenciado se considera no realizado. Cada punto pendiente lleva a la sección donde se completa.</p>
  ${Object.keys(groups).map(g => `<div class="grp"><h4>${esc(g)}</h4>${groups[g].map(c => `<div class="chk ${c.ok ? "ok" : "no"}"><span class="ic">${c.ok ? "✓" : "!"}</span><div><span>${esc(c.t)}</span>${c.ok ? "" : `<small>${esc(c.msg)} <a href="#${c.go}">Ir a la sección</a></small>`}</div></div>`).join("")}</div>`).join("")}</section>`;
}
