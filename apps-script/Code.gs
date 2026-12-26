/**
 * Rotaract Club Samborondón · Puente entre la página web y las hojas del club.
 *
 * Se pega en: hoja "Web · Rotaract Samborondón" → Extensiones → Apps Script.
 * Se publica como "Aplicación web" (Ejecutar como: Yo · Acceso: Cualquier usuario).
 * Pasos completos en docs/SETUP.md.
 *
 * Dos hojas:
 *  - WEB  (esta): Actividades web, Inscripciones, Donaciones, Mensajes, Configuración.
 *  - BASE (Base del club): Actividades, Socios, Aliados, Donaciones, Aspirantes.
 *
 * Base → Web: actividades, directiva (nombre y cargo) y aliados.
 * Web → Base: aspirantes (inscripciones a actividades y mensajes de voluntarios o
 *             para unirse, un solo registro por persona) y donaciones validadas.
 *
 * Endpoints:
 *  - GET  ?action=site         → actividades, logros, aliados, directiva, cifras y datos bancarios
 *  - GET  ?action=wa&k=…       → botón "Escribir" de Seguimiento: marca el contacto y abre WhatsApp
 *  - POST {action:"register"}  → inscripción con control de cupos (+ Aspirantes)
 *  - POST {action:"donate"}    → intención de donación + comprobante a Google Drive
 *  - POST {action:"contact"}   → mensaje (+ Aspirantes si quiere unirse o ser voluntario/a)
 *  - POST {action:"metrics",k} → solo totales para /metricas/ (con clave; ver METRICS)
 *
 * Nunca envía a la web: responsables, notas, montos recaudados, correos o teléfonos.
 */

const WEB_ID = '1vShNAPLCpBmjQh412bGeFvU6xp9hg-ZT-QZN5cCfHOo';
// Dirección pública de esta aplicación web (la que usa la página). Si cambia, cámbiala
// aquí, en assets/ de la web y en la fórmula de Seguimiento!A19.
const WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbzk9ikQPJpIe__i2_JOohfjR47sA2dJ-EC1ML6xVkSubxE_xsuTGZu3bOxP3xeSRwN_4Q/exec';
const DEFAULT_BASE_ID = '1BCtoer8WI0_dlu2Em39qajubDY0WrLtI9XeL2yDC1Yw';

const WEB = {
  activities: 'Actividades web',
  registrations: 'Inscripciones',
  donations: 'Donaciones',
  messages: 'Mensajes',
  config: 'Configuración',
};
const BASE = {
  activities: 'Actividades',
  members: 'Socios',
  allies: 'Aliados',
  donations: 'Donaciones',
  applicants: 'Aspirantes',
  attendance: 'Asistencia',
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'application/pdf': 'pdf',
};
const CACHE_KEY = 'site-v2';
const CACHE_SECONDS = 60;

/* ------------------------------------------------------------------ */
/* Entradas HTTP                                                       */
/* ------------------------------------------------------------------ */

function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'wa') return waClick_(e.parameter);
  try {
    const cache = CacheService.getScriptCache();
    const hit = cache.get(CACHE_KEY);
    if (hit) return json_(JSON.parse(hit));
    const data = buildSite_();
    try { cache.put(CACHE_KEY, JSON.stringify(data), CACHE_SECONDS); } catch (_) {}
    return json_(data);
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  }
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (_) {
    return json_({ ok: false, error: 'bad_request' });
  }
  // Campo trampa: los humanos no lo ven, los bots lo llenan.
  if (body.website) return json_({ ok: true });

  try {
    switch (body.action) {
      case 'register': return json_(register_(body));
      case 'donate': return json_(donate_(body));
      case 'contact': return json_(contact_(body));
      case 'metrics': return json_(metrics_(body));
      default: return json_({ ok: false, error: 'bad_request' });
    }
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  }
}

/* ------------------------------------------------------------------ */
/* Lectura para la web                                                 */
/* ------------------------------------------------------------------ */

function buildSite_() {
  const web = web_();
  const config = readConfig_(web);
  const base = base_(config);
  const tz = web.getSpreadsheetTimeZone();
  const acts = readActivities_(web, base, tz);
  const today = todayIso_(tz);

  const upcoming = acts
    .filter(a => a.show && a.status !== 'Realizada' && a.status !== 'Cancelada')
    .filter(a => !a.date || a.date >= today || a.status === 'En curso')
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))
    .map(a => publicActivity_(a, today, config));

  const past = acts
    .filter(a => a.show && a.status === 'Realizada' && (a.summary.es || a.summary.en))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, 6)
    .map(a => ({
      id: a.id, title: a.title, summary: a.summary, date: a.date,
      place: a.place, type: a.type, image: a.image,
    }));

  return {
    ok: true,
    updated: new Date().toISOString(),
    upcoming,
    past,
    allies: readAllies_(base),
    board: readBoard_(base),
    stats: readStats_(acts),
    bank: {
      bank: config['Banco'] || '',
      type: config['Tipo de cuenta'] || '',
      number: config['Número de cuenta'] || '',
      holder: config['Titular'] || '',
      id: config['Cédula / RUC del titular'] || '',
    },
  };
}

function publicActivity_(a, today, config) {
  const capacity = a.capacity > 0 ? a.capacity : null;
  const remaining = capacity === null ? null : Math.max(0, capacity - a.registered);
  return {
    id: a.id,
    title: a.title,
    summary: a.summary,
    date: a.date,
    time: a.time,
    place: a.place,
    type: a.type,
    allies: a.allies,
    status: a.status,
    dateConfirmed: a.status === 'Confirmada' || a.status === 'En curso',
    capacity,
    remaining,
    canRegister: registrationOpen_(a, today, config) && remaining !== 0,
    acceptsDonations: a.donations,
    image: a.image,
  };
}

function registrationOpen_(a, today, config) {
  if (!a.show || !a.date) return false;
  if (a.status === 'Cancelada' || a.status === 'Realizada') return false;
  if (a.date < today) return false;
  const hours = Number(config['Fin de inscripciones (horas antes)']) || 0;
  if (hours > 0) {
    const start = new Date(a.date + 'T' + (a.time || '00:00') + ':00-05:00');
    if (Date.now() > start.getTime() - hours * 3600 * 1000) return false;
  }
  return true;
}

