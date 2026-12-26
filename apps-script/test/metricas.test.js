const assert = require('assert');
const { mkSheet, mkBook, load, test, AP_HEADERS } = require('./harness');

const H = n => AP_HEADERS.indexOf(n);
const row = f => { const r = new Array(AP_HEADERS.length).fill(''); Object.keys(f).forEach(k => { r[H(k)] = f[k]; }); return r; };
const pick = (o, ks) => ks.reduce((a, k) => ((a[k] = o[k]), a), {});

const KEY = 'clave-de-prueba';
const TODAY = '2026-12-22';
const pad = n => String(n).padStart(2, '0');
const Utilities = {
  formatDate: (d, tz, f) => {
    const x = new Date(d);
    return f === 'yyyy-MM-dd' ? `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}` : `${pad(x.getDate())}/${pad(x.getMonth() + 1)}/${x.getFullYear()}`;
  },
};

function mundo(applicants, members, config) {
  const cfg = Object.assign({ 'Clave de métricas': KEY, 'Meta de socios': '40', 'Socios al inicio': '7', 'Inicio del periodo': '01/07/2026', 'Fin del periodo': '30/06/2027' }, config);
  const web = mkBook({
    Configuración: mkSheet('Configuración', [['Campo', 'Valor'], ...Object.entries(cfg)]),
    'Métricas': mkSheet('Métricas', [['Fecha de corte', 'Seguidores', 'Seguidores nuevos', 'Vistas', 'Vistas de no seguidores', 'Vistas por pauta', 'Gasto en pauta'],
      ['01/12/2026', 500, 10, 100, 50, 0, 0], ['22/12/2026', 1000, 200, 4000, 3000, 2000, 50]]),
    'Métricas diarias': mkSheet('Métricas diarias', [['Fecha', 'Seguidores nuevos'], ['20/12/2026', 5], [new Date(2026, 11, 21), 7], ['', '']]),
    Inscripciones: mkSheet('Inscripciones', [['Fecha', 'ID']]),
  });
  const base = mkBook({
    Aspirantes: mkSheet('Aspirantes', [AP_HEADERS, ...applicants]),
    Socios: mkSheet('Socios', [['Nombre', 'Cargo', 'Correo', 'Teléfono', 'Fecha de ingreso', 'Estado', 'Notas'], ...members]),
    Actividades: mkSheet('Actividades', [['ID', 'Actividad', 'Fecha']]),
  });
  const gs = load({
    Utilities,
    SpreadsheetApp: { getActiveSpreadsheet: () => web, openById: () => base },
    ContentService: { MimeType: { JSON: 'j' }, createTextOutput: s => ({ setMimeType: () => JSON.parse(s) }) },
  });
  return { gs, web, base };
}

const call = (body, config) => { const w = mundo([], [], config); return JSON.parse(JSON.stringify(w.gs.metrics_(body))); };

test('clave errónea, vacía o sin configurar no entrega nada', () => {
  ['', 'mala', undefined].forEach(k => assert.deepStrictEqual(call({ k }), { ok: false, error: 'key' }));
  assert.deepStrictEqual(call({ k: '' }, { 'Clave de métricas': '' }), { ok: false, error: 'key' });
});

test('doPost atiende metrics', () => {
  const { gs } = mundo([], []);
  const res = gs.doPost({ postData: { contents: JSON.stringify({ action: 'metrics', k: KEY }) } });
  assert.strictEqual(res.ok, true);
});

const APS = [
  row({ Nombre: 'Ana Prueba', 'Fecha de contacto': new Date(2026, 10, 21), Teléfono: '0991112223', Correo: 'ana@x.com', Cédula: '0912345678', Notas: 'nota privada', Etapa: 'Voluntario/a', Contacto: 'Respondió', 'En el grupo': true }),
  row({ Nombre: 'B', 'Fecha de contacto': '05/12/2026', Etapa: 'Voluntario/a', Contacto: 'Mensaje preliminar enviado', 'En el grupo': 'TRUE', 'Responsable de seguimiento': 'X' }),
  row({ Nombre: 'C', 'Fecha de contacto': new Date(2026, 11, 20), Etapa: 'Voluntario/a', Contacto: 'Por contactar' }),
  row({ Nombre: 'D', Etapa: 'Voluntario/a', Contacto: '' }),
  row({ Nombre: 'E', 'Fecha de contacto': new Date(2026, 11, 21), Etapa: 'No continuó', Contacto: 'Respondió' }),
  row({ 'En el grupo': false }), row({}), row({}),
];
const MEMBERS = [
  ['Vieja Socia', 'Presidencia', '', '', '01/01/2020', '', ''],
  ['Nueva Directora', 'Directora de Imagen', '', '', new Date(2026, 8, 1), '', ''],
  ['Nueva Sin Cargo', 'Socia', '', '', '01/09/2026', '', ''],
  ['Ya no', 'Tesorería', '', '', '01/09/2026', 'Inactivo', ''],
  ['Invitado', 'Socio honorario', '', '', '', 'Activo', ''],
  ['', '', '', '', '', '', ''],
];
const w = mundo(APS, MEMBERS);
const res = JSON.parse(JSON.stringify(w.gs.buildMetrics_(w.web, w.base, TODAY)));
const people = res.people;

