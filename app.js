/* Mi Medialuna v3 — planilla de rodeo chileno. Sin dependencias externas. */
(function () {
'use strict';

/* =====================================================================
   REGLAS DE PUNTAJE  —  REVISAR contra el reglamento vigente de FEROCHI.
   Todo lo que usa la app sale de este objeto, así se corrige en un solo lugar.
   ===================================================================== */
const RULES = {
  salida: 1,
  atajadas: [
    { pts: 0, label: 'Nula' },
    { pts: 2, label: 'Cogote' },
    { pts: 3, label: 'Paleta' },
    { pts: 4, label: 'Costilla' }
  ],
  atajadaTitulos: ['1ª Atajada (adelante)', '2ª Atajada (atrás)', '3ª Atajada (final)'],
  neutros: ['Envoltura', 'Caballo derecho', 'Caballo abierto', 'Ramplazo / Raspada', 'Sin remate'],
  malos1: ['Mala entrega', 'Tijera en cancha', 'Antes de bandera', 'Machetazo', 'Bandera salida', 'Carrera incompleta', 'Golpe novillo', 'Falla apero'],
  malos2: ['Tijera 1ª atajada', 'Ida al piño', 'Animal suelto', 'Abandono salida', 'Caída jinete']
};
const MAX_BUENOS = RULES.salida + 3 * Math.max(...RULES.atajadas.map(a => a.pts));

const SERIES = [
  { id: 'libre', nombre: 'Serie Libre', cats: null },
  { id: 'criaderos', nombre: 'Serie Criaderos', cats: ['Criaderos'] },
  { id: 'caballos', nombre: 'Serie Caballos', cats: ['Caballos'] },
  { id: 'yeguas', nombre: 'Serie Yeguas', cats: ['Yeguas'] },
  { id: 'potros', nombre: 'Serie Potros', cats: ['Potros'] },
  { id: 'mixta', nombre: 'Serie Mixta', cats: ['Mixta'] },
  { id: 'champion', nombre: 'Serie de Campeones (Champion)', cats: null }
];
const CATEGORIAS = ['Criaderos', 'Caballos', 'Yeguas', 'Potros', 'Mixta'];
const ESTADOS = ['A la puerta', 'Se preparan', 'Al aguaite'];
const KEY = 'mi_medialuna_v3', OLD_KEY = 'mi_medialuna_ferochi_v2';

/* ---------- utilidades ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = (n, extra) => '<svg class="i' + (extra ? ' ' + extra : '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
const uid = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const sgn = n => (n > 0 ? '+' + n : String(n));
const first = n => String(n || '').trim().split(/\s+/)[0] || '';
const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const daysBetween = (a, b) => { const p = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((p(b) - p(a)) / 86400000); };
const serieById = id => SERIES.find(s => s.id === id) || SERIES[0];
const clone = o => JSON.parse(JSON.stringify(o));

/* ---------- datos de ejemplo ---------- */
function demoData() {
  return {
    v: 3, activeRodeoId: 'rodeo-1', activeSerie: 'champion',
    ajustes: { tema: 'auto', vibrar: true, wake: false, meta: 15, toros: 4 },
    colleras: [
      { id: 'col-1', orden: 0, criadero: 'Criadero Agua de los Campos', asociacion: 'Maipo · Centro', jinete1: 'Gonzalo Abarca', caballo1: 'Maligno II', jinete2: 'Cristóbal Cortina', caballo2: 'Timbero', categoria: 'Criaderos', puntosPrevios: 15, requisito: true, estadoPartida: 'A la puerta' },
      { id: 'col-2', orden: 1, criadero: 'Criadero Santa Isabel', asociacion: 'Valdivia · Sur', jinete1: 'Eduardo Tamayo', caballo1: 'Fantástico', jinete2: 'Juan Carlos Loaiza', caballo2: 'Dulzura', categoria: 'Criaderos', puntosPrevios: 12, requisito: true, estadoPartida: 'Se preparan' },
      { id: 'col-3', orden: 2, criadero: 'Club Gil Letelier', asociacion: 'Santiago · Centro', jinete1: 'Matías Sepúlveda', caballo1: 'Relincho', jinete2: 'Diego Pacheco', caballo2: 'Estribo', categoria: 'Caballos', puntosPrevios: 8, requisito: false, estadoPartida: 'Al aguaite' },
      { id: 'col-4', orden: 3, criadero: 'Criadero Las Callanas', asociacion: 'Melipilla · Centro', jinete1: 'José Tomás Meza', caballo1: 'Capataz', jinete2: 'Luis Huenchul', caballo2: 'Doña Dominga', categoria: 'Potros', puntosPrevios: 14, requisito: true, estadoPartida: 'Al aguaite' }
    ],
    rodeos: [
      { id: 'rodeo-1', demo: true, nombre: 'Rodeo Provincial Club Melipilla', fecha: '2026-12-19', lugar: 'Medialuna de Chocalán, Melipilla', asociacion: 'Asociación Melipilla', tipo: 'Provincial', asistire: true },
      { id: 'rodeo-2', demo: true, nombre: 'Rodeo Primera con Puntos Rancagua', fecha: '2027-01-09', lugar: 'Medialuna Monumental de Rancagua', asociacion: 'Asociación El Libertador', tipo: 'Primera con Puntos', asistire: true },
      { id: 'rodeo-3', demo: true, nombre: 'Rodeo Interasociaciones San Fernando', fecha: '2027-01-23', lugar: 'Medialuna de San Fernando', asociacion: 'Asociación Colchagua', tipo: 'Interasociaciones', asistire: false },
      { id: 'rodeo-4', demo: true, nombre: 'Zonal Sur / Clasificatorio Osorno', fecha: '2027-02-20', lugar: 'Medialuna de Osorno', asociacion: 'Asociación Osorno', tipo: 'Zonal / Clasificatorio', asistire: false }
    ],
    carreras: [
      { id: 'run-1', rodeoId: 'rodeo-1', serie: 'champion', toro: 1, colleraId: 'col-1', salida: 1, ataj: [4, 3, 3], neutros: ['', '', ''], malos: 0, motivosMalos: [], total: 11, hora: '16:10', ts: 1 },
      { id: 'run-2', rodeoId: 'rodeo-1', serie: 'champion', toro: 1, colleraId: 'col-2', salida: 1, ataj: [3, 3, 2], neutros: ['', '', ''], malos: 0, motivosMalos: [], total: 9, hora: '16:15', ts: 2 },
      { id: 'run-3', rodeoId: 'rodeo-1', serie: 'champion', toro: 1, colleraId: 'col-4', salida: 1, ataj: [4, 0, 2], neutros: ['', 'Caballo abierto', ''], malos: -1, motivosMalos: ['Tijera en cancha (-1)'], total: 6, hora: '16:21', ts: 3 }
    ]
  };
}

/* ---------- persistencia + migración ---------- */
function migrate(o) {
  const s = Object.assign({}, o);
  s.colleras = Array.isArray(o.colleras) ? o.colleras : [];
  s.rodeos = Array.isArray(o.rodeos) ? o.rodeos : [];
  s.carreras = Array.isArray(o.carreras) ? o.carreras : [];
  const byName = {}; SERIES.forEach(x => { byName[x.nombre] = x.id; });
  const sid = v => (SERIES.some(x => x.id === v) ? v : (byName[v] || 'libre'));
  s.activeSerie = sid(o.activeSerie);
  s.colleras.forEach((c, i) => {
    if (typeof c.orden !== 'number') c.orden = i;
    c.estadoPartida = ESTADOS.includes(c.estadoPartida) ? c.estadoPartida : 'Al aguaite';
    c.puntosPrevios = Number(c.puntosPrevios) || 0;
    c.requisito = !!c.requisito;
  });
  s.rodeos.forEach(r => {
    if (r.demo === undefined) r.demo = /^rodeo-[1-4]$/.test(r.id);
    delete r.estado;
  });
  s.carreras.forEach(r => {
    r.serie = sid(r.serie);
    if (!Array.isArray(r.ataj)) r.ataj = [r.atajada1 || 0, r.atajada2 || 0, r.atajada3 || 0];
    delete r.atajada1; delete r.atajada2; delete r.atajada3;
    r.neutros = r.neutros || ['', '', ''];
    r.motivosMalos = r.motivosMalos || [];
    r.malos = Number(r.malos) || 0;
    r.hora = r.hora || r.timestamp || '';
    delete r.timestamp;
    if (!r.ts) r.ts = Date.now();
  });
  s.ajustes = Object.assign({ tema: 'auto', vibrar: true, wake: false, meta: 15, toros: 4 }, o.ajustes || {});
  s.ajustes.meta = Math.max(1, Number(s.ajustes.meta) || 15);
  s.ajustes.toros = Math.min(8, Math.max(1, Number(s.ajustes.toros) || 4));
  if (!s.rodeos.some(r => r.id === s.activeRodeoId)) s.activeRodeoId = s.rodeos[0] ? s.rodeos[0].id : null;
  s.v = 3;
  return s;
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const p = JSON.parse(raw); if (p && p.colleras) return migrate(p); }
    const old = localStorage.getItem(OLD_KEY);
    if (old) { const p = JSON.parse(old); if (p && p.colleras) return migrate(p); }
  } catch (e) { console.error(e); }
  return migrate(demoData());
}
let S = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('No se pudo guardar en el teléfono (memoria llena)', { err: true }); }
}

