const assert = require('assert');
const { test } = require('../../apps-script/test/harness');
const D = require('../../assets/metricas/datos.js');

// Cifras inventadas.
const base = () => ({
  ok: true, updated: '2026-03-22',
  people: { total: 30, contacted: 30, inGroup: 12, pending: 9, members: 0, withOwner: 0,
    byWeek: [{ from: '2026-03-01', to: '2026-03-07', n: 10, open: false }, { from: '2026-03-15', to: '2026-03-21', n: 20, open: true }] },
  club: { active: 6, start: 6, goal: 12, periodStart: '2025-07-01', periodEnd: '2026-06-30', newMembers: [] },
  social: { asOf: '2026-03-22', followers: 1000, newFollowers: 100, views: 1000, outsideViews: 850,
    days: Array.from({ length: 10 }, (_, i) => ({ date: `2026-03-${12 + i}`, n: 10 })) },
});
const con = (people, social) => { const d = base(); Object.assign(d.people, people); Object.assign(d.social, social); return d; };
const todos = t => Object.values(t).flat().join(' | ');

test('miles con punto', () => { assert.strictEqual(D.num(1234), '1.234'); assert.strictEqual(D.num(987654), '987.654'); assert.strictEqual(D.num(5), '5'); });
test('de cada 20', () => assert.strictEqual(D.deCada(850, 1000), 17));
test('de cada 20 sin datos es 0', () => assert.strictEqual(D.deCada(5, 0), 0));
test('el cero cambia con el primer socio', () => {
  assert.deepStrictEqual(D.textos(con({ members: 0 })).mesa.slice(-2), ['0', 'Todavía.']);
  assert.deepStrictEqual(D.textos(con({ members: 1 })).mesa.slice(-2), ['1', 'Ya empezó.']);
});
test('Instagram con más de 35 días se marca con su fecha', () => {
  const viejo = con({}, { asOf: '2025-12-22' });
  assert.match(D.textos(viejo).numero[1], /al 22 dic/);
  assert.match(D.textos(base()).numero[1], /hoy/);
});
test('sin pendientes no se muestra «siguen pendientes»', () => assert.ok(!D.textos(con({ pending: 0 })).puerta.some(t => /pendiente/.test(t))));
test('sin cifras de Instagram no aparece NaN ni undefined', () => {
  const t = todos(D.textos(con({ total: 0, inGroup: 0 }, { followers: 0, newFollowers: 0, views: 0, outsideViews: 0, days: [] })));
  assert.ok(!/NaN|undefined|Infinity/.test(t), t);
});
test('textos de mesas y socias nuevas', () => {
  const d = base(); d.club.newMembers = [{ name: 'A', role: 'R' }];
  assert.deepStrictEqual(D.textos(d).mesas, ['Si solo publicamos: *6*.', 'Si acompañamos: *12*.']);
  assert.match(D.textos(d).entraron[1], /^\*1\* entró este periodo\. Hoy dirige un área\./);
});

test('cifra de Instagram de hace más de 7 días lleva su fecha', () => {
  const t = D.textos(con({}, { asOf: '2026-03-10' }));
  assert.match(t.numero[1], /al 10 mar/);
  assert.strictEqual(D.hoy(con({}, { asOf: '2026-03-10' })), 'al 10 mar');
  assert.strictEqual(D.hoy(base()), 'hoy');
});
test('entraron cuenta a todos, aunque no todos tengan cargo', () => {
  const d = base(); d.club.newCount = 6; d.club.newMembers = [1, 2, 3, 4].map(i => ({ name: 'P' + i, role: 'Director de algo' }));
  assert.strictEqual(D.textos(d).entraron[1], '*6* entraron este periodo. 4 ya dirigen un área.');
});
test('«las cuatro» solo si todos los cargos son en femenino', () => {
  const con4 = role => { const d = base(); d.club.newCount = 4; d.club.newMembers = [1, 2, 3, 4].map(i => ({ name: 'P' + i, role })); return D.textos(d).entraron[1]; };
  assert.match(con4('Directora de algo'), /Hoy las cuatro dirigen un área/);
  assert.match(con4('Director de algo'), /Hoy dirigen un área/);
});
test('el socio honorario se presenta solo si existe', () => {
  assert.strictEqual(D.textos(base()).honorario, '');
  const d = base(); d.club.honorary = [{ name: 'Invitado', role: 'Socio honorario' }];
  assert.strictEqual(D.textos(d).honorario, 'Y nos acompaña *Invitado*, socio honorario.');
});
