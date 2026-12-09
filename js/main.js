"use strict";
/* Arranque, navegación y eventos (delegados). */
function nav() {
  $("#nav ul").innerHTML = SECTIONS.map((s, i) => `<li><a href="#${s.id}" data-id="${s.id}"><span class="n">${i + 1}</span>${esc(s.t)}</a></li>`).join("");
}
function route() {
  const id = (location.hash || "#resumen").slice(1);
  APP.page = SECTIONS.some(s => s.id === id) ? id : "resumen";
  $("#side").classList.remove("open"); render();
}
async function makePDF(view) {
  const st = $("#pdfst"); if (st) st.textContent = "Generando el documento…";
  try {
    const bytes = await buildPDF({ maskIp: $("#o-ip") ? $("#o-ip").checked : true, evidencias: $("#o-ev") ? $("#o-ev").checked : true });
    const blob = new Blob([bytes], { type: "application/pdf" });
    if (view) { if (APP.ui.pdfUrl) URL.revokeObjectURL(APP.ui.pdfUrl); APP.ui.pdfUrl = URL.createObjectURL(blob); const f = $("#pv"); f.hidden = false; f.src = APP.ui.pdfUrl; }
    else download(`informe-tecnico-${APP.data.meta.nn || "NN"}.pdf`, blob);
    if (st) st.textContent = `Documento generado · ${(bytes.length / 1048576).toFixed(2)} MB · ${new Date().toLocaleTimeString("es-CL")}`;
  } catch (e) { console.error(e); if (st) st.textContent = ""; toast("No se pudo generar el PDF: " + e.message, true); }
}

document.addEventListener("click", async e => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act, key = b.dataset.col, id = b.dataset.id;
  if (a === "add") return openForm(key, null, b.dataset.tipo ? { tipo: b.dataset.tipo, categoria: b.dataset.tipo === "RF" ? "Funcional" : "Seguridad" } : null);
  if (a === "edit") return openForm(key, id);
  if (a === "close") { $("#dlg").close(); APP.ui.modal = null; return; }
  if (a === "del") {
    const c = COLS[key], idk = c.idKey || "id";
    if (!confirm("¿Eliminar este registro? Se quitarán también sus referencias en otras secciones.")) return;
    const arr = arrOf(c), i = arr.findIndex(x => x[idk] === id); if (i < 0) return; arr.splice(i, 1); purge(id); save(); render(true); return toast("Registro eliminado.");
  }
  if (a === "item-add") { $("#items-body").insertAdjacentHTML("beforeend", itemRow({ cantidad: 1, precio: 0, unidad: "hora" })); return itemsTotal(); }
  if (a === "item-del") { b.closest("tr").remove(); return itemsTotal(); }
  if (a === "stg-del") { if (!APP.ui.modal) return; APP.ui.modal.staged.splice(+b.dataset.i, 1); return renderStaged(); }
  if (a === "nist-add") { const added = addControls([b.dataset.code]); render(true); if (added.length) openForm("controles", added[0]); return; }
  if (a === "nist-addsel") { const codes = [...APP.ui.nist.sel]; if (!codes.length) return toast("Marca primero uno o más controles del catálogo.", true); const added = addControls(codes); render(true); return toast(`${added.length} control(es) añadidos. Pulsa “Describir / editar” en cada uno para completar el riesgo y el punto de aplicación.`); }
  if (a === "nist-custom") return openForm("controles", null);
  if (a === "export") { exportJSON(); return toast("Archivo exportado."); }
  if (a === "import") return $("#imp").click();
  if (a === "reset") { if (!confirm("Esto reemplaza todos los datos de este navegador por los del archivo data/proyecto-" + (APP.data.meta.nn || "NN") + ".json del sitio. ¿Continuar?")) return; try { await resetFromRepo(); render(); toast("Datos restaurados desde el repositorio."); } catch (x) { toast(x.message, true); } return; }
  if (a === "pdf-view") return makePDF(true);
  if (a === "pdf-down") return makePDF(false);
  if (a === "menu") return $("#side").classList.toggle("open");
});

