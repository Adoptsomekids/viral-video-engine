/* "Once": un objeto que habla (21 s). Un solo personaje, una queja, una escalada y un remate de una palabra.
   Verdad de fondo: hay gente que prueba media vitrina y pide el gusto de toda la vida.
   Planos: muy cerca, general con golpe fisico, catarata de colores, a oscuras, muy cerca.
   Para otro negocio: cambia quien se queja. El espejo de la peluqueria, el tornillo que nadie encuentra, la ultima medialuna. */
const h = historia({ titulo: '{{TITULO}}', paleta: 'chicle', semilla: 4, portada: { escena: 'escalada', en: -0.4, titulo: 'Probó *once*', y: 430 } });

/* Objeto dibujado a mano (cuerpo libre): apoya en y=0, centrado en x=0, contorno var(--tinta) de 9. */
const cuchara = h.personaje('Cucharita', {
  cuerpo: 'libre', alto: 900, ancho: 230, color: '#ff8fb8', voz: 'seca', brazos: false, cara: { y: -704, k: 1.04, piel: '#ff8fb8' },
  dibujo: `<g stroke="var(--tinta)" stroke-width="9" stroke-linejoin="round"><path d="M-28,-560H28L22,0H-22Z" fill="#ff8fb8"/>
    <path d="M0,-540C98,-540 134,-640 128,-742C122,-848 62,-894 0,-894C-62,-894 -122,-848 -128,-742C-134,-640 -98,-540 0,-540Z" fill="#ff8fb8"/><path d="M0,-540C98,-540 134,-640 128,-742C122,-848 62,-894 30,-890C92,-820 104,-640 0,-540Z" fill="#e86a9c" stroke="none"/><path d="M0,-540C98,-540 134,-640 128,-742C122,-848 62,-894 0,-894C-62,-894 -122,-848 -128,-742C-134,-640 -98,-540 0,-540Z" fill="none"/></g>
    <path d="M-94,-790C-86,-828 -62,-854 -32,-864" stroke="#fff" stroke-width="14" stroke-linecap="round" fill="none" opacity=".75"/>`,
});
const TACHO = `<g stroke="var(--tinta)" stroke-width="10" stroke-linejoin="round"><path d="M-300,0H300L262,900H-262Z" fill="#2fb3a3"/><path d="M168,0H300L262,900H120Z" fill="#1f8478" stroke="none"/><path d="M-300,0H300L262,900H-262Z" fill="none"/><rect x="-330" y="-46" width="660" height="74" rx="26" fill="#4fd0bf"/></g><g stroke="var(--tinta)" stroke-width="10" stroke-linecap="round" opacity=".45"><path d="M-150,110L-132,760M0,110V760M150,110L132,760"/></g>`;
const GUSTOS = ['#7a4526', '#ef5f82', '#7f9a3a', '#e8c93a', '#35b59a', '#c4672a', '#7a45a8', '#f0943a', '#3f7fd0', '#b52f4f', '#fff1c9'];

/* 1. Muy cerca: la cara llena la pantalla desde el cuadro cero. */
h.escena('gancho', { musica: 'picara' }, (e) => {
  e.fondo('#7a45d8');
  const c = e.pone(cuchara, { x: 504, y: 2440, escala: 1.95, siente: 'aburrido' });
  e.camara.va({ zoom: 1.07, y: 1010 }, { en: 0, dura: 1.8, curva: 'lineal' });
  c.dice('Yo trabajo *tres segundos*.', { en: 0.1, pausa: 0.05 });
});

/* 2. General: vuela, cae al tacho y termina la frase desde adentro. */
h.escena('tacho', {}, (e) => {
  e.fondo('#ffdf4d');
  const c = e.pone(cuchara, { x: -260, y: 1500, escala: 1.2, rot: -160, siente: 'sorprendido', capa: 20, sombra: false });
  e.svg(TACHO, { x: 504, y: 1230, capa: 30 });
  e.letrero(); // el nombre del negocio, si hay kit de marca
  e.sonido('whoosh', { en: 0 });
  c.va({ x: 504, rot: 360 }, { en: 0, dura: 0.5, curva: 'lineal' }).va({ y: 900 }, { en: 0, dura: 0.24, curva: 'sale' }).va({ y: 2230 }, { en: 0.24, dura: 0.3, curva: 'entra' });
  e.sonido('golpe', { en: 0.5 }).sacude({ en: 0.5, fuerza: 18 });
  c.siente('resignado', { en: 0.7 }).va({ y: 1870 }, { en: 0.85, dura: 0.3, curva: 'rebote' });
  c.dice('Y me *tiran*.', { en: 1.15, pausa: 0.2 });
});