/* ---------- estado de interfaz ---------- */
let run = newRun();
const ui = { tab: 'planilla', toro: 1, colleraSel: null, colFilter: 'Todas', rodFilter: 'proximos', glos: '' };
function newRun() { return { salida: RULES.salida, ataj: [0, 0, 0], neutros: ['', '', ''], malos: [] }; }
function runMalosSum() { return run.malos.reduce((a, m) => a + m.pts, 0); }
function runTotal() { return run.salida + run.ataj[0] + run.ataj[1] + run.ataj[2] + runMalosSum(); }

/* ---------- tema, vibración, wake lock ---------- */
const mqDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function applyTheme() {
  const t = S.ajustes.tema;
  const eff = t === 'auto' ? (mqDark && mqDark.matches ? 'dark' : 'light') : t;
  document.documentElement.setAttribute('data-theme', eff);
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', eff === 'dark' ? '#3b2319' : eff === 'sun' ? '#000000' : '#532f22');
}
if (mqDark && mqDark.addEventListener) mqDark.addEventListener('change', applyTheme);
function vib(ms) { if (S.ajustes.vibrar && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) {} } }

let wl = null;
async function syncWake() {
  try {
    const want = S.ajustes.wake && ui.tab === 'planilla' && document.visibilityState === 'visible' && 'wakeLock' in navigator;
    if (want && !wl) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); }
    else if (!want && wl) { await wl.release(); wl = null; }
  } catch (e) { wl = null; }
}
document.addEventListener('visibilitychange', syncWake);

/* ---------- toast / diálogos ---------- */
let toastTimer;
function toast(msg, opt) {
  opt = opt || {};
  const el = $('#toast'), act = $('#toast-act');
  $('#toast-msg').textContent = msg;
  el.classList.toggle('err', !!opt.err);
  $('#toast-i').firstElementChild.setAttribute('href', opt.err ? '#i-alert' : '#i-check');
  if (opt.action) { act.hidden = false; act.textContent = opt.action; act.onclick = () => { hideToast(); opt.fn && opt.fn(); }; }
  else { act.hidden = true; act.onclick = null; }
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, opt.action ? 6500 : 2600);
}
function hideToast() { $('#toast').classList.remove('show'); }

function openSheet(html) {
  const root = $('#sheet-root');
  root.innerHTML = '<div class="overlay" data-act="sheet-bg"><div class="sheet" role="dialog" aria-modal="true">' + html + '</div></div>';
  const f = root.querySelector('input,select,button.btn');
  if (f && f.tagName !== 'BUTTON') { /* no forzar teclado en móvil */ }
}
function closeSheet() { $('#sheet-root').innerHTML = ''; }
function confirmDialog(title, msg, okLabel, danger) {
  return new Promise(res => {
    const root = $('#confirm-root');
    root.innerHTML = '<div class="overlay center"><div class="sheet" role="alertdialog" aria-modal="true"><h3>' + esc(title) + '</h3><p class="muted" style="margin:8px 0 16px">' + esc(msg) + '</p><div class="grid2"><button class="btn" id="cf-no">Cancelar</button><button class="btn ' + (danger ? 'danger' : 'primary') + '" id="cf-ok">' + esc(okLabel || 'Aceptar') + '</button></div></div></div>';
    const done = v => { root.innerHTML = ''; res(v); };
    $('#cf-no').onclick = () => done(false);
    $('#cf-ok').onclick = () => done(true);
    $('#cf-no').focus();
  });
}

/* =====================================================================
   DATOS DERIVADOS
   ===================================================================== */
function eligibles() {
  const ser = serieById(S.activeSerie);
  return S.colleras.filter(c => !ser.cats || ser.cats.includes(c.categoria)).sort((a, b) => a.orden - b.orden);
}
function runsOfSerie() { return S.carreras.filter(r => r.rodeoId === S.activeRodeoId && r.serie === S.activeSerie); }
function ranToro(colleraId, toro) { return runsOfSerie().some(r => r.colleraId === colleraId && r.toro === toro); }
function colleraLabel(c) { return c ? first(c.jinete1) + ' / ' + first(c.jinete2) : 'Collera'; }
function seasonPts(c) { return c.puntosPrevios + S.carreras.filter(r => r.colleraId === c.id).reduce((a, r) => a + Math.max(0, r.total), 0); }
function activeRodeo() { return S.rodeos.find(r => r.id === S.activeRodeoId) || null; }

/* Posiciones: total, luego mejor carrera, luego menos puntos malos. Igualados comparten lugar. */
function standings() {
  const runs = runsOfSerie();
  const rows = eligibles().map(c => {
    const mine = runs.filter(r => r.colleraId === c.id);
    const toros = {}; mine.forEach(r => { toros[r.toro] = (toros[r.toro] || 0) + r.total; });
    return { c, toros, n: mine.length, total: mine.reduce((a, r) => a + r.total, 0), best: mine.length ? Math.max(...mine.map(r => r.total)) : 0, malos: mine.reduce((a, r) => a + r.malos, 0) };
  });
  const ran = rows.filter(r => r.n > 0).sort((a, b) => b.total - a.total || b.best - a.best || b.malos - a.malos);
  let prev = null;
  ran.forEach((r, i) => {
    if (prev && r.total === prev.total && r.best === prev.best && r.malos === prev.malos) { r.rank = prev.rank; r.tie = prev.tie = true; }
    else r.rank = i + 1;
    prev = r;
  });
  return { runs, ran, pending: rows.filter(r => r.n === 0) };
}

/* =====================================================================
   PLANILLA
   ===================================================================== */
function renderContext() {
  $('#sel-rodeo').innerHTML = S.rodeos.length
    ? S.rodeos.map(r => '<option value="' + esc(r.id) + '"' + (r.id === S.activeRodeoId ? ' selected' : '') + '>' + esc(r.nombre) + '</option>').join('')
    : '<option value="">— Agrega un rodeo en la pestaña Rodeos —</option>';
  $('#sel-serie').innerHTML = SERIES.map(s => '<option value="' + s.id + '"' + (s.id === S.activeSerie ? ' selected' : '') + '>' + esc(s.nombre) + '</option>').join('');
  const n = S.ajustes.toros; let t = '';
  for (let i = 1; i <= n; i++) t += '<option value="' + i + '"' + (i === ui.toro ? ' selected' : '') + '>' + i + '° Toro' + (i === n ? ' (final)' : '') + '</option>';
  $('#sel-toro').innerHTML = t;
}

function renderQueue() {
  const list = eligibles();
  const el = $('#queue');
  $('#queue-hint').textContent = list.length ? 'Toca una collera para anotarla' : '';
  if (!list.length) { el.innerHTML = '<div class="empty">No hay colleras de esta categoría. Inscríbelas en la pestaña Colleras.</div>'; return; }
  el.innerHTML = list.map((c, i) => {
    const done = ranToro(c.id, ui.toro);
    const st = c.estadoPartida;
    const cls = st === 'A la puerta' ? 'door' : st === 'Se preparan' ? 'prep' : '';
    return '<div class="qrow' + (c.id === ui.colleraSel ? ' sel' : '') + (done ? ' done' : '') + '">' +
      '<span class="qnum">' + (i + 1) + '</span>' +
      '<button class="qmain" data-act="pick" data-id="' + esc(c.id) + '"><b class="trunc">' + esc(first(c.jinete1)) + ' / ' + esc(first(c.jinete2)) + '</b><span class="trunc">' + esc(c.caballo1) + ' y ' + esc(c.caballo2) + ' · ' + esc(c.criadero) + '</span></button>' +
      (done ? '<span class="pill ok">' + ico('check') + ' Corrió</span>' : '<button class="qstate ' + cls + '" data-act="cycle" data-id="' + esc(c.id) + '" aria-label="Estado: ' + esc(st) + '. Toca para cambiar">' + esc(st) + '</button>') +
      '<div class="qmove"><button data-act="move" data-dir="-1" data-id="' + esc(c.id) + '" aria-label="Subir en el orden"' + (i === 0 ? ' disabled' : '') + '>' + ico('up') + '</button><button data-act="move" data-dir="1" data-id="' + esc(c.id) + '" aria-label="Bajar en el orden"' + (i === list.length - 1 ? ' disabled' : '') + '>' + ico('down') + '</button></div></div>';
  }).join('');
}

