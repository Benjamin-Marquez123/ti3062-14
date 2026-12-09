"use strict";
/* Generador del documento técnico: construye el PDF solo a partir de APP.data (pdf-lib, sin textos fijos de contenido). */
async function buildPDF(opts = {}) {
  const { PDFDocument, StandardFonts, rgb } = PDFLib, d = APP.data, meta = d.meta, inf = d.infra;
  const doc = await PDFDocument.create();
  const F = { r: await doc.embedFont(StandardFonts.Helvetica), b: await doc.embedFont(StandardFonts.HelveticaBold), i: await doc.embedFont(StandardFonts.HelveticaOblique), m: await doc.embedFont(StandardFonts.Courier) };
  const W = 595.28, H = 841.89, M = 52, TOP = 72, BOT = 58, CW = W - 2 * M;
  const C = { navy: rgb(.06, .11, .2), acc: rgb(.05, .45, .55), txt: rgb(.1, .12, .16), mut: rgb(.4, .43, .5), line: rgb(.8, .83, .88), zebra: rgb(.95, .96, .98), white: rgb(1, 1, 1),
    a: rgb(.15, .4, .75), dv: rgb(.05, .55, .45), u: rgb(.85, .5, .1), tint: rgb(.9, .96, .95), tint2: rgb(.9, .93, .99) };
  let page, y = TOP; const toc = [];

  /* ---- texto seguro para las fuentes estándar (WinAnsi) ---- */
  const OKX = new Set([8364, 8218, 402, 8222, 8230, 8224, 8225, 710, 8240, 352, 8249, 338, 381, 8216, 8217, 8220, 8221, 8226, 8211, 8212, 732, 8482, 353, 8250, 339, 382, 376]);
  const san = s => { s = String(s == null ? "" : s).replace(/\r/g, "").replace(/\t/g, "  ").replace(/→/g, "->").replace(/≥/g, ">=").replace(/≤/g, "<=").replace(/[✓✔]/g, "OK").replace(/[✗✕]/g, "X").replace(/\u2009|\u200b/g, " ");
    let o = ""; for (const ch of s) { const c = ch.codePointAt(0); o += (c === 10 || (c >= 32 && c <= 126) || (c >= 160 && c <= 255) || OKX.has(c)) ? ch : "?"; } return o; };
  const KEEP = ["8.8.8.8", "1.1.1.1", "8.8.4.4"];
  const mask = s => opts.maskIp === false ? s : String(s).replace(/\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b/g, (m, a, b) => {
    a = +a; b = +b; if (a === 0 || a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || KEEP.includes(m)) return m; return `${a}.${b}.xxx.xxx`; });
  const T = s => san(mask(s == null ? "" : s));
  const list = a => (a && a.length ? a.join(", ") : "—");
  const nn = meta.nn || "NN";

  /* ---- layout básico ---- */
  const newPage = () => { page = doc.addPage([W, H]); y = TOP; return page; };
  const ensure = h => { if (y + h > H - BOT) newPage(); };
  const wrap = (s, font, size, maxW) => {
    const out = []; maxW = Math.max(maxW, size * 2);
    String(s).split("\n").forEach(par => {
      const words = par.split(/\s+/).filter(Boolean); if (!words.length) { out.push(""); return; }
      let line = "";
      for (let w of words) {
        while (w.length > 1 && font.widthOfTextAtSize(w, size) > maxW) { let cut = w.length; while (cut > 1 && font.widthOfTextAtSize(w.slice(0, cut), size) > maxW) cut--; if (line) { out.push(line); line = ""; } out.push(w.slice(0, cut)); w = w.slice(cut); }
        const t = line ? line + " " + w : w;
        if (font.widthOfTextAtSize(t, size) <= maxW) line = t; else { out.push(line); line = w; }
      }
      out.push(line);
    });
    return out;
  };
  const fit = (s, font, size, maxW) => { s = String(s); if (font.widthOfTextAtSize(s, size) <= maxW) return s; while (s.length > 1 && font.widthOfTextAtSize(s + "...", size) > maxW) s = s.slice(0, -1); return s + "..."; };
  const put = (s, x, yTop, size, font, color) => page.drawText(s, { x, y: H - yTop - size, size, font, color });
  function para(s, o = {}) {
    const size = o.size || 9.5, font = o.font || F.r, lh = size * 1.4, x = M + (o.indent || 0);
    s = T(s); if (!s.trim()) { para("—", { ...o, color: C.mut }); return; }
    wrap(s, font, size, CW - (o.indent || 0)).forEach(ln => { ensure(lh); put(ln, x, y, size, font, o.color || C.txt); y += lh; });
    y += o.gap == null ? 5 : o.gap;
  }
  const kv = (k, v) => { const lh = 13; ensure(lh * 2); put(T(k), M, y, 8, F.b, C.mut); y += 10; para(v, { size: 9.5, gap: 3 }); };
  function h1(num, title) {
    newPage(); toc.push({ n: num, t: title, p: doc.getPageCount() });
    page.drawRectangle({ x: M, y: H - y - 28, width: 4, height: 28, color: C.acc });
    put(num, M + 12, y + 2, 22, F.b, C.acc); put(T(title), M + 44, y + 4, 19, F.b, C.navy);
    page.drawLine({ start: { x: M, y: H - y - 40 }, end: { x: W - M, y: H - y - 40 }, thickness: .8, color: C.line }); y += 54;
  }
  const h2 = s => { ensure(84); y += 6; put(T(s), M, y, 12, F.b, C.navy); y += 17; page.drawLine({ start: { x: M, y: H - y }, end: { x: M + 60, y: H - y }, thickness: 1.5, color: C.acc }); y += 8; };
  const h3 = s => { ensure(34); put(T(s), M, y, 10, F.b, C.acc); y += 15; };

  /* ---- tablas con corte de página y encabezado repetido ---- */
  function table(cols, rows, o = {}) {
    if (!rows.length) { para("Sin registros.", { font: F.i, color: C.mut }); return; }
    const fs = o.fs || 7.6, lh = fs * 1.3, pad = 3.5;
    /* anchos: se respetan las proporciones, pero ninguna columna queda más angosta que su palabra más larga */
    const wordW = (v, f) => T(v == null ? "" : v).split(/\s+/).reduce((m, w) => Math.max(m, f.widthOfTextAtSize(w, fs)), 0);
    const minW = cols.map((c, i) => Math.min(Math.max(wordW(c.h, F.b), ...rows.map(r => wordW(r[i], c.m ? F.m : F.r))) + 2 * pad + 1, CW * .4));
    { const sm = minW.reduce((a, b) => a + b, 0); if (sm > CW * .98) minW.forEach((m, i) => { minW[i] = m * CW * .98 / sm; }); }
    let widths = cols.map(c => c.w * CW), need = 0;
    widths = widths.map((w, i) => { if (w < minW[i]) { need += minW[i] - w; return minW[i]; } return w; });
    if (need > 0) { const slack = widths.map((w, i) => Math.max(0, w - minW[i])), tot = slack.reduce((a, b) => a + b, 0) || 1; widths = widths.map((w, i) => w - need * slack[i] / tot); }
    const cell = (v, i, bold) => wrap(T(v == null ? "" : v), bold ? F.b : (cols[i].m ? F.m : F.r), fs, widths[i] - 2 * pad);
    const head = cols.map((c, i) => cell(c.h, i, true));
    const drawRow = (lines, kind, z) => {
      const n = Math.max(1, ...lines.map(l => l.length)); let idx = 0;
      while (idx < n) {
        let k = Math.floor((H - BOT - y - 2 * pad) / lh);
        if (k < 1 || (idx === 0 && n > 1 && k < 2 && y > TOP + 60)) { newPage(); if (kind !== "head") drawRow(head, "head"); continue; }
        k = Math.min(k, n - idx); const h = k * lh + 2 * pad;
        if (kind === "head") page.drawRectangle({ x: M, y: H - y - h, width: CW, height: h, color: C.navy });
        else if (z) page.drawRectangle({ x: M, y: H - y - h, width: CW, height: h, color: C.zebra });
        let x = M;
        cols.forEach((c, i) => { lines[i].slice(idx, idx + k).forEach((ln, j) => { if (ln) page.drawText(ln, { x: x + pad, y: H - y - pad - fs - j * lh, size: fs, font: kind === "head" ? F.b : (c.m ? F.m : (c.b ? F.b : F.r)), color: kind === "head" ? C.white : C.txt }); }); x += widths[i]; });
        page.drawLine({ start: { x: M, y: H - y - h }, end: { x: M + CW, y: H - y - h }, thickness: .4, color: C.line });
        y += h; idx += k;
      }
    };
    ensure(lh * 4 + pad * 4); drawRow(head, "head");
    rows.forEach((r, ri) => drawRow(r.map((v, i) => cell(v, i)), "row", ri % 2 === 1));
    y += 8;
  }

  /* ---- imágenes de evidencias ---- */
  const imgs = {};
  if (opts.evidencias !== false) for (const e of d.evidencias) {
    if (!e.data || !e.data.startsWith("data:image/")) continue;
    try { const b64 = e.data.split(",")[1], bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); imgs[e.id] = e.data.startsWith("data:image/png") ? await doc.embedPng(bytes) : await doc.embedJpg(bytes); } catch (_) { /* imagen ilegible: se omite */ }
  }
  function figure(e) {
    const img = imgs[e.id], maxW = CW * .82, maxH = 250;
    const cap = `Figura ${e.id} · ${e.titulo || ""}`, refs = [e.tareaId && "Tarea " + e.tareaId, e.controlCodigo && "Control " + e.controlCodigo, e.pruebaId && "Prueba " + e.pruebaId].filter(Boolean).join(" · ");
    const capL = wrap(T(cap), F.b, 9, CW), dL = wrap(T(e.descripcion || ""), F.r, 8.5, CW), rL = wrap(T("Referencia: " + (refs || "sin referencia") + (e.fecha ? " · " + fdate(e.fecha) : "")), F.i, 8, CW);
    let iw = 0, ih = 0; if (img) { const s = Math.min(maxW / img.width, maxH / img.height); iw = img.width * s; ih = img.height * s; }
    ensure(capL.length * 12 + dL.length * 11.5 + rL.length * 11 + ih + 22);
    capL.forEach(l => { put(l, M, y, 9, F.b, C.navy); y += 12; }); dL.forEach(l => { put(l, M, y, 8.5, F.r, C.txt); y += 11.5; }); rL.forEach(l => { put(l, M, y, 8, F.i, C.mut); y += 11; }); y += 3;
    if (img) { page.drawRectangle({ x: M - 1, y: H - y - ih - 1, width: iw + 2, height: ih + 2, borderColor: C.line, borderWidth: .8 }); page.drawImage(img, { x: M, y: H - y - ih, width: iw, height: ih }); y += ih; }
    y += 14;
  }
  const evTexto = ids => (ids || []).length ? ids.join(", ") : "—";

  /* ---- cronograma ---- */
  function gantt() {
    const ts = d.tareas.filter(t => t.inicio && t.termino).sort((a, b) => a.inicio.localeCompare(b.inicio));
    if (!ts.length) { para("No hay tareas con fechas registradas.", { font: F.i, color: C.mut }); return; }
    const D = s => +new Date(s + "T00:00:00"), min = Math.min(...ts.map(t => D(t.inicio))), max = Math.max(...ts.map(t => D(t.termino))) + 864e5, span = max - min;
    const lblW = 190, x0 = M + lblW, bw = CW - lblW, rh = 11.5, col = { "administración": C.a, "desarrollo": C.dv, "auditoría": C.u };
    const axis = () => {
      ensure(40); page.drawRectangle({ x: x0, y: H - y - 14, width: bw, height: 14, color: C.zebra });
      put(T(new Date(min).toLocaleDateString("es-CL", { month: "short", year: "2-digit" })), x0 + 2, y + 3, 6.5, F.r, C.mut);
      for (let t = new Date(new Date(min).getFullYear(), new Date(min).getMonth(), 1); +t <= max; t = new Date(t.getFullYear(), t.getMonth() + 1, 1)) {
        if (+t < min) continue; const x = x0 + (+t - min) / span * bw; page.drawLine({ start: { x, y: H - y }, end: { x, y: H - y - 14 }, thickness: .5, color: C.line });
        put(T(t.toLocaleDateString("es-CL", { month: "short", year: "2-digit" })), x + 2, y + 3, 6.5, F.r, C.mut);
      }
      y += 16;
    };
    axis();
    ts.forEach(t => {
      if (y + rh > H - BOT) { newPage(); axis(); }
      put(T(fit(`${t.id} ${t.titulo}`, F.r, 6.8, lblW - 6)), M, y + 2, 6.8, F.r, C.txt);
      page.drawRectangle({ x: x0, y: H - y - rh + 1, width: bw, height: rh - 2, color: rgb(.975, .98, .99) });
      const bx = x0 + (D(t.inicio) - min) / span * bw, bwid = Math.max(3, (D(t.termino) + 864e5 - D(t.inicio)) / span * bw);
      page.drawRectangle({ x: bx, y: H - y - rh + 2.5, width: bwid, height: rh - 5, color: col[t.rol] || C.dv, opacity: t.estado === "Completada" ? 1 : t.estado === "En curso" ? .7 : .38 });
      y += rh;
    });
    y += 6; ensure(14); let lx = M;
    [["administración", C.a], ["desarrollo", C.dv], ["auditoría", C.u]].forEach(([n, c]) => { page.drawRectangle({ x: lx, y: H - y - 8, width: 8, height: 8, color: c }); put(n, lx + 12, y, 7.5, F.r, C.mut); lx += 90; });
    put("Color intenso: completada · medio: en curso · tenue: pendiente", lx, y, 7.5, F.i, C.mut); y += 16;
  }

  /* ---- topología ---- */
  function topology() {
    ensure(215); const top = H - y;
    const box = (x, yt, w, h, o) => { page.drawRectangle({ x, y: yt - h, width: w, height: h, color: o.fill, borderColor: o.border, borderWidth: 1, borderDashArray: o.dash ? [4, 3] : undefined });
      (o.lines || []).forEach((ln, i) => page.drawText(T(fit(ln, i ? F.r : F.b, i ? 7.5 : 8.5, w - 8)), { x: x + 5, y: yt - 12 - i * 11, size: i ? 7.5 : 8.5, font: i ? F.r : F.b, color: o.tx || C.navy })); };
    const ln = (x1, y1, x2, y2, dash) => page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 1.2, color: C.acc, dashArray: dash ? [3, 3] : undefined });
    box(M, top - 8, 80, 34, { fill: C.zebra, border: C.mut, lines: ["Internet"] });
    box(M + 118, top - 8, 100, 34, { fill: rgb(1, .95, .85), border: C.u, lines: [inf.igw || "Internet Gateway", "Ruta 0.0.0.0/0"] });
    ln(M + 80, top - 25, M + 118, top - 25);
    box(M, top - 56, CW, 148, { fill: rgb(.985, .99, 1), border: C.a, dash: 1, lines: [`${inf.vpcNombre || "VPC"}  ${inf.vpcCidr || ""}`, inf.region ? "Región " + inf.region : ""] });
    box(M + 14, top - 86, 228, 100, { fill: C.tint, border: C.dv, lines: [`Subred pública ${inf.subredPublica || ""}`, "Ruta 0.0.0.0/0 al Internet Gateway"] });
    box(M + 28, top - 118, 200, 56, { fill: C.white, border: C.dv, lines: [`EC2 ${inf.hostWeb || "web"}`, inf.ipWeb || "", "Ubuntu · Nginx · Gunicorn · Django", "HTTP/HTTPS · SSH"] });
    box(M + 276, top - 86, 200, 100, { fill: C.tint2, border: C.a, lines: [`Subred privada ${inf.subredPrivada || ""}`, "Sin ruta a Internet · sin IP pública"] });
    box(M + 286, top - 118, 180, 56, { fill: C.white, border: C.a, lines: [`EC2 ${inf.hostBd || "bd"}`, inf.ipBd || "", "Ubuntu · PostgreSQL", "Volumen LUKS /respaldos"] });
    ln(M + 168, top - 42, M + 168, top - 86); ln(M + 228, top - 146, M + 286, top - 146, true);
    page.drawText("BD (5432)", { x: M + 236, y: top - 140, size: 6.5, font: F.i, color: C.mut }); page.drawText("solo interno", { x: M + 232, y: top - 160, size: 6.5, font: F.i, color: C.mut });
    y += 220;
  }

  /* ---- Portada ---- */
  (function cover() {
    page = doc.addPage([W, H]);
    page.drawRectangle({ x: 0, y: H - 470, width: W, height: 470, color: C.navy });
    page.drawRectangle({ x: 0, y: H - 470, width: W, height: 6, color: C.acc });
    page.drawText(T(`${meta.institucion || ""}  ·  Sede ${meta.sede || ""}`).toUpperCase(), { x: M, y: H - 70, size: 9.5, font: F.b, color: rgb(.62, .78, .86) });
    page.drawText(T(`${meta.asignatura || ""}  ·  Proyecto integrador`).toUpperCase(), { x: M, y: H - 86, size: 9.5, font: F.r, color: rgb(.62, .78, .86) });
    let ty = 170; wrap(T(meta.titulo || "Documento técnico"), F.b, 27, CW).forEach(l => { page.drawText(l, { x: M, y: H - ty, size: 27, font: F.b, color: C.white }); ty += 34; });
    page.drawRectangle({ x: M, y: H - ty - 6, width: 70, height: 4, color: rgb(.35, .78, .85) });
    page.drawText("Documento técnico generado por el sistema de gestión del proyecto", { x: M, y: H - ty - 32, size: 11, font: F.i, color: rgb(.8, .88, .93) });
    let cy = 510; const row = (k, v) => { if (!String(v || "").trim()) return; page.drawText(T(k).toUpperCase(), { x: M, y: H - cy, size: 7.5, font: F.b, color: C.mut }); cy += 13;
      wrap(T(v), F.r, 11, CW).forEach(l => { page.drawText(l, { x: M, y: H - cy, size: 11, font: F.r, color: C.txt }); cy += 15; }); cy += 7; };
    row("Estudiante", meta.nombre); row("Número de lista", meta.nn); row("Carrera", meta.carrera); row("Docente", meta.docente);
    row("Fecha de generación", new Date().toLocaleString("es-CL", { dateStyle: "long", timeStyle: "short" }));
    row("URL del sistema", meta.urlSistema); row("URL del repositorio", meta.urlRepo); row("Aplicación del caso", meta.urlApp);
  })();
  newPage(); // página 2: contenido (se completa al final)

  /* ---- 1. Planificación y gestión ---- */
  h1("1", "Planificación y gestión");
  const pct = taskPct(d.tareas), est = {}; d.tareas.forEach(t => est[t.estado] = (est[t.estado] || 0) + 1);
  h2("Avance del proyecto");
  para(`Avance global: ${pct} % (${d.tareas.length} tareas: ${Object.entries(est).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(", ") || "sin tareas"}). Una tarea completada aporta 100 % y una en curso 50 %.`);
  table([{ h: "ID", w: .07, m: 1 }, { h: "Hito", w: .35 }, { h: "Descripción", w: .33 }, { h: "Fecha objetivo", w: .13 }, { h: "Avance", w: .12 }], d.hitos.map(h => [h.id, h.titulo, h.descripcion, fdate(h.fecha), hitoPct(h.id) + " %"]));
  h2("Tareas por rol responsable");
  ROLES.forEach(r => { const ts = d.tareas.filter(t => t.rol === r); h3(`Rol ${r} (${ts.length} tareas)`);
    table([{ h: "ID", w: .06, m: 1 }, { h: "Tarea", w: .31 }, { h: "Hito", w: .06, m: 1 }, { h: "Responsable", w: .15 }, { h: "Inicio", w: .1 }, { h: "Término", w: .1 }, { h: "Depende de", w: .08, m: 1 }, { h: "Estado", w: .14 }],
      ts.map(t => [t.id, t.titulo, t.hito, t.responsable, fdate(t.inicio), fdate(t.termino), t.dependencia || "—", t.estado])); });
  h2("Cronograma"); gantt();

  /* ---- 2. Problemática ---- */
  h1("2", "Problemática, características y requerimientos");
  h2("Contexto"); para(d.contexto.contexto); h2("Impacto del problema"); para(d.contexto.impacto);
  h2("Actores y necesidades");
  table([{ h: "ID", w: .06, m: 1 }, { h: "Actor", w: .22 }, { h: "Rol", w: .14 }, { h: "Necesidad", w: .29 }, { h: "Impacto", w: .29 }], d.actores.map(a => [a.id, a.nombre, a.rol, a.necesidad, a.impacto]));
  h2("Procesos afectados");
  table([{ h: "ID", w: .07, m: 1 }, { h: "Proceso", w: .22 }, { h: "Descripción", w: .37 }, { h: "Afectación", w: .34 }], d.procesos.map(a => [a.id, a.nombre, a.descripcion, a.impacto]));
  h2("Necesidades críticas");
  table([{ h: "ID", w: .06, m: 1 }, { h: "Necesidad", w: .26 }, { h: "Descripción", w: .54 }, { h: "Prioridad", w: .14 }], d.necesidades.map(a => [a.id, a.titulo, a.descripcion, a.prioridad]));
  h2("Características clave del problema");
  table([{ h: "ID", w: .07, m: 1 }, { h: "Característica", w: .22 }, { h: "Descripción", w: .37 }, { h: "Vínculo con el diseño", w: .34 }], d.caracteristicas.map(a => [a.id, a.titulo, a.descripcion, a.vinculoDiseno]));
  h2("Requerimientos funcionales");
  table([{ h: "ID", w: .09, m: 1 }, { h: "Descripción", w: .66 }, { h: "Controles NIST asociados", w: .25, m: 1 }], d.requerimientos.filter(r => r.tipo === "RF").map(r => [r.id, r.descripcion, list(reqControles(r.id))]));
  h2("Requerimientos no funcionales");
  table([{ h: "ID", w: .09, m: 1 }, { h: "Categoría", w: .13 }, { h: "Descripción", w: .53 }, { h: "Controles NIST asociados", w: .25, m: 1 }], d.requerimientos.filter(r => r.tipo === "RNF").map(r => [r.id, r.categoria, r.descripcion, list(reqControles(r.id))]));
  h2("Dependencias");
  table([{ h: "ID", w: .06, m: 1 }, { h: "Dependencia", w: .25 }, { h: "Descripción", w: .31 }, { h: "Impacto en la arquitectura", w: .38 }], d.dependencias.map(a => [a.id, a.nombre, a.descripcion, a.impacto]));
  h2("Limitaciones");
  table([{ h: "ID", w: .06, m: 1 }, { h: "Limitación", w: .22 }, { h: "Descripción", w: .24 }, { h: "Impacto en la arquitectura", w: .25 }, { h: "Mitigación", w: .23 }], d.limitaciones.map(a => [a.id, a.nombre, a.descripcion, a.impacto, a.mitigacion]));

  /* ---- 3. Alternativas cloud ---- */
  h1("3", "Alternativas cloud y selección");
  const P = d.cloud.proveedores, K = d.cloud.criterios;
  h2("Tabla comparativa de alternativas");
  table([{ h: "Proveedor", w: .12, b: 1 }, { h: "Servicio equivalente", w: .22 }, { h: "Seguridad", w: .22 }, { h: "Disponibilidad", w: .22 }, { h: "Costo mensual", w: .22 }],
    P.map(p => [p.proveedor, `Cómputo: ${p.servicioComputo || "—"}\nBase de datos: ${p.servicioBd || "—"}`, p.seguridad, p.disponibilidad, `${money(costoProv(p))}\nFuente: ${p.fuente || "—"}${p.fechaConsulta ? "\nConsultado: " + fdate(p.fechaConsulta) : ""}`]));
  h2("Beneficios, limitaciones y riesgos");
  table([{ h: "Proveedor", w: .14, b: 1 }, { h: "Beneficios", w: .29 }, { h: "Limitaciones", w: .29 }, { h: "Riesgos", w: .28 }], P.map(p => [p.proveedor, p.beneficios, p.limitaciones, p.riesgos]));
  h2("Costo mensual estimado");
  para("El costo mensual se calcula con los precios registrados desde la calculadora oficial de cada proveedor (precio por hora × 730 horas, o precio por mes).", { size: 8.5, color: C.mut });
  P.forEach(p => { h3(`${p.proveedor}: ${money(costoProv(p))} al mes`);
    table([{ h: "Componente", w: .4 }, { h: "Cantidad", w: .12 }, { h: "Precio unitario (USD)", w: .18 }, { h: "Unidad", w: .1 }, { h: "Mensual (USD)", w: .2 }], (p.items || []).map(i => [i.nombre, i.cantidad, i.precio, i.unidad === "hora" ? "hora" : "mes", costoItem(i).toFixed(2)])); });
  if (P.length && K.length) { h2("Matriz de decisión");
    table([{ h: "Criterio", w: .4 }, { h: "Peso", w: .1 }, ...P.map(p => ({ h: p.proveedor, w: .5 / P.length }))], [...K.map(k => [k.nombre, k.peso, ...P.map(p => (p.scores || {})[k.id] ?? "—")]), ["Total ponderado (0 a 100)", "", ...P.map(p => scoreTotal(p))]]); }
  h2("Selección y justificación");
  const sp = P.find(p => p.id === d.cloud.seleccion.proveedor);
  kv("Proveedor seleccionado", sp ? sp.proveedor : "Sin seleccionar"); kv("Justificación", d.cloud.seleccion.justificacion); kv("Requerimientos que respalda", list(d.cloud.seleccion.reqs));

  /* ---- 4. Controles NIST ---- */
  h1("4", "Controles NIST SP 800-53 Rev. 5");
  h2("Componentes con control de acceso");
  table([{ h: "ID", w: .06, m: 1 }, { h: "Componente", w: .17 }, { h: "Tipo", w: .1 }, { h: "Control de acceso", w: .3 }, { h: "Rol protector", w: .21 }, { h: "NIST", w: .16, m: 1 }], d.componentes.map(c => [c.id, c.nombre, c.tipo, c.controlAcceso, c.rolProtector, list(c.controles)]));
  h2("Controles seleccionados");
  const ctls = [...d.controles].sort((a, b) => CAPAS.indexOf(a.capa) - CAPAS.indexOf(b.capa) || a.codigo.localeCompare(b.codigo, "es", { numeric: true }));
  table([{ h: "Código", w: .08, m: 1 }, { h: "Control", w: .15 }, { h: "Capa", w: .08 }, { h: "Estado", w: .09 }, { h: "Riesgo que mitiga", w: .2 }, { h: "Punto de aplicación", w: .26 }, { h: "Req.", w: .14, m: 1 }], ctls.map(c => [c.codigo, c.nombre, c.capa, c.estado, c.riesgo, c.punto, list(c.reqs)]), { fs: 7.2 });
  h2("Descripción y justificación de los controles");
  table([{ h: "Código", w: .09, m: 1 }, { h: "Qué exige el control", w: .45 }, { h: "Justificación e impacto", w: .46 }], ctls.map(c => [c.codigo, c.descripcion, [c.justificacion, c.impacto && "Impacto: " + c.impacto].filter(Boolean).join("\n") || "—"]));
  h2("Integración por capas");
  table([{ h: "Capa", w: .13, b: 1 }, { h: "Rol técnico", w: .5 }, { h: "Controles", w: .37, m: 1 }], d.capas.map(c => [c.capa, c.rolTecnico, list(d.controles.filter(x => x.capa === c.capa).map(x => x.codigo))]));

  /* ---- 5. Implementación ---- */
  h1("5", "Implementación");
  h2("Topología"); topology();
  table([{ h: "Componente", w: .3, b: 1 }, { h: "Valor", w: .7 }], [["VPC", `${inf.vpcNombre} · ${inf.vpcCidr}`], ["Subred pública", inf.subredPublica], ["Subred privada", inf.subredPrivada], ["Internet Gateway", inf.igw], ["Instancia web", `${inf.hostWeb} · ${inf.ipWeb}`], ["Instancia de base de datos", `${inf.hostBd} · ${inf.ipBd}`], ["Región / zona de disponibilidad", `${inf.region || "—"} / ${inf.az || "—"}`]]);
  h2("Security Groups");
  table([{ h: "ID", w: .07, m: 1 }, { h: "Security Group", w: .18, m: 1 }, { h: "Entrada permitida", w: .22 }, { h: "Origen", w: .26 }, { h: "Nota", w: .27 }], d.sg.map(s => [s.id, s.sg, s.entrada, s.origen, s.nota]));
  h2("Endurecimiento y configuraciones (bitácora)");
  table([{ h: "Fecha", w: .09 }, { h: "Dónde", w: .08 }, { h: "Configuración", w: .2 }, { h: "Comando o archivo", w: .23, m: 1 }, { h: "Responsable", w: .12 }, { h: "Tarea", w: .06, m: 1 }, { h: "NIST", w: .12, m: 1 }, { h: "Evid.", w: .1, m: 1 }],
    [...d.bitacora].sort((a, b) => (a.fecha || "").localeCompare(b.fecha || "")).map(b => [fdate(b.fecha), b.instancia, `${b.titulo}${b.descripcion ? "\n" + b.descripcion : ""}`, b.comando, b.responsable, b.tarea, list(b.controles), evTexto(b.evid)]), { fs: 7 });
  h2("Disponibilidad y respaldo");
  const A = d.disponibilidad; kv("Zona de disponibilidad", A.zona); kv("Justificación de la zona", A.justificacion); kv("Respaldo automatizado de la base de datos", A.respaldo); kv("Restauración probada", A.restauracion); kv("Snapshots de los volúmenes", A.snapshots);
  h2("Evidencias de implementación");
  const e5 = d.evidencias.filter(e => !e.pruebaId); if (!e5.length) para("Sin evidencias registradas.", { font: F.i, color: C.mut }); e5.forEach(figure);

  /* ---- 6. Validación ---- */
  h1("6", "Validación");
  const tcols = [{ h: "ID", w: .05, m: 1 }, { h: "Objetivo", w: .16 }, { h: "Comando ejecutado", w: .2, m: 1 }, { h: "Esperado", w: .13 }, { h: "Obtenido", w: .15 }, { h: "Estado", w: .08 }, { h: "NIST", w: .12, m: 1 }, { h: "Evid.", w: .11, m: 1 }];
  const trow = p => [p.id, p.objetivo, p.comando, p.esperado, p.obtenido || "Sin ejecutar", p.estado, list(p.controles), evTexto(p.evid)];
  h2("Pruebas de la pauta"); table(tcols, d.pruebas.filter(p => p.tipo === "Prueba de la pauta").map(trow), { fs: 7 });
  h2("Verificación de controles"); table(tcols, d.pruebas.filter(p => p.tipo === "Verificación de control").map(trow), { fs: 7 });
  h2("Hallazgos");
  table([{ h: "ID", w: .06, m: 1 }, { h: "Clasificación", w: .11 }, { h: "Hallazgo", w: .25 }, { h: "RF/RNF", w: .09, m: 1 }, { h: "NIST", w: .09, m: 1 }, { h: "Riesgo e impacto", w: .2 }, { h: "Corrección o mejora", w: .2 }],
    d.hallazgos.map(h => [h.id, h.clasificacion, `${h.titulo}\n${h.descripcion || ""}`, list(h.reqs), list(h.controles), [h.riesgo, h.impacto].filter(Boolean).join("\n"), h.correccion]), { fs: 7 });
  h2("Contraste entre requerimientos y controles NIST");
  const stateOf = r => { const ctl = reqControles(r.id), ps = d.pruebas.filter(p => (p.controles || []).some(c => ctl.includes(c))); if (!ps.length) return ["—", "Sin prueba"]; const f = ps.some(p => p.estado === "Fallida"), ok = ps.every(p => p.estado === "Aprobada"); return [ps.map(p => p.id).join(", "), f ? "Con fallas" : ok ? "Verificado" : "Pendiente"]; };
  table([{ h: "Req.", w: .09, m: 1 }, { h: "Descripción", w: .43 }, { h: "Controles NIST", w: .18, m: 1 }, { h: "Pruebas", w: .15, m: 1 }, { h: "Resultado", w: .15 }], d.requerimientos.map(r => { const s = stateOf(r); return [r.id, short(r.descripcion, 120), list(reqControles(r.id)), s[0], s[1]]; }), { fs: 7 });
  h2("Contraste de hallazgos con NIST");
  table([{ h: "Hallazgo", w: .1, m: 1 }, { h: "Control NIST", w: .2 }, { h: "Impacto sobre el control", w: .4 }, { h: "Corrección", w: .3 }], d.hallazgos.map(h => [h.id, (h.controles || []).map(c => `${c} ${(ctlByCode(c) || {}).nombre || ""}`).join("\n") || "—", h.impactoNist, h.correccion]), { fs: 7 });
  h2("Evidencias de validación");
  const e6 = d.evidencias.filter(e => e.pruebaId); if (!e6.length) para("Sin evidencias de pruebas registradas.", { font: F.i, color: C.mut }); e6.forEach(figure);

  /* ---- 7. Evaluación final ---- */
  h1("7", "Evaluación final");
  h2("Análisis CIA");
  table([{ h: "Dimensión", w: .12, b: 1 }, { h: "Protección", w: .24 }, { h: "Controles", w: .16, m: 1 }, { h: "Verificación", w: .2 }, { h: "Impacto operativo", w: .28 }], d.cia.map(c => [c.dimension, c.descripcion, list(c.controles), c.verificacion, c.impactoOperativo]));
  h2("Riesgos residuales");
  table([{ h: "ID", w: .06, m: 1 }, { h: "Riesgo", w: .2 }, { h: "Impacto en la continuidad", w: .3 }, { h: "Nivel", w: .08 }, { h: "NIST", w: .12, m: 1 }, { h: "Mitigación actual", w: .24 }], d.riesgos.map(r => [r.id, r.riesgo, r.impacto, r.nivel, list(r.controles), r.mitigacionActual]));
  h2("Coherencia con Gobierno TI");
  table([{ h: "Dominio", w: .14, b: 1 }, { h: "Coherencia", w: .4 }, { h: "Controles", w: .18, m: 1 }, { h: "Evidencia", w: .28 }], d.gobti.map(g => [g.dominio, g.coherencia, list(g.controles), g.evidencia]));
  h2("Acciones de mejora");
  table([{ h: "ID", w: .06, m: 1 }, { h: "Acción", w: .3 }, { h: "Riesgo", w: .07, m: 1 }, { h: "NIST", w: .12, m: 1 }, { h: "Gobierno TI", w: .12 }, { h: "Evidencia del impacto", w: .22 }, { h: "Estado", w: .11 }], d.mejoras.map(m => [m.id, m.accion, m.riesgo, list(m.controles), m.govDominio, m.evidenciaImpacto, m.estado]));
  if (nz(d.conclusion)) { h2("Conclusión"); para(d.conclusion); }

  /* ---- contenido (página 2), encabezados y pies ---- */
  const tp = doc.getPage(1); let ty = TOP;
  tp.drawText("Contenido", { x: M, y: H - ty - 20, size: 22, font: F.b, color: C.navy }); ty += 44;
  tp.drawLine({ start: { x: M, y: H - ty }, end: { x: W - M, y: H - ty }, thickness: .8, color: C.line }); ty += 20;
  toc.forEach(e => { const t = T(`${e.n}.  ${e.t}`); tp.drawText(t, { x: M, y: H - ty - 11, size: 12, font: F.r, color: C.txt });
    const pg = String(e.p), pw = F.r.widthOfTextAtSize(pg, 12), tw = F.r.widthOfTextAtSize(t, 12) + 8; let dx = M + tw;
    while (dx < W - M - pw - 10) { tp.drawText(".", { x: dx, y: H - ty - 11, size: 12, font: F.r, color: C.line }); dx += 5; }
    tp.drawText(pg, { x: W - M - pw, y: H - ty - 11, size: 12, font: F.b, color: C.acc }); ty += 26; });
  const total = doc.getPageCount(), fecha = new Date().toLocaleDateString("es-CL");
  for (let i = 1; i < total; i++) {
    const p = doc.getPage(i);
    p.drawText(T(fit(meta.titulo || "", F.r, 7.5, CW - 130)), { x: M, y: H - 38, size: 7.5, font: F.r, color: C.mut });
    const who = T(`N° ${nn} · ${meta.nombre || ""}`); p.drawText(who, { x: W - M - F.r.widthOfTextAtSize(who, 7.5), y: H - 38, size: 7.5, font: F.r, color: C.mut });
    p.drawLine({ start: { x: M, y: H - 46 }, end: { x: W - M, y: H - 46 }, thickness: .5, color: C.line });
    p.drawLine({ start: { x: M, y: 40 }, end: { x: W - M, y: 40 }, thickness: .5, color: C.line });
    p.drawText(T(`Generado por el sistema de gestión el ${fecha}`), { x: M, y: 28, size: 7.5, font: F.r, color: C.mut });
    const pgt = `Página ${i + 1} de ${total}`; p.drawText(pgt, { x: W - M - F.r.widthOfTextAtSize(pgt, 7.5), y: 28, size: 7.5, font: F.b, color: C.mut });
  }
  doc.setTitle(T(meta.titulo || "Documento técnico")); doc.setAuthor(T(meta.nombre || "")); doc.setSubject(T(`${meta.asignatura || ""} · N° ${nn}`)); doc.setCreator("Sistema de gestión TI3062"); doc.setProducer("pdf-lib"); doc.setCreationDate(new Date());
  return doc.save();
}
