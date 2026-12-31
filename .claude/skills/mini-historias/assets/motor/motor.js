/* motor.js: motor de mini historias verticales (1080x1920).
   Regla de oro: cada cuadro es funcion pura del tiempo. irA(t) dibuja el instante t sin depender
   del cuadro anterior; por eso se puede renderizar en paralelo y siempre sale igual.
   Nada de Math.random, Date.now ni setTimeout en una historia: usar h.azar(). */
(function () {
  'use strict';

  const W = 1080, H = 1920;
  const EN_RENDER = location.hash.startsWith('#render');
  /* Franjas que tapan los botones y textos de las apps: el peor caso de Instagram, TikTok y YouTube a la vez
     (detalle y fecha en references/plataformas.md). Todo texto tiene que quedar adentro. */
  const ZONA = { arriba: 288, abajo: 672, izq: 120, der: 192 };
  const SVGNS = 'http://www.w3.org/2000/svg';

  /* ---------- utilidades ---------- */
  class ErrorHistoria extends Error {}
  const falla = (msg) => { throw new ErrorHistoria(msg); };
  const elegir = (tabla, clave, que) => {
    if (!Object.prototype.hasOwnProperty.call(tabla, clave)) falla(`No existe ${que} "${clave}". Opciones: ${Object.keys(tabla).join(', ')}.`);
    return tabla[clave];
  };
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  /* Si el fondo liso es casi del color del resaltado, la palabra marcada desaparece: se usa el otro acento. */
  const rgbDe = (v) => { const p = crear('i', '', document.body); p.style.color = v; const c = getComputedStyle(p).color; p.remove(); return /^rgb/.test(c) ? c.match(/[\d.]+/g).slice(0, 3).map(Number) : null; };
  const seConfunden = (a, b) => { const x = rgbDe(a), y = rgbDe(b); return !!x && !!y && Math.sqrt(2 * (x[0] - y[0]) ** 2 + 4 * (x[1] - y[1]) ** 2 + 3 * (x[2] - y[2]) ** 2) < 130; };
  const cuidaResaltado = (el, base) => { if (base && el.querySelector('.fuerte') && seConfunden('var(--acento-2)', base)) el.style.setProperty('--acento-2', seConfunden('var(--acento)', base) ? 'var(--papel)' : 'var(--acento)'); };
  const crear = (tag, clase, padre) => {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (padre) padre.appendChild(e);
    return e;
  };
  /* Dos dibujos con el mismo id (un degrade "cielo" en cada escena) se pisan y el segundo sale negro: al repetido se le da un id propio, y a lo que lo usa adentro de ese dibujo tambien. */
  const idsUsados = new Set();
  const idsPropios = (s) => {
    for (const id of new Set([...String(s).matchAll(/\sid=(["'])([^"']+)\1/g)].map((m) => m[2]))) {
      if (!idsUsados.has(id)) { idsUsados.add(id); continue; }
      let otro = id; for (let i = 2; idsUsados.has(otro); i++) otro = `${id}-${i}`;
      idsUsados.add(otro); const e = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      s = s.replace(new RegExp(`(\\sid=["'])${e}(?=["'])`, 'g'), (_, a) => a + otro).replace(new RegExp(`(url\\(["']?#)${e}(?=["']?\\))`, 'g'), (_, a) => a + otro).replace(new RegExp(`(href=["']#)${e}(?=["'])`, 'g'), (_, a) => a + otro);
    }
    return s;
  };
  const crearSvg = (contenido, padre) => {
    const s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('width', '1'); s.setAttribute('height', '1');
    s.innerHTML = idsPropios(contenido || '');
    if (padre) padre.appendChild(s);
    return s;
  };
  const generador = (semilla) => {
    let a = semilla >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const CURVAS = {
    lineal: (p) => p,
    suave: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    entra: (p) => p * p * p,
    sale: (p) => 1 - Math.pow(1 - p, 3),
    golpe: (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
    rebote: (p) => 1 + 2.70158 * Math.pow(p - 1, 3) + 1.70158 * Math.pow(p - 1, 2),
    anticipa: (p) => 2.70158 * p * p * p - 1.70158 * p * p,
    elastico: (p) => (p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
    pelota: (p) => {
      const n = 7.5625, d = 2.75;
      if (p < 1 / d) return n * p * p;
      if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75;
      if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375;
      return n * (p -= 2.625 / d) * p + 0.984375;
    },
  };

  /* ---------- pistas: el valor de una propiedad a lo largo del tiempo ---------- */
  class Pista {
    constructor(base) { this.base = base; this.tramos = []; this.ondas = []; this.lista = true; }
    agrega(t0, t1, b, curva, extra = {}) {
      this.tramos.push({ t0, t1: Math.max(t0, t1), b, curva, rel: extra.rel, desde: extra.desde, orden: this.tramos.length });
      this.lista = false;
    }
    prepara() {
      this.tramos.sort((x, y) => x.t0 - y.t0 || x.orden - y.orden);
      this.tramos.forEach((s, i) => {
        s.a = s.desde !== undefined ? s.desde : this.hasta(s.t0, i);
        s.fin = s.rel ? s.a + s.b : s.b;
      });
      this.lista = true;
    }
    hasta(t, n) {
      let v = this.base;
      for (let i = 0; i < n; i++) {
        const s = this.tramos[i];
        if (s.t0 > t) break;
        v = t >= s.t1 ? s.fin : s.a + (s.fin - s.a) * s.curva((t - s.t0) / (s.t1 - s.t0));
      }
      return v;
    }
    en(t) {
      if (!this.lista) this.prepara();
      let v = this.hasta(t, this.tramos.length);
      for (const f of this.ondas) v += f(t);
      return v;
    }
  }

  /* ---------- nodo: cualquier cosa que se mueve ---------- */
  const PROPS = { x: 0, y: 0, escala: 1, escalaX: 1, escalaY: 1, rot: 0, sesgo: 0, opacidad: 1 };

  class Nodo {
    constructor(escena, el, base = {}) {
      this.escena = escena;
      this.el = el;
      this.ancla = base.ancla || [0, 0];
      this.lejos = base.lejos || 0; // 0 = se mueve con la camara; 1 = fondo lejano que no se mueve
      this.pistas = {};
      for (const k in PROPS) this.pistas[k] = new Pista(base[k] !== undefined ? base[k] : PROPS[k]);
      if (escena) escena.nodos.push(this);
    }
    pista(prop) {
      if (typeof prop === 'string' && prop.startsWith('gira:') && !this.pistas[prop]) this.parte(prop);
      return elegir(this.pistas, prop, 'la propiedad');
    }
    /* una parte del dibujo que gira sola: <g class="pata" data-eje="0,-400">. El eje es el punto que queda quieto. */
    parte(clave) {
      const nombre = clave.slice(5), el = ((this.q && this.q.cuerpo) || this.el).querySelector(`[class~="${CSS.escape(nombre)}"]`);
      if (!el) falla(`No encuentro la parte "${nombre}" en ese dibujo. En el SVG va como <g class="${nombre}" data-eje="x,y">, con el punto fijo en data-eje.`);
      const [x = 0, y = 0] = (el.getAttribute('data-eje') || '0,0').split(/[ ,]+/).map(Number);
      this.pistas[clave] = new Pista(0); (this.partes ||= []).push({ el, x, y, propio: el.getAttribute('transform') || '', pista: this.pistas[clave] });
    }
    gira(nombre, grados, o = {}) { return this.va({ ['gira:' + nombre]: grados }, o); }
    /* donde esta apoyado. Si alguien lo lleva, sigue a la mano; al cambiar de mano va de una a la otra sin saltar. */
    posEn(t) {
      const propio = { x: this.pistas.x.en(t), y: this.pistas.y.en(t), rot: 0 }; if (!this.llevado) return propio;
      const en = (L) => { const m = L.quien.manoEn(L.lado, t), e = this.pistas.escala.en(t) * this.pistas.escalaY.en(t), [dx, dy] = L.toma(), r = (L.rot * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return { x: m.x + (dx * c - dy * s) * e, y: m.y + (dx * s + dy * c) * e, rot: L.rot }; };
      const i = this.llevado.findLastIndex((L) => t >= L.t0 - 1e-6); if (i < 0) return propio;
      const L = this.llevado[i], ya = L.t0 <= this.escena.inicio + 0.02 || this.pistas.opacidad.en(L.t0 - 0.02) < 0.05, va = ya ? 1 : CURVAS.suave(limitar((t - L.t0) / 0.22, 0, 1)); if (t >= L.t1) return propio; // si la escena empieza con la cosa en la mano, no viaja
      const a = en(L); if (va >= 1) return a;
      const previo = this.llevado[i - 1], b = previo && previo.t1 >= L.t0 - 1e-6 ? en(previo) : { ...propio, x: this.pistas.x.en(L.t0), y: this.pistas.y.en(L.t0) };
      return { x: b.x + (a.x - b.x) * va, y: b.y + (a.y - b.y) * va, rot: b.rot + (a.rot - b.rot) * va };
    }
    valor(prop, t) { return this.pista(prop).en(t === undefined ? this.escena.cursor : t); }

    /* va({x: 300, rot: '+=20'}, {en, dura, curva, espera}) */
    va(props, o = {}) {
      const t0 = this.escena.tiempo(o.en);
      const dura = o.dura === undefined ? 0.5 : o.dura;
      const curva = elegir(CURVAS, o.curva || 'suave', 'la curva');
      for (const [k, v] of Object.entries(props)) {
        const rel = typeof v === 'string' && /^[+-]=/.test(v);
        const b = rel ? parseFloat(v[0] + v.slice(2)) : Number(v);
        if (Number.isNaN(b)) falla(`El valor de "${k}" tiene que ser un numero o algo como "+=40"; llego "${v}".`);
        this.pista(k).agrega(t0, t0 + dura, b, curva, { rel, desde: o.desde && o.desde[k] });
      }
      this.escena.ocupa(t0 + dura, o);
      return this;
    }
    pon(props, o = {}) { return this.va(props, { ...o, dura: 0 }); }
    /* las lineas del dibujo aparecen como si alguien las trazara: una flecha, un circulo, una firma. parte: solo las de esa clase */
    traza(o = {}) {
      const t0 = this.escena.tiempo(o.en), dura = o.dura === undefined ? 0.8 : o.dura, curva = elegir(CURVAS, o.curva || 'suave', 'la curva'), raiz = (this.q && this.q.cuerpo) || this.el, donde = o.parte ? raiz.querySelectorAll(`[class~="${CSS.escape(o.parte)}"]`) : [raiz];
      const lineas = [...donde].flatMap((x) => (x.matches('path,line,polyline,circle,ellipse,rect,polygon') ? [x] : [...x.querySelectorAll('path,line,polyline,circle,ellipse,rect,polygon')])).filter((x) => getComputedStyle(x).stroke !== 'none');
      if (!lineas.length) falla(o.parte ? `traza: no encuentro lineas en la parte "${o.parte}". En el SVG van con class="${o.parte}" y con stroke.` : 'traza: ese dibujo no tiene lineas (stroke) para trazar.');
      const largos = lineas.map((x) => x.getTotalLength()), suma = largos.reduce((a, b) => a + b, 0) || 1; let va = 0;
      const tramos = lineas.map((x, i) => { const de = va / suma; va += largos[i]; return { x, l: largos[i], de, a: va / suma, punta: getComputedStyle(x).strokeLinecap }; });
      this.escena.cuadros.push((t) => { const p = curva(dura ? limitar((t - t0) / dura, 0, 1) : t < t0 ? 0 : 1); for (const { x, l, de, a, punta } of tramos) { const k = limitar((p - de) / Math.max(1e-6, a - de), 0, 1); x.style.strokeDasharray = k >= 1 ? '' : `${(l * k).toFixed(1)} ${(l + 40).toFixed(0)}`; x.style.strokeLinecap = k > 0 ? punta : 'butt'; x.style.strokeOpacity = k > 0 ? '' : 0; } });
      this.escena.ocupa(t0 + dura, o); return this;
    }
    /* movimiento continuo: suma('rot', t => t * 7) */
    suma(prop, fn) { this.pista(prop).ondas.push(fn); return this; }

    aparece(tipo = 'pop', o = {}) {
      const t0 = this.escena.tiempo(o.en);
      const op = this.pistas.opacidad;
      const final = op.base === 0 ? 1 : op.base;
      op.base = 0;
      const local = { ...o, en: t0 - this.escena.inicio };
      const v = (k) => this.pistas[k].en(t0);
      const viene = (props, desde, dura, curva) => {
        op.agrega(t0, t0, final, CURVAS.lineal);
        this.va(props, { ...local, dura: o.dura || dura, curva: o.curva || curva, desde });
      };
      switch (tipo) {
        case 'pop': viene({ escala: v('escala') }, { escala: 0 }, 0.42, 'rebote'); break;
        case 'golpe': viene({ escala: v('escala') }, { escala: v('escala') * 1.9 }, 0.22, 'golpe'); break;
        case 'abajo': viene({ y: v('y') }, { y: v('y') + 1100 }, 0.55, 'rebote'); break;
        case 'arriba': viene({ y: v('y') }, { y: v('y') - 1500 }, 0.6, 'sale'); break;
        case 'cae': viene({ y: v('y') }, { y: v('y') - 1500 }, 0.75, 'pelota'); break;
        case 'izquierda': viene({ x: v('x') }, { x: v('x') - 1200 }, 0.55, 'sale'); break;
        case 'derecha': viene({ x: v('x') }, { x: v('x') + 1200 }, 0.55, 'sale'); break;
        case 'crece': viene({ escalaY: v('escalaY') }, { escalaY: 0 }, 0.45, 'rebote'); break;
        case 'funde': op.agrega(t0, t0 + (o.dura || 0.4), final, CURVAS.suave, { desde: 0 }); this.escena.ocupa(t0 + (o.dura || 0.4), o); break;
        case 'nada': op.agrega(t0, t0, final, CURVAS.lineal); break;
        default: falla(`No existe la entrada "${tipo}". Opciones: pop, golpe, abajo, arriba, cae, izquierda, derecha, crece, funde, nada.`);
      }
      return this;
    }
    seVa(tipo = 'pop', o = {}) {
      const t0 = this.escena.tiempo(o.en);
      const local = { ...o, en: t0 - this.escena.inicio };
      const va = (props, dura, curva) => {
        const d = o.dura || dura;
        this.va(props, { ...local, dura: d, curva: o.curva || curva });
        this.pistas.opacidad.agrega(t0 + d, t0 + d, 0, CURVAS.lineal);
      };
      switch (tipo) {
        case 'pop': va({ escala: 0 }, 0.26, 'anticipa'); break;
        case 'abajo': va({ y: '+=1300' }, 0.5, 'entra'); break;
        case 'arriba': va({ y: '-=1700' }, 0.5, 'entra'); break;
        case 'izquierda': va({ x: '-=1300' }, 0.5, 'entra'); break;
        case 'derecha': va({ x: '+=1300' }, 0.5, 'entra'); break;
        case 'funde': this.va({ opacidad: 0 }, { ...local, dura: o.dura || 0.3 }); break;
        case 'nada': this.va({ opacidad: 0 }, { ...local, dura: 0.01 }); break;
        default: falla(`No existe la salida "${tipo}". Opciones: pop, abajo, arriba, izquierda, derecha, funde, nada.`);
      }
      return this;
    }
    salta(o = {}) {
      const t0 = this.escena.tiempo(o.en), alto = o.alto || 90, d = o.dura || 0.46, veces = o.veces || 1;
      for (let i = 0; i < veces; i++) {
        const a = t0 + i * (d + 0.1) - this.escena.inicio;
        this.va({ escalaY: 0.86, escalaX: 1.1 }, { en: a, dura: 0.09, curva: 'sale' });
        this.va({ y: `-=${alto}` }, { en: a + 0.09, dura: d * 0.42, curva: 'sale' });
        this.va({ escalaY: 1.1, escalaX: 0.93 }, { en: a + 0.09, dura: d * 0.3, curva: 'sale' });
        this.va({ y: `+=${alto}` }, { en: a + 0.09 + d * 0.42, dura: d * 0.36, curva: 'entra' });
        this.va({ escalaY: 0.88, escalaX: 1.09 }, { en: a + 0.09 + d * 0.78, dura: 0.07, curva: 'sale' });
        this.va({ escalaY: 1, escalaX: 1 }, { en: a + 0.16 + d * 0.78, dura: 0.2, curva: 'rebote' });
      }
      if (o.sonido !== false) this.escena.efecto('boing', t0 + 0.08, 0.35);
      return this;
    }
    late(o = {}) {
      const en = this.escena.tiempo(o.en) - this.escena.inicio, f = o.fuerza || 0.14, d = o.dura || 0.34;
      this.va({ escalaX: 1 + f, escalaY: 1 + f }, { en, dura: d * 0.35, curva: 'sale' });
      this.va({ escalaX: 1, escalaY: 1 }, { en: en + d * 0.35, dura: d * 0.65, curva: 'rebote' });
      return this;
    }
    tiembla(o = {}) {
      const t0 = this.escena.tiempo(o.en), d = o.dura || 0.5, f = o.fuerza || 9;
      const fuerza = o.parejo ? (r) => Math.min(1, r / 0.05, (d - r) / 0.12) : (r) => Math.sin(Math.PI * (r / d)); // parejo: como un motor
      const onda = (vel, fase) => (t) => (t < t0 || t > t0 + d ? 0 : Math.sin((t - t0) * vel + fase) * f * fuerza(t - t0));
      this.pistas.x.ondas.push(onda(67, 0));
      this.pistas.rot.ondas.push((t) => onda(53, 1)(t) * 0.18);
      this.escena.ocupa(t0 + d, o);
      return this;
    }
    flota(o = {}) {
      const a = o.amplitud || 12, per = o.periodo || 3, fase = o.fase === undefined ? this.escena.H.azar() * 6.28 : o.fase;
      this.pistas.y.ondas.push((t) => Math.sin((t / per) * 6.283 + fase) * a);
      if (o.giro) this.pistas.rot.ondas.push((t) => Math.sin((t / per) * 6.283 + fase + 1) * o.giro);
      return this;
    }
    /* Salta y se hamaca con la musica: pisa en cada tiempo. El que sigue va para el otro lado. */
    baila(o = {}) {
      const e = this.escena, t0 = e.tiempo(o.en), hasta = o.dura ? t0 + o.dura : Infinity, f = o.fuerza || 1, lado = o.lado || (e.ultimoLado = -(e.ultimoLado || -1));
      const con = (fn) => (t) => { const k = limitar((t - t0) / 0.2, 0, 1) * limitar((hasta - t) / 0.2, 0, 1); return k ? k * f * fn(Math.sin(e.H.pulso(t) * Math.PI)) : 0; };
      this.suma('y', con((s) => -Math.abs(s) * 40)).suma('rot', con((s) => s * 5 * lado)).suma('escalaY', con((s) => -0.07 * (1 - Math.abs(s)) ** 3)).suma('escalaX', con((s) => 0.05 * (1 - Math.abs(s)) ** 3));
      if (o.dura) e.ocupa(hasta, o);
      return this;
    }
    detras() { this.el.style.zIndex = 5; return this; }
    adelante(n = 40) { this.el.style.zIndex = n; return this; }

    aplica(t) {
      const p = this.pistas;
      const o = this.vive && (t < this.vive[0] - 1e-6 || t >= this.vive[1] - 1e-6) ? 0 : limitar(p.opacidad.en(t), 0, 1);
      const st = this.el.style;
      if (o <= 0.001) { if (st.visibility !== 'hidden') st.visibility = 'hidden'; return false; }
      if (st.visibility === 'hidden') st.visibility = '';
      st.opacity = o >= 0.999 ? '' : o.toFixed(3);
      const lugar = this.posEn(t); let { x, y } = lugar;
      if (this.lejos && this.escena) {
        x += (this.escena.camara.pistas.x.en(t) - W / 2) * this.lejos;
        y += (this.escena.camara.pistas.y.en(t) - H / 2) * this.lejos;
      }
      const e = p.escala.en(t), rot = p.rot.en(t) + lugar.rot, ses = p.sesgo.en(t);
      st.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)` + (rot ? ` rotate(${rot.toFixed(3)}deg)` : '') + (ses ? ` skewX(${ses.toFixed(3)}deg)` : '')
        + ` scale(${(e * p.escalaX.en(t)).toFixed(4)},${(e * p.escalaY.en(t)).toFixed(4)})`
        + (this.ancla[0] || this.ancla[1] ? ` translate(${-this.ancla[0]}px,${-this.ancla[1]}px)` : '');
      if (this.partes) for (const q of this.partes) q.el.setAttribute('transform', `rotate(${q.pista.en(t).toFixed(2)} ${q.x} ${q.y}) ${q.propio}`.trim());
      return true;
    }
  }

  /* ---------- texto ---------- */
  function ponerPalabras(el, texto) {
    const spans = [];
    let fuerte = false;
    String(texto).split(/\n/).forEach((linea, iL) => {
      if (iL) el.appendChild(document.createElement('br'));
      linea.replace(/(\d) (?=\d)/g, '$1\u00a0').split(/[^\S\u00a0]+/).filter(Boolean).forEach((bruta, i) => { // un telefono no se parte en dos renglones
        if (i) el.appendChild(document.createTextNode(' '));
        const s = crear('span', 'pal', el);
        // *palabra* o *varias palabras* se destacan
        let limpia = '';
        let marca = fuerte;
        for (const c of bruta) { if (c === '*') { fuerte = !fuerte; if (fuerte) marca = true; } else limpia += c; }
        if (marca) s.classList.add('fuerte');
        s.textContent = limpia;
        spans.push(s);
      });
    });
    return spans;
  }
  function ajustarLetra(el, { ancho, alto, max, min, junto }) {
    el.style.maxWidth = ancho + 'px';
    const busca = () => {
      let lo = min, hi = max, mejor = 0;
      for (let i = 0; i < 11; i++) {
        const m = (lo + hi) / 2;
        el.style.fontSize = m + 'px';
        if (el.scrollWidth <= Math.max(el.clientWidth, 1) + 1 && el.offsetWidth <= ancho + 1 && el.offsetHeight <= alto) { mejor = m; lo = m; } else hi = m;
      }
      return mejor;
    };
    let mejor = busca() || min;
    if (junto || el.querySelector('br')) { // los renglones los corto quien escribio: no agregar otros, salvo que la letra quede muy chica
      el.style.whiteSpace = 'nowrap'; const fijo = busca();
      if (fijo >= mejor * 0.6) mejor = fijo; else el.style.whiteSpace = '';
    }
    el.style.fontSize = Math.floor(mejor) + 'px';
    encoger(el);
    return Math.floor(mejor);
  }
  /* Con lineas parejas (text-wrap: balance) el bloque queda del ancho maximo aunque el texto ocupe menos: lo ajusta al renglon mas largo. */
  function encoger(el) {
    let a = Infinity, b = -Infinity;
    for (const s of el.querySelectorAll('.pal')) { const r = s.getBoundingClientRect(); a = Math.min(a, r.left); b = Math.max(b, r.right); }
    const alto = el.offsetHeight, cs = getComputedStyle(el), borde = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'].reduce((n, k) => n + parseFloat(cs[k]), 0);
    if (!(b > a) || b - a + borde + 3 >= el.offsetWidth) return;
    el.style.width = Math.ceil(b - a + borde + 3) + 'px';
    if (el.offsetHeight !== alto) el.style.width = '';
  }
  const textoPlano = (t) => String(t).replace(/\*/g, '').replace(/\s+/g, ' ').trim();

  /* Cuanto bajar un texto para que la tinta quede al medio: el renglon deja mas aire abajo que arriba, sobre todo en mayuscula. */
  const lapiz = document.createElement('canvas').getContext('2d');
  function centraTinta(el) {
    const s = getComputedStyle(el), letra = parseFloat(s.fontSize), alto = parseFloat(s.lineHeight) || letra * 1.1;
    lapiz.font = `${s.fontWeight} ${letra}px ${s.fontFamily}`;
    const m = lapiz.measureText('H'), base = (alto + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2, cuelga = s.textTransform === 'uppercase' ? 0 : lapiz.measureText('p').actualBoundingBoxDescent * 0.45;
    return (alto - base - cuelga - (base - m.actualBoundingBoxAscent)) / 2;
  }

  /* ---------- globos de dialogo ---------- */
  /* el mismo globo dibujado a pulso: cada esquina con su radio y los bordes apenas inflados. az: ocho numeros de 0 a 1, fijos por globo */
  function globoDeMano(x, y, w, h, r, px, py, az) {
    const abajo = py >= y + h, arriba = py <= y, der = !abajo && !arriba && px > x + w, izq = !abajo && !arriba && px < x, b = abajo || arriba ? 30 : Math.min(26, h / 4);
    const R = [0, 1, 2, 3].map((i) => Math.min(r * (0.8 + az[i] * 0.75), h * 0.4 - (der || izq ? b * 0.6 : 0), w / 2 - 4)), pan = [4, 5, 6, 7].map((i) => 5 + az[i] * 9), n = (v) => v.toFixed(1);
    // puntas de cada lado, en el sentido del reloj, y para donde es "afuera"
    const L = [[x + R[0], y, x + w - R[1], y, 0, -1, arriba], [x + w, y + R[1], x + w, y + h - R[2], 1, 0, der], [x + w - R[2], y + h, x + R[3], y + h, 0, 1, abajo], [x, y + h - R[3], x, y + R[0], -1, 0, izq]];
    const esquina = [[x + w, y], [x + w, y + h], [x, y + h], [x, y]];
    let d = `M${n(L[0][0])},${n(y)}`;
    L.forEach(([ax, ay, bx, by, fx, fy, pico], i) => {
      const p = pan[i] * Math.min(1, Math.hypot(bx - ax, by - ay) / 220); // cuanto se infla ese lado: los cortos, casi nada, o hacen punta
      if (!pico) d += `Q${n((ax + bx) / 2 + fx * p)},${n((ay + by) / 2 + fy * p)} ${n(bx)},${n(by)}`;
      else {
        const largo = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / largo, uy = (by - ay) / largo, m = limitar((px - ax) * ux + (py - ay) * uy, b + 4, Math.max(b + 4, largo - b - 4));
        const e1 = [ax + ux * (m - b), ay + uy * (m - b)], e2 = [ax + ux * (m + b), ay + uy * (m + b)];
        d += `Q${n((ax + e1[0]) / 2 + fx * p * 0.6)},${n((ay + e1[1]) / 2 + fy * p * 0.6)} ${n(e1[0])},${n(e1[1])}Q${n((e1[0] + px) / 2 + ux * 7)},${n((e1[1] + py) / 2 + uy * 7)} ${n(px)},${n(py)}Q${n((e2[0] + px) / 2 + ux * 7)},${n((e2[1] + py) / 2 + uy * 7)} ${n(e2[0])},${n(e2[1])}Q${n((e2[0] + bx) / 2 + fx * p * 0.6)},${n((e2[1] + by) / 2 + fy * p * 0.6)} ${n(bx)},${n(by)}`;
      }
      const s = L[(i + 1) % 4]; d += `Q${n(esquina[i][0])},${n(esquina[i][1])} ${n(s[0])},${n(s[1])}`;
    });
    return d + 'Z';
  }
  function trazoGlobo(x, y, w, h, r, px, py, az) {
    r = Math.min(r, h / 2, w / 2);
    if (az) return globoDeMano(x, y, w, h, r, px, py, az);
    const abajo = py >= y + h, arriba = py <= y, b = abajo || arriba ? 30 : Math.min(26, h / 4); // medio ancho de la base del pico
    if (!abajo && !arriba) r = Math.min(r, h / 2 - b);
    const cx = limitar(px, x + r + b, x + w - r - b);
    const cy = limitar(py, y + r + b, y + h - r - b);
    let d = `M${x + r},${y}`;
    if (arriba) d += `L${cx - b},${y}Q${(cx + px) / 2 - 6},${(y + py) / 2} ${px},${py}Q${(cx + px) / 2 + 12},${(y + py) / 2} ${cx + b},${y}`;
    d += `L${x + w - r},${y}Q${x + w},${y} ${x + w},${y + r}`;
    if (!abajo && !arriba && px > x + w) d += `L${x + w},${cy - b}Q${(x + w + px) / 2},${(cy + py) / 2 - 6} ${px},${py}Q${(x + w + px) / 2},${(cy + py) / 2 + 12} ${x + w},${cy + b}`;
    d += `L${x + w},${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}`;
    if (abajo) d += `L${cx + b},${y + h}Q${(cx + px) / 2 + 12},${(y + h + py) / 2} ${px},${py}Q${(cx + px) / 2 - 6},${(y + h + py) / 2} ${cx - b},${y + h}`;
    d += `L${x + r},${y + h}Q${x},${y + h} ${x},${y + h - r}`;
    if (!abajo && !arriba && px < x) d += `L${x},${cy + b}Q${(x + px) / 2},${(cy + py) / 2 + 12} ${px},${py}Q${(x + px) / 2},${(cy + py) / 2 - 6} ${x},${cy - b}`;
    return d + `L${x},${y + r}Q${x},${y} ${x + r},${y}Z`;
  }
  function trazoGrito(x, y, w, h, azar) {
    const cx = x + w / 2, cy = y + h / 2, n = 26, pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * Math.PI * 2;
      const k = i % 2 ? 1 : 1.13 + azar() * 0.14;
      const c = Math.cos(a), s = Math.sin(a), e = 0.62; // superelipse: abraza el texto mejor que un ovalo
      pts.push(`${(cx + Math.sign(c) * Math.pow(Math.abs(c), e) * (w / 2) * k).toFixed(1)},${(cy + Math.sign(s) * Math.pow(Math.abs(s), e) * (h / 2) * (k + (i % 2 ? 0 : 0.12))).toFixed(1)}`);
    }
    return 'M' + pts.join('L') + 'Z';
  }

  /* ---------- que opciones entiende cada cosa ----------
     Una opcion mal escrita no rompe nada, pero tampoco hace nada: queda anotada y cuadros.mjs la muestra. */
  const VA = 'en dura curva espera desde', LUGAR = 'x y escala escalaX escalaY rot sesgo opacidad ancla lejos capa', FOTO = LUGAR + ' ancho alto fija ajuste encuadre radio marco', DEC = 'momento colores guarda en';
  const OPCIONES = {
    historia: 'titulo semilla fps musica volumenMusica efectos grano trazo narrador portada paleta mayusculas maximo', portada: 'escena en titulo y alto', escena: 'musica entra dura cola colorTransicion x y',
    personaje: 'cuerpo color color2 textura rotulo nombreVisible accesorios colorAccesorio voz brazos colorBrazo colorCeja ojos cara bochas colorVaso logo colorCuchara contenido aguja pierna conCara piel pelo colorPelo barba ropa delantal colorDelantal piernas espaldas pantalon colorZapato pega dibujo alto ancho eje hombros imagen boca papelito',
    pone: LUGAR + ' siente mira pose entra en cara brazos piernas espaldas sombra quieto silueta', sostiene: 'en mano dx dy rot adelante', suelta: 'en', dice: 'en siente mira pose lugar grita susurra dura pausa queda espera letra ancho color indicacion voz globo rapido volumen suena',
    cartel: 'en estilo lugar x y rot ancho alto letra color capa enMundo dura entra sale paso queda espera rapido sonido', ruido: 'en x y alto ancho rot color capa enMundo dura crece fuerza sonido volumen tono firme espera de veces textura color2', comentario: 'en titulo x y ancho paso dura espera',
    apaga: 'en dura cuanto color foco ancho redondo salvo capa sonido', prende: 'en dura sonido',
    narra: 'en y letra maximo pausa espera voz indicacion suena', firma: 'en y texto dato nombre logo alto letra dura actor comentario', letrero: 'x y momento', particulas: 'en x y dura cantidad colores alto ancho capa enMundo',
    cola: 'de a grande chico espaldas nenes ropa semilla capa siente brillo', cerca: 'lado asoma escala desenfoque capa semilla momento colores productos', reloj: 'x y alto color capa hasta en dura espera sonido momento colores', fondo: LUGAR + ' fija', svg: LUGAR + ' fija', html: LUGAR + ' fija ancho clase', foto: FOTO, clip: FOTO + ' en desde hasta velocidad volumen espera',
    musica: 'en volumen', silencio: 'en', sonido: 'en volumen tono', ambiente: 'en dura volumen tono sigue',
    acerca: VA + ' zoom dx dy', corteA: 'en zoom dx dy', encuadra: VA + ' cabeza aire zoom', aleja: VA, sacude: 'en dura fuerza',
    va: VA, gira: VA, pon: 'en espera', aparece: 'en dura curva', seVa: 'en dura curva', salta: 'en alto dura veces sonido', late: 'en dura fuerza', tiembla: 'en dura fuerza parejo', flota: 'amplitud periodo fase giro', baila: 'en dura fuerza lado espera', traza: 'en dura curva parte espera',
    siente: VA + ' cuerpo', mira: VA, pose: VA, sePone: VA + ' cuanto sube', derrite: VA, asiente: 'en', niega: 'en', suspira: 'en',
    vitrina: DEC + ' pizarra gustos rotulo rotuloX rotuloY', mostrador: DEC + ' pizarra lineas productos caja total estantes tenue rotulo rotuloX rotuloY', salon: DEC + ' rotulo rotuloX rotuloY afiche aficheX aficheY ventana puerta estantes productos tenue', persiana: DEC + ' bajada semilla', fachada: DEC + ' rotulo toldo frente colorCartel logo cartelY vasos arbol arbolX astroX astroY', ventanal: DEC + ' rotulo logo cartelY vasos arbol arbolX astroX astroY',
    living: DEC + ' sillon', calle: DEC + ' semilla astroX astroY', cocina: DEC, rayos: 'color color2 cantidad velocidad x y momento en', lunares: 'color color2 momento en', guarda: 'dibujo color color2', colores: 'pared zocalo piso mueble luz acero marquesina pizarra cielo vidrio astro neon',
  };
  OPCIONES.piensa = OPCIONES.dice;
  const distancia = (a, b) => { let f = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const g = [i]; for (let j = 1; j <= b.length; j++) g[j] = Math.min(f[j] + 1, g[j - 1] + 1, f[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); f = g; } return f[b.length]; };
  const revisa = (H, que, o, donde = que) => {
    if (o === undefined || o === null) return;
    if (typeof o !== 'object') return H.avisa(`${donde}() lleva las opciones entre llaves, como { ${OPCIONES[que].split(' ')[0]}: ... }; llego "${o}" y se ignora.`);
    const hay = OPCIONES[que].split(' ');
    for (const k of Object.keys(o)) if (!hay.includes(k)) {
      const [cerca, d] = hay.map((x) => [x, distancia(k.toLowerCase(), x.toLowerCase())]).sort((a, b) => a[1] - b[1])[0];
      H.avisa(`${donde}: la opcion "${k}" no existe y se ignora. ${d <= 2 ? `¿Sera "${cerca}"?` : `Hay: ${hay.join(', ')}.`}`);
    }
  };
  /* Mira solo las llamadas que hace la historia, no las que el motor se hace a si mismo. */
  let hondo = 0;
  const vigilar = () => {
    if (vigilar.listo) return; vigilar.listo = true;
    const pon = (clase, metodos, pos, H) => metodos.split(' ').forEach((m) => {
      const f = clase.prototype[m]; if (!f) return;
      clase.prototype[m] = function (...a) {
        if (!hondo) { const h = H(this); if (h) { h.donde = this.nombre && this.H ? this.nombre : (this.escena || {}).nombre; if (m === 'decorado') { if (OPCIONES[a[0]] && a[1]) { revisa(h, a[0], a[1], `decorado '${a[0]}'`); revisa(h, 'colores', a[1].colores, 'colores del decorado'); revisa(h, 'guarda', a[1].guarda, 'guarda del decorado'); } } else revisa(h, m, a[pos]); } }
        hondo++; try { return f.apply(this, a); } finally { hondo--; }
      };
    });
    const A = window.Personajes && window.Personajes.Actor, deNodo = (n) => n.escena && n.escena.H, deEscena = (e) => e.H;
    pon(Escena, 'cola cerca reloj fondo svg html foto clip decorado pone acerca corteA encuadra ruido cartel narra particulas musica sonido ambiente comentario', 1, deEscena); pon(Escena, 'aleja sacude firma silencio apaga prende', 0, deEscena);
    pon(Nodo, 'va pon aparece seVa', 1, deNodo); pon(Nodo, 'salta late tiembla flota traza baila', 0, deNodo); pon(Nodo, 'gira', 2, deNodo);
    if (A) { pon(A, 'siente mira pose sePone derrite dice piensa sostiene suelta', 1, deNodo); pon(A, 'asiente niega suspira', 0, deNodo); }
  };

  let serieRuido = 0;
  const salvoMal = (s) => [s].flat(3).some((x) => x && !x.el);
  /* ancho de un ruido con letra de 1 px de alto */
  const anchoRuido = (texto) => { const g = document.createElement('canvas').getContext('2d'); g.font = '100px Chango'; return [...String(texto)].reduce((a, c) => a + (c === ' ' ? 0.34 : (g.measureText(c).width / 100) * 0.93), 0); };

  /* ---------- escena ---------- */
  class Escena {
    constructor(Hh, nombre, o, inicio) {
      this.H = Hh; this.nombre = nombre; this.o = o; this.inicio = inicio;
      this.cursor = inicio; this.finMin = inicio + 0.2; this.fin = Infinity;
      this.nodos = []; this.cuadros = []; this.cajas = [];
      this.el = crear('section', 'escena', Hh.escenario);
      this.el.dataset.nombre = nombre; this.el.dataset.inicio = inicio;
      this.el.style.display = 'block'; // visible mientras se arma, para poder medir textos
      this.lienzo = crear('div', 'lienzo', this.el); // un poco mas grande que la pantalla: el trazo de mano corre los bordes
      this.mundo = crear('div', 'mundo', this.lienzo);
      this.pantalla = crear('div', 'pantalla', this.el);
      this.camara = new Nodo(null, this.mundo, { x: W / 2, y: H / 2 });
      this.camara.escena = this;
      this.camara.pistas.zoom = new Pista(1);
      const ponCamara = this.camara.pon; this.camara.pon = (v, o = {}) => { this.cortaGlobos(this.tiempo(o.en)); return ponCamara.call(this.camara, v, o); }; // tambien es un corte
      this.visible = true;
    }
    /* en: undefined = ahora (cursor); numero = segundos desde el inicio de la escena; '+0.3' = cursor mas 0,3 */
    tiempo(en) {
      if (en === undefined || en === null) return this.cursor;
      if (typeof en === 'string') {
        const n = parseFloat(en);
        if (Number.isNaN(n)) falla(`"en" tiene que ser un numero (segundos desde el inicio de la escena) o un texto como "+0.3"; llego "${en}".`);
        return Math.max(this.inicio, this.cursor + n);
      }
      if (en < -0.001 && !this.negativo && (this.negativo = true)) this.H.avisa(`"en: ${en.toFixed(2)}" es negativo y eso pasa antes de que empiece la escena. Los numeros cuentan desde el inicio de la escena (e.ahora tambien); para ir hacia atras desde ahora va entre comillas: '-0.3'.`);
      return this.inicio + en;
    }
    ocupa(fin, o = {}) {
      this.finMin = Math.max(this.finMin, Math.min(fin, this.cursor + 30));
      if (o.espera) this.cursor = Math.max(this.cursor, fin);
      return this;
    }
    luego(seg) { this.cursor += seg; this.finMin = Math.max(this.finMin, this.cursor); return this; }
    desde(seg) { this.cursor = this.inicio + seg; return this; }
    get ahora() { return this.cursor - this.inicio; }

    /* --- cosas que se ponen en escena --- */
    fondo(que, o = {}) {
      if (typeof que === 'string' && que.trim().startsWith('<')) return this.svg(que, { capa: 0, ...o });
      this.el.style.background = que; this.colorBase = que; this.ponLugar(`fondo ${que}`, this.inicio);
      return this;
    }
    svg(contenido, o = {}) {
      const el = crearSvg(contenido, o.fija ? this.pantalla : this.mundo);
      el.style.zIndex = o.capa === undefined ? 10 : o.capa;
      return new Nodo(this, el, o);
    }
    html(contenido, o = {}) {
      const el = crear('div', o.clase || '', o.fija ? this.pantalla : this.mundo);
      el.innerHTML = idsPropios(contenido);
      el.style.zIndex = o.capa === undefined ? 10 : o.capa;
      if (o.ancho) el.style.width = o.ancho + 'px';
      return new Nodo(this, el, { ...o, ancla: o.ancla || [el.offsetWidth / 2, el.offsetHeight / 2] });
    }
    foto(archivo, o = {}) {
      const ancho = o.ancho || W, alto = o.alto || (o.ancho ? null : H);
      const el = crear('div', 'foto', o.fija ? this.pantalla : this.mundo);
      const img = crear('img', '', el);
      img.src = archivo;
      Object.assign(img.style, { display: 'block', width: '100%', height: alto ? '100%' : 'auto', objectFit: o.ajuste || 'cover', objectPosition: typeof o.encuadre === 'number' ? `${o.encuadre}% 50%` : o.encuadre || '50% 50%' });
      Object.assign(el.style, { width: ancho + 'px', height: alto ? alto + 'px' : 'auto', overflow: 'hidden', borderRadius: (o.radio || 0) + 'px', zIndex: o.capa === undefined ? (o.ancho ? 10 : 1) : o.capa });
      if (o.marco) el.style.border = `${o.marco}px solid var(--papel)`;
      const n = new Nodo(this, el, { x: W / 2, y: H / 2, ...o, ancla: [ancho / 2, (alto || 0) / 2] });
      this.H.cargas.push(img.decode().then(() => { if (!alto) n.ancla[1] = el.offsetHeight / 2 || (ancho * img.naturalHeight) / img.naturalWidth / 2; }, () => falla(`No pude abrir la imagen "${archivo}". Revisa que exista dentro de la carpeta de la historia.`)));
      return n;
    }
    /* Fragmento de video filmado. Antes hay que pasarlo por scripts/clips.mjs, que lo parte en cuadros. */
    clip(nombre, o = {}) {
      const datos = (window.CLIPS || {})[nombre];
      if (!datos) falla(`No encuentro el clip "${nombre}". Preparalo con: node scripts/clips.mjs <carpeta de la historia> <video>. Clips listos: ${Object.keys(window.CLIPS || {}).join(', ') || 'ninguno'}.`);
      const desde = o.desde || 0, hasta = Math.min(o.hasta || datos.dura, datos.dura), vel = o.velocidad || 1;
      const t0 = this.tiempo(o.en), dura = (hasta - desde) / vel;
      const nodo = this.foto(`clips/${nombre}/00001.jpg`, o);
      const img = nodo.el.querySelector('img');
      let actual = 1;
      this.cuadros.push((t, esperas) => {
        const s = desde + limitar(t - t0, 0, dura - 1 / datos.fps) * vel;
        const n = limitar(Math.floor(s * datos.fps) + 1, 1, datos.cuadros);
        if (n !== actual) { actual = n; img.src = `clips/${nombre}/${String(n).padStart(5, '0')}.jpg`; esperas.push(img.decode().catch(() => {})); }
      });
      if (datos.audio && o.volumen !== 0) this.H.pistas.clips.push({ archivo: datos.audio, t: t0, desde, hasta, velocidad: vel, volumen: o.volumen === undefined ? 1 : o.volumen });
      this.ocupa(t0 + dura, { espera: o.espera !== false });
      return nodo;
    }
    decorado(nombre, o = {}) {
      const f = elegir(window.Decorados || {}, nombre, 'el decorado'), t0 = this.tiempo(o.en), n = this.nodos.length;
      this.ponLugar(`${nombre} ${o.momento || ''} ${o.color || ''}`, t0); this.opDeco = { momento: o.momento, colores: o.colores, productos: o.productos };
      const capas = f(o, this), piezas = this.nodos.slice(n); for (const p of piezas) p.deco = true;
      const suelo = { salon: 1540, persiana: 1466, fachada: 1640, ventanal: 1640, living: 1526, calle: 1500 }[nombre]; if (suelo) this.suelo = Math.min(suelo, this.suelo || Infinity); // donde empieza el piso
      // otro decorado en la misma escena: en ese segundo se va el anterior y entra este, con los actores donde estaban
      const L = (this.fondos ||= []); L.push({ t0, piezas }); L.sort((a, b) => a.t0 - b.t0);
      L.forEach((x, i) => { const vive = [x.t0 <= this.inicio + 1e-6 ? -Infinity : x.t0, L[i + 1] ? L[i + 1].t0 : Infinity]; for (const p of x.piezas) p.vive = vive; });
      if (L.length > 1) this.cortaGlobos(t0);
      return capas;
    }
    cerca(que, o = {}) { return window.Cerca(this, que, o); }
    reloj(hora, o = {}) { return window.Reloj(this, hora, o); }
    ponLugar(que, t) { const L = (this.lugares ||= []); L.push({ que, t: L.length ? t : this.inicio }); L.sort((a, b) => a.t - b.t); }
    lugarEn(t) { const L = this.lugares || []; return (L.findLast((x) => t >= x.t - 1e-6) || { que: '' }).que; }
    pone(personaje, o = {}) {
      if (!personaje || !personaje.esPersonaje) falla('pone() espera un personaje creado con h.personaje(nombre, {...}).');
      const a = new window.Personajes.Actor(this, personaje, o);
      if (o.entra || o.en !== undefined) a.aparece(o.entra || 'nada', { en: o.en });
      return a;
    }
    /* cola(6): gente que espera, en perspectiva. de: donde esta el ultimo, cerca de la camara; a: el primero, contra la puerta o el mostrador. */
    cola(n = 6, o = {}) {
      if (!Number.isInteger(n) || n < 1 || n > 12) falla(`cola(${JSON.stringify(n)}): va cuanta gente espera, de 1 a 12. Con 7 ya llega de la camara a la puerta.`);
      const az = generador(o.semilla || 53 + this.H.semilla * 7), [x0, y0] = o.de || [215, 1990], [x1, y1] = o.a || [850, 1690], e0 = o.grande || 1.3, e1 = o.chico || 0.62, atras = o.espaldas !== false, L = [];
      const ROPA = ['#4f8f86', '#d9694a', '#e8b54a', '#5a6fb0', '#b5526b', '#7a9b4f', '#f1e6d0', '#8a6bb0'], PELO = ['#2d1b14', '#3b241a', '#6b3f22', '#a8662f', '#b9b4ad', '#d9a441'], PIEL = ['#f2cba6', '#e9b48c', '#d9a07a', '#c98a5c', '#9a6440', '#7a4a30'], CORTE = ['corto', 'largo', 'rulos', 'rodete', 'pelado', 'flequillo'];
      const saca = (de) => { let m = []; return () => { if (!m.length) m = de.slice(); return m.splice(Math.floor(az() * m.length), 1)[0]; }; }, ropa = saca(o.ropa || ROPA), pelo = saca(PELO), piel = saca(PIEL), corte = saca(CORTE);
      for (let i = 0; i < n; i++) {
        const p = n > 1 ? i / (n - 1) : 0, q = 1 - Math.pow(1 - p, 1.5), nene = o.nenes !== false && i % 4 === 1, k = (e0 + (e1 - e0) * q) * (nene ? 0.64 : 0.95 + az() * 0.1), c0 = corte(), c = nene && c0 === 'pelado' ? 'flequillo' : c0, p0 = pelo(), r = az();
        const quien = this.H.personaje(`Cola ${i + 1}`, { cuerpo: 'persona', piel: piel(), pelo: c, colorPelo: nene && p0 === '#b9b4ad' ? '#6b3f22' : p0, ropa: ropa(), ...(r < 0.34 ? { textura: 'rayas' } : {}), barba: !nene && ['corto', 'pelado'].includes(c) && r > 0.5, accesorios: r > 0.82 && c !== 'rodete' ? ['gorra'] : [] });
        const a = this.pone(quien, { x: x0 + (x1 - x0) * q + (i % 2 ? 46 : -26) * k, y: y0 + (y1 - y0) * q, escala: k, espaldas: atras, piernas: true, quieto: true, capa: (o.capa || 14) + (y0 > y1 ? n - i : i) * 0.1, siente: o.siente || (atras ? 'neutral' : ['aburrido', 'resignado', 'neutral'][i % 3]) });
        a.el.style.zIndex = o.capa || 14; if (o.brillo && o.brillo !== 1) a.el.style.filter = `brightness(${o.brillo})`; a.suma('rot', (t) => Math.sin(t * (0.9 + (i % 3) * 0.25) + i * 2.1) * 0.9); a.deco = true; a.cola = i; L.push(a);
      }
      const madre = L[0] && L[0].el.parentNode; if (madre) [...L].sort((a, b) => b.cola - a.cola).forEach((a) => { if (y0 >= y1) madre.appendChild(a.el); }); // el de adelante tapa al de atras
      return L;
    }
    cuadro(fn) { this.cuadros.push(fn); return this; }

    /* --- camara --- */
    acerca(objetivo, o = {}) {
      const p = objetivo && objetivo.cabezaEn ? objetivo.cabezaEn(this.tiempo(o.en)) : { x: (objetivo && objetivo.x) || W / 2, y: (objetivo && objetivo.y) || H / 2 };
      this.camara.va({ x: p.x + (o.dx || 0), y: p.y + (o.dy === undefined ? 120 : o.dy), zoom: o.zoom || 1.5 }, { dura: 0.6, ...o });
      return this;
    }
    aleja(o = {}) { if (o.dura === 0) this.cortaGlobos(this.tiempo(o.en)); this.camara.va({ x: W / 2, y: H / 2, zoom: 1, rot: 0 }, { dura: 0.6, ...o }); return this; }
    corteA(objetivo, o = {}) {
      // el corte espera a que se haya leido la frase que esta en pantalla; con `en` corta donde le digan
      if (o.en === undefined) for (const g of this.globos || []) if (g.minimo && g.t0 < this.cursor && g.minimo > this.cursor) { this.cursor = Math.min(g.minimo, this.cursor + 0.6); this.finMin = Math.max(this.finMin, this.cursor); }
      this.cortaGlobos(this.tiempo(o.en)); return this.acerca(objetivo, { ...o, dura: 0 });
    }
    /* Llena el cuadro: acerca la camara lo justo para que entren todos y la cabeza mas alta quede con lugar para el globo y sin pared de mas */
    encuadra(quienes, o = {}) {
      const L = [quienes].flat().filter(Boolean), t = this.tiempo(o.en);
      if (!L.length || L.some((a) => !a.coronillaEn)) falla('encuadra: pasale uno o varios actores de esta escena: e.encuadra(ana) o e.encuadra([ana, beto]).');
      const medio = (a) => (a.cuerpo.ancho * Math.abs(a.pistas.escala.en(t))) / 2, aire = o.aire === undefined ? 30 : o.aire, cabeza = o.cabeza || 700;
      const x0 = Math.min(...L.map((a) => a.posEn(t).x - medio(a))) - aire, x1 = Math.max(...L.map((a) => a.posEn(t).x + medio(a))) + aire, y0 = Math.min(...L.map((a) => a.coronillaEn(t).y));
      const zoom = limitar(Math.min((H - cabeza) / Math.max(200, H - y0), W / (x1 - x0)), 1, o.zoom || 2.4), mx = W / 2 / zoom, my = H / 2 / zoom; // los bordes no se pasan del dibujo
      if (!o.dura) this.cortaGlobos(t);
      this.camara.va({ x: limitar((x0 + x1) / 2, mx, W - mx), y: limitar(y0 + (H / 2 - cabeza) / zoom, my, H - my), zoom }, { ...o, dura: o.dura || 0 });
      return this;
    }
    /* en un corte de plano, el globo de la linea que recien termina se va con el corte: si no, queda colgado apuntando a nadie */
    cortaGlobos(t) { for (const g of this.globos || []) if (g.t0 < t && g.t1 > t && g.t1 - t < 0.45) g.corta(t); }
    sacude(o = {}) {
      const t0 = this.tiempo(o.en), d = o.dura || 0.4, f = o.fuerza || 22;
      const onda = (v, fase) => (t) => (t < t0 || t > t0 + d ? 0 : Math.sin((t - t0) * v + fase) * f * Math.pow(1 - (t - t0) / d, 2));
      this.camara.pistas.x.ondas.push(onda(71, 0)); this.camara.pistas.y.ondas.push(onda(83, 2));
      return this;
    }
    /* --- luz --- */
    /* Apaga el lugar. Con foco: { un actor } lo sigue un reflector; con redondo, un circulo de luz alrededor de su cara.
       salvo: piezas que quedan encendidas (una puerta abierta, la pantalla de un celular), de atras para adelante. */
    apaga(o = {}) {
      if (salvoMal(o.salvo)) falla('apaga(): en "salvo" van piezas (un actor, d.puerta, d.letrero), no texto ni numeros.');
      const t0 = this.tiempo(o.en), foco = o.foco, gente = foco && foco.cuerpo, tam = gente ? Math.abs(foco.pistas.escala.en(t0)) : 1, capa = o.capa === undefined ? 55 : o.capa, todo = 'M-1700,-1700H2800V3700H-1700Z';
      const r = o.ancho ? o.ancho / 2 : o.redondo ? (gente ? 245 * tam * foco.cuerpo.cara.k : 300) : gente ? Math.max(260, foco.cuerpo.ancho * tam * 0.68) : 320;
      const n = this.svg(`<path fill-rule="evenodd" fill="${o.color || 'var(--noche)'}" d="${todo}"/>`, { capa }), haz = foco && !o.redondo ? this.svg('<path fill="#fff3cf"/>', { capa: gente ? (Number(foco.el.style.zIndex) || 20) - 1 : 11 }) : null;
      n.el.style.pointerEvents = 'none'; n.pistas.opacidad.base = 0;
      n.va({ opacidad: o.cuanto === undefined ? 0.84 : o.cuanto }, { en: t0 - this.inicio, dura: o.dura === undefined ? 0.12 : o.dura, curva: 'sale' });
      if (o.sonido !== false) this.efecto('click', t0, 0.6);
      const luz = { nodo: n, t0, t1: Infinity }; (this.luces ??= []).push(luz);
      const osc = n.el.querySelector('path'), rayo = haz && haz.el.querySelector('path'), salvo = [o.salvo].flat(3).filter(Boolean).map((x) => ({ x, z: x.el.style.zIndex }));
      this.cuadros.push((t) => {
        salvo.forEach(({ x, z }, k) => { x.el.style.zIndex = t >= t0 && t < luz.t1 ? capa + 1 + k : z; });
        if (haz) haz.el.style.opacity = (n.pistas.opacidad.en(t) * 0.34).toFixed(3);
        if (!foco || t < t0) return;
        const cara = gente ? foco.puntoEn(foco.cuerpo.cara, t) : { x: foco.x || W / 2, y: foco.y || H / 2 }, pie = foco.posEn ? foco.posEn(t) : { x: cara.x, y: foco.y || 1720 };
        const hueco = o.redondo ? `M${(cara.x - r).toFixed(1)},${cara.y.toFixed(1)}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0Z`
          : `M${(pie.x - r * 0.42).toFixed(1)},-300H${(pie.x + r * 0.42).toFixed(1)}L${(pie.x + r).toFixed(1)},${pie.y.toFixed(1)}a${r},${r * 0.2} 0 0 1 ${-2 * r},0Z`;
        osc.setAttribute('d', todo + hueco); if (rayo) rayo.setAttribute('d', hueco);
      });
      return n;
    }
    prende(o = {}) {
      const luz = (this.luces || []).filter((x) => x.t1 === Infinity).pop(); if (!luz) { this.H.avisa('prende(): la luz no estaba apagada, no hace nada.'); return this; }
      const t = this.tiempo(o.en), dura = o.dura === undefined ? 0.12 : o.dura;
      luz.nodo.va({ opacidad: 0 }, { en: t - this.inicio, dura }); luz.t1 = t + dura; if (o.sonido !== false) this.efecto('click', t, 0.6);
      return this;
    }
    proyecta(p, t) { // de coordenadas del mundo a la pantalla
      const c = this.camara.pistas, z = c.zoom.en(t), a = (c.rot.en(t) * Math.PI) / 180;
      const dx = (p.x - c.x.en(t)) * z, dy = (p.y - c.y.en(t)) * z;
      return { x: W / 2 + dx * Math.cos(a) - dy * Math.sin(a), y: H / 2 + dx * Math.sin(a) + dy * Math.cos(a) };
    }

    /* --- textos --- */
    /* cartel('Domingo, *21:40*', {estilo:'placa', lugar:'arriba', dura:2, entra:'pop'}) */
    /* Ruido de historieta: ¡BRRRR!, ¡CRAC! Cada letra tiembla por su cuenta; el doble contorno se lee sobre cualquier fondo. */
    ruidos(texto, o) {
      const { de, veces = 1, ...resto } = o, t0 = this.tiempo(o.en), alto = o.alto || 200, az = generador(this.H.semilla + Math.round(t0 * 991));
      const z = this.camara.pistas.zoom.en(t0) * (de ? Math.abs(de.pistas.escala.en(t0)) * de.cuerpo.cara.k : 1), cara = de ? de.puntoEn(de.cuerpo.cara, t0) : null;
      const c = de ? this.proyecta({ x: cara.x, y: cara.y }, t0) : { x: o.x === undefined ? 504 : o.x, y: o.y === undefined ? 900 : o.y }, cima = de ? this.proyecta(de.coronillaEn(t0), t0).y : c.y;
      const primero = this.ruido(texto, { ...resto, en: t0 - this.inicio, alto, x: o.x, y: o.y === undefined ? Math.max(ZONA.arriba + alto * 0.7, cima - alto * 0.75) : o.y, crece: o.crece === undefined ? 0.2 : o.crece });
      const ANG = [-24, -156, 14, 166, -52, -128, 42, 138], hueco = 150 * z + 20; // los demas salen de la cara para los costados y se van de la pantalla
      for (let i = 1; i < Math.min(veces, 9); i++) {
        const g = ANG[i - 1] + (az() - 0.5) * 10, der = Math.cos((g * Math.PI) / 180) > 0, h = alto * (0.72 + az() * 0.3), largo = anchoRuido(texto) * h, d = hueco + largo / 2;
        this.ruido(texto, { ...resto, en: t0 - this.inicio + i * 0.07, dura: (o.dura || 0.9) - i * 0.07, alto: h, ancho: 9999, x: c.x + Math.cos((g * Math.PI) / 180) * d, y: c.y + Math.sin((g * Math.PI) / 180) * d, rot: der ? g : g > 0 ? g - 180 : g + 180, crece: der ? 0.55 : -0.55, capa: 99 - i, sonido: null, adorno: true });
      }
      return primero;
    }
    ruido(texto, o = {}) {
      if (o.de || o.veces > 1) return this.ruidos(texto, o);
      const t0 = this.tiempo(o.en), dura = o.dura || 0.9, crece = o.crece || 0, f = o.fuerza === undefined ? 6 : o.fuerza, letras = [...String(texto)], n = letras.length;
      const regla = document.createElement('canvas').getContext('2d'); regla.font = '100px Chango';
      const factor = letras.map((_, i) => 1 - crece / 2 + (n > 1 ? (crece * i) / (n - 1) : 0)), an = letras.map((c, i) => (c === ' ' ? 0.34 : (regla.measureText(c).width / 100) * 0.93) * factor[i]);
      const total = an.reduce((a, b) => a + b, 0), alto = Math.min(o.alto || 150, (o.ancho || W - ZONA.izq - ZONA.der) / total);
      const x = o.x === undefined ? ZONA.izq + (W - ZONA.izq - ZONA.der) / 2 : o.x, y = o.y === undefined ? ZONA.arriba + alto : o.y, color = o.color || 'var(--acento)';
      let cx = (-total * alto) / 2; const centro = an.map((w) => { const c = cx + (w * alto) / 2; cx += w * alto; return c; });
      const idT = 'r' + ++serieRuido, trama = o.textura ? `<defs><pattern id="${idT}" width="64" height="58" patternUnits="userSpaceOnUse"><rect width="64" height="58" fill="${color}"/>${elegir({
        granizado: `<path d="M10,12l13,7M44,8l9,11M27,33l14,-6M8,45l9,8M50,41l-4,12" stroke-width="8"/>`, lunares: '<path d="M16,15h.1M48,43h.1" stroke-width="17"/>', rayas: '<path d="M-8,14L72,-12M-8,43L72,17M-8,72L72,46" stroke-width="11"/>',
      }, o.textura, 'la textura del ruido').replace('/>', ` stroke="${o.color2 || 'var(--tinta)'}" stroke-linecap="round" fill="none"/>`)}</pattern></defs>` : '';
      const capas = trama + [['var(--tinta)', 0.2], ['var(--papel)', 0.095], [trama ? `url(#${idT})` : color, 0]].map(([c, borde]) => letras.map((l, i) => { const k = alto * factor[i]; return `<g class="l${i}"><text text-anchor="middle" y="${(k * 0.36).toFixed(1)}" font-family="Chango" font-size="${k.toFixed(1)}" fill="${c}"${borde ? ` stroke="${c}" stroke-width="${(k * borde).toFixed(1)}" stroke-linejoin="round"` : ''}>${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></g>`; }).join('')).join('');
      const nodo = this.svg(`<g class="velo">${capas}</g>`, { x, y, rot: o.rot === undefined ? -4 : o.rot, fija: !o.enMundo, capa: o.capa || 100 }); nodo.el.classList.add('ruido');
      const velo = nodo.el.querySelector('.velo'), hablan = (t) => Math.max(0, ...(this.globos || []).map((g) => Math.min(limitar((t - g.t0) / 0.14, 0, 1), limitar((g.t1 - t) / 0.14, 0, 1)))); // la frase manda: con firme: true no afloja
      if (!o.firme) this.cuadros.push((t) => velo.setAttribute('opacity', (1 - 0.58 * hablan(t)).toFixed(2)));
      const grupos = letras.map((_, i) => [...nodo.el.querySelectorAll('.l' + i)]);
      nodo.aparece('nada', { en: t0 - this.inicio }).seVa('nada', { en: t0 - this.inicio + dura });
      this.cuadros.push((t) => grupos.forEach((g, i) => {
        const k = CURVAS.rebote(limitar((t - t0 - i * 0.022) / 0.13, 0, 1));
        const tr = `translate(${(centro[i] + Math.sin(t * 83 + i * 2.1) * f).toFixed(1)},${(-Math.abs(Math.sin(t * 67 + i * 1.3)) * f * 1.6).toFixed(1)}) rotate(${(Math.sin(t * 59 + i * 1.7) * Math.min(4, f * 0.6) + (i % 2 ? 3 : -3)).toFixed(1)}) scale(${Math.max(0, k).toFixed(3)})`;
        for (const el of g) el.setAttribute('transform', tr);
      }));
      if (o.sonido) this.H.pistas.sonidos.push({ nombre: o.sonido, t: t0, volumen: o.volumen === undefined ? 0.7 : o.volumen, tono: o.tono || 1, corta: t0 + dura });
      const caja = { x: x - (total * alto) / 2, y: y - alto * 0.62, w: total * alto, h: alto * 1.24 };
      if (!o.adorno) this.cajas.push({ ...caja, t0, t1: t0 + dura });
      if (!o.enMundo && !o.adorno) this.H.textos.push({ tipo: 'ruido', estilo: 'ruido', rapido: true, texto: String(texto), t0, get t1() { return Math.min(t0 + dura, nodo.escena.fin); }, el: nodo.el, letra: alto, escena: this.nombre, marco: caja });
      this.ocupa(t0 + dura, { espera: !!o.espera });
      return nodo;
    }
    cartel(texto, o = {}) {
      const estilo = o.estilo || 'titulo'; if (typeof o.queda === 'number') this.H.avisa(`cartel: "queda" es true o false (true lo deja hasta el final de la escena). Para que este ${o.queda} s mas, alarga "dura".`);
      const E = elegir({
        titulo: { max: 210, min: 64, alto: 640, entra: 'palabras' },
        placa: { max: 74, min: 46, alto: 420, entra: 'pop' },
        mano: { max: 120, min: 54, alto: 460, entra: 'escribe' },
        remate: { max: 104, min: 56, alto: 520, entra: 'golpe' },
        cinta: { max: 104, min: 46, alto: 420, entra: 'golpe' },
      }, estilo, 'el estilo de cartel');
      const el = crear('div', `texto ${estilo}`, o.enMundo ? this.mundo : this.pantalla);
      el.style.zIndex = o.capa || 120;
      if (o.color) el.style.color = o.color;
      const spans = ponerPalabras(el, texto); if (estilo === 'titulo') cuidaResaltado(el, this.colorBase);
      const ancho = o.ancho || W - ZONA.izq - ZONA.der;
      const letra = ajustarLetra(el, { ancho, alto: o.alto || E.alto, max: o.letra || E.max, min: Math.min(o.letra || E.min, E.min), junto: o.junto });
      const w = el.offsetWidth, h = el.offsetHeight;
      const lugares = { arriba: ZONA.arriba + h / 2 + 16, centro: H * 0.46, abajo: H - ZONA.abajo - h / 2 - 16 };
      const y = o.y !== undefined ? o.y : elegir(lugares, o.lugar || 'arriba', 'el lugar');
      const x = o.x !== undefined ? o.x : ZONA.izq + (W - ZONA.izq - ZONA.der) / 2;
      const n = new Nodo(this, el, { x, y, rot: o.rot || 0, ancla: [w / 2, h / 2] });
      const t0 = this.tiempo(o.en);
      const lectura = window.Habla.tiempoDeLectura(texto);
      const dura = o.queda ? null : o.dura || (o.espera === false ? null : lectura);
      const local = { en: t0 - this.inicio };
      const entra = o.entra || E.entra;
      if (entra === 'palabras' || entra === 'escribe') {
        const paso = o.paso || (entra === 'escribe' ? 0.05 : 0.085);
        n.aparece('nada', local);
        if (entra === 'escribe') {
          // letra por letra, como escrito a mano
          const letras = [];
          spans.forEach((s) => { const tx = s.textContent; s.textContent = ''; for (const c of tx) { const l = crear('span', '', s); l.textContent = c; letras.push(l); } });
          this.cuadros.push((t) => letras.forEach((l, i) => { l.style.opacity = t >= t0 + i * 0.032 ? 1 : 0; }));
        } else {
          this.cuadros.push((t) => spans.forEach((s, i) => {
            const p = limitar((t - t0 - i * paso) / 0.3, 0, 1);
            s.style.opacity = p > 0 ? 1 : 0;
            s.style.transform = p < 1 ? `translateY(${((1 - CURVAS.sale(p)) * 0.5).toFixed(3)}em) scale(${(0.6 + 0.4 * CURVAS.rebote(p)).toFixed(3)}) rotate(${((1 - p) * (i % 2 ? 7 : -7)).toFixed(2)}deg)` : '';
          }));
        }
      } else n.aparece(entra, local);
      if (o.sonido !== false) this.efecto(o.sonido || (entra === 'golpe' ? 'golpe' : entra === 'escribe' ? 'lapiz' : 'pop'), t0, entra === 'golpe' ? 0.8 : 0.4);
      const fin = dura ? t0 + dura : Infinity;
      if (o.queda && o.espera !== false) this.luego(o.dura || lectura);
      if (dura) {
        n.seVa(o.sale || 'funde', { en: fin - this.inicio, dura: 0.18 });
        this.ocupa(fin, { espera: o.espera !== false });
      }
      this.H.textos.push({ tipo: 'cartel', estilo, rapido: !!o.rapido, texto: textoPlano(texto), t0, get t1() { return Math.min(fin, n.escena.fin); }, el, letra, escena: this.nombre });
      this.cajas.push({ x: x - w / 2, y: y - h / 2, w, h, t0, get t1() { return fin; } });
      return n;
    }

    /* Cierre de marca: logo (o nombre), una frase y un dato. Una sola vez, al final. Los datos salen de marca.js.
       Se achica sola para entrar en la zona segura; los actores van abajo (y desde 1640, cabeza por debajo de 1250). */
    firma(o = {}) {
      const m = window.MARCA || {}, y0 = o.y || ZONA.arriba + 16, en = this.tiempo(o.en) - this.inicio, caja = o.comentario ? this.comentario(o.comentario, { en: en + 0.6, espera: false }).marco : null, tope = caja ? caja.y - 26 : H - ZONA.abajo, xc = ZONA.izq + (W - ZONA.izq - ZONA.der) / 2;
      const co = m.contacto || {}, dato = o.dato === undefined ? co.pedidos || co.instagram || (co.whatsapp && (/what?s/i.test(co.whatsapp) ? co.whatsapp : `WhatsApp ${co.whatsapp}`)) || co.direccion : o.dato, logo = o.logo === false ? null : m.logo, nombre = o.nombre === undefined ? m.nombre : o.nombre; if (nombre) this.H.negocio = nombre; // nombre: '' lo saca
      if (!logo && !nombre && !dato) this.H.avisa('firma: el cierre no dice de quien es. Sin kit de marca, pasale nombre y dato: e.firma({ texto, nombre: \'Lola\', dato: \'WhatsApp 11 0000-0000\' }).', 'ojo');
      const solo = !logo && !nombre, topeDato = solo ? 68 : 62; // sin logo ni nombre, el dato es lo unico que dice de quien es
      const todo = W - ZONA.izq - ZONA.der, mide = (texto, estilo, letra, ancho = todo, junto) => { const el = crear('div', `texto ${estilo}`, this.pantalla); ponerPalabras(el, texto); ajustarLetra(el, { ancho, alto: 520, max: letra, min: 46, junto }); const h = el.offsetHeight; el.remove(); return h; };
      const cabe = (texto, ancho) => { const el = crear('div', 'texto placa', this.pantalla); ponerPalabras(el, texto); ajustarLetra(el, { ancho, alto: 520, max: 48, min: 46 }); const si = el.scrollWidth <= el.clientWidth + 1; el.remove(); return si; }, justo = dato && cabe(dato, 552) ? 552 : todo; // una direccion larga no se puede cortar: esa va a todo el ancho
      const arma = (alto, letra, dato) => {
        const a = logo ? Math.min(alto, 700 / (m.logoProp || 1)) : nombre ? mide(nombre, 'titulo', alto * 0.45, todo, true) : 0, b = o.texto ? mide(o.texto, 'remate', letra) : 0, hb = a && b ? 40 : 0, hc = (a || b) && dato ? 44 : 0;
        const angosto = y0 + a + hb + b + hc > 800 ? justo : todo, c = dato ? mide(dato, 'placa', Math.min(topeDato, letra), angosto) : 0; // de y=840 para abajo, los botones de TikTok llegan hasta x=780
        return { alto, letra, a, b, c, hb, hc, angosto, get total() { return a + this.hb + b + this.hc + c; } };
      };
      let p = null;
      const entra = (d) => { for (const [alto, letra] of [[o.alto || 340, o.letra || 92], [310, 84], [280, 76], [250, 70], [220, 62], [190, 56]]) { p = arma(alto, letra, d); if (y0 + p.total <= tope) return true; } return false; };
      if (!entra(dato) && caja && dato) entra(null); // con la caja de comentario, lo primero que sobra es el dato: va en el texto de la publicacion
      if (y0 + p.total > tope) falla(`La firma no entra en la zona segura: se pasa ${Math.round(y0 + p.total - tope)} px. Acorta el texto.`);
      let pie = y0;
      if (logo) { const r = m.logoProp || 1; this.foto(logo, { x: xc, y: pie + p.a / 2, ancho: p.a * r, alto: p.a, fija: true, capa: 118, ajuste: 'contain' }).aparece('pop', { en }); pie += p.a; }
      else if (nombre) { this.cartel(nombre, { estilo: 'titulo', en, y: pie + p.a / 2, letra: p.alto * 0.45, junto: true, queda: true, espera: false, sonido: false }); pie += p.a; }
      this.efecto('campana', this.inicio + en, 0.35);
      if (p.b) { this.cartel(o.texto, { estilo: 'remate', en: en + 0.45, y: pie + p.hb + p.b / 2, letra: p.letra, queda: true, espera: false }); pie += p.hb + p.b; }
      if (p.c) { this.cartel(dato, { estilo: 'placa', en: en + 0.95, y: pie + p.hc + p.c / 2, letra: Math.min(topeDato, p.letra), ancho: p.angosto, queda: true, espera: false }); pie += p.hc + p.c; }
      if (o.actor) { // el actor del cierre ocupa todo lo que queda libre abajo
        if (caja) pie = Math.max(pie, caja.y + caja.h); const A = o.actor; if (!A.coronillaEn) falla('firma: en "actor" va un actor de esta escena: const a = e.pone(...); e.firma({ texto, actor: a }).');
        const corta = A.personaje.cuerpo === 'persona' && !A.personaje.piernas, piso = corta ? H + 16 : 1890, ahora = this.tiempo(o.en), arriba = (A.posEn(ahora).y - A.coronillaEn(ahora).y) / A.pistas.escala.en(ahora), k = limitar((piso - pie - 74) / arriba, 0.5, 740 / A.cuerpo.ancho);
        A.pon({ x: xc, y: corta ? piso : Math.min(piso, Math.max(1600, pie + 74 + arriba * k)), escala: k }, { en });
      }
      return this.luego(o.dura || 3);
    }

    /* El nombre del negocio en un cartel colgado, en cualquier lugar: sin texto, el de la marca. Los decorados de adentro ya lo traen. */
    letrero(texto, o = {}) {
      if (texto && typeof texto === 'object') { o = texto; texto = undefined; }
      return window.Letrero(this, { momento: o.momento, rotulo: texto, rotuloX: o.x, rotuloY: o.y || 330 });
    }

    /* Una caja de comentario donde alguien escribe: le muestra a la gente que contestar. Generica, no copia a ninguna app. */
    comentario(texto, o = {}) {
      const t0 = this.tiempo(o.en), letras = [...textoPlano(texto)], paso = o.paso || 0.075, a = t0 + 0.45, b = a + letras.length * paso, todo = o.ancho || 660;
      const el = crear('div', 'comentario', this.pantalla), titulo = o.titulo === undefined ? { tu: 'Comenta:', usted: 'Comente:' }[(window.MARCA || {}).trato] || 'Comentá:' : o.titulo; el.style.zIndex = 112;
      const enDos = (s) => { const p = s.split(' '), largo = (c) => Math.max(...c.map((r) => r.length)); return p.length < 2 ? s : p.slice(1).map((_, i) => [p.slice(0, i + 1).join(' '), p.slice(i + 1).join(' ')]).sort((u, v) => largo(u) - largo(v))[0].join('\n'); };
      if (titulo) { const b = crear('b', '', el), pon = (s, c, piso) => { b.textContent = s; b.style.fontSize = c + 'px'; while (b.offsetWidth > todo - 30 && c > piso) b.style.fontSize = (c -= 2) + 'px'; return b.offsetWidth <= todo - 30; }; b.style.whiteSpace = 'pre'; if (!pon(titulo, 72, 56) && !pon(enDos(titulo), 64, 40)) this.H.avisa(`el titulo de la caja de comentario ("${titulo}") no entra ni en dos renglones: acortalo.`); }
      const caja = crear('div', 'caja', el), letra = crear('span', 'letras', caja), cursor = crear('i', '', caja); caja.style.width = todo + 'px';
      caja.appendChild(crearSvg('<circle cx="42" cy="42" r="42" fill="var(--acento)" stroke="var(--tinta)" stroke-width="8"/><path d="M22,42H60M44,25L61,42L44,59" stroke="var(--papel)" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')); const flecha = caja.lastChild;
      // lo que hay que escribir va tan grande como un dialogo: si en un renglon queda chico, se parte en dos
      const libre = todo - 116, entra = (s, c) => { letra.style.fontSize = c + 'px'; letra.textContent = s; return letra.scrollWidth <= libre; }, baja = (s, c, piso) => { while (!entra(s, c) && c > piso) c -= 2; return c; };
      let escrito = letras.join(''), cuerpo = baja(escrito, 84, 62);
      if (!entra(escrito, cuerpo) && escrito.includes(' ')) { escrito = enDos(escrito); cuerpo = baja(escrito, 78, 46); } else cuerpo = baja(escrito, cuerpo, 40);
      letras.splice(0, letras.length, ...escrito); cursor.style.height = Math.round(cuerpo * 1.02) + 'px';
      const w = el.offsetWidth, h = el.offsetHeight, y = o.y || H - ZONA.abajo - h / 2 - 16, x = o.x || (y > 840 ? 450 : 504), n = new Nodo(this, el, { x, y, ancla: [w / 2, h / 2] }); letra.textContent = '';
      n.aparece('pop', { en: t0 - this.inicio }); this.efecto('pop', t0, 0.5);
      this.H.pistas.sonidos.push({ nombre: 'teclas', t: a, volumen: 0.5, tono: 1, bucle: true, hasta: b, escena: this, auto: true }); this.efecto('mensaje', b + 0.3, 0.6);
      this.cuadros.push((t) => {
        const van = letras.slice(0, Math.max(0, Math.floor((t - a) / paso + 1))).join(''); if (letra.textContent !== van) letra.textContent = van;
        cursor.style.opacity = t < b && t > a ? 1 : t > b + 0.3 ? 0 : (t * 2) % 1 < 0.5 ? 1 : 0;
        const k = limitar((t - b - 0.3) / 0.3, 0, 1); flecha.style.transform = `scale(${(1 + 0.28 * Math.sin(Math.PI * k)).toFixed(3)})`;
      });
      const fin = Math.max(b + 1.9, t0 + (o.dura || 0)), marco = { x: x - w / 2, y: y - h / 2, w, h };
      this.cajas.push({ ...marco, t0, t1: Infinity }); n.marco = marco;
      this.H.textos.push({ tipo: 'cartel', estilo: 'comentario', rapido: true, texto: letras.join(''), t0, get t1() { return n.escena.fin; }, el, letra: cuerpo, escena: this.nombre });
      this.ocupa(fin, { espera: o.espera !== false });
      return n;
    }

    /* Voz en off con subtitulo sincronizado, palabra por palabra. */
    narra(texto, o = {}) {
      const V = window.Personajes && window.Personajes.VOCES, de = o.voz && (o.voz.personaje || o.voz), narrador = !de ? this.H.narrador : typeof de === 'string' ? { nombre: `voz ${de}`, voz: { ...elegir(V, de, 'la voz'), tipo: de } } : de.voz && typeof de.voz === 'object' ? de : { nombre: 'narrador', voz: { ...this.H.narrador.voz, ...de } };
      const linea = this.H.linea(narrador.nombre, texto, narrador, o);
      const t0 = this.tiempo(o.en);
      const min = window.Habla.tiempoDeLectura(texto) * 0.82;
      const estira = linea.real ? 1 : Math.max(1, min / linea.dura);
      const dura = linea.dura * estira;
      this.H.pistas.voces.push({ ...linea.pista, t: t0, dura });
      // parte en frases cortas que entran de a una, como los subtitulos actuales
      const max = o.maximo || 24, frases = [];
      let f = null;
      linea.palabras.forEach((p, i) => {
        const suma = f ? f.largo + 1 + p.texto.length : 0;
        const corta = f && (suma > max || (/[.!?…]$/.test(f.ultima) && f.largo > 6));
        if (!f || corta) { f = { palabras: [], largo: p.texto.length, t: p.t * estira }; frases.push(f); } else f.largo = suma;
        f.palabras.push(p); f.ultima = p.texto.replace(/\*/g, '');
      });
      const pedida = o.y || H - ZONA.abajo - 130;
      frases.forEach((fr, i) => {
        const el = crear('div', 'texto relato', this.pantalla);
        el.style.zIndex = 130;
        const spans = ponerPalabras(el, fr.palabras.map((p) => p.texto).join(' '));
        const letra = ajustarLetra(el, { ancho: W - ZONA.izq - ZONA.der, alto: 230, max: o.letra || 82, min: 54 }), medio = el.offsetHeight / 2 + 4, y = limitar(pedida, ZONA.arriba + medio, H - ZONA.abajo - medio);
        const n = new Nodo(this, el, { x: ZONA.izq + (W - ZONA.izq - ZONA.der) / 2, y, ancla: [el.offsetWidth / 2, el.offsetHeight / 2] });
        const a = t0 + fr.t;
        const b = i < frases.length - 1 ? t0 + frases[i + 1].t : t0 + dura + 0.3;
        n.aparece('pop', { en: a - this.inicio, dura: 0.16 });
        n.pistas.opacidad.agrega(b, b, 0, CURVAS.lineal);
        this.cuadros.push((t) => spans.forEach((s, k) => {
          const p = fr.palabras[k];
          const sigue = fr.palabras[k + 1], va = t >= t0 + p.t * estira - 0.02 && t < t0 + Math.min((p.t + p.d) * estira + 0.04, sigue ? sigue.t * estira - 0.02 : Infinity);
          if (s.classList.contains('activa') !== va) s.classList.toggle('activa', va);
        }));
        this.H.textos.push({ tipo: 'relato', texto: textoPlano(fr.palabras.map((p) => p.texto).join(' ')), t0: a, t1: b, el, letra, escena: this.nombre });
      });
      const fin = t0 + dura;
      this.finMin = Math.max(this.finMin, fin + 0.25);
      if (o.espera !== false) this.cursor = Math.max(this.cursor, fin + (o.pausa === undefined ? 0.18 : o.pausa));
      return this;
    }

    /* Globo de dialogo. Lo llaman actor.dice() y actor.piensa(). */
    globo(actor, linea, o) {
      const { t0, dura, texto, tipo } = o;
      const caja = crear('div', 'globo', this.pantalla);
      caja.style.zIndex = 110;
      const svg = crearSvg('<path class="f"/><path class="p"/><g></g>', caja);
      const tx = crear('div', `globo-texto ${tipo}`, caja);
      Object.assign(tx.style, { position: 'absolute', left: 0, top: 0 });
      const spans = ponerPalabras(tx, texto);
      const padX = tipo === 'grito' ? 74 : 44, padY = tipo === 'grito' ? 62 : 32;
      let anchoMax = o.ancho || W - ZONA.izq - ZONA.der - 20; const largo = textoPlano(texto).length, vuelo = padX - 10; // el texto usa todo el ancho libre; lo que se pasa es el borde del globo
      const grande = o.letra || (tipo === 'grito' ? (largo < 12 ? 142 : largo < 22 ? 124 : 108) : tipo === 'susurro' ? 72 : largo < 10 ? 124 : largo < 17 ? 110 : largo < 26 ? 98 : largo < 40 ? 88 : 78);
      const costado = o.ancho ? 0 : o.lugar === 'izquierda' ? -1 : o.lugar === 'derecha' ? 1 : 0;
      if (costado) { // al costado entra lo que deja libre quien habla: mejor en varios renglones que encima suyo
        const q = t0 + Math.min(dura * 0.6, 0.7), borde = this.proyecta(actor.cacheteEn(costado, q), q).x, hueco = (costado < 0 ? borde - ZONA.izq : W - ZONA.der - borde) - 80 - padX;
        tx.style.fontSize = '66px'; if (hueco < anchoMax && hueco > Math.max(...spans.map((s) => s.offsetWidth))) anchoMax = hueco;
      }
      const mide = (max) => { tx.style.width = tx.style.whiteSpace = ''; const letra = ajustarLetra(tx, { ancho: anchoMax, alto: 420, max, min: 46 }); return { letra, w: tx.offsetWidth + padX * 2, h: tx.offsetHeight + padY * 2 }; };
      const t1 = Math.max(t0 + dura + (o.queda === undefined ? 0.3 : o.queda), o.minimo || 0);
      const tm = t0 + Math.min(dura * 0.6, 0.7), cab = this.proyecta(actor.coronillaEn(tm), tm);
      for (const q of [t0 + 0.05, t0 + dura * 0.5, t1 - 0.05]) cab.y = Math.min(cab.y, this.proyecta(actor.coronillaEn(q), q).y); // si la camara o el actor se mueven, vale el punto mas alto
      let menton = -1e4; for (const q of [t0 + 0.05, tm, t1 - 0.05]) menton = Math.max(menton, this.proyecta(actor.mentonEn(q), q).y);
      // prueba lugares alrededor de la cabeza y se queda con el que menos choca
      const ubica = ({ letra, w, h }) => {
      const x0 = ZONA.izq - vuelo, x1 = W - ZONA.der + vuelo - w, y0 = ZONA.arriba, y1 = H - ZONA.abajo - h, opciones = [];
      const separa = tipo === 'grito' ? 74 : 62;
      for (const dy of [0, 70, 150, 240, 340]) for (const dx of [0, -150, 150, -290, 290]) opciones.push([cab.x - w / 2 + dx, cab.y - separa - h - dy, dy * 0.6 + Math.abs(dx) * 0.25]);
      for (const dx of [0, -150, 150]) opciones.push([cab.x - w / 2 + dx, menton + separa, 200 + Math.abs(dx) * 0.25]); // sin lugar arriba (un primer plano), va debajo de la cara
      if (Array.isArray(o.lugar)) { opciones.length = 0; opciones.push([o.lugar[0] - w / 2, o.lugar[1] - h / 2, 0]); }
      else if (o.lugar) {
        const men = this.proyecta(actor.mentonEn(tm), tm), izq = this.proyecta(actor.cacheteEn(-1, tm), tm), der = this.proyecta(actor.cacheteEn(1, tm), tm);
        const L = elegir({ izquierda: [izq.x - w - 70, izq.y - h / 2], derecha: [der.x + 70, der.y - h / 2], arriba: [cab.x - w / 2, cab.y - separa - h], abajo: [cab.x - w / 2, men.y + separa] }, o.lugar, 'el lugar del globo');
        opciones.length = 0; opciones.push([...L, 0]);
      }
      // las caras de los demas (y la propia) cuentan como lugar ocupado
      const medio = 112 * (actor.cuerpo && actor.cuerpo.cara ? actor.cuerpo.cara.k : 1) * Math.abs(actor.pistas.escala.en(tm)) * this.camara.pistas.zoom.en(tm);
      const caras = this.nodos.filter((n) => n.cuerpo && n.cuerpo.cara && n.pistas.opacidad.en(tm) > 0.5).map((n) => { const q = this.proyecta(n.puntoEn(n.cuerpo.cara, tm), tm), r = 112 * n.cuerpo.cara.k * Math.abs(n.pistas.escala.en(tm)) * this.camara.pistas.zoom.en(tm); return { x: q.x - r, y: q.y - r * 0.85, w: r * 2, h: r * 1.95 }; });
      const cede = (k) => k.vida && !k.vida.fijo && k.vida.basta <= t0 + 0.02; // ya se leyo: si molesta, se va
      let mejor = null;
      for (const [bx, by, costo] of opciones) {
        const x = limitar(bx, x0, Math.max(x0, x1)), y = limitar(by, y0, Math.max(y0, y1));
        let c = costo + Math.abs(x - bx) * 0.2 + Math.abs(y - by) * 1.2;
        if (x < cab.x + medio && x + w > cab.x - medio && y + h > cab.y - 36 && y < menton + 36) c += 160; // pegado al pelo o al menton no se ve la cola, que dice quien habla
        for (const k of this.cajas) {
          if (k.t1 <= t0 + 0.05 || k.t0 >= t1) continue;
          const sx = Math.min(x + w, k.x + k.w) - Math.max(x, k.x), sy = Math.min(y + h, k.y + k.h) - Math.max(y, k.y);
          if (sx > 0 && sy > 0) c += cede(k) ? 25 : 400 + (sx * sy) / 60;
        }
        for (const k of caras) {
          const sx = Math.min(x + w, k.x + k.w) - Math.max(x, k.x), sy = Math.min(y + h, k.y + k.h) - Math.max(y, k.y);
          if (sx > 0 && sy > 0) { const parte = (sx * sy) / (k.w * k.h); c += parte * 1600 + (parte > 0.04 ? 140 : 0); } // tapar una cara es peor que achicar la letra
        }
        if (!mejor || c < mejor.c) mejor = { x, y, c };
      }
      return { ...mejor, letra, w, h };
      };
      // arranca con la letra mas grande y la achica solo si asi tapa menos
      let sitio = null; for (const k of o.letra ? [1] : [1, 0.91, 0.83, 0.75]) { const s = { ...ubica(mide(grande * k)), k }; if (!sitio || s.c < sitio.c - 60) sitio = s; if (sitio.c < 130) break; }
      mide(grande * sitio.k); const { x, y, w, h, letra } = sitio;
      const vida = { t0, t1, minimo: o.minimo || 0, quien: actor, fijo: o.queda !== undefined }, lugar = { x, y, w, h, t0, t1, vida };
      vida.basta = (o.leida || t0) + Math.min(0.9, Math.max(0.36, 0.34 + texto.length * 0.012));
      for (const k of this.cajas) if (k.vida && !k.vida.fijo && k.t0 < t0 && k.t1 > t0 && k.vida.basta <= t0 + 0.02 && x < k.x + k.w && x + w > k.x && y < k.y + k.h && y + h > k.y) k.vida.corta(t0);
      this.cajas.push(lugar);
      tx.style.transform = `translate(${x + padX}px,${(y + padY + centraTinta(tx)).toFixed(1)}px)`;
      const [fondo, pico, extra] = [svg.querySelector('.f'), svg.querySelector('.p'), svg.querySelector('g')];
      const color = o.color || 'var(--papel)';
      for (const p of [fondo, pico]) { p.setAttribute('fill', color); p.setAttribute('stroke', 'var(--tinta)'); p.setAttribute('stroke-width', 8); p.setAttribute('stroke-linejoin', 'round'); }
      if (tipo === 'susurro') fondo.setAttribute('stroke-dasharray', '16 13');
      // hacia donde apunta el pico: la coronilla si el globo esta arriba, el menton si esta abajo, el cachete si esta al costado
      const men0 = this.proyecta(actor.mentonEn(tm), tm), modo = y + h <= cab.y + 34 ? 'arriba' : y >= men0.y - 34 ? 'abajo' : x + w / 2 < cab.x ? -1 : 1;
      const azar = generador(this.H.semilla + Math.round(t0 * 1000));
      const grito = tipo === 'grito' ? trazoGrito(x, y, w, h, azar) : null, pulso = this.H.estiloTrazo === 'limpio' ? null : Array.from({ length: 8 }, () => azar());
      if (grito) { fondo.setAttribute('d', grito); pico.remove(); }
      if (tipo === 'piensa') pico.remove();
      this.cuadros.push((t) => {
        const vis = t >= t0 && t < vida.t1;
        caja.style.visibility = vis ? '' : 'hidden';
        if (!vis) return;
        const lado = typeof modo === 'number', c = this.proyecta(modo === 'arriba' ? actor.coronillaEn(t) : modo === 'abajo' ? actor.mentonEn(t) : actor.cacheteEn(modo, t), t);
        // el pico apunta a la cabeza pero nunca se estira de mas
        const cx = lado ? (modo < 0 ? x + w : x) : limitar(c.x, x + 60, x + w - 60);
        const bordeY = lado ? limitar(c.y, y + 40, y + h - 40) : modo === 'arriba' ? y + h : y;
        const largo = Math.hypot(c.x - cx, c.y - bordeY) || 1, tope = Math.max(8, Math.min(largo - 14, lado ? 60 : 96));
        let px = cx + ((c.x - cx) / largo) * tope, py = bordeY + ((c.y - bordeY) / largo) * tope;
        if (lado) { const s = modo < 0 ? 1 : -1, sale = Math.max(24, (px - cx) * s); px = cx + s * sale; py = limitar(py, bordeY - sale * 1.1, bordeY + sale * 1.1); }
        else { const s = modo === 'arriba' ? 1 : -1, sale = Math.max(26, (py - bordeY) * s); py = bordeY + s * sale; px = limitar(px, cx - sale * 1.4, cx + sale * 1.4); }
        if (tipo === 'piensa') {
          fondo.setAttribute('d', trazoGlobo(x, y, w, h, 90, x + w / 2, y + h, pulso && pulso.map((v) => v * 0.5)));
          extra.innerHTML = [[0.36, 21], [0.68, 14], [0.94, 8]].map(([k, r]) => `<circle cx="${cx + (px - cx) * k}" cy="${bordeY + 16 + (py - bordeY) * k}" r="${r}" fill="${color}" stroke="var(--tinta)" stroke-width="7"/>`).join('');
        } else if (!grito) fondo.setAttribute('d', trazoGlobo(x, y, w, h, 46, px, py, pulso));
        const e = limitar((t - t0) / 0.24, 0, 1), s = vida.seco ? 1 : limitar((vida.t1 - t) / 0.12, 0, 1);
        const k = CURVAS.rebote(e) * (0.86 + 0.14 * s);
        caja.style.transform = `translate(${px}px,${py}px) scale(${k.toFixed(4)}) translate(${-px}px,${-py}px)`;
        caja.style.opacity = s < 1 ? s.toFixed(3) : '';
        spans.forEach((sp, i) => { const p = linea.palabras[i]; sp.style.opacity = !p || t >= t0 + p.t * o.ritmo - 0.03 ? 1 : 0; });
      });
      const dicho = { tipo: 'globo', estilo: tipo, rapido: !!o.rapido, leida: o.leida || t0, texto: textoPlano(texto), t0, t1, el: tx, letra, escena: this.nombre, quien: actor.nombre, marco: { x, y, w, h }, modo, cola: grito ? null : typeof modo === 'number' ? 99 : Math.round(modo === 'arriba' ? cab.y - y - h : y - menton) }; this.H.textos.push(dicho);
      vida.corta = (t) => { vida.t1 = lugar.t1 = dicho.t1 = t; vida.seco = true; }; (this.globos ??= []).push(vida);
      return { x, y, w, h };
    }

    /* --- particulas: funcion pura del tiempo sobre un lienzo --- */
    particulas(tipo, o = {}) {
      const T = elegir({ confeti: 1, copos: 1, corazones: 1, gotas: 1, estrellas: 1, vapor: 1, chispas: 1 }, tipo, 'la particula') && tipo;
      const lienzo = crear('canvas', '', o.enMundo ? this.mundo : this.pantalla);
      lienzo.width = W; lienzo.height = H; lienzo.style.zIndex = o.capa || 60;
      const g = lienzo.getContext('2d');
      const t0 = this.tiempo(o.en), dura = o.dura || (T === 'copos' || T === 'vapor' ? 9999 : 2.2), n = o.cantidad || (T === 'copos' ? 70 : T === 'chispas' ? 22 : 60);
      const az = generador(this.H.semilla + Math.round(t0 * 997) + n);
      const colores = o.colores || { confeti: ['#e4572e', '#f2c14e', '#7cc6b0', '#fff6e6', '#d7577e'], copos: ['#ffffff'], corazones: ['#e4476a', '#ff7d92'], gotas: ['#bfe3f2'], estrellas: ['#ffe9a8'], vapor: ['#ffffff'], chispas: ['#fff3c4', '#f2c14e'] }[T];
      const px = o.x === undefined ? W / 2 : o.x, py = o.y === undefined ? H / 2 : o.y;
      const P = Array.from({ length: n }, () => ({ a: az(), b: az(), c: az(), d: az(), e: az(), col: colores[Math.floor(az() * colores.length)] }));
      const corazon = (r) => { g.beginPath(); g.moveTo(0, r * 0.9); g.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.8, -r * 1.2, 0, -r * 0.45); g.bezierCurveTo(r * 0.8, -r * 1.2, r * 1.5, -r * 0.1, 0, r * 0.9); g.fill(); };
      const estrella = (r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, k = i % 2 ? r * 0.36 : r; g.lineTo(Math.cos(a) * k, Math.sin(a) * k); } g.fill(); };
      let sucio = false;
      this.cuadros.push((t) => {
        const q = t - t0;
        if (q < 0 || q > dura) { if (sucio) { g.clearRect(0, 0, W, H); sucio = false; } return; }
        g.clearRect(0, 0, W, H); sucio = true;
        for (const p of P) {
          g.save(); g.fillStyle = p.col;
          if (T === 'confeti') {
            const v = 900 + p.a * 1100, ang = -Math.PI / 2 + (p.b - 0.5) * 1.9;
            g.translate(px + Math.cos(ang) * v * q * 0.62 + Math.sin(q * 5 + p.c * 6) * 26, py + Math.sin(ang) * v * q * 0.8 + 1050 * q * q);
            g.rotate(q * (p.d * 12 - 6)); g.scale(1, Math.cos(q * (6 + p.e * 8))); g.globalAlpha = limitar((dura - q) / 0.4, 0, 1); g.fillRect(-13, -8, 26, 16);
          } else if (T === 'copos') {
            const v = 60 + p.a * 130; g.globalAlpha = 0.35 + p.d * 0.6;
            g.translate((p.b * W * 1.2 + Math.sin(q * (0.4 + p.c) + p.a * 9) * 60 + W * 1.2) % (W * 1.2) - W * 0.1, (p.e * H * 1.1 + v * (q + 30)) % (H * 1.1) - H * 0.05);
            g.beginPath(); g.arc(0, 0, 3 + p.d * 8, 0, 7); g.fill();
          } else if (T === 'corazones') {
            const r = q - p.a * dura * 0.6; if (r > 0 && r < 1.5) { g.globalAlpha = limitar((1.5 - r) / 0.5, 0, 1); g.translate(px + (p.b - 0.5) * 460 + Math.sin(r * 4 + p.c * 6) * 30, py - r * (240 + p.d * 220)); g.rotate((p.e - 0.5) * 0.6); corazon(18 + p.d * 24); }
          } else if (T === 'gotas' || T === 'chispas') {
            const v = 380 + p.a * 620, ang = p.b * 6.283; g.globalAlpha = limitar((0.75 - q) / 0.3, 0, 1);
            g.translate(px + Math.cos(ang) * v * q, py + Math.sin(ang) * v * q + (T === 'gotas' ? 1500 : 200) * q * q);
            if (T === 'gotas') { g.beginPath(); g.arc(0, 0, 7 + p.d * 11, 0, 7); g.fill(); } else estrella(12 + p.d * 24);
          } else if (T === 'estrellas') {
            g.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(q * (1 + p.a * 2) + p.b * 9)); g.translate(p.c * W, p.d * H * (o.alto || 0.5)); estrella(5 + p.e * 13);
          } else if (T === 'vapor') {
            const r = (q * 0.32 + p.a) % 1; g.globalAlpha = Math.sin(Math.PI * r) * 0.2; g.translate(px + (p.b - 0.5) * (o.ancho || 380) + Math.sin(r * 5 + p.c * 6) * 34, py - r * 360); g.beginPath(); g.arc(0, 0, 30 + r * 70 * p.d + 14, 0, 7); g.fill();
          }
          g.restore();
        }
      });
      return this;
    }

    /* --- sonido --- */
    musica(animo, o = {}) { this.H.pistas.musica.push({ animo, t: this.tiempo(o.en), volumen: o.volumen === undefined ? 1 : o.volumen }); return this; }
    silencio(o = {}) { return this.musica(null, o); }
    /* en: 'corte' lo hace pegar justo cuando termina la escena, contando lo que tarda ese sonido en pegar */
    sonido(nombre, o = {}) {
      const corte = o.en === 'corte', s = { nombre, t: corte ? 0 : this.tiempo(o.en), volumen: o.volumen === undefined ? 1 : o.volumen, tono: o.tono || 1 };
      if (corte) { s.corte = true; Object.defineProperty(s, 't', { get: () => this.fin, enumerable: true }); }
      this.H.pistas.sonidos.push(s); return this;
    }
    /* Sonido de fondo que se sostiene: se repite solo hasta que termina la escena, o lo que diga dura. sigue: true lo lleva a la escena que viene (un numero, a cuantas). */
    ambiente(nombre, o = {}) { const t = this.tiempo(o.en); this.H.pistas.sonidos.push({ nombre, t, volumen: o.volumen === undefined ? 0.3 : o.volumen, tono: o.tono || 1, bucle: true, hasta: o.dura ? t + o.dura : null, sigue: Number(o.sigue) || 0, escena: this }); if (o.dura) this.ocupa(t + o.dura); return this; }
    efecto(nombre, t, volumen) { if (this.H.o.efectos !== false) this.H.pistas.sonidos.push({ nombre, t, volumen, tono: 1, auto: true }); }

    cierra() {
      const fin = this.o.dura ? this.inicio + this.o.dura : Math.max(this.finMin, this.cursor) + (this.o.cola === undefined ? 0.25 : this.o.cola);
      this.fin = fin;
      this.el.style.display = 'none'; this.visible = false;
      return fin;
    }
    dibuja(t, esperas) {
      const c = this.camara.pistas;
      const z = c.zoom.en(t), r = c.rot.en(t);
      this.mundo.style.transform = `translate(${W / 2}px,${H / 2}px) scale(${z.toFixed(4)})${r ? ` rotate(${r.toFixed(3)}deg)` : ''} translate(${(-c.x.en(t)).toFixed(2)}px,${(-c.y.en(t)).toFixed(2)}px)`;
      for (const n of this.nodos) { const v = n.aplica(t); if (v && n.anima) n.anima(t); }
      for (const f of this.cuadros) f(t, esperas);
      if (this.H.mano) this.H.mano(this, t, z);
    }
  }

  /* ---------- transiciones: un telon por encima del corte, no cambian los tiempos ---------- */
  const TRANSICIONES = {
    corte: null,
    derrite: { d: 0.5, pinta(p, color, az) { // p: 0 a 1 cubre, 1 a 2 descubre
      const n = 7, a = W / n, r = a * 0.34, s = a / 2 - r, y1 = -560 + CURVAS.lineal(Math.min(1, p)) * (H + 700), y0 = -140 + Math.max(0, p - 1) * (H + 420);
      let d = `M0,${y0.toFixed(1)}`;
      for (let i = 0; i < n; i++) { const k = (az[i] - 0.5) * 150; d += `q${a / 4},${k.toFixed(1)} ${a / 2},0t${a / 2},0`; }
      d += `V${y1.toFixed(1)}`;
      for (let i = n - 1; i >= 0; i--) { const L = 70 + az[(i * 3 + 1) % 10] * 430; d += `v${L.toFixed(1)}a${r},${r} 0 0 1 ${-2 * r},0V${y1.toFixed(1)}a${s},${s} 0 0 0 ${-2 * s},0`; }
      return `<path d="${d}Z" fill="${color}"/>`;
    } },
    iris: { d: 0.36, pinta(p, color, az, o) {
      const r = (p < 1 ? 1 - CURVAS.entra(p) : CURVAS.sale(p - 1)) * 1180, x = o.x || W / 2, y = o.y || H * 0.52;
      return `<path fill-rule="evenodd" fill="${color}" d="M-9,-9H${W + 9}V${H + 9}H-9ZM${x - r},${y}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0Z"/>`;
    } },
    barrido: { d: 0.3, pinta(p, color) {
      const x = -W * 1.5 + CURVAS.suave(p / 2) * W * 3; // cruza la pantalla en diagonal
      return `<path fill="${color}" d="M${x - 300},-10H${x + W * 1.3}L${x + W * 1.3 - 300},${H + 10}H${x - 600}Z"/>`;
    } },
    fundido: { d: 0.4, pinta: (p, color) => `<rect width="${W}" height="${H}" fill="${color}" opacity="${(p < 1 ? p : 2 - p).toFixed(3)}"/>` },
    destello: { d: 0.16, pinta: (p) => `<rect width="${W}" height="${H}" fill="#fff" opacity="${(p < 1 ? 0 : 1 - CURVAS.sale(p - 1)).toFixed(3)}"/>` },
  };

  /* tiempos por minuto de cada musica: los mismos de scripts/comun/musica.mjs */
  const TEMPOS = { picara: 112, tierna: 92, tango: 118, alegre: 124, cumbia: 96, nostalgia: 96, suspenso: 76, epica: 104, calma: 78 };

  /* ---------- historia ---------- */
  class Historia {
    constructor(o = {}) {
      this.o = o; this.titulo = o.titulo || document.title; this.fps = o.fps || 30;
      this.semilla = o.semilla || 11; this.azar = generador(this.semilla);
      this.estiloTrazo = elegir({ mano: 'mano', vivo: 'vivo', limpio: 'limpio' }, o.trazo || 'mano', 'el trazo');
      this.planes = []; this.escenas = []; this.textos = []; this.cargas = []; this.personajes = [];
      this.pistas = { musica: [], sonidos: [], voces: [], clips: [] }; this.avisos = new Map();
      vigilar(); revisa(this, 'historia', o); if (typeof o.portada !== 'number') revisa(this, 'portada', o.portada);
      this.nLinea = 0; this.dura = 0;
      this.narrador = { nombre: 'narrador', voz: { tono: 150, ritmo: 1.08, timbre: 1, ...(o.narrador || {}) } };
      this.escenario = crear('div', '', document.body); this.escenario.id = 'escenario';
      const m = window.MARCA || {}, P = window.Paletas || {}, mayus = o.mayusculas === undefined ? (m.conColores || m.decorado ? m.mayusculas : (P[o.paleta] || {}).mayusculas) : o.mayusculas;
      if (mayus) this.escenario.classList.add('mayusculas');
      if (o.paleta) elegir(P, o.paleta, 'la paleta');
      if (o.paleta && !m.conColores && !m.decorado) { window.PALETA = elegir(P, o.paleta, 'la paleta'); for (const [k, v] of Object.entries(window.PALETA.css)) document.documentElement.style.setProperty(k, v); }
      else if (!m.conColores && !m.decorado && getComputedStyle(document.documentElement).getPropertyValue('--acento').trim() === '#e4572e') this.avisa(`Sale con los colores de fabrica, los mismos de todas las historias. Sin kit de marca, elegi una paleta en historia({ paleta }): ${Object.keys(P).join(', ')}.`);
      if (o.musica) this.pistas.musica.push({ animo: o.musica, t: 0, volumen: o.volumenMusica === undefined ? 1 : o.volumenMusica });
    }
    /* Cuantos tiempos de la musica pasaron en el segundo t. La ultima se estira un poco para cerrar justo, como en musica.mjs. */
    pulso(t) {
      if (!this.dura) return t * 1.6; // todavia se esta armando
      this.compases ??= this.sonido().musica.map((m, i, l) => {
        const seg = m.fin - m.t, cola = m.animo === 'tango' ? 1.5 : 1.35; let neg = 60 / (TEMPOS[m.animo] || 100);
        if (TEMPOS[m.animo] && i === l.length - 1 && m.fin >= this.dura - 0.05 && seg > cola + neg * 2) neg = (seg - cola) / Math.max(2, Math.round((seg - cola) / neg));
        return { t: m.t, neg };
      });
      const c = this.compases.filter((m) => m.t <= t + 1e-6).pop(); return c ? (t - c.t) / c.neg : t * 1.6;
    }
    /* Cosas que no rompen la historia pero que quien la escribe quiere saber. */
    avisa(texto, nivel = 'ojo') { this.avisos.set(`${this.donde ? `En "${this.donde}", ` : ''}${texto}`, nivel); }
    personaje(nombre, def = {}) {
      if (!window.Personajes) falla('Falta cargar motor/personajes.js en index.html.');
      this.donde = ''; revisa(this, 'personaje', def, `personaje '${nombre}'`);
      const p = window.Personajes.definir(nombre, def), como = String(window.Personajes.CUERPOS[def.cuerpo]), gente = def.cuerpo === 'persona', con = (r) => Object.entries(window.Personajes.CUERPOS).filter(([k, f]) => k !== 'persona' && r.test(String(f))).map(([k]) => k).join(', ');
      if (def.rotulo && (gente ? !def.delantal : !/\brotulo\b/.test(como))) this.avisa(`personaje '${nombre}': ${gente ? 'el rotulo de una persona va en el delantal, y no tiene (delantal: true)' : `el cuerpo ${def.cuerpo} no muestra el rotulo. Lo muestran: ${con(/\brotulo\b/)}`}.`);
      if (def.textura && !/bocha\(|textura/.test(como)) this.avisa(`personaje '${nombre}': el cuerpo ${def.cuerpo} no lleva textura. La llevan: ${con(/bocha\(|textura/)}.`);
      if (gente && def.color && !def.ropa) this.avisa(`personaje '${nombre}': en una persona "color" no se ve. La ropa se pinta con "ropa" y la piel con "piel".`);
      this.personajes.push(p);
      return p;
    }
    /* Un personaje fijo del negocio: se define una vez en "elenco" de marca/marca.json y sale igual en todos los capitulos. */
    elenco(clave, cambios = {}) {
      const E = (window.MARCA || {}).elenco || {}, hay = Object.keys(E);
      if (!E[clave]) falla(hay.length ? `No existe "${clave}" en el elenco de la marca. Estan: ${hay.join(', ')}.` : `No hay elenco para buscar a "${clave}". Se arma en "elenco" de marca/marca.json y se aplica con nueva.mjs --actualizar, o se crea con h.personaje(nombre, {...}).`);
      const { nombre, es, ...def } = E[clave];
      return this.personaje(nombre || clave, { ...def, ...cambios });
    }
    escena(nombre, o, fn) {
      if (typeof o === 'function') { fn = o; o = {}; }
      if (typeof fn !== 'function') falla(`La escena "${nombre}" necesita una funcion: h.escena('${nombre}', {}, e => { ... }).`);
      this.donde = nombre; revisa(this, 'escena', o); if (o.entra) elegir(TRANSICIONES, o.entra, 'la transicion');
      this.planes.push({ nombre, o, fn });
      return this;
    }
    /* Una linea hablada: usa la voz real si existe en voces/voces.js y si no la estima. */
    linea(nombre, texto, quien, o) {
      const limpio = textoPlano(texto);
      const id = `${String(++this.nLinea).padStart(2, '0')}-${nombre.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '')}`;
      const con = window.VOCES || {}, modo = (o && o.modo) || 'normal', real = con[`${nombre}|${limpio}|${modo}`] || con[`${nombre}|${limpio}`], sirve = !!real;
      const base = window.Habla.silabear(texto, quien.voz);
      const k = sirve ? real.dura / base.dura : 1;
      const palabrasBrutas = String(texto).split(/\s+/).filter(Boolean);
      const palabras = base.palabras.map((p, i) => {
        const r = sirve && real.palabras && real.palabras.length === base.palabras.length ? real.palabras[i] : null;
        return { texto: palabrasBrutas[i] || p.texto, t: r ? r.t : p.t * k, d: r ? r.d : p.d * k };
      });
      return {
        id, real: sirve, dura: base.dura * k, palabras,
        silabas: base.silabas.map((s) => ({ ...s, t: s.t * k, d: s.d * k })),
        envolvente: sirve ? real.envolvente : null, fpsEnvolvente: sirve ? real.fps || 30 : 30,
        pista: { id, quien: nombre, texto: limpio, voz: quien.voz, archivo: sirve ? real.archivo : null, modo, indicacion: (o && o.indicacion) || '', ...(o && o.suena ? { suena: String(o.suena) } : {}) },
      };
    }
    async construye() {
      await document.fonts.ready;
      const familias = [...document.fonts].map((f) => f.load().catch(() => null));
      await Promise.all(familias);
      if (window.Personajes) await window.Personajes.precargar(this.personajes);
      if (window.MARCA && window.MARCA.logo) { const im = new Image(); im.src = window.MARCA.logo; await im.decode().catch(() => falla('No pude abrir el logo de marca.js. Volve a aplicar el kit: node scripts/marca.mjs <carpeta de la historia>.')); window.MARCA.logoProp = im.naturalWidth / im.naturalHeight; }
      if (!this.planes.length) falla('La historia no tiene escenas. Agrega al menos una con h.escena(nombre, {}, e => { ... }).');
      let t = 0;
      for (const plan of this.planes) {
        const e = new Escena(this, plan.nombre, plan.o, t);
        this.escenas.push(e);
        if (plan.o.musica) e.musica(plan.o.musica);
        plan.fn(e);
        await Promise.all(this.cargas.splice(0));
        // letreros y rotulos: con una letra ancha se achican hasta entrar en su lugar
        for (const x of e.el.querySelectorAll('text[data-ancho]')) { const l = x.getComputedTextLength(), hay = Number(x.dataset.ancho); if (l > hay) { const f = Number(x.getAttribute('font-size')), g = (f * hay) / l; x.setAttribute('font-size', g.toFixed(1)); x.setAttribute('y', (Number(x.getAttribute('y')) - (f - g) * 0.34).toFixed(1)); } }
        t = e.cierra();
      }
      this.dura = Math.round(t * this.fps) / this.fps;
      this.telon = crearSvg('', crear('div', 'telon', this.escenario));
      const az = Array.from({ length: 10 }, () => this.azar());
      this.cortes = this.escenas.slice(1).map((e) => ({ t: e.inicio, tipo: e.o.entra || 'corte', color: e.o.colorTransicion || 'var(--acento)', az, o: e.o })).filter((c) => TRANSICIONES[c.tipo]);
      for (const c of this.cortes) if (this.o.efectos !== false && c.tipo !== 'fundido') this.pistas.sonidos.push({ nombre: { derrite: 'splat', iris: 'whoosh', barrido: 'whoosh', destello: 'golpe' }[c.tipo], t: c.t - (c.tipo === 'destello' ? 0 : 0.28), volumen: 0.5, tono: 1, auto: true });
      if (this.o.grano !== false) this.grano();
      if (this.estiloTrazo !== 'limpio') await this.trazo();
      await Promise.all([...document.querySelectorAll('image')].map((i) => i.decode().catch(() => {})));
      await this.irA(0);
      return this.info();
    }
    /* Trazo de mano: corre apenas cada punto del dibujo con un ruido suave, asi las rectas no salen de regla. El ruido va pegado al
       decorado, para que no nade cuando se mueve la camara. No toca globos ni carteles, y deja quietos los logos y las fotos.
       'vivo' cambia el ruido ocho veces por segundo: la linea tiembla, como en un dibujo animado cuadro a cuadro. */
    async trazo() {
      this.escenario.classList.add('a-mano');
      const X0 = -1620, Y0 = -1440, AN = 4320, AL = 4800, an = AN / 8, al = AL / 8, vivo = this.estiloTrazo === 'vivo', fuerza = vivo ? 8 : 11;
      const c = document.createElement('canvas'); c.width = an; c.height = al;
      const g = c.getContext('2d'), im = g.createImageData(an, al), az = generador(4242), s = (v) => v * v * (3 - 2 * v);
      const capas = [[90 / 8, 0.72], [34 / 8, 0.28]].flatMap(([paso, peso]) => [0, 1].map((canal) => { const n = Math.ceil(al / paso) + 2; return { paso, peso, canal, n, r: Array.from({ length: n * n }, () => az()) }; }));
      for (let j = 0; j < al; j++) for (let i = 0; i < an; i++) {
        const v = [0, 0], q = (j * an + i) * 4;
        for (const { paso, peso, canal, n, r } of capas) {
          const u = i / paso, w = j / paso, a = Math.floor(u), b = Math.floor(w), fu = s(u - a), fw = s(w - b), k = b * n + a;
          v[canal] += peso * ((r[k] * (1 - fu) + r[k + 1] * fu) * (1 - fw) + (r[k + n] * (1 - fu) + r[k + n + 1] * fu) * fw);
        }
        im.data[q] = v[0] * 255; im.data[q + 1] = v[1] * 255; im.data[q + 2] = 128; im.data[q + 3] = 255;
      }
      g.putImageData(im, 0, 0);
      // dos filtros: el corto, y uno que ademas deja en cero el ruido donde hay un logo o una foto. Cada paso de mas cuesta tiempo en cada cuadro
      const campo = c.toDataURL(), QUIETOS = 3, gris = (i) => `<feFlood flood-color="rgb(128,128,128)" x="0" y="0" width="1" height="1" result="q${i}"/>`, lista = Array.from({ length: QUIETOS }, (_, i) => i);
      const previa = new Image(); previa.src = campo; await previa.decode();
      const filtro = (id, medio, mapa) => `<filter id="${id}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width="${W + 60}" height="${H + 60}" color-interpolation-filters="sRGB"><feImage href="${campo}" preserveAspectRatio="none" x="0" y="0" width="${AN}" height="${AL}" result="campo"/>${medio}<feDisplacementMap in="SourceGraphic" in2="${mapa}" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>`;
      const def = crearSvg(filtro('trazo-de-mano', '', 'campo') + filtro('trazo-con-logo', `${lista.map(gris).join('')}<feMerge result="mapa"><feMergeNode in="campo"/>${lista.map((i) => `<feMergeNode in="q${i}"/>`).join('')}</feMerge>`, 'mapa'), document.body);
      Object.assign(def.style, { position: 'absolute', width: 0, height: 0 });
      const imagenes = [...def.querySelectorAll('feImage')], corren = [...def.querySelectorAll('feDisplacementMap')], calma = [...def.querySelectorAll('feFlood')];
      const pone = (el, x, y, w, h) => { el.setAttribute('x', x.toFixed(1)); el.setAttribute('y', y.toFixed(1)); el.setAttribute('width', w.toFixed(1)); el.setAttribute('height', h.toFixed(1)); };
      for (const e of this.escenas) { e.reales = [...e.mundo.querySelectorAll('img, image, video, canvas')]; const v = crear('div', 'vineta'); e.lienzo.after(v); }
      this.mano = (e, t, z) => {
        const cx = e.camara.pistas.x.en(t), cy = e.camara.pistas.y.en(t), n = vivo ? Math.floor(t * 8 + 1e-6) : 0;
        const o = e.reales.length ? this.escenario.getBoundingClientRect() : null, k = o ? o.width / W : 1;
        const R = e.reales.map((el) => el.getBoundingClientRect()).filter((r) => r.width > 90 * k && r.right > o.left && r.left < o.right && r.bottom > o.top && r.top < o.bottom).sort((a, b) => b.width * b.height - a.width * a.height).slice(0, QUIETOS);
        const cual = R.length ? 1 : 0, an = AN * z, al = AL * z; // el ruido siempre cubre toda la pantalla, aunque la camara se vaya lejos
        pone(imagenes[cual], limitar(30 + W / 2 + (X0 - cx + ((n * 37) % 7 - 3) * (vivo ? 71 : 0)) * z, Math.min(0, W + 60 - an), 0), limitar(30 + H / 2 + (Y0 - cy + ((n * 23) % 5 - 2) * (vivo ? 83 : 0)) * z, Math.min(0, H + 60 - al), 0), Math.max(an, W + 60), Math.max(al, H + 60));
        corren[cual].setAttribute('scale', (fuerza * z).toFixed(2));
        if (cual) calma.forEach((el, i) => { const r = R[i] || R[0]; pone(el, (r.left - o.left) / k + 30, (r.top - o.top) / k + 30, r.width / k, r.height / k); });
        if (e.filtro !== cual) { e.lienzo.style.filter = `url(#${cual ? 'trazo-con-logo' : 'trazo-de-mano'})`; e.filtro = cual; }
      };
    }
    grano() { // textura de papel muy suave: saca el aspecto de vector recien exportado
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d'), im = g.createImageData(256, 256), az = generador(99);
      for (let i = 0; i < im.data.length; i += 4) { const v = az() > 0.5 ? 255 : 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = az() * 11; }
      g.putImageData(im, 0, 0);
      const el = crear('div', 'grano', this.escenario); el.style.backgroundImage = `url(${c.toDataURL()})`;
    }
    async irA(t) {
      t = limitar(t, 0, Math.max(0, this.dura - 1e-4));
      const esperas = [], ultima = this.escenas[this.escenas.length - 1];
      for (const e of this.escenas) {
        const va = t >= e.inicio - 1e-6 && (t < e.fin - 1e-6 || e === ultima);
        if (va !== e.visible) { e.el.style.display = va ? 'block' : 'none'; e.visible = va; }
        if (va) { this.actual = e; e.dibuja(t, esperas); }
      }
      let telon = '';
      for (const c of this.cortes) {
        const T = TRANSICIONES[c.tipo], p = (t - (c.t - T.d)) / T.d;
        if (p > 0 && p < 2) telon = T.pinta(p, c.color, c.az, c.o);
      }
      if (telon !== this.telonPuesto) { this.telon.innerHTML = telon; this.telonPuesto = telon; }
      // animaciones CSS puestas a mano en estilo.css: se congelan en el instante exacto
      for (const a of document.getAnimations()) {
        const esc = a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.escena');
        a.pause(); a.currentTime = Math.max(0, (t - (esc ? Number(esc.dataset.inicio) : 0)) * 1000);
      }
      if (esperas.length) await Promise.all(esperas);
      this.t = t;
    }
    info() {
      return {
        titulo: this.titulo, dura: this.dura, fps: this.fps, portada: this.portada(), maximo: this.o.maximo || 0, ancho: W, alto: H, zona: ZONA,
        escenas: this.escenas.map((e) => ({ nombre: e.nombre, inicio: e.inicio, fin: e.fin })),
      };
    }
    sonido() {
      const cambios = this.pistas.musica.slice().sort((a, b) => a.t - b.t);
      const musica = cambios.map((m, i) => ({ ...m, fin: i < cambios.length - 1 ? cambios[i + 1].t : this.dura })).filter((m) => m.animo && m.fin - m.t > 0.05);
      return { dura: this.dura, semilla: this.semilla, musica, sonidos: this.pistas.sonidos.filter((s) => s.t - (s.corte ? 0.02 : 0) < this.dura).map(({ escena, hasta, sigue, ...s }) => (s.bucle ? { ...s, hasta: Math.min(hasta || this.escenas[Math.min(this.escenas.length - 1, this.escenas.indexOf(escena) + (sigue || 0))].fin, this.dura) } : s)).sort((a, b) => a.t - b.t), voces: this.pistas.voces, clips: this.pistas.clips };
    }
    /* { en } cuenta desde el principio del video; con { escena, en }, desde que empieza esa escena. Negativo, desde el final: no se corre cuando las voces cambian los tiempos */
    portada() {
      const o = this.o.portada; if (o === undefined || o === null) return null;
      const p = typeof o === 'number' ? { en: o } : { en: 0, ...o };
      if (p.escena) { const E = this.escenas.find((x) => x.nombre === p.escena); if (!E) falla(`La portada pide la escena "${p.escena}" y no existe. Escenas: ${this.escenas.map((x) => x.nombre).join(', ')}.`); p.en = (p.en < 0 ? E.fin : E.inicio) + p.en; } else if (p.en < 0) p.en = this.dura + p.en;
      return p;
    }
    /* Portada: un cuadro del video con el titulo encima, dentro del cuadrado central que no recorta ninguna grilla. */
    async tapa() {
      const p = this.info().portada;
      this.quietos = true; // en la tapa nadie sale parpadeando
      await this.irA(p.en);
      this.destapa(); if (!p.titulo) return null;
      this.escenario.classList.add('tapa');
      const el = crear('div', 'texto titulo', this.escenario);
      ponerPalabras(el, p.titulo); cuidaResaltado(el, this.actual && this.actual.colorBase);
      ajustarLetra(el, { ancho: 860, alto: p.alto || 430, max: 210, min: 90 }); // alto: 190 lo deja en un renglon
      el.style.position = 'absolute';
      Object.assign(el.style, { zIndex: 9000, left: `${W / 2 - el.offsetWidth / 2}px`, top: `${p.y || 440}px` });
      const k = this.escalaVista || 1, r = el.getBoundingClientRect();
      const pisa = [...this.escenario.querySelectorAll('svg text')].map((x) => { const b = x.getBoundingClientRect(), s = Math.max(0, Math.min(r.right, b.right) - Math.max(r.left, b.left)) * Math.max(0, Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top)); return { texto: x.textContent.trim(), alto: b.height / k, parte: b.width * b.height ? s / (b.width * b.height) : 0 }; }).filter((x) => x.texto && x.alto > 70 && x.parte > 0.25)[0];
      this.tapaEl = el; return { x: W / 2 - el.offsetWidth / 2, y: p.y || 440, w: el.offsetWidth, h: el.offsetHeight, color: getComputedStyle(el).color, fuerte: this.resaltado(el), pisa: pisa ? pisa.texto : '' };
    }
    destapa() { this.quietos = false; if (this.tapaEl) this.tapaEl.remove(); this.tapaEl = null; this.escenario.classList.remove('tapa'); }
    /* Datos para la revision automatica: que texto hay, cuando y donde. */
    listaTextos() { return this.textos.map((x, i) => ({ i, tipo: x.tipo, marco: x.marco, modo: x.modo, cola: x.cola, estilo: x.estilo, rapido: x.rapido, texto: x.texto, t0: x.t0, t1: Math.min(x.t1, this.dura, (this.escenas.find((e) => e.nombre === x.escena && x.t0 >= e.inicio - 1e-6 && x.t0 < e.fin) || { fin: this.dura }).fin), leida: x.leida, letra: x.letra, escena: x.escena, quien: x.quien })); }
    listaActores() {
      const k = this.escalaVista || 1, t = this.t;
      return this.actual.nodos.filter((n) => n.hablas && n.el.style.visibility !== 'hidden').map((n) => {
        const caja = (el) => { const r = el.getBoundingClientRect(); return { x: r.left / k, y: r.top / k, w: r.width / k, h: r.height / k }; };
        const sinCara = n.q.cara.style.display === 'none'; // de espaldas, o una cosa que habla: cuenta el cuerpo
        const medida = () => { const p = (x, y) => this.actual.proyecta(n.puntoEn({ x, y }, t), t), a = p(-n.cuerpo.ancho / 2, -n.cuerpo.alto), b = p(n.cuerpo.ancho / 2, 0); return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) }; };
        return { nombre: n.nombre, sinCara, nucleo: sinCara && n.cuerpo.alto ? medida() : null, ...caja(sinCara ? n.q.cuerpo : n.q.cara), sombrero: n.q.som && n.q.som.childElementCount ? caja(n.q.som) : null, habla: n.hablas.some((h) => t >= h.t0 && t <= h.t0 + h.dura), muneco: n.comoMuneco(t) };
      });
    }
    /* como es el plano ahora: sirve para saber si la camara, el lugar o la luz cambian, y si alguna vez hay un primer plano */
    plano() {
      const e = this.actual, c = e.camara.pistas, t = this.t, luz = (e.luces || []).filter((x) => t >= x.t0 && t < x.t1).length;
      const caras = this.listaActores().filter((a) => !a.sinCara && a.w && a.x + a.w * 0.7 > 0 && a.x + a.w * 0.3 < W && a.y + a.h * 0.7 > 0 && a.y + a.h * 0.3 < H);
      return { lugar: `${e.nombre} ${e.lugarEn(t)} ${luz}`, escena: e.nombre, x: c.x.en(t), y: c.y.en(t), zoom: c.zoom.en(t), cara: Math.max(0, ...caras.map((a) => a.w)), fondo: e.lugarEn(t), caras: caras.map((a) => [a.x + a.w / 2, a.y + a.h / 2, a.w]), cima: this.cima() };
    }
    /* hasta donde llega, hacia arriba, lo que no es decorado ni globo: si queda por la mitad, arriba sobra pared */
    cima() {
      const e = this.actual, k = this.escalaVista || 1, t = this.t, Y = [];
      for (const n of e.nodos) { if (n.deco || !this.aLaVista(n) || this.textos.some((x) => x.el === n.el)) continue; const b = this.bulto(n); if (!b) continue; const w = Math.min(b.x1, W) - Math.max(b.x0, 0), h = Math.min(b.y1, H) - Math.max(b.y0, 0); if (w > 90 && h > 90 && (n.personaje || w * h > W * H * 0.06)) Y.push(b.y0); } // un papelito en la pared no llena nada
      for (const x of this.textos) if (x.el && x.tipo !== 'globo' && x.escena === e.nombre && t >= x.t0 && t < x.t1) { const r = x.el.getBoundingClientRect(); if (r.width) Y.push(r.top / k); }
      return Y.length ? Math.max(0, Math.round(Math.min(...Y))) : null;
    }
    /* gente sin piernas a la que se le ve el corte de abajo: parece que flota */
    flotando() {
      const nodos = this.actual.nodos, texto = (el) => this.textos.some((x) => x.el && x.el.contains(el)), suelo = this.actual.suelo;
      // con piernas: los pies se ven y estan mas arriba que donde empieza el piso del decorado
      const enLaPared = !suelo ? [] : nodos.filter((n) => n.personaje && n.personaje.cuerpo === 'persona' && n.personaje.piernas && n.el.style.visibility !== 'hidden' && +(n.el.style.opacity || 1) > 0.5 && n.posEn(this.t).y < suelo - 14).filter((n) => {
        const r = n.q.cuerpo.getBoundingClientRect(), k = this.escalaVista || 1; if (r.bottom > (H - 6) * k || r.bottom < 0 || !r.width) return false;
        const que = (x, y) => document.elementsFromPoint(x, y).find((q) => !texto(q) && nodos.some((m) => !m.deco && m.el.contains(q))), xs = [0.32, 0.4, 0.6, 0.68].map((f) => r.left + r.width * f).filter((x) => x > 0 && x < W * k);
        return xs.length > 1 && xs.some((x) => { const e = que(x, r.bottom - 12 * k); return !!e && n.el.contains(e); }) && !xs.some((x) => document.elementsFromPoint(x, r.bottom + 14 * k).some((q) => nodos.some((m) => m !== n && !m.deco && m.el.contains(q)))); // parada sobre algo: esta bien
      }).map((n) => `${n.nombre}#${suelo}`);
      return nodos.filter((n) => n.personaje && n.personaje.cuerpo === 'persona' && !n.personaje.piernas && n.el.style.visibility !== 'hidden' && +(n.el.style.opacity || 1) > 0.5).filter((n) => {
        const r = n.q.cuerpo.getBoundingClientRect(), k = this.escalaVista || 1, y = r.bottom - 9 * k;
        if (r.bottom > (H - 14) * k || r.bottom < 0) return false; // lo corta el borde: esta bien
        const ve = [0.3, 0.4, 0.5, 0.6, 0.7].map((f) => r.left + r.width * f).filter((x) => x > 0 && x < W * k).map((x) => { const e = document.elementsFromPoint(x, y).find((q) => !texto(q) && nodos.some((m) => m.el.contains(q))); return !!e && n.el.contains(e); });
        return ve.length > 2 && ve.filter(Boolean).length > ve.length * 0.6;
      }).map((n) => n.nombre).concat(enLaPared);
    }
    /* lo que un personaje lleva escrito y se ve a medias: lo corta el borde o lo tapa otro */
    rotulos() {
      const nodos = this.actual.nodos, k = this.escalaVista || 1, texto = (el) => this.textos.some((x) => x.el && x.el.contains(el));
      const llano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, ''), suNombre = (n, x) => { const p = llano(x).split(' ').filter((w) => w.length > 2), de = llano(`${n.nombre} ${n.personaje.nombre}`); return !p.length || p.every((w) => de.includes(w)); }; // el nombre del personaje no es una pista
      return nodos.filter((n) => n.personaje && n.q && n.q.cuerpo && n.el.style.visibility !== 'hidden' && +(n.el.style.opacity || 1) > 0.6).flatMap((n) => [...n.q.cuerpo.querySelectorAll('text[data-ancho]')].filter((el) => !suNombre(n, el.textContent)).slice(0, 4).map((el) => {
        const r = el.getBoundingClientRect(); if (r.height / k < 26 || !r.width) return null;
        const pts = this.renglon(el, [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.92]);
        const ve = pts.map(([x, y]) => { if (x < 0 || x > W * k || y < 0 || y > H * k) return 'el borde'; const m = this.encima(x, y, texto); return !m || m === n ? '' : m.nombre || 'algo que esta adelante'; });
        const tapa = ve.filter(Boolean); return { quien: n.nombre, ropa: n.personaje.cuerpo === 'persona', texto: el.textContent, visto: 1 - tapa.length / pts.length, tapa: tapa[0] || '' };
      })).filter(Boolean);
    }
    /* el nombre del negocio se lee: entero en el cuadro, de 40 px para arriba y sin nada adelante. El logo puesto como foto tambien cuenta */
    negocioALaVista() {
      const k = this.escalaVista || 1, llano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, ''), M = window.MARCA || {}, busca = llano(this.negocio || M.nombre); if (busca.length < 3) return null;
      const adentro = (r) => r.width > 0 && r.left >= -2 && r.right <= W * k + 2 && r.top >= -2 && r.bottom <= H * k + 2, nodos = this.actual.nodos;
      return nodos.filter((n) => this.aLaVista(n) || (n.deco && n.el.style.visibility !== 'hidden')).some((n) => (M.logo && n.el.querySelector && [n.el, ...n.el.querySelectorAll('img, image')].some((i) => String(i.src || (i.href || {}).baseVal || '').endsWith(M.logo) && adentro(i.getBoundingClientRect())))
        || [...(n.el.matches('.texto') ? [[n.el]] : []), ...[...n.el.querySelectorAll('text, .texto')].map((x) => [x]), ...[...new Set([...n.el.querySelectorAll('text')].map((x) => x.parentNode))].map((g) => [...g.children].filter((x) => x.tagName === 'text')).filter((l) => l.length > 1)].some((l) => { // un cartel puede llevar el nombre en dos renglones
          if (!llano(l.map((x) => x.textContent).join('')).includes(busca)) return false; const R = l.map((x) => x.getBoundingClientRect()); if (!R.every(adentro) || Math.max(...R.map((r) => r.height)) / k < 40) return false;
          return R.every((r) => [0.12, 0.35, 0.5, 0.65, 0.88].every((f) => { const q = document.elementsFromPoint(r.left + r.width * f, r.top + r.height / 2).map((x) => nodos.find((m) => m.el.contains(x) && this.solido(x, m.el))).find(Boolean); return !q || q === n; }));
        }));
    }
    /* todo lo que se ve de una pieza, en pixeles del video (un svg suelto mide 1x1: cuentan sus partes) */
    bulto(n) {
      const k = this.escalaVista || 1, partes = n.q ? [n.q.todo] : n.el.tagName === 'svg' ? [...n.el.children].filter((x) => x.getBoundingClientRect && x.tagName !== 'defs') : [n.el];
      const R = partes.map((x) => x.getBoundingClientRect()).filter((r) => r.width && r.height); if (!R.length) return null;
      return { x0: Math.min(...R.map((r) => r.left)) / k, y0: Math.min(...R.map((r) => r.top)) / k, x1: Math.max(...R.map((r) => r.right)) / k, y1: Math.max(...R.map((r) => r.bottom)) / k };
    }
    /* puntos a lo largo de un renglon dibujado, en la pantalla: siguen al texto aunque este girado */
    renglon(el, donde) { const b = el.getBBox(), T = el.getScreenCTM(); return donde.map((f) => { const p = new DOMPoint(b.x + b.width * f, b.y + b.height * 0.5).matrixTransform(T); return [p.x, p.y]; }); }
    solido(el, tope) { let o = 1; for (let q = el; q && q !== tope.parentNode; q = q.parentNode) { const c = getComputedStyle(q); o *= Number(c.opacity); if (q === el && c.fill !== 'none') o *= Number(c.fillOpacity); } return o > 0.55; }
    /* que pieza se ve en ese punto de la pantalla */
    encima(x, y, texto, yo) { const nodos = this.actual.nodos; for (const q of document.elementsFromPoint(x, y)) { if (yo && yo.contains(q)) return null; if (texto(q)) continue; const m = nodos.find((z) => z.el.contains(q)); if (m && this.solido(q, m.el)) return m; } return null; }
    aLaVista(n) { return n.el.style.visibility !== 'hidden' && +(n.el.style.opacity || 1) > 0.6; }
    /* lo escrito adentro de un dibujo de la historia (un papel, un cartel, una pantalla): si se ve entero, si lo tapa la app y si se sale de su papel */
    escritos() {
      const nodos = this.actual.nodos, k = this.escalaVista || 1, texto = (el) => this.textos.some((x) => x.el && x.el.contains(el));
      return nodos.filter((n) => !n.personaje && !n.deco && !n.el.classList.contains('ruido') && this.aLaVista(n) && !texto(n.el)).flatMap((n) => {
        const formas = [...n.el.querySelectorAll('path, rect, circle, ellipse, polygon')].filter((f) => getComputedStyle(f).fill !== 'none');
        // el papel es la figura pintada mas chica que tiene abajo el medio del texto. Se mide en el sistema del texto: el papel puede estar girado o cayendose
        const desborde = (el) => {
          const b = el.getBBox(), T = el.getScreenCTM(); if (!T || !b.width) return 0; let papel = null;
          for (const f of formas) {
            const F = f.getScreenCTM(); if (!F) continue; const M = T.inverse().multiply(F), c = new DOMPoint(b.x + b.width / 2, b.y + b.height / 2).matrixTransform(M.inverse()); if (!f.isPointInFill(c)) continue;
            const q = f.getBBox(), P = [[q.x, q.y], [q.x + q.width, q.y], [q.x, q.y + q.height], [q.x + q.width, q.y + q.height]].map(([x, y]) => new DOMPoint(x, y).matrixTransform(M)), x0 = Math.min(...P.map((p) => p.x)), x1 = Math.max(...P.map((p) => p.x)), al = Math.max(...P.map((p) => p.y)) - Math.min(...P.map((p) => p.y));
            if (al > b.height * 0.7 && x1 - x0 > b.width * 0.5 && (!papel || (x1 - x0) * al < papel.area)) papel = { x0, x1, area: (x1 - x0) * al };
          }
          return papel ? (Math.max(0, papel.x0 - b.x, b.x + b.width - papel.x1) * Math.hypot(T.a, T.b)) / k : 0;
        };
        return [...n.el.querySelectorAll('text')].slice(0, 12).map((el) => {
          const r = el.getBoundingClientRect(); if (r.height / k < 26 || !r.width || !el.textContent.trim()) return null;
          const pts = this.renglon(el, [0.07, 0.22, 0.36, 0.5, 0.64, 0.78, 0.93]);
          const ve = pts.map(([x, y]) => { if (x < 0 || x > W * k || y < 0 || y > H * k) return 'el borde'; const m = this.encima(x, y, texto, el); return !m || m === n ? '' : m.nombre || (m.deco ? 'el decorado' : 'otro dibujo'); }), tapa = ve.filter(Boolean);
          return { texto: el.textContent.trim(), visto: 1 - tapa.length / pts.length, tapa: tapa[0] || '', sale: desborde(el), app: [['por arriba', ZONA.arriba - r.top / k], ['por abajo', r.bottom / k - H + ZONA.abajo], ['por la izquierda', ZONA.izq - r.left / k], ['por la derecha', r.right / k - W + ZONA.der]].filter(([, px]) => px > 6).sort((a, b) => b[1] - a[1]).map(([l, px]) => [l, Math.round(px)])[0] || null };
        });
      }).filter(Boolean);
    }
    /* el filito de algo que quedo al lado y asoma por un borde, casi siempre en un primer plano */
    asoman() {
      return this.actual.nodos.filter((n) => !n.deco && this.aLaVista(n) && !n.el.classList.contains('ruido') && !this.textos.some((x) => x.el === n.el)).map((n) => {
        const b = this.bulto(n); if (!b || b.x1 - b.x0 < 110 || b.y1 - b.y0 < 110) return null;
        const vx = Math.min(b.x1, W) - Math.max(b.x0, 0), vy = Math.min(b.y1, H) - Math.max(b.y0, 0); if (vx <= 3 || vy <= 3) return null;
        const c = n.q && n.q.cara ? n.q.cara.getBoundingClientRect() : null, k = this.escalaVista || 1, sinCara = c && c.width > 0 && (c.right < 0 || c.left > W * k) && this.actual.camara.pistas.zoom.en(this.t) < 1.12; // en un plano abierto, solo un brazo o un hombro tambien es un descuido; en uno cerrado es el vecino
        const de = vx < (sinCara ? 150 : 56) && vy > 70 ? [vx, b.x0 < 0 ? 'izquierdo' : 'derecho'] : vy < 56 && vx > 70 ? [vy, b.y0 < 0 ? 'de arriba' : 'de abajo'] : null;
        return de && { quien: n.nombre || 'un dibujo', px: Math.round(de[0]), lado: de[1] };
      }).filter(Boolean);
    }
    /* a quien habla le tapan la boca o los ojos (un mueble, otro personaje, su propia mano) o se los corta el borde */
    tapadas(quien) {
      const nodos = this.actual.nodos, k = this.escalaVista || 1, texto = (el) => this.textos.some((x) => x.el && x.el.contains(el));
      return nodos.filter((n) => n.hablas && n.nombre === quien && n.el.style.visibility !== 'hidden' && n.q.cara.style.display !== 'none').flatMap((n) => {
        const medio = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, u = n.q.cara.getBoundingClientRect().width / 11, conMano = n.pistas.tapa.en(this.t) > 0.4;
        return [['la boca', [n.q.piezas ? n.q.piezas.fauces : n.q.boca]], ['los ojos', [n.q.pupI, n.q.pupD]]].flatMap(([que, partes]) => {
          const pts = partes.flatMap((el) => { const [x, y] = medio(el); return [[x, y], [x - u, y], [x + u, y], [x, y - u * 0.6], [x, y + u * 0.6]]; }), fuera = pts.filter(([x, y]) => x < 8 * k || x > (W - 8) * k || y < 8 * k || y > (H - 8) * k).length;
          if (fuera > pts.length * 0.4) return [{ que, corta: true }];
          const culpables = pts.map(([x, y]) => {
            const e = document.elementsFromPoint(x, y).find((q) => { const m = !texto(q) && nodos.find((z) => z.el.contains(q)); return m && this.solido(q, m.el); });
            if (!e) return null; if (n.el.contains(e)) return e.closest('.brazos, .manos') && !conMano ? 'su propia mano' : null;
            const c = e.getBoundingClientRect(); if (c.width > W * k * 0.95 && c.height > H * k * 0.95) return null; // un destello o la luz apagada, no algo delante
            const m = nodos.find((z) => z.el.contains(e)); return (m && m.nombre) || 'algo que esta adelante';
          }).filter(Boolean);
          return culpables.length > pts.length * 0.5 ? [{ que, quien: culpables[0] }] : [];
        });
      });
    }
    resaltado(el) {
      const k = this.escalaVista || 1, fu = [...el.querySelectorAll('.fuerte')], q = fu.map((f) => f.getBoundingClientRect()); if (!q.length) return null;
      const x0 = Math.min(...q.map((c) => c.left)), y0 = Math.min(...q.map((c) => c.top));
      return { x: x0 / k, y: y0 / k, w: (Math.max(...q.map((c) => c.right)) - x0) / k, h: (Math.max(...q.map((c) => c.bottom)) - y0) / k, color: getComputedStyle(fu[0]).color, dice: fu.map((f) => f.textContent.trim()).join(' ') };
    }
    cajaTexto(i) {
      if (this.textos[i].tipo === 'ruido') return { ...this.textos[i].marco, marco: this.textos[i].marco, color: '', fondo: '', visible: true };
      const el = this.textos[i].el, r = el.getBoundingClientRect(), k = this.escalaVista || 1;
      return { fuerte: this.resaltado(el), x: r.left / k, y: r.top / k, w: r.width / k, h: r.height / k, marco: this.textos[i].marco || null, color: getComputedStyle(el).color, fondo: getComputedStyle(el).backgroundColor, visible: r.width > 0 && getComputedStyle(el).visibility !== 'hidden' };
    }
  }

  /* ---------- vista previa con reproductor ---------- */
  function reproductor(h) {
    const esc = h.escenario;
    const encajar = () => { const k = Math.min(innerWidth / W, innerHeight / H); h.escalaVista = k; esc.style.transform = `translate(${Math.max(0, (innerWidth - W * k) / 2)}px,0) scale(${k})`; };
    encajar(); addEventListener('resize', encajar);
    const m = crear('div', '', document.body); m.id = 'mandos';
    m.innerHTML = '<button id="play">Reproducir</button> <button id="verzonas">Zonas</button><input id="barra" type="range" min="0" step="0.01" aria-label="Tiempo"><div id="reloj"></div><ul></ul>';
    const [play, zonas, barra, reloj, lista] = ['#play', '#verzonas', '#barra', '#reloj', 'ul'].map((s) => m.querySelector(s));
    barra.max = h.dura;
    const audio = new Audio('salida/audio.wav'); audio.preload = 'auto';
    let hayAudio = false; audio.addEventListener('canplaythrough', () => { hayAudio = true; if (!andando) pinta(Number(barra.value)); }, { once: true });
    h.escenas.forEach((e) => { const li = crear('li', '', lista); li.tabIndex = 0; li.innerHTML = `<span></span><span>${e.inicio.toFixed(1)} s</span>`; li.firstChild.textContent = e.nombre; li.onclick = () => ir(e.inicio); li.onkeydown = (k) => { if (k.key === 'Enter') ir(e.inicio); }; });
    let andando = false, base = 0, reloj0 = 0;
    const pinta = (t) => { h.irA(t); barra.value = t; reloj.textContent = `${t.toFixed(2)} / ${h.dura.toFixed(2)} s${hayAudio ? '' : ' (sin audio: renderiza una vez)'}`; [...lista.children].forEach((li, i) => li.classList.toggle('va', h.escenas[i] === h.actual)); };
    const ir = (t) => { base = t; reloj0 = performance.now(); if (hayAudio) audio.currentTime = t; pinta(t); };
    const paso = () => { if (!andando) return; const t = hayAudio ? audio.currentTime : base + (performance.now() - reloj0) / 1000; if (t >= h.dura) { andando = false; play.textContent = 'Reproducir'; esc.classList.remove('corriendo'); ir(0); audio.pause(); return; } pinta(t); requestAnimationFrame(paso); };
    play.onclick = () => { andando = !andando; play.textContent = andando ? 'Pausar' : 'Reproducir'; esc.classList.toggle('corriendo', andando); if (andando) { base = Number(barra.value); reloj0 = performance.now(); if (hayAudio) { audio.currentTime = base; audio.play(); } paso(); } else audio.pause(); };
    barra.oninput = () => ir(Number(barra.value));
    zonas.onclick = () => { const z = document.getElementById('zonas'); if (z) z.remove(); else mostrarZonas(h); };
    addEventListener('keydown', (k) => { if (k.code === 'Space' && k.target.tagName !== 'BUTTON') { k.preventDefault(); play.click(); } });
    ir(0);
  }
  function mostrarZonas(h) {
    const z = crear('div', '', h.escenario); z.id = 'zonas';
    z.innerHTML = `<svg width="${W}" height="${H}"><path fill-rule="evenodd" fill="rgba(255,0,80,.28)" d="M0,0H${W}V${H}H0ZM${ZONA.izq},${ZONA.arriba}V${H - ZONA.abajo}H${W - ZONA.der}V${ZONA.arriba}Z"/></svg>`;
  }

  /* ---------- arranque ---------- */
  let unica = null;
  window.Motor = { Nodo, Pista, CURVAS, ZONA, W, H, crear, crearSvg, elegir, falla, limitar, generador, ErrorHistoria };
  window.historia = (o) => { if (unica) falla('Ya hay una historia en esta pagina: historia() se llama una sola vez.'); unica = new Historia(o); return unica; };
  window.__listo = new Promise((ok, mal) => {
    let previo = null;
    addEventListener('error', (e) => { if (!previo) previo = e.error || new Error(e.message); });
    addEventListener('load', async () => {
      try {
        if (previo) throw previo;
        if (!unica) falla('historia.js no creo ninguna historia. Tiene que empezar con: const h = historia({ titulo: "..." });');
        const info = await unica.construye();
        window.__irA = (t) => unica.irA(t); window.__sonido = () => unica.sonido(); window.__textos = () => unica.listaTextos();
        window.__caja = (i) => unica.cajaTexto(i); window.__actores = () => unica.listaActores(); window.__flotando = () => unica.flotando(); window.__negocio = () => unica.negocioALaVista(); window.__tapadas = (q) => unica.tapadas(q); window.__avisos = () => [...unica.avisos]; window.__plano = () => unica.plano(); window.__rotulos = () => unica.rotulos(); window.__escritos = () => unica.escritos(); window.__asoman = () => unica.asoman(); window.__tapaSinLetra = (si) => unica.tapaEl && (unica.tapaEl.style.color = si ? 'transparent' : '', unica.tapaEl.classList.toggle('sin-letra', si)); window.__zonas = () => mostrarZonas(unica); window.__tapa = () => unica.tapa(); window.__destapa = () => unica.destapa();
        window.__ocultarTexto = (i, si) => { unica.textos[i].el.style.color = si ? 'transparent' : ''; unica.textos[i].el.classList.toggle('sin-letra', si); };
        if (!EN_RENDER) reproductor(unica);
        ok(info);
      } catch (err) {
        if (!EN_RENDER) { const f = crear('div', '', document.body); f.id = 'fallo'; f.textContent = `La historia tiene un error:\n\n${err.message}\n\n${err.stack || ''}`; }
        mal(err);
      }
    });
  });
  window.__listo.catch(() => {});
})();
