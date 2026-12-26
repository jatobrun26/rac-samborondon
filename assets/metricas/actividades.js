// Lo que hicimos en el periodo: línea de tiempo y fotos, entre «Un punto» y los seguidores.
// Envuelve RAC_ESCENAS (cargar después de escenas.js). Este repo es público: aquí solo van
// actividades ya publicadas y fotos en las que no salen menores de edad.
(function () {
  const { texto, azar, TAU } = window.RAC_MOTOR;
  const original = window.RAC_ESCENAS;
  const RUTA = '../assets/metricas/fotos/';
  const FUENTE = '"Bricolage Grotesque", system-ui, sans-serif';
  const MESES = ['Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const ROSA = [240, 69, 142], CRAN = [212, 19, 103], CLARO = [255, 150, 192], HEROE = [255, 244, 232], GRIS = [120, 98, 112];
  // Cajas de foto. h: sobre un lienzo de 1920×1080. v (vertical): fracciones de la pantalla.
  const DOS = [{ h: [890, 70, 430, 680], v: [.06, .07, .43, .36] }, { h: [1352, 112, 430, 680], v: [.52, .1, .42, .36] }];
  const ACT = [
    { mes: 0, t: 'Cambio de mando', f: '19 de julio', d: 'Así empezó el periodo.',
      fotos: [['mando1', { h: [840, 90, 640, 620], v: [.06, .06, .88, .22] }, '50% 38%', 'Juramento de la nueva directiva'], ['mando2', { h: [1512, 136, 340, 620], v: [.3, .295, .4, .17] }, '50% 20%', 'Abrazo en el cambio de mando']] },
    { mes: 2, t: 'Regreso a clases con amor', f: '10 al 13 de septiembre · Tena', d: 'Mochilas con útiles para los niños, junto a Rotaract Tena.',
      fotos: [['tena2', { h: [850, 80, 640, 480], v: [.06, .06, .88, .23] }, '50% 40%', 'Socios en bote por el río'], ['tena1', { h: [1522, 150, 330, 610], v: [.3, .305, .4, .16] }, '50% 70%', 'Socios preparando las mochilas']] },
    { mes: 4, corazon: 1, t: 'Ecuador de Pie', f: 'Desde el 15 de noviembre', d: 'Campaña por las inundaciones en Guayaquil y Galápagos, con Rotaract Tumipamba.' },
    { mes: 4, t: 'Sábado Peludo', f: '21 de noviembre', d: 'Voluntariado en Fundación Alma Animal, con Interact La Moderna.',
      fotos: [['alma1', DOS[0], '50% 30%', 'Voluntarios limpiando en la fundación'], ['alma2', DOS[1], '50% 50%', 'Un gato de la fundación']] },
    { mes: 4, t: 'La Fiesta de los Valientes', f: '27 de noviembre · SOLCA', d: 'Navidad con los niños que luchan contra el cáncer.',
      fotos: [['solca1', { h: [1060, 70, 520, 700], v: [.2, .06, .6, .4] }, '50% 60%', 'Voluntarias en la fiesta']] },
    { mes: 5, t: 'Chocolate y Abrigo', f: '13 de diciembre · Guayaquil', d: '*15* voluntarios, más de *100* vasos, unas *80* personas.',
      fotos: [['choco1', DOS[0], '50% 70%', 'Preparando el chocolate'], ['choco2', DOS[1], '50% 80%', 'El grupo de voluntarios']] },
    { mes: 5, t: 'Navidad sin Fronteras', f: '15 de diciembre · CENU', d: 'Cerca de *100* niños y *80* canastas para sus familias.',
      fotos: [['navidad1', DOS[0], '50% 60%', 'Canastas listas para entregar'], ['navidad2', DOS[1], '50% 75%', 'Voluntarias armando las canastas']] },
  ];
  const OCT = [['Mosquito Cero', 'Prevención de dengue y brigada médica en Durán'], ['RotaGames', 'Olimpiadas con Rotaract Cuenca'],
    ['Noches que Alimentan', 'Comida en las calles de Guayaquil, con Pan To Go'], ['Morada Solidaria', 'Más de 200 tarrinas de colada morada para recaudar fondos']];
  const TOTAL = ACT.length + OCT.length, CORAZON = 1100;

  window.RAC_ESCENAS = function (d) {
    const E = original(d), medir = E.medidas, pintar = E.dibujar, fotos = [];
    let m, st, L, tAnt = 0, lineaA = 0;
    const ir = (i, o) => { if (i < m.n) m.ir(i, o); };
    const nodo = k => (k - 2.5) * L.W * (L.vertical ? .155 : .16);

    E.medidas = (motor, estado) => {
      medir(motor, estado); m = motor; st = estado;
      const W = m.w, H = m.h, vertical = H > W, s = vertical ? Math.max(.5, W / 900) : Math.min(W / 1920, H / 1080);
      const x0 = (W - 1920 * s) / 2, y0 = (H - 1080 * s) / 2;
      const caja = c => { const [x, y, w, h] = vertical ? [c.v[0] * W, c.v[1] * H, c.v[2] * W, c.v[3] * H] : [x0 + c.h[0] * s, y0 + c.h[1] * s, c.h[2] * s, c.h[3] * s]; return { x, y, w, h }; };
      const cuatro = vertical ? { x: 0, y: -H * .355, a: W * .34, h: H * .15 } : { x: x0 + 420 * s - W / 2, y: y0 + 400 * s - H / 2, a: 576 * s, h: 480 * s };
      L = { W, H, s, vertical, caja, cuatro, base: vertical ? H * .345 : Math.min(y0 + 895 * s, H - 80) - H / 2,
        total: texto(String(TOTAL), m.n - 1, W * (vertical ? .7 : .5), H * (vertical ? .2 : .5), FUENTE), oct: texto(String(OCT.length), 900, cuatro.a, cuatro.h, FUENTE) };
      const raiz = document.documentElement.style;
      raiz.setProperty('--s', s); raiz.setProperty('--x0', x0 + 'px'); raiz.setProperty('--y0', y0 + 'px');
      fotos.forEach(o => { o.c = caja(o.def); o.el.style.width = o.c.w + 'px'; o.el.style.height = o.c.h + 'px'; });
    };

    // Línea de tiempo: cada punto pertenece a un mes; el mes activo se junta y brilla.
    function tiempo(activo, desde, espera) {
      const R = azar(33), k0 = Math.max(.62, L.s);
      for (let i = desde; i < m.n; i++) {
        const k = i % 6, u = R(), v = R(), an = R() * TAU, vivo = k === activo, hecho = activo < 0 || k < activo;
        const junto = v < (vivo ? .72 : .3), rad = Math.sqrt(u) * (vivo ? 34 : 15) * k0, w = nodo(5) - nodo(0);
        ir(i, { x: junto ? nodo(k) + Math.cos(an) * rad : nodo(0) - w * .07 + w * 1.14 * u, y: junto ? L.base + Math.sin(an) * rad : L.base + (R() - .5) * 7 * k0, z: 0,
          r: (vivo && junto ? 2.6 : 1.7) * k0, a: vivo ? 1 : hecho ? .85 : .55, g: 0, c: vivo ? (u < .3 ? CLARO : ROSA) : hecho ? CRAN : GRIS,
          k: 15 + R() * 12, amort: .8, resp: 2 * k0, espera: espera ? .3 + R() * .6 : 0 });
      }
      m.camara({ zoom: 1, pitch: 0, yaw: 0, ox: .5, oy: .5 }, 1.6);
    }
    const acercar = () => { if (!m.quieto && st.t > .8) { m.cam.zoom.a = 1.022; m.cam.zoom.w = .5; } };

    // Un punto sube y se abre en la foto; otros dibujan el marco.
    function marco(c, j, i, R) {
      const k = Math.max(.6, L.s), g = 11 * k, w = c.w + g * 2, h = c.h + g * 2, per = 2 * (w + h), N = Math.min(420, Math.round(per / (8.5 * k)));
      ir(i++, { x: c.x + c.w / 2 - L.W / 2, y: c.y + c.h / 2 - L.H / 2, z: 0, r: 15 * k, a: 1, g: 1, c: HEROE, k: 26, amort: .8, resp: 0, espera: j * .22 });
      for (let q = 0; q < N; q++) {
        let l = q / N * per, x, y;
        if (l < w) { x = l; y = 0; } else if ((l -= w) < h) { x = w; y = l; } else if ((l -= h) < w) { x = w - l; y = h; } else { x = 0; y = h - (l - w); }
        ir(i++, { x: c.x - g + x - L.W / 2, y: c.y - g + y - L.H / 2, z: 0, r: 2.3 * k, a: 1, g: 0, c: R() < .3 ? CLARO : ROSA, k: 20 + R() * 16, amort: .78, resp: 1.6 * k, espera: .1 + j * .2 + R() * .35 });
      }
      return i;
    }
    function corazon(i, R) {
      const e = L.vertical ? Math.min(L.W * .021, L.H * .0115) : 19 * L.s, x0 = L.vertical ? 0 : 384 * L.s, y0 = L.vertical ? -L.H * .24 : L.base - 500 * L.s, k0 = Math.max(.55, L.s);
      for (let q = 0; q < CORAZON; q++) {
        const t = R() * TAU, k = q < 420 ? 1 : Math.sqrt(R());
        ir(i++, { x: x0 + 16 * Math.pow(Math.sin(t), 3) * e * k, y: y0 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * e * k, z: 0,
          r: 4.6 * k0, a: 1, g: q % 9 ? 0 : .35, c: q ? (R() < .25 ? CLARO : R() < .5 ? CRAN : ROSA) : HEROE, k: 16 + R() * 14, amort: .72, resp: 3 * k0, espera: R() * .5 });
      }
      return i;
    }

    const actividad = a => {
      const mias = [], paso = { nombre: a.t, mes: a.mes,
        textos: [{ id: 'vt', html: a.t, clase: 'vt', t: .35 }, { id: 'vf', html: a.f, clase: 'vf', t: .85 }, { id: 'vd', html: a.d, clase: 'vd', t: 1.15 }],
        entra() {
          const R = azar(5 + a.mes); let i = 0;
          mias.forEach((o, j) => { o.punto = i; i = marco(o.c, j, i, R); });
          if (a.corazon) i = corazon(i, R);
          tiempo(a.mes, i);
        },
        tick() {
          acercar();
          mias.forEach((o, j) => { if (st.t > 1 + j * .22) { m.p[o.punto].ta = 0; m.p[o.punto].tg = 0; } });
          if (a.corazon && !m.quieto) {
            const f = st.t % 1.3, b = Math.exp(-Math.pow((f - .2) / .09, 2)) + .5 * Math.exp(-Math.pow((f - .45) / .1, 2)), k0 = Math.max(.55, L.s);
            for (let q = 0; q < Math.min(CORAZON, m.n); q++) m.p[q].tr = (4 + (q % 5) * .3) * k0 * (1 + .3 * b);
          }
        } };
      (a.fotos || []).forEach(([archivo, def, pos, alt], j) => {
        const el = document.createElement('div'), im = new Image();
        el.className = 'foto'; im.alt = alt; im.draggable = false; im.style.objectPosition = pos; im.src = RUTA + archivo + '.jpg';
        el.appendChild(im); document.getElementById('fotos').appendChild(el);
        const o = { paso, def, j, el, im, u: 0, t: 0, punto: 0 }; mias.push(o); fotos.push(o);
      });
      return paso;
    };

    const inicio = { nombre: 'Desde julio', mes: -1, textos: [{ id: 'ini', html: 'Esto hicimos juntos desde *julio*.', clase: 'abajo', t: .9 }],
      entra(ad) {
        const estalla = ad && !m.quieto;
        if (estalla) {
          const R = azar(8);
          m.p.forEach(q => { const an = R() * TAU, v = L.H * (.4 + Math.pow(R(), 1.5) * 2.4); q.x = q.y = q.z = 0; q.vx = Math.cos(an) * v * 1.5; q.vy = Math.sin(an) * v; q.vz = (R() - .4) * v * .6; q.r = 2; q.a = 1; });
          st.anillos.push({ t: 0, f: 3.4 }); m.cam.zoom.v = 1.35;
        }
        tiempo(-1, 0, estalla);
      }, tick: acercar };

    const octubre = { nombre: 'Octubre', mes: 3,
      textos: [{ id: 'o4', html: 'actividades en octubre', clase: 'o4', t: .7 }].concat(...OCT.map((o, i) => [
        { id: 'on' + i, html: o[0], clase: 'on n' + i, t: 1 + i * .6 }, { id: 'od' + i, html: o[1], clase: 'od n' + i, t: 1.2 + i * .6 }])),
      entra() {
        const R = azar(4), P = L.oct;
        P.pts.forEach((q, i) => ir(i, { x: q[0] + L.cuatro.x, y: q[1] + L.cuatro.y, z: 0, r: P.paso * .45, a: 1, g: i % 11 ? 0 : .3, c: i ? (R() < .25 ? CLARO : R() < .5 ? CRAN : ROSA) : HEROE, k: 22 + R() * 16, amort: .7, resp: 1.2, espera: R() * .4 }));
        tiempo(3, P.pts.length);
      }, tick: acercar };

    const total = { nombre: TOTAL + ' actividades', textos: [{ id: 'tot', html: 'actividades en este medio periodo.', clase: 'pie', t: 1.1 }],
      entra() {
        const R = azar(12), P = L.total;
        m.camara({ zoom: .985, pitch: 0, yaw: 0, ox: .5, oy: .42 }, 1.5);
        for (let i = 0; i < m.n; i++) {
          const q = P.pts[i];
          if (!q) { m.ir(i, { a: 0, g: 0 }); continue; }
          m.ir(i, { x: q[0], y: q[1], z: 0, r: P.paso * (i ? .45 : .7), a: 1, g: i ? .08 : .8, c: i ? (R() < .2 ? CLARO : R() < .5 ? CRAN : ROSA) : HEROE, k: 18 + R() * 18, amort: .68, resp: 1, espera: R() * .6 });
        }
      } };

    const actos = ACT.map(actividad);
    E.pasos.splice(1, 0, inicio, actos[0], actos[1], octubre, ...actos.slice(2), total);

    E.dibujar = () => {
      pintar();
      const p = E.pasos[st.paso], dt = Math.min(.1, Math.max(0, m.t - tAnt)), g = m.cx; tAnt = m.t;
      fotos.forEach(o => {
        const dentro = p === o.paso && st.t > (m.quieto ? 0 : .72 + o.j * .22);
        o.u = m.quieto ? +dentro : Math.min(1, Math.max(0, o.u + (dentro ? dt / .95 : -dt / .3)));
        if (dentro) o.t += dt; else if (!o.u) o.t = 0;
        o.el.style.visibility = o.u > 0 ? 'visible' : 'hidden';
        if (!o.u) return;
        const c = o.c, a = m.proy(c.x - L.W / 2, c.y - L.H / 2, 0), z = m.proy(c.x + c.w - L.W / 2, c.y - L.H / 2, 0);
        const e = 1 - Math.pow(1 - o.u, 3), R = Math.hypot(c.w, c.h) / 2 + 2, r0 = 14 * Math.max(.6, L.s);
        o.el.style.transform = `translate(${a[0]}px,${a[1]}px) rotate(${Math.atan2(z[1] - a[1], z[0] - a[0])}rad) scale(${a[2]})`;
        o.el.style.clipPath = `circle(${(dentro ? r0 + (R - r0) * e : R * e).toFixed(1)}px at 50% 50%)`;
        o.im.style.transform = `scale(${(m.quieto ? 1.02 : 1.09 - .07 * Math.min(1, o.t / 5.5)).toFixed(4)})`;
      });
      lineaA += ((p.mes !== undefined ? 1 : 0) - lineaA) * (m.quieto ? 1 : 1 - Math.exp(-dt * 4));
      if (lineaA < .02) return;
      const tam = L.vertical ? 13 : Math.max(12, 23 * L.s);
      MESES.forEach((n, k) => {
        const q = m.proy(nodo(k), L.base + (L.vertical ? 42 : Math.max(26, 66 * L.s)), 0), on = p.mes === k;
        g.globalAlpha = lineaA * (on ? 1 : .7); g.fillStyle = on ? '#FFF6FA' : '#B9A9B6'; g.textAlign = 'center';
        g.font = `${on ? 700 : 500} ${on ? tam * 1.15 : tam}px Inter, system-ui, sans-serif`; g.fillText(L.vertical ? n.slice(0, 3) : n, q[0], q[1]);
      });
      g.globalAlpha = 1;
    };
    return E;
  };
})();
