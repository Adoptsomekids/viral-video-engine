/* objetos.js: cosas de cualquier negocio que tambien pueden actuar. Se usan como cuerpo de un personaje:
   h.personaje('Taza', { cuerpo: 'taza', color: '#e4572e' }), o como utileria sin cara: e.pone(moto, { cara: false }).
   Todos apoyan en y=0 y estan centrados en x=0. Si falta uno, se dibuja con cuerpo 'libre' copiando este estilo:
   color plano, contorno TR, una sombra del lado derecho y un brillo del izquierdo. */
(function () {
  'use strict';
  const { CUERPOS, util } = window.Personajes;
  const { T, TR, osc, cla, rotulo, elegir } = util;
  const marca = () => window.MARCA || {};
  const logo = (d, x, y, w) => (d.logo !== false && marca().logo ? `<image href="${marca().logo}" x="${x - w / 2}" y="${y - w / 2}" width="${w}" height="${w}"/>` : '');
  const brillo = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".55"/>`;

  /* fila de dientes de hielo entre x0 y x1; alto negativo = para arriba */
  const dientes = (x0, x1, y, alto, n) => { const p = (x1 - x0) / n; let s = `M${x0},${y}`; for (let i = 0; i < n; i++) s += `l${(p / 2).toFixed(1)},${(alto * (i % 2 ? 0.72 : 1)).toFixed(0)}l${(p / 2).toFixed(1)},${(-alto * (i % 2 ? 0.72 : 1)).toFixed(0)}`; return `<path d="${s}Z" fill="#eefaff" stroke="${T}" stroke-width="7" stroke-linejoin="round"/>`; };

  Object.assign(CUERPOS, {
    /* cafeteria, desayuno, merienda */
    taza(d, id) {
      const c = 'M-132,-262H132L116,-52Q110,0 62,0H-62Q-110,0 -116,-52Z', k = d.color;
      return {
        svg: `<path d="M118,-206C214,-226 226,-74 104,-82" fill="none" stroke="${T}" stroke-width="50" stroke-linecap="round"/><path d="M118,-206C214,-226 226,-74 104,-82" fill="none" stroke="${k}" stroke-width="32" stroke-linecap="round"/>
          <clipPath id="${id}t"><path d="${c}"/></clipPath><path d="${c}" fill="${k}"/><path clip-path="url(#${id}t)" d="M70,-270H140V10H20C96,-60 92,-190 70,-270Z" fill="${T}" opacity=".14"/><path d="${c}" fill="none" ${TR}/>${brillo('M-104,-214L-92,-84')}
          <ellipse cx="0" cy="-262" rx="132" ry="27" fill="${cla(k, 45)}" ${TR}/><ellipse cx="0" cy="-259" rx="108" ry="17" fill="${d.color2 || '#7a4526'}"/><path d="M-40,-262q38,-12 74,2" stroke="#fff6e6" stroke-width="9" stroke-linecap="round" fill="none" opacity=".8"/>`,
        cara: { x: 0, y: -142, k: 0.86 }, cabeza: { x: 0, y: -292 }, sombrero: { x: 0, y: -268 }, hombros: { x: 122, y: -120 }, ancho: 264, alto: 290,
      };
    },
    /* panaderia */
    medialuna(d, id) {
      const k = d.color, c = 'M-206,-34C-250,-190 -140,-322 0,-322C140,-322 250,-190 206,-34C196,2 150,2 138,-36C122,-92 66,-112 0,-112C-66,-112 -122,-92 -138,-36C-150,2 -196,2 -206,-34Z';
      return {
        svg: `<clipPath id="${id}m"><path d="${c}"/></clipPath><path d="${c}" fill="${k}"/><g clip-path="url(#${id}m)"><path d="M90,-330C210,-250 240,-120 200,10H120C190,-120 160,-250 90,-330Z" fill="${osc(k, 40)}" opacity=".5"/><g fill="none" stroke="${osc(k, 38)}" stroke-width="11" stroke-linecap="round"><path d="M-118,-330C-150,-260 -150,-170 -112,-90M118,-330C150,-260 150,-170 112,-90M-214,-190C-190,-170 -150,-120 -140,-60M214,-190C190,-170 150,-120 140,-60"/></g></g><path d="${c}" fill="none" ${TR}/>${brillo('M-70,-292Q-10,-308 44,-298')}`,
        cara: { x: 0, y: -220, k: 0.72 }, cabeza: { x: 0, y: -330 }, sombrero: { x: 0, y: -312 }, hombros: { x: 176, y: -190 }, ancho: 400, alto: 328,
      };
    },
    /* pizzeria */
    porcion(d, id) {
      const q = 'M-168,-330Q0,-384 168,-330L20,-16Q0,12 -20,-16Z', k = d.color, f = d.color2 || '#c8452f';
      return {
        svg: `<clipPath id="${id}q"><path d="${q}"/></clipPath><path d="${q}" fill="${k}"/><g clip-path="url(#${id}q)"><circle cx="-104" cy="-316" r="40" fill="${f}"/><circle cx="116" cy="-250" r="38" fill="${f}"/><circle cx="-62" cy="-92" r="26" fill="${f}"/><g fill="none" stroke="#5a7a3a" stroke-width="13"><circle cx="44" cy="-62" r="14"/><circle cx="26" cy="-338" r="14"/></g><path d="M120,-360L170,-320L10,10L0,-10Z" fill="${osc(k, 40)}" opacity=".4"/></g><path d="${q}" fill="none" ${TR}/>
          <path d="M-120,-150q-6,60 14,60t14,-34" fill="${k}" ${TR}/>
          <path d="M-196,-338C-206,-386 -100,-438 0,-438C100,-438 206,-386 196,-338C190,-304 160,-306 140,-318Q0,-364 -140,-318C-160,-306 -190,-304 -196,-338Z" fill="#dc9d52" ${TR}/>${brillo('M-120,-388Q-40,-414 50,-408')}`,
        cara: { x: 0, y: -232, k: 0.84 }, cabeza: { x: 0, y: -446 }, sombrero: { x: 0, y: -426 }, hombros: { x: 122, y: -210 }, ancho: 340, alto: 440,
      };
    },
    /* cualquier negocio: pedidos, mensajes, reservas */
    celular(d) {
      return {
        svg: `<rect x="-134" y="-470" width="268" height="470" rx="44" fill="#2a2f3a" ${TR}/><rect x="-112" y="-444" width="224" height="418" rx="26" fill="${d.color}"/><rect x="-40" y="-458" width="80" height="24" rx="12" fill="#2a2f3a"/><path d="M70,-444H92Q112,-444 112,-420V-26H20Z" fill="${T}" opacity=".1"/><path d="M-92,-418h20M80,-418h14" stroke="${T}" stroke-width="9" stroke-linecap="round" opacity=".6"/><rect x="-46" y="-46" width="92" height="9" rx="4" fill="${T}" opacity=".6"/>${d.rotulo ? `<rect x="-94" y="-132" width="188" height="58" rx="22" fill="#fffdf6" stroke="${T}" stroke-width="7"/>${rotulo(d.rotulo, 0, -92, 160, 38, `font-family="var(--fuente-relato)" font-weight="800" fill="${T}"`)}` : ''}`,
        cara: { x: 0, y: d.rotulo ? -278 : -250, k: 0.86 }, cabeza: { x: 0, y: -478 }, sombrero: { x: 0, y: -458 }, hombros: { x: 128, y: -220 }, ancho: 268, alto: 470,
      };
    },
    /* cualquier tienda; lleva el logo de la marca */
    bolsa(d) {
      const k = d.color;
      return {
        svg: `<path d="M-70,-352V-410Q-70,-466 0,-466Q70,-466 70,-410V-352" fill="none" stroke="${T}" stroke-width="30" stroke-linecap="round"/><path d="M-70,-352V-410Q-70,-466 0,-466Q70,-466 70,-410V-352" fill="none" stroke="${cla(k, 40)}" stroke-width="13" stroke-linecap="round"/>
          <path d="M-160,-362H160L146,0H-146Z" fill="${k}"/><path d="M96,-362H160L146,0H60Z" fill="${osc(k, 34)}" opacity=".5"/><path d="M-160,-362H160L146,0H-146Z" fill="none" ${TR}/><path d="M-156,-322H158" stroke="${osc(k, 26)}" stroke-width="8"/>${brillo('M-128,-288L-120,-150')}${logo(d, 0, -62, 96) || (d.rotulo ? rotulo(d.rotulo, 0, -48, 220, 54, `font-family="var(--fuente-titulo)" fill="${T}"`) : '')}`,
        cara: { x: 0, y: -216, k: 0.92 }, cabeza: { x: 0, y: -474 }, sombrero: { x: 0, y: -352 }, hombros: { x: 146, y: -190 }, ancho: 320, alto: 466,
      };
    },
    /* envios, mudanzas, ferreteria, regalos */
    caja(d) {
      const k = d.color;
      return {
        svg: `<path d="M-176,-262L-236,-338L-70,-338L-30,-262ZM176,-262L236,-338L70,-338L30,-262Z" fill="${cla(k, 22)}" ${TR}/><rect x="-180" y="-264" width="360" height="264" rx="10" fill="${k}"/><path d="M110,-264H172Q180,-264 180,-254V-10Q180,0 170,0H70Z" fill="${osc(k, 34)}" opacity=".5"/><rect x="-180" y="-264" width="360" height="264" rx="10" fill="none" ${TR}/><path d="M-26,-264h52v46l-13,-12l-13,12l-13,-12l-13,12Z" fill="#f3e3c4" stroke="${T}" stroke-width="6" stroke-linejoin="round"/>${brillo('M-152,-226V-140')}${logo(d, 128, -46, 76) || (d.rotulo ? `<g transform="translate(110,-40) rotate(-6)">${rotulo(d.rotulo, 0, 0, 110, 40, `font-family="var(--fuente-mano)" fill="${T}"`)}</g>` : '')}`,
        cara: { x: 0, y: -148, k: 0.92 }, cabeza: { x: 0, y: -346 }, sombrero: { x: 0, y: -268 }, hombros: { x: 170, y: -130 }, ancho: 360, alto: 340,
      };
    },
    /* delivery. Mira a la derecha; para que vaya a la izquierda: escalaX -1. Quien maneja es otro personaje, en x+0, y-160, escala 0.72,
       una capa menos y pose 'senalaDerecha'; con pierna: '#2a2f3a' la moto dibuja la pierna de quien va arriba. */
    moto(d) {
      const k = d.color, rueda = (x) => `<circle cx="${x}" cy="-62" r="62" fill="#3a3f4a" ${TR}/><circle cx="${x}" cy="-62" r="30" fill="#cfd8dc" ${TR}/><circle cx="${x}" cy="-62" r="8" fill="${T}"/>`;
      return {
        svg: `<path d="M148,-70L104,-330" stroke="${T}" stroke-width="34" stroke-linecap="round"/><path d="M148,-70L104,-330" stroke="#cfd8dc" stroke-width="16" stroke-linecap="round"/>${rueda(-140)}${rueda(156)}
          <path d="M92,-300C150,-250 150,-170 116,-108H28C-4,-108 -10,-150 -36,-176H-196C-226,-120 -214,-92 -196,-84C-160,-150 -96,-140 -72,-70H124C176,-130 178,-250 128,-326Z" fill="${k}" ${TR}/><path d="M-196,-206H-34Q-14,-206 -20,-186T-50,-168H-190Q-214,-168 -214,-188T-196,-206Z" fill="#3a3f4a" ${TR}/>
          ${d.pierna ? `<path d="M-70,-196Q36,-214 50,-128" fill="none" stroke="${T}" stroke-width="66" stroke-linecap="round"/><path d="M-70,-196Q36,-214 50,-128" fill="none" stroke="${d.pierna}" stroke-width="48" stroke-linecap="round"/><path d="M20,-124h70q22,4 22,24H20Z" fill="#fffdf6" ${TR}/>` : ''}<path d="M104,-334L60,-356" stroke="${T}" stroke-width="22" stroke-linecap="round"/><circle cx="142" cy="-296" r="25" fill="#fff1c4" ${TR}/><path d="M96,-138q34,-40 28,-110" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".5"/>
          <rect x="-262" y="-424" width="196" height="208" rx="18" fill="${d.color2 || '#fffdf6'}" ${TR}/><path d="M-262,-376H-66" stroke="${T}" stroke-width="8"/>${d.conCara ? '' : logo(d, -164, -296, 128)}`,
        cara: { x: -164, y: -300, k: 0.6, piel: d.color2 || '#fffdf6' }, cabeza: { x: -164, y: -430 }, sombrero: { x: -164, y: -414 }, hombros: { x: 90, y: -290 }, ancho: 440, alto: 424,
      };
    },
    /* almacen, kiosco, casa */
    heladera(d) {
      const k = d.color;
      if (d.boca === 'propia') return {
        svg: `<path d="M-120,0v-14M120,0v-14" stroke="${T}" stroke-width="30"/><g class="fauces" opacity="0"><rect x="-150" y="-392" width="300" height="150" rx="16" fill="#17404f" ${TR}/><path d="M-60,-262q60,-54 120,0Z" fill="#e8657a" stroke="${T}" stroke-width="7"/></g>${dientes(-146, 146, -258, -34, 7)}
          <g class="quijada">${dientes(-146, 146, -266, 34, 7)}<rect x="-164" y="-660" width="328" height="396" rx="38" fill="${k}"/><path d="M96,-660H126Q164,-660 164,-622V-302Q164,-264 126,-264H92C112,-400 112,-540 96,-660Z" fill="${osc(k, 30)}" opacity=".4"/><rect x="-164" y="-660" width="328" height="396" rx="38" fill="none" ${TR}/><path d="M136,-392v72" stroke="${T}" stroke-width="28" stroke-linecap="round"/><path d="M136,-392v72" stroke="#cfd8dc" stroke-width="12" stroke-linecap="round"/>${brillo('M-132,-616V-500')}</g>
          <rect x="-164" y="-262" width="328" height="252" rx="30" fill="${k}"/><path d="M96,-262H134Q164,-262 164,-232V-44Q164,-10 130,-10H60C104,-80 110,-180 96,-262Z" fill="${osc(k, 30)}" opacity=".4"/><rect x="-164" y="-262" width="328" height="252" rx="30" fill="none" ${TR}/><path d="M136,-206v76" stroke="${T}" stroke-width="28" stroke-linecap="round"/><path d="M136,-206v76" stroke="#cfd8dc" stroke-width="12" stroke-linecap="round"/>
          ${d.rotulo ? `<g transform="translate(-6,-136) rotate(-3)"><rect x="-92" y="-38" width="184" height="76" rx="6" fill="#fffdf6" stroke="${T}" stroke-width="7"/>${rotulo(d.rotulo, 0, 17, 160, 56, `font-family="var(--fuente-globo)" font-weight="900" fill="${T}"`)}</g>` : ''}
          `,
        muerde: (ab) => ({ quijada: `translate(0,${(-ab * 92).toFixed(1)}) rotate(${(-ab * 2.4).toFixed(2)})`, fauces: ab > 0.02 ? 1 : 0, cara: -ab * 92 }),
        cara: { x: 0, y: -446, k: 1.16 }, cabeza: { x: 0, y: -716 }, sombrero: { x: 0, y: -648 }, hombros: { x: 158, y: -330 }, ancho: 328, alto: 660,
      };
      return {
        svg: `<path d="M-120,0v-14M120,0v-14" stroke="${T}" stroke-width="30"/><rect x="-164" y="-620" width="328" height="610" rx="34" fill="${k}"/><path d="M96,-620H130Q164,-620 164,-586V-44Q164,-10 130,-10H60Z" fill="${osc(k, 30)}" opacity=".4"/><rect x="-164" y="-620" width="328" height="610" rx="34" fill="none" ${TR}/><path d="M-164,-250H164" stroke="${T}" stroke-width="9"/><path d="M-128,-330v56M-128,-222v70" stroke="${T}" stroke-width="28" stroke-linecap="round"/><path d="M-128,-330v56M-128,-222v70" stroke="#cfd8dc" stroke-width="12" stroke-linecap="round"/>${brillo('M-132,-576V-452')}
          ${d.papelito === false ? '<g visibility="hidden">' : '<g>'}<g transform="translate(84,-172) rotate(5)"><rect x="-46" y="-34" width="92" height="96" rx="4" fill="#fffdf6" stroke="${T}" stroke-width="6"/><path d="M-26,-8h52M-26,14h52M-26,36h30" stroke="${T}" stroke-width="6" stroke-linecap="round" opacity=".55"/><circle cy="-34" r="11" fill="${d.color2 || '#e4572e'}" stroke="${T}" stroke-width="5"/></g></g>`,
        cara: { x: 0, y: -442, k: 1.02 }, cabeza: { x: 0, y: -628 }, sombrero: { x: 0, y: -608 }, hombros: { x: 158, y: -330 }, ancho: 328, alto: 620,
      };
    },
    /* cosmetica, dulces, remedios, conservas: producto con etiqueta */
    frasco(d, id) {
      const k = d.color, c = 'M-116,-330H116C150,-318 152,-286 152,-262V-44Q152,0 108,0H-108Q-152,0 -152,-44V-262C-152,-286 -150,-318 -116,-330Z';
      return {
        svg: `<clipPath id="${id}f"><path d="${c}"/></clipPath><path d="${c}" fill="${k}"/><g clip-path="url(#${id}f)"><path d="M92,-340H160V10H40C120,-90 118,-240 92,-340Z" fill="${T}" opacity=".14"/><rect x="-160" y="-112" width="320" height="78" fill="#fffdf6" stroke="${T}" stroke-width="8"/></g><path d="${c}" fill="none" ${TR}/>${brillo('M-124,-270V-170')}${rotulo(d.rotulo || d.nombre, 0, -56, 260, 52, `font-family="var(--fuente-titulo)" fill="${T}"`)}
          <rect x="-128" y="-404" width="256" height="78" rx="20" fill="${d.color2 || 'var(--acento)'}" ${TR}/><path d="M-84,-390v50M-42,-390v50M0,-390v50M42,-390v50M84,-390v50" stroke="${T}" stroke-width="6" opacity=".35"/>`,
        cara: { x: 0, y: -222, k: 0.88 }, cabeza: { x: 0, y: -412 }, sombrero: { x: 0, y: -394 }, hombros: { x: 146, y: -190 }, ancho: 304, alto: 404,
      };
    },
    /* papelito pegado: un aviso, un pendiente. Con cara actua; con cara: false el texto lo ocupa entero */
    nota(d) {
      const k = d.color, sin = d.cara === false, ren = String(d.rotulo || '').split('|').filter(Boolean).slice(0, sin ? 4 : 2), n = ren.length, paso = sin ? 80 : 50, y0 = sin ? -164 - ((n - 1) * paso) / 2 : n > 1 ? -284 : -258;
      const pega = { chinche: `<circle cy="-370" r="22" fill="${d.color2 || 'var(--acento)'}" stroke="${T}" stroke-width="8"/><circle cx="-7" cy="-377" r="6" fill="#fff" opacity=".8"/>`, cinta: `<path d="M-66,-386L62,-394L68,-340L-60,-332Z" fill="#fffdf6" opacity=".92" stroke="${T}" stroke-width="6" stroke-linejoin="round"/>`, nada: '' };
      return {
        svg: `<path d="M-172,-356H172V-62L110,0H-172Z" fill="${k}" ${TR}/><path d="M172,-62H110V0Z" fill="${osc(k, 30)}" ${TR}/>${ren.map((r, i) => rotulo(r, 0, y0 + i * paso, sin ? 276 : 300, sin ? 84 : 58, `font-family="var(--fuente-mano)" fill="${T}"`)).join('')}${elegir(pega, d.pega || 'chinche', 'pega')}`,
        cara: { x: 0, y: -126, k: 0.8 }, cabeza: { x: 0, y: -384 }, sombrero: { x: 0, y: -346 }, hombros: { x: 166, y: -150 }, ancho: 344, alto: 384,
      };
    },
    /* pedidos a mano, cuentas, agenda */
    cuaderno(d) {
      const k = d.color;
      return {
        svg: `<path d="M-150,-412H160V0H-150Z" fill="${osc(k, 26)}" ${TR}/><path d="M-164,-426H146V-14H-164Z" fill="${k}" ${TR}/><rect x="-118" y="-400" width="240" height="360" rx="6" fill="#fffdf6" stroke="${T}" stroke-width="7"/><g stroke="#9db7cf" stroke-width="6"><path d="M-104,-352H108M-104,-104H108M-104,-72H108"/></g><path d="M-92,-116q22,-16 44,0t44,0M-92,-84h70" stroke="${T}" stroke-width="7" fill="none" stroke-linecap="round"/><g fill="none" stroke="${T}" stroke-width="10" stroke-linecap="round">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M-184,${-388 + i * 56}h40"/>`).join('')}</g>`,
        cara: { x: 2, y: -236, k: 0.84, piel: '#f3efe4' }, cabeza: { x: 0, y: -434 }, sombrero: { x: 0, y: -414 }, hombros: { x: 140, y: -200 }, ancho: 330, alto: 426,
      };
    },
    /* freezer de pozo: heladeria, almacen, carniceria. El rotulo va en una cinta pegada al frente. Con 'abre' (0 a 1) se levanta la tapa y se ve el contenido. */
    freezer(d) {
      const k = d.color, con = d.contenido || '#cf9355';
      if (d.boca === 'propia') return {
        svg: `<path d="M-184,0v-16M184,0v-16" stroke="${T}" stroke-width="44"/><g class="fauces" opacity="0"><rect x="-222" y="-402" width="444" height="170" rx="16" fill="#17404f" ${TR}/><path d="M-92,-250q92,-76 184,0Z" fill="#e8657a" stroke="${T}" stroke-width="7"/></g>${dientes(-212, 212, -250, -36, 9)}
          <g class="quijada">${dientes(-212, 212, -254, 36, 9)}<rect x="-248" y="-326" width="496" height="70" rx="24" fill="${cla(k, 24)}" ${TR}/><rect x="-50" y="-292" width="100" height="22" rx="11" fill="#cfd8dc" stroke="${T}" stroke-width="8"/></g>
          <rect x="-232" y="-262" width="464" height="250" rx="28" fill="${k}"/><path d="M150,-262H204Q232,-262 232,-234V-40Q232,-12 204,-12H96C146,-90 160,-180 150,-262Z" fill="${osc(k, 30)}" opacity=".42"/><rect x="-232" y="-262" width="464" height="250" rx="28" fill="none" ${TR}/>
          <rect x="116" y="-82" width="88" height="46" rx="10" fill="${osc(k, 58)}" stroke="${T}" stroke-width="7"/><path d="M130,-67h60M130,-52h60" stroke="${T}" stroke-width="6" stroke-linecap="round" opacity=".6"/>
          ${brillo('M-206,-214V-112')}
          ${d.rotulo ? `<g transform="translate(-138,-50) rotate(-4)"><path d="M-78,-25L78,-25L72,-12L79,0L72,12L78,25H-78L-72,12L-79,0L-72,-12Z" fill="#fffdf6" stroke="${T}" stroke-width="6" stroke-linejoin="round"/>${rotulo(d.rotulo, 0, 14, 134, 42, `font-family="var(--fuente-mano)" fill="${T}"`)}</g>` : ''}`,
        muerde: (ab) => ({ quijada: `translate(0,${(-ab * 96).toFixed(1)}) rotate(${(-ab * 4).toFixed(2)})`, fauces: ab > 0.02 ? 1 : 0, hondo: `translate(0,${((1 - ab) * 92).toFixed(1)})`, gorro: -ab * 96 }),
        cara: { x: 0, y: -150, k: 1.06 }, cabeza: { x: 0, y: -396 }, sombrero: { x: 0, y: -318 }, hombros: { x: 226, y: -160 }, ancho: 496, alto: 322,
      };
      return {
        eje: [236, -258],
        svg: `<g class="adentro" opacity="0"><path d="M-216,-250C-226,-306 -186,-334 -148,-322C-132,-366 -74,-372 -48,-338C-20,-378 52,-376 72,-338C98,-366 154,-360 166,-320C200,-326 226,-300 216,-250Z" fill="${con}" ${TR}/><path d="M-134,-326C-118,-350 -88,-352 -70,-336M-26,-346C-4,-362 34,-360 50,-344" fill="none" stroke="${cla(con, 46)}" stroke-width="11" stroke-linecap="round"/></g><path d="M-184,0v-16M184,0v-16" stroke="${T}" stroke-width="44"/><rect x="-232" y="-262" width="464" height="250" rx="28" fill="${k}"/><path d="M150,-262H204Q232,-262 232,-234V-40Q232,-12 204,-12H96C146,-90 160,-180 150,-262Z" fill="${osc(k, 30)}" opacity=".42"/><rect x="-232" y="-262" width="464" height="250" rx="28" fill="none" ${TR}/>
          <rect x="116" y="-82" width="88" height="46" rx="10" fill="${osc(k, 58)}" stroke="${T}" stroke-width="7"/><path d="M130,-67h60M130,-52h60" stroke="${T}" stroke-width="6" stroke-linecap="round" opacity=".6"/>
          <g class="tapa"><rect x="-248" y="-322" width="496" height="70" rx="24" fill="${cla(k, 24)}" ${TR}/><rect x="-50" y="-266" width="100" height="24" rx="12" fill="#cfd8dc" stroke="${T}" stroke-width="8"/></g>${brillo('M-206,-214V-112')}
          ${d.rotulo ? `<g transform="translate(-138,-50) rotate(-4)"><path d="M-78,-25L78,-25L72,-12L79,0L72,12L78,25H-78L-72,12L-79,0L-72,-12Z" fill="#fffdf6" stroke="${T}" stroke-width="6" stroke-linejoin="round"/>${rotulo(d.rotulo, 0, 14, 134, 42, `font-family="var(--fuente-mano)" fill="${T}"`)}</g>` : ''}`,
        cara: { x: 0, y: -162, k: 0.94 }, cabeza: { x: 0, y: -334 }, sombrero: { x: 0, y: -314 }, hombros: { x: 226, y: -160 }, ancho: 496, alto: 322,
      };
    },
    /* caja registradora: la que sabe cuanto entro. El rotulo es lo que dice el visor. */
    registradora(d) {
      const k = d.color, teclas = [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${-119 + i * 41}" y="-128" width="33" height="26" rx="7" fill="${i === 5 ? 'var(--acento-2)' : '#fffdf6'}" stroke="${T}" stroke-width="6"/>`).join('');
      return {
        svg: `<rect x="-24" y="-340" width="48" height="50" fill="${osc(k, 40)}" stroke="${T}" stroke-width="8"/><rect x="-112" y="-416" width="224" height="88" rx="18" fill="${osc(k, 24)}" ${TR}/><rect x="-92" y="-398" width="184" height="52" rx="9" fill="#26322d" stroke="${T}" stroke-width="6"/>${rotulo(d.rotulo || '$ 0', 0, -359, 168, 42, 'font-family="var(--fuente-relato)" font-weight="800" fill="#bdf2a4"')}
          <path d="M-132,-306H132Q148,-306 151,-290L176,-84H-176L-151,-290Q-148,-306 -132,-306Z" fill="${k}"/><path d="M92,-306H132Q148,-306 151,-290L176,-84H84C108,-150 108,-230 92,-306Z" fill="${osc(k, 34)}" opacity=".45"/><path d="M-132,-306H132Q148,-306 151,-290L176,-84H-176L-151,-290Q-148,-306 -132,-306Z" fill="none" ${TR}/>${teclas}
          ${d.boca === 'propia' ? `<rect x="-196" y="-88" width="392" height="88" rx="16" fill="${osc(k, 40)}" ${TR}/><g class="fauces" opacity="0"><rect x="-176" y="-78" width="352" height="120" rx="10" fill="#2a1a18"/>${['#7fbf7a', '#e6a6c4', '#8fb8e8', '#e9c46a'].map((c, i) => `<rect x="${-160 + i * 82}" y="-66" width="70" height="70" rx="6" fill="${c}" stroke="${T}" stroke-width="6"/>`).join('')}</g>` : ''}<g class="quijada"><rect x="-196" y="-88" width="392" height="88" rx="16" fill="${osc(k, 22)}" ${TR}/><rect x="-46" y="-56" width="92" height="22" rx="11" fill="#cfd8dc" stroke="${T}" stroke-width="7"/></g>${brillo('M-122,-268L-130,-200')}`,
        muerde: (ab) => ({ quijada: `translate(0,${(ab * 66).toFixed(1)}) scale(${(1 + ab * 0.05).toFixed(3)})`, fauces: ab > 0.02 ? 1 : 0, hondo: `translate(0,-78) scale(1,${Math.min(1, (74 + ab * 66) / 120).toFixed(3)}) translate(0,78)` }),
        cara: { x: 0, y: -218, k: 0.84 }, cabeza: { x: 0, y: -428 }, sombrero: { x: 0, y: -408 }, hombros: { x: 156, y: -200 }, ancho: 392, alto: 416,
      };
    },
    /* balanza de mostrador: la aguja va de 0 a 1 con 'aguja' */
    balanza(d) {
      const k = d.color, marcas = Array.from({ length: 13 }, (_, i) => `<path d="M0,-98V-${i % 3 ? 88 : 80}" transform="rotate(${-120 + i * 20})"/>`).join('');
      return {
        svg: `<rect x="-20" y="-366" width="40" height="60" fill="#b9c4c9" stroke="${T}" stroke-width="8"/><path d="M-176,-404H176C160,-364 96,-346 0,-346C-96,-346 -160,-364 -176,-404Z" fill="#cfd8dc" ${TR}/><path d="M-140,-388Q-110,-368 -60,-362" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".8"/>
          <path d="M-92,-84H92L140,-18Q148,0 128,0H-128Q-148,0 -140,-18Z" fill="${osc(k, 20)}" ${TR}/><circle cy="-192" r="136" fill="${k}"/><path d="M84,-299A136,136 0 0 1 60,-70C116,-140 120,-220 84,-299Z" fill="${osc(k, 36)}" opacity=".5"/><circle cy="-192" r="136" fill="none" ${TR}/>
          <circle cy="-192" r="106" fill="#fffdf6" stroke="${T}" stroke-width="8"/><g transform="translate(0,-192)"><g stroke="${T}" stroke-width="6" stroke-linecap="round">${marcas}</g><path d="M-9,-64L0,-96L9,-64Z" transform="rotate(${-120 + 240 * Math.min(1, Math.max(0, d.aguja === undefined ? 0.5 : d.aguja))})" fill="#d8392b" stroke="${T}" stroke-width="5" stroke-linejoin="round"/></g>${brillo('M-116,-228Q-104,-266 -76,-288')}`,
        cara: { x: 0, y: -176, k: 0.68, piel: '#fffdf6' }, cabeza: { x: 0, y: -414 }, sombrero: { x: 0, y: -394 }, hombros: { x: 130, y: -170 }, ancho: 352, alto: 404,
      };
    },
    /* pizarra de vereda: cualquier local. El rotulo es lo que tiene escrito; con '|' son dos renglones. */
    pizarra(d) {
      const k = d.color, m = d.color2 || '#c98d52', L = (d.rotulo || '').split('|').slice(0, 2);
      return {
        svg: `<path d="M-104,-60L-128,0M104,-60L128,0" stroke="${T}" stroke-width="40" stroke-linecap="round"/><path d="M-104,-60L-128,0M104,-60L128,0" stroke="${osc(m, 24)}" stroke-width="22" stroke-linecap="round"/><path d="M-140,-452H140Q156,-452 156,-436L166,-62Q166,-46 150,-46H-150Q-166,-46 -166,-62L-156,-436Q-156,-452 -140,-452Z" fill="${m}" ${TR}/>
          <path d="M-122,-422H122L132,-78H-132Z" fill="${k}" stroke="${T}" stroke-width="8" stroke-linejoin="round"/><path d="M-104,-396q30,-8 60,-2M62,-96q26,4 50,-4" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".28" fill="none"/>
          ${L.map((x, i) => rotulo(x, 0, L.length > 1 ? -142 + i * 46 : -112, 222, L.length > 1 ? 44 : 58, 'font-family="var(--fuente-mano)" fill="#fffdf6"')).join('')}`,
        cara: { x: 0, y: d.rotulo ? -286 : -248, k: 0.88 }, cabeza: { x: 0, y: -462 }, sombrero: { x: 0, y: -444 }, hombros: { x: 150, y: -240 }, ancho: 332, alto: 452,
      };
    },
    /* espejo: peluqueria, ropa, optica, gimnasio. color2 es el marco. */
    espejo(d, id) {
      const k = d.color, m = d.color2 || '#c98d52';
      return {
        svg: `<path d="M-92,-26L-120,0M92,-26L120,0" stroke="${T}" stroke-width="36" stroke-linecap="round"/><path d="M-92,-26L-120,0M92,-26L120,0" stroke="${osc(m, 24)}" stroke-width="18" stroke-linecap="round"/><rect x="-124" y="-66" width="248" height="46" rx="20" fill="${osc(m, 14)}" ${TR}/><rect x="-18" y="-96" width="36" height="40" fill="${osc(m, 24)}" stroke="${T}" stroke-width="8"/>
          <ellipse cy="-284" rx="156" ry="196" fill="${m}" ${TR}/><clipPath id="${id}e"><ellipse cy="-284" rx="126" ry="166"/></clipPath><ellipse cy="-284" rx="126" ry="166" fill="${k}"/><g clip-path="url(#${id}e)" fill="#fff" opacity=".5"><path d="M-150,-300L-30,-470H30L-150,-214Z"/><path d="M40,-100L150,-256V-216L72,-100Z"/></g><ellipse cy="-284" rx="126" ry="166" fill="none" stroke="${T}" stroke-width="8"/>`,
        cara: { x: 0, y: -274, k: 0.92, piel: k }, cabeza: { x: 0, y: -490 }, sombrero: { x: 0, y: -468 }, hombros: { x: 150, y: -240 }, ancho: 312, alto: 480,
      };
    },
    /* tornillo: ferreteria, taller, muebleria */
    tornillo(d, id) {
      const k = d.color, v = 'M-58,-206H58V-62L0,0L-58,-62Z', c = 'M-150,-232C-150,-372 -86,-428 0,-428C86,-428 150,-372 150,-232Q150,-196 116,-196H-116Q-150,-196 -150,-232Z';
      return {
        svg: `<clipPath id="${id}v"><path d="${v}"/></clipPath><path d="${v}" fill="${osc(k, 14)}"/><g clip-path="url(#${id}v)"><path d="M22,-210H70V-40L0,10Z" fill="${osc(k, 46)}" opacity=".5"/><path d="M-76,-150L76,-182M-76,-104L76,-136M-76,-58L76,-90" stroke="${T}" stroke-width="10"/></g><path d="${v}" fill="none" ${TR}/>
          <path d="M-58,-158l-22,10l22,14M58,-190l22,12l-22,12M-58,-112l-22,10l22,14M58,-144l22,12l-22,12" fill="${osc(k, 14)}" stroke="${T}" stroke-width="9" stroke-linejoin="round"/>
          <clipPath id="${id}h"><path d="${c}"/></clipPath><path d="${c}" fill="${k}"/><g clip-path="url(#${id}h)"><path d="M92,-440H170V-180H56C104,-240 116,-340 92,-440Z" fill="${osc(k, 36)}" opacity=".45"/><path d="M-26,-440H26V-396H-26Z" fill="${T}"/></g><path d="${c}" fill="none" ${TR}/>${brillo('M-116,-272Q-112,-336 -76,-370')}`,
        cara: { x: 0, y: -284, k: 0.96 }, cabeza: { x: 0, y: -438 }, sombrero: { x: 0, y: -408 }, hombros: { x: 142, y: -222 }, ancho: 300, alto: 428,
      };
    },
  });
})();
