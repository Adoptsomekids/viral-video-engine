/* muestra.js: arma las dos laminas. Lo llama scripts/muestra.mjs con pinta(1, datos) y pinta(2, datos).
   datos = { marca: {nombre, rubro, logo, logoProp, colores, letras, decorado, guarda, frente}, roles: [{rol, hex, uso, nombre, claro}], logoEn: {papel, fondo}, textos: {titulo, globo, placa, remate} } */
(function () {
  'use strict';
  const T = 'var(--tinta)', TR = `stroke="${T}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"`;
  const osc = (c, k) => `color-mix(in oklab, ${c} ${100 - k}%, #3a1d14)`, cla = (c, k) => `color-mix(in oklab, ${c} ${100 - k}%, #fffaf0)`;
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  const hoja = document.getElementById('hoja');
  const crear = (tag, clase, padre, html = '') => { const e = document.createElement(tag); if (clase) e.className = clase; e.innerHTML = html; padre.appendChild(e); return e; };
  const pon = (e, estilo) => { for (const k in estilo) e.style[k] = typeof estilo[k] === 'number' ? estilo[k] + 'px' : estilo[k]; return e; };

  /* ---------- texto: igual que en el motor ---------- */
  function ponerPalabras(el, texto) {
    let fuerte = false;
    String(texto).split(/\s+/).filter(Boolean).forEach((bruta, i) => {
      if (i) el.appendChild(document.createTextNode(' '));
      const s = crear('span', 'pal', el); let limpia = '', marca = fuerte;
      for (const c of bruta) { if (c === '*') { fuerte = !fuerte; if (fuerte) marca = true; } else limpia += c; }
      if (marca) s.classList.add('fuerte');
      s.textContent = limpia;
    });
  }
  function ajustarLetra(el, { ancho, alto, max, min }) {
    el.style.maxWidth = ancho + 'px';
    let lo = min, hi = max, mejor = min;
    for (let i = 0; i < 11; i++) { const m = (lo + hi) / 2; el.style.fontSize = m + 'px'; if (el.scrollWidth <= Math.max(el.clientWidth, 1) + 1 && el.offsetWidth <= ancho + 1 && el.offsetHeight <= alto) { mejor = m; lo = m; } else hi = m; }
    el.style.fontSize = Math.floor(mejor) + 'px';
    let a = Infinity, b = -Infinity; // el bloque se cierra sobre el renglon mas largo
    for (const s of el.querySelectorAll('.pal')) { const r = s.getBoundingClientRect(); a = Math.min(a, r.left); b = Math.max(b, r.right); }
    const antes = el.offsetHeight, cs = getComputedStyle(el), borde = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'].reduce((n, k) => n + parseFloat(cs[k]), 0);
    if (b > a && b - a + borde + 3 < el.offsetWidth) { el.style.width = Math.ceil(b - a + borde + 3) + 'px'; if (el.offsetHeight !== antes) el.style.width = ''; }
  }
  /* x, y = centro del cartel */
  function cartel(padre, texto, estilo, x, y, { ancho = 768, alto = 400, max, min = 40 } = {}) {
    const el = crear('div', `texto ${estilo}`, padre); ponerPalabras(el, texto);
    ajustarLetra(el, { ancho, alto, max: max || { titulo: 210, placa: 74, remate: 104, relato: 82, globo: 66 }[estilo], min });
    return pon(el, { left: x - el.offsetWidth / 2, top: y - el.offsetHeight / 2 });
  }
  function trazoGlobo(x, y, w, h, r, px, py) {
    r = Math.min(r, h / 2, w / 2);
    const abajo = py >= y + h, b = abajo ? 30 : Math.min(26, h / 4); if (!abajo) r = Math.min(r, h / 2 - b);
    const cx = limitar(px, x + r + b, x + w - r - b), cy = limitar(py, y + r + b, y + h - r - b);
    let d = `M${x + r},${y}L${x + w - r},${y}Q${x + w},${y} ${x + w},${y + r}L${x + w},${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}`;
    if (abajo) d += `L${cx + b},${y + h}Q${(cx + px) / 2 + 12},${(y + h + py) / 2} ${px},${py}Q${(cx + px) / 2 - 6},${(y + h + py) / 2} ${cx - b},${y + h}`;
    d += `L${x + r},${y + h}Q${x},${y + h} ${x},${y + h - r}`;
    if (!abajo && px < x) d += `L${x},${cy + b}Q${(x + px) / 2},${(cy + py) / 2 + 12} ${px},${py}Q${(x + px) / 2},${(cy + py) / 2 - 6} ${x},${cy - b}`;
    return d + `L${x},${y + r}Q${x},${y} ${x + r},${y}Z`;
  }

  /* ---------- dibujo ---------- */
  /* Un decorado del motor, recortado: x, y, k = que parte del mundo se ve y a que escala. */
  function escena(padre, nombre, o, { x, y, ancho, alto, k = 1 }) {
    const piezas = [];
    window.Decorados[nombre](o, { svg: (dibujo, p = {}) => { const n = { dibujo, capa: p.capa || 0, x: p.x || 0, y: p.y || 0, suma() {} }; piezas.push(n); return n; } });
    piezas.sort((a, b) => a.capa - b.capa);
    const d = pon(crear('div', '', padre, `<svg width="${ancho}" height="${alto}" viewBox="${x} ${y} ${ancho / k} ${alto / k}" style="overflow:hidden">${piezas.map((p) => `<g transform="translate(${p.x},${p.y})">${p.dibujo}</g>`).join('')}</svg>`), { left: 0, top: 0 });
    for (const t of d.querySelectorAll('text[data-ancho]')) { const l = t.getComputedTextLength(), hay = Number(t.dataset.ancho); if (l > hay) { const f = Number(t.getAttribute('font-size')), g = (f * hay) / l; t.setAttribute('font-size', g.toFixed(1)); t.setAttribute('y', (Number(t.getAttribute('y')) - (f - g) * 0.34).toFixed(1)); } } // el mismo ajuste que hace el motor
    return d;
  }
  /* La bolsa del motor (cuerpo 'bolsa') con la emocion 'ilusionado', mirando al globo. */
  function bolsa(logo, k) {
    const mx = 0.8, my = -0.35, hw = 45, com = -0.95 * 13, arr = 0.95 * 12 - 0.3 * 7, aba = 0.95 * 30 + 0.3 * 74;
    const boca = `M${-hw},${com}Q0,${com + arr} ${hw},${com}C${hw * 1.02},${com + aba * 0.62} ${hw * 0.62},${com + aba} 0,${com + aba}C${-hw * 0.62},${com + aba} ${-hw * 1.02},${com + aba * 0.62} ${-hw},${com}Z`;
    const ojo = (s, x) => `<g transform="translate(${x},0)"><clipPath id="o${s}"><ellipse rx="37" ry="43"/></clipPath><ellipse rx="37" ry="43" fill="#fffdf8"/><g clip-path="url(#o${s})"><g transform="translate(${mx * 15 + (s === 'I' ? 3 : -3)},${my * 17 + 2}) scale(1.32)"><circle r="20" fill="#2a1410"/><circle cx="-7" cy="-8" r="7.5" fill="#fff"/><circle cx="8" cy="9" r="7" fill="#fff"/></g></g><ellipse rx="37" ry="43" fill="none" stroke="${T}" stroke-width="8"/></g>`;
    return `<ellipse cy="2" rx="160" ry="20" fill="${T}" opacity=".2"/><path d="M-70,-352V-410Q-70,-466 0,-466Q70,-466 70,-410V-352" fill="none" stroke="${T}" stroke-width="30" stroke-linecap="round"/><path d="M-70,-352V-410Q-70,-466 0,-466Q70,-466 70,-410V-352" fill="none" stroke="${cla(k, 40)}" stroke-width="13" stroke-linecap="round"/>
      <path d="M-160,-362H160L146,0H-146Z" fill="${k}"/><path d="M96,-362H160L146,0H60Z" fill="${osc(k, 34)}" opacity=".5"/><path d="M-160,-362H160L146,0H-146Z" fill="none" ${TR}/><path d="M-156,-322H158" stroke="${osc(k, 26)}" stroke-width="8"/><path d="M-128,-288L-120,-150" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".55"/>${logo ? `<image href="${logo}" x="-62" y="-108" width="124" height="96"/>` : ''}
      <g transform="translate(${mx * 12},${-216 + my * 10}) scale(.92)"><g opacity=".34"><ellipse cx="-96" cy="42" rx="23" ry="14" fill="#f0566a"/><ellipse cx="96" cy="42" rx="23" ry="14" fill="#f0566a"/></g>${ojo('I', -47)}${ojo('D', 47)}
        <path transform="translate(-46,-84)" d="M-28,4Q0,-9 28,3" fill="none" stroke="${T}" stroke-width="13" stroke-linecap="round"/><path transform="translate(52,-84)" d="M-28,3Q0,-9 28,4" fill="none" stroke="${T}" stroke-width="13" stroke-linecap="round"/>
        <g transform="translate(0,66)"><clipPath id="bo"><path d="${boca}"/></clipPath><path d="${boca}" fill="#5a1720"/><g clip-path="url(#bo)"><ellipse cy="${com + aba * 0.94}" rx="30" ry="20" fill="#e8657a"/><rect x="-34" y="${com + 1}" width="68" height="15" rx="5" fill="#fffdf8"/></g><path d="${boca}" fill="none" stroke="${T}" stroke-width="8" stroke-linejoin="round"/></g></g>`;
  }

  /* ---------- laminas ---------- */
  function vestir(m) {
    const c = m.colores, l = m.letras, v = { tinta: c.tinta, papel: c.papel, acento: c.acento, 'acento-2': c.acento2, fondo: c.fondo, mueble: m.decorado.mueble || '#e4572e', 'fuente-titulo': `'${l.titulo}', serif`, 'fuente-globo': `'${l.globo}', sans-serif`, 'fuente-relato': `'${l.relato}', sans-serif`, 'fuente-mano': `'${l.mano}', cursive` };
    for (const k in v) document.documentElement.style.setProperty('--' + k, v[k]);
    window.MARCA = { nombre: m.nombre, rubro: m.rubro, logo: m.logo, logoProp: m.logoProp, decorado: m.decorado, guarda: m.guarda, frente: m.frente };
    hoja.innerHTML = '';
  }

  function deMarca({ marca: m, roles, logoEn }) {
    const alto = m.guarda.dibujo === 'ninguno' ? 640 : 500; // sin guarda, el logo ocupa ese lugar
    for (const [k, x, letra] of [['papel', 0, T], ['fondo', 540, 'var(--papel)']]) {
      const d = pon(crear('div', 'mitad', hoja), { left: x, height: alto, background: `var(--${k})` });
      if (m.logo) { pon(crear('img', '', d), { height: alto - 150 }).src = m.logo; pon(crear('p', '', d, logoEn[k]), { color: letra }); }
      else { const t = crear('div', 'texto', d); pon(t, { fontFamily: 'var(--fuente-titulo)', fontWeight: '900', fontSynthesis: 'none', color: letra }); ponerPalabras(t, m.nombre); ajustarLetra(t, { ancho: 430, alto: 330, max: 130, min: 40 }); pon(t, { left: 270 - t.offsetWidth / 2, top: alto / 2 - 25 - t.offsetHeight / 2 }); pon(crear('p', '', d, logoEn[k]), { color: letra }); }
    }
    const g = window.Guardas, c1 = m.guarda.color, c2 = m.guarda.color2, h = alto === 500 && pon(crear('div', 'banda', hoja), { top: 500 });
    if (h && m.guarda.dibujo) h.innerHTML = `<svg width="1080" height="140">${g[m.guarda.dibujo](0, 0, 1080, 140, c1, c2)}</svg>`;
    else if (h) {
      h.innerHTML = `<svg width="1080" height="140">${['rombos', 'lunares', 'rayas', 'ondas'].map((k, i) => `<svg x="${i * 270}" width="270" height="140" style="overflow:hidden">${g[k](0, 0, 270, 140, c1, c2)}</svg>${i ? `<path d="M${i * 270},0V140" stroke="${T}" stroke-width="8"/>` : ''}`).join('')}</svg>`;
      ['rombos', 'lunares', 'rayas', 'ondas'].forEach((k, i) => { const p = crear('p', '', h, k); pon(p, { left: i * 270 + 135 - p.offsetWidth / 2 }); });
    }
    roles.forEach((r, i) => { pon(crear('div', 'franja', hoja, `<div><b>${r.nombre}</b><span>${r.uso}</span></div><i>${r.rol}<br>${r.hex}</i>`), { top: 640 + i * 116, background: r.hex, color: r.claro ? 'var(--tinta)' : 'var(--papel)' }); });
    for (const [momento, x] of [['dia', 0], ['noche', 540]]) escena(pon(crear('div', 'local', hoja), { left: x, top: 1220 }), 'fachada', { momento, astroX: 200, astroY: 400, arbol: false }, { x: -47, y: 262, ancho: 540, alto: 700, k: 0.46 });
    const p = crear('p', 'pie', hoja, 'El local dibujado, de día y de noche'); pon(p, { left: 540 - p.offsetWidth / 2, top: 1838 });
  }

  function deVideo({ marca: m, textos: t }) {
    const vineta = (top, height) => pon(crear('div', 'vineta', hoja), { top, height });
    // 1: titulo
    const a = vineta(24, 500); escena(a, 'rayos', { color: 'var(--fondo)', color2: 'color-mix(in oklab, var(--fondo) 88%, #fff)', x: 506, y: 560 }, { x: 0, y: 0, ancho: 1012, alto: 480 });
    cartel(a, t.titulo, 'titulo', 506, 240, { ancho: 880, alto: 400 });
    // 2: personaje, globo y subtitulo
    const b = vineta(548, 850); escena(b, 'mostrador', { momento: 'dia', caja: false }, { x: 34, y: 730, ancho: 1012, alto: 830 });
    pon(crear('div', '', b, `<svg width="1" height="1"><g transform="translate(214,512) scale(1.04)">${bolsa(m.logo, m.guarda.color)}</g></svg>`), { left: 0, top: 0 });
    const caja = crear('div', '', b), g = cartel(b, t.globo, 'globo', 712, 170, { ancho: 452, alto: 250, min: 36 });
    pon(g, { left: Math.min(g.offsetLeft, 512), top: Math.max(g.offsetTop, 310 - g.offsetHeight) }); // un globo chico se arrima a la boca de la bolsa
    const x = g.offsetLeft - 44, y = g.offsetTop - 32, w = g.offsetWidth + 88, h = g.offsetHeight + 64;
    caja.innerHTML = `<svg width="1" height="1"><path d="${trazoGlobo(x, y, w, h, 46, 396, 296)}" fill="var(--papel)" stroke="${T}" stroke-width="8" stroke-linejoin="round"/></svg>`; pon(caja, { left: 0, top: 0 });
    cartel(b, 'Así salen los *subtítulos*', 'relato', 506, 580, { ancho: 900, alto: 100, max: 74 });
    // 3: placa y remate
    const c = vineta(1422, 474); escena(c, 'rayos', { color: 'var(--acento)', color2: 'color-mix(in oklab, var(--acento) 86%, #fff)', x: 506, y: 520 }, { x: 0, y: 0, ancho: 1012, alto: 454 });
    const pl = cartel(c, t.placa, 'placa', 506, 120, { ancho: 860, alto: 150 }), re = cartel(c, t.remate, 'remate', 506, 310, { ancho: 860, alto: 196, max: 94 });
    const y0 = (454 - pl.offsetHeight - 40 - re.offsetHeight - 14) / 2; pon(pl, { top: y0 }); pon(re, { top: y0 + pl.offsetHeight + 40 });
  }

  window.pinta = async (cual, datos) => {
    vestir(datos.marca);
    await Promise.all([...document.fonts].map((f) => f.load().catch(() => { throw new Error(`No pude abrir la letra ${f.family}: revisa que esten los archivos de assets/muestra/fuentes.`); })));
    (cual === 1 ? deMarca : deVideo)(datos);
    await Promise.all([...document.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
    await Promise.all([...document.querySelectorAll('image')].map((i) => i.decode().catch(() => {})));
    return true;
  };
})();