/** Une las actividades de la Base con los extras de "Actividades web" por ID. */
function readActivities_(web, base, tz) {
  const extras = readExtras_(web);
  const counts = countRegistrations_(web);

  const sh = base.getSheetByName(BASE.activities);
  const range = sh.getDataRange();
  const values = range.getValues();
  const shown = range.getDisplayValues();
  const head = values[0].map(h => String(h).trim());
  const exact = name => head.indexOf(name);
  const C = {
    id: exact('ID'),
    title: exact('Actividad'),
    date: exact('Fecha'),
    time: exact('Hora'),
    place: exact('Lugar'),
    type: exact('Tipo'),
    allies: exact('Aliados'),
    status: exact('Estado'),
    volunteers: exact('Voluntarios'),
    beneficiaries: exact('Beneficiarios'),
    hours: exact('Horas de voluntariado'),
    summary: exact('Resumen para la web'),
  };
  const get = (row, i) => (i >= 0 ? row[i] : '');

  const out = [];
  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    const id = String(get(row, C.id)).trim();
    const titleEs = String(get(row, C.title)).trim();
    if (!id || !titleEs) continue;
    const x = extras[id] || {};
    const rawDate = get(row, C.date);
    const date = rawDate instanceof Date ? Utilities.formatDate(rawDate, tz, 'yyyy-MM-dd') : parseDmy_(String(rawDate));
    out.push({
      id,
      title: { es: titleEs, en: x.titleEn || '' },
      summary: { es: String(get(row, C.summary)).trim(), en: x.summaryEn || '' },
      date,
      time: C.time >= 0 ? String(shown[r][C.time]).trim() : '',
      place: String(get(row, C.place)).trim(),
      type: String(get(row, C.type)).trim(),
      allies: String(get(row, C.allies)).trim(),
      status: String(get(row, C.status)).trim(),
      volunteers: Number(get(row, C.volunteers)) || 0,
      beneficiaries: Number(get(row, C.beneficiaries)) || 0,
      hours: Number(get(row, C.hours)) || 0,
      // Si la actividad no está en "Actividades web", se muestra sin cupos ni donaciones.
      show: x.show !== false,
      capacity: x.capacity || 0,
      registered: counts[id] || 0,
      donations: !!x.donations,
      image: x.image || '',
    });
  }
  return out;
}

function readExtras_(web) {
  const sh = web.getSheetByName(WEB.activities);
  const out = {};
  if (!sh) return out;
  const v = sh.getDataRange().getValues();
  const head = v[0].map(h => String(h).trim());
  const starts = name => head.findIndex(h => h.toLowerCase().startsWith(name.toLowerCase()));
  const C = {
    id: starts('ID'),
    show: starts('Mostrar en la web'),
    capacity: starts('Cupos'),
    donations: starts('Acepta donaciones'),
    titleEn: starts('Actividad (inglés)'),
    summaryEn: starts('Resumen para la web (inglés)'),
    image: starts('Imagen'),
  };
  v.slice(1).forEach(r => {
    const id = String(r[C.id] || '').trim();
    if (!id) return;
    out[id] = {
      show: String(r[C.show] || '').trim().toLowerCase() !== 'no',
      capacity: Number(r[C.capacity]) || 0,
      donations: /^s[ií]/i.test(String(r[C.donations] || '').trim()),
      titleEn: String(r[C.titleEn] || '').trim(),
      summaryEn: String(r[C.summaryEn] || '').trim(),
      image: safeUrl_(String(r[C.image] || '').trim()),
    };
  });
  return out;
}

function countRegistrations_(web) {
  const sh = web.getSheetByName(WEB.registrations);
  const counts = {};
  sh.getDataRange().getValues().slice(1).forEach(r => {
    const id = String(r[1]).trim();
    if (id) counts[id] = (counts[id] || 0) + 1;
  });
  return counts;
}

function readAllies_(base) {
  const sh = base.getSheetByName(BASE.allies);
  if (!sh) return [];
  const v = sh.getDataRange().getValues();
  const head = v[0].map(h => String(h).trim());
  const iName = head.indexOf('Nombre');
  const iType = head.indexOf('Tipo');
  const iIg = head.indexOf('Instagram');
  return v.slice(1)
    .filter(r => String(r[iName]).trim())
    .map(r => ({
      name: String(r[iName]).trim(),
      type: iType >= 0 ? String(r[iType]).trim() : '',
      instagram: iIg >= 0 ? String(r[iIg]).trim().replace(/^@/, '') : '',
    }));
}

function readBoard_(base) {
  const sh = base.getSheetByName(BASE.members);
  if (!sh) return [];
  const v = sh.getDataRange().getValues();
  const head = v[0].map(h => String(h).trim());
  const iName = head.indexOf('Nombre');
  const iRole = head.indexOf('Cargo');
  const iState = head.indexOf('Estado');
  return v.slice(1)
    .filter(r => String(r[iName]).trim() && String(r[iRole]).trim())
    .filter(r => !/^socio/i.test(String(r[iRole]).trim()))
    .filter(r => iState < 0 || String(r[iState]).trim() !== 'Inactivo')
    .map(r => ({ name: String(r[iName]).trim(), role: String(r[iRole]).trim() }));
}

function readStats_(acts) {
  const done = acts.filter(a => a.status === 'Realizada');
  return {
    activities: done.length,
    volunteers: done.reduce((s, a) => s + a.volunteers, 0),
    beneficiaries: done.reduce((s, a) => s + a.beneficiaries, 0),
    hours: done.reduce((s, a) => s + a.hours, 0),
  };
}

