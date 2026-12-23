// Escena 11: el tablero que se abre cada mes. Claro, sin dependencias.
(function () {
  const D = window.RAC_DATOS;
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function globo(root) {
    const g = el('div', 'globo'); g.hidden = true; root.appendChild(g);
    const ver = e => {
      const t = e.target.closest('[data-v]');
      if (!t) { g.hidden = true; return; }
      g.textContent = t.dataset.v; g.hidden = false;
      const r = t.getBoundingClientRect(), w = g.offsetWidth;
      g.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
      g.style.top = Math.max(8, r.top - g.offsetHeight - 8) + 'px';
    };
    ['pointerover', 'focusin', 'click'].forEach(x => root.addEventListener(x, ver));
    root.addEventListener('pointerleave', () => { g.hidden = true; });
    addEventListener('scroll', () => { g.hidden = true; }, { passive: true });
  }

  const tabla = (cab, filas) => `<details><summary>Ver como tabla</summary><table><thead><tr>${cab.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;
  const tarjeta = (titulo, fuente, html, ancha) => el('article', 'tarjeta' + (ancha ? ' ancha' : ''), `<h2>${titulo}</h2>${html}<p class="fuente">${fuente}</p>`);

  /** Columnas: [{ nombre, v, detalle, rotulo }] */
  function columnas(datos, rotular) {
    const max = Math.max(1, ...datos.map(x => x.v));
    return `<div class="columnas">${datos.map((x, i) => `<div class="col" tabindex="0" data-v="${esc(x.detalle)}">${rotular ? `<b>${D.num(x.v)}</b>` : ''}<i style="height:${x.v / max * 100}%;--d:${i * 25}ms"></i></div>`).join('')}</div>
      <div class="eje">${rotular ? datos.map(x => `<span>${esc(x.nombre)}</span>`).join('') : `<span>${esc(datos[0] ? datos[0].nombre : '')}</span><span>${esc(datos.length > 1 ? datos[datos.length - 1].nombre : '')}</span>`}</div>`;
  }
  /** Barras horizontales: [{ nombre, v, texto, color }] sobre un total común. */
  const barras = (datos, total) => `<div class="barras">${datos.map((x, i) => `<div class="fila" tabindex="0" data-v="${esc(x.nombre + ': ' + x.texto)}"><span>${esc(x.nombre)}</span><div class="riel"><i class="${x.clase || ''}" style="width:${total ? Math.min(100, x.v / total * 100) : 0}%;--d:${i * 90}ms"></i></div><b>${esc(x.texto)}</b></div>`).join('')}</div>`;

  function lineas(d) {
    const c = D.costo(d), casos = [{ v: 0, n: 'Sin pauta', cl: 'base' }].concat(c ? [{ v: c / 2, n: `$${D.num(c / 2)}`, cl: 'media' }, { v: c, n: `$${D.num(c)}`, cl: 'toda' }] : []);
    const hoy = d.social.followers, fin = casos.map(x => D.proyeccion(d, x.v)), max = Math.max(hoy, ...fin, 1);
    const chico = innerWidth < 760, W = chico ? 340 : 640, H = 250, x0 = 10, x1 = chico ? 205 : 470, y = v => H - 30 - v / max * (H - 60);
    const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Seguidores estimados a junio de 2027">
      <line class="eje-svg" x1="${x0}" x2="${x1}" y1="${H - 30}" y2="${H - 30}"/>
      ${casos.map((k, i) => `<g data-v="${esc(`${k.n}: unos ${D.num(fin[i])} seguidores`)}" tabindex="0"><path class="toque" d="M${x0} ${y(hoy)}L${x1} ${y(fin[i])}"/><path class="linea ${k.cl}" d="M${x0} ${y(hoy)}L${x1} ${y(fin[i])}"/><circle class="${k.cl}" cx="${x1}" cy="${y(fin[i])}" r="5"/><text x="${x1 + 12}" y="${y(fin[i]) + 5}">${esc(k.n)} · ~${D.num(fin[i])}</text></g>`).join('')}
      <circle class="toda" cx="${x0}" cy="${y(hoy)}" r="5"/>
      <text x="${x0}" y="${H - 8}">${D.hoy(d)} · ${D.num(hoy)}</text><text x="${x1}" y="${H - 8}" text-anchor="end">junio 2027</text></svg>`;
    const filas = casos.map((k, i) => { const p = D.personas(d, k.v); return [k.n, '~' + D.num(fin[i]), p === null ? 'no se sabe' : '~' + D.num(p)]; });
    return svg + `<p class="nota">Es una estimación, no una promesa. Sin pauta es la referencia más débil (2 seguidores al día).</p>` + tabla(['Publicidad hasta junio', 'Seguidores', 'Personas que habrían escrito'], filas);
  }

  window.RAC_TABLERO = function (d, root, volver) {
    const p = d.people, c = d.club, s = d.social;
    const nuevos = Math.max(0, c.active - c.start), meta = Math.max(0, c.goal - c.start);
    root.innerHTML = '';
    const cab = el('header', 'cab', `<div><h1>Métricas del club</h1><p>Datos del club al ${D.fecha(d.updated)} · Instagram al ${D.fecha(s.asOf) || 'sin anotar'}</p></div>`);
    const b = el('button', 'volver', 'Ver la historia'); b.type = 'button'; b.onclick = volver; cab.appendChild(b);
    root.appendChild(cab);
    const claves = el('div', 'claves', `
      <article class="clave"><b>${D.num(p.withOwner)}<small> de ${D.num(p.total)}</small></b><span>personas con responsable</span></article>
      <article class="clave"><b>${D.num(nuevos)}<small> de ${D.num(meta)}</small></b><span>socios nuevos hacia la meta de ${D.num(c.goal)}</span><div class="riel"><i style="width:${meta ? Math.min(100, nuevos / meta * 100) : 0}%"></i></div></article>
      <article class="clave"><b>${D.num(s.followers)}</b><span>seguidores en Instagram</span></article>
      <article class="clave"><b>${D.num(c.active)}</b><span>socios activos</span></article>`);
    root.appendChild(claves);
    const rejilla = el('div', 'rejilla');
    const semanas = p.byWeek.map(w => ({ nombre: D.fecha(w.from), v: w.n, detalle: `${D.fecha(w.from)} a ${D.fecha(w.to)}: ${w.n}${w.open ? ' (en curso)' : ''}` }));
    if (s.days.length) rejilla.appendChild(tarjeta('Seguidores nuevos por día', `Instagram, al ${D.fecha(s.asOf)}. Altas brutas.`,
      columnas(s.days.map(x => ({ nombre: D.fecha(x.date), v: x.n, detalle: `${D.fecha(x.date)}: ${D.num(x.n)}` }))) + tabla(['Día', 'Nuevos'], s.days.map(x => [D.fecha(x.date), D.num(x.n)])), true));
    if (semanas.length) rejilla.appendChild(tarjeta('Personas que escribieron, últimas semanas', 'Base del club, Aspirantes.',
      columnas(semanas, true) + tabla(['Semana', 'Personas'], p.byWeek.map(w => [`${D.fecha(w.from)} a ${D.fecha(w.to)}`, w.n]))));
    rejilla.appendChild(tarjeta('Del mensaje a la mesa', 'Base del club.', barras([
      { nombre: 'Escribieron', v: p.total, texto: D.num(p.total) },
      { nombre: 'En el grupo', v: p.inGroup, texto: D.num(p.inGroup) },
      { nombre: 'Ya son socias', v: p.members, texto: D.num(p.members) },
    ], p.total) + `<p class="nota">${D.num(p.pending)} siguen pendientes.</p>`));
    if (s.views) rejilla.appendChild(tarjeta('Quién nos vio (30 días)', `Instagram y Meta. Gasto en pauta: $${D.num(s.adSpend)}. La parte pagada es aproximada.`, barras([
      { nombre: 'Vistas', v: s.views, texto: D.num(s.views) },
      { nombre: 'De no seguidores', v: s.outsideViews, texto: D.num(s.outsideViews) },
      { nombre: 'Por pauta', v: s.adViews, texto: D.num(s.adViews), clase: 'oro' },
    ], s.views)));
    if (s.followers) rejilla.appendChild(tarjeta('Seguidores a junio de 2027', 'Proyección con el ritmo del periodo medido.', lineas(d), true));
    root.appendChild(rejilla);
    globo(root);
  };
})();
