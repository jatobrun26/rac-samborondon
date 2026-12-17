const assert = require('assert');
const { mkSheet, mkBook, load, test, AP_HEADERS } = require('./harness');

const H = name => AP_HEADERS.indexOf(name);

function row(fields) {
  const r = new Array(AP_HEADERS.length).fill('');
  Object.keys(fields).forEach(k => { r[H(k)] = fields[k]; });
  return r;
}

function base(applicantRows = [], members = []) {
  return mkBook({
    Aspirantes: mkSheet('Aspirantes', [AP_HEADERS, ...applicantRows]),
    Socios: mkSheet('Socios', [['Nombre', 'Cargo', 'Correo'], ...members]),
  });
}

const gs = load();

/* ---------------- Task 1 ---------------- */

test('new row defaults', () => {
  const b = base();
  const res = gs.upsertApplicant_(b, { name: 'Ana', email: 'ana@x.com', phone: '0991112223', note: 'hola' });
  assert.strictEqual(res.status, 'new');
  const r = b.sheets.Aspirantes.rows[1];
  assert.strictEqual(r[H('Etapa')], 'Voluntario/a');
  assert.strictEqual(r[H('Contacto')], 'Por contactar');
  assert.strictEqual(r[H('Cómo nos conoció')], 'Página web');
  assert.strictEqual(r[H('Correo')], 'ana@x.com');
});

test('existing keeps stage and contact', () => {
  const b = base([row({ Nombre: 'Luis', Correo: 'luis@x.com', Etapa: 'Aspirante', Contacto: 'Respondió', Notas: 'viejo' })]);
  const res = gs.upsertApplicant_(b, { name: 'Luis', email: 'LUIS@x.com', activityId: 'ACT-1', note: 'Inscripción web: X (ACT-1)' });
  assert.strictEqual(res.status, 'updated');
  const r = b.sheets.Aspirantes.rows[1];
  assert.strictEqual(r[H('Etapa')], 'Aspirante');
  assert.strictEqual(r[H('Contacto')], 'Respondió');
  assert.strictEqual(r[H('Actividades inscritas (web)')], 'ACT-1');
  assert.ok(String(r[H('Notas')]).includes('Inscripción web: X (ACT-1)'));
});

test('exact headers', () => {
  // Columnas reordenadas: las automáticas (que también empiezan con "Fecha"/"Contacto") van primero.
  const order = ['Fecha como aspirante', 'Último cambio de contacto', 'Contacto', ...AP_HEADERS.filter(h => !['Fecha como aspirante', 'Último cambio de contacto', 'Contacto'].includes(h))];
  const b = mkBook({ Aspirantes: mkSheet('Aspirantes', [order]), Socios: mkSheet('Socios', [['Nombre', 'Cargo', 'Correo']]) });
  const when = new Date(2026, 11, 1);
  gs.upsertApplicant_(b, { name: 'Eva', email: 'eva@x.com', note: 'n' }, when);
  const r = b.sheets.Aspirantes.rows[1];
  const at = h => r[order.indexOf(h)];
  assert.strictEqual(at('Fecha de contacto'), when);
  assert.strictEqual(at('Fecha como aspirante'), '');
  assert.strictEqual(at('Último cambio de contacto'), '');
  assert.strictEqual(at('Contacto'), 'Por contactar');
});

test('findApplicant_ by phone', () => {
  const b = base([row({ Nombre: 'Pía', Teléfono: '0991234567' })]);
  const hit = gs.findApplicant_(b, { email: 'otro@x.com', phone: '+593 99 123 4567' });
  assert.ok(hit);
  assert.strictEqual(hit.row, 2);
  assert.strictEqual(hit.name, 'Pía');
});

test('member skipped', () => {
  const b = base([], [['Jamil', 'Presidente/a', 'jamil@club.org']]);
  const res = gs.upsertApplicant_(b, { name: 'Jamil', email: 'jamil@club.org', note: 'x' });
  assert.strictEqual(res.status, 'member');
  assert.strictEqual(b.sheets.Aspirantes.rows.length, 1);
});