function readConfig_(web) {
  const sh = web.getSheetByName(WEB.config);
  const out = {};
  if (!sh) return out;
  sh.getDataRange().getDisplayValues().slice(1).forEach(r => {
    if (r[0]) out[String(r[0]).trim()] = String(r[1]).trim();
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* Métricas internas (solo totales, con clave)                         */
/* ------------------------------------------------------------------ */

const METRICS = { sheet: 'Métricas', days: 'Métricas diarias' };
const METRIC_COLS = {
  asOf: 'Fecha de corte', followers: 'Seguidores', newFollowers: 'Seguidores nuevos', views: 'Vistas',
  outsideViews: 'Vistas de no seguidores', adViews: 'Vistas por pauta', adSpend: 'Gasto en pauta',
};

function metrics_(body) {
  const web = web_();
  const config = readConfig_(web);
  const key = String(config['Clave de métricas'] || '').trim();
  if (!key || String((body && body.k) || '').trim() !== key) return { ok: false, error: 'key' };
  return buildMetrics_(web, base_(config), todayIso_(web.getSpreadsheetTimeZone()));
}

/** Fecha de una celda (Date, dd/mm/aaaa o aaaa-mm-dd) → 'aaaa-mm-dd' o ''. */
function isoDay_(v, tz) {
  if (v instanceof Date) return isNaN(v) ? '' : Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  const s = String(v == null ? '' : v).trim();
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : (parseDmy_(s) || '');
  // Descarta fechas imposibles (mes 13, 31 de febrero…).
  const d = new Date(iso + 'T00:00:00Z');
  return iso && !isNaN(d) && d.toISOString().slice(0, 10) === iso ? iso : '';
}

function addDays_(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Bloques de 7 días desde la primera fecha; devuelve los 8 últimos. */
function weeks_(days, today) {
  if (!days.length) return [];
  const sorted = days.filter(d => d <= today).sort(); // una fecha futura es un error de tipeo
  if (!sorted.length) return [];
  const last = today;
  const out = [];
  for (let from = sorted[0]; from <= last; from = addDays_(from, 7)) {
    const to = addDays_(from, 6);
    out.push({ from, to, n: sorted.filter(d => d >= from && d <= to).length, open: today >= from && today <= to });
  }
  return out.slice(-8);
}

function peopleMetrics_(base, tz, today) {
  const sh = base.getSheetByName(BASE.applicants);
  const C = headerIndex_(sh, AP);
  const rows = sh.getDataRange().getValues().slice(1).filter(r => String(r[C.name]).trim());
  const txt = (r, i) => (i >= 0 ? String(r[i]).trim() : '');
  const grouped = r => /^(true|verdadero|s[ií])$/i.test(txt(r, C.group));
  const count = f => rows.filter(f).length;
  return {
    total: rows.length,
    contacted: count(r => txt(r, C.contact) !== '' && txt(r, C.contact) !== CONTACT.pending),
    inGroup: count(grouped),
    pending: count(r => txt(r, C.stage) === STAGE.volunteer && !grouped(r)),
    members: count(r => txt(r, C.stage) === STAGE.member),
    withOwner: count(r => txt(r, C.owner) !== ''),
    byWeek: weeks_(rows.map(r => isoDay_(r[C.date], tz)).filter(Boolean), today),
  };
}

function clubMetrics_(base, config, tz) {
  const sh = base.getSheetByName(BASE.members);
  const v = sh.getDataRange().getValues();
  const head = v[0].map(h => String(h).trim());
  const iName = head.indexOf('Nombre');
  const iState = head.indexOf('Estado');
  const iIn = head.indexOf('Fecha de ingreso');
  const periodStart = isoDay_(config['Inicio del periodo'], tz);
  const iRole = head.indexOf('Cargo');
  // Los socios honorarios no cuentan como socios activos.
  const active = v.slice(1).filter(r => String(r[iName]).trim() && (iState < 0 || String(r[iState]).trim() !== 'Inactivo')
    && !(iRole >= 0 && /honorari/i.test(String(r[iRole]))));
  const fresh = {};
  active.forEach(r => {
    const d = iIn >= 0 ? isoDay_(r[iIn], tz) : '';
    if (d && periodStart && d >= periodStart) fresh[String(r[iName]).trim()] = true;
  });
  // Mientras nadie tenga fecha de ingreso escrita, se muestran las direcciones de área:
  // en el periodo 2026–2027 las ocupan quienes acaban de entrar.
  if (iRole >= 0 && !active.some(r => iIn >= 0 && isoDay_(r[iIn], tz))) {
    active.forEach(r => { if (/^director/i.test(String(r[iRole]).trim())) fresh[String(r[iName]).trim()] = true; });
  }
  return {
    active: active.length,
    start: Number(config['Socios al inicio']) || 0,
    goal: Number(config['Meta de socios']) || 0,
    periodStart,
    periodEnd: isoDay_(config['Fin del periodo'], tz),
    // Solo quienes ya salen en la directiva pública (nombre y cargo).
    newMembers: readBoard_(base).filter(m => fresh[m.name] && !/^socia/i.test(m.role)),
    newCount: Object.keys(fresh).length,
    honorary: v.slice(1).filter(r => String(r[iName]).trim() && iRole >= 0 && /honorari/i.test(String(r[iRole])) && (iState < 0 || String(r[iState]).trim() !== 'Inactivo'))
      .map(r => ({ name: String(r[iName]).trim(), role: String(r[iRole]).trim() })),
  };
}

function socialMetrics_(web, tz) {
  const read = name => {
    const sh = web.getSheetByName(name);
    return sh ? sh.getDataRange().getValues() : [[]];
  };
  const m = read(METRICS.sheet);
  const head = m[0].map(h => String(h).trim());
  const col = k => head.indexOf(METRIC_COLS[k]);
  let row = null;
  let asOf = '';
  m.slice(1).forEach(r => {
    const d = isoDay_(r[col('asOf')], tz);
    if (d && d >= asOf) { asOf = d; row = r; }
  });
  const out = { asOf };
  Object.keys(METRIC_COLS).filter(k => k !== 'asOf').forEach(k => { out[k] = row ? Number(row[col(k)]) || 0 : 0; });
  out.days = read(METRICS.days).slice(1)
    .map(r => ({ date: isoDay_(r[0], tz), n: Number(r[1]) || 0 }))
    // Solo los 30 días que terminan en la fecha de corte.
    .filter(d => d.date && asOf && d.date <= asOf && d.date > addDays_(asOf, -30))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (out.days.length) out.newFollowers = out.days.reduce((s, d) => s + d.n, 0);
  return out;
}

function buildMetrics_(web, base, today) {
  const tz = web.getSpreadsheetTimeZone();
  const config = readConfig_(web);
  return {
    ok: true,
    updated: today,
    people: peopleMetrics_(base, tz, today),
    club: clubMetrics_(base, config, tz),
    social: socialMetrics_(web, tz),
  };
}

/* ------------------------------------------------------------------ */
/* Inscripción                                                         */
/* ------------------------------------------------------------------ */

function register_(b) {
  const name = clean_(b.name, 120);
  const email = clean_(b.email, 160).toLowerCase();
  const phone = clean_(b.phone, 40);
  const id = clean_(b.activityId, 40);
  if (!name || !isEmail_(email) || !id) return { ok: false, error: 'invalid' };

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: 'busy' };
  try {
    const web = web_();
    const config = readConfig_(web);
    const tz = web.getSpreadsheetTimeZone();
    const act = readActivities_(web, base_(config), tz).find(a => a.id === id);
    if (!act) return { ok: false, error: 'not_found' };
    if (!registrationOpen_(act, todayIso_(tz), config)) return { ok: false, error: 'closed' };

    const sh = web.getSheetByName(WEB.registrations);
    const taken = sh.getDataRange().getValues().slice(1).filter(r => String(r[1]) === id);
    if (taken.some(r => String(r[4]).toLowerCase() === email)) return { ok: false, error: 'duplicate' };
    if (act.capacity > 0 && taken.length >= act.capacity) return { ok: false, error: 'full' };

    sh.appendRow([new Date(), id, act.title.es, name, email, phone, '', '']);
    SpreadsheetApp.flush();
    CacheService.getScriptCache().remove(CACHE_KEY);

    const ap = applicantSafe_(config, {
      name, email, phone, activityId: id,
      note: `Inscripción web: ${act.title.es} (${id})`,
    });

    const remaining = act.capacity > 0 ? act.capacity - taken.length - 1 : null;
    notify_(config,
      `Nueva inscripción: ${act.title.es}`,
      `${name} (${email}${phone ? ', ' + phone : ''}) se inscribió en "${act.title.es}".` +
      (remaining !== null ? `\nCupos restantes: ${remaining}.` : '') +
      applicantLine_(ap) +
      `\n\nVer: ${web.getUrl()}#gid=${sh.getSheetId()}`,
      undefined,
      emailWaLinkSafe_(config, ap, { name, email, phone }));
    return { ok: true, remaining };
  } finally {
    lock.releaseLock();
  }
}

/* ------------------------------------------------------------------ */
/* Donación con comprobante                                            */
/* ------------------------------------------------------------------ */

function donate_(b) {
  const name = clean_(b.name, 120);
  const email = clean_(b.email, 160).toLowerCase();
  const phone = clean_(b.phone, 40);
  const amount = Math.round(Number(b.amount) * 100) / 100;
  const id = clean_(b.activityId, 40);
  const file = b.file || {};
  if (!name || !isEmail_(email) || !(amount > 0) || amount > 100000) return { ok: false, error: 'invalid' };

  const ext = ALLOWED_TYPES[String(file.type || '').toLowerCase()];
  if (!ext || !file.data) return { ok: false, error: 'file_type' };
  const bytes = Utilities.base64Decode(String(file.data));
  if (bytes.length > MAX_FILE_BYTES) return { ok: false, error: 'file_size' };

  const web = web_();
  const config = readConfig_(web);
  const tz = web.getSpreadsheetTimeZone();
  let destination = 'Donación general';
  let destId = '';
  if (id) {
    const act = readActivities_(web, base_(config), tz).find(a => a.id === id && a.donations);
    if (act) { destination = act.title.es; destId = act.id; }
  }

  const folder = receiptsFolder_(web);
  const stamp = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HHmm');
  const fileName = `${stamp} · ${name} · $${amount.toFixed(2)}.${ext}`;
  const saved = folder.createFile(Utilities.newBlob(bytes, file.type, fileName));

  const sh = web.getSheetByName(WEB.donations);
  sh.appendRow([new Date(), destId, destination, name, email, phone, amount, saved.getUrl(), 'Pendiente', '', '']);

  notify_(config,
    `Nueva donación por validar: $${amount.toFixed(2)}`,
    `${name} (${email}${phone ? ', ' + phone : ''}) reportó una donación de $${amount.toFixed(2)} para "${destination}".` +
    `\nComprobante: ${saved.getUrl()}` +
    `\n\nValídala en: ${web.getUrl()}#gid=${sh.getSheetId()} (cambia Estado a "Validada" y pasa sola a la Base).`);
  return { ok: true };
}

function receiptsFolder_(web) {
  const sh = web.getSheetByName(WEB.config);
  const rows = sh.getDataRange().getValues();
  const r = rows.findIndex(row => String(row[0]).trim() === 'Carpeta de comprobantes (ID)');
  const savedId = r >= 0 ? String(rows[r][1]).trim() : '';
  if (savedId) {
    try { return DriveApp.getFolderById(savedId); } catch (_) {}
  }
  const folder = DriveApp.createFolder('Comprobantes de donaciones (web) · Rotaract Samborondón');
  if (r >= 0) sh.getRange(r + 1, 2).setValue(folder.getId());
  else sh.appendRow(['Carpeta de comprobantes (ID)', folder.getId(), 'Lo llena solo el script. No lo cambies.']);
  return folder;
}

/* ------------------------------------------------------------------ */
/* Contacto                                                            */
/* ------------------------------------------------------------------ */

const REASONS = {
  join: 'Quiero ser parte del club',
  volunteer: 'Quiero ser voluntario/a',
  partner: 'Alianza o patrocinio',
  other: 'Otro',
};

function contact_(b) {
  const name = clean_(b.name, 120);
  const email = clean_(b.email, 160).toLowerCase();
  const phone = clean_(b.phone, 40);
  const instagram = clean_(String(b.instagram || '').trim().replace(/^@+/, ''), 60).replace(/^'/, '');
  const reason = REASONS[b.reason] || REASONS.other;
  const message = clean_(b.message, 3000, true);
  if (!name || !isEmail_(email) || !message) return { ok: false, error: 'invalid' };
  // Quien quiere unirse o ser voluntario debe dar edad (20-32) y cédula válida.
  const cedula = String(b.cedula || '').replace(/\D/g, '');
  if (TO_APPLICANTS[b.reason]) {
    const n = Number(b.age);
    if (!Number.isInteger(n) || n < AGE_MIN || n > AGE_MAX || !cedulaOk_(cedula)) return { ok: false, error: 'invalid' };
  }

  const web = web_();
  const config = readConfig_(web);
  let ap = null;
  if (TO_APPLICANTS[b.reason]) {
    const lock = LockService.getScriptLock();
    if (lock.tryLock(15000)) {
      try {
        ap = applicantSafe_(config, {
          name, email, phone, instagram, age: b.age, cedula,
          note: `Web · ${reason}: ${message}`,
        });
      } finally {
        lock.releaseLock();
      }
    } else {
      ap = { status: 'error' };
    }
  }
  const toBase = !ap ? '' : ap.status === 'error' ? 'Error: revisar' : 'Sí';
  web.getSheetByName(WEB.messages).appendRow([new Date(), name, email, phone, reason, message, 'Nuevo', toBase]);

  notify_(config,
    `Nuevo mensaje en la web: ${reason}`,
    `${name} (${email}${phone ? ', ' + phone : ''}) escribió:\n\n${message}` +
    applicantLine_(ap) +
    `\n\nResponder a: ${email}`,
    email,
    emailWaLinkSafe_(config, ap, { name, email, phone }));
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Aspirantes: un solo registro por persona                            */
/* ------------------------------------------------------------------ */

// Encabezados de Aspirantes (Base). Se buscan por nombre exacto: el orden puede cambiar.
const AP = {
  date: 'Fecha de contacto',
  name: 'Nombre',
  cedula: 'Cédula',
  age: 'Edad',
  phone: 'Teléfono',
  instagram: 'Instagram',
  email: 'Correo',
  source: 'Cómo nos conoció',
  activity: 'Actividades inscritas (web)',
  stage: 'Etapa',
  contact: 'Contacto',
  group: 'En el grupo',
  owner: 'Responsable de seguimiento',
  project: 'Presentó proyecto',
  projectDone: 'Fecha de ejecución del proyecto',
  notes: 'Notas',
  contactChanged: 'Último cambio de contacto',
  applicantSince: 'Fecha como aspirante',
  memberSince: 'Fecha como socio/a',
};
const STAGE = { volunteer: 'Voluntario/a', applicant: 'Aspirante', member: 'Socio/a', dropped: 'No continuó' };
const CONTACT = { pending: 'Por contactar', sent: 'Mensaje preliminar enviado', replied: 'Respondió', noReply: 'Sin respuesta' };

// Motivos de contacto que pasan a Aspirantes (todos entran como Voluntario/a).
const TO_APPLICANTS = { join: true, volunteer: true };

// Edad permitida en el formulario de contacto para join/volunteer (igual que min/max de index.html).
const AGE_MIN = 20;
const AGE_MAX = 32;

/** Cédula ecuatoriana: 10 dígitos, provincia 01-24 o 30, tercer dígito < 6 y dígito verificador (módulo 10). */
function cedulaOk_(v) {
  const c = String(v == null ? '' : v).replace(/\D/g, '');
  if (!/^\d{10}$/.test(c)) return false;
  const prov = Number(c.slice(0, 2));
  if (!((prov >= 1 && prov <= 24) || prov === 30)) return false;
  if (Number(c[2]) > 5) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let d = Number(c[i]) * (i % 2 === 0 ? 2 : 1);
    if (d > 9) d -= 9;
    sum += d;
  }
  return (10 - (sum % 10)) % 10 === Number(c[9]);
}

/** { clave: índice de columna (desde 0) o -1 } según los encabezados exactos de la fila 1. */
function headerIndex_(sheet, names) {
  const head = sheet.getDataRange().getValues()[0].map(h => String(h).trim().toLowerCase());
  const out = {};
  Object.keys(names).forEach(k => { out[k] = head.indexOf(String(names[k]).toLowerCase()); });
  return out;
}

/** Busca a la persona en Aspirantes por correo o teléfono. Devuelve { row (desde 1), name } o null. */
function findApplicant_(base, who) {
  const sh = base.getSheetByName(BASE.applicants);
  const values = sh.getDataRange().getValues();
  const C = headerIndex_(sh, AP);
  const email = String(who.email || '').trim().toLowerCase();
  const phone = phoneKey_(who.phone);
  const found = i => ({ row: i + 1, name: String(values[i][C.name]).trim() });
  const emailAt = i => (C.email >= 0 ? String(values[i][C.email]).trim().toLowerCase() : '');
  if (email) {
    for (let i = 1; i < values.length; i++) if (emailAt(i) === email) return found(i);
  }
  // Si no coincide el correo, basta el teléfono (la misma persona a veces usa otro correo).
  if (phone && C.phone >= 0) {
    for (let i = 1; i < values.length; i++) if (phoneKey_(values[i][C.phone]) === phone) return found(i);
  }
  return null;
}

/** Evita que un texto que empieza con = + - @ se guarde como fórmula. */
function escape_(v) {
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

/**
 * Escribe la fila justo debajo del último valor de la columna key (0). No usa
 * appendRow porque las casillas (FALSE) hacen que la hoja parezca llena hasta abajo,
 * y no escribe en las columnas calculadas del final (Actividades asistidas, etc.).
 */
function writeAfterLast_(sh, row, key) {
  const col = sh.getRange(1, key + 1, sh.getMaxRows(), 1).getValues();
  let last = 1;
  for (let i = col.length - 1; i >= 1; i--) if (String(col[i][0]).trim() !== '') { last = i + 1; break; }
  const target = last + 1;
  // Solo hasta la última celda con dato: las columnas calculadas del final no se tocan.
  let width = row.length;
  while (width > 1 && (row[width - 1] === '' || row[width - 1] == null)) width--;
  const cells = row.slice(0, width);
  if (target > sh.getMaxRows()) sh.appendRow(cells);
  else sh.getRange(target, 1, 1, width).setValues([cells]);
  return target;
}

/**
 * Agrega a la persona a Aspirantes, o si ya está (mismo correo o teléfono)
 * completa los datos vacíos, suma la actividad y deja una nota con fecha.
 * Fila nueva: Etapa "Voluntario/a", Contacto "Por contactar".
 * Nunca cambia Etapa, Contacto ni Responsable de alguien que ya está: eso lo lleva el club.
 * Los socios (correo en Socios) no se agregan.
 * Devuelve { status: 'new' | 'updated' | 'member', row }.
 */
function upsertApplicant_(base, p, when) {
  const tz = base.getSpreadsheetTimeZone();
  const stamp = Utilities.formatDate(when || new Date(), tz, 'dd/MM/yyyy');
  const email = String(p.email || '').trim().toLowerCase();
  const age = Number(p.age) > 0 && Number(p.age) < 100 ? Number(p.age) : '';
  const ig = p.instagram ? '@' + String(p.instagram).replace(/^'?@*/, '') : '';
  // Con apóstrofe inicial la hoja lo guarda como texto y no pierde el cero de adelante.
  const cedulaText = /^\d{10}$/.test(String(p.cedula || '')) ? "'" + p.cedula : '';

  if (email && isMemberEmail_(base, email)) return { status: 'member' };

  const sh = base.getSheetByName(BASE.applicants);
  const C = headerIndex_(sh, AP);
  const width = sh.getDataRange().getValues()[0].length;
  const hit = findApplicant_(base, { email, phone: p.phone });
  const note = `[${stamp}] ${p.note || 'Desde la web'}`;

  if (!hit) {
    const row = new Array(width).fill('');
    const set = (i, v) => { if (i >= 0) row[i] = escape_(v); };
    set(C.date, when || new Date());
    set(C.name, p.name);
    set(C.cedula, cedulaText);
    set(C.age, age);
    set(C.phone, p.phone || '');
    set(C.instagram, ig);
    set(C.email, email);
    set(C.source, 'Página web');
    set(C.activity, p.activityId || '');
    set(C.stage, STAGE.volunteer);
    set(C.contact, CONTACT.pending);
    set(C.notes, note);
    return { status: 'new', row: writeAfterLast_(sh, row, C.name) };
  }

  // Ya existe: completar lo que falte y sumar la nota.
  const rowNum = hit.row;
  const cur = sh.getRange(rowNum, 1, 1, width).getValues()[0];
  const fill = (i, v) => {
    if (i >= 0 && v !== '' && v != null && String(cur[i]).trim() === '') sh.getRange(rowNum, i + 1).setValue(escape_(v));
  };
  fill(C.cedula, cedulaText);
  fill(C.age, age);
  fill(C.phone, p.phone || '');
  fill(C.instagram, ig);
  fill(C.email, email);
  if (C.activity >= 0 && p.activityId) {
    const ids = String(cur[C.activity]).split(',').map(s => s.trim()).filter(Boolean);
    if (ids.indexOf(p.activityId) < 0) {
      ids.push(p.activityId);
      sh.getRange(rowNum, C.activity + 1).setValue(escape_(ids.join(', ')));
    }
  }
  if (C.notes >= 0) {
    const prev = String(cur[C.notes]).trim();
    if (prev.indexOf(p.note || 'Desde la web') < 0) {
      sh.getRange(rowNum, C.notes + 1).setValue(prev ? prev + '\n' + note : note);
    }
  }
  return { status: 'updated', row: rowNum };
}

/** Igual que upsertApplicant_, pero un error no tumba la inscripción ni el mensaje. */
function applicantSafe_(config, p) {
  try {
    return upsertApplicant_(base_(config), p);
  } catch (err) {
    console.error('No se pudo pasar a Aspirantes: ' + err);
    return { status: 'error' };
  }
}

/** emailWaLink_ que nunca rompe el aviso. */
function emailWaLinkSafe_(config, ap, who) {
  try {
    return emailWaLink_(base_(config), ap, who);
  } catch (err) {
    console.warn('No se pudo armar el botón de WhatsApp: ' + err);
    return '';
  }
}

function applicantLine_(ap) {
  if (!ap) return '';
  switch (ap.status) {
    case 'new': return `\n\nSe agregó a Aspirantes (fila ${ap.row}) como Voluntario/a, por contactar.`;
    case 'updated': return `\n\nYa estaba en Aspirantes (fila ${ap.row}): se le agregó una nota.`;
    case 'member': return '\n\nEs socio/a del club: no se agregó a Aspirantes.';
    default: return '\n\nOjo: no se pudo pasar a Aspirantes. Revisar a mano.';
  }
}

function isMemberEmail_(base, email) {
  const sh = base.getSheetByName(BASE.members);
  if (!sh) return false;
  const v = sh.getDataRange().getValues();
  const i = v[0].map(h => String(h).trim().toLowerCase()).indexOf('correo');
  if (i < 0) return false;
  return v.slice(1).some(r => String(r[i]).trim().toLowerCase() === email);
}

/** Últimos 9 dígitos del teléfono (celular de Ecuador sin 0 ni +593). */
function phoneKey_(v) {
  const d = String(v || '').replace(/\D/g, '');
  return d.length >= 9 ? d.slice(-9) : '';
}

/**
 * Córrela UNA vez desde el editor: pasa a Aspirantes a quienes ya se
 * inscribieron en actividades o escribieron como voluntario/a o para unirse
 * antes de este cambio. No duplica: si alguien ya está, solo suma la nota.
 */
function backfillApplicants() {
  const web = web_();
  const config = readConfig_(web);
  const base = base_(config);
  const tally = { new: 0, updated: 0, member: 0, attended: 0 };

  const ins = web.getSheetByName(WEB.registrations).getDataRange().getValues().slice(1);
  ins.forEach(r => {
    const [when, id, title, name, email, phone] = r;
    if (!name || !email) return;
    const res = upsertApplicant_(base, {
      name: String(name).trim(), email, phone: String(phone || '').trim(), activityId: String(id).trim(),
      note: `Inscripción web: ${title} (${id})`,
    }, when instanceof Date ? when : null);
    tally[res.status]++;
    if (attendFromRegistration_(base, r) === 'added') tally.attended++;
  });

  const msgSh = web.getSheetByName(WEB.messages);
  const msgs = msgSh.getDataRange().getValues();
  const reasonKey = Object.keys(REASONS).reduce((o, k) => (o[REASONS[k]] = k, o), {});
  for (let i = 1; i < msgs.length; i++) {
    const [when, name, email, phone, reason, message, , done] = msgs[i];
    if (!TO_APPLICANTS[reasonKey[reason]] || !name) continue;
    if (String(done).trim() === 'Sí') continue; // ya pasó por la web
    const res = upsertApplicant_(base, {
      name: String(name).trim(), email, phone: String(phone || '').trim(),
      note: `Web · ${reason}: ${message}`,
    }, when instanceof Date ? when : null);
    tally[res.status]++;
    msgSh.getRange(i + 1, 8).setValue('Sí');
  }

  console.log(`Aspirantes: ${tally.new} nuevos, ${tally.updated} ya estaban (nota agregada), ${tally.member} socios omitidos. Asistencias pasadas: ${tally.attended}.`);
}

/* ------------------------------------------------------------------ */
/* Fechas automáticas y asistencia (activadores instalables, setup())  */
/* ------------------------------------------------------------------ */

// Encabezados de Asistencia (Base).
const AT = { activity: 'ID actividad', name: 'Nombre', origin: 'Origen', date: 'Fecha de registro' };

/**
 * Activador sobre la Base. En Aspirantes guarda solo:
 *  - Nombre nuevo sin fecha      → "Fecha de contacto" = hoy
 *  - Contacto cambia            → "Último cambio de contacto" = hoy
 *  - Etapa pasa a Aspirante     → "Fecha como aspirante" = hoy (si estaba vacía)
 *  - Etapa pasa a Socio/a       → "Fecha como socio/a" = hoy (si estaba vacía)
 * Funciona al pegar o editar varias filas a la vez.
 */
function onBaseEdit(e) {
  if (!e || !e.range) return;
  const sh = e.range.getSheet();
  if (sh.getName() !== BASE.applicants) return;
  const C = headerIndex_(sh, AP);
  const c1 = e.range.getColumn() - 1;
  const c2 = e.range.getLastColumn() - 1;
  const touches = i => i >= 0 && i >= c1 && i <= c2;
  if (!touches(C.contact) && !touches(C.stage) && !touches(C.name)) return;

  const first = Math.max(2, e.range.getRow());
  const last = e.range.getLastRow();
  if (last < first) return;
  const width = sh.getDataRange().getValues()[0].length;
  const rows = sh.getRange(first, 1, last - first + 1, width).getValues();
  const now = new Date();

  rows.forEach((r, k) => {
    const rowNum = first + k;
    // Fila agregada a mano: se le pone la Fecha de contacto.
    if (touches(C.name) && C.date >= 0 && String(r[C.name]).trim() && String(r[C.date]).trim() === '') {
      sh.getRange(rowNum, C.date + 1).setValue(now);
    }
    if (touches(C.contact) && C.contactChanged >= 0 && String(r[C.contact]).trim()) {
      sh.getRange(rowNum, C.contactChanged + 1).setValue(now);
    }
    if (touches(C.stage)) {
      const stage = String(r[C.stage]).trim();
      const target = stage === STAGE.applicant ? C.applicantSince : stage === STAGE.member ? C.memberSince : -1;
      if (target >= 0 && String(r[target]).trim() === '') sh.getRange(rowNum, target + 1).setValue(now);
    }
  });
}

/** Activador sobre la hoja Web: "Asistió = Sí" en Inscripciones → fila en Asistencia de la Base. */
function onRegistrationEdit(e) {
  if (!e || !e.range) return;
  const sh = e.range.getSheet();
  const ATTENDED_COL = 7; // G · Asistió
  if (sh.getName() !== WEB.registrations) return;
  if (e.range.getColumn() > ATTENDED_COL || e.range.getLastColumn() < ATTENDED_COL) return;
  const first = Math.max(2, e.range.getRow());
  const last = e.range.getLastRow();
  if (last < first) return;
  const base = base_(readConfig_(e.source));
  sh.getRange(first, 1, last - first + 1, ATTENDED_COL).getValues().forEach(r => {
    attendFromRegistration_(base, r);
  });
}

/** r = fila de Inscripciones [Fecha, ID, Actividad, Nombre, Correo, Teléfono, Asistió]. */
function attendFromRegistration_(base, r) {
  if (!/^s[ií]/i.test(String(r[6]).trim())) return null;
  const hit = findApplicant_(base, { email: r[4], phone: r[5] });
  if (!hit || !hit.name) return null;
  return addAttendance_(base, { activityId: String(r[1]).trim(), name: hit.name, origin: 'Web', when: new Date() });
}

/** Agrega una asistencia si no existe ya la misma actividad + nombre. */
function addAttendance_(base, a) {
  const sh = base.getSheetByName(BASE.attendance);
  if (!sh || !a.activityId || !a.name) return 'missing';
  const C = headerIndex_(sh, AT);
  const values = sh.getDataRange().getValues();
  const key = (id, n) => String(id).trim() + '|' + String(n).trim().toLowerCase();
  const want = key(a.activityId, a.name);
  if (values.slice(1).some(r => key(r[C.activity], r[C.name]) === want)) return 'exists';
  const row = new Array(values[0].length).fill('');
  row[C.activity] = escape_(a.activityId);
  row[C.name] = escape_(a.name);
  if (C.origin >= 0) row[C.origin] = a.origin || 'Manual';
  if (C.date >= 0) row[C.date] = a.when || new Date();
  sh.appendRow(row);
  return 'added';
}

/* ------------------------------------------------------------------ */
/* Botón "Escribir" de Seguimiento → marca el contacto y abre WhatsApp  */
/* ------------------------------------------------------------------ */

// Celdas de la pestaña Seguimiento (Base): plantilla del mensaje y clave de los enlaces.
const SEG = { sheet: 'Seguimiento', templateRow: 4, templateCol: 4, keyRow: 4, keyCol: 8 };

/**
 * p = { k: clave, m: 'new' | 'again', e: correo, t: 9 dígitos del celular, n: nombre del saludo }
 *  - new:   Contacto "Por contactar" (o vacío) → "Mensaje preliminar enviado"; abre WhatsApp con la plantilla.
 *  - again: no cambia Contacto; reinicia "Último cambio de contacto"; abre WhatsApp sin texto.
 * Nunca baja un Contacto que ya avanzó (Respondió, etc.).
 */
function waClick_(p) {
  const page = (title, body) => HtmlService.createHtmlOutput(
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<div style="font:16px system-ui,sans-serif;max-width:420px;margin:40px auto;text-align:center">' +
    `<h2 style="color:#D41367">${html_(title)}</h2>${body}</div>`).setTitle('Rotaract · WhatsApp');

  const phone = String(p.t || '');
  if (!/^\d{9}$/.test(phone)) return page('Enlace no válido', '');
  const base = base_(readConfig_(web_()));
  const seg = base.getSheetByName(SEG.sheet);
  const key = seg ? String(seg.getRange(SEG.keyRow, SEG.keyCol).getValue()).trim() : '';
  if (!key || String(p.k || '') !== key) return page('Enlace no válido', '');

  const name = String(p.n || '').slice(0, 80);
  let note = '';
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const hit = findApplicant_(base, { email: p.e, phone });
    if (!hit) {
      note = 'No encontré a la persona en Aspirantes: actualízala a mano.';
    } else {
      const sh = base.getSheetByName(BASE.applicants);
      const C = headerIndex_(sh, AP);
      const contact = C.contact >= 0 ? String(sh.getRange(hit.row, C.contact + 1).getValue()).trim() : '';
      const stamp = () => { if (C.contactChanged >= 0) sh.getRange(hit.row, C.contactChanged + 1).setValue(new Date()); };
      if (p.m === 'new' && (contact === '' || contact === CONTACT.pending)) {
        sh.getRange(hit.row, C.contact + 1).setValue(CONTACT.sent);
        stamp();
        note = `${hit.name}: marcado como "${CONTACT.sent}".`;
      } else if (p.m === 'again' && contact === CONTACT.sent) {
        stamp();
        note = `${hit.name}: se reinició la cuenta de días sin respuesta.`;
      } else {
        note = `${hit.name}: no cambié nada (Contacto ya es "${contact}").`;
      }
    }
  } finally {
    lock.releaseLock();
  }

  let url = 'https://api.whatsapp.com/send?phone=593' + phone;
  if (p.m === 'new' && seg) {
    const tpl = String(seg.getRange(SEG.templateRow, SEG.templateCol).getValue());
    url += '&text=' + encodeURIComponent(tpl.split('{nombre}').join(name));
  }
  return page('✓ Listo',
    `<p>${html_(note)}</p>` +
    `<p><a href="${html_(url)}" target="_top" style="display:inline-block;padding:14px 22px;border-radius:999px;background:#25D366;color:#fff;text-decoration:none;font-weight:600">Abrir WhatsApp</a></p>` +
    `<script>try{window.top.location.href=${JSON.stringify(url).replace(/</g, '\\u003c')}}catch(e){}</script>`);
}

/** "Ximena Leonela Jimenez Fierro" → "Ximena Jimenez"; igual que el saludo de Seguimiento. */
function greetingName_(full) {
  const w = String(full || '').trim().split(/\s+/).filter(Boolean);
  const pick = w.length >= 4 ? [w[0], w[2]] : w.slice(0, 2);
  return pick.map(x => x.charAt(0).toUpperCase() + x.slice(1).toLowerCase()).join(' ');
}

/**
 * Enlace del botón "Escribir por WhatsApp" del correo de aviso.
 *  - Persona nueva en Aspirantes: pasa por la página del club (marca el contacto y abre la plantilla).
 *  - Ya estaba en Aspirantes: abre el chat sin tocar nada (puede ir más adelantada).
 *  - Socio/a, error o sin celular válido: ''.
 */
function emailWaLink_(base, ap, who) {
  const phone = phoneKey_(who.phone);
  if (!phone || !ap || (ap.status !== 'new' && ap.status !== 'updated')) return '';
  if (ap.status === 'updated') return 'https://api.whatsapp.com/send?phone=593' + phone;
  const seg = base.getSheetByName(SEG.sheet);
  const key = seg ? String(seg.getRange(SEG.keyRow, SEG.keyCol).getValue()).trim() : '';
  if (!key) return 'https://api.whatsapp.com/send?phone=593' + phone;
  return `${WEBAPP_URL}?action=wa&k=${encodeURIComponent(key)}&m=new&t=${phone}` +
    `&e=${encodeURIComponent(String(who.email || ''))}&n=${encodeURIComponent(greetingName_(who.name))}`;
}

function html_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ------------------------------------------------------------------ */
/* Donación validada → Base (activador instalable, lo crea setup())    */
/* ------------------------------------------------------------------ */

function onDonationEdit(e) {
  if (!e || !e.range) return;
  const sh = e.range.getSheet();
  if (sh.getName() !== WEB.donations || e.range.getColumn() > 9 || e.range.getLastColumn() < 9) return;
  const web = e.source;
  const config = readConfig_(web);
  const first = Math.max(2, e.range.getRow());
  const last = e.range.getLastRow();
  if (last < first) return;
  const rows = sh.getRange(first, 1, last - first + 1, 11).getValues();
  const baseDonations = base_(config).getSheetByName(BASE.donations);
  let moved = 0;
  rows.forEach((v, i) => {
    if (String(v[8]) !== 'Validada' || String(v[9]) === 'Sí') return;
    baseDonations.appendRow([v[0], v[1], v[2], v[3], 'Persona', 'Dinero', v[6], '', '', 'Desde la web · ' + v[4] + ' · ' + v[7]]);
    sh.getRange(first + i, 10).setValue('Sí');
    moved++;
  });
  if (moved) web.toast(`${moved} donación(es) pasada(s) a Donaciones de la Base.`, 'Rotaract', 5);
}

/* ------------------------------------------------------------------ */
/* Configuración inicial (se corre a mano desde el editor)             */
/* ------------------------------------------------------------------ */

/**
 * Córrela una vez: pide permisos (hojas, Drive, correo), crea la carpeta de
 * comprobantes e instala el activador que pasa las donaciones validadas a la Base.
 */
function setup() {
  const web = web_();
  const folder = receiptsFolder_(web);
  const base = base_(readConfig_(web));
  const triggers = { onDonationEdit: web, onRegistrationEdit: web, onBaseEdit: base };
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() in triggers)
    .forEach(t => ScriptApp.deleteTrigger(t));
  Object.keys(triggers).forEach(fn => ScriptApp.newTrigger(fn).forSpreadsheet(triggers[fn]).onEdit().create());
  console.log('Carpeta de comprobantes: ' + folder.getUrl());
  console.log('Activadores instalados: ' + Object.keys(triggers).join(', ') + '.');
  console.log(JSON.stringify(buildSite_(), null, 2));
}

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

function web_() {
  return SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(WEB_ID);
}

function base_(config) {
  const id = (config && config['ID de la Base del club']) || DEFAULT_BASE_ID;
  return SpreadsheetApp.openById(id);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function notify_(config, subject, body, replyTo, waUrl) {
  const to = (config['Correo para avisos'] || '').trim();
  if (!to) return;
  try {
    const opts = { name: 'Web Rotaract Samborondón' };
    if (replyTo) opts.replyTo = replyTo;
    if (waUrl) {
      opts.htmlBody =
        `<div style="font:14px/1.5 system-ui,sans-serif">${html_(body).replace(/\n/g, '<br>')}` +
        `<p style="margin:24px 0"><a href="${html_(waUrl)}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#25D366;color:#fff;text-decoration:none;font-weight:600">Escribir por WhatsApp</a></p></div>`;
      body += `\n\nEscribir por WhatsApp: ${waUrl}`;
    }
    MailApp.sendEmail(to, '[Web] ' + subject, body, opts);
  } catch (err) {
    console.warn('No se pudo enviar el aviso: ' + err);
  }
}

function clean_(v, max, multiline) {
  // Quita espacios sobrantes y evita que un texto empiece con = + - @ (inyección de fórmulas).
  let s = String(v == null ? '' : v);
  s = multiline ? s.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n') : s.replace(/\s+/g, ' ');
  s = s.trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function isEmail_(s) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
}

function safeUrl_(s) {
  return /^https:\/\//i.test(s) ? s : '';
}

function todayIso_(tz) {
  return Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
}

function parseDmy_(s) {
  const m = s.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}
