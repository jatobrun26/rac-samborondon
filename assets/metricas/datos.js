// Métricas: cifras y textos a partir de la respuesta del script. Sin DOM.
(function (raiz) {
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const PALABRA = ['', 'Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis'];
  const SIN_PAUTA = 2; // seguidores por día sin anuncios (referencia débil)

  const num = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const deCada = (parte, total, base = 20) => (total ? Math.round(parte / total * base) : 0);
  const fecha = iso => (iso ? `${+iso.slice(8)} ${MESES[+iso.slice(5, 7) - 1]}` : '');
  const entre = (a, b) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 864e5) : 0);
  const centena = n => Math.round(n / 100) * 100;

  const diasRestantes = d => Math.max(0, entre(d.social.asOf, d.club.periodEnd));
  const ritmo = d => (d.social.days.length ? d.social.newFollowers / d.social.days.length : SIN_PAUTA);

  /** Lo que costaría seguir con la pauta de hoy hasta el cierre: a $500; si es poco, a $50. */
  function costo(d) {
    const diario = d.social.days.length ? d.social.adSpend / d.social.days.length : 0;
    const total = diario * diasRestantes(d), paso = total >= 500 ? 500 : 50;
    return total ? Math.max(50, Math.round(total / paso) * paso) : 0;
  }

  function proyeccion(d, inversion) {
    const c = costo(d);
    // Sin gasto en el periodo medido, el ritmo de hoy ya es «sin pauta».
    const base = d.social.adSpend ? SIN_PAUTA : ritmo(d);
    const extra = c ? Math.max(0, ritmo(d) - base) * inversion / c : 0;
    return Math.max(d.social.followers, centena(d.social.followers + diasRestantes(d) * (base + extra)));
  }

  /** «hoy», o la fecha del corte si la cifra de Instagram tiene más de una semana. */
  const hoy = d => (entre(d.social.asOf, d.updated) > 7 ? `al ${fecha(d.social.asOf)}` : 'hoy');

  /** Personas que habrían escrito a fin de periodo. Sin pauta no se sabe: null. */
  function personas(d, inversion) {
    const c = costo(d), semanas = d.people.byWeek;
    if (!inversion || !c || !semanas.length) return null;
    const escribieron = semanas.reduce((s, w) => s + w.n, 0);
    const span = entre(semanas[0].from, d.updated) + 1;
    return Math.round(d.people.total + escribieron / span * (inversion / c) * diasRestantes(d));
  }

  function reparto(grupo, socios) {
    const cada = socios ? Math.round(grupo / socios) : 0;
    let texto;
    if (!grupo) texto = 'Nadie está esperando.';
    else if (cada < 1 || grupo < socios) texto = socios && grupo >= socios * .75 ? 'Uno para cada uno.' : 'Que nadie llegue solo.';
    else texto = `${PALABRA[cada] || cada} para cada uno.`;
    return { cada, texto };
  }

  function textos(d) {
    const p = d.people, c = d.club, s = d.social;
    const pico = s.days.reduce((a, b) => (b.n > (a ? a.n : 0) ? b : a), null);
    const viejo = hoy(d) !== 'hoy';
    const conCargo = c.newMembers.length, n = Math.max(c.newCount || 0, conCargo);
    const ellas = conCargo && c.newMembers.every(x => /^(directora|presidenta|vicepresidenta|secretaria|tesorera)/i.test(x.role));
    const entraron = `*${n}* ${n === 1 ? 'entró' : 'entraron'} este periodo.`;
    const dirigen = conCargo < n ? `${conCargo} ya ${conCargo === 1 ? 'dirige' : 'dirigen'} un área.`
      : n === 1 ? 'Hoy dirige un área.' : `Hoy ${n === 4 && ellas ? 'las cuatro ' : ''}dirigen un área.`;
    const semana = p.byWeek.length && p.byWeek[p.byWeek.length - 1];
    const dias = semana && semana.open ? entre(semana.from, d.updated) + 1 : 0;
    return {
      numero: ['Cada punto es una persona.', `*${num(s.followers)}* ${viejo ? `nos seguían al ${fecha(s.asOf)}.` : 'nos siguen hoy.'}`],
      mes: [`*${num(s.newFollowers)}* llegaron en ${s.days.length} días.`, pico ? `${fecha(pico.date)}: ${num(pico.n)} en un día` : ''],
      afuera: [`*${num(s.views)}* vistas en 30 días.`, `*${deCada(s.outsideViews, s.views)}* de cada 20 son de gente que no nos sigue.`,
        `*${deCada(s.adViews, s.views)}* de cada 20 llegaron por pauta: *$${num(s.adSpend)}*.`],
      escribieron: [`Y *${num(p.total)}* hicieron algo más: nos escribieron.`, dias ? `esta semana, en ${dias} ${dias === 1 ? 'día' : 'días'}` : ''],
      puerta: [p.contacted >= p.total ? `A las ${num(p.total)} les escribimos.` : `A ${num(p.contacted)} ya les escribimos.`,
        `*${num(p.inGroup)}* ya están en el grupo.`].concat(p.pending ? [`${num(p.pending)} siguen pendientes`] : []),
      mesa: [`Esta es nuestra mesa: *${num(c.active)}* socios activos.`, `¿Cuántas de esas *${num(p.total)}* ya son socias?`,
        String(p.members), p.members ? 'Ya empezó.' : 'Todavía.'],
      entraron: ['Pero sí sabemos cómo se hace.', `${entraron} ${dirigen}`],
      junio: ['¿Dónde estaremos en junio?', `Sin pauta: unos *${num(proyeccion(d, 0))}* seguidores.`,
        `Con la pauta ${viejo ? 'de entonces' : 'de hoy'}: unos *${num(proyeccion(d, costo(d)))}*.`, 'Es una estimación, no una promesa.'],
      mesas: [`Si solo publicamos: *${num(c.active)}*.`, `Si acompañamos: *${num(c.goal)}*.`],
      dos: [`${num(p.inGroup)} personas. ${num(c.active)} socios.`, reparto(p.inGroup, c.active).texto, p.inGroup ? '¿Con quiénes te quedas?' : ''],
    };
  }

  const api = { hoy, num, deCada, fecha, entre, costo, proyeccion, personas, reparto, textos, diasRestantes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.RAC_DATOS = api;
})(typeof window !== 'undefined' ? window : globalThis);
