/* decorados.js: lugares donde pasan las historias. Se usan con e.decorado('nombre', {...}).
   Cada uno devuelve sus piezas (Nodos) para poder moverlas. Las capas dejan lugar a los actores:
   0-9 fondo, 10-19 muebles de atras, 20-29 actores, 30-49 lo que tapa a los actores. */
(function () {
  'use strict';
  const { W, H, generador, elegir } = window.Motor;
  const T = 'var(--tinta)';
  const TR = `stroke="${T}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"`;
  const X0 = -900, AN = 2880; // mas ancho que la pantalla para poder panear
  const osc = (c, k) => `color-mix(in oklab, ${c} ${100 - k}%, #3a1d14)`;
  const cla = (c, k) => `color-mix(in oklab, ${c} ${100 - k}%, #fffaf0)`;
  const limpio = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  const MOMENTOS = {
    dia: { cielo: ['#7fcde0', '#e6f6ea'], pared: '#f9e2b8', zocalo: '#7cc6b0', piso: '#e3b981', mueble: '#e4572e', luz: '#fff3cf', acero: '#cfd8dc', vidrio: 0.16, astro: 'sol' },
    tarde: { cielo: ['#ff9e6b', '#ffe2a6'], pared: '#f6cf94', zocalo: '#d9785b', piso: '#c98f5e', mueble: '#b8452f', luz: '#ffe3a0', acero: '#d5cdc6', vidrio: 0.16, astro: 'sol' },
    noche: { cielo: ['#1c1f4a', '#5b4a86'], pared: '#6d5a8c', zocalo: '#443a6b', piso: '#3a3157', mueble: '#8c3a4c', luz: '#ffd98a', acero: '#a9b0c4', vidrio: 0.2, astro: 'luna' },
  };
  /* Para quien todavia no tiene kit de marca. css: textos, globos y carteles; decorado: el local de dia (la tarde y la noche salen de ahi). */
  const css = (tinta, papel, acento, acento2, noche, titulo) => ({ '--tinta': tinta, '--papel': papel, '--acento': acento, '--acento-2': acento2, '--noche': noche, '--fuente-titulo': titulo });
  window.Paletas = {
    neon: { css: css('#1d1030', '#fffaf0', '#d8215f', '#ffc933', '#140a2e', "'Chango', sans-serif"), mayusculas: true, decorado: { rayos: '#1a9f9a', neon: '#ff4fa3', pared: '#16918a', zocalo: '#d23a6c', piso: '#8a4a38', mueble: '#f2a91f', luz: '#fff0c2', acero: '#d5dee3', noche: { pared: '#17506a', zocalo: '#7d2a63', piso: '#4b3350', mueble: '#d9842a' } } },
    verano: { css: css('#14304a', '#fffaf0', '#e2401a', '#ffd23f', '#0f2440', "'Chango', sans-serif"), mayusculas: true, decorado: { rayos: '#2fb3c6', pared: '#ffd873', zocalo: '#2fb3c6', piso: '#f3cf94', mueble: '#ff6b4a', luz: '#fff6d6', acero: '#dce8ec', noche: { pared: '#2c4c86', zocalo: '#1c7f96', piso: '#4a5288', mueble: '#e2603f' } } },
    chicle: { css: css('#2d1454', '#fffafd', '#7a35e8', '#ffdf4d', '#1f0d42', "'Chango', sans-serif"), mayusculas: true, decorado: { rayos: '#8d66ec', neon: '#ff6fc0', pared: '#ffbdd6', zocalo: '#9c82f2', piso: '#e9a9cc', mueble: '#ff5a98', luz: '#fff3cf', acero: '#dcd9ee', noche: { pared: '#6b3f8f', zocalo: '#4a3aa0', piso: '#4b3678', mueble: '#d8437f' } } },
    retro: { css: css('#2a1710', '#fff4dc', '#b23a1e', '#f0b63f', '#241019', "'Caprasimo', serif"), decorado: { rayos: '#2b7d7d', pared: '#e7a93c', zocalo: '#22696c', piso: '#d9b377', mueble: '#a93d26', luz: '#ffeab8', acero: '#cfc8b8', noche: { pared: '#a8683a', zocalo: '#1c5559', piso: '#6d4a3c', mueble: '#93331f' } } },
    bosque: { css: css('#1c2a20', '#fffbee', '#c4471c', '#f3c44b', '#0f1f1a', "'Fraunces', serif"), decorado: { rayos: '#5b9c78', pared: '#d3dfae', zocalo: '#3f8060', piso: '#c99c6a', mueble: '#df6f38', luz: '#fff0c0', acero: '#d3dbd3', noche: { pared: '#4f7058', zocalo: '#27523f', piso: '#5f5344', mueble: '#b9572c' } } },
    medianoche: { css: css('#150c30', '#fffaf5', '#dc2a72', '#ffd23f', '#0b0620', "'Chango', sans-serif"), mayusculas: true, decorado: { rayos: '#5a40cf', neon: '#ff5fae', pared: '#49389a', zocalo: '#2a1f66', piso: '#3a2c78', mueble: '#ff5c8a', luz: '#ffdf94', acero: '#b9b6dd', cielo: ['#1a1550', '#6a4fa8'], astro: 'luna', noche: { pared: '#49389a', zocalo: '#2a1f66', piso: '#3a2c78', mueble: '#ff5c8a' } } },
  };
  /* Los colores del local salen de tres capas: el momento del dia, la marca (marca.js) y lo que pida la escena. */
  const TINE = { tarde: ['#e88a4a', 82], noche: ['#2b2458', 52] }; // si la marca solo dice como es de dia, la tarde y la noche salen de ahi
  const tema = (o) => {
    const m = { ...((window.PALETA || {}).decorado || {}), ...((window.MARCA || {}).decorado || {}) }, k = o.momento || 'dia', base = elegir(MOMENTOS, k, 'el momento');
    const suyos = k === 'dia' ? m : Object.fromEntries(Object.entries(m).filter(([q, v]) => typeof v === 'string' && q !== 'luz').map(([q, v]) => [q, `color-mix(in oklab, ${v} ${TINE[k][1]}%, ${TINE[k][0]})`]));
    return { ...base, ...suyos, ...(m[k] || {}), ...(o.colores || {}) };
  };
  let serie = 0;

  /* Cartel con el nombre, colgado del techo: neon de noche. Si el plano es cerrado y lo corta arriba, se baja con rotuloY */
  const letreroColgado = (e, c, nombre, o, lejos, alto = 190) => {
  const tubo = Math.min(132, (500 / Math.max(4, String(nombre || '').length)) * 2.1), neon = (extra) => `<text y="${(tubo * 0.32).toFixed(0)}" text-anchor="middle" font-family="var(--fuente-mano)" data-ancho="480" font-size="${tubo.toFixed(0)}" stroke-linejoin="round" ${extra}>${limpio(nombre)}</text>`;
  return nombre && c.neon ? e.svg(`<path d="M-190,-86V-420M190,-86V-420" stroke="${T}" stroke-width="8"/><rect x="-290" y="-92" width="580" height="184" rx="30" fill="#35112f" ${TR}/>${[[34, 0.13], [22, 0.2], [12, 0.45]].map(([w, a]) => neon(`fill="none" stroke="${c.neon}" stroke-width="${w}" opacity="${a}"`)).join('')}${neon(`fill="#fff4fa" stroke="${c.neon}" stroke-width="3"`)}`, { x: o.rotuloX || 504, y: o.rotuloY || alto, capa: 3, lejos }) : nombre ? e.svg(`<path d="M-190,-86V-420M190,-86V-420" stroke="${T}" stroke-width="8"/><rect x="-280" y="-86" width="560" height="172" rx="38" fill="${c.mueble}" ${TR}/><rect x="-260" y="-66" width="520" height="132" rx="26" fill="none" stroke="${c.luz}" stroke-width="6"/><text y="${(Math.min(96, (480 / Math.max(4, nombre.length)) * 1.75) * 0.34).toFixed(0)}" text-anchor="middle" font-family="var(--fuente-titulo)" data-ancho="490" font-size="${Math.min(96, (480 / Math.max(4, nombre.length)) * 1.75).toFixed(0)}" fill="#fff6e6">${limpio(nombre)}</text>`, { x: o.rotuloX || 504, y: o.rotuloY || alto, capa: 3, lejos }) : null;
  };
  const suNombre = (o) => (o.rotulo === undefined ? (window.MARCA || {}).nombre || '' : o.rotulo); // con kit de marca sale solo; con '' no va
  window.Letrero = (e, o) => letreroColgado(e, tema(o), suNombre(o), o, 0.15);
  const lampara = (x, largo, c, prendida, alcance = 760) => `<g transform="translate(${x},0)">${prendida ? `<path d="M-70,${largo}L${-70 - alcance * 0.34},${largo + alcance}H${70 + alcance * 0.34}L70,${largo}Z" fill="${c.luz}" opacity=".13"/>` : ''}<path d="M0,-400V${largo - 70}" stroke="${T}" stroke-width="7"/><path d="M-80,${largo}C-80,${largo - 90} 80,${largo - 90} 80,${largo}Z" fill="${c.mueble}" ${TR}/><ellipse cx="0" cy="${largo + 4}" rx="44" ry="15" fill="${c.luz}" ${TR}/></g>`;
  const pizarra = (x, y, w, h, titulo, lineas, fondo = '#2f3b38') => `<g transform="translate(${x},${y})"><rect width="${w}" height="${h}" rx="14" fill="${fondo}" stroke="#8a5a34" stroke-width="20"/><rect x="-10" y="-10" width="${w + 20}" height="${h + 20}" rx="20" fill="none" stroke="${T}" stroke-width="6"/>
    <text x="${w / 2}" y="74" text-anchor="middle" font-family="var(--fuente-mano)" font-size="${Math.min(62, (w / Math.max(5, titulo.length)) * 1.8).toFixed(0)}" fill="#ffe9b8">${limpio(titulo)}</text>${lineas.map((l, i) => `<text x="34" y="${134 + i * 50}" font-family="var(--fuente-mano)" font-size="${Math.min(40, (w - 58) / (Math.max(1, l.length) * 0.44)).toFixed(1)}" fill="#f3efe4">${limpio(l)}</text>`).join('')}</g>`;
  /* Guarda: el dibujo que repite la marca en vasos, vidriera y paredes. Ocupa la franja x, y, w, h. */
  const GUARDAS = {
    ninguno: () => '',
    rombos(x, y, w, h, a, b) { const az = generador(17), p = h * 0.62; let s = ''; for (let f = 0; f < 2; f++) for (let i = 0; i * p < w + p; i++) { if (az() < 0.16) continue; const k = h * (0.2 + az() * 0.07), cx = x + i * p + (f ? p / 2 : 0), cy = y + h * (f ? 0.7 : 0.3); s += `<path d="M${cx.toFixed(0)},${(cy - k).toFixed(0)}l${(k * 1.2).toFixed(0)},${k.toFixed(0)}l${(-k * 1.2).toFixed(0)},${k.toFixed(0)}l${(-k * 1.2).toFixed(0)},${(-k).toFixed(0)}Z" fill="${az() < 0.3 ? b : a}"/>`; } return s; },
    lunares(x, y, w, h, a, b) { let s = ''; const p = h * 0.6; for (let f = 0; f < 2; f++) for (let i = 0; i * p < w + p; i++) s += `<circle cx="${(x + i * p + (f ? p / 2 : 0)).toFixed(0)}" cy="${(y + h * (f ? 0.74 : 0.26)).toFixed(0)}" r="${(h * 0.13).toFixed(0)}" fill="${f ? b : a}"/>`; return s; },
    rayas(x, y, w, h, a, b) { let s = ''; const p = h * 0.42; for (let i = 0; i * p < w; i += 2) s += `<rect x="${(x + i * p).toFixed(0)}" y="${y}" width="${p.toFixed(0)}" height="${h}" fill="${i % 4 ? b : a}"/>`; return s; },
    ondas(x, y, w, h, a, b) { const n = Math.ceil(w / h), linea = (yy, c) => { let d = `M${x},${yy}`; for (let i = 0; i < n; i++) d += `q${h / 4},${-h * 0.36} ${h / 2},0t${h / 2},0`; return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${(h * 0.14).toFixed(0)}" stroke-linecap="round"/>`; }; return linea(y + h * 0.32, a) + linea(y + h * 0.72, b); },
  };
  const guarda = (o, x, y, w, h, opaca = 1) => { const g = { ...((window.MARCA || {}).guarda || {}), ...(o.guarda || {}) }; return g.dibujo && g.dibujo !== 'ninguno' ? `<g opacity="${opaca}">${elegir(GUARDAS, g.dibujo, 'la guarda')(x, y, w, h, g.color || '#fff6e6', g.color2 || g.color || '#fff6e6')}</g>` : ''; };
  const hayGuarda = (o) => !!guarda(o, 0, 0, 10, 10);
  const azulejos = (y, h, c, paso = 90) => { let s = `<rect x="${X0}" y="${y}" width="${AN}" height="${h}" fill="${c}"/><g stroke="${osc(c, 16)}" stroke-width="5">`; for (let yy = y; yy <= y + h; yy += paso) s += `<path d="M${X0},${yy}H${X0 + AN}"/>`; for (let i = 0; i * paso < AN; i++) s += `<path d="M${X0 + i * paso},${y}V${y + h}"/>`; return s + '</g>'; };
  const trama = (y, alto, color, paso = 36) => { let s = ''; const n = Math.round(alto / paso); for (let f = 0; f < n; f++) { const r = 11 * (1 - f / n) + 1.5; let d = ''; for (let x = X0 + (f % 2) * paso * 0.5; x < X0 + AN; x += paso) d += `M${x},${y + f * paso}h.1`; s += `<path d="${d}" stroke-width="${(r * 2).toFixed(1)}"/>`; } return `<g stroke="${color}" stroke-linecap="round" fill="none">${s}</g>`; };
  const cielo = (c, id, o) => {
    const az = generador(21);
    const astro = c.astro === 'luna' ? `<path transform="translate(${o.astroX || 820},${o.astroY || 330})" d="M70.1,46.3A84,84 0 1 1 9,-83.5A72,72 0 1 0 70.1,46.3Z" fill="#fff3cf"/>${Array.from({ length: 40 }, () => `<circle cx="${(X0 + az() * AN).toFixed(0)}" cy="${(az() * 900).toFixed(0)}" r="${(2 + az() * 4).toFixed(1)}" fill="#fff3cf" opacity="${(0.4 + az() * 0.6).toFixed(2)}"/>`).join('')}`
      : `<circle cx="${o.astroX || 850}" cy="${o.astroY || 330}" r="150" fill="${c.luz}" opacity=".35"/><circle cx="${o.astroX || 850}" cy="${o.astroY || 330}" r="98" fill="#fff0b8"/>`;
    return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.cielo[0]}"/><stop offset="1" stop-color="${c.cielo[1]}"/></linearGradient></defs><rect x="${X0}" y="-600" width="${AN}" height="2900" fill="url(#${id})"/>${astro}`;
  };

  /* Lo que llena los estantes de cualquier local. Cada uno arma una fila de w de ancho y h de alto, apoyada en y=0. az: azar fijo; col(): un color de la marca, apagado para que los personajes se despeguen. */
  const TF = `stroke="${T}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`, ET = '#fffaf0';
  const PRODUCTOS = {
    libros(az, w, h, col) {
      let s = '', x = 0;
      while (x < w - 60) {
        const a = 26 + az() * 30, b = h * (0.62 + az() * 0.36), k = col(), lomo = (x0) => `<rect x="${x0.toFixed(0)}" y="${(-b).toFixed(0)}" width="${a.toFixed(0)}" height="${b.toFixed(0)}" rx="4" fill="${k}" ${TF}/><path d="M${(x0 + 5).toFixed(0)},${(-b * 0.82).toFixed(0)}h${(a - 10).toFixed(0)}M${(x0 + 5).toFixed(0)},${(-b * 0.18).toFixed(0)}h${(a - 10).toFixed(0)}" stroke="${ET}" stroke-width="5"/>`;
        if (az() < 0.09) { s += `<g transform="translate(${(x + a).toFixed(0)},0) rotate(13)">${lomo(-a)}</g>`; x += a + b * 0.23 + 6; } else { s += lomo(x); x += a; }
        if (az() < 0.09) x += 36;
      }
      return s;
    },
    cajas(az, w, h, col) {
      let s = '', x = 0;
      while (x < w - 120) {
        const a = 112 + az() * 66; let y = 0;
        while (y + 54 < h) { const b = Math.min(h - y, 56 + az() * 34), k = col(), t = -y - b; s += `<rect x="${x.toFixed(0)}" y="${t.toFixed(0)}" width="${a.toFixed(0)}" height="${b.toFixed(0)}" rx="5" fill="${k}" ${TF}/><path d="M${x.toFixed(0)},${(t + 17).toFixed(0)}h${a.toFixed(0)}" stroke="${T}" stroke-width="4" opacity=".5"/><rect x="${(x + a * 0.26).toFixed(0)}" y="${(t + b * 0.48).toFixed(0)}" width="${(a * 0.48).toFixed(0)}" height="${(b * 0.3).toFixed(0)}" rx="4" fill="${ET}"/>`; y += b; if (az() < 0.28) break; }
        x += a + (az() < 0.2 ? 40 : 7);
      }
      return s;
    },
    frascos(az, w, h, col) {
      let s = '', x = 6;
      while (x < w - 90) { const a = 74 + az() * 22, b = h * (0.62 + az() * 0.3), k = col(); s += `<g transform="translate(${x.toFixed(0)},0)"><path d="M0,-8V${(-b + 34).toFixed(0)}q0,-18 16,-18H${(a - 16).toFixed(0)}q16,0 16,18V-8q0,8 -8,8H8q-8,0 -8,-8Z" fill="${k}" ${TF}/><rect x="9" y="${(-b).toFixed(0)}" width="${(a - 18).toFixed(0)}" height="20" rx="7" fill="${ET}" ${TF}/><rect x="12" y="${(-b * 0.5).toFixed(0)}" width="${(a - 24).toFixed(0)}" height="${(b * 0.26).toFixed(0)}" rx="5" fill="${ET}"/></g>`; x += a + 14 + az() * 16; }
      return s;
    },
    botellas(az, w, h, col) {
      let s = '', x = 4;
      while (x < w - 60) { const a = 46 + az() * 12, b = h * (0.78 + az() * 0.2), k = col(), m = a / 2; s += `<g transform="translate(${x.toFixed(0)},0)"><path d="M0,-8V${(-b * 0.56).toFixed(0)}Q0,${(-b * 0.7).toFixed(0)} ${(m - 9).toFixed(0)},${(-b * 0.76).toFixed(0)}V${(-b + 14).toFixed(0)}H${(m + 9).toFixed(0)}V${(-b * 0.76).toFixed(0)}Q${a.toFixed(0)},${(-b * 0.7).toFixed(0)} ${a.toFixed(0)},${(-b * 0.56).toFixed(0)}V-8q0,8 -8,8H8q-8,0 -8,-8Z" fill="${k}" ${TF}/><rect x="${(m - 12).toFixed(0)}" y="${(-b).toFixed(0)}" width="24" height="18" rx="5" fill="${T}"/><rect x="5" y="${(-b * 0.44).toFixed(0)}" width="${(a - 10).toFixed(0)}" height="${(b * 0.24).toFixed(0)}" rx="4" fill="${ET}"/></g>`; x += a + 9 + (az() < 0.1 ? 40 : 0); }
      return s;
    },
    latas(az, w, h, col) {
      let s = '', x = 4;
      while (x < w - 84) { const n = az() < 0.55 ? 2 : 1, b = Math.min(h / 2 - 6, 84); for (let i = 0; i < n; i++) { const k = col(), y = -i * b; s += `<path d="M${x},${(y - b + 10).toFixed(0)}V${(y - 8).toFixed(0)}q38,16 76,0V${(y - b + 10).toFixed(0)}Z" fill="${k}" ${TF}/><path d="M${x + 3},${(y - b * 0.66).toFixed(0)}q35,13 70,0v${(b * 0.32).toFixed(0)}q-35,13 -70,0Z" fill="${ET}"/><ellipse cx="${x + 38}" cy="${(y - b + 10).toFixed(0)}" rx="38" ry="10" fill="${ET}" ${TF}/>`; } x += 86 + (az() < 0.14 ? 44 : 0); }
      return s;
    },
    ropa(az, w, h, col) {
      let s = `<path d="M0,${(-h + 6).toFixed(0)}H${w}" stroke="${T}" stroke-width="11"/>`, x = 70;
      while (x < w - 70) { const k = col(), L = Math.min(h - 34, 120 + az() * 40), v = az() < 0.35; s += `<g transform="translate(${x.toFixed(0)},${(-h + 6).toFixed(0)})"><path d="M0,24V8q0,-14 11,-9" stroke="${T}" stroke-width="6" fill="none"/><path d="M-17,22L-52,36L-70,${v ? 66 : 80}L-46,${v ? 78 : 94}L-38,74${v ? `L-60,${L.toFixed(0)}H60` : `V${L.toFixed(0)}H38`}L38,74L46,${v ? 78 : 94}L70,${v ? 66 : 80}L52,36L17,22Q0,38 -17,22Z" fill="${k}" ${TF}/>${az() < 0.4 ? `<path d="M-36,96H36M-37,114H37" stroke="${ET}" stroke-width="8"/>` : ''}</g>`; x += 92 + az() * 24; }
      return s;
    },
    zapatos(az, w, h, col) {
      let s = '', x = 10; const uno = (k, dx, dy) => `<path transform="translate(${dx},${dy})" d="M0,-10V-74q24,14 46,-2q14,30 44,34q26,4 26,32Z" fill="${k}" ${TF}/><path transform="translate(${dx},${dy})" d="M-3,-10H118V-3H-3Z" fill="${ET}" ${TF}/>`;
      while (x < w - 170) { const k = col(), d = az() < 0.5; s += `<g transform="translate(${(d ? x : x + 150).toFixed(0)},0)${d ? '' : ' scale(-1,1)'}">${uno(k, 24, -14)}${uno(k, 0, 0)}</g>`; x += 190; }
      return s;
    },
    plantas(az, w, h, col) {
      let s = '', x = 60; const V = ['#4f9a5b', '#7cb562', '#2f7d57'];
      while (x < w - 60) { const L = Math.min(h - 54, 96 + az() * 40), k = col(), flor = az() < 0.5, n = 5; s += `<g transform="translate(${x.toFixed(0)},0)">${Array.from({ length: n }, (_, i) => { const g = -56 + (i * 112) / (n - 1), z = L * (1 - Math.abs(g) / 190); return `<g transform="translate(0,-50) rotate(${g.toFixed(0)})"><path d="M0,0C-22,${(-z * 0.3).toFixed(0)} -18,${(-z * 0.8).toFixed(0)} 0,${(-z).toFixed(0)}C18,${(-z * 0.8).toFixed(0)} 22,${(-z * 0.3).toFixed(0)} 0,0Z" fill="${V[(i + Math.floor(az() * 3)) % 3]}" ${TF}/>${flor && i % 2 === 0 ? `<circle cy="${(-z).toFixed(0)}" r="17" fill="${col()}" ${TF}/>` : ''}</g>`; }).join('')}<path d="M-42,-58H42L31,0H-31Z" fill="${k}" ${TF}/><path d="M-46,-62H46V-42H-46Z" fill="${k}" ${TF}/></g>`; x += 128 + az() * 30; }
      return s;
    },
    panes(az, w, h) {
      let s = '', x = 6; const P = ['#d99a52', '#c4803c', '#e6b36e'];
      while (x < w - 190) {
        if (az() < 0.4) { s += `<g transform="translate(${x.toFixed(0)},0)">${[-16, -4, 9, 20].map((g, i) => `<g transform="translate(${50 + i * 28},-34) rotate(${g})"><rect x="-17" y="${(-h * 0.74).toFixed(0)}" width="34" height="${(h * 0.74).toFixed(0)}" rx="17" fill="${P[i % 3]}" ${TF}/><path d="M-8,${(-h * 0.6).toFixed(0)}l16,-10M-8,${(-h * 0.42).toFixed(0)}l16,-10" stroke="${ET}" stroke-width="5"/></g>`).join('')}<path d="M4,-66H180L164,0H20Z" fill="#b98352" ${TF}/><path d="M12,-44H172M17,-22H167" stroke="${T}" stroke-width="4" opacity=".45"/></g>`; x += 196; }
        else { s += `<g transform="translate(${x.toFixed(0)},0)"><path d="M0,-6Q-6,-78 70,-80T140,-6Q138,0 130,0H10Q0,0 0,-6Z" fill="${P[Math.floor(az() * 3)]}" ${TF}/><path d="M38,-62l14,22M70,-66l14,22M100,-56l10,18" stroke="${ET}" stroke-width="7"/></g>`; x += 154; }
      }
      return s;
    },
    frutas(az, w, h, col) { // cajones llenos hasta arriba
      let s = '', x = 8;
      while (x < w - 150) {
        const a = Math.min(w - x - 6, 178 + az() * 50), b = h * 0.4, k = col(), n = 4, r = (a - 20) / (n * 1.72), y = -b - r * 0.35;
        const una = (cx, cy) => `<g transform="translate(${cx.toFixed(0)},${cy.toFixed(0)}) rotate(${(az() * 50 - 25).toFixed(0)})"><circle r="${r.toFixed(0)}" fill="${k}" ${TF}/><path d="M0,${(-r + 3).toFixed(0)}q1,-9 8,-13" stroke="${T}" stroke-width="6" fill="none"/><path d="M${(-r * 0.52).toFixed(0)},${(-r * 0.2).toFixed(0)}q3,-13 15,-17" stroke="${ET}" stroke-width="6" fill="none"/></g>`;
        for (let i = 0; i < n - 1; i++) s += una(x + a / 2 + (i - (n - 2) / 2) * r * 1.76, y - r * 1.3);
        for (let i = 0; i < n; i++) s += una(x + a / 2 + (i - (n - 1) / 2) * r * 1.76, y);
        s += `<g transform="translate(${x.toFixed(0)},0)"><rect y="${(-b).toFixed(0)}" width="${a.toFixed(0)}" height="${b.toFixed(0)}" rx="5" fill="#c99a5f" ${TF}/><path d="M6,${(-b * 0.5).toFixed(0)}H${(a - 6).toFixed(0)}" stroke="${T}" stroke-width="6"/><path d="M16,${(-b + 12).toFixed(0)}V-10M${(a - 16).toFixed(0)},${(-b + 12).toFixed(0)}V-10" stroke="#8a5f33" stroke-width="7"/></g>`; x += a + 12;
      }
      return s;
    },
    herramientas(az, w, h, col) {
      let s = `<g fill="${T}" opacity=".16">${Array.from({ length: Math.floor(w / 44) * 3 }, (_, i) => `<circle cx="${22 + Math.floor(i / 3) * 44}" cy="${(-h + 26 + (i % 3) * 54).toFixed(0)}" r="5"/>`).join('')}</g>`, x = 56, i = Math.floor(az() * 5); const M = '#aab4ba', L = Math.min(150, h - 14);
      const H = [(k) => `<rect x="-9" y="26" width="18" height="${L - 26}" rx="8" fill="${k}" ${TF}/><path d="M-40,4H26q16,0 18,22H-28q-14,0 -12,-22Z" fill="${M}" ${TF}/>`, (k) => `<path d="M-9,46L-10,${L - 12}q10,14 20,0L9,46q26,-10 18,-40l-16,14h-22L-27,6q-8,30 18,40Z" fill="${M}" ${TF}/>`, (k) => `<rect x="-5" y="64" width="10" height="${L - 66}" fill="${M}" ${TF}/><path d="M-14,8q14,-14 28,0l-3,58h-22Z" fill="${k}" ${TF}/>`, (k) => `<path d="M-22,42L-14,${L}H18L26,42Z" fill="${M}" ${TF}/><path d="M-30,2H34V44H-30Z" fill="${k}" ${TF}/><path d="M-10,14H14V30H-10Z" fill="${ET}" ${TF}/>`, (k) => `<rect x="-38" y="2" width="76" height="36" rx="12" fill="${k}" ${TF}/><path d="M38,20h14v34H0v22" fill="none" stroke="${T}" stroke-width="9"/><rect x="-10" y="76" width="20" height="${L - 78}" rx="8" fill="${M}" ${TF}/>`];
      while (x < w - 50) { s += `<g transform="translate(${x.toFixed(0)},${(-h + 4).toFixed(0)})">${H[i++ % 5](col())}</g>`; x += 104 + az() * 14; }
      return s;
    },
    juguetes(az, w, h, col) {
      let s = '', x = 66, i = Math.floor(az() * 4);
      const J = [() => `<circle cy="-52" r="52" fill="${col()}" ${TF}/><path d="M-50,-62Q0,-24 50,-62M-46,-32Q0,4 46,-32" fill="none" stroke="${ET}" stroke-width="10"/>`, () => `<rect x="-46" y="-92" width="92" height="92" rx="10" fill="${col()}" ${TF}/><path d="M0,-74L22,-24H-22Z" fill="${ET}"/>`,
        () => `<ellipse cy="-40" rx="46" ry="40" fill="#c08a58" ${TF}/><circle cx="-34" cy="-122" r="16" fill="#c08a58" ${TF}/><circle cx="34" cy="-122" r="16" fill="#c08a58" ${TF}/><circle cy="-96" r="42" fill="#c08a58" ${TF}/><ellipse cy="-84" rx="19" ry="14" fill="${ET}"/><g fill="${T}"><circle cx="-15" cy="-104" r="5"/><circle cx="15" cy="-104" r="5"/><circle cy="-88" r="5"/></g>`, () => `<path d="M-62,-22V-50H-36L-20,-82H26L42,-50H62V-22Z" fill="${col()}" ${TF}/><path d="M-22,-52L-12,-72H4V-52Z" fill="${ET}"/><circle cx="-34" cy="-18" r="18" fill="${T}"/><circle cx="34" cy="-18" r="18" fill="${T}"/>`];
      while (x < w - 60) { s += `<g transform="translate(${x.toFixed(0)},0)">${J[i++ % 4]()}</g>`; x += 136 + az() * 18; }
      return s;
    },
    cucuruchos(az, w, h) { // servidos, uno al lado del otro
      const B = ['#f07fa8', '#f6ecd6', '#8a5a3b', '#8fd1b5', '#f2c14e', '#b98ad6']; let s = '', x = 62, u = -1;
      while (x < w - 60) {
        let i = Math.floor(az() * B.length); if (i === u) i = (i + 1) % B.length; u = i; const r = 54 + az() * 10, y = -h * (0.56 + az() * 0.16);
        s += `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)}) rotate(${(az() * 12 - 6).toFixed(0)})"><path d="M${(-r * 0.86).toFixed(0)},8L0,${(h * 0.6).toFixed(0)}L${(r * 0.86).toFixed(0)},8Z" fill="#e0a458" ${TF}/><path d="M${(-r * 0.5).toFixed(0)},14L${(r * 0.26).toFixed(0)},${(h * 0.38).toFixed(0)}M${(r * 0.5).toFixed(0)},14L${(-r * 0.26).toFixed(0)},${(h * 0.38).toFixed(0)}" stroke="#b87a34" stroke-width="6"/><path d="M${(-r).toFixed(0)},8C${(-r * 1.1).toFixed(0)},${(-r * 0.9).toFixed(0)} ${(-r * 0.5).toFixed(0)},${(-r * 1.32).toFixed(0)} 0,${(-r * 1.3).toFixed(0)}S${(r * 1.1).toFixed(0)},${(-r * 0.9).toFixed(0)} ${r.toFixed(0)},8q${(-r * 0.25).toFixed(0)},20 ${(-r * 0.5).toFixed(0)},2t${(-r * 0.5).toFixed(0)},4t${(-r * 0.5).toFixed(0)},-2t${(-r * 0.5).toFixed(0)},-4Z" fill="${B[i]}" ${TF}/><ellipse cx="${(-r * 0.4).toFixed(0)}" cy="${(-r * 0.66).toFixed(0)}" rx="${(r * 0.2).toFixed(0)}" ry="${(r * 0.13).toFixed(0)}" transform="rotate(-32)" fill="#fff" opacity=".5"/></g>`; x += r * 2 + 8 + az() * 16;
      }
      return s;
    },
    vasos(az, w, h, col) { // para llevar, con tapa
      let s = '', x = 60;
      while (x < w - 60) { const b = h * (0.68 + az() * 0.24), k = col(); s += `<g transform="translate(${x.toFixed(0)},0)"><path d="M-50,${(-b + 26).toFixed(0)}H50L38,-6Q37,0 30,0H-30Q-37,0 -38,-6Z" fill="${ET}" ${TF}/><path d="M-47,${(-b * 0.66).toFixed(0)}H47L42,${(-b * 0.26).toFixed(0)}H-42Z" fill="${k}" ${TF}/><path d="M-56,${(-b + 30).toFixed(0)}v-16q0,-8 8,-8h6l4,-14h76l4,14h6q8,0 8,8v16Z" fill="${T}" ${TF}/></g>`; x += 116 + az() * 14; }
      return s;
    },
    lapices(az, w, h, col) {
      let s = '', x = 28;
      while (x < w - 24) { const b = h * (0.6 + az() * 0.38), k = col(), g = az() * 8 - 4; s += `<g transform="translate(${x.toFixed(0)},0) rotate(${g.toFixed(1)})"><path d="M-22,0V${(-b + 58).toFixed(0)}L0,${(-b).toFixed(0)}L22,${(-b + 58).toFixed(0)}V0Z" fill="#edc58f" ${TF}/><path d="M-22,0V${(-b + 58).toFixed(0)}q7,-10 14,0q8,-10 16,0q7,-10 14,0V0Z" fill="${k}" ${TF}/><path d="M-8,${(-b + 21).toFixed(0)}L0,${(-b).toFixed(0)}L8,${(-b + 21).toFixed(0)}Z" fill="${k}" stroke="${T}" stroke-width="5"/><path d="M-7,${(-b + 66).toFixed(0)}V0" stroke="#fff" stroke-width="6" opacity=".35"/></g>`; x += 50 + az() * 8; }
      return s;
    },
    bolsas(az, w, h, col) {
      let s = '', x = 6;
      while (x < w - 126) { const b = h * (0.72 + az() * 0.24), k = col(); s += `<g transform="translate(${x.toFixed(0)},0)"><path d="M6,-10Q-4,${(-b * 0.5).toFixed(0)} 10,${(-b + 24).toFixed(0)}L4,${(-b).toFixed(0)}H116L110,${(-b + 24).toFixed(0)}Q124,${(-b * 0.5).toFixed(0)} 114,-10Q112,0 100,0H20Q8,0 6,-10Z" fill="${k}" ${TF}/><path d="M10,${(-b + 24).toFixed(0)}H110" stroke="${T}" stroke-width="5" stroke-dasharray="9 9"/><circle cx="60" cy="${(-b * 0.44).toFixed(0)}" r="28" fill="${ET}"/></g>`; x += 130 + (az() < 0.15 ? 44 : 0); }
      return s;
    },
  };
  /* Pared llena de estantes. ys: donde va cada tabla; que: un producto o varios (uno por estante, de arriba hacia abajo) */
  const estanteria = (o, c, ys, h) => {
    const que = [].concat(o.estantes), az = generador(31), k = (o.productos || [c.mueble, c.zocalo, 'var(--acento)', 'var(--acento-2)', cla(c.zocalo, 45), osc(c.mueble, 34), cla(c.mueble, 40)]), X = -470, A = 2000; let u = -1;
    const col = () => { let i = Math.floor(az() * k.length); if (i === u) i = (i + 1) % k.length; u = i; return `color-mix(in oklab, ${k[i]} 72%, ${c.pared})`; };
    return `<g data-fondo="estantes"${o.tenue === false ? '' : ` opacity="${o.tenue ? 0.42 : 0.64}"`}>${ys.map((y, i) => `<rect x="${X - 40}" y="${y - h - 24}" width="${A + 80}" height="${h + 24}" fill="${osc(c.pared, 15)}"/><g transform="translate(${X},${y})">${elegir(PRODUCTOS, que[i % que.length], 'lo que va en los estantes')(az, A, h, col)}</g><rect x="${X - 40}" y="${y}" width="${A + 80}" height="24" fill="${osc(c.pared, 40)}" ${TF}/>`).join('')}</g>`;
  };

  /* Lo que cuelga arriba, delante de todo */
  const COLGADOS = {
    banderines(az, w, col) { let s = '', d = ''; const n = Math.round(w / 200), p = w / n; for (let i = 0; i < n; i++) { d += `${i ? '' : 'M0,0'}Q${(i + 0.5) * p},52 ${(i + 1) * p},0`; for (const [u, g] of [[0.2, 11], [0.5, 0], [0.8, -11]]) s += `<path transform="translate(${((i + u) * p).toFixed(0)},${(104 * u * (1 - u)).toFixed(0)}) rotate(${g})" d="M-25,0H25L0,56Z" fill="${col()}" ${TF}/>`; } return `${s}<path d="${d}" fill="none" stroke="${T}" stroke-width="7"/>`; },
    luces(az, w, col, c) { let s = '', d = ''; const n = Math.round(w / 266), p = w / n; for (let i = 0; i < n; i++) { d += `${i ? '' : 'M0,0'}Q${(i + 0.5) * p},62 ${(i + 1) * p},0`; for (const u of [0.16, 0.5, 0.84]) { const x = ((i + u) * p).toFixed(0), y = 124 * u * (1 - u); s += `<circle cx="${x}" cy="${(y + 34).toFixed(0)}" r="30" fill="${c.luz}" opacity=".28"/><rect x="${x - 7}" y="${y.toFixed(0)}" width="14" height="16" fill="${T}"/><circle cx="${x}" cy="${(y + 30).toFixed(0)}" r="16" fill="#fff6cf" ${TF}/>`; } } return `<path d="${d}" fill="none" stroke="${T}" stroke-width="7"/>${s}`; },
  };
  /* e.cerca(): algo pegado a la camara, grande y fuera de foco. Va en la franja que tapan las apps: da profundidad sin quitarle lugar a la historia.
     Con la camara de lejos se ve entero; al acercarse queda atras de la camara y se va solo. */
  const cerca = (e, que, o) => {
    const op = { ...(e.opDeco || {}), ...o }, c = tema(op), arriba = o.lado ? o.lado === 'arriba' : !!COLGADOS[que], az = generador(o.semilla || 47), k = o.escala || (arriba ? 1.5 : 2.4), ancho = Math.ceil(1240 / k), periodo = ancho * k, alto = 230;
    const L = op.productos || [c.mueble, 'var(--acento)', 'var(--acento-2)', cla(c.zocalo, 30), c.zocalo]; let u = -1;
    const col = () => { let i = Math.floor(az() * L.length); if (i === u) i = (i + 1) % L.length; u = i; return `color-mix(in oklab, ${L[i]} 90%, ${T})`; };
    const propio = String(que).trim().startsWith('<'); if (!propio) elegir({ ...PRODUCTOS, ...COLGADOS }, que, 'lo que va cerca de la camara');
    const fila = propio ? que : arriba ? elegir(COLGADOS, que, 'lo que cuelga arriba')(az, ancho, col, c) : elegir(PRODUCTOS, que, 'lo que va abajo')(az, ancho, alto, col, c);
    const asoma = o.asoma || (arriba ? 0 : 300), foco = o.desenfoque === undefined ? (arriba ? 4 : 7) : o.desenfoque, base = arriba ? -26 : propio ? H : H + alto * k - asoma;
    const g = e.svg(`<g style="filter:blur(${foco}px)">${propio ? `<g transform="translate(${W / 2},0) scale(${o.escala || 1})"><g class="propio">${fila}</g></g>` : [0, 1].map((i) => `<g transform="translate(${(i * periodo).toFixed(1)},0) scale(${k})"><g class="fila">${fila}</g></g>`).join('')}</g>`, { fija: true, x: 0, y: base, capa: o.capa || 70 });
    if (!propio && (o.asoma || !arriba)) { const b = g.el.querySelector('.fila').getBBox(), mueve = arriba ? (o.asoma + 26) / k - b.y - b.height : (Math.max(H, H - asoma - b.y * k) - base) / k; for (const n of g.el.querySelectorAll('.fila')) n.setAttribute('transform', `translate(0,${mueve.toFixed(1)})`); } // unos panes miden menos que un libro: se mide la fila
    if (propio && o.asoma) { const d = g.el.querySelector('.propio'), b = d.getBBox(), z = o.escala || 1; d.setAttribute('transform', `translate(0,${(arriba ? (o.asoma + 26) / z - b.y - b.height : -o.asoma / z - b.y).toFixed(1)})`); } // se ven justo esos px
    const P = e.camara.pistas, gira = (v) => -(((v % periodo) + periodo) % periodo);
    g.suma('x', (t) => { const v = (P.x.en(t) - W / 2) * P.zoom.en(t) * 1.3; return propio ? -v : gira(v + 90); });
    g.suma('y', (t) => { const z = P.zoom.en(t) - 1, v = (P.y.en(t) - H / 2) * 0.3; return arriba ? -Math.max(0, z * 420 + Math.max(0, v)) : Math.max(-30, z * 620 - v); });
    e.cuadros.push((t) => { const a = Math.max(0, ...(e.luces || []).map((l) => l.nodo.pistas.opacidad.en(t))); g.el.style.filter = a > 0.01 ? `brightness(${(1 - a).toFixed(3)})` : ''; }); // si se corta la luz, esto tambien queda a oscuras
    g.deco = true; return g;
  };
  /* e.reloj('21:40', { hasta: '23:00' }): reloj de pared que marca la hora de la historia; con hasta, las agujas corren */
  const reloj = (e, hora, o) => {
    const c = tema({ ...(e.opDeco || {}), ...o }), lee = (x) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(x).trim()); if (!m || m[1] > 24 || m[2] > 59) throw new Error(`reloj(): la hora va como '21:40'; llego "${x}".`); return m[1] * 60 + +m[2]; };
    const a = lee(hora); let b = o.hasta === undefined ? a : lee(o.hasta); if (b < a) b += 1440; // paso la medianoche
    const n = e.svg(`<circle r="100" fill="${o.color || c.mueble}" ${TR}/><circle r="80" fill="#fffaf0" stroke="${T}" stroke-width="6"/><g stroke="${T}" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => `<path d="M0,-68V${i % 3 ? -62 : -52}" transform="rotate(${i * 30})" stroke-width="${i % 3 ? 5 : 9}"/>`).join('')}</g><path class="h" d="M0,9V-36" stroke="${T}" stroke-width="13" stroke-linecap="round"/><path class="m" d="M0,13V-58" stroke="${T}" stroke-width="8" stroke-linecap="round"/><circle r="9" fill="var(--acento)" stroke="${T}" stroke-width="5"/>`, { x: o.x === undefined ? 610 : o.x, y: o.y === undefined ? 400 : o.y, escala: (o.alto || 170) / 200, capa: o.capa || 6 });
    const t0 = e.tiempo(o.en), dura = o.dura || 1.6, H = n.el.querySelector('.h'), M = n.el.querySelector('.m');
    e.cuadros.push((t) => { const p = b === a ? 1 : Math.min(1, Math.max(0, (t - t0) / dura)), v = a + (b - a) * (p * p * (3 - 2 * p)); H.setAttribute('transform', `rotate(${(v / 2).toFixed(2)})`); M.setAttribute('transform', `rotate(${(v * 6).toFixed(2)})`); });
    if (b !== a) { if (o.sonido !== false) for (let k = 0; k < dura; k += 0.12) e.efecto('click', t0 + k, 0.16); if (o.espera !== false) e.ocupa(t0 + dura, o); }
    n.deco = true; return n;
  };

  const Decorados = {
    /* Vitrina de heladeria vista desde el lado de los helados: la gente aparece del otro lado del vidrio.
       Bateas con y=1500; clientes con y=1175 a 1230 y capa 12, chicos con y=1200 y escala 0.92. El fondo de la vitrina les tapa el corte de abajo. */
    vitrina(o, e) {
      const c = tema(o), noche = (o.momento || 'dia') === 'noche'; e.colorBase = c.pared;
      const pared = e.svg(`<rect x="${X0}" y="-600" width="${AN}" height="2000" fill="${c.pared}"/>${trama(-60, 560, osc(c.pared, 9))}<path d="M${X0},640H${X0 + AN}" stroke="${osc(c.pared, 20)}" stroke-width="10"/>${azulejos(650, 700, c.zocalo)}
        <g transform="translate(700,250)"><rect width="300" height="380" rx="18" fill="${c.cielo[0]}" ${TR}/><path d="M0,260q70,-90 150,-20t150,-30V362a18,18 0 0 1 -18,18H18a18,18 0 0 1 -18,-18Z" fill="${osc(c.cielo[1], noche ? 40 : 8)}"/><path d="M150,0V380M0,190H300" stroke="${T}" stroke-width="9"/><rect width="300" height="380" rx="18" fill="none" ${TR}/></g>
        ${((l) => pizarra(80, 622 - (112 + l.length * 50), 440, 112 + l.length * 50, o.pizarra || 'GUSTOS', l, c.pizarra))(o.gustos || ['dulce de leche', 'chocolate', 'frutilla', 'limón'])}${suNombre(o) ? lampara(96, 170, c, true) + lampara(972, 150, c, true) : lampara(300, 190, c, true) + lampara(860, 150, c, true)}`, { capa: 1, lejos: 0.35 });
      const letrero = letreroColgado(e, c, suNombre(o), o, 0.35, 214);
      const fondo = e.svg(`<rect x="${X0}" y="1150" width="${AN}" height="260" fill="${osc(c.acero, 9)}"/><path d="M${X0},1150H${X0 + AN}" stroke="${T}" stroke-width="8"/><path d="M${X0},1168H${X0 + AN}" stroke="${cla(c.acero, 45)}" stroke-width="10"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${X0 + 160 + i * 330},1186V1400" stroke="${osc(c.acero, 24)}" stroke-width="6"/>`).join('')}`, { capa: 13 });
      const vidrio = e.svg(`<path d="M${X0},1020H${X0 + AN}V1420H${X0}Z" fill="#dff3f5" opacity="${c.vidrio}"/><g fill="#fff" opacity=".2"><path d="M120,1024H250L70,1420H-60Z"/><path d="M290,1024H330L150,1420H110Z"/><path d="M820,1024H960L780,1420H640Z"/><path d="M1500,1024H1640L1460,1420H1320Z"/></g><rect x="${X0}" y="996" width="${AN}" height="34" rx="12" fill="${cla(c.acero, 40)}" ${TR}/>`, { capa: 15 });
      const base = e.svg(`<rect x="${X0}" y="1386" width="${AN}" height="150" fill="${c.acero}"/><path d="M${X0},1386H${X0 + AN}" stroke="${T}" stroke-width="9"/><rect x="${X0}" y="1396" width="${AN}" height="16" fill="#fff" opacity=".6"/>`, { capa: 16 });
      const frente = e.svg(`<rect x="${X0}" y="1506" width="${AN}" height="900" fill="${c.mueble}"/><path d="M${X0},1506H${X0 + AN}" stroke="${T}" stroke-width="10"/><rect x="${X0}" y="1516" width="${AN}" height="34" fill="${cla(c.mueble, 30)}"/>${hayGuarda(o) ? guarda(o, X0, 1604, AN, 170) : Array.from({ length: 12 }, (_, i) => `<path d="M${X0 + i * 250 + 40},1600h170v230h-170Z" fill="none" stroke="${osc(c.mueble, 24)}" stroke-width="9" stroke-linejoin="round"/>`).join('')}`, { capa: 19 });
      return { pared, letrero, fondo, vidrio, base, frente };
    },

    /* Mostrador de cualquier local: quien atiende va con y=1290 y capa 12 (el mueble lo tapa); clientes adelante, y=1800. */
    mostrador(o, e) {
      const c = tema(o);
      const estante = (y) => `<rect x="560" y="${y}" width="470" height="22" rx="8" fill="${osc(c.pared, 38)}" ${TR}/>${(o.productos || ['#ef7f95', '#f0c45a', '#7cc6b0', '#c4783a']).map((k, i) => `<g transform="translate(${606 + i * 108},${y})"><path d="M-34,0V-78q0,-18 18,-18h32q18,0 18,18V0Z" fill="${k}" ${TR}/><rect x="-28" y="-112" width="56" height="20" rx="8" fill="#fffdf6" ${TR}/></g>`).join('')}`;
      const pared = e.svg(`<rect x="${X0}" y="-600" width="${AN}" height="2100" fill="${c.pared}"/>${trama(-60, 700, osc(c.pared, 9))}${azulejos(860, 520, c.zocalo)}<path d="M${X0},856H${X0 + AN}" stroke="${T}" stroke-width="9"/>${o.estantes ? estanteria(o, c, [470, 696, 922, 1148], 172) : ''}${o.estantes && !o.pizarra && !o.lineas ? '' : ((l) => pizarra(60, 290, 420, Math.max(330, 112 + l.length * 50), o.pizarra || 'HOY', l, c.pizarra))(o.lineas || ['1/4 kilo', '1/2 kilo', '1 kilo', 'cucurucho'])}${o.estantes ? '' : estante(470) + estante(700)}${suNombre(o) ? lampara(110, 150, c, true) + lampara(960, 150, c, true) : lampara(540, 150, c, true)}`, { capa: 1, lejos: 0.3 });
      const letrero = letreroColgado(e, c, suNombre(o), o, 0.3, 214);
      const mueble = e.svg(`<rect x="${X0}" y="1236" width="${AN}" height="1200" fill="${c.mueble}"/><rect x="${X0}" y="1200" width="${AN}" height="58" rx="10" fill="${cla(c.piso, 34)}" ${TR}/>${hayGuarda(o) ? guarda(o, X0, 1360, AN, 200) : Array.from({ length: 14 }, (_, i) => `<path d="M${X0 + i * 210 + 30},1310h150v420h-150Z" fill="${osc(c.mueble, 10)}" stroke="${osc(c.mueble, 28)}" stroke-width="8" stroke-linejoin="round"/>`).join('')}<rect x="${X0}" y="1800" width="${AN}" height="700" fill="${c.piso}"/><path d="M${X0},1800H${X0 + AN}" stroke="${T}" stroke-width="9"/>`, { capa: 14 });
      const caja = o.caja === false ? null : e.svg(`<g transform="translate(870,1204)"><path d="M-120,0V-90L-86,-170H96L128,-90V0Z" fill="#5a6470" ${TR}/><rect x="-70" y="-216" width="150" height="70" rx="10" fill="#2f3b38" ${TR}/><text x="5" y="-168" text-anchor="middle" font-family="var(--fuente-relato)" font-weight="800" font-size="42" fill="#9ef0b8">${limpio(o.total || '$')}</text><g fill="#f3efe4">${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${-74 + (i % 3) * 52}" y="${-122 + Math.floor(i / 3) * 40}" width="38" height="26" rx="6"/>`).join('')}</g></g>`, { capa: 15 });
      return { pared, letrero, mueble, caja };
    },

    /* Salon de cualquier local, con el piso a la vista: maquinas, freezers, mesas, gente de cuerpo entero.
       rotulo: nombre en el cartel colgado ('' lo saca y cuelga una lampara); ventana: false. En el piso: y=1690. Gente asomada detras de algo grande: y=1325 y capa 12. afiche: papel pegado en la pared ('una linea|otra'). */
    salon(o, e) {
      e.colorBase = tema(o).pared; const c = tema(o), id = 'ds' + ++serie, noche = o.momento === 'noche', nombre = o.rotulo === undefined ? (window.MARCA || {}).nombre || 'Tu local' : o.rotulo;
      const pared = e.svg(`<rect x="${X0}" y="-700" width="${AN}" height="1500" fill="${c.pared}"/>${c.neon ? trama(-60, 720, osc(c.pared, 11)) : `<g fill="${osc(c.pared, 6)}">${Array.from({ length: 24 }, (_, i) => `<rect x="${X0 + i * 120}" y="-700" width="60" height="1490"/>`).join('')}</g>`}${azulejos(800, 760, c.zocalo)}${guarda(o, X0, 826, AN, 130)}
        <rect x="${X0}" y="778" width="${AN}" height="38" fill="${c.mueble}"/><path d="M${X0},778H${X0 + AN}M${X0},816H${X0 + AN}" stroke="${T}" stroke-width="8"/><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.cielo[0]}"/><stop offset="1" stop-color="${c.cielo[1]}"/></linearGradient></defs>
        ${o.estantes ? estanteria(o, c, [470, 712, 954, 1196, 1438], 186) : ''}${o.ventana === false || o.estantes ? '' : `<g transform="translate(836,150)"><rect width="250" height="320" rx="14" fill="url(#${id})" ${TR}/>${noche ? '<circle cx="176" cy="86" r="34" fill="#fff3cf"/>' : `<path d="M6,256q60,-70 120,-24t118,-20V300q0,14 -14,14H20q-14,0 -14,-14Z" fill="${osc(c.cielo[1], 12)}"/>`}<path d="M125,0V320M0,160H250" stroke="#fffaf0" stroke-width="15"/><rect width="250" height="320" rx="14" fill="none" ${TR}/></g>`}${nombre ? '' : lampara(420, 170, c, true, 1370)}${o.ventana === false && !o.estantes ? lampara(930, 210, c, true, 1330) : ''}`, { capa: 1, lejos: 0.15 });
      const ys = [0, 46, 112, 204, 330, 500, 760, 1100], ancho = (f) => 150 * (1 + f * 0.27), x = (j, f) => (540 + j * ancho(f)).toFixed(0);
      const piso = e.svg(`<rect x="${X0}" y="1540" width="${AN}" height="1100" fill="${cla(c.piso, 34)}"/><g fill="${c.piso}">${ys.slice(0, -1).map((y, f) => Array.from({ length: 26 }, (_, i) => i - 13).filter((j) => (j + f) % 2 === 0).map((j) => `<path d="M${x(j, f)},${1540 + y}H${x(j + 1, f)}L${x(j + 1, f + 1)},${1540 + ys[f + 1]}H${x(j, f + 1)}Z"/>`).join('')).join('')}</g><rect x="${X0}" y="1516" width="${AN}" height="28" fill="${cla(c.pared, 50)}"/><path d="M${X0},1516H${X0 + AN}M${X0},1544H${X0 + AN}" stroke="${T}" stroke-width="7"/>`, { capa: 2 });
      const letrero = letreroColgado(e, c, nombre, o, 0.15);
      const afiche = o.afiche ? e.svg(((l) => `<g transform="rotate(-3)"><rect x="-128" y="${-40 - l.length * 30}" width="256" height="${80 + l.length * 60}" rx="8" fill="#fffaf0" ${TR}/>${l.map((s, i) => `<text y="${18 + (i - (l.length - 1) / 2) * 60}" text-anchor="middle" font-family="var(--fuente-mano)" data-ancho="226" font-size="${Math.min(56, (226 / Math.max(4, s.length)) * 2).toFixed(0)}" fill="#c23a24">${limpio(s)}</text>`).join('')}</g>`)(String(o.afiche).split('|')), { x: o.aficheX || 150, y: o.aficheY || 440, capa: 3, lejos: 0.15 }) : null;
      // puerta a la vereda: d.abrePuerta({ en }) la abre y entra la luz, que con el lugar apagado se ve en el piso
      let vano = null, hoja = null, rayo = null;
      if (o.puerta) {
        const g = 'dq' + ++serie, abierta = o.puerta === 'abierta';
        vano = e.svg(`<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.cielo[0]}"/><stop offset="1" stop-color="${c.cielo[1]}"/></linearGradient><clipPath id="${g}c"><rect x="-140" y="-890" width="280" height="890"/></clipPath></defs><g clip-path="url(#${g}c)"><rect x="-140" y="-890" width="280" height="890" fill="${noche ? c.luz : `url(#${g})`}"/>${noche ? '' : `<rect x="-150" y="-470" width="150" height="420" fill="${osc(c.cielo[1], 18)}"/><circle cx="74" cy="-330" r="96" fill="#5f9a4e"/><path d="M74,-240V-60" stroke="#8b6a4e" stroke-width="22"/>`}<rect x="-140" y="-64" width="280" height="64" fill="${cla(c.piso, 30)}"/></g><rect x="-140" y="-890" width="280" height="890" fill="none" stroke="${cla(c.mueble, 60)}" stroke-width="34"/><rect x="-158" y="-908" width="316" height="908" fill="none" ${TR}/><rect x="-122" y="-872" width="244" height="872" fill="none" stroke="${T}" stroke-width="7"/>`, { x: 890, y: 1546, capa: 4, lejos: 0.15 });
        rayo = e.svg(`<defs><linearGradient id="${g}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.luz}"/><stop offset="1" stop-color="${c.luz}" stop-opacity=".25"/></linearGradient></defs><path d="M750,1548H1030L880,2100H-60Z" fill="url(#${g}r)"/>`, { capa: 4, lejos: 0.15 }); rayo.el.style.mixBlendMode = 'screen';
        hoja = e.svg(`<rect x="-244" y="-872" width="244" height="872" fill="${c.mueble}" ${TR}/><rect x="-206" y="-826" width="168" height="430" rx="10" fill="${noche ? c.luz : c.cielo[1]}" ${TR}/><path d="M-186,-420L-110,-810H-74L-150,-420Z" fill="#fff" opacity=".4"/><rect x="-206" y="-330" width="168" height="270" rx="10" fill="none" stroke="${osc(c.mueble, 24)}" stroke-width="9"/><circle cx="-214" cy="-360" r="14" fill="${c.luz}" ${TR}/>`, { x: 1012, y: 1546, escalaX: abierta ? 0.2 : 1, capa: 5, lejos: 0.15 });
      }
      const mueve = (abre) => (q = {}) => { const { sonido, ...r } = q; hoja.va({ escalaX: abre ? 0.2 : 1 }, { dura: 0.3, curva: 'sale', ...r }); if (sonido !== false) e.sonido(sonido || (abre ? 'campana' : 'golpe'), { en: r.en, volumen: 0.6 }); return hoja; };
      if (hoja) e.cuadros.push((t) => { const a = Math.min(1, Math.max(0, (1 - hoja.pistas.escalaX.en(t)) / 0.8)), oscuro = (e.luces || []).some((x) => t >= x.t0 && t < x.t1); rayo.el.style.visibility = a > 0.02 ? '' : 'hidden'; rayo.el.style.opacity = (a * (oscuro ? 0.75 : 0.28)).toFixed(3); });
      return { pared, piso, letrero, afiche, puerta: hoja && [vano, rayo, hoja], abrePuerta: hoja && mueve(true), cierraPuerta: hoja && mueve(false) };
    },

    /* La entrada vista desde adentro, con la persiana: d.baja({ hasta: 0.6 }) y d.sube(). Gente adentro: piso y=1690. Afuera: y=1590 con capa 4, y se ve por debajo de la persiana. El borde queda en y = 480 + 1060 * hasta. */
    persiana(o, e) {
      e.colorBase = tema(o).pared; const c = tema(o), id = 'dp' + ++serie, noche = o.momento === 'noche', az = generador(o.semilla || 6), L = 190, R = 890, Y0 = 440, Y1 = 1546, chapa = osc(c.acero, noche ? 30 : 12), en = (k) => 480 + 1060 * Math.min(1, Math.max(0, k));
      let casas = ''; for (let x = -240; x < 1320; ) { const w = 230 + az() * 110, h = 420 + az() * 330, k = [c.zocalo, cla(c.mueble, 34), cla(c.zocalo, 34)][Math.floor(az() * 3)]; casas += `<rect x="${x.toFixed(0)}" y="${(1400 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${(h + 20).toFixed(0)}" fill="${k}" ${TF}/>`; for (let y = 1400 - h + 50; y < 1270; y += 112) for (let q = x + 34; q < x + w - 50; q += 88) casas += `<rect x="${q.toFixed(0)}" y="${y.toFixed(0)}" width="44" height="62" rx="5" fill="${az() > (noche ? 0.5 : 0.9) ? c.luz : osc(k, noche ? 34 : 16)}"/>`; x += w + 4; }
      const calle = e.svg(`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.cielo[0]}"/><stop offset="1" stop-color="${c.cielo[1]}"/></linearGradient></defs><rect x="-300" y="200" width="1700" height="1300" fill="url(#${id})"/>${noche ? '<circle cx="330" cy="560" r="44" fill="#fff3cf"/>' : ''}${casas}<rect x="-300" y="1400" width="1700" height="70" fill="${cla(c.piso, 24)}" ${TF}/><rect x="-300" y="1466" width="1700" height="120" fill="${noche ? '#2a2540' : '#6d6a72'}"/>${noche ? `<path d="M640,470L470,1470H860Z" fill="${c.luz}" opacity=".18"/>` : ''}<path d="M700,1420V520q0,-60 -70,-60" fill="none" stroke="${T}" stroke-width="16"/><path d="M600,452h64v30h-64Z" fill="${noche ? c.luz : ET}" ${TF}/>`, { capa: 1, lejos: 0.12 });
      const hoja = e.svg(`<rect x="${L - 540 - 8}" y="-1300" width="${R - L + 16}" height="1300" fill="${chapa}"/>${Array.from({ length: 25 }, (_, i) => `<path d="M${L - 548},${-44 - i * 50}H${R - 532}" stroke="${osc(c.acero, 46)}" stroke-width="7"/><path d="M${L - 548},${-34 - i * 50}H${R - 532}" stroke="${cla(c.acero, 34)}" stroke-width="6" opacity=".7"/>`).join('')}<rect x="${L - 548}" y="-46" width="${R - L + 16}" height="46" fill="${osc(c.acero, 40)}" ${TR}/><path d="M-60,-23H60" stroke="${T}" stroke-width="13" stroke-linecap="round"/>`, { x: 540, y: en(o.bajada || 0), capa: 7 });
      const pared = e.svg(`<path fill-rule="evenodd" d="M${X0},-700H${X0 + AN}V1560H${X0}ZM${L},${Y0}V1560H${R}V${Y0}Z" fill="${c.pared}"/><g fill="${osc(c.pared, 6)}">${Array.from({ length: 24 }, (_, i) => X0 + i * 120).map((x) => `<rect x="${x}" y="-700" width="60" height="${x + 60 > L && x < R ? 1000 : 1800}"/>`).join('')}</g>${[[X0, L - X0], [R, X0 + AN - R]].map(([x, w]) => `<rect x="${x}" y="1120" width="${w}" height="430" fill="${c.zocalo}"/><rect x="${x}" y="1100" width="${w}" height="34" fill="${c.mueble}" ${TF}/>`).join('')}
        <path d="M${L},1556V${Y0}H${R}V1556" fill="none" stroke="${cla(c.mueble, 50)}" stroke-width="40"/><path d="M${L + 20},1556V${Y0 + 20}H${R - 20}V1556M${L - 20},1556V${Y0 - 20}H${R + 20}V1556" fill="none" ${TR}/><rect x="${L - 60}" y="${Y0 - 150}" width="${R - L + 120}" height="150" rx="18" fill="${osc(c.acero, 18)}" ${TR}/><path d="M${L - 20},${Y0 - 104}H${R + 20}M${L - 20},${Y0 - 58}H${R + 20}" stroke="${osc(c.acero, 44)}" stroke-width="7"/>
        <rect x="${X0}" y="${Y1}" width="${AN}" height="1100" fill="${c.piso}"/><g stroke="${osc(c.piso, 18)}" stroke-width="7">${[70, 170, 310, 500].map((y) => `<path d="M${X0},${Y1 + y}H${X0 + AN}"/>`).join('')}${Array.from({ length: 21 }, (_, i) => i - 10).map((i) => `<path d="M${540 + i * 130},${Y1}L${540 + i * 320},2700"/>`).join('')}</g><path d="M${X0},${Y1}H${X0 + AN}" stroke="${T}" stroke-width="9"/>`, { capa: 8 });
      const luz = e.svg(`<path d="M${L + 24},${Y1 + 5}H${R - 24}L${R + 170},2060H${L - 170}Z" fill="${c.luz}"/>`, { capa: 9 }); luz.el.style.mixBlendMode = 'soft-light';
      e.cuadros.push((t) => { luz.el.style.opacity = (0.85 * Math.min(1, Math.max(0, (1540 - hoja.pistas.y.en(t)) / 1060))).toFixed(3); });
      const mueve = (fin) => (q = {}) => { const { hasta = fin, sonido, ...r } = q; hoja.va({ y: en(hasta) }, { dura: 1, curva: 'suave', ...r }); if (sonido !== false) e.sonido(sonido || 'persiana', { en: r.en, volumen: 0.8 }); return hoja; };
      return { calle, hoja, pared, luz, baja: mueve(1), sube: mueve(0) };
    },

    /* Frente de un local. rotulo = nombre en el cartel. Vereda para actores: y=1740.
       frente: 'toldo' (puerta y vidriera) o 'ventanal' (kiosco de ventanas corridas con cartel redondo).
       Con kit de marca usa solo el logo, los colores y la guarda. */
    fachada(o, e) {
      if ((o.frente || (window.MARCA || {}).frente) === 'ventanal') return Decorados.ventanal(o, e);
      const c = tema(o), id = 'dc' + ++serie, noche = o.momento === 'noche', toldo = o.toldo || c.mueble, n = 9, a = 980 / n;
      const nombre = o.rotulo || (window.MARCA || {}).nombre || 'Tu local';
      const fondo = e.svg(`${cielo(c, id, o)}${[[-700, 520, 420], [-260, 700, 330], [1010, 600, 380], [1400, 460, 420]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="1300" fill="${osc(c.cielo[1], noche ? 46 : 22)}"/>`).join('')}`, { capa: 0, lejos: 0.5 });
      const local = e.svg(`<rect x="40" y="520" width="1000" height="1120" fill="${c.pared}" ${TR}/><rect x="20" y="480" width="1040" height="52" rx="10" fill="${osc(c.pared, 22)}" ${TR}/>
        <rect x="110" y="560" width="860" height="170" rx="28" fill="${o.colorCartel || 'var(--tinta)'}" ${TR}/><text x="540" y="${(642 + Math.min(118, (820 / Math.max(5, nombre.length)) * 1.72) * 0.34).toFixed(0)}" text-anchor="middle" font-family="var(--fuente-titulo)" data-ancho="790" font-size="${Math.min(118, (820 / Math.max(5, nombre.length)) * 1.72).toFixed(0)}" fill="${c.luz}">${limpio(nombre)}</text>
        <rect x="100" y="930" width="530" height="560" rx="10" fill="${noche ? '#ffd98a' : '#c9ecee'}" ${TR}/><path d="M130,1470L300,950H420L250,1470Z" fill="#fff" opacity=".3"/><path d="M365,930V1490" stroke="${T}" stroke-width="9"/><rect x="80" y="1486" width="570" height="44" rx="8" fill="${c.zocalo}" ${TR}/>
        <rect x="710" y="930" width="260" height="710" rx="10" fill="${c.zocalo}" ${TR}/><rect x="746" y="970" width="188" height="380" rx="8" fill="${noche ? '#ffd98a' : '#c9ecee'}" ${TR}/><circle cx="936" cy="1420" r="15" fill="${c.luz}" ${TR}/>
        <g>${Array.from({ length: n }, (_, i) => `<path d="M${50 + i * a},800H${50 + (i + 1) * a}V930q0,${a / 2} ${-a / 2},${a / 2}t${-a / 2},${-a / 2}Z" fill="${i % 2 ? '#fffdf6' : toldo}" stroke="${T}" stroke-width="8" stroke-linejoin="round"/>`).join('')}<rect x="40" y="776" width="1000" height="40" rx="12" fill="${osc(toldo, 12)}" ${TR}/></g>
        ${noche ? `<path d="M100,1530L-120,1900H820L640,1530Z" fill="${c.luz}" opacity=".16"/>` : ''}`, { capa: 2 });
      const vereda = e.svg(`<rect x="${X0}" y="1640" width="${AN}" height="700" fill="${c.piso}"/><path d="M${X0},1640H${X0 + AN}" stroke="${T}" stroke-width="9"/><g stroke="${osc(c.piso, 16)}" stroke-width="7"><path d="M${X0},1720H${X0 + AN}M${X0},1840H${X0 + AN}"/>${Array.from({ length: 24 }, (_, i) => `<path d="M${X0 + i * 125},1640l-50,300"/>`).join('')}</g>`, { capa: 3 });
      return { fondo, local, vereda };
    },

    ventanal(o, e) {
      const c = tema(o), id = 'dv' + ++serie, noche = o.momento === 'noche', m = window.MARCA || {}, logo = o.logo === undefined ? m.logo : o.logo, nombre = o.rotulo || m.nombre || 'Tu local';
      const r = m.logoProp || 1, [lw, lh] = r > 0.8 && r < 1.25 ? [160, 160] : [(150 * r) / Math.hypot(1, r), 150 / Math.hypot(1, r)], vasos = o.vasos === undefined ? !m.rubro || /helad|gelat|caf[eé]|bar\b|jugo|yogur|licuad/i.test(m.rubro) : o.vasos;
      const fondo = e.svg(`${cielo(c, id, o)}${[[-760, 700, 420], [1240, 640, 420]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="1100" fill="${osc(c.cielo[1], noche ? 46 : 22)}"/>`).join('')}`, { capa: 0, lejos: 0.5 });
      const vidrio = noche ? c.luz : '#cfe9f2', x0 = -260, an = 1600;
      const ventana = (x, w) => `<rect x="${x}" y="930" width="${w}" height="350" fill="${vidrio}" stroke="#f4f7fa" stroke-width="22"/><rect x="${x - 11}" y="919" width="${w + 22}" height="372" fill="none" ${TR}/><path d="M${x + 30},1262L${x + w * 0.5},950H${x + w * 0.68}L${x + w * 0.3},1262Z" fill="#fff" opacity=".28"/>${(vasos ? [0, 1, 2] : []).map((i) => `<g transform="translate(${x + 44 + i * (w - 88) / 2.4},1270)"><path d="M-22,0L-28,-52H28L22,0Z" fill="${c.mueble}" stroke="${T}" stroke-width="6" stroke-linejoin="round"/><path d="M-22,-52L-26,-92H26L22,-52" fill="#fffdf6" stroke="${T}" stroke-width="6" stroke-linejoin="round"/></g>`).join('')}`;
      const local = e.svg(`<rect x="${x0}" y="600" width="${an}" height="1040" fill="${c.pared}" ${TR}/>${ventana(-200, 300)}${ventana(130, 370)}${ventana(530, 370)}${ventana(930, 330)}
        <rect x="${x0}" y="560" width="${an}" height="270" fill="${c.marquesina || c.mueble}" ${TR}/>${guarda(o, x0 + 60, 606, an - 120, 180, 0.45)}<rect x="${x0 - 30}" y="818" width="${an + 60}" height="56" rx="8" fill="#f4f7fa" ${TR}/>
        <rect x="${x0 - 20}" y="1300" width="${an + 40}" height="40" rx="8" fill="#f4f7fa" ${TR}/><rect x="${x0}" y="1340" width="${an}" height="230" fill="${c.zocalo}" ${TR}/><rect x="${x0}" y="1566" width="${an}" height="76" fill="${osc('#dfe4e8', noche ? 26 : 4)}" ${TR}/>
        ${noche ? `<path d="M${x0},1642H${x0 + an}L${x0 + an + 200},1960H${x0 - 200}Z" fill="${c.luz}" opacity=".13"/>` : ''}`, { capa: 2 });
      const cartel = e.svg(`<circle r="176" fill="${c.mueble}" ${TR}/><circle r="158" fill="${logo ? '#fff' : c.mueble}"/>${logo ? `<clipPath id="${id}l"><circle r="158"/></clipPath><image href="${logo}" x="${-lw}" y="${-lh}" width="${lw * 2}" height="${lh * 2}" preserveAspectRatio="xMidYMid meet" clip-path="url(#${id}l)"/>` : `<text y="22" text-anchor="middle" font-family="var(--fuente-titulo)" data-ancho="290" font-size="${Math.min(110, (290 / Math.max(3, nombre.length)) * 1.75).toFixed(0)}" fill="${c.luz}">${limpio(nombre)}</text>`}`, { capa: 3, x: 540, y: o.cartelY || 640 });
      const vereda = e.svg(`<rect x="${X0}" y="1640" width="${AN}" height="700" fill="${c.piso}"/><path d="M${X0},1640H${X0 + AN}" stroke="${T}" stroke-width="9"/><g stroke="${osc(c.piso, 14)}" stroke-width="6"><path d="M${X0},1712H${X0 + AN}M${X0},1810H${X0 + AN}"/>${Array.from({ length: 16 }, (_, i) => `<path d="M${X0 + i * 190},1640l-70,320"/>`).join('')}</g>`, { capa: 3 });
      const arbol = o.arbol === false ? null : e.svg(`<path d="M-26,0C-14,-300 -22,-560 -60,-860L-20,-880C0,-760 8,-690 12,-640C40,-720 70,-800 110,-850L142,-826C80,-700 44,-560 34,0Z" fill="${osc('#8b6a4e', noche ? 42 : 0)}" ${TR}/><g fill="${osc('#5f9a4e', noche ? 46 : 0)}" ${TR}><path d="M-210,-900C-300,-960 -260,-1080 -150,-1070C-140,-1180 20,-1220 80,-1130C160,-1200 300,-1130 270,-1020C360,-960 300,-830 190,-850C120,-780 -20,-790 -50,-850C-110,-810 -190,-830 -210,-900Z"/></g>`, { capa: 4, x: o.arbolX || 1010, y: 1700 });
      return { fondo, local, cartel, vereda, arbol };
    },

    /* Casa: sillon de frente. Quien se sienta va con y=1560 y capa 22; el sillon tiene respaldo atras y brazos adelante. */
    living(o, e) {
      const c = tema(o), id = 'dl' + ++serie, s = o.sillon || c.mueble; e.colorBase = c.pared;
      const pared = e.svg(`<rect x="${X0}" y="-600" width="${AN}" height="2200" fill="${c.pared}"/><g fill="${osc(c.pared, 7)}">${Array.from({ length: 24 }, (_, i) => `<rect x="${X0 + i * 120}" y="-600" width="60" height="2100"/>`).join('')}</g><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.cielo[0]}"/><stop offset="1" stop-color="${c.cielo[1]}"/></linearGradient></defs>
        <g transform="translate(620,300)"><rect width="340" height="440" rx="12" fill="url(#${id})" ${TR}/>${c.astro === 'luna' ? '<circle cx="230" cy="120" r="46" fill="#fff3cf"/>' : '<circle cx="230" cy="120" r="54" fill="#fff0b8"/>'}<path d="M170,0V440M0,220H340" stroke="#fffdf6" stroke-width="18"/><rect x="-14" y="-14" width="368" height="468" rx="16" fill="none" stroke="#fffdf6" stroke-width="26"/><rect x="-28" y="-28" width="396" height="496" rx="20" fill="none" ${TR}/></g>
        <g transform="translate(130,430)"><rect width="250" height="200" rx="8" fill="#fffdf6" ${TR}/><path d="M30,170l60,-90l44,54l30,-34l58,70Z" fill="${c.zocalo}"/><circle cx="176" cy="62" r="20" fill="${c.mueble}"/></g>
        <rect x="${X0}" y="1500" width="${AN}" height="26" fill="#fffdf6"/><rect x="${X0}" y="1526" width="${AN}" height="900" fill="${c.piso}"/><path d="M${X0},1526H${X0 + AN}" stroke="${T}" stroke-width="8"/><ellipse cx="540" cy="1740" rx="640" ry="120" fill="${cla(c.zocalo, 20)}" stroke="${T}" stroke-width="8"/>`, { capa: 1, lejos: 0.15 });
      const respaldo = e.svg(`<path d="M120,1620V1190q0,-70 70,-70H890q70,0 70,70V1620Z" fill="${s}" ${TR}/><path d="M540,1130V1500" stroke="${osc(s, 26)}" stroke-width="9"/>`, { capa: 18 });
      const asiento = e.svg(`<path d="M110,1520H970V1660H110Z" fill="${cla(s, 14)}" ${TR}/><path d="M540,1524V1656" stroke="${osc(s, 26)}" stroke-width="9"/><path d="M70,1690V1440q0,-66 66,-66t66,66V1690ZM878,1690V1440q0,-66 66,-66t66,66V1690Z" fill="${osc(s, 8)}" ${TR}/><path d="M100,1656H980V1700H100Z" fill="${osc(s, 18)}" ${TR}/><path d="M140,1700v44M940,1700v44" stroke="${T}" stroke-width="24" stroke-linecap="round"/>`, { capa: 30 });
      return { pared, respaldo, asiento };
    },

    /* Calle para delivery y persecuciones: mover los edificios con lejos o con e.cuadro. Piso y=1640. */
    calle(o, e) {
      const c = tema(o), id = 'dk' + ++serie, az = generador(o.semilla || 4), noche = o.momento === 'noche';
      const fondo = e.svg(cielo(c, id, o), { capa: 0, lejos: 0.9 });
      const edificio = (x, w, h, k) => { let s = `<rect x="${x}" y="${1500 - h}" width="${w}" height="${h + 20}" fill="${k}" ${TR}/>`; for (let yy = 1500 - h + 60; yy < 1330; yy += 118) for (let xx = x + 38; xx < x + w - 60; xx += 96) s += `<rect x="${xx}" y="${yy}" width="52" height="70" rx="6" fill="${az() > (noche ? 0.45 : 0.9) ? c.luz : osc(k, noche ? 30 : 18)}"/>`; return s; };
      let x = X0, casas = ''; const tonos = [c.pared, c.zocalo, cla(c.mueble, 22), cla(c.pared, 26), osc(c.zocalo, 10)];
      while (x < X0 + AN) { const w = 250 + az() * 150; casas += edificio(x, w, 480 + az() * 520, tonos[Math.floor(az() * tonos.length)]); x += w + 6; }
      const edificios = e.svg(casas, { capa: 2, lejos: 0.35 });
      const asfalto = e.svg(`<rect x="${X0}" y="1500" width="${AN}" height="70" fill="${cla(c.piso, 20)}" ${TR}/><rect x="${X0}" y="1570" width="${AN}" height="900" fill="${noche ? '#2a2540' : '#6d6a72'}"/>${Array.from({ length: 16 }, (_, i) => `<rect x="${X0 + i * 200}" y="1716" width="112" height="20" rx="8" fill="#fff3cf" opacity=".85"/>`).join('')}`, { capa: 4 });
      return { fondo, edificios, asfalto };
    },

    /* Cocina o laboratorio donde se elabora. Mesada para objetos: y=1420; quien trabaja, y=1390 y capa 12. */
    cocina(o, e) {
      const c = tema(o);
      const pared = e.svg(`${azulejos(-600, 2000, cla(c.zocalo, 46), 120)}<g transform="translate(90,430)"><rect width="300" height="24" rx="8" fill="${c.mueble}" ${TR}/>${[50, 130, 214].map((xx, i) => `<g transform="translate(${xx},24)"><path d="M0,0V34" stroke="${T}" stroke-width="8"/>${i === 1 ? `<path d="M-14,34h28v80q0,30 -14,30t-14,-30Z" fill="${c.acero}" ${TR}/>` : `<ellipse cx="0" cy="92" rx="34" ry="58" fill="none" stroke="${T}" stroke-width="8"/><path d="M0,34V148" stroke="${T}" stroke-width="7"/>`}</g>`).join('')}</g>
        <g transform="translate(610,560)"><rect width="380" height="700" rx="26" fill="${c.acero}" ${TR}/><rect x="40" y="46" width="300" height="190" rx="16" fill="#2f3b38" ${TR}/><circle cx="110" cy="142" r="50" fill="${c.luz}" ${TR}/><path d="M110,142L138,112" stroke="${T}" stroke-width="9" stroke-linecap="round"/><g fill="${c.mueble}"><circle cx="220" cy="106" r="17"/><circle cx="276" cy="106" r="17"/></g><rect x="204" y="150" width="92" height="40" rx="8" fill="#9ef0b8"/><path d="M110,330h160v110q0,44 -80,44t-80,-44Z" fill="${cla(c.acero, 40)}" ${TR}/><path d="M26,300V660" stroke="#fff" stroke-width="12" opacity=".5" stroke-linecap="round"/></g>`, { capa: 1, lejos: 0.2 });
      const mesada = e.svg(`<rect x="${X0}" y="1400" width="${AN}" height="52" rx="8" fill="${cla(c.acero, 45)}" ${TR}/><rect x="${X0}" y="1452" width="${AN}" height="900" fill="${c.mueble}"/>${Array.from({ length: 10 }, (_, i) => `<path d="M${X0 + i * 290 + 30},1500h230v330h-230Z" fill="none" stroke="${osc(c.mueble, 24)}" stroke-width="9" stroke-linejoin="round"/>`).join('')}`, { capa: 14 });
      return { pared, mesada };
    },

    /* Fondos planos para revelaciones, remates y placas finales. */
    rayos(o, e) {
      const a = o.color || tema(o).rayos || 'var(--acento-2)', b = o.color2 || `color-mix(in oklab, ${a} 82%, #fff)`, n = o.cantidad || 16; e.colorBase = a;
      const g = e.svg(`<rect x="-1400" y="-1400" width="2800" height="2800" fill="${a}"/>${Array.from({ length: n }, (_, i) => { const p = (k) => `${(Math.cos(k) * 1900).toFixed(0)},${(Math.sin(k) * 1900).toFixed(0)}`, u = (i / n) * 6.2832; return `<path d="M0,0L${p(u)}L${p(u + 3.1416 / n)}Z" fill="${b}"/>`; }).join('')}`, { capa: 0, x: o.x || W / 2, y: o.y || H * 0.56 });
      const vel = o.velocidad === undefined ? 7 : o.velocidad; g.suma('rot', (t) => t * vel);
      return { rayos: g };
    },
    lunares(o, e) {
      const a = o.color || tema(o).rayos || 'var(--acento-2)', b = o.color2 || `color-mix(in oklab, ${a} 84%, #3a1d14)`; e.colorBase = a;
      let s = `<rect x="${X0}" y="-300" width="${AN}" height="2700" fill="${a}"/>`;
      for (let y = 0; y < 24; y++) for (let x = 0; x < 20; x++) s += `<circle cx="${-250 + x * 84 + (y % 2) * 42}" cy="${-120 + y * 92}" r="15" fill="${b}"/>`;
      const g = e.svg(s, { capa: 0 }); g.suma('y', (t) => ((t * 26) % 184) - 92);
      return { lunares: g };
    },
  };
  window.Decorados = Decorados; window.Guardas = GUARDAS; window.Cerca = cerca; window.Reloj = reloj;
})();
