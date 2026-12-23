const assert = require('assert');
const { test } = require('../../apps-script/test/harness');
const D = require('../../assets/metricas/datos.js');

// Cifras inventadas.
const base = () => ({
  ok: true, updated: '2026-03-22',
  people: { total: 30, contacted: 30, inGroup: 12, pending: 9, members: 0, withOwner: 0,
    byWeek: [{ from: '2026-03-01', to: '2026-03-07', n: 10, open: false }, { from: '2026-03-15', to: '2026-03-21', n: 20, open: true }] },
  club: { active: 6, start: 6, goal: 12, periodStart: '2025-07-01', periodEnd: '2026-06-30', newMembers: [] },
  social: { asOf: '2026-03-22', followers: 1000, newFollowers: 100, views: 1000, outsideViews: 850, adViews: 640, adSpend: 100,
    days: Array.from({ length: 10 }, (_, i) => ({ date: `2026-03-${12 + i}`, n: 10 })) },
});
const con = (people, social) => { const d = base(); Object.assign(d.people, people); Object.assign(d.social, social); return d; };
const todos = t => Object.values(t).flat().join(' | ');

test('miles con punto', () => { assert.strictEqual(D.num(1234), '1.234'); assert.strictEqual(D.num(987654), '987.654'); assert.strictEqual(D.num(5), '5'); });
test('de cada 20', () => assert.strictEqual(D.deCada(850, 1000), 17));
test('de cada 20 sin datos es 0', () => assert.strictEqual(D.deCada(5, 0), 0));
test('sin inversión crece solo a 2 por día', () => {
  const d = base(); d.social.asOf = '2026-03-22'; d.club.periodEnd = '2026-06-30'; // 100 días
  assert.strictEqual(D.proyeccion(d, 0), 1200);
});
test('con la misma pauta usa el ritmo de hoy', () => {
  // ritmo 10 al día, gasto 10 al día → 100 días = $1.000
  assert.strictEqual(D.costo(base()), 1000);
  assert.strictEqual(D.proyeccion(base(), 1000), 2000);
  assert.strictEqual(D.proyeccion(base(), 500), 1600);
});
test('sin días medidos no explota', () => assert.strictEqual(D.proyeccion(con({}, { days: [] }), 500), 1200));
test('personas: solo con pauta', () => {
  assert.strictEqual(D.personas(base(), 0), null);
  // 30 en 22 días; 100 días más
  assert.strictEqual(D.personas(base(), 1000), 166);
  assert.strictEqual(D.personas(base(), 500), 98);
});
test('el cero cambia con el primer socio', () => {
  assert.deepStrictEqual(D.textos(con({ members: 0 })).mesa.slice(-2), ['0', 'Todavía.']);
  assert.deepStrictEqual(D.textos(con({ members: 1 })).mesa.slice(-2), ['1', 'Ya empezó.']);
});
test('reparto', () => {
  assert.strictEqual(D.reparto(18, 9).texto, 'Dos para cada uno.');
  assert.strictEqual(D.reparto(8, 9).texto, 'Uno para cada uno.');
  assert.strictEqual(D.reparto(27, 9).texto, 'Tres para cada uno.');
  assert.strictEqual(D.reparto(3, 9).texto, 'Que nadie llegue solo.');
  assert.strictEqual(D.reparto(0, 9).texto, 'Nadie está esperando.');
  assert.strictEqual(D.reparto(5, 0).texto, 'Que nadie llegue solo.');
});
test('Instagram con más de 35 días se marca con su fecha', () => {
  const viejo = con({}, { asOf: '2025-12-22' });
  assert.match(D.textos(viejo).numero[1], /al 22 dic/);
  assert.match(D.textos(base()).numero[1], /hoy/);
});
test('sin pendientes no se muestra «siguen pendientes»', () => assert.ok(!D.textos(con({ pending: 0 })).puerta.some(t => /pendiente/.test(t))));
test('sin cifras de Instagram no aparece NaN ni undefined', () => {
  const t = todos(D.textos(con({ total: 0, inGroup: 0 }, { followers: 0, newFollowers: 0, views: 0, outsideViews: 0, adViews: 0, adSpend: 0, days: [] })));
  assert.ok(!/NaN|undefined|Infinity/.test(t), t);
});
test('textos de mesas y socias nuevas', () => {
  const d = base(); d.club.newMembers = [{ name: 'A', role: 'R' }];
  assert.deepStrictEqual(D.textos(d).mesas, ['Si solo publicamos: *6*.', 'Si acompañamos: *12*.']);
  assert.match(D.textos(d).entraron[1], /^\*1\* entró este periodo\. Hoy dirige un área\./);
});

test('sin gasto, «sin pauta» usa el ritmo medido', () => {
  assert.strictEqual(D.proyeccion(con({}, { adSpend: 0 }), 0), 2000);
});
test('cerca del cierre la opción pagada no desaparece', () => {
  const d = base(); d.club.periodEnd = '2026-04-11'; // 20 días, $200
  assert.strictEqual(D.costo(d), 200);
  assert.strictEqual(D.proyeccion(d, D.costo(d)), 1200);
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
