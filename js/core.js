"use strict";
/* Núcleo: estado, almacenamiento en el navegador (IndexedDB), importación/exportación JSON y utilidades. */
const APP = { data: null, cat: [], page: "resumen", ui: { modal: null, nist: { q: "", fam: "", capa: "", sel: new Set() }, pdfUrl: null } };
const DATA_URL = "data/proyecto-14.json", CAT_URL = "data/nist-catalogo.json";
const ARR_KEYS = ["hitos","tareas","actores","procesos","necesidades","caracteristicas","requerimientos","dependencias","limitaciones",
  "componentes","controles","capas","sg","bitacora","evidencias","pruebas","hallazgos","cia","riesgos","mejoras","gobti"];
const OBJ_KEYS = ["meta","infra","contexto","disponibilidad"];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const getP = (o, p) => p.split(".").reduce((a, k) => (a == null ? a : a[k]), o);
const setP = (o, p, v) => { const ks = p.split("."), l = ks.pop(); ks.reduce((a, k) => a[k], o)[l] = v; };
const fdate = s => (s && /^\d{4}-\d{2}-\d{2}$/.test(s)) ? s.split("-").reverse().join("/") : (s || "");
const today = () => new Date().toISOString().slice(0, 10);
const nz = s => String(s == null ? "" : s).trim().length > 0;

/* ---------- IndexedDB con respaldo en localStorage ---------- */
const Store = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error("sin IndexedDB"));
      const r = indexedDB.open("ti3062-14", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("kv");
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async get(k) {
    try {
      const db = await this.open();
      return await new Promise((res, rej) => { const q = db.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
    } catch (e) { try { return JSON.parse(localStorage.getItem("ti3062-" + k) || "null"); } catch (_) { return null; } }
  },
  async set(k, v) {
    try {
      const db = await this.open();
      await new Promise((res, rej) => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    } catch (e) { localStorage.setItem("ti3062-" + k, JSON.stringify(v)); }
  }
};

function ensureShape(d) {
  ARR_KEYS.forEach(k => { if (!Array.isArray(d[k])) d[k] = []; });
  OBJ_KEYS.forEach(k => { if (!d[k] || typeof d[k] !== "object") d[k] = {}; });
  d.cloud = d.cloud || {}; d.cloud.proveedores = d.cloud.proveedores || []; d.cloud.criterios = d.cloud.criterios || [];
  d.cloud.seleccion = d.cloud.seleccion || { proveedor: "", justificacion: "", reqs: [] };
  d.conclusion = d.conclusion || ""; d.schema = d.schema || 1;
  return d;
}

async function fetchJSON(url) { const r = await fetch(url, { cache: "no-store" }); if (!r.ok) throw new Error(url + ": " + r.status); return r.json(); }

async function loadAll() {
  APP.cat = await fetchJSON(CAT_URL).catch(() => []);
  let d = await Store.get("proyecto");
  if (!d) d = await fetchJSON(DATA_URL);
  APP.data = ensureShape(d);
}

let saveTimer = null;
function setStatus(t, err) { const e = $("#estado"); if (e) { e.textContent = t; e.className = err ? "err" : ""; } }
function save() {
  setStatus("Guardando…");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try { await Store.set("proyecto", APP.data); setStatus("Guardado en este navegador · " + new Date().toLocaleTimeString("es-CL")); }
    catch (e) { setStatus("No se pudo guardar: " + e.message, true); }
  }, 350);
}

function nextId(prefix, arr, pad = 2, key = "id") {
  const re = new RegExp("^" + prefix + "-?(\\d+)$");
  let m = 0;
  arr.forEach(x => { const r = re.exec(String(x[key] || "")); if (r) m = Math.max(m, +r[1]); });
  return `${prefix}-${String(m + 1).padStart(pad, "0")}`;
}

/* ---------- exportar / importar ---------- */
function download(name, blob) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function exportJSON() {
  APP.data.exportadoEn = new Date().toISOString();
  const nn = (APP.data.meta.nn || "NN");
  download(`proyecto-${nn}.json`, new Blob([JSON.stringify(APP.data, null, 1)], { type: "application/json" }));
}
async function importJSON(file) {
  const txt = await file.text();
  let d; try { d = JSON.parse(txt); } catch (e) { throw new Error("El archivo no es un JSON válido."); }
  if (!d || typeof d !== "object" || !d.meta || !Array.isArray(d.tareas) || !Array.isArray(d.controles)) throw new Error("El archivo no corresponde a un proyecto de este sistema.");
  APP.data = ensureShape(d); await Store.set("proyecto", APP.data); return d;
}
async function resetFromRepo() { APP.data = ensureShape(await fetchJSON(DATA_URL)); await Store.set("proyecto", APP.data); }

/* ---------- imágenes (evidencias) ---------- */
function imgToData(file, max = 1500, q = 0.88) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const w = Math.max(1, Math.round(im.naturalWidth * s)), h = Math.max(1, Math.round(im.naturalHeight * s));
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
      URL.revokeObjectURL(url); res({ data: c.toDataURL("image/jpeg", q), w, h });
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("No se pudo leer la imagen: " + file.name)); };
    im.src = url;
  });
}

/* ---------- cálculos compartidos ---------- */
const TASK_W = { "Completada": 1, "En curso": 0.5 };
const taskPct = ts => ts.length ? Math.round(100 * ts.reduce((a, t) => a + (TASK_W[t.estado] || 0), 0) / ts.length) : 0;
const hitoPct = id => taskPct(APP.data.tareas.filter(t => t.hito === id));
const costoItem = i => (+i.cantidad || 0) * (+i.precio || 0) * (i.unidad === "hora" ? 730 : 1);
const costoProv = p => (p.items || []).reduce((a, i) => a + costoItem(i), 0);
const money = n => "USD " + (n || 0).toLocaleString("es-CL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ctlByCode = c => APP.data.controles.find(x => x.codigo === c);
const reqControles = id => APP.data.controles.filter(c => (c.reqs || []).includes(id)).map(c => c.codigo);
const evById = id => APP.data.evidencias.find(e => e.id === id);
