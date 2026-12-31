// capas.js: textos, logo y placas que van encima del video. Todo es funcion pura del cuadro: __armar(plan) dice que se ve en cada uno
// y __ir(f) lo dibuja. editar.mjs saca una foto nueva solo cuando la clave cambia; el resto repite la anterior.
(() => {
  const E = document.getElementById('escenario'), R = document.documentElement.style, CX = 504, ANCHO = 768, ARRIBA = 300, ABAJO = 1236; // zona segura: x 120 a 888, y 288 a 1248
  const el = (tag, clase, padre = E) => { const n = document.createElement(tag); n.className = clase; padre.append(n); return n; };
  let capas = [], n = 0, tapa = null;

  /* ---------- color ---------- */
  const rgb = (h) => { const x = h.replace('#', ''), y = x.length === 3 ? x.replace(/./g, '$&$&') : x; return [0, 2, 4].map((i) => parseInt(y.slice(i, i + 2), 16)); };
  const lumDe = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }, lum = (h) => lumDe(rgb(h));
  const contraste = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const elegir = (fondo, opciones, minimo) => opciones.find((c) => contraste(lum(c), lum(fondo)) >= minimo) || opciones.slice().sort((a, b) => contraste(lum(b), lum(fondo)) - contraste(lum(a), lum(fondo)))[0];
  /* guarda del envase o del local: una franja que se repite */
  function guarda({ dibujo, color, color2 }, k) {
    const d = { rombos: ['90 150', `<path d="M45 6 82 75 45 144 8 75z"/>`], lunares: ['100 150', '<circle cx="25" cy="42" r="19"/><circle cx="75" cy="108" r="19"/>'], rayas: ['90 150', '<path d="M0 0h45v150H0z"/>'], ondas: ['120 150', '<path d="M0 95c30-50 60-50 60 0s30 50 60 0v55H0z"/>'] }[dibujo];
    if (!d) return null; const [w, h] = d[0].split(' ');
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path fill="${color}" d="M0 0h${w}v${h}H0z"/><g fill="${color2}">${d[1]}</g></svg>`)}") 0 0 / ${w * k}px ${h * k}px repeat-x`;
  }

  /* ---------- texto ---------- */
  /* *asi* va destacado; una barra vertical o un Enter cortan el renglon */
  function escribir(nodo, texto) {
    let fuerte = false; const r = [];
    texto.split(/\s*(?:\||\n)\s*/).forEach((l, i) => {
      if (i) nodo.append(document.createElement('br'));
      for (const w of l.split(/\s+/).filter(Boolean)) {
        const abre = /^[¿¡"'(«“]*\*/.test(w), cierra = /\*[^\p{L}\p{N}]*$/u.test(w) && !(abre && w.indexOf('*') === w.lastIndexOf('*')); if (abre) fuerte = true;
        const s = document.createElement('span'); s.className = 'pal' + (fuerte ? ' fuerte' : ''); s.textContent = w.replace(/\*/g, ''); if (cierra) fuerte = false;
        if (nodo.lastChild && nodo.lastChild.nodeName !== 'BR') nodo.append(' '); nodo.append(s); r.push(s);
      }
    });
    return r;
  }
  function ajustar(nodo, max, min, alto, ancho = ANCHO) { // la letra mas grande que entra
    nodo.style.maxWidth = ancho + 'px'; let t = max; for (; t > min; t -= 3) { nodo.style.fontSize = t + 'px'; if (nodo.scrollWidth <= ancho + 1 && nodo.offsetHeight <= alto && [...nodo.querySelectorAll('.pal')].every((p) => p.offsetWidth <= ancho)) break; } nodo.style.fontSize = t + 'px';
    const a = forma(nodo); for (let k = t - 3; k >= Math.max(min, t * 0.78); k -= 3) { nodo.style.fontSize = k + 'px'; const b = forma(nodo); if (b.parejo >= 0.4 && (a.parejo < 0.4 || b.lineas < a.lineas)) return k; } // un poco mas chico, si asi entra en menos renglones o no queda una palabrita sola
    nodo.style.fontSize = t + 'px'; return t;
  }
  const forma = (nodo) => { const L = new Map(); for (const p of nodo.querySelectorAll('.pal')) L.set(p.offsetTop, (L.get(p.offsetTop) || 0) + p.offsetWidth); return { lineas: L.size, parejo: Math.min(...L.values()) / Math.max(...L.values()) }; };
  const lugar = (nodo, donde, dy = 0) => { const h = nodo.offsetHeight, w = nodo.offsetWidth, y = donde === 'abajo' ? ABAJO - h : donde === 'medio' ? 768 - h / 2 : ARRIBA; nodo.style.left = CX - w / 2 + 'px'; nodo.style.top = y + dy + 'px'; };

  /* ---------- movimiento: [escala, opacidad] en cada cuadro ---------- */
  const ENTRA = [[0.8, 0.4], [1.05, 0.9], [1.02, 1]], ASIENTA = [[1.07, 1], [1.045, 1], [1.025, 1], [1.01, 1]], SALE = [[0.98, 0.7], [0.94, 0.3]], SUBE = 8, BAJA = 6;
  const poner = (nodo, [s, o]) => { nodo.style.transform = s === 1 ? '' : `scale(${s})`; nodo.style.opacity = o; }, quieto = [1, 1], ver = (nodo, si) => { nodo.style.visibility = si ? 'visible' : 'hidden'; };
  const suave = (x) => 1 - (1 - x) ** 3;

  const TIPOS = {
    /* titulo, placa chica o letra de mano */
    texto(c) {
      const nodo = el('div', `capa texto ${c.estilo}`), P = escribir(nodo, c.texto); const letra = ajustar(nodo, ...({ titulo: [124, 66, 430], mano: [104, 60, 330] }[c.estilo] || [72, 46, 260])); lugar(nodo, c.lugar);
      const uno = c.estilo === 'titulo' && c.de > 0, larga = uno ? P.length * 2 + 3 : 3;
      return { nodo, letra, letras: P.map((p) => p.textContent).join(' ').length, estado: (f) => (f < c.de || f >= c.a ? '' : f >= c.a - SALE.length && c.a < n ? 's' + (f - c.a + SALE.length) : f - c.de < (c.de ? larga : ASIENTA.length) ? 'e' + (f - c.de) : 'q'),
        dibujar(e) { const k = Number(e.slice(1)); if (uno && e[0] === 'e') { poner(nodo, quieto); P.forEach((p, i) => { const q = k - i * 2; poner(p, q < 0 ? [1, 0] : ENTRA[q] || quieto); }); } else { if (uno) P.forEach((p) => poner(p, quieto)); poner(nodo, e[0] === 's' ? SALE[k] : e[0] === 'e' ? (c.de ? ENTRA : ASIENTA)[k] : quieto); } } };
    },
    /* una pagina de subtitulos: hasta dos renglones; en el estilo palabra se marca la que se esta diciendo */
    subtitulo(c) {
      const nodo = el('div', `capa texto relato ${c.estilo}`), P = []; let i = 0;
      for (const l of c.lineas) { const L = el('span', 'linea', nodo); l.forEach((w, k) => { if (k && c.estilo === 'frase') L.append(' '); const s = el('span', 'pal', L); s.textContent = w; P.push({ s, de: c.desde[i++] }); }); }
      const letra = ajustar(nodo, c.estilo === 'frase' ? 60 : 68, 44, 260); if (c.estilo === 'frase' && nodo.children[1]) { const [a, b] = nodo.children, d = a.offsetWidth - b.offsetWidth; if (Math.abs(d) > 40) (d > 0 ? a : b).classList.add('larga'); } lugar(nodo, c.lugar);
      return { nodo, letra, letras: c.lineas.flat().join(' ').length, estado(f) { if (f < c.de || f >= c.a) return ''; const e = c.entra && f - c.de < 2 ? f - c.de : 9; if (c.estilo === 'frase') return 'q' + e; let k = 0; P.forEach((p, j) => { if (p.de <= f) k = j; }); return `${k}.${e}`; },
        dibujar(e) { const [k, q] = e.includes('.') ? e.split('.') : [-1, e.slice(1)]; P.forEach((p, j) => p.s.classList.toggle('activa', j === Number(k))); poner(nodo, ENTRA.slice(1)[Number(q)] || quieto); } };
    },
    logo(c, logo) {
      const nodo = el('div', 'capa logo' + (logo.lleno ? ' lleno' : '')); nodo.append(logo.img.cloneNode()); if (!logo.lleno) nodo.style.background = logo.base; nodo.style.top = ARRIBA + 'px'; nodo.style.left = (c.lugar === 'derecha' ? 888 - nodo.offsetWidth : 120) + 'px';
      const PASO = [0.35, 0.7];
      return { nodo, estado: (f) => { const t = c.tramos.find(([a, b]) => f >= a && f < b); return !t ? '' : t[0] && f - t[0] < 2 ? 'e' + (f - t[0]) : t[1] < n && t[1] - f <= 2 ? 'e' + (t[1] - f - 1) : 'q'; }, dibujar: (e) => poner(nodo, e === 'q' ? quieto : [1, PASO[Number(e[1])]]) };
    },
    /* placa entre segmentos: tapa toda la pantalla. Cierre: con franja, los textos van en una banda del color de la marca y alrededor se ve el video */
    entera(c, logo, plan) {
      const F = c.franja, nodo = el('div', 'entera' + (F ? ' con-franja' : '')), panel = F ? el('div', 'panel', nodo) : nodo, g = plan.guarda && guarda(plan.guarda, F ? 0.5 : 1), SEP = F ? 38 : 52, BORDE = F ? (g ? 75 : 14) : 0;
      for (const x of ['arriba', 'abajo']) if (g) el('div', 'guarda ' + x, panel).style.background = g; else if (F) el('div', 'filo ' + x, panel);
      const piezas = []; let P = [], ventana = 0;
      if (c.logo && logo) { const i = logo.img.cloneNode(); nodo.append(i); if (logo.tarjeta) Object.assign(i.style, { background: logo.base, padding: '38px 44px', borderRadius: '40px' }); piezas.push(i); }
      if (c.texto) { const t = el('div', 'texto titulo', nodo); P = escribir(t, c.texto); ajustar(t, F ? 156 : c.logo && logo ? 104 : 132, 56, F ? 250 : 520); piezas.push(t); }
      if (c.dato) { const t = el('div', 'texto dato', nodo); escribir(t, c.dato); ajustar(t, F ? 70 : 62, 40, F ? 180 : 220, F ? 740 : ANCHO); piezas.push(t); }
      const alto = piezas.reduce((s, p) => s + p.offsetHeight, 0) + SEP * (piezas.length - 1); let y = F ? ABAJO - alto : Math.max(296, Math.min(900, 1240 - alto / 2) - alto / 2); // lo mas cerca del centro de la pantalla que deja la zona segura
      if (F) { ventana = y - 54 - BORDE; Object.assign(panel.style, { top: ventana + 'px', height: alto + 108 + BORDE * 2 + 'px' }); }
      for (const p of piezas) { p.style.left = CX - p.offsetWidth / 2 + 'px'; p.style.top = y + 'px'; y += p.offsetHeight + SEP; }
      const orden = piezas.flatMap((p) => (P.length && p.contains(P[0]) ? P : [p])), ini = c.de > 0 ? c.de - SUBE + 5 : -99, fin = ini + orden.length * 2 + ENTRA.length;
      return { nodo, piezas, ventana: ventana && Math.round(ventana + 4), letras: `${c.texto || ''} ${c.dato || ''}`.replace(/\*/g, '').trim().length, estado: (f) => { const a = c.de > 0 ? c.de - SUBE : 0, b = c.a < n ? c.a + BAJA : n; return f < a || f >= b ? '' : f >= c.a ? 'b' + (f - c.a) : f < Math.max(c.de, fin) ? 'e' + (f - a) : 'q'; },
        dibujar(e) { const k = Number(e.slice(1)); nodo.style.transform = e[0] === 'b' ? `translateY(${-1920 * suave((k + 1) / (BAJA + 1))}px)` : e[0] === 'e' && k < SUBE - 1 ? `translateY(${1920 * (1 - suave((k + 1) / SUBE))}px)` : ''; orden.forEach((p, i) => { const q = e[0] === 'e' ? k - 5 - i * 2 : 99; poner(p, q < 0 ? [1, 0] : ENTRA[q] || quieto); }); } };
    },
  };

  async function leerLogo(url, fondo) {
    if (!url) return null; const o = new Image(); o.src = url; await o.decode(); const k = 700 / Math.max(o.naturalWidth || 700, o.naturalHeight || 700), W = Math.round((o.naturalWidth || 700) * k), H = Math.round((o.naturalHeight || 700) * k), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = W; c.height = H; x.drawImage(o, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, b = [W, H, 0, 0]; let m = 0; for (let j = 0, i = 0; j < H; j++) for (let q = 0; q < W; q++, i += 4) if (d[i + 3] > 100) { m++; if (q < b[0]) b[0] = q; if (j < b[1]) b[1] = j; if (q > b[2]) b[2] = q; if (j > b[3]) b[3] = j; }
    if (!m) return null; const w = b[2] - b[0] + 1, h = b[3] - b[1] + 1, img = new Image(), r = document.createElement('canvas'); r.width = w; r.height = h; r.getContext('2d').drawImage(c, -b[0], -b[1]); img.src = r.toDataURL(); await img.decode(); // sin los margenes vacios
    // cuanto del dibujo desaparece sobre un color: los bordes que se ven sobre blanco o negro contra los que quedan ahi. El brillo promedio no sirve: un logo de dos tonos pierde la mitad
    const z = 150 / Math.max(w, h), cw = Math.max(2, Math.round(w * z)), ch = Math.max(2, Math.round(h * z)), y = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); y.canvas.width = cw; y.canvas.height = ch; y.drawImage(img, 0, 0, cw, ch); const P = y.getImageData(0, 0, cw, ch).data;
    const sobre = (f) => { const o = new Float32Array(cw * ch * 3); for (let i = 0; i < cw * ch; i++) { const a = P[i * 4 + 3] / 255, q = [0, 1, 2].map((k) => P[i * 4 + k] * a + f[k] * (1 - a)); o.set([Math.log10((lumDe(q) + 0.05) / 0.05) / 1.322, (q[0] - q[1]) / 600, (q[1] - q[2]) / 600], i * 3); } return o; };
    const salto = (o, i, j) => Math.hypot(o[i * 3] - o[j * 3], o[i * 3 + 1] - o[j * 3 + 1], o[i * 3 + 2] - o[j * 3 + 2]), claro = sobre([255, 255, 255]), oscuro = sobre([0, 0, 0]);
    const pierde = (hex) => { const real = sobre(rgb(hex)); let todo = 0, falta = 0; for (let j = 0; j < ch; j++) for (let q = 0; q < cw; q++) for (const [X, Y] of [[q + 1, j], [q, j + 1]]) { if (X >= cw || Y >= ch) continue; const i = j * cw + q, k = Y * cw + X, hace = Math.min(0.3, Math.max(salto(claro, i, k), salto(oscuro, i, k))); if (hace < 0.1) continue; todo += hace; falta += Math.max(0, hace - salto(real, i, k)); } return todo ? falta / todo : 0; };
    const papel = R.getPropertyValue('--papel'), tinta = R.getPropertyValue('--tinta'); const lleno = m > w * h * 0.97, enFondo = pierde(fondo), placas = [papel, tinta, R.getPropertyValue('--acento'), R.getPropertyValue('--acento-2')].map((x, i) => [x.trim(), pierde(x.trim()) + (i > 1 ? 0.05 : 0)]).sort((a, b) => a[1] - b[1]), [base, enPlaca] = placas[0]; // papel y tinta primero: una placa de color solo si de verdad ayuda
    const tarjeta = !lleno && enFondo > 0.2 && enPlaca < enFondo - 0.08; return { img, lleno, base, tarjeta, pierde: lleno ? 0 : tarjeta ? enPlaca : enFondo };
  }

  /* ---------- lo que usa editar.mjs ---------- */
  window.__armar = async (plan) => {
    const c = plan.colores, tinta = lum(c.tinta) < 0.2 ? c.tinta : '#1d1815', papel = lum(c.papel) > 0.5 ? c.papel : '#ffffff', sobre = (f) => elegir(f, ['#ffffff', papel, tinta], 3.2), sobreFondo = elegir(c.fondo, [papel, tinta], 4.5);
    for (const [k, v] of Object.entries({ tinta, papel, acento: c.acento, 'acento-2': elegir(tinta, [c.acento2, papel], 3), fondo: c.fondo, 'sobre-acento': sobre(c.acento), 'sobre-fondo': sobreFondo, 'fuerte-fondo': elegir(c.fondo, [c.acento, c.acento2, sobreFondo], 3) })) R.setProperty('--' + k, v);
    for (const [k, v] of Object.entries(plan.letras)) R.setProperty('--fuente-' + k, `'${v}', sans-serif`);
    await Promise.all(Object.values(plan.letras).flatMap((f) => [document.fonts.load(`400 40px '${f}'`, 'aÑ'), document.fonts.load(`800 40px '${f}'`, 'aÑ')])); await document.fonts.ready;
    n = plan.n; const logo = await leerLogo(plan.logo, c.fondo); capas = plan.capas.map((x) => ({ ...TIPOS[x.tipo](x, logo, plan), def: x }));
    const claves = []; for (let f = 0; f < n; f++) { const k = []; capas.forEach((x, i) => { const e = x.estado(f); if (e) k.push(i + ':' + e); }); claves.push(k.join('|')); }
    const caja = (q) => { const B = [q, ...q.querySelectorAll('.pal')].map((e) => e.getBoundingClientRect()), a = Math.min(...B.map((r) => r.left)), b = Math.min(...B.map((r) => r.top)); return [a, b, Math.max(...B.map((r) => r.right)) - a, Math.max(...B.map((r) => r.bottom)) - b].map(Math.round); }; // cuenta tambien la palabra que se escapa de su renglon
    return { claves, logoPierde: logo && plan.capas.some((x) => x.logo || x.tipo === 'logo') ? +logo.pierde.toFixed(2) : 0, cajas: capas.map((x, i) => ({ i, tipo: x.def.tipo, letras: x.letras || 0, letra: x.letra || 0, ventana: x.ventana || 0, cajas: (x.piezas || [x.nodo]).map(caja) })) };
  };
  window.__ir = (f) => { for (const x of capas) { const e = x.estado(f); ver(x.nodo, e); if (e) x.dibujar(e); } if (tapa) ver(tapa, false); };
  /* titulo de la portada: entra en el recorte cuadrado y en el 3:4 de la grilla del perfil */
  window.__tapa = async (texto, donde) => {
    for (const x of capas) ver(x.nodo, false); tapa ??= el('div', 'capa texto titulo'); tapa.replaceChildren(); if (texto) escribir(tapa, texto); ajustar(tapa, 150, 70, 620, 820);
    tapa.style.left = 540 - tapa.offsetWidth / 2 + 'px'; tapa.style.top = (donde === 'arriba' ? 450 : donde === 'medio' ? 960 - tapa.offsetHeight / 2 : 1460 - tapa.offsetHeight) + 'px'; ver(tapa, texto); await new Promise((r) => requestAnimationFrame(() => r())); return tapa.offsetHeight;
  };
  /* foto de fondo para los segmentos con imagen: el navegador respeta la orientacion con que la saco el celular */
  window.__foto = async (url, x, y, zoom, entero) => {
    const img = new Image(); img.src = url; await img.decode(); document.body.style.background = '#000'; for (const q of capas) ver(q.nodo, false); if (tapa) ver(tapa, false);
    const W = img.naturalWidth, H = img.naturalHeight, d = el('div', 'fotografia'); d.style.cssText = 'position:absolute;inset:0;overflow:hidden';
    if (entero) { const b = img.cloneNode(); b.style.cssText = 'position:absolute;left:-60px;top:-60px;width:1200px;height:2040px;object-fit:cover;filter:blur(34px) brightness(.8)'; d.append(b); img.style.cssText = 'position:absolute;inset:0;width:1080px;height:1920px;object-fit:contain'; }
    else { const k = Math.max(1080 / W, 1920 / H) * zoom, w = W * k, h = H * k, a = (v, t, m) => Math.min(0, Math.max(t - m, t / 2 - (m * v) / 100)); img.style.cssText = `position:absolute;left:${a(x, 1080, w)}px;top:${a(y, 1920, h)}px;width:${w}px;height:${h}px`; }
    d.append(img); E.append(d); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return [W, H];
  };
  window.__sinFoto = () => { document.querySelectorAll('.fotografia').forEach((x) => x.remove()); document.body.style.background = ''; };
})();
