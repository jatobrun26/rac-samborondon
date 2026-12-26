// Métricas: cifras y textos a partir de la respuesta del script. Sin DOM.
(function (raiz) {
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  const num = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const deCada = (parte, total, base = 20) => (total ? Math.round(parte / total * base) : 0);
  const fecha = iso => (iso ? `${+iso.slice(8)} ${MESES[+iso.slice(5, 7) - 1]}` : '');
  const entre = (a, b) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 864e5) : 0);

  /** «hoy», o la fecha del corte si la cifra de Instagram tiene más de una semana. */
  const hoy = d => (entre(d.social.asOf, d.updated) > 7 ? `al ${fecha(d.social.asOf)}` : 'hoy');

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
      afuera: [`*${num(s.views)}* vistas en 30 días.`, `*${deCada(s.outsideViews, s.views)}* de cada 20 son de gente que no nos sigue.`],
      escribieron: [`Y *${num(p.total)}* hicieron algo más: nos escribieron.`, dias ? `esta semana, en ${dias} ${dias === 1 ? 'día' : 'días'}` : ''],
      puerta: [p.contacted >= p.total ? `A las ${num(p.total)} les escribimos.` : `A ${num(p.contacted)} ya les escribimos.`,
        `*${num(p.inGroup)}* ya están en el grupo.`].concat(p.pending ? [`${num(p.pending)} siguen pendientes`] : []),
      mesa: [`Esta es nuestra mesa: *${num(c.active)}* socios activos.`, `¿Cuántas de esas *${num(p.total)}* ya son socias?`,
        String(p.members), p.members ? 'Ya empezó.' : 'Todavía.'],
      entraron: ['Pero sí sabemos cómo se hace.', `${entraron} ${dirigen}`],
      honorario: (h => (h.length ? `Y ${h.length > 1 ? 'nos acompañan' : 'nos acompaña'} *${h.map(x => x.name).join(' y ')}*, ${h.length > 1 ? 'socios honorarios' : h[0].role.toLowerCase()}.` : ''))(c.honorary || []),
      mesas: [`Si solo publicamos: *${num(c.active)}*.`, `Si acompañamos: *${num(c.goal)}*.`],
    };
  }

  const api = { hoy, num, deCada, fecha, entre, textos };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.RAC_DATOS = api;
})(typeof window !== 'undefined' ? window : globalThis);