function renderCalc() {
  const list = eligibles();
  if (!list.some(c => c.id === ui.colleraSel)) {
    const pend = list.find(c => !ranToro(c.id, ui.toro));
    ui.colleraSel = pend ? pend.id : (list[0] ? list[0].id : null);
  }
  const opts = list.length ? list.map(c => '<option value="' + esc(c.id) + '"' + (c.id === ui.colleraSel ? ' selected' : '') + '>' + esc(c.jinete1) + ' y ' + esc(c.jinete2) + ' — ' + esc(c.criadero) + '</option>').join('') : '<option value="">Sin colleras en esta serie</option>';
  const ataj = RULES.atajadaTitulos.map((tit, i) => {
    const pts = run.ataj[i], neu = run.neutros[i];
    const txt = pts > 0 ? '+' + pts + ' pts' : (neu ? '0 · ' + neu : '0 pts');
    return '<div class="step"><div class="step-h"><b>' + esc(tit) + '</b><span>' + esc(txt) + '</span></div>' +
      '<div class="opts">' + RULES.atajadas.map(a => '<button class="opt' + (a.pts === 0 ? ' zero' : '') + ((pts === a.pts && (a.pts > 0 || !neu)) ? ' on' : '') + '" data-act="ataj" data-i="' + i + '" data-pts="' + a.pts + '"><big>' + (a.pts ? '+' + a.pts : '0') + '</big><small>' + esc(a.label) + '</small></button>').join('') + '</div>' +
      '<div class="neutros">' + RULES.neutros.map(n => '<button class="nchip' + (neu === n ? ' on' : '') + '" data-act="neutro" data-i="' + i + '" data-n="' + esc(n) + '">' + esc(n) + ' (0)</button>').join('') + '</div></div>';
  }).join('');
  const chips = run.malos.length
    ? run.malos.map((m, i) => '<button class="mchip" data-act="malo-del" data-i="' + i + '" aria-label="Quitar ' + esc(m.motivo) + '">' + m.pts + ' ' + esc(m.motivo) + ' ' + ico('x') + '</button>').join('')
    : '<span class="tiny">Sin faltas en esta carrera</span>';
  $('#calc').innerHTML =
    '<div class="row between" style="margin-bottom:10px"><div><h2 style="font-size:1.15rem">Calculadora de carrera</h2><div class="muted">Salida + 3 atajadas (máx. ' + MAX_BUENOS + ' pts buenos)</div></div></div>' +
    '<div class="stack">' +
    '<div class="field"><label class="lbl" for="sel-collera">Collera en pista</label><select id="sel-collera">' + opts + '</select></div>' +
    '<div class="step"><div class="step-h"><b>1. Salida</b><span>' + (run.salida ? '+' + run.salida + ' punto bueno' : '0 puntos') + '</span></div><div class="grid2">' +
      '<button class="opt' + (run.salida ? ' on' : '') + '" data-act="salida" data-v="' + RULES.salida + '" style="min-height:54px"><big>+' + RULES.salida + '</big><small>Limpia</small></button>' +
      '<button class="opt zero' + (!run.salida ? ' on' : '') + '" data-act="salida" data-v="0" style="min-height:54px"><big>0</big><small>Sin punto</small></button></div></div>' +
    ataj +
    '<div class="step malos"><div class="step-h"><b style="color:var(--danger)">' + ico('alert') + ' Puntos malos (acumulables)</b><span style="color:var(--danger)">' + runMalosSum() + ' pts</span></div>' +
      '<div class="lbl">Descuentos de −1</div><div class="mbtns">' + RULES.malos1.map(m => '<button class="mbtn" data-act="malo" data-pts="-1" data-m="' + esc(m) + '">−1 ' + esc(m) + '</button>').join('') + '</div>' +
      '<div class="lbl">Descuentos de −2</div><div class="mbtns">' + RULES.malos2.map(m => '<button class="mbtn two" data-act="malo" data-pts="-2" data-m="' + esc(m) + '">−2 ' + esc(m) + '</button>').join('') + '</div>' +
      '<div class="row wrap" style="gap:6px">' + chips + '</div>' +
      (run.malos.length ? '<button class="btn small" style="margin-top:8px" data-act="malos-clear">Limpiar faltas</button>' : '') + '</div>' +
    '</div>';
  renderScoreBar();
}

function renderScoreBar() {
  const t = runTotal(), b = $('#sb-total');
  b.textContent = sgn(t);
  b.className = t < 0 ? 'neg' : (t >= 10 ? 'hi' : '');
  const c = S.colleras.find(x => x.id === ui.colleraSel);
  $('#sb-name').textContent = c ? colleraLabel(c) + ' · ' + ui.toro + '° toro' : 'Sin collera';
  $('#sb-break').textContent = 'Sal ' + sgn(run.salida) + ' · A1 ' + run.ataj[0] + ' · A2 ' + run.ataj[1] + ' · A3 ' + run.ataj[2] + ' · Mal ' + runMalosSum();
  $('#sb-save').disabled = !c || !S.activeRodeoId;
}

function renderStandings() {
  const { runs, ran, pending } = standings();
  const r = activeRodeo(), ser = serieById(S.activeSerie);
  $('#stand-title').textContent = 'Posiciones · ' + ser.nombre;
  $('#stand-sub').textContent = r ? r.nombre : 'Sin rodeo seleccionado';
  $('#stand-count').textContent = runs.length + (runs.length === 1 ? ' carrera' : ' carreras');
  const medal = n => (n <= 3 ? ' r' + n : '');
  let html = ran.map((x, idx) => {
    const tor = Object.keys(x.toros).sort().map(t => '<span class="tbadge">' + t + '°T ' + sgn(x.toros[t]) + '</span>').join(' ');
    return '<div class="srow' + (idx < 3 ? ' top' : '') + '"><span class="rank' + medal(x.rank) + '">' + x.rank + '°</span><div class="min0"><div class="sname trunc">' + esc(x.c.jinete1) + ' y ' + esc(x.c.jinete2) + '</div><div class="tiny trunc">' + esc(x.c.caballo1) + ' & ' + esc(x.c.caballo2) + ' · ' + esc(x.c.criadero) + '</div><div class="row wrap" style="gap:4px;margin-top:4px">' + tor + (x.tie ? ' <span class="pill warn">Empate</span>' : '') + '</div></div><div class="stot"><b>' + sgn(x.total) + '</b><small>PTS</small></div></div>';
  }).join('');
  if (pending.length) {
    html += '<div class="srow" style="background:var(--surface2)"><div class="tiny"><b>Sin correr aún:</b> ' + pending.map(p => esc(colleraLabel(p.c))).join(' · ') + '</div></div>';
  }
  if (!ran.length && !pending.length) html = '<div class="empty">Sin colleras en esta serie.</div>';
  else if (!ran.length) html = '<div class="empty" style="padding-bottom:6px">Todavía no hay carreras anotadas en esta serie.</div>' + html;
  $('#standings').innerHTML = html;

  const rec = $('#recent');
  if (!runs.length) { rec.innerHTML = '<div class="empty">Aún no hay carreras anotadas.</div>'; return; }
  rec.innerHTML = runs.slice().sort((a, b) => b.ts - a.ts).map(x => {
    const c = S.colleras.find(k => k.id === x.colleraId);
    const mot = x.motivosMalos && x.motivosMalos.length ? ' (' + x.motivosMalos.map(esc).join(', ') + ')' : '';
    return '<div class="run"><div class="min0"><div class="row wrap" style="gap:6px"><span class="tbadge">' + x.toro + '° Toro</span><b>' + esc(colleraLabel(c)) + '</b><span class="tiny">' + esc(x.hora) + '</span></div><div class="tiny" style="margin-top:3px">Sal ' + sgn(x.salida) + ' · A1 ' + x.ataj[0] + ' · A2 ' + x.ataj[1] + ' · A3 ' + x.ataj[2] + (x.malos ? ' · <span style="color:var(--danger);font-weight:800">Mal ' + x.malos + mot + '</span>' : '') + '</div></div><div class="row"><span class="v ' + (x.total >= 0 ? 'pos' : 'neg') + '">' + sgn(x.total) + '</span><button class="icon-btn" style="background:var(--chip);color:var(--ink2)" data-act="del-run" data-id="' + esc(x.id) + '" aria-label="Eliminar carrera">' + ico('trash') + '</button></div></div>';
  }).join('');
}

