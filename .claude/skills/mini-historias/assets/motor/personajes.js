/* personajes.js: actores dibujados. Un personaje = cuerpo + cara + accesorios + voz.
   La cara es siempre la misma maquina (ojos, cejas, boca), asi cualquier objeto puede actuar. */
(function () {
  'use strict';
  const { Nodo, Pista, CURVAS, crearSvg, elegir, falla, limitar, generador } = window.Motor;

  const T = 'var(--tinta)';
  const osc = (c, k) => `color-mix(in oklab, ${c} ${100 - k}%, #3a1d14)`;
  const cla = (c, k) => `color-mix(in oklab, ${c} ${100 - k}%, #fffaf0)`;
  const TR = `stroke="${T}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"`;
  let serie = 0;

  /* ---------- emociones: conjuntos de numeros, por eso se puede pasar de una a otra ---------- */
  const NEUTRA = { parpado: 0.04, parpadoInf: 0, pupila: 1, cejaY: 0, cejaRot: 0, cejaAsim: 0, sonrisa: 0.25, boca: 0, bocaAncho: 1, rubor: 0.35, lagrimas: 0, sudor: 0, brillo: 0 };
  const EMOCIONES = {
    neutral: {},
    feliz: { sonrisa: 1, boca: 0.42, parpadoInf: 0.34, cejaY: -8, rubor: 0.8 },
    contento: { sonrisa: 0.9, bocaAncho: 1.1, parpadoInf: 0.2, cejaY: -4, rubor: 0.7 },
    ilusionado: { sonrisa: 0.95, boca: 0.3, pupila: 1.32, cejaY: -20, rubor: 0.85, brillo: 1 },
    triste: { sonrisa: -0.75, bocaAncho: 0.8, parpado: 0.24, cejaY: 2, cejaRot: -20, pupila: 1.1 },
    llorando: { sonrisa: -1, boca: 0.62, bocaAncho: 1, parpado: 0.36, parpadoInf: 0.25, cejaRot: -26, cejaY: -4, lagrimas: 1, rubor: 0.7 },
    enojado: { sonrisa: -0.6, bocaAncho: 0.9, parpado: 0.26, cejaRot: 24, cejaY: 14, rubor: 0.6 },
    sorprendido: { sonrisa: 0, boca: 0.75, bocaAncho: 0.62, pupila: 0.72, cejaY: -30, parpado: 0 },
    asustado: { sonrisa: -0.45, boca: 0.52, bocaAncho: 1.05, pupila: 0.5, cejaY: -22, cejaRot: -18, sudor: 1, parpado: 0 },
    picaro: { sonrisa: 0.8, bocaAncho: 0.85, parpado: 0.34, cejaRot: 10, cejaAsim: 24, pupila: 1 },
    orgulloso: { sonrisa: 0.7, bocaAncho: 0.8, parpado: 0.5, cejaY: -10, rubor: 0.4 },
    enamorado: { sonrisa: 0.9, boca: 0.16, pupila: 1.4, parpadoInf: 0.24, cejaY: -14, rubor: 1, brillo: 1 },
    celoso: { sonrisa: -0.35, bocaAncho: 0.7, parpado: 0.42, cejaRot: 17, cejaAsim: 10, cejaY: 6 },
    aburrido: { sonrisa: -0.1, bocaAncho: 0.75, parpado: 0.55, cejaY: 6, rubor: 0.2 },
    pensativo: { sonrisa: -0.05, bocaAncho: 0.6, parpado: 0.16, cejaAsim: 20, cejaY: -6 },
    resignado: { sonrisa: -0.3, bocaAncho: 0.85, parpado: 0.4, cejaRot: -14, cejaY: 0 },
    nervioso: { sonrisa: 0.35, boca: 0.12, bocaAncho: 1.15, pupila: 0.78, cejaRot: -14, cejaY: -12, sudor: 1, parpado: 0 },
    dormido: { sonrisa: 0.3, bocaAncho: 0.6, parpado: 1, cejaY: 4 },
  };

  /* ojos: ancho, alto, separacion y, si son desparejos, cuanto mide el derecho */
  const OJOS = { normales: [1, 1, 47], grandes: [1.2, 1.24, 53], chicos: [0.68, 0.68, 43], juntos: [0.98, 1.02, 37], altos: [0.84, 1.3, 40], separados: [0.8, 0.8, 66], desparejos: [1.2, 1.2, 52, 0.72] };

  /* la emocion se lee en todo el cuerpo, no solo en la cara: cuanto se ensancha, cuanto se estira y con que fuerza da el respingo */
  const CUERPO = {
    feliz: [-0.01, 0.035, 0.06], contento: [0, 0.015, 0.025], ilusionado: [-0.025, 0.05, 0.06], orgulloso: [0.02, 0.055, 0.02], enamorado: [0.02, 0.02, 0.03],
    sorprendido: [-0.045, 0.075, 0.1], asustado: [-0.06, 0.03, 0.11], nervioso: [-0.035, 0, 0.03], enojado: [0.085, 0.03, 0.08], celoso: [0.03, -0.015, 0.02],
    triste: [0.04, -0.08, 0], llorando: [0.05, -0.09, 0], resignado: [0.035, -0.07, 0], aburrido: [0.03, -0.05, 0], dormido: [0.035, -0.055, 0], picaro: [0.01, -0.02, 0.02], pensativo: [0, -0.01, 0], neutral: [0, 0, 0],
  };

  const VOCES = {
    media: { tono: 168, ritmo: 1, timbre: 1 },
    grave: { tono: 104, ritmo: 0.94, timbre: 0.86 },
    aguda: { tono: 255, ritmo: 1.04, timbre: 1.12 },
    nene: { tono: 335, ritmo: 1.02, timbre: 1.26 },
    abuelo: { tono: 122, ritmo: 0.84, timbre: 0.92, temblor: 0.7 },
    abuela: { tono: 214, ritmo: 0.86, timbre: 1.04, temblor: 0.7 },
    galan: { tono: 96, ritmo: 0.88, timbre: 0.84, melodia: 1.25 },
    diva: { tono: 236, ritmo: 0.9, timbre: 1.06, melodia: 1.6 },
    ansiosa: { tono: 246, ritmo: 1.26, timbre: 1.08, melodia: 1.3 },
    seca: { tono: 140, ritmo: 1.02, timbre: 0.95, melodia: 0.45 },
  };

  /* ---------- texturas de helado ---------- */
  function textura(def, id, caja) {
    if (!def.textura) return '';
    const az = generador(def.semilla || 5), [x, y, w, h] = caja;
    const col = def.color2 || { granizado: '#4a2a1d', vetas: '#8a4b22', frutas: '#d43d51', nueces: '#a5713c' }[def.textura];
    let s = '';
    if (def.textura === 'granizado') for (let i = 0; i < 30; i++) { const px = x + az() * w, py = y + az() * h, r = 7 + az() * 11; s += `<path transform="translate(${px.toFixed(0)},${py.toFixed(0)}) rotate(${(az() * 180).toFixed(0)})" d="M${-r},-3L${r * 0.6},-5L${r},3L${-r * 0.5},5Z" fill="${col}"/>`; }
    else if (def.textura === 'vetas') for (let i = 0; i < 5; i++) { const py = y + (i + 0.4) * (h / 5); s += `<path d="M${x},${py}c${w * 0.2},${-34 - az() * 24} ${w * 0.3},${40 + az() * 20} ${w * 0.5},${az() * 10}s${w * 0.35},${-30} ${w * 0.5},8" fill="none" stroke="${col}" stroke-width="${11 + az() * 9}" stroke-linecap="round"/>`; }
    else if (def.textura === 'frutas' || def.textura === 'nueces') for (let i = 0; i < 15; i++) { const px = x + az() * w, py = y + az() * h, r = 8 + az() * 9; s += `<ellipse cx="${px.toFixed(0)}" cy="${py.toFixed(0)}" rx="${r}" ry="${(r * 0.72).toFixed(1)}" transform="rotate(${(az() * 180).toFixed(0)} ${px.toFixed(0)} ${py.toFixed(0)})" fill="${col}"/>`; }
    else falla(`No existe la textura "${def.textura}". Opciones: granizado, vetas, frutas, nueces.`);
    return `<g clip-path="url(#${id})">${s}</g>`;
  }
  const bocha = (d, def, id, luz, caja) => `<g class="piel"><clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${def.color}"/>${textura(def, id, caja)}
    <g clip-path="url(#${id})"><path d="${luz.sombra}" fill="${osc(def.color, 34)}" opacity=".42"/><ellipse cx="${luz.x}" cy="${luz.y}" rx="${luz.r}" ry="${luz.r * 0.5}" transform="rotate(-32 ${luz.x} ${luz.y})" fill="${cla(def.color, 70)}" opacity=".85"/></g>
    <path d="${d}" fill="none" ${TR}/></g>`;
  const rotulo = (txt, x, y, w, max, extra = '') => `<text x="${x}" y="${y}" data-ancho="${w}" text-anchor="middle" font-size="${Math.min(max, (w / Math.max(3, txt.length)) * 1.95).toFixed(1)}" ${extra}>${txt.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;

  const CHORREADO = 'M-150,-140q10,34 28,8q18,46 46,-2q20,78 50,4q24,36 52,-4q22,64 50,2q20,30 44,-2q14,18 30,-6';

  /* ---------- cuerpos: y=0 es el piso; cada uno dice donde van cara, cabeza y hombros ---------- */
  const CUERPOS = {
    batea(d, id) {
      const m = 'M-152,-122C-180,-182 -158,-262 -112,-290C-98,-348 -44,-382 6,-378C58,-390 112,-346 118,-292C162,-262 180,-182 152,-122Z', sombra = 'M64,-400C170,-310 212,-190 196,-50H18C66,-112 112,-190 64,-400Z', caja = [-160, -385, 320, 315], g = CHORREADO + 'V-160H-150Z';
      return {
        svg: `${bocha(m, d, id, { sombra, x: -72, y: -322, r: 42 }, caja)}
          <path d="M-196,-134H196L172,-14Q169,0 154,0H-154Q-169,0 -172,-14Z" fill="#cfd8dc" ${TR}/><path d="M-176,-96H176L158,-16Q156,-9 148,-9H-60Z" fill="#aebbc1" opacity=".75"/><path d="M-160,-92L-148,-22" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8"/>
          <rect x="-206" y="-150" width="412" height="30" rx="15" fill="#eef3f5" ${TR}/>
          <g class="piel"><clipPath id="${id}g"><path d="${g}"/></clipPath><path d="${g}" fill="${d.color}"/>${textura(d, id + 'g', caja)}<path clip-path="url(#${id}g)" d="${sombra}" fill="${osc(d.color, 34)}" opacity=".42"/><path d="${CHORREADO}V-150" fill="none" ${TR}/><path d="M-150,-140V-150" ${TR}/></g>
          ${d.nombreVisible === false ? '' : `<g transform="translate(0,-46) rotate(-2)"><rect x="-124" y="-34" width="248" height="70" rx="10" fill="#fffdf6" stroke="${T}" stroke-width="7"/>${rotulo(d.rotulo || d.nombre, 0, 17, 232, 50, `font-family="var(--fuente-mano)" fill="${T}"`)}</g>`}`,
        cara: { x: 0, y: -262, k: 1 }, cabeza: { x: 0, y: -392 }, sombrero: { x: 4, y: -372 }, hombros: { x: 150, y: -206 }, ancho: 412, alto: 392,
      };
    },
    cucurucho(d, id) {
      const n = limitar((d.bochas && d.bochas.length) || 1, 1, 3);
      const forma = (y) => `M-122,${y}C-128,${y - 104} -62,${y - 140} 0,${y - 140}C62,${y - 140} 128,${y - 104} 122,${y}C134,${y + 26} 114,${y + 56} 90,${y + 44}C78,${y + 72} 48,${y + 70} 36,${y + 52}C20,${y + 80} -14,${y + 78} -26,${y + 54}C-42,${y + 76} -72,${y + 70} -84,${y + 46}C-112,${y + 58} -134,${y + 26} -122,${y}Z`;
      const cono = 'M-92,-256H92L15,-14Q0,10 -15,-14Z';
      let s = `<clipPath id="${id}c"><path d="${cono}"/></clipPath><path d="${cono}" fill="#dd9c50"/><g clip-path="url(#${id}c)" stroke="#b06a2c" stroke-width="8">${Array.from({ length: 11 }, (_, i) => `<path d="M${-200 + i * 42},-270l190,280M${200 - i * 42},-270l-190,280"/>`).join('')}<path d="M30,-270L110,-270L20,10Z" fill="#8a4b1e" stroke="none" opacity=".3"/></g><path d="${cono}" fill="none" ${TR}/>`;
      for (let i = n - 1; i >= 0; i--) { // de arriba hacia abajo: la de abajo tapa
        const y = -300 - i * 138, dd = { ...d, ...(d.bochas ? d.bochas[i] : {}) };
        s += bocha(forma(y), dd, `${id}b${i}`, { sombra: `M50,${y - 160}C150,${y - 80} 160,${y + 40} 90,${y + 90}L-120,${y + 90}C10,${y + 60} 90,${y - 20} 50,${y - 160}Z`, x: -58, y: y - 88, r: 36 }, [-126, y - 140, 252, 210]);
      }
      const top = -300 - (n - 1) * 138 - 140;
      return { svg: s, cara: { x: 0, y: -336, k: 0.86 }, cabeza: { x: 0, y: top - 6 }, sombrero: { x: 0, y: top + 14 }, hombros: { x: 108, y: -292 }, ancho: 262, alto: -top };
    },
    vasito(d, id) {
      const y = -214, f = `M-120,${y}C-138,${y - 128} -66,${y - 190} 0,${y - 188}C70,${y - 192} 140,${y - 124} 120,${y}Z`; // alta: la boca abierta no llega al borde del vaso
      const v = 'M-134,-218H134L104,-14Q101,0 87,0H-87Q-101,0 -104,-14Z', m = window.MARCA || {}, cv = d.colorVaso || (m.decorado || {}).mueble || 'var(--acento)', g = m.guarda || {}, dib = g.dibujo && (window.Guardas || {})[g.dibujo], logo = d.logo === false || d.rotulo ? null : m.logo;
      return {
        svg: `<g transform="rotate(16 92 -330)"><rect x="82" y="-482" width="26" height="240" rx="13" fill="${d.colorCuchara || '#f7a8c4'}" ${TR}/></g>${bocha(f, d, id, { sombra: `M50,-422C152,-346 162,-250 130,-200L-120,-200C20,-220 92,-296 50,-422Z`, x: -60, y: -350, r: 38 }, [-134, -404, 268, 202])}
          <clipPath id="${id}v"><path d="${v}"/></clipPath><path d="${v}" fill="${cv}"/><g clip-path="url(#${id}v)">${dib && g.dibujo !== 'ninguno' ? dib(-150, -152, 300, 104, g.color || '#fff6e6', g.color2 || g.color || '#fff6e6') : '<path d="M-150,-116q37,-30 75,0t75,0t75,0t75,0V-60H-150Z" fill="var(--papel)"/>'}${logo ? `<circle cy="-102" r="66" fill="var(--papel)"/><image href="${logo}" x="-60" y="-162" width="120" height="120"/>` : ''}<path d="M60,-230H150V10H40Z" fill="${T}" opacity=".13"/></g><path d="${v}" fill="none" ${TR}/><rect x="-146" y="-234" width="292" height="30" rx="15" fill="var(--papel)" ${TR}/>
          ${d.rotulo ? rotulo(d.rotulo, 0, -72, 190, 40, `font-family="var(--fuente-titulo)" fill="${T}"`) : ''}`,
        cara: { x: 0, y: -324, k: 0.8 }, cabeza: { x: 0, y: -410 }, sombrero: { x: 0, y: -392 }, hombros: { x: 128, y: -190 }, ancho: 292, alto: 410,
      };
    },
    pote(d) { // el kilo de telgopor
      const c = 'M-146,-300H146L132,-26Q129,0 102,0H-102Q-129,0 -132,-26Z', az = generador(7);
      return {
        svg: `<path d="${c}" fill="#fbfaf5" ${TR}/>${Array.from({ length: 26 }, () => `<circle cx="${(-120 + az() * 240).toFixed(0)}" cy="${(-280 + az() * 264).toFixed(0)}" r="${(3 + az() * 5).toFixed(1)}" fill="#dcdcd2"/>`).join('')}
          <path d="M96,-296H142L129,-28Q126,-5 102,-5H70Z" fill="${T}" opacity=".1"/><path d="M-138,-96H138L133,-32H-133Z" fill="${d.color || 'var(--acento)'}"/>${rotulo(d.rotulo || '1 KILO', 0, -48, 220, 46, 'font-family="var(--fuente-titulo)" fill="var(--papel)"')}
          <rect x="-166" y="-348" width="332" height="60" rx="26" fill="#fff" ${TR}/><path d="M-140,-312H140" stroke="#dcdcd2" stroke-width="8" stroke-linecap="round"/>`,
        cara: { x: 0, y: -200, k: 0.92, piel: '#eeece2' }, cabeza: { x: 0, y: -356 }, sombrero: { x: 0, y: -344 }, hombros: { x: 138, y: -190 }, ancho: 332, alto: 350,
      };
    },
    paleta(d, id) {
      const f = 'M-112,-120V-330C-112,-476 112,-476 112,-330V-120Q112,-96 88,-96H-88Q-112,-96 -112,-120Z';
      return {
        svg: `<rect x="-24" y="-110" width="48" height="112" rx="20" fill="#e6bd84" ${TR}/>${bocha(f, d, id, { sombra: 'M40,-460C140,-400 130,-180 120,-90H-110C40,-120 90,-280 40,-460Z', x: -56, y: -372, r: 34 }, [-114, -440, 228, 344])}`,
        cara: { x: 0, y: -290, k: 0.84 }, cabeza: { x: 0, y: -448 }, sombrero: { x: 0, y: -430 }, hombros: { x: 108, y: -230 }, ancho: 224, alto: 446,
      };
    },
    persona(d) {
      const piel = d.piel || '#e9b48c', ropa = d.ropa || '#4f8f86', pelo = d.colorPelo || '#3b241a', est = d.pelo || 'corto';
      const P = {
        corto: ['', `<path d="M-120,-364C-140,-490 -66,-534 4,-528C80,-534 142,-478 120,-364C110,-416 88,-440 40,-446C-8,-430 -62,-430 -94,-418C-106,-402 -114,-384 -120,-364Z" fill="${pelo}" ${TR}/>`],
        largo: [`<path d="M-128,-372C-150,-520 -60,-540 0,-538C64,-540 150,-520 128,-372C136,-300 150,-230 134,-176H-134C-150,-230 -136,-300 -128,-372Z" fill="${pelo}" ${TR}/>`, `<path d="M-116,-368C-126,-470 -60,-512 0,-510C66,-512 126,-470 116,-368C96,-430 58,-452 14,-462C-20,-430 -70,-412 -116,-368Z" fill="${pelo}" ${TR}/>`],
        rulos: ['', `<g fill="${pelo}" ${TR}>${[[-112, -400, 40], [-104, -462, 46], [-54, -506, 50], [8, -520, 52], [66, -500, 50], [108, -456, 46], [114, -398, 38]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g><path d="M-96,-420C-60,-480 60,-486 98,-420C50,-446 -40,-446 -96,-420Z" fill="${pelo}"/>`],
        rodete: [`<circle cx="0" cy="-540" r="50" fill="${pelo}" ${TR}/>`, `<path d="M-118,-362C-138,-480 -66,-518 0,-516C70,-518 138,-480 118,-362C104,-430 58,-458 0,-458C-58,-458 -104,-430 -118,-362Z" fill="${pelo}" ${TR}/>`],
        pelado: ['', `<path d="M-118,-352C-140,-392 -132,-424 -112,-440C-108,-410 -112,-380 -108,-350ZM118,-352C140,-392 132,-424 112,-440C108,-410 112,-380 108,-350Z" fill="${pelo}" ${TR}/>`],
        flequillo: ['', `<path d="M-122,-352C-144,-486 -70,-530 0,-528C76,-530 144,-486 122,-352C118,-392 112,-410 104,-420H-104C-112,-410 -118,-392 -122,-352Z" fill="${pelo}" ${TR}/>`],
      };
      const [atras0, adelante] = elegir(P, est, 'el pelo');
      const borde = (y) => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const t = (a + b) / 2, u = 1 - t; if (-3 * u * t * t * 226 - 3 * u * u * t * 150 - t * t * t * 240 > y) a = t; else b = t; } const t = a, u = 1 - t; return u * u * u * 176 + 3 * u * u * t * 184 + 3 * u * t * t * 150 + t * t * t * 66; };
      const rayas = d.textura === 'rayas' ? `<g fill="${d.color2 || 'var(--papel)'}">${[-196, -146, -96, -46].map((y) => { const a = borde(y) - 4, b = borde(y + 24) - 4; return `<path d="M${-a.toFixed(1)},${y}Q0,${y + 10} ${a.toFixed(1)},${y}L${b.toFixed(1)},${y + 24}Q0,${y + 34} ${-b.toFixed(1)},${y + 24}Z"/>`; }).join('')}</g>` : '';
      const cd = d.colorDelantal || 'var(--acento)', sube = d.piernas ? 136 : 0, pan = d.pantalon || '#3b4a66';
      const alza = (s) => (sube && s ? `<g transform="translate(0,-136)">${s}</g>` : s), atras = alza(atras0);
      const piernas = sube ? `<path d="M-132,-156H132V-32H16L0,-102L-16,-32H-132Z" fill="${pan}" ${TR}/><path d="M-152,0C-156,-36 -126,-48 -92,-48H-24Q-10,-48 -10,0ZM152,0C156,-36 126,-48 92,-48H24Q10,-48 10,0Z" fill="${d.colorZapato || '#4a2a1c'}" ${TR}/>` : '';
      if (d.espaldas) { // se le ve la nuca: para filmar por encima del hombro, o una fila desde atras
        const gorro = (p) => `<path d="${p}" fill="${pelo}" ${TR}/>`, hebra = (p, c = osc(pelo, 38)) => `<path d="${p}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" opacity=".6"/>`;
        const CORTO = gorro('M-121,-360C-142,-488 -66,-534 4,-528C80,-534 142,-478 121,-360C116,-308 88,-272 46,-262Q0,-252 -46,-262C-88,-272 -116,-308 -121,-360Z'), LACIO = hebra('M-64,-478Q-92,-400 -66,-312M2,-496Q-6,-400 2,-296M66,-478Q92,-400 66,-312');
        const nuca = {
          corto: () => CORTO + LACIO, flequillo: () => CORTO + LACIO,
          largo: () => gorro('M-128,-372C-150,-520 -60,-540 0,-538C64,-540 150,-520 128,-372C136,-300 150,-230 134,-176H-134C-150,-230 -136,-300 -128,-372Z') + hebra('M-72,-486Q-106,-360 -88,-206M0,-506Q-10,-360 0,-204M72,-486Q106,-360 88,-206'),
          rulos: () => `<g fill="${pelo}" ${TR}>${[[-112, -396, 42], [-104, -462, 46], [-54, -506, 50], [8, -520, 52], [66, -500, 50], [108, -456, 46], [114, -392, 42], [-94, -332, 42], [94, -330, 42], [-50, -290, 42], [50, -290, 42], [0, -280, 40]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g><path d="M-104,-396C-100,-500 100,-500 104,-396C104,-300 60,-276 0,-276C-60,-276 -104,-300 -104,-396Z" fill="${pelo}"/>${hebra('M-70,-430a26,26 0 0 1 44,-10M20,-450a26,26 0 0 1 46,4M-40,-350a26,26 0 0 1 46,2M44,-370a22,22 0 0 1 38,-6')}`,
          rodete: () => CORTO + hebra('M-88,-360Q-70,-450 -24,-494M88,-360Q70,-450 24,-494M0,-284V-480') + `<circle cx="0" cy="-540" r="54" fill="${pelo}" ${TR}/>` + hebra('M-24,-548a26,24 0 1 1 30,28'),
          pelado: () => gorro('M-119,-398C-112,-368 -90,-348 -58,-342Q0,-334 58,-342C90,-348 112,-368 119,-398C122,-326 90,-274 46,-262Q0,-252 -46,-262C-90,-274 -122,-326 -119,-398Z') + '<ellipse cx="-44" cy="-452" rx="34" ry="16" transform="rotate(-28 -44 -452)" fill="#fff" opacity=".5"/>',
        }[est]();
        return {
          svg: piernas + alza(`<path d="M-176,0C-184,-150 -150,-226 -66,-240H66C150,-226 184,-150 176,0Z" fill="${ropa}" ${TR}/>${rayas}<path d="M80,-236C150,-222 180,-150 173,-5H110C120,-90 116,-180 80,-236Z" fill="${T}" opacity=".14"/>
            <path class="piel" d="M-40,-286H40V-232Q0,-216 -40,-232Z" fill="${osc(piel, 16)}" ${TR}/>
            ${d.delantal ? `<path d="M-62,-236L96,-62M62,-236L-96,-62" stroke="${T}" stroke-width="30"/><path d="M-62,-236L96,-62M62,-236L-96,-62" stroke="${cd}" stroke-width="14"/><path d="M-166,-62Q0,-44 166,-62" stroke="${T}" stroke-width="34" fill="none"/><path d="M-166,-62Q0,-44 166,-62" stroke="${cd}" stroke-width="18" fill="none"/><path d="M0,-52L-60,-88V-20ZM0,-52L60,-88V-20Z" fill="${cd}" ${TR}/><circle cy="-52" r="13" fill="${cd}" stroke="${T}" stroke-width="7"/>` : ''}
            <g class="piel"><circle cx="-118" cy="-366" r="25" fill="${piel}" ${TR}/><circle cx="118" cy="-366" r="25" fill="${piel}" ${TR}/><path d="M-116,-386C-120,-470 -58,-500 0,-500C58,-500 120,-470 116,-386C120,-300 66,-248 0,-248C-66,-248 -120,-300 -116,-386Z" fill="${piel}" ${TR}/></g>${nuca}`),
          cara: { x: 0, y: -372 - sube, k: 0.9, piel }, cabeza: { x: 0, y: (est === 'rodete' ? -596 : -540) - sube }, sombrero: { x: 0, y: -492 - sube }, hombros: { x: 150, y: -178 - sube, piel, manga: ropa }, ancho: 352, alto: 530 + sube,
        };
      }
      return {
        atras,
        svg: piernas + alza(`<path d="M-176,0C-184,-150 -150,-226 -66,-240H66C150,-226 184,-150 176,0Z" fill="${ropa}" ${TR}/>${rayas}<path d="M80,-236C150,-222 180,-150 173,-5H110C120,-90 116,-180 80,-236Z" fill="${T}" opacity=".14"/>
          <path class="piel" d="M-38,-282H38V-234C20,-212 -20,-212 -38,-234Z" fill="${osc(piel, 16)}" ${TR}/>
          ${d.delantal ? `<path d="M-60,-236L-84,-150M60,-236L84,-150" stroke="${T}" stroke-width="30"/><path d="M-60,-236L-84,-150M60,-236L84,-150" stroke="${cd}" stroke-width="14"/><path d="M-92,-160H92Q104,-160 108,-146L124,0H-124L-108,-146Q-104,-160 -92,-160Z" fill="${cd}" ${TR}/>${d.rotulo ? rotulo(d.rotulo, 0, -92, 170, 38, 'font-family="var(--fuente-titulo)" fill="var(--papel)"') : d.delantal === 'helado' ? '<path d="M-20,-96h40l-20,54Z M-24,-98a24,24 0 0 1 48,0Z" fill="var(--papel)"/>' : `<path d="M-50,-92H50V-46Q50,-30 34,-30H-34Q-50,-30 -50,-46Z M0,-92V-32" fill="none" stroke="${T}" stroke-width="7" stroke-linejoin="round" opacity=".5"/>`}` : ''}
          <g class="piel"><circle cx="-118" cy="-366" r="25" fill="${piel}" ${TR}/><circle cx="118" cy="-366" r="25" fill="${piel}" ${TR}/><path d="M-116,-386C-120,-470 -58,-500 0,-500C58,-500 120,-470 116,-386C120,-300 66,-248 0,-248C-66,-248 -120,-300 -116,-386Z" fill="${piel}" ${TR}/></g>
          ${d.barba ? `<path d="M-119,-378C-121,-330 -110,-294 -92,-270L-98,-244L-68,-252L-56,-226L-29,-240L0,-214L29,-240L56,-226L68,-252L98,-244L92,-270C110,-294 121,-330 119,-378L99,-372C96,-342 84,-322 62,-321C46,-321 36,-337 15,-335Q4,-333 0,-325Q-4,-333 -15,-335C-36,-337 -46,-321 -62,-321C-84,-322 -96,-342 -99,-372Z" fill="${osc(pelo, 9)}" ${TR}/><path d="M-84,-298l8,20M-52,-268l6,18M0,-262v22M52,-268l-6,18M84,-298l-8,20" fill="none" stroke="${T}" stroke-width="6" stroke-linecap="round" opacity=".32"/>` : ''}${adelante}`),
        cara: { x: 0, y: -372 - sube, k: 0.9, piel, nariz: osc(piel, 22) }, cabeza: { x: 0, y: (est === 'rodete' ? -596 : -540) - sube }, sombrero: { x: 0, y: -492 - sube }, hombros: { x: 150, y: -178 - sube, piel, manga: ropa }, ancho: 352, alto: 530 + sube,
      };
    },
    /* Cualquier objeto: def.dibujo es SVG con y=0 en el piso. */
    libre(d) {
      if (!d.dibujo) falla(`El personaje "${d.nombre}" usa cuerpo "libre" y le falta "dibujo" (SVG con y=0 en el piso y x=0 en el medio).`);
      const alto = d.alto || 400;
      return { svg: d.dibujo, eje: d.eje, cara: { x: 0, y: -alto * 0.55, k: 1, ...(d.cara || {}) }, cabeza: { x: 0, y: -alto }, sombrero: { x: 0, y: -alto + 16 }, hombros: { x: (d.ancho || 300) / 2 - 6, y: -alto * 0.45, ...(d.hombros || {}) }, ancho: d.ancho || 300, alto };
    },
    /* Foto real (mejor un PNG recortado) con cara dibujada encima. */
    foto(d) {
      const w = d.ancho || 520, h = w * (d._prop || 1);
      return { svg: `<image href="${d.imagen}" x="${-w / 2}" y="${-h}" width="${w}" height="${h}" preserveAspectRatio="none"/>`, cara: { x: 0, y: -h * 0.5, k: 1, ...(d.cara || {}) }, cabeza: { x: 0, y: -h }, sombrero: { x: 0, y: -h + 12 }, hombros: { x: w / 2 - 20, y: -h * 0.45, ...(d.hombros || {}) }, ancho: w, alto: h };
    },
  };

  /* ---------- accesorios: [donde va, dibujo] ---------- */
  const ACCESORIOS = {
    bigote: ['cara', (d) => `<path d="M0,42C-12,28 -50,24 -76,50C-54,46 -26,66 0,54C26,66 54,46 76,50C50,24 12,28 0,42Z" fill="${d.colorPelo || '#5a3a28'}" stroke="${T}" stroke-width="6" stroke-linejoin="round"/>`],
    bigoteHielo: ['cara', () => `<path d="M0,34C-22,16 -78,8 -122,44L-112,62L-98,54L-88,78L-70,60L-56,88L-38,62L-20,82L0,60L20,82L38,62L56,88L70,60L88,78L98,54L112,62L122,44C78,8 22,16 0,34Z" fill="#eefaff" stroke="${T}" stroke-width="7" stroke-linejoin="round"/><path d="M-92,42Q-50,18 -14,38M92,42Q50,18 14,38" stroke="#a9dcf0" stroke-width="8" stroke-linecap="round" fill="none"/>`],
    cejasHielo: ['cara', () => `<g fill="#eefaff" stroke="${T}" stroke-width="7" stroke-linejoin="round"><path d="M-104,-58C-96,-92 -40,-98 -8,-70L-18,-54L-32,-62L-44,-46L-58,-62L-72,-44L-84,-60Z"/><path d="M104,-58C96,-92 40,-98 8,-70L18,-54L32,-62L44,-46L58,-62L72,-44L84,-60Z"/></g>`],
    bigoteBlanco: ['cara', () => `<path d="M0,42C-12,28 -50,24 -76,50C-54,46 -26,66 0,54C26,66 54,46 76,50C50,24 12,28 0,42Z" fill="#fffaf0" stroke="${T}" stroke-width="6" stroke-linejoin="round"/>`],
    lentes: ['cara', () => `<g fill="none" stroke="${T}" stroke-width="8"><circle cx="-48" cy="0" r="47"/><circle cx="48" cy="0" r="47"/><path d="M-6,-6q6,-7 12,0M-95,-8L-122,-18M95,-8L122,-18"/></g>`],
    lentesSol: ['cara', () => `<g><path d="M-104,-26H-6Q-2,34 -50,38Q-100,36 -104,-26ZM104,-26H6Q2,34 50,38Q100,36 104,-26Z" fill="#2a1b2e" stroke="${T}" stroke-width="8" stroke-linejoin="round"/><path d="M-84,-14L-62,18M26,-14L48,18" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".55"/></g>`],
    monio: ['cara', (d) => `<path ${d.cuerpo === 'persona' ? 'transform="translate(0,48)" ' : ''}d="M0,122L-62,92V152ZM0,122L62,92V152Z" fill="${d.colorAccesorio || '#c8323c'}" stroke="${T}" stroke-width="8" stroke-linejoin="round"/><circle cx="0" cy="${d.cuerpo === 'persona' ? 170 : 122}" r="15" fill="${d.colorAccesorio || '#c8323c'}" stroke="${T}" stroke-width="7"/>`],
    perlas: ['cara', (d) => Array.from({ length: 9 }, (_, i) => { const gente = d.cuerpo === 'persona', a = Math.PI * (gente ? 0.03 + (0.94 * i) / 8 : 0.14 + (0.72 * i) / 8); return `<circle cx="${(Math.cos(a) * (gente ? 84 : 112)).toFixed(0)}" cy="${((gente ? 142 : 74) + Math.sin(a) * (gente ? 66 : 52)).toFixed(0)}" r="13" fill="#fffaf0" stroke="${T}" stroke-width="5"/>`; }).join('')],
    pestanias: ['cara', () => `<g stroke="${T}" stroke-width="7" stroke-linecap="round"><path d="M-82,-20L-102,-32M-86,-4L-108,-8M82,-20L102,-32M86,-4L108,-8"/></g>`],
    corona: ['sombrero', () => `<path d="M-66,6L-78,-68L-34,-34L0,-88L34,-34L78,-68L66,6Q0,22 -66,6Z" fill="#f4c542" stroke="${T}" stroke-width="8" stroke-linejoin="round"/><circle cx="0" cy="-16" r="10" fill="#d43d51"/>`],
    boina: ['sombrero', (d) => `<path d="M-98,14C-124,-44 -40,-74 20,-66C92,-60 122,-18 96,14C40,-6 -40,-6 -98,14Z" fill="${d.colorAccesorio || '#5b6b52'}" stroke="${T}" stroke-width="8" stroke-linejoin="round"/><path d="M14,-66q4,-16 14,-18" stroke="${T}" stroke-width="9" stroke-linecap="round" fill="none"/>`],
    chef: ['sombrero', () => `<path d="M-72,14V-34C-122,-44 -112,-112 -58,-104C-40,-142 40,-142 58,-104C112,-112 122,-44 72,-34V14Q0,26 -72,14Z" fill="#fffdf6" stroke="${T}" stroke-width="8" stroke-linejoin="round"/><path d="M-68,-16Q0,-4 68,-16" stroke="${T}" stroke-width="6" fill="none"/>`],
    gorra: ['sombrero', (d) => d.espaldas ? `<path d="M-116,44C-124,-56 -50,-84 0,-84C50,-84 124,-56 116,44Q0,20 -116,44Z" fill="${d.colorAccesorio || 'var(--acento)'}" stroke="${T}" stroke-width="8" stroke-linejoin="round"/><path d="M-36,33A36,36 0 0 1 36,33Z" fill="${d.colorPelo || '#3b241a'}" stroke="${T}" stroke-width="7"/>` : `<path d="M-108,18C-116,-62 -50,-84 0,-84C50,-84 116,-62 108,18Q0,-8 -108,18Z" fill="${d.colorAccesorio || 'var(--acento)'}" stroke="${T}" stroke-width="8" stroke-linejoin="round"/><path d="M-104,16Q0,-14 104,16Q150,26 160,46Q60,18 -60,30Q-100,34 -104,16Z" fill="${d.colorAccesorio || 'var(--acento)'}" stroke="${T}" stroke-width="8" stroke-linejoin="round"/>`],
    rodete: ['sombrero', (d) => `<g fill="${d.colorPelo || '#cbc6cf'}" stroke="${T}" stroke-width="8" stroke-linejoin="round"><circle cx="0" cy="-62" r="45"/><path d="M-112,40C-122,-28 -66,-56 0,-56C66,-56 122,-28 112,40C74,4 32,-6 0,-6C-32,-6 -74,4 -112,40Z"/></g><path d="M-24,-78q24,-16 48,2M-28,-56q28,-16 56,0M-66,-20q26,-20 58,-22M66,-20q-26,-20 -58,-22" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round" opacity=".55"/>`],
    flor: ['sombrero', () => `<g transform="translate(62,10)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-24" rx="15" ry="21" transform="rotate(${a})" fill="#ff8fab" stroke="${T}" stroke-width="6"/>`).join('')}<circle r="13" fill="#f4c542" stroke="${T}" stroke-width="6"/></g>`],
    cereza: ['sombrero', () => `<path d="M4,-30Q10,-80 46,-96" stroke="${T}" stroke-width="8" fill="none" stroke-linecap="round"/><circle cx="0" cy="-8" r="33" fill="#d7263d" stroke="${T}" stroke-width="8"/><ellipse cx="-11" cy="-19" rx="9" ry="6" fill="#fff" opacity=".8"/>`],
    oblea: ['sombrero', () => `<g transform="translate(52,-6) rotate(22)"><rect x="-24" y="-112" width="48" height="140" rx="6" fill="#e8b46c" stroke="${T}" stroke-width="8"/><path d="M-24,-78H24M-24,-44H24M-24,-10H24M0,-112V28" stroke="#b06a2c" stroke-width="6"/></g>`],
    vincha: ['sombrero', (d) => `<path d="M-112,58Q0,10 112,58V88Q0,40 -112,88Z" fill="${d.colorAccesorio || '#e4572e'}" stroke="${T}" stroke-width="8" stroke-linejoin="round"/>`],
  };

  const ALTO_SOMBRERO = { corona: 88, boina: 82, chef: 140, gorra: 84, rodete: 107, flor: 40, cereza: 96, oblea: 118 };

  /* poses de brazos: [hombro izq, codo izq, hombro der, codo der] en grados; 0 = colgando, positivo = hacia afuera */
  const POSES = {
    caidos: [20, -10, 20, -10], jarra: [58, -128, 58, -128], arriba: [146, 22, 146, 22], encogidos: [44, 84, 44, 84],
    saluda: [20, -10, 118, 48], ofrece: [20, -10, 50, 62], ofreceIzquierda: [50, 62, 20, -10], muestra: [20, -10, 96, 66], muestraIzquierda: [96, 66, 20, -10], senalaDerecha: [20, -10, 92, 4], senalaIzquierda: [92, 4, 20, -10], abiertos: [82, 14, 82, 14], victoria: [150, 6, 58, -128],
    tapaBoca: { x: 38, y: 76 }, tapaOjos: { x: 48, y: 2 }, tapaOidos: { x: 146, y: 0 }, // las manos van a ese punto de la cara
    cruzados: { pecho: -0.42 }, ruego: { pecho: 0.15 }, // y en estas, adelante del cuerpo y abajo de la boca: parte del ancho de hombros, negativo si cruza al otro lado
    pensando: { x: 34, y: 134, otra: [34, -112] }, // una mano a la pera; la otra, por angulos
  };
  /* lo que hacen los brazos mientras habla, segun el animo: [abre, sube] de cada lado; una mano o las dos. De cerca van al pecho: a que parte, y si es una sola */
  const GESTOS = {
    neutral: { una: [36, 94], pecho: 0.8 }, pensativo: { una: [30, 108], pecho: 0.6 }, picaro: { una: [42, 102], pecho: 0.8 }, orgulloso: { una: [44, 84], pecho: 0.3 }, enojado: { una: [54, 106], late: 13, pecho: 0.85 }, celoso: { una: [50, 100], late: 10, pecho: 0.85 },
    feliz: { dos: [48, 82], pecho: 0.8, sola: 1 }, contento: { dos: [44, 80], pecho: 0.8, sola: 1 }, ilusionado: { dos: [46, 98], pecho: 0.2 }, enamorado: { dos: [30, 112], pecho: 0.2 }, sorprendido: { dos: [52, 102], pecho: 0.35, sola: 1 }, asustado: { dos: [44, 114], late: 10, pecho: 0.2 }, nervioso: { dos: [30, 114], late: 10, pecho: 0.2 },
    triste: { dos: [30, 58], pecho: 0.3, sola: 1 }, llorando: { dos: [34, 74], pecho: 0.3, sola: 1 }, resignado: { dos: [36, 62], pecho: 0.3, sola: 1 }, aburrido: { una: [24, 60], late: 3, pecho: 0.8 },
  };
  const SE_PONE = { colorado: '#e2432c', verde: '#8cc152', azul: '#6aa9ee', amarillo: '#f6cf45', gris: '#9a9aa2' };

  function definir(nombre, d) {
    if (!d.cuerpo) falla(`Al personaje "${nombre}" le falta "cuerpo". Opciones: ${Object.keys(CUERPOS).join(', ')}.`);
    elegir(CUERPOS, d.cuerpo, 'el cuerpo');
    if (d.boca !== undefined && d.boca !== 'propia') falla(`"${nombre}": boca solo puede ser 'propia' (la tapa, la puerta o el cajon hacen de boca).`);
    if (d.boca === 'propia' && !/muerde/.test(String(CUERPOS[d.cuerpo]))) falla(`El cuerpo ${d.cuerpo} no tiene boca propia. Los que si: ${Object.entries(CUERPOS).filter(([, f]) => /muerde/.test(String(f))).map(([k]) => k).join(', ')}.`);
    const accesorios = [].concat(d.accesorios || []);
    accesorios.forEach((a) => elegir(ACCESORIOS, a, 'el accesorio'));
    const voz = typeof d.voz === 'string' ? { ...elegir(VOCES, d.voz, 'la voz'), tipo: d.voz } : { ...VOCES.media, tipo: 'media', ...(d.voz || {}) };
    if (d.cuerpo === 'persona') voz.gente = d.barba || accesorios.some((a) => /bigote/i.test(a)) ? 'el' : accesorios.some((a) => /perlas|aros|pestan/i.test(a)) ? 'ella' : 'segun el nombre'; // le sirve a voz.mjs para no darle voz de mujer a un pibe
    return { color: '#f2c14e', ...d, nombre, accesorios, voz, esPersonaje: true };
  }
  async function precargar(lista) {
    await Promise.all(lista.filter((d) => d.cuerpo === 'foto').map(async (d) => {
      const im = new Image(); im.src = d.imagen;
      await im.decode().catch(() => falla(`No pude abrir la foto "${d.imagen}" del personaje "${d.nombre}".`));
      d._prop = im.naturalHeight / im.naturalWidth;
    }));
  }

  /* ---------- actor: un personaje actuando en una escena ---------- */
  class Actor extends Nodo {
    constructor(escena, personaje, o = {}) {
      for (const k of ['piernas', 'espaldas']) if (o[k] !== undefined) personaje = { ...personaje, [k]: o[k] }; // detras de un mostrador sin piernas, en la vereda con piernas
      if (o.cara === false) personaje = { ...personaje, cara: false };
      if (personaje.espaldas && personaje.cuerpo !== 'persona') escena.H.avisa(`${personaje.nombre}: "espaldas" es solo para el cuerpo persona, y se ignora.`);
      const id = 'p' + (++serie);
      const cuerpo = CUERPOS[personaje.cuerpo](personaje, id);
      if (typeof personaje.cara === 'number') cuerpo.cara = { ...cuerpo.cara, k: cuerpo.cara.k * personaje.cara }; // cara: 1.25, mas cara que cuerpo
      const piel = cuerpo.cara.piel || personaje.color;
      const delCuello = personaje.cuerpo === 'persona' ? ['perlas', 'monio'] : []; // va sobre la ropa y detras de la pera, y no se mueve con la cara
      const dibuja = (lista) => lista.map((a) => ACCESORIOS[a][1](personaje)).join(''), acc = (lugar) => dibuja(personaje.accesorios.filter((a) => ACCESORIOS[a][0] === lugar && !delCuello.includes(a)));
      const cuello = personaje.espaldas ? '' : dibuja(personaje.accesorios.filter((a) => delCuello.includes(a)));
      const oj = elegir(OJOS, personaje.ojos || 'normales', 'los ojos');
      const ojo = (s, x) => `<g transform="translate(${x},0) scale(${s === 'D' && oj[3] ? `${oj[3]}` : `${oj[0]},${oj[1]}`})"><clipPath id="${id}o${s}"><ellipse rx="37" ry="43"/></clipPath><ellipse rx="37" ry="43" fill="#fffdf8"/>
        <g clip-path="url(#${id}o${s})"><g class="pup${s}"><circle r="20" fill="#2a1410"/><circle cx="-7" cy="-8" r="7.5" fill="#fff"/><circle class="bri" cx="8" cy="9" r="4.5" fill="#fff"/></g><path class="par${s}" fill="${osc(piel, 9)}" stroke="${T}" stroke-width="7"/><path class="inf${s}" fill="${osc(piel, 5)}" stroke="${T}" stroke-width="7"/></g>
        <ellipse rx="37" ry="43" fill="none" stroke="${T}" stroke-width="8"/></g>`;
      const brazos = personaje.brazos || personaje.cuerpo === 'persona' || o.brazos || o.pose;
      const el = crearSvg(`<ellipse class="charco" cy="4" rx="10" ry="4" fill="${personaje.color}" opacity="0"/>${o.sombra === false ? '' : `<ellipse class="sombra" cx="0" cy="2" rx="${cuerpo.ancho * 0.5}" ry="20" fill="${T}" opacity=".2"/>`}
        <g class="todo">${cuerpo.atras || ''}${brazos && personaje.cuerpo !== 'persona' ? '<g class="brazos"></g>' : ''}<g class="cuerpo">${cuerpo.svg}${cuello && `<g transform="translate(${cuerpo.cara.x},${cuerpo.cara.y}) scale(${cuerpo.cara.k})">${cuello}</g>`}</g>
        <g class="cara"><g class="rub"><ellipse cx="-96" cy="42" rx="23" ry="14" fill="#f0566a"/><ellipse cx="96" cy="42" rx="23" ry="14" fill="#f0566a"/></g>
          ${ojo('I', -oj[2])}${ojo('D', oj[2])}<path class="cejaI" d="M-28,4Q0,-9 28,3" fill="none" stroke="${personaje.colorCeja || T}" stroke-width="13" stroke-linecap="round"/><path class="cejaD" d="M-28,3Q0,-9 28,4" fill="none" stroke="${personaje.colorCeja || T}" stroke-width="13" stroke-linecap="round"/>
          ${cuerpo.cara.nariz ? `<path d="M-13,40Q0,58 15,42" fill="none" stroke="${cuerpo.cara.nariz}" stroke-width="10" stroke-linecap="round"/>` : ''}
          <g class="boca" transform="translate(0,${(cuerpo.cara.nariz ? 78 : 66) + Math.max(0, Math.round((oj[1] - 1) * 42))})"><clipPath id="${id}b"><path class="bc"/></clipPath><path class="bf" fill="#5a1720"/><g clip-path="url(#${id}b)"><ellipse class="len" rx="30" ry="20" fill="#e8657a"/><rect class="die" x="-34" width="68" height="15" rx="5" fill="#fffdf8"/></g><path class="bl" fill="none" stroke="${T}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>
          ${acc('cara')}<g class="lag" fill="#8fd3f0" stroke="${T}" stroke-width="5"></g><path class="sud" d="M118,-66q-17,24 0,31q17,-7 0,-31Z" fill="#8fd3f0" stroke="${T}" stroke-width="5"/></g>
        <g class="som" transform="translate(${cuerpo.sombrero.x},${cuerpo.sombrero.y})">${acc('sombrero')}</g>${brazos && personaje.cuerpo === 'persona' ? '<g class="brazos"></g>' : ''}<g class="manos"></g></g>`, escena.mundo);
      el.style.zIndex = o.capa === undefined ? 20 : o.capa;
      super(escena, el, { x: 540, y: 1420, ...o });
      this.ojos = oj; this.nombre = personaje.nombre; this.personaje = personaje; this.voz = personaje.voz; this.cuerpo = cuerpo;
      this.q = {};
      for (const c of ['charco', 'sombra', 'todo', 'cara', 'boca', 'rub', 'pupI', 'pupD', 'parI', 'parD', 'infI', 'infD', 'cejaI', 'cejaD', 'bc', 'bf', 'bl', 'len', 'die', 'lag', 'sud', 'brazos', 'som', 'manos', 'cuerpo', 'tapa', 'adentro']) this.q[c] = el.querySelector('.' + c);
      this.q.bri = [...el.querySelectorAll('.bri')];
      if (personaje.boca === 'propia') { this.q.boca.style.display = 'none'; this.q.piezas = Object.fromEntries(['quijada', 'fauces', 'arriba'].map((k) => [k, el.querySelector('.' + k)])); }
      const pieles = [...el.querySelectorAll('.piel')]; this.q.piel = pieles.length ? pieles : [this.q.cuerpo];
      if (personaje.cara === false || (personaje.espaldas && personaje.cuerpo === 'persona')) this.q.cara.style.display = 'none'; // utileria, o de espaldas
      const ini = { ...NEUTRA, ...elegir(EMOCIONES, o.siente || 'neutral', 'la emocion'), ...(personaje.boca === 'propia' ? { boca: 0 } : {}) };
      for (const k in ini) this.pistas[k] = new Pista(ini[k]);
      const pide = elegir(POSES, o.pose || 'caidos', 'la pose'), enCara = Array.isArray(pide) ? null : this.puntoDePose(pide), pose = Array.isArray(pide) ? pide : [...(pide.otra || POSES.caidos.slice(0, 2)), ...POSES.caidos.slice(2)];
      Object.assign(this.pistas, { mirX: new Pista(0), mirY: new Pista(0), derrite: new Pista(0), inclina: new Pista(0), hI: new Pista(pose[0]), cI: new Pista(pose[1]), hD: new Pista(pose[2]), cD: new Pista(pose[3]), silueta: new Pista(o.silueta ? 1 : 0), nivel: new Pista(0), tapa: new Pista(enCara ? 1 : 0), una: new Pista(pide.otra ? 1 : 0), tapaX: new Pista(enCara ? enCara.x : 38), tapaY: new Pista(enCara ? enCara.y : 76), tinte: new Pista(0), abre: new Pista(o.abre || 0) });
      this.hablas = []; this.tintes = [];
      if (o.mira) this.mira(o.mira, { en: 0, dura: 0 });
      // vida propia: respira y parpadea aunque nadie se lo pida
      const az = generador(escena.H.semilla * 31 + serie * 7919 + Math.round(escena.inicio * 100));
      const fase = az() * 6.28, per = 2.4 + az() * 0.8;
      if (!(o.quieto === undefined ? o.cara === false || personaje.cara === false : o.quieto)) this.pistas.escalaY.ondas.push((t) => Math.sin((t / per) * 6.283 + fase) * 0.011); // un mueble no respira
      if (o.cara !== false && personaje.cara !== false) { // el animo se suma a lo que le pida la historia: no pisa a escalaX ni a escalaY
        const [ax, ay] = CUERPO[o.siente || 'neutral'] || CUERPO.neutral; this.pistas.animoX = new Pista(ax); this.pistas.animoY = new Pista(ay); this.sustos = [];
        const salto = (t) => { let s = 0; for (const [t0, f] of this.sustos) { const r = t - t0; if (r > 0 && r < 0.9) s += f * Math.exp(-r * 5.5) * Math.sin(r * 21); } return s; };
        this.pistas.escalaX.ondas.push((t) => this.pistas.animoX.en(t) - salto(t) * 0.7); this.pistas.escalaY.ondas.push((t) => this.pistas.animoY.en(t) + salto(t));
      }
      this.guinios = [];
      for (let t = escena.inicio + 0.5 + az() * 1.6; t < escena.inicio + 60; t += 1.7 + az() * 2.9) this.guinios.push(t);
    }

    /* puntos de donde sale el globo, en coordenadas del mundo */
    cabezaEn(t) { return this.puntoEn(this.cuerpo.cabeza, t); }
    /* lo mas alto que se ve: la cabeza o lo que lleve puesto */
    coronillaEn(t) { const { cabeza: c, sombrero: s } = this.cuerpo; return this.puntoEn({ x: c.x, y: Math.min(c.y, s.y - Math.max(0, ...this.personaje.accesorios.map((a) => ALTO_SOMBRERO[a] || 0))) }, t); }
    mentonEn(t) { const c = this.cuerpo.cara; return this.puntoEn({ x: c.x, y: c.y + 128 * c.k }, t); }
    cacheteEn(lado, t) { const c = this.cuerpo.cara; return this.puntoEn({ x: c.x + lado * 128 * c.k, y: c.y + 40 * c.k }, t); }
    manoEn(lado, t) {
      const { hombros: H, cara: C } = this.cuerpo, v = (k) => this.pistas[k].en(t), h = (v(lado < 0 ? 'hI' : 'hD') * Math.PI) / 180, c = h + (v(lado < 0 ? 'cI' : 'cD') * Math.PI) / 180, k = this.llega(lado, v), va = (a, b) => a + (b - a) * k;
      return this.puntoEn({ x: va(lado * (H.x + Math.sin(h) * 84 + Math.sin(c) * 94), C.x + lado * v('tapaX') * C.k), y: va(H.y + Math.cos(h) * 84 + Math.cos(c) * 94, C.y + v('tapaY') * C.k) }, t);
    }
    /* cuanto fue esa mano hacia su punto de la cara o del cuerpo: 0 nada, 1 llego */
    llega(lado, v) { return limitar(v('tapa'), 0, 1) * (lado < 0 ? 1 - limitar(v('una'), 0, 1) : 1); }
    /* de la pose a un punto, en las medidas de la cara. En el pecho: abajo de la pera y del hombro, sin pasarse del piso */
    /* los brazos cuelgan: sin pose, sin nada en la mano y sin tener las manos en la cara */
    cuelgan(t) {
      const v = (k) => this.pistas[k].en(t);
      return v('tapa') < 0.01 && Math.abs(v('hI') - 20) + Math.abs(v('cI') + 10) + Math.abs(v('hD') - 20) + Math.abs(v('cD') + 10) < 1 && !(this.agarres || []).some((L) => t >= L.t0 && t < L.t1);
    }
    /* que hacen las manos en ese instante mientras habla: cuanto se suma a cada angulo, o a donde van si el plano es cerrado */
    gesticula(t) {
      const nada = { suma: [0, 0, 0, 0] }; if (this.personaje.gestos === false || !this.cuelgan(t) || (this.manosQuietas || []).some(([a, b]) => t >= a && t < b)) return nada;
      let k = 0, H = null; for (const h of this.hablas) { if (t < h.t0 - 0.12 || t > h.t0 + h.dura + 0.4) continue; const w = Math.min(limitar((t - h.t0 + 0.12) / 0.24, 0, 1), limitar((h.t0 + h.dura + 0.4 - t) / 0.32, 0, 1)); if (w > k) { k = w; H = h; } }
      const G = H && GESTOS[((this.animos || []).findLast((a) => a[0] <= t + 0.05) || [0, 'neutral'])[1]]; if (!G) return nada; // dormido no mueve nada
      const suave = k * k * (3 - 2 * k), late = Math.sin((t - H.t0) * 7.4) * (G.late || 7), [h, c] = G.una || G.dos;
      if (H.cerca === undefined) { // se decide una vez por frase: si la mano abierta queda afuera del cuadro, va al pecho
        const a = (h * Math.PI) / 180, b = ((h + c) * Math.PI) / 180, { x, y } = this.cuerpo.hombros, q = [x + Math.sin(a) * 84 + Math.sin(b) * 88, y + Math.cos(a) * 84 + Math.cos(b) * 88], T = H.t0 + 0.35;
        const lados = G.dos ? [-1, 1] : [this.posEn(T).x > 560 ? -1 : 1]; H.lado = lados[0]; H.cerca = lados.some((s) => { const p = this.escena.proyecta(this.puntoEn({ x: s * q[0], y: q[1] }, T), T); return p.x < 46 || p.x > 1034; });
      }
      if (H.cerca) { const p = this.puntoDePose({ pecho: G.pecho }); return { suma: nada.suma, mano: { tapa: suave, tapaX: p.x, tapaY: Math.max(121, p.y + late * (G.pecho > 0.5 ? 2.6 : 0.7)), una: G.una || G.sola ? 1 : 0 } }; }
      const suma = [(h - 20) * suave, (c + 10 + late) * suave];
      return { suma: G.dos ? [suma[0], (c + 10 - late * 0.6) * suave, ...suma] : H.lado < 0 ? [...suma, 0, 0] : [0, 0, ...suma], activo: true }; // la mano que queda del lado del medio del cuadro
    }
    /* sale de cerca, callado y con los brazos colgando: se ve como un muñeco */
    comoMuneco(t) {
      const H = this.cuerpo.hombros; if (!this.q.brazos || !H || !H.manga || this.q.cara.style.display === 'none' || !this.cuelgan(t)) return false;
      const g = this.gesticula(t); if (g.activo || g.mano) return false;
      const en = (x, y) => this.escena.proyecta(this.puntoEn({ x, y }, t), t), m = [-1, 1].map((s) => en(s * (H.x + 45), H.y + 165)), a = en(-H.x, H.y), b = en(H.x, H.y);
      return Math.abs(b.x - a.x) > 420 && m.every((p) => p.x > 0 && p.x < 1080 && p.y < 1890);
    }
    puntoDePose(p) {
      if (p.pecho === undefined) return { x: p.x, y: p.y };
      const { hombros: H, cara: C } = this.cuerpo; return { x: (p.pecho * H.x) / C.k, y: (Math.min(-34, Math.max(C.y + 152 * C.k, H.y + 62)) - C.y) / C.k };
    }
    /* lleva algo en la mano (otro actor, una foto, un dibujo) y no lo suelta aunque mueva el brazo. Para pasarlo, que lo sostenga otro. */
    sostiene(cosa, o = {}) {
      if (!cosa || !cosa.posEn) falla(`${this.nombre}.sostiene() necesita algo ya puesto en la escena: const cono = e.pone(helado, {...}); ${this.nombre.toLowerCase()}.sostiene(cono).`);
      if (!this.q.brazos) falla(`"${this.nombre}" no tiene brazos para sostener nada: agregale brazos: true al personaje.`);
      const t0 = this.escena.tiempo(o.en), lado = elegir({ derecha: 1, izquierda: -1 }, o.mano || 'derecha', 'la mano'), previo = (cosa.llevado ??= []).at(-1); if (previo && previo.t1 > t0) previo.t1 = t0;
      const alto = cosa.cuerpo ? cosa.cuerpo.alto : 0, agarre = { cucurucho: 0.26, paleta: 0.07, celular: 0.36 }[(cosa.personaje || {}).cuerpo] || 0.3; // por donde se agarra, desde abajo
      // un personaje se agarra de su tercio de abajo; una foto o un dibujo, del borde de abajo y del medio, asi la mano no tapa lo que dice
      const caja = !cosa.cuerpo && cosa.el.getBBox ? cosa.el.getBBox() : null, [mx, my] = [o.dx || 0, o.dy || 0];
      const toma = () => { if (cosa.cuerpo) return [mx, alto * agarre + my]; const [ax, ay] = cosa.ancla, [x, y, w, h] = caja ? [caja.x - ax, caja.y - ay, caja.width, caja.height] : [-ax, -ay, ax * 2, ay * 2]; return [mx - x - w / 2, my - y - h + Math.min(44, h * 0.16)]; };
      cosa.llevado.push({ quien: this, lado, t0, t1: Infinity, toma, rot: o.rot || 0 }); (this.agarres ??= []).push(cosa.llevado.at(-1));
      const z = Number(this.el.style.zIndex) || 20; this.escena.cuadros.push((t) => { if (cosa.llevado.findLast((L) => t >= L.t0 - 1e-6)?.quien === this) cosa.el.style.zIndex = z + (o.adelante ? 1 : -1); });
      if (cosa.q && cosa.q.sombra) this.escena.cuadros.push((t) => { cosa.q.sombra.style.opacity = t >= t0 && t < cosa.llevado.at(-1).t1 ? 0 : ''; });
      return this;
    }
    suelta(cosa, o = {}) {
      const t = this.escena.tiempo(o.en), L = cosa && (cosa.llevado || []).at(-1); if (!L || L.quien !== this) falla(`${this.nombre} no esta sosteniendo eso.`);
      const p = cosa.posEn(t); L.t1 = t; cosa.pon({ x: p.x, y: p.y }, { en: t - this.escena.inicio });
      return this;
    }
    puntoEn(q, t) {
      const p = this.pistas, e = p.escala.en(t), r = (p.rot.en(t) * Math.PI) / 180, dr = 1 - 0.32 * p.derrite.en(t);
      const cx = q.x * e * p.escalaX.en(t), cy = q.y * e * p.escalaY.en(t) * dr;
      const o = this.posEn(t); return { x: o.x + cx * Math.cos(r) - cy * Math.sin(r), y: o.y + cx * Math.sin(r) + cy * Math.cos(r) };
    }

    siente(emocion, o = {}) {
      const e = elegir(EMOCIONES, emocion, 'la emocion'); (this.animos ??= []).push([this.escena.tiempo(o.en), emocion]); this.animos.sort((a, b) => a[0] - b[0]);
      const cara = { ...NEUTRA, ...e }; if (this.q.piezas) delete cara.boca;
      if (this.sustos && o.cuerpo !== false) {
        const [x, y, f] = CUERPO[emocion] || CUERPO.neutral, t0 = this.escena.tiempo(o.en), dura = o.dura === 0 ? 0 : f ? 0.18 : 0.55, cambia = Math.abs(this.pistas.animoX.en(t0) - x) + Math.abs(this.pistas.animoY.en(t0) - y) > 0.02;
        for (const [k, b] of [['animoX', x], ['animoY', y]]) this.pistas[k].agrega(t0, t0 + dura, b, (p) => 1 - (1 - p) ** 3); // sin alargar la escena
        if (f && cambia && o.dura !== 0) this.sustos.push([t0, f]);
      }
      return this.va(cara, { dura: 0.2, curva: 'sale', ...o });
    }
    mira(a, o = {}) {
      const dirs = { frente: [0, 0], izquierda: [-1, 0], derecha: [1, 0], arriba: [0, -1], abajo: [0, 1], arribaIzquierda: [-0.8, -0.8], arribaDerecha: [0.8, -0.8], abajoIzquierda: [-0.8, 0.8], abajoDerecha: [0.8, 0.8] };
      let d;
      if (typeof a === 'string') d = elegir(dirs, a, 'la direccion');
      else {
        const t = this.escena.tiempo(o.en), yo = this.cabezaEn(t), el = a.cabezaEn ? a.cabezaEn(t) : a;
        const dx = el.x - yo.x, dy = el.y - yo.y - (a.cabezaEn ? 0 : 100), l = Math.hypot(dx, dy) || 1;
        d = [limitar(dx / Math.max(l, 200), -1, 1), limitar(dy / Math.max(l, 200), -1, 1)];
      }
      return this.va({ mirX: d[0], mirY: d[1] }, { dura: 0.16, curva: 'sale', ...o });
    }
    pose(nombre, o = {}) {
      const p = elegir(POSES, nombre, 'la pose'), desde = this.escena.tiempo(o.en), quietas = (this.manosQuietas ??= []); // 'caidos' pedida a mano: los brazos se quedan abajo aunque hable
      if (quietas.length && quietas.at(-1)[1] > desde) quietas.at(-1)[1] = desde; if (nombre === 'caidos') quietas.push([desde, Infinity]);
      if (!this.q.brazos) falla(`"${this.nombre}" no tiene brazos para la pose "${nombre}": agregale brazos: true al personaje.`);
      if (!Array.isArray(p)) { // manos a la cara
        const t0 = this.escena.tiempo(o.en), en = t0 - this.escena.inicio;
        const q = this.puntoDePose(p); this.va({ tapaX: q.x, tapaY: q.y, una: p.otra ? 1 : 0 }, { en, dura: this.pistas.tapa.en(t0) < 0.01 ? 0 : 0.2 });
        if (p.otra) this.va({ hI: p.otra[0], cI: p.otra[1] }, { dura: 0.32, curva: 'rebote', ...o, en });
        return this.va({ tapa: 1 }, { dura: 0.2, curva: 'sale', ...o, en });
      }
      this.va({ hI: p[0], cI: p[1], hD: p[2], cD: p[3] }, { dura: 0.32, curva: 'rebote', ...o });
      if (this.pistas.tapa.en(this.escena.tiempo(o.en)) > 0.01) this.va({ tapa: 0 }, { dura: 0.2, ...o });
      if (nombre === 'saluda') { const t0 = this.escena.tiempo(o.en); this.pistas.cD.ondas.push((t) => (t > t0 + 0.2 && t < t0 + 1.7 ? Math.sin((t - t0) * 13) * 24 : 0)); }
      return this;
    }
    /* se pone colorado, verde, azul...: tiñe el cuerpo y los parpados sin tapar el contorno */
    sePone(color, o = {}) {
      if (color === 'normal') return this.va({ tinte: 0 }, { dura: 0.4, ...o });
      const c = SE_PONE[color] || (/^(#|rgb|hsl|var\()/.test(color) ? color : elegir(SE_PONE, color, 'el color para sePone'));
      if (!this.q.tinte) { const id = 'tinte' + (++serie), filtro = (n) => `<filter id="${id}${n}" color-interpolation-filters="sRGB" ${n ? '' : 'x="-5%" y="-5%" width="110%" height="110%"'}><feFlood class="tinte${n}"/><feComposite in2="SourceAlpha" operator="in" result="a"/><feBlend in="SourceGraphic" in2="a" mode="multiply"/></filter>`; this.q.todo.insertAdjacentHTML('beforebegin', filtro('') + filtro('P')); this.q.tinte = this.el.querySelector('.tinte'); this.q.tinteP = this.el.querySelector('.tinteP'); this.q.tinteId = `url(#${id})`; this.q.tintePId = `url(#${id}P)`; }
      this.tintes.push({ t: this.escena.tiempo(o.en), color: c, sube: !!o.sube });
      if (o.sube && !this.q.franja) { // de donde a donde sube: solo la parte que se tiñe (en un cucurucho, la bocha)
        const cajas = this.q.piel.map((n) => { try { return n.getBBox(); } catch { return { height: 0 }; } }).filter((b) => b.height > 0);
        this.q.franja = cajas.length ? [Math.min(...cajas.map((b) => b.y)) - 8, Math.max(...cajas.map((b) => b.y + b.height)) + 8] : [-this.cuerpo.alto * 1.02, 20];
      }
      if (o.sube) { const { sube, cuanto, ...r } = o; this.va({ tinte: cuanto === undefined ? 0.75 : cuanto }, { en: r.en, dura: 0 }); return this.va({ nivel: typeof sube === 'number' ? sube : 1 }, { dura: 1.4, curva: 'lineal', ...r }); }
      return this.va({ tinte: o.cuanto === undefined ? 0.65 : o.cuanto }, { dura: 0.5, ...o });
    }
    derrite(cuanto = 1, o = {}) { return this.va({ derrite: cuanto }, { dura: 1.2, ...o }); }
    asiente(o = {}) { const en = this.escena.tiempo(o.en) - this.escena.inicio; for (let i = 0; i < 2; i++) { this.va({ mirY: 0.7 }, { en: en + i * 0.3, dura: 0.13 }); this.va({ mirY: 0 }, { en: en + i * 0.3 + 0.14, dura: 0.14 }); } return this; }
    niega(o = {}) { const en = this.escena.tiempo(o.en) - this.escena.inicio; [-0.8, 0.8, -0.8, 0].forEach((v, i) => this.va({ mirX: v }, { en: en + i * 0.15, dura: 0.14 })); return this; }
    suspira(o = {}) {
      const en = this.escena.tiempo(o.en) - this.escena.inicio;
      this.va({ escalaY: 1.05, escalaX: 0.98 }, { en, dura: 0.35, curva: 'sale' }); this.va({ escalaY: 0.95, escalaX: 1.03 }, { en: en + 0.4, dura: 0.5 }); this.va({ escalaY: 1, escalaX: 1 }, { en: en + 0.95, dura: 0.4 });
      this.escena.efecto('suspiro', this.escena.inicio + en + 0.35, 0.5);
      return this;
    }

    dice(texto, o = {}) { return this.linea(texto, o, o.grita ? 'grito' : o.susurra ? 'susurro' : 'habla'); }
    piensa(texto, o = {}) { return this.linea(texto, { voz: false, ...o }, 'piensa'); }
    linea(texto, o, tipo) {
      const E = this.escena, mios = (E.globos || []).filter((g) => g.quien === this && !g.fijo);
      if (o.en === undefined && !o.rapido) for (const g of mios) if (g.t0 < E.cursor && g.minimo > E.cursor) E.cursor = Math.min(g.minimo, E.cursor + 0.6); // la segunda frase espera a que se lea la primera
      const t0 = E.tiempo(o.en);
      if (o.globo !== false) for (const g of mios) if (g.t0 < t0 && g.t1 > t0) g.corta(t0); // y el globo viejo se va
      if (o.siente) this.siente(o.siente, { en: t0 - E.inicio });
      if (o.mira) this.mira(o.mira, { en: t0 - E.inicio });
      if (o.pose) this.pose(o.pose, { en: t0 - E.inicio });
      const conVoz = o.voz !== false && /[\p{L}\d]/u.test(o.suena || texto); // un globo sin letras ("...") no se puede decir
      const l = conVoz ? E.H.linea(this.nombre, texto, { voz: this.voz }, { modo: tipo === 'habla' ? 'normal' : tipo, indicacion: o.indicacion || o.siente || '', suena: o.suena }) : { ...window.Habla.silabear(texto, this.voz), real: false };
      const lectura = window.Habla.tiempoDeLectura(texto);
      // con voz sintetizada se puede estirar un poco para que se llegue a leer; con voz real, no
      const estira = l.real ? 1 : limitar((lectura * 0.8) / l.dura, 1, 1.35);
      const habla = l.dura * estira;
      const dura = o.dura || Math.max(habla, lectura - 0.3);
      // con voz: false mueve la boca igual, pero no suena; lo que piensa, al reves: suena con la boca quieta
      if (tipo !== 'piensa') this.hablas.push({ t0, dura: habla, silabas: l.silabas.map((s) => ({ ...s, t: s.t * estira, d: s.d * estira })), envolvente: l.envolvente, fps: l.fpsEnvolvente, fuerza: tipo === 'grito' ? 2.4 : tipo === 'susurro' ? 0.5 : 1 });
      if (conVoz) E.H.pistas.voces.push({ ...l.pista, t: t0, dura: habla, volumen: o.volumen === undefined ? 1 : o.volumen });
      // las palabras aparecen de a una: desde que se ve la ultima, la frase entera queda de 0,75 a 1,25 s, segun lo larga que sea
      const aguanta = l.real && typeof o.queda === 'number' ? limitar(0.34 + texto.length * 0.012, 0.36, 0.9) : limitar(0.55 + texto.length * 0.013, 0.75, 1.25); // con voz y un `queda` puesto a mano manda el autor: solo el minimo que pide cuadros.mjs
      const ritmo = estira * (l.real ? 1 : 0.7); // el ojo va mas rapido que la voz: sin esto, un globo lento queda medio vacio
      const ult = l.palabras && l.palabras[l.palabras.length - 1], leida = o.globo !== false && ult && l.palabras.length > 1 ? t0 + ult.t * ritmo : 0;
      if (o.globo !== false) E.globo(this, l, { ...o, texto, tipo, t0, dura, ritmo, leida, minimo: o.rapido || !leida ? 0 : leida + aguanta });
      E.ocupa(Math.max(t0 + dura + Math.max(0.2, Number(o.queda) || 0), o.rapido || !leida ? 0 : leida + aguanta)); // la escena espera a que se vaya el globo
      if (o.espera !== false) E.cursor = Math.max(E.cursor, t0 + dura + (o.pausa === undefined ? 0.16 : o.pausa));
      return this;
    }

    anima(t) {
      const p = this.pistas, v = (k) => p[k].en(t), q = this.q;
      const pone = (el, a, val) => { if (el && el['_' + a] !== val) { el['_' + a] = val; el.setAttribute(a, val); } };
      // boca hablando
      let ab = limitar(v('boca'), 0, 1), red = 0, enf = 0, brio = 1;
      for (const h of this.hablas) {
        const r = t - h.t0;
        if (r < 0 || r > h.dura) continue;
        const s = h.silabas.find((x) => r >= x.t && r < x.t + x.d); brio = h.fuerza || 1;
        if (s) {
          const k = Math.pow(Math.sin(Math.PI * limitar((r - s.t) / s.d, 0, 1)), 0.55);
          let a = { a: 0.95, e: 0.66, i: 0.4, o: 0.78, u: 0.5, m: 0.1, r: 0.22, x: 0.16 }[s.vocal] || 0.5;
          if (h.envolvente) a *= limitar((h.envolvente[Math.floor(r * h.fps)] || 0) * 1.5, 0.12, 1.15);
          ab = Math.max(ab * 0.25, a * k * (s.tonica ? 1 : 0.8)); red = s.vocal === 'o' || s.vocal === 'u' ? 0.85 * k : 0; enf = s.tonica ? k : k * 0.35;
        } else ab *= 0.3;
      }
      if (v('tapaY') > 40 && v('tapaY') < 120) ab *= 1 - 0.8 * limitar(v('tapa'), 0, 1); // con la boca tapada no se abre
      const der = limitar(v('derrite'), 0, 1), propia = q.piezas ? this.cuerpo.muerde(ab) : null, sube = propia ? propia.cara || 0 : 0, alza = propia ? (propia.gorro === undefined ? sube : propia.gorro) : 0;
      if (propia) { for (const [k, el] of Object.entries(q.piezas)) if (el && propia[k] !== undefined) pone(el, k === 'fauces' ? 'opacity' : 'transform', propia[k]); if (q.piezas.fauces && propia.hondo) pone(q.piezas.fauces, 'transform', propia.hondo); } // lo oscuro de adentro crece con la abertura
      if (propia && alza !== q._alza) { q._alza = alza; q.som.setAttribute('transform', `translate(${this.cuerpo.sombrero.x},${(this.cuerpo.sombrero.y + alza).toFixed(1)})`); }
      const mx = v('mirX'), my = v('mirY'), c = this.cuerpo.cara;
      pone(q.todo, 'transform', `rotate(${(enf * brio * 1.4 * (mx >= 0 ? 1 : -1)).toFixed(2)}) scale(${(1 + der * 0.2 - enf * brio * 0.014).toFixed(4)},${(1 - der * 0.32 + enf * brio * 0.026).toFixed(4)})`);
      pone(q.cara, 'transform', `translate(${(c.x + mx * 13 * c.k).toFixed(1)},${(c.y + sube + my * 11 * c.k + der * 26).toFixed(1)}) rotate(${v('inclina').toFixed(2)}) scale(${c.k})`);
      if (q.charco) { pone(q.charco, 'opacity', der > 0.02 ? 1 : 0); pone(q.charco, 'rx', (this.cuerpo.ancho * (0.45 + der * 0.42)).toFixed(0)); pone(q.charco, 'ry', (der * 34).toFixed(1)); }
      // ojos
      let par = limitar(v('parpado'), 0, 1);
      if (!this.escena.H.quietos) for (const g of this.guinios) { const r = t - g; if (r >= 0 && r < 0.17) par = Math.max(par, 1 - Math.abs(r / 0.085 - 1)); }
      const inf = limitar(v('parpadoInf'), 0, 1), pup = v('pupila');
      const alto = -46 + par * 92, bajo = 46 - inf * 46;
      for (const s of ['I', 'D']) {
        pone(q['pup' + s], 'transform', `translate(${(mx * 15 + (s === 'I' ? 3 : -3)).toFixed(1)},${(my * 17 + 2).toFixed(1)}) scale(${pup.toFixed(3)})`);
        pone(q['par' + s], 'd', `M-52,-62H52V${alto.toFixed(1)}Q0,${(alto + 9).toFixed(1)} -52,${alto.toFixed(1)}Z`);
        pone(q['inf' + s], 'd', `M-52,62H52V${bajo.toFixed(1)}Q0,${(bajo - 15 * inf).toFixed(1)} -52,${bajo.toFixed(1)}Z`);
        pone(q['inf' + s], 'opacity', inf > 0.03 ? 1 : 0);
      }
      const bri = v('brillo'); q.bri.forEach((b) => pone(b, 'r', (3.5 + bri * 3.5 + bri * Math.sin(t * 7) * 1.2).toFixed(2)));
      // a contraluz: el cuerpo queda negro y solo se le ven los ojos
      const sil = limitar(v('silueta'), 0, 1);
      if (sil > 0.01 || q.brilla) {
        if (!q.brilla) { q.todo.insertAdjacentHTML('afterend', `<g class="brilla">${[-47, 47].map((x) => `<g transform="translate(${x},0)"><g><ellipse rx="37" ry="43" fill="#fffdf8"/><circle r="19" fill="#120a0c"/></g></g>`).join('')}</g>`); q.brilla = q.todo.nextSibling; }
        pone(q.todo, 'style', sil > 0.01 ? `filter:brightness(${(1 - sil * 0.95).toFixed(3)})` : ''); pone(q.brilla, 'opacity', q.cara.style.display === 'none' ? 0 : sil.toFixed(3));
        pone(q.brilla, 'transform', `${q.todo._transform} ${q.cara._transform}`);
        [...q.brilla.children].forEach((g) => { pone(g.firstChild, 'transform', `scale(1,${Math.max(0.05, 1 - par * 0.94).toFixed(3)})`); pone(g.firstChild.lastChild, 'transform', `translate(${(mx * 15).toFixed(1)},${(my * 17 + 2).toFixed(1)}) scale(${pup.toFixed(3)})`); });
      }
      const cy = v('cejaY'), cr = v('cejaRot'), ca = v('cejaAsim');
      pone(q.cejaI, 'transform', `translate(${-2 - this.ojos[2] + mx * 4},${(-21 - 43 * this.ojos[1] + cy).toFixed(1)}) rotate(${cr.toFixed(1)})`);
      pone(q.cejaD, 'transform', `translate(${2 + this.ojos[2] + mx * 4},${(-21 - 43 * (this.ojos[3] || this.ojos[1]) + cy - ca).toFixed(1)}) rotate(${(-cr - ca * 0.35).toFixed(1)})`);
      // boca: labio de arriba y de abajo como dos curvas
      const son = v('sonrisa'), hw = 45 * v('bocaAncho') * (1 - 0.42 * red), com = -son * 13;
      const arr = son >= 0 ? son * 12 - ab * 7 : son * 40 - ab * 10; // control del labio de arriba
      const aba = son >= 0 ? son * 30 + ab * 74 : son * 20 + ab * 78; // punto mas bajo del labio de abajo
      const cerrada = ab < 0.05;
      const linea = `M${-hw},${com}Q0,${(com + son * 36).toFixed(1)} ${hw},${com}`;
      const abierta = `M${(-hw).toFixed(1)},${com.toFixed(1)}Q0,${(com + arr).toFixed(1)} ${hw.toFixed(1)},${com.toFixed(1)}C${(hw * 1.02).toFixed(1)},${(com + aba * 0.62).toFixed(1)} ${(hw * 0.62).toFixed(1)},${(com + aba).toFixed(1)} 0,${(com + aba).toFixed(1)}C${(-hw * 0.62).toFixed(1)},${(com + aba).toFixed(1)} ${(-hw * 1.02).toFixed(1)},${(com + aba * 0.62).toFixed(1)} ${(-hw).toFixed(1)},${com.toFixed(1)}Z`;
      pone(q.bf, 'd', cerrada ? 'M0,0' : abierta); pone(q.bc, 'd', cerrada ? 'M0,0' : abierta); pone(q.bl, 'd', cerrada ? linea : abierta);
      pone(q.len, 'cy', (com + aba * 0.94).toFixed(1)); pone(q.die, 'y', (com + arr * 0.5 - 4).toFixed(1)); pone(q.die, 'opacity', ab > 0.3 && red < 0.3 ? 1 : 0);
      pone(q.rub, 'opacity', (limitar(v('rubor'), 0, 1) * 0.42).toFixed(3));
      // lagrimas y sudor
      const lag = v('lagrimas');
      const gota = (x, f) => { const r = (t * 0.95 + f) % 1; return `<path opacity="${(lag * (r > 0.85 ? (1 - r) / 0.15 : 1)).toFixed(2)}" d="M${x},${(30 + r * 92).toFixed(1)}q-15,23 0,29q15,-6 0,-29Z"/>`; };
      const lagSvg = lag > 0.02 ? gota(-66, 0) + gota(-52, 0.5) + gota(66, 0.27) + gota(54, 0.77) : '';
      if (q.lag._h !== lagSvg) { q.lag._h = lagSvg; q.lag.innerHTML = lagSvg; }
      const sud = v('sudor'); pone(q.sud, 'opacity', sud > 0.02 ? sud.toFixed(2) : 0); if (sud > 0.02) pone(q.sud, 'transform', `translate(0,${((t * 26) % 30).toFixed(1)})`);
      // tapa que se abre y lo que hay adentro
      if (q.tapa) {
        const a = v('abre'), [ex, ey] = this.cuerpo.eje || [0, 0];
        pone(q.tapa, 'transform', `rotate(${(a * (ex < 0 ? -25 : 25)).toFixed(2)} ${ex} ${ey})`); // la bisagra puede estar de cualquier lado
        if (q.adentro) { pone(q.adentro, 'opacity', a > 0.12 ? 1 : 0); pone(q.adentro, 'transform', `translate(0,${((1 - limitar(a, 0, 1)) * 84).toFixed(1)})`); }
      }
      if (q.tinte) {
        const k = limitar(v('tinte'), 0, 1), f = k > 0.01 ? q.tinteId : 'none', de = this.tintes.filter((x) => x.t <= t + 1e-6).pop() || this.tintes[0];
        const [techo, piso] = q.franja || [-this.cuerpo.alto, 0], linea = de.sube ? piso - (piso - techo) * limitar(v('nivel'), 0, 1) : techo, enCara = !de.sube || linea < c.y;
        for (const n of q.piel) pone(n, 'filter', f);
        for (const n of [q.parI, q.parD, q.infI, q.infD]) pone(n, 'filter', f === 'none' || !enCara ? 'none' : q.tintePId);
        for (const x of [q.tinte, q.tinteP]) { pone(x, 'flood-color', de.color); pone(x, 'flood-opacity', k.toFixed(3)); }
        if (de.sube) { pone(q.tinte, 'x', -this.cuerpo.ancho); pone(q.tinte, 'width', this.cuerpo.ancho * 2); pone(q.tinte, 'y', linea.toFixed(1)); pone(q.tinte, 'height', Math.max(0.1, piso - linea).toFixed(1)); } else if (q.tinte._height) for (const a of ['x', 'y', 'width', 'height']) { q.tinte.removeAttribute(a); q.tinte['_' + a] = undefined; }
      }
      // brazos de manguera
      const G = q.brazos ? this.gesticula(t) : null, vb = G && G.mano ? (k) => (k in G.mano ? G.mano[k] : v(k)) : v;
      if (q.brazos) {
        const abajo = vb('tapaY') >= 120, oreja = !abajo && vb('tapaX') > 125, px = vb('tapaX') * c.k, py = vb('tapaY') * c.k, fx = c.x + (abajo ? 0 : mx * 13 * c.k), fy = c.y + (abajo ? 0 : my * 11 * c.k) + der * 26;
        const H = this.cuerpo.hombros, L1 = 84, L2 = 88, mano = H.piel || '#fffdf8', manga = H.manga || (this.personaje.colorBrazo || osc(this.personaje.color, 12));
        const punio = (x, y, giro, s) => `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${giro.toFixed(1)})"><ellipse cx="${-s * 20}" cy="2" rx="13" ry="18" transform="rotate(${s * 28})" fill="${mano}" stroke="${T}" stroke-width="8"/><ellipse rx="27" ry="31" cy="8" fill="${mano}" stroke="${T}" stroke-width="8"/></g>`;
        const ponen = ['', '']; // [atras del cuerpo, adelante de todo]
        const brazo = (s, h, cc) => {
          const tp = this.llega(s, vb), L = (a, b) => a + (b - a) * tp;
          const a = (h * Math.PI) / 180, b = ((h + cc) * Math.PI) / 180, x0 = s * H.x, y0 = H.y, x1 = x0 + s * Math.sin(a) * L1, y1 = y0 + Math.cos(a) * L1, x2 = x1 + s * Math.sin(b) * L2, y2 = y1 + Math.cos(b) * L2;
          const g = H.manga ? 46 : 24;
          if (tp > 0.01) { // de donde estaba la mano hasta la cara, con el codo caido
            const hx = fx + s * px, hy = fy + py, F = (n) => n.toFixed(1), q1 = [x0 + (x1 - x0) * 0.667, y0 + (y1 - y0) * 0.667], q2 = [x2 + (x1 - x2) * 0.667, y2 + (y1 - y2) * 0.667];
            const pecho = abajo && vb('una') < 0.5, fin = abajo ? [L(x2, hx + s * 12), L(y2, hy + 8)] : oreja ? [L(x2, hx + s * 8 * c.k), L(y2, hy + 40 * c.k)] : [L(x2, hx + s * 30 * c.k), L(y2, hy + 10 * c.k)], [ex, ey] = pecho ? [Math.max(96, s * hx + 110) * s, 30] : [hx + s * 104, 92], dd = `M${F(x0)},${F(y0)}C${F(L(q1[0], x0 + s * 44))},${F(L(q1[1], Math.min(Math.max(y0 + 96, pecho ? hy + 40 : -1e4), H.manga ? 1e4 : -26)))} ${F(L(q2[0], ex))},${F(L(q2[1], H.manga ? hy + ey : Math.min(hy + ey, -22)))} ${F(fin[0])},${F(fin[1])}`, m = c.k * (H.manga ? 1 : 0.96);
            const palma = abajo ? punio(L(x2, hx), L(y2, hy), pecho ? s * (hx * s < 0 ? 96 : 150) : s * 168, s) : `<g transform="translate(${F(L(x2, hx))},${F(L(y2, hy))}) rotate(${s * (oreja ? 80 : 14)}) scale(${(oreja ? m * 1.12 : m).toFixed(3)})"><ellipse rx="50" ry="37" fill="${mano}" stroke="${T}" stroke-width="8"/><path d="M${s * -34},-15h${s * 38}M${s * -39},2h${s * 42}M${s * -32},18h${s * 36}" stroke="${T}" stroke-width="5" stroke-linecap="round" opacity=".7"/></g>`;
            ponen[1] += `<path d="${dd}" fill="none" stroke="${T}" stroke-width="${g + 16}" stroke-linecap="round"/><path d="${dd}" fill="none" stroke="${manga}" stroke-width="${g}" stroke-linecap="round"/>${palma}`; return;
          }
          const d = `M${x0.toFixed(1)},${y0.toFixed(1)}Q${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
          // si la mano cae sobre el cuerpo (en jarra, sobre la panza) el brazo va adelante; si no, sale de atras
          ponen[!H.manga && s * x2 < H.x + 6 && y2 < 6 ? 1 : 0] += `<path d="${d}" fill="none" stroke="${T}" stroke-width="${g + 16}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${manga}" stroke-width="${g}" stroke-linecap="round"/>${punio(x2, y2, -s * (h + cc), s)}`;
        };
        brazo(-1, v('hI') + G.suma[0], v('cI') + G.suma[1]); brazo(1, v('hD') + G.suma[2], v('cD') + G.suma[3]);
        [q.brazos, q.manos].forEach((n, i) => { if ((n._h || '') !== ponen[i]) { n._h = ponen[i]; n.innerHTML = ponen[i]; } });
      }
    }
  }

  window.Personajes = { definir, precargar, Actor, EMOCIONES, CUERPOS, ACCESORIOS, POSES, VOCES, TEXTURAS: ['granizado', 'vetas', 'frutas', 'nueces'], util: { T, TR, osc, cla, rotulo, elegir } };
})();