/* 3. Catarata: once gustos en tres segundos. Cambia todo menos ella. */
h.escena('escalada', { entra: 'barrido', cola: 0 }, (e) => {
  e.decorado('rayos', { color: '#d9336f' });
  const c = e.pone(cuchara, { x: 504, y: 2020, escala: 1.4, siente: 'enojado' });
  c.dice('Hoy una señora probó *once* gustos.', { pausa: 0.3, queda: 0.3 });
  const caras = ['ilusionado', 'contento', 'neutral', 'sorprendido', 'nervioso', 'nervioso', 'asustado', 'asustado', 'llorando', 'llorando', 'dormido'];
  for (let i = 0; i < 11; i++) {
    const en = e.ahora, d = i === 10 ? 0.75 : 0.21; // el ultimo se queda: es el que hay que leer
    e.svg(`<rect x="-700" y="-300" width="2500" height="2700" fill="${GUSTOS[i]}"/>`, { capa: 1 + i }).aparece('nada', { en });
    c.siente(caras[i], { en, dura: 0 }).pon({ rot: i % 2 ? 8 : -8, y: 2130 - (i % 2) * 24 }, { en });
    e.cartel([3, 7, 10].includes(i) ? `${i + 1}` : `*${i + 1}*`, // en blanco donde el fondo es del color del resaltado
      { estilo: 'titulo', ...(i === 10 && { color: '#b3214f' }), y: 560, letra: 430, alto: 560, dura: d, entra: 'nada', sale: 'nada', sonido: false });
    e.particulas('gotas', { x: 504, y: 1130, dura: 0.3, cantidad: 7, colores: ['#fff6e6', GUSTOS[(i + 3) % 11]] });
    e.sonido(i % 2 ? 'lamida' : 'splat', { en, volumen: 0.45, tono: 0.9 + i * 0.05 });
  }
});

/* 4. A oscuras y sin musica: la cuenta le cae encima. */
h.escena('once', {}, (e) => {
  e.fondo('#7a45d8');
  const c = e.pone(cuchara, { x: 504, y: 2130, escala: 1.4, siente: 'neutral' });
  e.silencio();
  e.apaga({ en: 0, foco: c, redondo: true, cuanto: 0.94 });
  e.luego(0.5);
  c.dice('*Once.*', { siente: 'aburrido', pausa: 0.2, queda: 0.4 });
  c.dice('¿Sabés qué pidió?', { siente: 'enojado', pausa: 0 });
  e.luego(0.3); // el silencio entero, hasta el remate, dura menos de un segundo
});

/* 5. Muy cerca otra vez, sin gritar: el remate es una palabra. */
h.escena('remate', {}, (e) => {
  e.fondo('#ffdf4d');
  const c = e.pone(cuchara, { x: 504, y: 2720, escala: 2.35, siente: 'neutral', mira: 'frente' });
  c.dice('*Vainilla.*', { en: 0.15, siente: 'resignado', pausa: 0, queda: 0.6 }); // con mas queda un segundo entero mudo, y en un celular parece una falla
});

/* 6. Pregunta ella, desde el tacho, y se escribe sola una respuesta: contestar es copiar. */
h.escena('cierre', { entra: 'corte', musica: 'picara' }, (e) => { // despues de un silencio hay que volver a pedir musica
  e.fondo('#ffdf4d');
  const c = e.pone(cuchara, { x: 504, y: 1870, escala: 1.2, siente: 'picaro', capa: 20, sombra: false });
  e.svg(TACHO, { x: 504, y: 1230, capa: 30 });
  e.letrero(); // el nombre del negocio, si hay kit de marca
  c.dice('¿Y vos, *cuántos* probás?', { queda: 0.3, lugar: 'arriba' });
  c.mira('arriba');
  const en = e.ahora + 0.25; // cuando el globo ya se fue: una cosa para leer por vez
  e.comentario('Ocho. Perdón.', { en, y: 604, paso: 0.055, espera: false });
  c.siente('sorprendido', { en: en + 1.5 }).mira('frente', { en: en + 1.5 });
});