function renderPlanilla() { renderContext(); renderQueue(); renderCalc(); renderStandings(); }

/* ---- acciones de planilla ---- */
function nextPending(afterId) {
  const list = eligibles().filter(c => !ranToro(c.id, ui.toro));
  if (!list.length) return null;
  const all = eligibles(), idx = all.findIndex(c => c.id === afterId);
  return all.slice(idx + 1).find(c => !ranToro(c.id, ui.toro)) || list[0];
}
function autoEstados() {
  const pend = eligibles().filter(c => !ranToro(c.id, ui.toro));
  pend.forEach((c, i) => { c.estadoPartida = i === 0 ? 'A la puerta' : i === 1 ? 'Se preparan' : 'Al aguaite'; });
}
async function saveRun() {
  const cid = ui.colleraSel, c = S.colleras.find(x => x.id === cid);
  if (!c || !S.activeRodeoId) { toast('Falta elegir rodeo y collera', { err: true }); return; }
  if (ranToro(cid, ui.toro)) {
    const ok = await confirmDialog('Carrera repetida', colleraLabel(c) + ' ya tiene una carrera en el ' + ui.toro + '° toro de esta serie. ¿Agregar otra de todas formas?', 'Agregar', false);
    if (!ok) return;
  }
  const malos = runMalosSum();
  const total = runTotal();
  const rec = {
    id: uid('run'), rodeoId: S.activeRodeoId, serie: S.activeSerie, toro: ui.toro, colleraId: cid,
    salida: run.salida, ataj: run.ataj.slice(), neutros: run.neutros.slice(), malos: malos,
    motivosMalos: run.malos.map(m => m.motivo + ' (' + m.pts + ')'), total: total,
    hora: new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }), ts: Date.now()
  };
  S.carreras.push(rec);
  vib(40);
  run = newRun();
  // Avanzar solo: siguiente collera pendiente; si el toro terminó, pasar al siguiente toro
  let msg = 'Guardado ' + sgn(total) + ' pts · ' + colleraLabel(c);
  let nxt = nextPending(cid);
  if (!nxt && ui.toro < S.ajustes.toros) {
    ui.toro += 1; nxt = eligibles()[0] || null;
    msg += ' · Pasamos al ' + ui.toro + '° toro';
  } else if (!nxt) msg += ' · Serie completa';
  ui.colleraSel = nxt ? nxt.id : cid;
  autoEstados();
  save();
  renderPlanilla();
  toast(msg, { action: 'Deshacer', fn: () => undoRun(rec.id, cid) });
}
function undoRun(id, prevCol) {
  const r = S.carreras.find(x => x.id === id); if (!r) return;
  S.carreras = S.carreras.filter(x => x.id !== id);
  ui.toro = r.toro; ui.colleraSel = prevCol;
  autoEstados(); save(); renderPlanilla(); toast('Carrera deshecha');
}
function deleteRun(id) {
  const idx = S.carreras.findIndex(x => x.id === id); if (idx < 0) return;
  const r = S.carreras[idx];
  S.carreras.splice(idx, 1); save(); renderPlanilla();
  toast('Carrera eliminada', { action: 'Deshacer', fn: () => { S.carreras.splice(idx, 0, r); save(); renderPlanilla(); } });
}