document.addEventListener("submit", e => { e.preventDefault(); if (e.target.matches && e.target.matches("#mform")) submitForm(e); });
window.addEventListener("unhandledrejection", e => toast("Error: " + (e.reason && e.reason.message || e.reason), true));
document.addEventListener("input", e => {
  const t = e.target;
  if (t.dataset && t.dataset.path) { setP(APP.data, t.dataset.path, t.value); save(); return; }
  if (t.dataset && t.dataset.score) { const [pid, kid] = t.dataset.score.split("|"), p = APP.data.cloud.proveedores.find(x => x.id === pid); p.scores = p.scores || {}; p.scores[kid] = t.value === "" ? "" : Math.max(0, Math.min(5, +t.value)); save(); $$("[data-total]").forEach(c => c.textContent = scoreTotal(APP.data.cloud.proveedores.find(x => x.id === c.dataset.total))); return; }
  if (t.closest && t.closest("#items-body")) return itemsTotal();
  if (t.id === "nq") { APP.ui.nist.q = t.value; $("#nist-list").innerHTML = catListHTML(); return; }
  if (t.dataset && t.dataset.sel) { const n = APP.ui.nist.sel; t.checked ? n.add(t.dataset.sel) : n.delete(t.dataset.sel); $("#nsel").textContent = n.size; }
});
document.addEventListener("change", async e => {
  const t = e.target;
  if (t.id === "nfam") { APP.ui.nist.fam = t.value; $("#nist-list").innerHTML = catListHTML(); }
  else if (t.id === "ncapa") { APP.ui.nist.capa = t.value; $("#nist-list").innerHTML = catListHTML(); }
  else if (t.id === "ev-file") { for (const f of t.files) { try { const r = await imgToData(f); if (!APP.ui.modal) break; APP.ui.modal.staged.push({ name: f.name, ...r }); } catch (x) { $("#merr").textContent = x.message; } } t.value = ""; renderStaged(); }
  else if (t.id === "f-file" && t.files[0]) { try { const r = await imgToData(t.files[0]); if (!APP.ui.modal) return; APP.ui.modal.file = { name: t.files[0].name, ...r }; const p = $("#f-prev"); p.src = r.data; p.hidden = false; } catch (x) { $("#merr").textContent = x.message; } }
  else if (t.id === "imp" && t.files[0]) {
    if (!confirm("Importar reemplaza todos los datos actuales de este navegador por los del archivo. ¿Continuar?")) { t.value = ""; return; }
    try { await importJSON(t.files[0]); render(); toast("Proyecto importado y restaurado por completo."); } catch (x) { toast(x.message, true); } t.value = "";
  }
});
/* arrastrar y soltar controles NIST */
document.addEventListener("dragstart", e => { const c = e.target.closest && e.target.closest(".ci[draggable]"); if (c) { e.dataTransfer.setData("text/plain", "nist:" + c.dataset.code); e.dataTransfer.effectAllowed = "copy"; } });
document.addEventListener("dragover", e => { const z = e.target.closest && e.target.closest("#np-app"); if (z) { e.preventDefault(); z.classList.add("over"); } });
document.addEventListener("dragleave", e => { const z = e.target.closest && e.target.closest("#np-app"); if (z && !z.contains(e.relatedTarget)) z.classList.remove("over"); });
document.addEventListener("drop", e => {
  const z = e.target.closest && e.target.closest("#np-app"); if (!z) return; e.preventDefault(); z.classList.remove("over");
  const t = e.dataTransfer.getData("text/plain"); if (!t.startsWith("nist:")) return;
  const added = addControls([t.slice(5)]); render(true); if (added.length) openForm("controles", added[0]);
});
window.addEventListener("hashchange", route);
$("#dlg").addEventListener("close", () => { if (!$("#dlg").open) APP.ui.modal = null; });

(async function init() {
  try { await loadAll(); } catch (e) { $("#main").innerHTML = `<section class="card"><h2>No se pudieron cargar los datos</h2><p>${esc(e.message)}</p><p>Abre el sitio desde un servidor web (Cloudflare Pages o <code>python -m http.server</code>), no desde un archivo local.</p></section>`; return; }
  nav(); route(); setStatus("Guardado en este navegador");
})();