test('cuenta personas, grupo y pendientes', () => {
  assert.deepStrictEqual(pick(people, ['total', 'contacted', 'inGroup', 'pending', 'members', 'withOwner']),
    { total: 5, contacted: 3, inGroup: 2, pending: 2, members: 0, withOwner: 1 });
});

test('fecha vacía cuenta en el total y no rompe las semanas', () => {
  assert.strictEqual(people.byWeek.reduce((s, x) => s + x.n, 0), 4);
  assert.strictEqual(people.byWeek[0].from, '2026-11-21');
  assert.strictEqual(people.byWeek[0].to, '2026-11-27');
});

test('la semana en curso queda abierta', () => {
  const last = people.byWeek[people.byWeek.length - 1];
  assert.strictEqual(last.open, true);
  assert.strictEqual(last.n, 2);
});

test('socios activos y socias nuevas con cargo', () => {
  assert.strictEqual(res.club.active, 3);
  assert.strictEqual(res.club.goal, 40);
  assert.strictEqual(res.club.start, 7);
  assert.strictEqual(res.club.periodEnd, '2027-06-30');
  assert.deepStrictEqual(res.club.newMembers, [{ name: 'Nueva Directora', role: 'Directora de Imagen' }]);
});

test('sin ninguna fecha de ingreso, entran las direcciones de área', () => {
  const sinFechas = MEMBERS.map(r => [r[0], r[1], r[2], r[3], '', r[5], r[6]])
    .concat([['Otra', 'Director/a de Servicio', '', '', '', 'Activo', '']]);
  const x = mundo(APS, sinFechas), c = JSON.parse(JSON.stringify(x.gs.buildMetrics_(x.web, x.base, TODAY))).club;
  assert.deepStrictEqual(c.newMembers.map(q => q.name), ['Nueva Directora', 'Otra']);
  assert.strictEqual(c.newCount, 2);
});

test('el socio honorario aparece aparte y no suma a los activos', () => {
  assert.strictEqual(res.club.active, 3);
  assert.deepStrictEqual(res.club.honorary, [{ name: 'Invitado', role: 'Socio honorario' }]);
});

test('Instagram usa la fila más reciente y los días con fecha', () => {
  assert.deepStrictEqual(res.social, { asOf: '2026-12-22', followers: 1000, newFollowers: 12, views: 4000, outsideViews: 3000, adViews: 2000, adSpend: 50,
    days: [{ date: '2026-12-20', n: 5 }, { date: '2026-12-21', n: 7 }] });
  assert.strictEqual(res.updated, TODAY);
});

test('no filtra datos personales', () => {
  const s = JSON.stringify(res);
  ['Ana Prueba', '0991112223', 'ana@x.com', '0912345678', 'nota privada', 'Vieja Socia', 'Nueva Sin Cargo'].forEach(x => assert.ok(!s.includes(x), x));
});

test('la web pública nunca incluye la clave', () => assert.ok(!JSON.stringify(w.gs.buildSite_()).includes(KEY)));

test('fecha imposible no rompe nada y la futura no crea semanas falsas', () => {
  const x = mundo([row({ Nombre: 'A', 'Fecha de contacto': '05/13/2025' }), row({ Nombre: 'B', 'Fecha de contacto': '05/12/2062' }), row({ Nombre: 'C', 'Fecha de contacto': '10/12/2026' })], []);
  const r = x.gs.buildMetrics_(x.web, x.base, TODAY);
  assert.strictEqual(r.people.total, 3);
  assert.strictEqual(r.people.byWeek[0].from, '2026-12-10');
  assert.strictEqual(r.people.byWeek.reduce((s, w) => s + w.n, 0), 1);
});
test('solo cuentan los 30 días hasta el corte y su suma son los nuevos', () => {
  const x = mundo([], []);
  x.web.sheets['Métricas diarias'].rows.push(['01/10/2026', 99], ['24/12/2026', 50]);
  const s = x.gs.buildMetrics_(x.web, x.base, TODAY).social;
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.days)).map(d => d.n), [5, 7]);
  assert.strictEqual(s.newFollowers, 12);
});
test('newCount incluye a quienes no tienen cargo, sin nombrarlos', () => {
  assert.strictEqual(res.club.newCount, 2);
});