/* ---- exportar / compartir ---- */
function csvCell(v) {
  let s = String(v == null ? '' : v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}
function download(name, content, type) {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function exportCSV() {
  const head = ['Rodeo', 'Serie', 'Toro', 'Jinete1', 'Caballo1', 'Jinete2', 'Caballo2', 'Criadero', 'Salida', 'Atajada1', 'Atajada2', 'Atajada3', 'PuntosMalos', 'MotivosMalos', 'TotalNeto', 'Hora'];
  const rows = S.carreras.map(r => {
    const rd = S.rodeos.find(x => x.id === r.rodeoId), c = S.colleras.find(x => x.id === r.colleraId) || {};
    return [rd ? rd.nombre : r.rodeoId, serieById(r.serie).nombre, r.toro, c.jinete1, c.caballo1, c.jinete2, c.caballo2, c.criadero, r.salida, r.ataj[0], r.ataj[1], r.ataj[2], r.malos, (r.motivosMalos || []).join('; '), r.total, r.hora].map(csvCell).join(',');
  });
  download('planilla-rodeo-' + todayStr() + '.csv', '\uFEFF' + [head.join(',')].concat(rows).join('\n'), 'text/csv;charset=utf-8');
  toast('Planilla CSV descargada');
}
function shareText() {
  const { ran } = standings(), r = activeRodeo();
  let m = '🏆 *Mi Medialuna — Resultados*\n📍 ' + (r ? r.nombre : 'Rodeo') + '\n📋 *' + serieById(S.activeSerie).nombre + '*\n\n';
  if (!ran.length) return m + 'Sin carreras registradas aún.';
  const med = ['🥇', '🥈', '🥉'];
  ran.slice(0, 5).forEach(x => { m += (x.rank <= 3 ? med[x.rank - 1] : x.rank + '°') + ' ' + x.c.jinete1 + ' / ' + x.c.jinete2 + ' (' + x.c.caballo1 + ' & ' + x.c.caballo2 + '): *' + sgn(x.total) + ' pts*' + (x.tie ? ' (empate)' : '') + '\n'; });
  return m;
}
function shareWA() { window.open('https://wa.me/?text=' + encodeURIComponent(shareText()), '_blank', 'noopener,noreferrer'); }
function resultsImage() {
  return new Promise(res => {
    const { ran } = standings(), r = activeRodeo();
    const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = '#532f22'; g.fillRect(0, 0, W, H);
    const cols = ['#0039A6', '#ffffff', '#D52B1E', '#532f22']; const ws = [60, 20, 60, 40]; let x = 0, k = 0;
    while (x < W) { g.fillStyle = cols[k % 4]; g.fillRect(x, 0, ws[k % 4], 22); x += ws[k % 4]; k++; }
    g.fillStyle = '#fcd34d'; g.font = 'bold 74px Georgia, serif'; g.fillText('Mi Medialuna', 70, 150);
    g.fillStyle = '#fff6ec'; g.font = '40px system-ui, sans-serif'; g.fillText(r ? r.nombre : 'Rodeo', 70, 225);
    g.fillStyle = '#e9d5c5'; g.font = '34px system-ui, sans-serif'; g.fillText(serieById(S.activeSerie).nombre + (r ? ' · ' + r.fecha : ''), 70, 280);
    const medal = ['#fbbf24', '#d1d5db', '#e0a878'];
    const top = ran.slice(0, 6);
    if (!top.length) { g.fillStyle = '#fff'; g.font = '44px system-ui'; g.fillText('Sin carreras registradas aún', 70, 420); }
    top.forEach((e, i) => {
      const y = 340 + i * 150;
      g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.roundRect ? g.roundRect(50, y, W - 100, 130, 26) : g.rect(50, y, W - 100, 130); g.fill();
      g.fillStyle = medal[e.rank - 1] || '#7d442b'; g.beginPath(); g.arc(125, y + 65, 42, 0, Math.PI * 2); g.fill();
      g.fillStyle = e.rank <= 3 ? '#2a1700' : '#fff'; g.font = 'bold 40px system-ui'; g.textAlign = 'center'; g.fillText(e.rank + '°', 125, y + 79); g.textAlign = 'left';
      g.fillStyle = '#fff'; g.font = 'bold 38px system-ui'; g.fillText((e.c.jinete1 + ' / ' + e.c.jinete2).slice(0, 30), 195, y + 60);
      g.fillStyle = '#e9d5c5'; g.font = '30px system-ui'; g.fillText((e.c.caballo1 + ' & ' + e.c.caballo2).slice(0, 36), 195, y + 105);
      g.fillStyle = '#6ee7a0'; g.font = 'bold 62px Georgia, serif'; g.textAlign = 'right'; g.fillText(sgn(e.total), W - 85, y + 85); g.textAlign = 'left';
    });
    g.fillStyle = '#c8916d'; g.font = '28px system-ui'; g.fillText('Generado con Mi Medialuna · ' + todayStr(), 70, H - 50);
    cv.toBlob(b => res(b), 'image/png');
  });
}
async function shareImage() {
  const blob = await resultsImage();
  const file = new File([blob], 'resultados-medialuna.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Resultados Mi Medialuna' }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  download('resultados-medialuna.png', blob);
  toast('Imagen descargada');
}

/* =====================================================================
   COLLERAS
   ===================================================================== */
function renderColleras() {
  const el = $('#tab-colleras');
  const list = S.colleras.filter(c => ui.colFilter === 'Todas' || c.categoria === ui.colFilter).sort((a, b) => a.orden - b.orden);
  const meta = S.ajustes.meta;
  const cards = list.length ? list.map(c => {
    const t = seasonPts(c), pct = Math.min(100, Math.round(t / meta * 100)), ok = t >= meta && c.requisito;
    const hist = S.carreras.filter(r => r.colleraId === c.id).sort((a, b) => b.ts - a.ts);
    const histHtml = hist.length ? hist.map(r => { const rd = S.rodeos.find(x => x.id === r.rodeoId); return '<div class="row between tiny" style="padding:5px 0;border-top:1px solid var(--line)"><span class="trunc">' + esc(rd ? rd.nombre : '—') + ' · ' + r.toro + '° toro</span><b style="color:' + (r.total >= 0 ? 'var(--accent)' : 'var(--danger)') + '">' + sgn(r.total) + '</b></div>'; }).join('') : '<div class="tiny">Sin carreras registradas.</div>';
    return '<div class="card stack">' +
      '<div class="row between" style="align-items:flex-start"><div class="min0"><div class="row wrap" style="gap:6px"><span class="pill">' + esc(c.categoria) + '</span><span class="tiny">' + esc(c.asociacion) + '</span></div><h3 style="margin:6px 0 0;font-size:1.05rem;text-transform:none;letter-spacing:0;color:var(--ink);font-family:Georgia,serif">' + esc(c.criadero) + '</h3></div><button class="icon-btn" style="background:var(--chip);color:var(--ink2)" data-act="del-col" data-id="' + esc(c.id) + '" aria-label="Eliminar collera">' + ico('trash') + '</button></div>' +
      '<div class="duo"><div><small>Jinete 1</small><b class="trunc">' + esc(c.jinete1) + '</b><span class="trunc">🐴 ' + esc(c.caballo1) + '</span></div><div><small>Jinete 2</small><b class="trunc">' + esc(c.jinete2) + '</b><span class="trunc">🐴 ' + esc(c.caballo2) + '</span></div></div>' +
      '<div><div class="row between" style="font-size:.8rem;font-weight:800;margin-bottom:5px"><span>Puntaje acumulado</span><span>' + t + ' / ' + meta + ' (' + pct + '%)</span></div><div class="progress"><i class="' + (ok ? 'done' : '') + '" style="width:' + pct + '%"></i></div></div>' +
      '<div class="row between"><button class="chip' + (c.requisito ? ' on' : '') + '" data-act="req" data-id="' + esc(c.id) + '">Requisito: ' + (c.requisito ? 'Sí ✓' : 'No') + '</button>' + (ok ? '<span class="pill ok">' + ico('check') + ' Completa</span>' : '<span class="pill warn">En carrera</span>') + '</div>' +
      '<details><summary>' + ico('history') + ' Historial (' + hist.length + ')</summary>' + histHtml + '</details></div>';
  }).join('') : '<div class="card empty">No hay colleras en esta categoría.<br>Usa “Nueva collera” para inscribir una.</div>';
  el.innerHTML =
    '<div class="sec-head"><div><h2>Colleras y temporada</h2><div class="muted">Meta: ' + meta + ' pts + requisito (ajustable)</div></div><button class="btn primary small" data-act="new-col">' + ico('plus') + ' Nueva</button></div>' +
    '<div class="chips">' + ['Todas'].concat(CATEGORIAS).map(c => '<button class="chip' + (ui.colFilter === c ? ' on' : '') + '" data-act="col-filter" data-v="' + c + '">' + c + '</button>').join('') + '</div>' + cards;
}
function colleraForm() {
  openSheet('<div class="sheet-h"><h3>Inscribir nueva collera</h3><button class="icon-btn" style="background:var(--chip);color:var(--ink)" data-act="close-sheet" aria-label="Cerrar">' + ico('x') + '</button></div>' +
    '<form data-form="collera" class="stack" autocomplete="off">' +
    '<div class="grid2"><div class="field"><label class="lbl" for="f-cri">Criadero / Club</label><input type="text" id="f-cri" required maxlength="60" placeholder="Criadero El Quillay"></div><div class="field"><label class="lbl" for="f-aso">Asociación / Zona</label><input type="text" id="f-aso" required maxlength="60" placeholder="Melipilla · Centro"></div></div>' +
    '<div class="step"><div class="lbl">Binomio 1 (mano de adelante)</div><div class="grid2"><input type="text" id="f-j1" required maxlength="50" placeholder="Jinete 1" aria-label="Jinete 1"><input type="text" id="f-c1" required maxlength="50" placeholder="Caballo 1" aria-label="Caballo 1"></div></div>' +
    '<div class="step"><div class="lbl">Binomio 2 (mano de atrás)</div><div class="grid2"><input type="text" id="f-j2" required maxlength="50" placeholder="Jinete 2" aria-label="Jinete 2"><input type="text" id="f-c2" required maxlength="50" placeholder="Caballo 2" aria-label="Caballo 2"></div></div>' +
    '<div class="grid3"><div class="field"><label class="lbl" for="f-cat">Categoría</label><select id="f-cat">' + CATEGORIAS.map(c => '<option>' + c + '</option>').join('') + '</select></div><div class="field"><label class="lbl" for="f-pp">Pts previos</label><input type="number" id="f-pp" value="0" min="0" max="99" inputmode="numeric"></div><div class="field"><label class="lbl" for="f-rq">Requisito</label><select id="f-rq"><option value="0">No</option><option value="1">Sí</option></select></div></div>' +
    '<button class="btn primary block" type="submit">' + ico('save') + ' Guardar collera</button></form>');
}
function submitCollera() {
  const v = id => $('#' + id).value.trim();
  const orden = S.colleras.reduce((m, c) => Math.max(m, c.orden), -1) + 1;
  const nombre = v('f-cri');
  S.colleras.push({ id: uid('col'), orden, criadero: nombre, asociacion: v('f-aso'), jinete1: v('f-j1'), caballo1: v('f-c1'), jinete2: v('f-j2'), caballo2: v('f-c2'), categoria: $('#f-cat').value, puntosPrevios: Math.max(0, parseInt($('#f-pp').value, 10) || 0), requisito: $('#f-rq').value === '1', estadoPartida: 'Al aguaite' });
  save(); closeSheet(); renderColleras(); toast('Collera inscrita: ' + nombre);
}

/* =====================================================================
   RODEOS
   ===================================================================== */
function rodeoEstado(r) {
  const t = todayStr();
  if (r.fecha < t) return { k: 'fin', txt: 'Finalizado' };
  if (r.fecha === t) return { k: 'hoy', txt: 'Hoy' };
  const d = daysBetween(t, r.fecha);
  return { k: 'prox', txt: d === 1 ? 'Mañana' : 'En ' + d + ' días' };
}
function renderRodeos() {
  const el = $('#tab-rodeos');
  const all = S.rodeos.slice().sort((a, b) => a.fecha.localeCompare(b.fecha));
  const list = all.filter(r => { const k = rodeoEstado(r).k; return ui.rodFilter === 'todos' || (ui.rodFilter === 'proximos' ? k !== 'fin' : k === 'fin'); });
  const months = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  const hasDemo = S.rodeos.some(r => r.demo);
  const cards = list.length ? list.map(r => {
    const e = rodeoEstado(r), [y, m, d] = r.fecha.split('-');
    const q = encodeURIComponent(r.lugar);
    return '<div class="card stack"><div class="row" style="align-items:flex-start;gap:12px"><div class="date-blk ' + e.k + '"><small>' + months[Number(m) - 1] + '</small><b>' + d + '</b></div><div class="min0 grow"><div class="row wrap" style="gap:6px;margin-bottom:4px"><span class="pill ' + (e.k === 'hoy' ? 'live' : e.k === 'fin' ? '' : 'ok') + '">' + (e.k === 'hoy' ? '● ' : '') + e.txt + '</span><span class="pill">' + esc(r.tipo) + '</span>' + (r.demo ? '<span class="pill warn">Ejemplo</span>' : '') + '</div><b style="font-family:Georgia,serif;font-size:1.02rem">' + esc(r.nombre) + '</b><div class="muted row" style="gap:4px;margin-top:3px">' + ico('pin') + '<span class="trunc">' + esc(r.lugar) + '</span></div><div class="tiny">' + esc(r.asociacion) + ' · ' + y + '</div></div></div>' +
      '<div class="grid2"><button class="btn small' + (r.asistire ? ' primary' : '') + '" data-act="asist" data-id="' + esc(r.id) + '">' + ico(r.asistire ? 'check' : 'plus') + (r.asistire ? 'Asistiremos' : 'Marcar asistencia') + '</button><a class="btn small" href="https://www.google.com/maps/search/?api=1&query=' + q + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;color:inherit">' + ico('route') + ' Cómo llegar</a></div>' +
      '<div class="grid2"><button class="btn small dark" data-act="open-rodeo" data-id="' + esc(r.id) + '">' + ico('clipboard') + ' Abrir planilla</button><button class="btn small danger" data-act="del-rodeo" data-id="' + esc(r.id) + '">' + ico('trash') + ' Quitar</button></div></div>';
  }).join('') : '<div class="card empty">No hay rodeos en esta vista.</div>';
  el.innerHTML =
    '<div class="sec-head"><div><h2>Calendario de rodeos</h2><div class="muted">Agenda, asistencia y acceso a la planilla</div></div><button class="btn primary small" data-act="new-rodeo">' + ico('plus') + ' Agendar</button></div>' +
    (hasDemo ? '<div class="notice">' + ico('info') + '<div>Los rodeos marcados <b>Ejemplo</b> son datos de muestra. Agenda los reales con “Agendar” y quita los de ejemplo con “Quitar”.</div></div>' : '') +
    '<div class="chips">' + [['proximos', 'Próximos'], ['fin', 'Finalizados'], ['todos', 'Todos']].map(f => '<button class="chip' + (ui.rodFilter === f[0] ? ' on' : '') + '" data-act="rod-filter" data-v="' + f[0] + '">' + f[1] + '</button>').join('') + '</div>' + cards;
}
function rodeoForm() {
  openSheet('<div class="sheet-h"><h3>Nuevo rodeo</h3><button class="icon-btn" style="background:var(--chip);color:var(--ink)" data-act="close-sheet" aria-label="Cerrar">' + ico('x') + '</button></div>' +
    '<form data-form="rodeo" class="stack" autocomplete="off">' +
    '<div class="field"><label class="lbl" for="r-nom">Nombre / club organizador</label><input type="text" id="r-nom" required maxlength="80" placeholder="Rodeo Interasociaciones Club San Pedro"></div>' +
    '<div class="grid2"><div class="field"><label class="lbl" for="r-fec">Fecha</label><input type="date" id="r-fec" required value="' + todayStr() + '"></div><div class="field"><label class="lbl" for="r-tip">Tipo</label><select id="r-tip"><option>Provincial</option><option>Interasociaciones</option><option>Primera con Puntos</option><option>Zonal / Clasificatorio</option><option>Rodeo Libre / Fiesta</option></select></div></div>' +
    '<div class="grid2"><div class="field"><label class="lbl" for="r-lug">Medialuna / lugar</label><input type="text" id="r-lug" required maxlength="80" placeholder="Medialuna Chocalán, Melipilla"></div><div class="field"><label class="lbl" for="r-aso">Asociación</label><input type="text" id="r-aso" required maxlength="60" placeholder="Melipilla"></div></div>' +
    '<button class="btn primary block" type="submit">' + ico('plus') + ' Agregar al calendario</button></form>');
}
function submitRodeo() {
  const v = id => $('#' + id).value.trim();
  const r = { id: uid('rodeo'), demo: false, nombre: v('r-nom'), fecha: $('#r-fec').value, lugar: v('r-lug'), asociacion: v('r-aso'), tipo: $('#r-tip').value, asistire: true };
  S.rodeos.push(r); if (!S.activeRodeoId) S.activeRodeoId = r.id;
  save(); closeSheet(); renderRodeos(); toast('Rodeo agregado');
}

/* =====================================================================
   DATOS / ESTADÍSTICAS
   ===================================================================== */
function renderStats() {
  const el = $('#tab-stats');
  const runs = S.carreras, n = runs.length;
  if (!n) { el.innerHTML = '<div class="sec-head"><div><h2>Datos y estadísticas</h2></div></div><div class="card empty">Aún no hay carreras para analizar. Anota la primera en la pestaña Planilla.</div>'; return; }
  const sum = runs.reduce((a, r) => a + r.total, 0), avg = sum / n;
  const bestRun = runs.reduce((b, r) => (r.total > b.total ? r : b), runs[0]);
  const bestCol = S.colleras.find(c => c.id === bestRun.colleraId);
  const malosN = runs.filter(r => r.malos < 0).length;
  const per = S.colleras.map(c => { const mine = runs.filter(r => r.colleraId === c.id); return mine.length ? { c, n: mine.length, avg: mine.reduce((a, r) => a + r.total, 0) / mine.length, best: Math.max(...mine.map(r => r.total)) } : null; }).filter(Boolean).sort((a, b) => b.avg - a.avg);
  const bars = per.map(p => '<div class="bar"><span class="nm trunc">' + esc(colleraLabel(p.c)) + '</span><span class="tr"><i style="width:' + Math.max(2, Math.min(100, Math.round(p.avg / MAX_BUENOS * 100))) + '%"></i></span><span class="vl">' + p.avg.toFixed(1) + '</span></div>').join('');
  const season = S.colleras.slice().sort((a, b) => seasonPts(b) - seasonPts(a)).map(c => { const t = seasonPts(c); return '<div class="bar"><span class="nm trunc">' + esc(colleraLabel(c)) + '</span><span class="tr"><i style="width:' + Math.min(100, Math.round(t / S.ajustes.meta * 100)) + '%;background:' + (t >= S.ajustes.meta && c.requisito ? 'var(--accent2)' : 'var(--amber)') + '"></i></span><span class="vl">' + t + '</span></div>'; }).join('');
  el.innerHTML =
    '<div class="sec-head"><div><h2>Datos y estadísticas</h2><div class="muted">Todas las carreras guardadas en este teléfono</div></div></div>' +
    '<div class="kpis"><div class="kpi"><small>Carreras</small><b>' + n + '</b></div><div class="kpi"><small>Promedio</small><b>' + avg.toFixed(1) + '</b></div><div class="kpi"><small>Mejor carrera</small><b>' + sgn(bestRun.total) + '</b><span class="tiny">' + esc(colleraLabel(bestCol)) + '</span></div><div class="kpi"><small>Con puntos malos</small><b>' + malosN + '</b><span class="tiny">de ' + n + ' carreras</span></div></div>' +
    '<div class="card"><h3>' + ico('chart') + 'Promedio por carrera (máx. ' + MAX_BUENOS + ')</h3>' + bars + '</div>' +
    '<div class="card"><h3>' + ico('trophy') + 'Camino a clasificatorios (meta ' + S.ajustes.meta + ')</h3>' + season + '<div class="tiny" style="margin-top:6px">Verde: meta cumplida con requisito. Ámbar: en carrera.</div></div>';
}

/* =====================================================================
   REGLAS / GLOSARIO
   ===================================================================== */
const GLOSARIO = [
  ['Medialuna', 'La pista semicircular donde se corre el rodeo chileno.'],
  ['Collera', 'La pareja de jinetes (cada uno con su caballo) que corre junta a un animal.'],
  ['Atajada', 'Cada detención del animal contra el borde de la medialuna. En esta planilla una carrera tiene tres.'],
  ['Apiñadero', 'Sector de la medialuna donde se reúne al animal al inicio de la carrera.'],
  ['Puntos buenos / malos', 'Los buenos suman por una salida limpia y por la calidad de cada atajada; los malos son descuentos por faltas.'],
  ['Serie', 'Grupo de colleras que compiten entre sí (Libre, Criaderos, Caballos, Yeguas, Potros, Mixta).'],
  ['Serie de Campeones', 'Serie final, con las colleras mejor clasificadas.'],
  ['Toro (en la app)', 'Cada turno de la collera en la serie: 1° toro, 2° toro, etc.'],
  ['Orden de partida', 'Orden en que las colleras salen a correr. Se puede reordenar con las flechas.'],
  ['A la puerta / Se preparan / Al aguaite', 'Etiquetas de la app para saber qué tan cerca está de salir cada collera.'],
  ['Requisito', 'Casilla de la app para registrar si la collera cumplió la condición extra de clasificación.']
];
function renderReglas() {
  const el = $('#tab-reglas');
  el.innerHTML =
    '<div class="sec-head"><div><h2>Reglas y glosario</h2><div class="muted">Guía rápida de la planilla</div></div></div>' +
    '<div class="notice">' + ico('alert') + '<div><b>Verifica con el reglamento oficial.</b> Los valores de esta planilla son una configuración de trabajo; contrástalos con el reglamento vigente de FEROCHI antes de usarlos en un rodeo real.</div></div>' +
    '<div class="card"><h3>' + ico('clipboard') + 'Puntaje configurado en la app</h3><table class="rules"><tr><th>Concepto</th><th>Puntos</th></tr>' +
      '<tr><td>Salida limpia</td><td><b>+' + RULES.salida + '</b></td></tr>' +
      RULES.atajadas.filter(a => a.pts).map(a => '<tr><td>Atajada · ' + esc(a.label) + ' (×3 atajadas)</td><td><b>+' + a.pts + '</b></td></tr>').join('') +
      '<tr><td>Máximo de puntos buenos</td><td><b>' + MAX_BUENOS + '</b></td></tr><tr><td>Descuentos</td><td><b>−1 y −2</b></td></tr></table>' +
      '<div class="tiny" style="margin-top:8px">Faltas −1: ' + RULES.malos1.map(esc).join(', ') + '.<br>Faltas −2: ' + RULES.malos2.map(esc).join(', ') + '.</div></div>' +
    '<div class="card"><h3>' + ico('award') + 'Cómo se ordena la tabla</h3><div class="muted">1) Mayor puntaje total. 2) Mejor carrera individual. 3) Menos puntos malos. Si siguen iguales, se muestra “Empate” y comparten lugar. <b>Este criterio es de la app, no oficial.</b></div></div>' +
    '<div class="card"><h3>' + ico('info') + 'Esquema referencial de zonas</h3><svg class="diagram" viewBox="0 0 320 170" role="img" aria-label="Esquema del animal con zonas cogote, paleta y costilla"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="color:var(--ink2)"><path d="M70 60c10-22 40-30 70-28h120c25 2 38 22 34 44-3 18-14 30-30 34H118c-20 0-40-8-52-22-8-9-10-20-4-28z" fill="var(--surface)"/><path d="M70 60 44 48l-14 10 10 22 30 8M96 112v36M130 112v36M236 110v38M262 106v40"/></g><g opacity=".9"><rect x="86" y="34" width="46" height="84" rx="8" fill="#e0a878" opacity=".55"/><rect x="138" y="34" width="46" height="84" rx="8" fill="#d98a06" opacity=".55"/><rect x="190" y="34" width="70" height="84" rx="8" fill="#2b5f3a" opacity=".55"/></g><g font-size="12" font-weight="700" text-anchor="middle" fill="currentColor" style="color:var(--ink)"><text x="109" y="26">Cogote +2</text><text x="161" y="26">Paleta +3</text><text x="225" y="26">Costilla +4</text></g></svg><div class="tiny" style="margin-top:6px">Dibujo esquemático para ubicar las zonas; no es una guía de jueceo.</div></div>' +
    '<div class="card"><h3>' + ico('book') + 'Glosario</h3><input type="search" id="glos-q" placeholder="Buscar término…" value="' + esc(ui.glos) + '" aria-label="Buscar en el glosario"><dl class="gl" id="glos-list"></dl></div>';
  renderGlos();
}
function renderGlos() {
  const q = ui.glos.trim().toLowerCase();
  const l = GLOSARIO.filter(g => !q || g[0].toLowerCase().includes(q) || g[1].toLowerCase().includes(q));
  $('#glos-list').innerHTML = l.length ? l.map(g => '<dt>' + esc(g[0]) + '</dt><dd>' + esc(g[1]) + '</dd>').join('') : '<div class="empty">Sin resultados.</div>';
}

/* =====================================================================
   AJUSTES / RESPALDO / PWA
   ===================================================================== */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
window.addEventListener('appinstalled', () => { deferredInstall = null; toast('App instalada'); });

function settingsSheet() {
  const a = S.ajustes, T = [['auto', 'Auto'], ['light', 'Claro'], ['dark', 'Oscuro'], ['sun', '☀ Sol']];
  const standalone = window.matchMedia && matchMedia('(display-mode: standalone)').matches;
  const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
  openSheet('<div class="sheet-h"><h3>Ajustes y datos</h3><button class="icon-btn" style="background:var(--chip);color:var(--ink)" data-act="close-sheet" aria-label="Cerrar">' + ico('x') + '</button></div><div class="stack">' +
    '<div><div class="lbl">Tema</div><div class="seg">' + T.map(t => '<button data-act="theme" data-v="' + t[0] + '" aria-pressed="' + (a.tema === t[0]) + '">' + t[1] + '</button>').join('') + '</div><div class="tiny" style="margin-top:6px">“Sol” sube el contraste y el tamaño para usar al aire libre.</div></div>' +
    '<div class="sep"></div>' +
    '<label class="switch"><span><b>Vibrar al guardar</b></span><input type="checkbox" data-set="vibrar"' + (a.vibrar ? ' checked' : '') + '></label>' +
    '<label class="switch"><span><b>Mantener pantalla encendida</b><br><span class="tiny">Solo mientras estás en Planilla</span></span><input type="checkbox" data-set="wake"' + (a.wake ? ' checked' : '') + '></label>' +
    '<div class="grid2"><div class="field"><label class="lbl" for="s-meta">Meta de puntos</label><input type="number" id="s-meta" data-set="meta" min="1" max="99" value="' + a.meta + '" inputmode="numeric"></div><div class="field"><label class="lbl" for="s-toros">Toros por serie</label><input type="number" id="s-toros" data-set="toros" min="1" max="8" value="' + a.toros + '" inputmode="numeric"></div></div>' +
    '<div class="sep"></div>' +
    '<div class="notice" style="background:var(--accent-soft);border-color:var(--accent)">' + ico('check') + '<div><b>' + (sw ? 'Listo para usar sin internet' : 'Modo sin internet') + '</b><br><span class="tiny">' + (sw ? 'La app y tus datos están guardados en este teléfono.' : 'Se activa al abrir la app desde su dirección web (https). Tus datos siempre quedan guardados en el teléfono.') + '</span></div></div>' +
    (standalone ? '' : (deferredInstall ? '<button class="btn dark block" data-act="install">' + ico('phone') + ' Instalar app en el teléfono</button>' : '<div class="tiny"><b>Instalar:</b> en Android (Chrome) menú ⋮ → “Instalar aplicación”. En iPhone (Safari) Compartir → “Agregar a inicio”.</div>')) +
    '<div class="sep"></div>' +
    '<button class="btn block" data-act="backup">' + ico('download') + ' Descargar respaldo (JSON)</button>' +
    '<label class="btn block" for="imp-file" style="cursor:pointer">' + ico('upload') + ' Importar respaldo<input type="file" id="imp-file" accept="application/json,.json" class="sr"></label>' +
    '<button class="btn block" data-act="reset-demo">Restaurar datos de ejemplo</button>' +
    '<button class="btn danger block" data-act="clear-all">' + ico('trash') + ' Borrar todo y empezar de cero</button>' +
    '</div>');
}
function backup() { download('mi-medialuna-respaldo-' + todayStr() + '.json', JSON.stringify(S, null, 2), 'application/json'); toast('Respaldo descargado'); }
function importBackup(file) {
  const rd = new FileReader();
  rd.onload = async () => {
    try {
      const o = JSON.parse(rd.result);
      if (!o || !Array.isArray(o.colleras) || !Array.isArray(o.rodeos) || !Array.isArray(o.carreras)) throw new Error('formato');
      const ok = await confirmDialog('Importar respaldo', 'Esto reemplaza los datos actuales (' + S.carreras.length + ' carreras, ' + S.colleras.length + ' colleras) por los del archivo (' + o.carreras.length + ' carreras, ' + o.colleras.length + ' colleras).', 'Reemplazar', true);
      if (!ok) return;
      S = migrate(o); save(); applyTheme(); closeSheet(); renderAll(); toast('Respaldo importado');
    } catch (e) { toast('El archivo no es un respaldo válido', { err: true }); }
  };
  rd.readAsText(file);
}
async function resetDemo() {
  if (!(await confirmDialog('Datos de ejemplo', 'Se reemplazan tus datos actuales por los de ejemplo. Descarga un respaldo antes si los necesitas.', 'Restaurar', true))) return;
  const aj = S.ajustes; S = migrate(demoData()); S.ajustes = aj; ui.toro = 1; ui.colleraSel = null; run = newRun();
  save(); closeSheet(); renderAll(); toast('Datos de ejemplo restaurados');
}
async function clearAll() {
  if (!(await confirmDialog('¿Borrar todo?', 'Se eliminan colleras, rodeos y carreras de este teléfono. No se puede deshacer (descarga un respaldo antes si dudas).', 'Borrar todo', true))) return;
  const aj = S.ajustes;
  S = migrate({ activeRodeoId: 'rodeo-local', activeSerie: 'libre', colleras: [], carreras: [], rodeos: [{ id: 'rodeo-local', demo: false, nombre: 'Rodeo local', fecha: todayStr(), lugar: 'Medialuna local', asociacion: 'Asociación local', tipo: 'Provincial', asistire: true }], ajustes: aj });
  ui.toro = 1; ui.colleraSel = null; run = newRun();
  save(); closeSheet(); renderAll(); toast('Planilla en blanco');
}

/* =====================================================================
   NAVEGACIÓN + EVENTOS
   ===================================================================== */
const TABS = ['planilla', 'colleras', 'rodeos', 'stats', 'reglas'];
function renderTab(t) {
  if (t === 'planilla') renderPlanilla();
  else if (t === 'colleras') renderColleras();
  else if (t === 'rodeos') renderRodeos();
  else if (t === 'stats') renderStats();
  else if (t === 'reglas') renderReglas();
}
function renderAll() { renderTab(ui.tab); }
function switchTab(t) {
  ui.tab = t;
  TABS.forEach(x => {
    $('#tab-' + x).hidden = x !== t;
    const b = $('#nav [data-tab="' + x + '"]');
    if (x === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  $('#scorebar').hidden = t !== 'planilla';
  $('#main').classList.toggle('with-bar', t === 'planilla');
  renderTab(t); syncWake();
  window.scrollTo(0, 0);
}

const actions = {
  tab: el => switchTab(el.dataset.tab),
  'open-settings': () => settingsSheet(),
  'close-sheet': () => closeSheet(),
  'sheet-bg': (el, e) => { if (e.target === el) closeSheet(); },
  pick: el => { ui.colleraSel = el.dataset.id; renderQueue(); renderCalc(); const c = $('#calc'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  cycle: el => { const c = S.colleras.find(x => x.id === el.dataset.id); if (!c) return; c.estadoPartida = ESTADOS[(ESTADOS.indexOf(c.estadoPartida) + 1) % ESTADOS.length]; save(); renderQueue(); },
  move: el => {
    const list = eligibles(), i = list.findIndex(c => c.id === el.dataset.id), j = i + Number(el.dataset.dir);
    if (i < 0 || j < 0 || j >= list.length) return;
    const t = list[i].orden; list[i].orden = list[j].orden; list[j].orden = t;
    save(); renderQueue(); renderCalc(); vib(15);
  },
  salida: el => { run.salida = Number(el.dataset.v); renderCalc(); vib(10); },
  ataj: el => { const i = Number(el.dataset.i); run.ataj[i] = Number(el.dataset.pts); run.neutros[i] = ''; renderCalc(); vib(10); },
  neutro: el => { const i = Number(el.dataset.i); const n = el.dataset.n; run.ataj[i] = 0; run.neutros[i] = run.neutros[i] === n ? '' : n; renderCalc(); vib(10); },
  malo: el => { run.malos.push({ pts: Number(el.dataset.pts), motivo: el.dataset.m }); renderCalc(); vib(20); },
  'malo-del': el => { run.malos.splice(Number(el.dataset.i), 1); renderCalc(); },
  'malos-clear': () => { run.malos = []; renderCalc(); },
  'save-run': () => saveRun(),
  'del-run': el => deleteRun(el.dataset.id),
  'export-csv': exportCSV, 'share-wa': shareWA, 'share-img': shareImage,
  'new-col': colleraForm,
  'col-filter': el => { ui.colFilter = el.dataset.v; renderColleras(); },
  req: el => { const c = S.colleras.find(x => x.id === el.dataset.id); if (!c) return; c.requisito = !c.requisito; save(); renderColleras(); },
  'del-col': async el => {
    const c = S.colleras.find(x => x.id === el.dataset.id); if (!c) return;
    const n = S.carreras.filter(r => r.colleraId === c.id).length;
    if (!(await confirmDialog('Eliminar collera', c.criadero + (n ? ' tiene ' + n + ' carrera(s) registradas que también se borrarán.' : ' se eliminará.'), 'Eliminar', true))) return;
    S.colleras = S.colleras.filter(x => x.id !== c.id); S.carreras = S.carreras.filter(r => r.colleraId !== c.id);
    save(); renderColleras(); toast('Collera eliminada');
  },
  'new-rodeo': rodeoForm,
  'rod-filter': el => { ui.rodFilter = el.dataset.v; renderRodeos(); },
  asist: el => { const r = S.rodeos.find(x => x.id === el.dataset.id); if (!r) return; r.asistire = !r.asistire; save(); renderRodeos(); },
  'open-rodeo': el => { S.activeRodeoId = el.dataset.id; save(); switchTab('planilla'); toast('Planilla cargada para este rodeo'); },
  'del-rodeo': async el => {
    const r = S.rodeos.find(x => x.id === el.dataset.id); if (!r) return;
    const n = S.carreras.filter(x => x.rodeoId === r.id).length;
    if (!(await confirmDialog('Quitar rodeo', r.nombre + (n ? ' tiene ' + n + ' carrera(s) registradas que también se borrarán.' : ' se quitará del calendario.'), 'Quitar', true))) return;
    S.rodeos = S.rodeos.filter(x => x.id !== r.id); S.carreras = S.carreras.filter(x => x.rodeoId !== r.id);
    if (S.activeRodeoId === r.id) S.activeRodeoId = S.rodeos[0] ? S.rodeos[0].id : null;
    save(); renderRodeos(); toast('Rodeo quitado');
  },
  theme: el => { S.ajustes.tema = el.dataset.v; save(); applyTheme(); settingsSheet(); },
  backup, 'reset-demo': resetDemo, 'clear-all': clearAll,
  install: async () => { if (!deferredInstall) return; deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch (e) {} deferredInstall = null; closeSheet(); }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = actions[el.dataset.act];
  if (fn) fn(el, e);
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault();
  if (f.dataset.form === 'collera') submitCollera(); else if (f.dataset.form === 'rodeo') submitRodeo();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'sel-rodeo') { S.activeRodeoId = t.value || null; save(); renderPlanilla(); }
  else if (t.id === 'sel-serie') { S.activeSerie = t.value; ui.colleraSel = null; save(); renderPlanilla(); }
  else if (t.id === 'sel-toro') { ui.toro = Number(t.value); renderQueue(); renderScoreBar(); }
  else if (t.id === 'sel-collera') { ui.colleraSel = t.value; renderQueue(); renderScoreBar(); }
  else if (t.id === 'imp-file') { if (t.files && t.files[0]) importBackup(t.files[0]); }
  else if (t.dataset && t.dataset.set) {
    const k = t.dataset.set;
    if (k === 'vibrar' || k === 'wake') { S.ajustes[k] = t.checked; if (k === 'wake') syncWake(); }
    else if (k === 'meta') S.ajustes.meta = Math.max(1, Math.min(99, parseInt(t.value, 10) || 15));
    else if (k === 'toros') { S.ajustes.toros = Math.max(1, Math.min(8, parseInt(t.value, 10) || 4)); if (ui.toro > S.ajustes.toros) ui.toro = S.ajustes.toros; }
    save(); if (k === 'vibrar') vib(30);
  }
});
document.addEventListener('input', e => { if (e.target.id === 'glos-q') { ui.glos = e.target.value; renderGlos(); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); $('#confirm-root').innerHTML = ''; } });

/* ---------- conexión + service worker ---------- */
function netStatus() {
  const on = navigator.onLine !== false;
  $('#net').classList.toggle('off', !on);
  $('#net-txt').textContent = on ? 'En línea' : 'Sin internet · OK';
}
window.addEventListener('online', netStatus); window.addEventListener('offline', netStatus);
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}

/* ---------- inicio ---------- */
applyTheme(); netStatus(); save();
switchTab('planilla');
window.__medialuna = { get state() { return S; }, RULES, standings, runTotal };
})();
