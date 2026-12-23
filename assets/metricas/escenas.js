// Las escenas 1 a 10. Cada paso deja el mundo completo en su sitio, venga de donde venga.
// RAC_ESCENAS(app) devuelve { pasos, dibujar(), tick(dt), medidas(), n }.
(function () {
  const { texto, azar, suave, TAU } = window.RAC_MOTOR;
  const DATOS = window.RAC_DATOS;
  const FUENTE = '"Bricolage Grotesque", system-ui, sans-serif';
  const COL = { rosa: [240, 69, 142], cran: [212, 19, 103], claro: [255, 150, 192], heroe: [255, 244, 232], grupo: [250, 205, 224], lejos: [186, 76, 126], oro: [247, 168, 27], gris: [120, 98, 112] };

  window.RAC_ESCENAS = function (d) {
    const T = DATOS.textos(d), p = d.people, c = d.club, s = d.social;
    const A = c.active, G = Math.min(p.inGroup, p.total), costo = DATOS.costo(d);
    const proyMax = DATOS.proyeccion(d, costo);
    const seguidores = Math.max(1, s.followers);
    const n = Math.max(seguidores, A + p.total + 1, proyMax, c.goal * 2 + 60, 200);

    // Identidad estable de cada punto: 0 protagonista · 1..A socios · luego quienes escribieron · luego el resto.
    const SOCIOS = Array.from({ length: A }, (_, i) => 1 + i);
    const GENTE = p.total ? [0].concat(Array.from({ length: p.total - 1 }, (_, i) => 1 + A + i)) : [];
    const GRUPO = GENTE.slice(0, G), RESTO = GENTE.slice(G);
    const LEJOS = [];
    for (let i = GENTE.length ? A + p.total : 0; i < seguidores; i++) if (i > A || !i) LEJOS.push(i);
    const NUEVAS = SOCIOS.slice(A - Math.min(A, c.newMembers.length));

    let m = null, L = null, st = null;

    function medidas(motor, estado) {
      m = motor; st = estado;
      const W = m.w, H = m.h, vertical = H > W;
      const num = texto(DATOS.num(s.followers), seguidores, W * (vertical ? .9 : .8), H * .46, FUENTE);
      const R = azar(91), mesa = Math.min(H * .212, W * (vertical ? .235 : .2));
      for (let i = num.pts.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [num.pts[i], num.pts[j]] = [num.pts[j], num.pts[i]]; }
      const cx = num.pts.reduce((a, q) => Math.max(a, q[0]), 0) * .72;
      let k = 0; num.pts.forEach((q, i) => { if (Math.hypot(q[0] - cx, q[1]) < Math.hypot(num.pts[k][0] - cx, num.pts[k][1])) k = i; });
      [num.pts[0], num.pts[k]] = [num.pts[k], num.pts[0]];
      const lejos = [], cielo = [];
      while (lejos.length < n) {
        const x = (R() * 2 - 1) * mesa * 11, y = mesa * (3 - R() * 17);
        if (Math.hypot(x, y) > mesa * 3.5) lejos.push([x, y, (R() - .5) * mesa * .3]);
      }
      for (let i = 0; i < n; i++) cielo.push([(R() - .5) * W * 1.05, (R() - .5) * H * 1.05]);
      L = { vertical, num, mesa, lejos, cielo, base: Math.min(W, H), W, H };
    }

    /* ---------- Ayudas ---------- */
    const esconder = (salvo) => {
      for (let i = 0; i < m.n; i++) if (!salvo || !salvo.has(i)) m.ir(i, { a: 0, g: 0, k: 14, amort: .85 });
    };
    // Los demás seguidores quedan al fondo, apagados: siguen ahí.
    const apagar = (usados, alfa) => {
      for (let i = 0; i < m.n; i++) {
        if (usados.has(i)) continue;
        if (i < seguidores) m.ir(i, { x: L.cielo[i][0], y: L.cielo[i][1], r: Math.max(1, L.base * .0025), a: alfa, g: 0, c: COL.gris, k: 6, amort: .9, resp: 6 });
        else m.ir(i, { a: 0, g: 0 });
      }
    };
    const plana = (oy) => m.camara({ zoom: 1, pitch: 0, yaw: 0, ox: .5, oy: oy || .5 }, 1.7);

    /* ---------- 1 · Un punto ---------- */
    function soloUno() {
      plana(.44);
      for (let i = 1; i < m.n; i++) m.ir(i, { x: 0, y: 0, r: 0, a: 0, g: 0, k: 40, resp: 0 });
      m.ir(0, { x: 0, y: 0, r: L.base * .03, a: 1, g: .8, c: COL.heroe, k: 40, resp: 3 });
    }
    function latido() {
      const P = 1.35, f = st.t % P, k = Math.floor(st.t / P);
      const g = (cc, a) => Math.exp(-Math.pow((f - cc) / a, 2));
      const b = g(.16, .07) + .55 * g(.38, .08);
      m.p[0].tr = L.base * (.028 + .008 * b); m.p[0].tg = .65 + .5 * b;
      if (m.p[0].a > .5 && f > .16 && !st.hechos['l' + k]) { st.hechos['l' + k] = 1; st.anillos.push({ t: 0, f: 1 }); }
    }
    function destinoNumero(i, extra) {
      const q = L.num.pts[i], r = L.num.paso * .44, R = ((i * 7919) % 97) / 97;
      m.ir(i, Object.assign({ x: q[0], y: q[1], z: 0, r: i ? r * (.86 + R * .2) : r * 1.75, a: 1, g: i ? .1 : .8,
        c: i ? (R < .2 ? COL.claro : R < .5 ? COL.cran : COL.rosa) : COL.heroe, k: 26 + R * 16, amort: .66, resp: L.num.paso * .09 }, extra));
    }
    function numero(adelante) {
      m.camara({ zoom: .985, pitch: 0, yaw: 0, ox: .5, oy: .42 }, 1.6);
      for (let i = seguidores; i < m.n; i++) m.ir(i, { a: 0, g: 0 });
      if (adelante && !m.quieto) {
        const R = m.azar;
        for (let i = 0; i < seguidores; i++) {
          const q = m.p[i], t = L.num.pts[i], l = Math.hypot(t[0], t[1]) || 1, an = Math.atan2(t[1] / l, t[0] / l) + (R() - .5) * 2.4;
          const v = L.base * (.5 + Math.pow(R(), 1.6) * 3.1);
          q.x = q.y = q.z = 0; q.vx = Math.cos(an) * v; q.vy = Math.sin(an) * v; q.vz = (R() - .35) * v * .9;
          q.r = i ? L.num.paso * .3 : L.num.paso; q.a = 1; q.g = .5;
          destinoNumero(i, { espera: .32 + R() * .75 });
        }
        st.anillos.push({ t: 0, f: 3.4 });
        m.cam.zoom.v = 1.5; m.cam.yaw.v = -.3; m.cam.pitch.v = .42;
      } else for (let i = 0; i < seguidores; i++) destinoNumero(i, { espera: 0 });
    }

    /* ---------- 2 · Un mes ---------- */
    function calendario() {
      plana(.5);
      const dias = s.days, total = dias.reduce((a, x) => a + x.n, 0), max = Math.max(1, ...dias.map(x => x.n));
      const W = L.W, H = L.H, ancho = W * (L.vertical ? .94 : .86), col = ancho / Math.max(1, dias.length);
      const alto = H * .4, base = H * .25;
      const aprox = Math.max(1.6, Math.min(col * .8, Math.sqrt(col * .8 * alto / max)));
      const porFila = Math.max(1, Math.round(col * .8 / aprox));
      const paso = Math.min(col * .82 / porFila, alto / Math.ceil(max / porFila));
      const R = azar(33), usados = new Set();
      let i = 0;
      const cols = [];
      dias.forEach((dia, j) => {
        const x = -ancho / 2 + (j + .5) * col;
        cols.push({ x, alto: Math.ceil(dia.n / porFila) * paso, dia });
        for (let k = 0; k < dia.n && i < seguidores; k++, i++) {
          usados.add(i);
          m.ir(i, { x: x + ((k % porFila) - (porFila - 1) / 2) * paso, y: base - (Math.floor(k / porFila) + .5) * paso,
            r: paso * .44, a: 1, g: i ? 0 : .6, c: i ? (dia.n === max ? COL.claro : COL.rosa) : COL.heroe,
            k: 34, amort: .55, resp: 0, espera: j * .055 + R() * .12 });
        }
      });
      apagar(usados, .14);
      st.cal = { cols, base, ancho, max, total };
    }

    /* ---------- 3 · Los de afuera ---------- */
    const FUERA = DATOS.deCada(s.outsideViews, s.views), PAUTA = DATOS.deCada(s.adViews, s.views);
    function vistas(fase) {
      plana(L.vertical ? .55 : .58);
      const u = L.base, radio = u * .145, r = u * .024, usados = new Set();
      for (let i = 0; i < 20; i++) {
        usados.add(i);
        let x, y;
        if (!fase) { x = ((i % 5) - 2) * u * .1; y = (Math.floor(i / 5) - 1.5) * u * .1; }
        else if (i < 20 - FUERA) { const a = i / Math.max(1, 20 - FUERA) * TAU + .4; const rr = 20 - FUERA > 1 ? radio * .45 : 0; x = Math.cos(a) * rr; y = Math.sin(a) * rr; }
        else { const j = i - (20 - FUERA), a = j / Math.max(1, FUERA) * TAU - Math.PI / 2; const rr = radio * (1.55 + (j % 2) * .28); x = Math.cos(a) * rr; y = Math.sin(a) * rr; }
        const oro = fase === 2 && i >= 20 - PAUTA;
        m.ir(i, { x, y, r, a: 1, g: oro ? .75 : .3, c: oro ? COL.oro : (!fase || i >= 20 - FUERA ? COL.rosa : COL.heroe), k: 18, amort: .7, resp: u * .004,
          espera: fase ? (i % 20) * .035 : 0 });
      }
      for (let i = 20; i < m.n; i++) m.ir(i, { a: 0, g: 0 });
      st.capaA.circulo = fase ? 1 : 0; st.radio = radio;
    }

    /* ---------- 4 · Nos escribieron ---------- */
    function semanas() {
      const w = p.byWeek.map(x => ({ from: x.from, to: x.to, n: x.n, open: x.open }));
      const resto = p.total - w.reduce((a, x) => a + x.n, 0);
      if (resto > 0) w.unshift({ rotulo: 'antes o sin fecha', n: resto });
      return w;
    }
    function escribieron() {
      plana(.5);
      const w = semanas(), W = L.W, H = L.H, ancho = Math.min(W * .9, w.length * L.base * .2), col = ancho / w.length;
      const max = Math.max(1, ...w.map(x => x.n)), porFila = L.vertical ? 3 : 4;
      const paso = Math.min(col * .82 / porFila, H * .36 / Math.ceil(max / porFila)), base = H * .2;
      const usados = new Set(), orden = GENTE.slice(), R = azar(4);
      for (let i = orden.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [orden[i], orden[j]] = [orden[j], orden[i]]; }
      let k = 0; const cols = [];
      w.forEach((sem, j) => {
        const x = -ancho / 2 + (j + .5) * col, ids = [];
        for (let q = 0; q < sem.n && k < orden.length; q++, k++) {
          const i = orden[k]; usados.add(i); ids.push(i);
          m.ir(i, { x: x + ((q % porFila) - (porFila - 1) / 2) * paso, y: base - (Math.floor(q / porFila) + .5) * paso,
            r: paso * (i ? .4 : .5), a: 1, g: i ? .25 : .9, c: i ? COL.claro : COL.heroe, k: 17, amort: .68, resp: paso * .05, espera: j * .28 + q * .012 });
        }
        cols.push({ x, alto: Math.ceil(sem.n / porFila) * paso, sem, ids });
      });
      apagar(usados, .1);
      st.sem = { cols, base, paso };
    }

    /* ---------- 5 · La puerta ---------- */
    function puerta() {
      plana(.52);
      const W = L.W, H = L.H, R = azar(8), usados = new Set(GENTE);
      const ry = Math.min(H * .2, W * .34), rx = ry * .3, cel = Math.sqrt((ry * 1.5) * (Math.min(W * .3, ry * 2)) / Math.max(1, G, RESTO.length));
      const nube = (ids, lado, extra) => {
        const filas = Math.max(1, Math.floor(ry * 1.5 / cel));
        ids.forEach((i, j) => {
          const col = Math.floor(j / filas), fila = j % filas;
          m.ir(i, Object.assign({ x: lado * (rx * 2.2 + col * cel), y: (fila - (filas - 1) / 2) * cel + (col % 2) * cel * .3,
            r: Math.min(cel * .3, L.base * .014) * (i ? 1 : 1.3), a: 1, g: i ? .25 : .9, k: 9, amort: .9, resp: cel * .08 }, extra(i, j)));
        });
      };
      // Cruzan de una en una; el protagonista, al final.
      const cruzan = GRUPO.filter(i => i).concat(GRUPO.filter(i => !i));
      cruzan.forEach(i => { const q = m.p[i]; if (!m.quieto && st.adelante) { q.x = -rx * 3 - R() * ry; q.y = (R() - .5) * ry; q.vx = q.vy = 0; } });
      nube(cruzan, 1, (i, j) => ({ c: i ? COL.grupo : COL.heroe, espera: .8 + j * .11 }));
      nube(RESTO, -1, () => ({ c: COL.gris, g: 0, a: .9 }));
      apagar(usados, .08);
      st.puerta = { rx, ry, cruzan }; st.capaA.puerta = 1;
    }

    /* ---------- 6 · La mesa ---------- */
    function mesa(desde, sinGrupo) {
      const g = L.mesa, R = azar(12), suelta = () => (desde ? { espera: R() * .55 } : {});
      m.camara({ zoom: 1, pitch: 1.0, yaw: .1, ox: .5, oy: L.vertical ? .59 : .61 }, 1.25);
      SOCIOS.forEach((i, j) => {
        const a = j / Math.max(1, A) * TAU + .14;
        m.ir(i, Object.assign({ x: Math.cos(a) * g * 1.02, y: Math.sin(a) * g * 1.02, z: g * .1, r: g * .098, a: 1, g: .55, c: COL.rosa, k: 15, amort: .7, resp: g * .012 }, suelta()));
      });
      if (!sinGrupo) GRUPO.forEach(i => m.ir(i, Object.assign({ r: g * (i ? .058 : .078), a: 1, g: i ? .32 : .95, c: i ? COL.grupo : COL.heroe, k: 11, amort: .85, resp: g * .03 }, suelta())));
      RESTO.forEach((i, j) => {
        const a = (j + R() * .7) / Math.max(1, RESTO.length) * TAU, r = g * (2.75 + R() * .6);
        m.ir(i, Object.assign({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: 0, r: g * .034, a: .6, g: .1, c: COL.claro, k: 8, resp: g * .06 }, suelta()));
      });
      LEJOS.forEach(i => {
        const q = L.lejos[i];
        m.ir(i, Object.assign({ x: q[0], y: q[1], z: q[2], r: g * .03, a: .95, g: 0, c: COL.lejos, k: 5 + R() * 5, amort: .9, resp: g * .05 }, suelta()));
      });
      for (let i = seguidores; i < m.n; i++) if (i > A + p.total) m.ir(i, { a: 0, g: 0 });
      st.capaA.mesa = 1; st.mesas = [{ x: 0, y: 0, r: g * .86 }];
    }
    function girar(dt) {
      const g = L.mesa;
      if (m.quieto) st.wA = st.w = 0;
      st.w += (st.wA - st.w) * (1 - Math.exp(-dt * .9));
      st.giro += st.w * dt;
      GRUPO.forEach((i, j) => {
        const a = st.giro + j / Math.max(1, G) * TAU + 1.25, h = ((j * 61) % G) / Math.max(1, G);
        let r = 1.72 + h * .34, b = a;
        if (st.asoman && !m.quieto) { const u = st.t - .5 - h * 1.5; r -= (r - 1.3) * suave(0, .9, u) * (1 - suave(1.3, 2.7, u)); }
        if (st.espera) {
          r -= .14;
          if (!i) { const u = m.quieto ? 1 : suave(.7, 4, st.t), df = Math.atan2(Math.sin(.997 - a), Math.cos(.997 - a)); b = a + df * u; r += (1.3 - r) * u; }
        }
        const q = m.p[i];
        q.tx = Math.cos(b) * r * g; q.ty = Math.sin(b) * r * g;
        q.tz = g * (.06 + (m.quieto ? 0 : .035 * Math.sin(m.t * 1.1 + j)));
        if (m.quieto) { q.x = q.tx; q.y = q.ty; q.z = q.tz; }
      });
    }

    /* ---------- 7 · Las que entraron ---------- */
    function entraron(desde) {
      mesa(desde); st.wA = .07;
      const g = L.mesa, k = NUEVAS.length, porFila = L.vertical ? 2 : Math.min(k, 5);
      m.camara({ zoom: .92, pitch: .95, yaw: 0, oy: L.vertical ? .72 : .76 }, 1.1);
      NUEVAS.forEach((i, j) => {
        const fila = Math.floor(j / porFila), enFila = Math.min(porFila, k - fila * porFila);
        const sep = L.vertical ? g * 1.9 : Math.min(g * 1.6, L.W * .9 / porFila);
        m.ir(i, { x: ((j % porFila) - (enFila - 1) / 2) * sep, y: 0, z: g * (L.vertical ? 2.9 - fila * .95 : 1.7 - fila * .75),
          r: g * .15, a: 1, g: .9, c: COL.oro, k: 11, amort: .7, resp: g * .015, espera: .5 + j * .55 });
      });
      st.capaA.nombres = 1;
    }

    /* ---------- 8 · Junio ---------- */
    function relleno(total, x0, x1, h0, h1, base) {
      const area = (x1 - x0) * (h0 + h1) / 2;
      const malla = paso => {
        const o = [];
        for (let x = x0 + paso / 2; x < x1; x += paso) {
          const h = h0 + (h1 - h0) * (x - x0) / (x1 - x0);
          for (let y = paso / 2; y < h; y += paso) o.push([x, base - y]);
        }
        return o;
      };
      let lo = .5, hi = Math.sqrt(area / total) * 2 + 2;
      for (let i = 0; i < 22; i++) { const q = (lo + hi) / 2; if (malla(q).length >= total) lo = q; else hi = q; }
      return { paso: lo, pts: malla(lo).slice(0, total) };
    }
    function junio(inversion, inicial) {
      plana(.5);
      const W = L.W, H = L.H, x0 = -W * (L.vertical ? .42 : .38), x1 = -x0, base = H * .11, alto = H * .34;
      const final = DATOS.proyeccion(d, inversion), tope = Math.max(proyMax, 1);
      const h0 = alto * seguidores / tope, h1 = alto * final / tope;
      const r = relleno(Math.min(final, m.n), x0, x1, h0, h1, base), usados = new Set();
      r.pts.forEach((q, i) => {
        usados.add(i);
        const nueva = i >= seguidores;
        m.ir(i, Object.assign({ x: q[0], y: q[1], r: r.paso * (i ? .4 : .9), a: 1, g: i ? 0 : .8, c: !i ? COL.heroe : nueva ? COL.claro : COL.cran, k: 20, amort: .75, resp: 0 },
          inicial ? { espera: (q[0] - x0) / (x1 - x0) * 1.1 } : { espera: 0 }));
      });
      for (let i = 0; i < m.n; i++) if (!usados.has(i)) m.ir(i, { a: 0, g: 0 });
      st.linea = { x0, x1, base, h0, h1: st.linea ? st.linea.h1 : h1, meta: h1, final };
      st.capaA.linea = 1; st.inversion = inversion;
    }

    /* ---------- 9 · Dos mesas ---------- */
    function dosMesas(desde) {
      const W = L.W, H = L.H, R = azar(17);
      const r = Math.min(W * (L.vertical ? .2 : .11), H * (L.vertical ? .095 : .17));
      const pitch = .85, comp = Math.cos(pitch);
      m.camara({ zoom: 1, pitch, yaw: 0, ox: .5, oy: .58 }, 1.3);
      const centros = L.vertical ? [{ x: 0, y: -H * .2 / comp }, { x: 0, y: H * .2 / comp }] : [{ x: -W * .25, y: 0 }, { x: W * .25, y: 0 }];
      const usados = new Set();
      const sentar = (ids, centro, total, desdeJ, espera, col) => ids.forEach((i, j) => {
        const a = (desdeJ + j) / Math.max(1, total) * TAU + .2;
        usados.add(i);
        m.ir(i, { x: centro.x + Math.cos(a) * r * 1.22, y: centro.y + Math.sin(a) * r * 1.22, z: r * .1, r: r * Math.min(.14, 2.6 / Math.max(1, total)) * (i ? 1 : 1.3), a: 1, g: .45,
          c: i ? col : COL.heroe, k: 13, amort: .7, resp: r * .012, espera: desde ? espera + j * .09 : 0 });
      });
      const nuevas = Math.max(0, c.goal - A);
      sentar(SOCIOS, centros[1], c.goal, 0, .1, COL.rosa);
      const entran = [0].concat(Array.from({ length: n - A - 1 }, (_, i) => A + 1 + i)).slice(0, nuevas);
      sentar(entran, centros[1], c.goal, A, 1.3, COL.grupo);
      const libres = [];
      for (let i = 0; i < n; i++) if (!usados.has(i)) libres.push(i);
      const copia = libres.splice(libres.length - A, A);
      sentar(copia, centros[0], A, 0, .1, COL.rosa);
      // La misma multitud a ambos lados: a la izquierda pasa de largo.
      const paso = [];
      libres.slice(0, 46).forEach((i, j) => {
        const lado = j % 2, cc = centros[lado]; usados.add(i);
        const q = { i, cc, u: R(), v: .05 + R() * .05, rad: r * (1.9 + R() * .9), lado };
        paso.push(q);
        m.ir(i, { r: r * .05, a: .75, g: 0, c: COL.lejos, k: 9, amort: .95, resp: 0, z: 0 });
      });
      for (let i = 0; i < m.n; i++) if (!usados.has(i)) m.ir(i, { a: 0, g: 0 });
      st.mesas = centros.map((q, j) => ({ x: q.x, y: q.y, r, sillas: j ? c.goal : A })); st.capaA.mesa = 1; st.paso9 = { paso, r };
    }
    function pasarDeLargo() {
      st.paso9.paso.forEach(q => {
        const u = m.quieto ? q.u : (q.u + m.t * q.v) % 1, a = u * TAU;
        const dot = m.p[q.i];
        if (q.lado) { dot.tx = q.cc.x + Math.cos(a) * q.rad; dot.ty = q.cc.y + Math.sin(a) * q.rad; }
        else {
          const x = q.cc.x + (u - .5) * st.paso9.r * 6, y = q.cc.y + (q.rad - st.paso9.r * 2.35) * 2 + st.paso9.r * 1.9;
          if (Math.abs(x - dot.x) > st.paso9.r * 3) { dot.x = x; dot.y = y; }
          dot.tx = x; dot.ty = y;
        }
      });
    }

    /* ---------- 10 · Dos para cada uno ---------- */
    function dosPara(desde) {
      mesa(desde, true);
      const g = L.mesa, cada = DATOS.reparto(G, A).cada || 1;
      m.camara({ zoom: 1, pitch: .9, yaw: 0, oy: L.vertical ? .56 : .61 }, 1.1);
      const orden = GRUPO.filter(i => i).concat(GRUPO.filter(i => !i));
      orden.forEach((i, j) => {
        const socio = j % Math.max(1, A), vuelta = Math.floor(j / Math.max(1, A));
        const extra = vuelta >= cada;
        const a = socio / Math.max(1, A) * TAU + .14 + (extra ? .28 : (vuelta - (cada - 1) / 2) * .2);
        const r = extra ? 1.85 : 1.38;
        m.ir(i, { x: Math.cos(a) * r * g, y: Math.sin(a) * r * g, z: g * .08, r: g * (i ? .055 : .08), a: 1, g: i ? .3 : .95, c: i ? COL.grupo : COL.heroe, k: 9, amort: .8, resp: g * .012,
          espera: desde ? .6 + j * .08 + (i ? 0 : .9) : 0 });
      });
      st.capaA.lazos = 1; st.lazos = orden.map((i, j) => [i, SOCIOS[j % Math.max(1, A)]]).filter(x => x[1] !== undefined);
    }

    /* ---------- Pasos ---------- */
    const arriba = (id, html, t) => ({ id, html, clase: 'arriba', t });
    const M = T.mesa;
    const pasos = [
      { nombre: 'Un punto', textos: [{ id: 'uno', html: T.numero[0], clase: 'abajo', t: .9 }], entra: soloUno, tick: latido },
      s.followers && { nombre: DATOS.num(s.followers), textos: [{ id: 'sig', html: T.numero[1].replace(/^\*[^*]+\* /, ''), clase: 'pie', t: 2.1 }],
        entra(ad) { numero(ad); }, tick() { if (st.t > 3) m.cam.zoom.a = .985 - .05 * suave(3, 24, st.t); } },
      s.days.length && { nombre: 'Un mes', textos: [arriba('mes', T.mes[0], .7)].concat(T.mes[1] ? [{ id: 'pico', html: T.mes[1], clase: 'nota', t: 2.4 }] : []), entra: calendario,
        tick() { st.capaA.cal = 1; } },
      s.views && { nombre: 'Vistas', textos: [arriba('vis', T.afuera[0], .5)], entra() { vistas(0); }, legend: true },
      s.views && { nombre: 'Los de afuera', textos: [arriba('fue', T.afuera[1], .5)], entra() { vistas(1); } },
      s.views && s.adSpend && { nombre: 'La pauta', textos: [arriba('pau', T.afuera[2], .5)], entra() { vistas(2); } },
      p.total && { nombre: 'Nos escribieron', textos: [arriba('esc', T.escribieron[0], .7)], entra: escribieron, tick() {
        st.capaA.sem = 1;
        const u = st.sem.cols[st.sem.cols.length - 1];
        if (u.sem.open) u.ids.forEach((i, j) => { m.p[i].tg = .3 + .35 * Math.max(0, Math.sin(m.t * 3 - j * .2)); });
      } },
      p.total && { nombre: 'La puerta', textos: [arriba('pta', T.puerta[0], .5), { id: 'gru', html: T.puerta[1], clase: 'pie bajo', t: 2 }].concat(T.puerta[2] ? [{ id: 'pen', html: T.puerta[2], clase: 'nota', t: 3 }] : []), entra: puerta },
      { nombre: 'La mesa', textos: [arriba('mesa', M[0], 1.1)], entra(ad) { mesa(ad); st.wA = .2; st.luzA = .55; }, tick: girar },
      p.total && { nombre: 'La pregunta', textos: [arriba('preg', M[1], .6)], entra() { mesa(); st.wA = .1; st.luzA = .45; st.asoman = true; m.camara({ zoom: 1.05, yaw: .2 }, .7); }, tick: girar },
      p.total && { nombre: M[2], textos: [arriba('preg', M[1])], entra() { mesa(); st.wA = .035; st.luzA = .2; st.ceroA = 1; m.camara({ zoom: 1.09, yaw: .27 }, .6); }, tick: girar },
      p.total && { nombre: M[3].replace('.', ''), textos: [{ id: 'tod', html: M[3], clase: 'arriba grande', t: .6 }], entra() { mesa(); st.wA = .12; st.ceroA = 1; st.luzA = 1; st.espera = !p.members; m.camara({ zoom: 1.04, yaw: .4 }, .55); }, tick: girar },
      NUEVAS.length && { nombre: 'Las que entraron', textos: [arriba('sabe', T.entraron[0], .5), { id: 'ent', html: T.entraron[1], clase: 'arriba segunda', t: 1.4 }], entra(ad) { entraron(ad); st.luzA = .9; }, tick: girar },
      s.followers && { nombre: 'Junio de 2027', control: !!costo,
        textos: [arriba('jun', T.junio[0], .4), { id: 'j0', html: T.junio[1], clase: 'linea1', t: 1.6 }].concat(costo ? [{ id: 'j1', html: T.junio[2], clase: 'linea2', t: 3.4 }] : [], [{ id: 'est', html: T.junio[3], clase: 'nota junio', t: 1 }]),
        entra() { st.linea = null; junio(0, true); }, tick() { if (costo && st.t > 3.2 && !st.hechos.full && !st.tocado) { st.hechos.full = 1; junio(costo, false); st.ui.control(costo); } },
        mover(v) { st.tocado = true; junio(v, false); } },
      A && c.goal > A && { nombre: 'Dos mesas', textos: [{ id: 'm0', html: T.mesas[0], clase: 'mesaA', t: .7 }, { id: 'm1', html: T.mesas[1], clase: 'mesaB', t: 1.6 }], entra(ad) { dosMesas(ad); }, tick: pasarDeLargo },
      A && { nombre: 'Dos para cada uno', textos: [arriba('dos0', T.dos[0], .5), { id: 'dos1', html: T.dos[1], clase: 'arriba grande segunda', t: 1.8 }].concat(T.dos[2] ? [{ id: 'dos2', html: T.dos[2], clase: 'pie bajo dos', t: 3.6 }] : []), entra(ad) { dosPara(ad); st.luzA = 1; } },
    ].filter(Boolean);

    /* ---------- Dibujo ---------- */
    function curva(cx, cy, r, z, a0, a1) {
      const g = m.cx, k = 72; g.beginPath();
      for (let i = 0; i <= k; i++) { const a = a0 + (a1 - a0) * i / k, q = m.proy(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }
    }
    function tabla(t, v) {
      const g = m.cx, gm = L.mesa, r = t.r * (.7 + .3 * v), o = m.proy(t.x, t.y, 0), ap = m._v.cp, k = t.r / (gm * .86);
      m.halo(o[0], o[1] + gm * .25 * k, gm * 3.4 * k, [150, 30, 88], .75 * v, ap);
      if (!t.sillas) { g.lineWidth = 1; g.strokeStyle = 'rgba(255,150,192,.10)'; g.globalAlpha = v; [2, 2.4].forEach(x => { curva(t.x, t.y, r * x, 0, 0, TAU); g.stroke(); }); }
      g.globalAlpha = v; g.fillStyle = '#2A0B1C'; curva(t.x, t.y, r, -r * .15, 0, TAU); g.fill();
      const s0 = m.proy(t.x, t.y - r, 0), f = m.proy(t.x, t.y + r, 0), gr = g.createLinearGradient(0, s0[1], 0, f[1]);
      gr.addColorStop(0, '#7E1F4E'); gr.addColorStop(.5, '#5A1539'); gr.addColorStop(1, '#3C0E28');
      g.fillStyle = gr; curva(t.x, t.y, r, 0, 0, TAU); g.fill();
      g.save(); g.clip(); m.halo(o[0], o[1], r * 1.45, [255, 140, 185], .5 * st.luz * v, ap); g.restore();
      g.globalAlpha = v; g.lineWidth = Math.max(1.5, r * .016); g.strokeStyle = 'rgba(255,164,202,.75)';
      curva(t.x, t.y, r, 0, -Math.PI / 2 - Math.PI * v, -Math.PI / 2 + Math.PI * v); g.stroke();
      if (t.sillas) { // sillas: llegan antes que quienes se sientan
        const vis = Math.floor(t.sillas * suave(.1, 1.2, st.t));
        g.strokeStyle = 'rgba(255,214,232,.45)'; g.lineWidth = 1.2;
        for (let j = 0; j < vis; j++) { const a = j / t.sillas * TAU + .2, q = m.proy(t.x + Math.cos(a) * t.r * 1.22, t.y + Math.sin(a) * t.r * 1.22, 0); g.beginPath(); g.ellipse(q[0], q[1], t.r * .12 * q[2], t.r * .12 * q[2] * ap, 0, 0, TAU); g.stroke(); }
      }
      g.globalAlpha = 1;
    }
    function rotulo(txt, x, y, tam, color, a, peso) {
      const g = m.cx; g.globalAlpha = a; g.fillStyle = color || '#B9A9B6'; g.textAlign = 'center';
      g.font = `${peso || 600} ${tam}px Inter, system-ui, sans-serif`; g.fillText(txt, x, y); g.globalAlpha = 1;
    }

    function dibujar() {
      const g = m.cx, k = st.capa;
      const hayMesa = k.mesa > .01;
      // Capas planas (van debajo de los puntos).
      if (k.cal > .01 && st.cal) {
        const C = st.cal, o = m.proy(0, C.base, 0), a = m.proy(-C.ancho / 2, C.base, 0), b = m.proy(C.ancho / 2, C.base, 0);
        g.globalAlpha = k.cal * .4; g.strokeStyle = '#FF96C0'; g.lineWidth = 1; g.beginPath(); g.moveTo(a[0], o[1] + 3); g.lineTo(b[0], o[1] + 3); g.stroke(); g.globalAlpha = 1;
        const marca = (col, i) => { const q = m.proy(col.x, C.base, 0); rotulo(DATOS.fecha(col.dia.date), q[0], q[1] + 22, 13, null, k.cal); };
        C.cols.forEach((col, i) => { if (i === 0 || i === C.cols.length - 1) marca(col, i); });
        const pico = C.cols.find(x => x.dia.n === C.max);
        if (pico) { const q = m.proy(pico.x, C.base - pico.alto, 0); rotulo(`▾ ${DATOS.fecha(pico.dia.date)}`, q[0], q[1] - 8, 13, '#FFD9E8', k.cal * suave(1.6, 2.4, st.t)); }
      }
      if (k.circulo > .01) {
        const o = m.proy(0, 0, 0), r = st.radio * o[2] * (.6 + .4 * k.circulo);
        g.globalAlpha = k.circulo * .8; g.strokeStyle = '#FF96C0'; g.lineWidth = 1.5; g.setLineDash([4, 7]); g.beginPath(); g.arc(o[0], o[1], r, 0, TAU); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        rotulo('nos siguen', o[0], o[1] + r - 12, 13, '#FFD9E8', k.circulo);
      }
      if (k.puerta > .01 && st.puerta) {
        const o = m.proy(0, 0, 0), P = st.puerta;
        const cruzando = P.cruzan.reduce((a, i) => a + Math.max(0, 1 - Math.abs(m.p[i].x) / (P.rx * 2)), 0);
        m.halo(o[0], o[1], P.ry * 1.3, [255, 120, 180], k.puerta * Math.min(.9, .25 + cruzando * .14), 1);
        g.globalAlpha = k.puerta; g.strokeStyle = '#FFD9E8'; g.lineWidth = 2.5 + Math.min(4, cruzando); g.beginPath();
        g.ellipse(o[0], o[1], P.rx, P.ry * (.4 + .6 * k.puerta), 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
      }
      if (k.linea > .01 && st.linea) {
        const l = st.linea, a = m.proy(l.x0, l.base - l.h0, 0), b = m.proy(l.x1, l.base - l.h1, 0), z0 = m.proy(l.x0, l.base, 0), z1 = m.proy(l.x1, l.base, 0);
        const u = suave(0, 1.3, st.t);
        l.h1 += (l.meta - l.h1) * (m.quieto ? 1 : .08);
        g.globalAlpha = k.linea; g.strokeStyle = '#FFD9E8'; g.lineWidth = 2.5; g.setLineDash([8, 7]); g.beginPath(); g.moveTo(a[0], a[1] - 8); g.lineTo(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 8); g.stroke(); g.setLineDash([]);
        g.globalAlpha = k.linea * .35; g.lineWidth = 1; g.beginPath(); g.moveTo(z0[0], z0[1] + 4); g.lineTo(z1[0], z1[1] + 4); g.stroke(); g.globalAlpha = 1;
        rotulo(`${DATOS.hoy(d)} · ${DATOS.num(s.followers)}`, a[0] + 46, z0[1] + 24, 13, null, k.linea);
        rotulo('junio 2027', b[0] - 36, z1[1] + 24, 13, null, k.linea);
        rotulo(`~${DATOS.num(l.final)}`, b[0] - 30, b[1] - 22, Math.max(18, L.base * .034), '#FFF6FA', k.linea * u, 800);
      }
      // Puntos: primero lo que queda detrás de las mesas.
      const detras = [], delante = [];
      for (let i = 0; i < m.n; i++) {
        const q = m.p[i];
        if (q.a < .01) { q.sx = null; continue; }
        if (hayMesa && m.proy(q.x, q.y, 0)[3] < 0) detras.push(q); else delante.push(q);
      }
      detras.forEach(q => m.punto(q)); m.volcar();
      if (hayMesa) {
        st.mesas.forEach(t => tabla(t, k.mesa));
        SOCIOS.map(i => m.p[i]).filter(q => m.proy(q.x, q.y, 0)[3] < 0).forEach(q => { const gg = q.g; q.g = 0; m.punto(q); q.g = gg; });
        m.volcar();
      }
      delante.forEach(q => m.punto(q)); m.volcar();
      if (k.lazos > .01 && st.lazos) {
        g.strokeStyle = '#FFD9E8'; g.lineWidth = 1; g.globalAlpha = k.lazos * .4 * suave(2, 3.5, st.t);
        st.lazos.forEach(par => { const a = m.p[par[0]], b = m.p[par[1]]; if (a.sx === null || b.sx === null) return; g.beginPath(); g.moveTo(a.sx, a.sy); g.lineTo(b.sx, b.sy); g.stroke(); });
        g.globalAlpha = 1;
      }
      if (k.sem > .01 && st.sem) {
        st.sem.cols.forEach((col, j) => {
          const q = m.proy(col.x, st.sem.base, 0), v = k.sem * suave(j * .28, j * .28 + .6, st.t);
          rotulo(col.sem.rotulo || DATOS.fecha(col.sem.from), q[0], q[1] + 22, col.sem.rotulo ? 10 : 13, null, v);
          const t = m.proy(col.x, st.sem.base - col.alto, 0);
          rotulo(String(col.sem.n), t[0], t[1] - 10, Math.max(16, L.base * .028), '#FFF6FA', v, 800);
          if (col.sem.open && T.escribieron[1]) rotulo(T.escribieron[1], Math.min(q[0], L.W - 90), q[1] + 42, 12, '#FF9CC4', v);
        });
      }
      if (k.nombres > .01) {
        const tam = Math.max(12, Math.min(18, L.base * .02));
        NUEVAS.forEach((i, j) => {
          const q = m.p[i], v = k.nombres * suave(.9 + j * .55, 1.5 + j * .55, st.t);
          if (q.sx === null || v < .02) return;
          const y = q.sy + q.r * 1.3 + tam + 6;
          rotulo(c.newMembers[j].name, q.sx, y, tam + 1, '#FFF6FA', v, 700);
          rotulo(c.newMembers[j].role, q.sx, y + tam + 4, tam - 2, '#F7C35F', v, 500);
        });
      }
    }

    function reiniciar(ad) {
      st.adelante = ad; st.wA = 0; st.ceroA = 0; st.luzA = 0; st.asoman = false; st.espera = false; st.tocado = false;
      for (const k in st.capaA) st.capaA[k] = 0;
    }

    return { n, pasos, medidas, dibujar, reiniciar, cero: () => M[2], costo, centroCero: () => L.mesa };
  };
})();
