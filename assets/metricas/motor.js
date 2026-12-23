// Motor de puntos: física con inercia, cámara 3D siempre viva y dibujo en canvas.
// No sabe nada de las métricas; las escenas le dicen a cada punto a dónde ir.
(function () {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const suave = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function azar(seed) {
    return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // Sprites teñidos, guardados por color.
  const cache = new Map();
  function sprite(r, g, b, tipo) {
    const q = v => clamp(Math.round(v / 12) * 12, 0, 255);
    r = q(r); g = q(g); b = q(b);
    const id = tipo + r + ',' + g + ',' + b;
    let c = cache.get(id);
    if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    if (tipo === 'd') {
      const luz = k => `rgb(${r + (255 - r) * k},${g + (255 - g) * k},${b + (255 - b) * k})`;
      const gr = x.createRadialGradient(48, 42, 4, 64, 64, 62);
      gr.addColorStop(0, luz(.42)); gr.addColorStop(.45, luz(.06));
      gr.addColorStop(1, `rgb(${r * .72},${g * .72},${b * .78})`);
      x.fillStyle = gr; x.beginPath(); x.arc(64, 64, 62, 0, TAU); x.fill();
    } else {
      const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      [[0, .62], [.18, .36], [.42, .12], [.7, .03], [1, 0]].forEach(p => gr.addColorStop(p[0], `rgba(${r},${g},${b},${p[1]})`));
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    }
    cache.set(id, c);
    return c;
  }

  class Motor {
    constructor(canvas, n) {
      this.cv = canvas; this.cx = canvas.getContext('2d');
      this.n = n; this.t = 0; this.calidad = 1; this.lote = new Map();
      this.quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const R = this.azar = azar(27);
      this.p = Array.from({ length: n }, () => ({
        x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 0,
        r: 0, tr: 0, a: 0, ta: 0, g: 0, tg: 0, c: [240, 69, 142], tc: [240, 69, 142],
        k: 30, amort: .72, espera: 0, agarre: 1, resp: 1, f1: R() * TAU, f2: .5 + R() * .7, sx: null, sy: null,
      }));
      // Cámara: cada valor persigue a su destino con su propia inercia.
      this.cam = {};
      const c = { zoom: 1, pitch: 0, yaw: 0, ox: .5, oy: .5 };
      for (const k in c) this.cam[k] = { v: c[k], d: 0, a: c[k], w: 1.5 };
      this.medir();
    }
    medir() {
      const d = Math.min(devicePixelRatio || 1, 2) * this.calidad;
      this.w = innerWidth; this.h = innerHeight; this.dpr = d;
      this.cv.width = this.w * d; this.cv.height = this.h * d;
      this.foco = 1.75 * Math.max(this.h, this.w * .55);
      this.p.forEach(q => { q.sx = null; });
    }
    camara(o, w) { for (const k in o) { this.cam[k].a = o[k]; this.cam[k].w = w || 1.5; if (this.quieto) { this.cam[k].v = o[k]; this.cam[k].d = 0; } } }
    /** Lleva un punto a un sitio. `espera`: segundos que vuela libre antes de que el destino lo atraiga. */
    ir(i, o) {
      const q = this.p[i];
      if ('x' in o) { q.tx = o.x; q.ty = o.y; q.tz = o.z || 0; }
      if ('r' in o) q.tr = o.r;
      if ('a' in o) q.ta = o.a;
      if ('g' in o) q.tg = o.g;
      if ('c' in o) q.tc = o.c;
      if ('k' in o) q.k = o.k;
      if ('resp' in o) q.resp = o.resp;
      q.amort = o.amort || .72;
      if ('espera' in o) { q.espera = o.espera; q.agarre = 0; }
      if (this.quieto) { q.x = q.tx; q.y = q.ty; q.z = q.tz; q.vx = q.vy = q.vz = 0; q.espera = 0; q.agarre = 1; q.r = q.tr; }
    }
    paso(dt) {
      this.t += dt;
      const t = this.t, e = 1 - Math.exp(-dt * 4.2);
      for (const k in this.cam) {
        const c = this.cam[k];
        c.d += ((c.a - c.v) * c.w * c.w - 2 * c.w * c.d) * dt; c.v += c.d * dt;
      }
      for (const q of this.p) {
        if (q.espera > 0) {
          q.espera -= dt;
          const f = Math.exp(-2.1 * dt); q.vx *= f; q.vy *= f; q.vz *= f;
        } else {
          q.agarre = Math.min(1, q.agarre + dt / .8);
          const k = q.k * q.agarre * q.agarre, c = 2 * q.amort * Math.sqrt(k) + (1 - q.agarre) * 2.1;
          const rx = this.quieto ? 0 : Math.sin(t * q.f2 + q.f1) * q.resp, ry = this.quieto ? 0 : Math.cos(t * q.f2 * .83 + q.f1 * 1.7) * q.resp;
          q.vx += ((q.tx + rx - q.x) * k - c * q.vx) * dt;
          q.vy += ((q.ty + ry - q.y) * k - c * q.vy) * dt;
          q.vz += ((q.tz - q.z) * k - c * q.vz) * dt;
        }
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        q.r += (q.tr - q.r) * e; q.a += (q.ta - q.a) * e; q.g += (q.tg - q.g) * e;
        for (let j = 0; j < 3; j++) q.c[j] += (q.tc[j] - q.c[j]) * e;
      }
    }
    /** Mundo → pantalla. Devuelve [x, y, escala, profundidad] (escala 0 = detrás de la cámara). */
    proy(x, y, z) {
      const v = this._v, X = x * v.cy - y * v.sy, Y = x * v.sy + y * v.cy;
      const yy = Y * v.cp - z * v.sp, d = (Y * v.sp + z * v.cp) * v.zoom;
      if (d > this.foco * .9) return [0, 0, 0, d];
      const s = v.zoom * this.foco / (this.foco - d);
      return [v.ox + X * s, v.oy + yy * s, s, d];
    }
    vista() {
      const c = this.cam, t = this.t, m = this.quieto ? 0 : 1;
      const yaw = c.yaw.v + m * Math.sin(t * .21) * .02, p = c.pitch.v + m * Math.sin(t * .17 + 1) * .014;
      this._v = { cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(p), sp: Math.sin(p),
        zoom: c.zoom.v * (1 + m * Math.sin(t * .29) * .006),
        ox: c.ox.v * this.w + m * Math.sin(t * .23 + 2) * this.w * .003, oy: c.oy.v * this.h + m * Math.cos(t * .19) * this.h * .004 };
    }
    halo(x, y, r, col, a, aplastar) {
      if (a < .004) return;
      const c = this.cx; c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a);
      const h = r * (aplastar || 1);
      c.drawImage(sprite(col[0], col[1], col[2], 'h'), x - r, y - h, r * 2, h * 2);
      c.globalCompositeOperation = 'source-over';
    }
    punto(q) {
      if (q.a < .01 || q.r < .05) { q.sx = null; return; }
      const s = this.proy(q.x, q.y, q.z), c = this.cx;
      if (!s[2]) { q.sx = null; return; }
      const r = q.r * s[2], cerca = 1 - suave(this.foco * .35, this.foco * .8, s[3]);
      const niebla = s[3] < 0 ? 1 / (1 + Math.pow(-s[3] / (this.foco * .9), 2)) : 1;
      const a = q.a * cerca * niebla;
      if (s[0] < -r * 4 || s[0] > this.w + r * 4 || s[1] < -r * 4 || s[1] > this.h + r * 4 || a < .01) { q.sx = null; return; }
      if (r < 3 && q.g < .2) { // puntos pequeños: se agrupan por color y se pintan de una vez
        const k = (q.c[0] >> 4) << 12 | (q.c[1] >> 4) << 8 | (q.c[2] >> 4) << 4 | Math.min(9, (a * 10) | 0);
        let l = this.lote.get(k);
        if (!l) this.lote.set(k, l = { c: `rgb(${q.c[0] | 0},${q.c[1] | 0},${q.c[2] | 0})`, a: Math.min(1, a), p: [] });
        l.p.push(s[0], s[1], r); q.sx = s[0]; q.sy = s[1]; return;
      }
      if (q.g > .01) this.halo(s[0], s[1], r * 4.4, q.c, q.g * a);
      if (q.sx !== null) { // estela: el obturador deja el rastro del movimiento
        const dx = (s[0] - q.sx) * .7, dy = (s[1] - q.sy) * .7, l = Math.hypot(dx, dy);
        if (l > r * .7 && l < this.w * .5) {
          c.globalAlpha = a * .55; c.strokeStyle = `rgb(${q.c[0] | 0},${q.c[1] | 0},${q.c[2] | 0})`;
          c.lineWidth = r * 1.7; c.lineCap = 'round';
          c.beginPath(); c.moveTo(s[0] - dx, s[1] - dy); c.lineTo(s[0], s[1]); c.stroke();
        }
      }
      c.globalAlpha = a;
      c.drawImage(sprite(q.c[0], q.c[1], q.c[2], 'd'), s[0] - r, s[1] - r, r * 2, r * 2);
      q.sx = s[0]; q.sy = s[1];
    }
    volcar() {
      const c = this.cx;
      for (const l of this.lote.values()) {
        c.globalAlpha = l.a; c.fillStyle = l.c; c.beginPath();
        const p = l.p;
        for (let i = 0; i < p.length; i += 3) { c.moveTo(p[i] + p[i + 2], p[i + 1]); c.arc(p[i], p[i + 1], p[i + 2], 0, TAU); }
        c.fill();
      }
      this.lote.clear(); c.globalAlpha = 1;
    }
    fondo() {
      const c = this.cx, W = this.w, H = this.h;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#120C14'; c.fillRect(0, 0, W, H);
      const g = c.createRadialGradient(this._v.ox, this._v.oy, 0, this._v.ox, this._v.oy, Math.max(W, H) * .72);
      g.addColorStop(0, 'rgba(98,22,62,.46)'); g.addColorStop(.45, 'rgba(58,18,46,.26)'); g.addColorStop(1, 'rgba(18,12,20,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
  }

  /** Reparte exactamente n puntos dentro de un texto, en malla hexagonal. Centrado en 0,0. */
  function texto(cad, n, ancho, altoMax, fuente) {
    const E = 200, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    const F = `800 ${E}px ${fuente}`;
    x.font = F; const m = x.measureText(cad);
    c.width = Math.ceil(m.width) + 20; c.height = E * 1.2;
    x.font = F; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.fillText(cad, 10, E * .95);
    const D = x.getImageData(0, 0, c.width, c.height).data;
    let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) if (D[(j * c.width + i) * 4 + 3] > 128) {
      if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j;
    }
    const malla = (s, dx = 0, dy = 0) => {
      const o = [], h = s * .866; let f = 0;
      for (let j = y0 + s * (.4 - dy); j <= y1; j += h, f++) for (let i = x0 + s * ((f % 2 ? .9 : .4) - dx); i <= x1; i += s)
        if (D[((j | 0) * c.width + (i | 0)) * 4 + 3] > 128) o.push([i, j]);
      return o;
    };
    let a = 1, b = 40; // paso más ancho que aún da n puntos o más
    for (let i = 0; i < 26; i++) { const s = (a + b) / 2; if (malla(s).length >= n) a = s; else b = s; }
    // Mover un poco la malla hasta que sobren los menos posibles, para no dejar huecos.
    let pts = malla(a); const R = azar(5);
    const limpia = o => o.filter(p => p[1] === o[0][1]).length >= 14; // sin puntos sueltos en la cima
    let bien = limpia(pts);
    for (let i = 0; i < 400 && (pts.length > n || !bien); i++) { const o = malla(a * (1 + (i % 8) * .0008), R() * .5, R() * .5); if (o.length >= n && limpia(o) && (!bien || o.length < pts.length)) { pts = o; bien = true; } }
    texto.sobran = pts.length - n;
    while (pts.length > n) pts.splice((R() * pts.length) | 0, 1);
    const esc = Math.min(ancho / (x1 - x0), altoMax / (y1 - y0));
    return { paso: a * esc, alto: (y1 - y0) * esc, pts: pts.map(p => [(p[0] - (x0 + x1) / 2) * esc, (p[1] - (y0 + y1) / 2) * esc]) };
  }

  window.RAC_MOTOR = { Motor, texto, azar, suave, clamp, TAU };
})();
