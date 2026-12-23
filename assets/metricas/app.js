// Clave, carga de datos, pasos, textos y controles.
(function () {
  const $ = id => document.getElementById(id);
  const q = new URLSearchParams(location.search);
  const captura = q.has('captura'), demo = q.has('demo');
  const LLAVE = 'rac-metricas-k';

  /* ---------- Datos inventados para probar sin clave (?demo) ---------- */
  function ejemplo() {
    const dias = Array.from({ length: 24 }, (_, i) => ({ date: `2026-03-${String(i + 1).padStart(2, '0')}`, n: 12 + ((i * 37) % 29) + (i === 15 ? 40 : 0) }));
    const nuevos = dias.reduce((a, d) => a + d.n, 0);
    return { ok: true, updated: '2026-03-25',
      people: { total: 37, contacted: 37, inGroup: 19, pending: 14, members: 0, withOwner: 3,
        byWeek: [{ from: '2026-02-27', to: '2026-03-05', n: 6 }, { from: '2026-03-06', to: '2026-03-12', n: 9 }, { from: '2026-03-13', to: '2026-03-19', n: 15 }, { from: '2026-03-20', to: '2026-03-26', n: 7, open: true }] },
      club: { active: 14, start: 14, goal: 22, periodStart: '2025-07-01', periodEnd: '2026-06-30',
        newMembers: [{ name: 'Persona Uno', role: 'Directora de ejemplo' }, { name: 'Persona Dos', role: 'Director de ejemplo' }, { name: 'Persona Tres', role: 'Secretaría' }] },
      social: { asOf: '2026-03-24', followers: 1680, newFollowers: nuevos, views: 90000, outsideViews: 72000, adViews: 40000, adSpend: 90, days: dias } };
  }

  /* ---------- Entrada ---------- */
  async function pedir(clave) {
    const url = window.RAC_CONFIG && window.RAC_CONFIG.apiUrl;
    if (!url) throw new Error('sin-url');
    const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 20000);
    try {
      const res = await fetch(url, { method: 'POST', signal: corte.signal, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'metrics', k: clave }) });
      return await res.json();
    } finally { clearTimeout(reloj); }
  }
  let ocupado = false, abierta = false;
  async function entrar(clave) {
    if (ocupado || abierta) return; // dos envíos no arrancan dos historias
    ocupado = true;
    try { await cargar(clave); } finally { ocupado = false; }
  }
  async function cargar(clave) {
    const aviso = $('aviso');
    aviso.textContent = 'Cargando…'; $('reintentar').hidden = true;
    try {
      const d = await pedir(clave);
      if (d && d.ok) { try { sessionStorage.setItem(LLAVE, clave); } catch (_) {} aviso.textContent = ''; return abrir(d); }
      if (d && d.error === 'key') { try { sessionStorage.removeItem(LLAVE); } catch (_) {} aviso.textContent = 'Esa clave no es. Pídesela a la directiva.'; return; }
      throw new Error('respuesta');
    } catch (e) {
      aviso.textContent = 'No pude cargar los datos.'; $('reintentar').hidden = false;
    }
  }

  /* ---------- Historia ---------- */
  function abrir(d) {
    abierta = true;
    $('puerta').hidden = true; $('historia').hidden = false; $('pasos').hidden = false;
    const plazo = new Promise(r => setTimeout(r, 3000));
    const fuentes = Promise.all([document.fonts.load('800 200px "Bricolage Grotesque"', '0123456789.'), document.fonts.load('700 40px "Bricolage Grotesque"'), document.fonts.load('600 14px Inter')]);
    return Promise.race([fuentes, plazo]).catch(() => {}).then(() => historia(d));
  }

  function historia(d) {
    const { Motor, suave } = window.RAC_MOTOR;
    const E = window.RAC_ESCENAS(d);
    const m = new Motor($('lienzo'), E.n);
    const st = { paso: -1, t: 0, capa: {}, capaA: { mesa: 0, cal: 0, circulo: 0, puerta: 0, linea: 0, sem: 0, nombres: 0, lazos: 0 },
      luz: 0, luzA: 0, cero: 0, ceroA: 0, giro: 0, w: 0, wA: 0, hechos: {}, anillos: [], ui: {} };
    for (const k in st.capaA) st.capa[k] = 0;
    const TABLERO = E.pasos.length;
    let pintadoTablero = false;

    /* Textos por palabra: se comparan con los que ya están; lo igual se queda. */
    const vivos = new Map();
    const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    function textos(lista) {
      const quiere = new Set(lista.map(x => x.id + '|' + x.clase + '|' + x.html));
      let salio = false;
      for (const [k, el] of vivos) if (!quiere.has(k)) {
        salio = true; vivos.delete(k); el.classList.remove('ve'); el.classList.add('sale'); clearTimeout(el._t); setTimeout(() => el.remove(), 900);
      }
      const dichos = [];
      lista.forEach(x => {
        if (!x.html) return;
        dichos.push(x.html.replace(/\*/g, ''));
        const k = x.id + '|' + x.clase + '|' + x.html;
        if (vivos.has(k)) return;
        const el = document.createElement('p');
        el.className = 'copia ' + x.clase;
        el.innerHTML = esc(x.html).split(' ').map((p, i) => `<span class="pal"><span style="--i:${i}">${p.replace(/\*([^*]+)\*/g, '<b>$1</b>')}</span></span>`).join(' ');
        $('textos').appendChild(el); vivos.set(k, el);
        el.dataset.en = m.t + Math.max(x.t || 0, salio ? .6 : 0);
      });
      $('voz').textContent = dichos.join(' ');
    }

    st.ui.control = v => { if (E.costo) $('inversion').value = Math.round(v / E.costo * 2); };
    $('marcas').querySelectorAll('span').forEach((el, i) => { el.textContent = '$' + window.RAC_DATOS.num(E.costo * i / 2); });
    $('inversion').addEventListener('input', e => { const p = E.pasos[st.paso]; if (p && p.mover) p.mover(E.costo * e.target.value / 2); });
    ['click', 'touchstart', 'touchend'].forEach(ev => $('control').addEventListener(ev, e => e.stopPropagation(), { passive: true }));
    // Las flechas mueven el control; las teclas del pasador (RePág/AvPág) siguen cambiando de escena.
    $('control').addEventListener('keydown', e => { if (e.key !== 'PageDown' && e.key !== 'PageUp') e.stopPropagation(); });
    $('inversion').addEventListener('pointerup', () => $('inversion').blur());
    $('cero').textContent = E.cero();

    function irA(k) {
      if (k < 0 || k > TABLERO || k === st.paso) return;
      const ad = k === st.paso + 1;
      st.paso = k;
      if (porMedir && k !== TABLERO) { porMedir = false; m.medir(); E.medidas(m, st); }
      [...$('pasos').children].forEach((b, i) => { b.classList.toggle('hecho', i <= k); b.toggleAttribute('aria-current', i === k); });
      if (k > 0) $('ayuda').classList.add('fuera');
      const enTablero = k === TABLERO;
      document.documentElement.classList.toggle('en-tablero', enTablero);
      $('tablero').hidden = !enTablero; $('historia').hidden = enTablero; $('pasos').hidden = enTablero;
      if (enTablero) {
        textos([]);
        if (!pintadoTablero) { window.RAC_TABLERO(d, $('tablero'), () => irA(0)); pintadoTablero = true; }
        scrollTo(0, 0);
        return;
      }
      const p = E.pasos[k];
      st.t = 0; st.hechos = {};
      E.reiniciar(ad);
      p.entra(ad);
      textos(p.textos);
      $('control').hidden = !p.control; $('inversion').value = 0;
      $('leyenda').hidden = !p.legend && !/^(Los de afuera|La pauta)$/.test(p.nombre);
    }

    function avanzar(dt) {
      if (st.paso === TABLERO) return;
      const sub = Math.max(1, Math.round(dt * 120)), h = dt / sub, p = E.pasos[st.paso];
      for (let i = 0; i < sub; i++) {
        st.t += h; if (p.tick) p.tick(h); m.paso(h);
        for (const k in st.capa) st.capa[k] += (st.capaA[k] - st.capa[k]) * (1 - Math.exp(-h * (st.capaA[k] ? 1.7 : 5)));
        st.luz += (st.luzA - st.luz) * (1 - Math.exp(-h * 1.6));
        st.cero += (st.ceroA - st.cero) * (1 - Math.exp(-h * (st.ceroA ? 2.6 : 6)));
      }
      st.anillos.forEach(a => { a.t += dt / (a.f > 1 ? 1.1 : 1.5); });
      st.anillos = st.anillos.filter(a => a.t < 1);
      vivos.forEach(el => { if (m.t >= +el.dataset.en) el.classList.add('ve'); });
    }

    function dibujar() {
      if (st.paso === TABLERO) return;
      m.vista(); m.fondo();
      const g = m.cx;
      E.dibujar();
      st.anillos.forEach(a => {
        const e = m.proy(0, 0, 0), k = 1 - Math.pow(1 - a.t, 3);
        g.globalAlpha = (1 - a.t) * (a.f > 1 ? .5 : .28); g.strokeStyle = '#FFD9E8'; g.lineWidth = 1.5 + (1 - a.t) * 1.5;
        g.beginPath(); g.arc(e[0], e[1], Math.min(m.w, m.h) * (.035 + .12 * k * a.f), 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
      });
      if (st.capa.mesa > .01) { // sombra detrás del texto
        const s = g.createLinearGradient(0, 0, 0, m.h * .36), v = st.capa.mesa;
        s.addColorStop(0, `rgba(18,12,20,${.92 * v})`); s.addColorStop(.55, `rgba(18,12,20,${.6 * v})`); s.addColorStop(1, 'rgba(18,12,20,0)');
        g.fillStyle = s; g.fillRect(0, 0, m.w, m.h * .36);
      }
      const gm = E.centroCero(), z = m.proy(0, 0, gm * .16), el = $('cero'), u = st.cero;
      el.style.opacity = suave(0, .6, u);
      el.style.fontSize = gm * .92 + 'px';
      el.style.transform = `translate(${z[0]}px,${z[1]}px) translate(-50%,-56%) scale(${z[2] * (1.5 - .5 * u)})`;
    }

    /* ---------- Controles ---------- */
    const nombres = E.pasos.map(p => p.nombre).concat('Tablero');
    nombres.forEach((nombre, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', nombre); b.title = nombre;
      b.onclick = e => { e.stopPropagation(); irA(i); b.blur(); }; $('pasos').appendChild(b);
    });
    let x0 = null, deslizo = false;
    addEventListener('touchstart', e => { x0 = e.touches[0].clientX; deslizo = false; }, { passive: true });
    addEventListener('touchend', e => { if (st.paso === TABLERO || x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 45) { deslizo = true; irA(st.paso + (dx < 0 ? 1 : -1)); } });
    addEventListener('click', e => { if (st.paso === TABLERO || e.target.closest('button,input,label,a')) return; if (deslizo) { deslizo = false; return; } irA(st.paso + 1); });
    addEventListener('keydown', e => {
      if (st.paso === TABLERO) { if (e.key === 'ArrowLeft' || e.key === 'PageUp') irA(TABLERO - 1); else if (e.key === 'Home') irA(0); return; }
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); irA(st.paso + 1); }
      else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); irA(st.paso - 1); }
      else if (e.key === 'Home') irA(0);
    });
    let porMedir = false;
    const rehacer = () => {
      // En el tablero no se toca nada: al deslizar, el celular cambia la altura.
      if (st.paso === TABLERO) { porMedir = true; return; }
      m.medir(); E.medidas(m, st); const k = st.paso; st.paso = -9; irA(k);
    };
    let rt, tam = innerWidth + 'x' + innerHeight;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (tam === innerWidth + 'x' + innerHeight) return; tam = innerWidth + 'x' + innerHeight; rehacer(); }, 150); });

    E.medidas(m, st);
    irA(0);
    if (captura) { window.prueba = { irA, cuadro(dt) { avanzar(dt); dibujar(); }, st, m, E, total: TABLERO }; return; }
    let ant = performance.now(), medio = 16, lentos = 0;
    (function bucle(t) {
      const ms = t - ant, dt = Math.min(.05, Math.max(.001, ms / 1000)); ant = t;
      // Si el equipo no da, baja la resolución del lienzo (una o dos veces, no más).
      if (ms < 200 && st.paso !== TABLERO) { medio += (ms - medio) * .04; if (medio > 22 && ++lentos > 90 && m.calidad > .6) { m.calidad *= .75; m.medir(); lentos = 0; medio = 16; } }
      avanzar(dt); dibujar(); requestAnimationFrame(bucle);
    })(ant);
  }

  /* ---------- Arranque ---------- */
  $('forma').addEventListener('submit', e => { e.preventDefault(); entrar($('clave').value.trim()); });
  const guardada = () => { try { return sessionStorage.getItem(LLAVE) || ''; } catch (_) { return ''; } };
  $('reintentar').addEventListener('click', () => entrar($('clave').value.trim() || guardada()));
  if (demo) { $('ejemplo').hidden = false; abrir(window.RAC_DEMO_DATOS || ejemplo()); }
  else if (guardada()) entrar(guardada());
})();
