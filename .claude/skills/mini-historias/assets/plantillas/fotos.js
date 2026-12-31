/* "Una más": tus fotos de verdad con personajes dibujados encima (27 s).
   Verdad de fondo: todos le sacamos fotos a la comida hasta que se enfría, o se derrite.
   Punto de vista: el helado, que posa feliz hasta que entiende que nadie se lo va a comer.
   Planos: visor del celular (vemos lo que está sacando), general, visor cada vez más cerca, primer plano, y lo que quedó.
   La foto real del producto es el giro: recién ahí se ve lo rico que era. */

/* Copiá tus fotos a la carpeta fotos/ y poné acá los nombres. Con null se usa un dibujo de muestra. */
const LOCAL = null;     // 'fotos/local.jpg': el local, vertical, sin gente que se reconozca (o con su permiso)
const PRODUCTO = null;  // 'fotos/producto.jpg': el producto servido, como saldría en un posteo

const h = historia({ titulo: '{{TITULO}}', paleta: 'bosque', semilla: 9, portada: { escena: 'basta', en: 1.1, titulo: 'Una *más* y como', y: 430, alto: 290 } });
const vaso = h.personaje('Vasito', { cuerpo: 'vasito', color: '#ef7f95', textura: 'frutas', brazos: true, voz: 'diva' });
const celu = h.personaje('Celular', { cuerpo: 'celular', color: '#8c9fd6', brazos: true, voz: 'seca' });

/* La mesa de afuera: sin foto del local se dibuja el cielo y la sombrilla. La cucharita limpia se ve desde el principio y paga al final. */
const AFUERA = `<rect x="-600" y="-200" width="2300" height="2300" fill="#bfe5ee"/><g fill="#8fcfa8"><circle cx="-60" cy="1500" r="230"/><circle cx="250" cy="1560" r="200"/><circle cx="860" cy="1540" r="240"/><circle cx="1120" cy="1480" r="210"/></g><g fill="#fff" opacity=".85"><ellipse cx="190" cy="560" rx="120" ry="34"/><ellipse cx="250" cy="530" rx="70" ry="34"/><ellipse cx="850" cy="720" rx="130" ry="34"/><ellipse cx="800" cy="692" rx="66" ry="32"/></g>`;
const SOMBRILLA = `<rect x="526" y="200" width="28" height="1330" fill="#fffaf0" stroke="var(--tinta)" stroke-width="9"/><path d="M-80,-60H1160V210Q1100,300 1037,210Q975,300 912,210Q850,300 788,210Q725,300 663,210Q600,300 540,210Q478,300 416,210Q353,300 291,210Q229,300 167,210Q104,300 42,210Q-20,300 -80,210Z" fill="var(--papel)" stroke="var(--tinta)" stroke-width="10" stroke-linejoin="round"/><g fill="var(--acento)"><path d="M42,-60H167V210Q104,296 42,210Z"/><path d="M291,-60H416V210Q353,296 291,210Z"/><path d="M540,-60H663V210Q600,296 540,210Z"/><path d="M788,-60H912V210Q850,296 788,210Z"/><path d="M1037,-60H1160V210Q1100,296 1037,210Z"/></g>`;
const MESA = `<rect x="-1200" y="0" width="2400" height="700" fill="var(--papel)" stroke="var(--tinta)" stroke-width="10"/><rect x="-1200" y="0" width="2400" height="40" fill="var(--tinta)" opacity=".12"/>`;
const CUCHARITA = `<g stroke="var(--tinta)" stroke-width="8" stroke-linejoin="round" fill="var(--acento-2)"><path d="M-160,-11L70,-9V9L-160,11Q-174,0 -160,-11Z"/><path d="M62,0C62,-34 100,-42 140,-38C176,-34 190,-16 190,0C190,16 176,34 140,38C100,42 62,34 62,0Z"/></g>`;
const lugar = (e) => {
  if (LOCAL) e.foto(LOCAL, { encuadre: '50% 50%' }); else { e.svg(AFUERA, { capa: 1 }); e.svg(SOMBRILLA, { capa: 3 }); }
  e.svg(MESA, { x: 540, y: 1500, capa: 15 });
  return e.svg(CUCHARITA, { x: 560, y: 1660, rot: -7, capa: 26 });
};
/* un disparo: destello blanco, clic y cartelito con el numero de foto */
const camara = (e) => {
  const luz = e.svg('<rect x="-700" y="-1100" width="1400" height="2200" fill="#fff"/>', { x: 540, y: 960, capa: 90, fija: true }), tiros = [];
  e.cuadro((t) => { luz.el.style.opacity = Math.max(0, ...tiros.map((x) => (t < x ? 0 : 0.85 * Math.exp(-(t - x) * 9)))); });
  return (n, en, dura = 1) => { tiros.push(en); e.sonido('camara', { en }); e.cartel(`Foto *${n}*`, { estilo: 'placa', y: 370, en, dura, espera: false, rapido: true, entra: 'nada', sonido: false }); };
};
/* el visor: vemos lo que ve el celular. El cuadrito amarillo busca la cara */
const ESQUINAS = 'M84,560V440H204M804,440H924V560M84,1430V1550H204M804,1550H924V1430', ENFOQUE = 'M-190,-110V-190H-110M110,-190H190V-110M-190,110V190H-110M110,190H190V110M-26,0H26M0,-26V26';
const visor = (e, x = 504, y = 1000) => {
  const trazo = (d, color) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="var(--tinta)" stroke-width="20" opacity=".55"/><path d="${d}" stroke="${color}" stroke-width="9"/></g>`;
  const a = e.svg(trazo(ESQUINAS, '#fff'), { capa: 60, fija: true }), b = e.svg(trazo(ENFOQUE, '#ffe14d'), { x, y, capa: 60, fija: true });
  b.pon({ escala: 1.5 }).va({ escala: 1 }, { en: 0, dura: 0.3, curva: 'rebote' });
  return { enfoca: (en) => b.late({ en, fuerza: 0.16, dura: 0.22 }), cierra: () => { a.seVa('nada'); b.seVa('nada'); } };
};

/* 1. Gancho: se ve por el visor. Ya le estan sacando fotos, y le encanta. */
h.escena('gancho', { musica: 'picara' }, (e) => {
  const cucharita = lugar(e);
  const v = e.pone(vaso, { x: 300, y: 1530, escala: 1.5, siente: 'orgulloso', pose: 'jarra', mira: 'frente', capa: 25 }), c = e.pone(celu, { x: 790, y: 1540, escala: 1.15, siente: 'neutral', mira: v, capa: 25 });
  const foto = camara(e), mira = visor(e);
  e.camara.pon({ x: 320, y: 1000, zoom: 1.6 });
  c.pon({ x: 1300 }, { en: 0 }); cucharita.pon({ x: 1500 }, { en: 0 }); // mientras se ve por el visor, solo esta el modelo
  foto(1, 0.15, 1.7); mira.enfoca(0.15);
  v.dice('¿Mi *mejor* perfil? Todos.', { en: 0.3, siente: 'orgulloso' });
  foto(2, e.ahora + 0.05, 0.6); mira.enfoca(e.ahora + 0.05); v.pose('victoria');
  e.luego(0.6);
  mira.cierra(); c.pon({ x: 790 }); cucharita.pon({ x: 560 }); e.aleja({ dura: 0 });
  c.dice('Otra, por las *dudas*.', { pausa: 0.1 });
});

/* 2. La sesion: tres poses al toque, cada vez mas cerca, y empieza a transpirar. */
h.escena('sesion', {}, (e) => {
  const cucharita = lugar(e);
  const v = e.pone(vaso, { x: 300, y: 1530, escala: 1.5, siente: 'contento', pose: 'saluda', capa: 25 }), c = e.pone(celu, { x: 1300, y: 1540, escala: 1.15, siente: 'neutral', mira: v, capa: 25 });
  const foto = camara(e), mira = visor(e);
  [['saluda', 'contento', 1.4, 0], ['arriba', 'feliz', 1.8, -5], ['pensando', 'picaro', 2.3, 5]].forEach(([p, s, zoom, rot], i) => {
    const t = 0.1 + i * 0.55; e.camara.pon({ x: 320, y: 1090, zoom, rot }, { en: t });
    foto(5 + i, t, 0.5); mira.enfoca(t); v.pose(p, { en: t, dura: 0.1 }); v.siente(s, { en: t, dura: 0 }); v.late({ en: t, fuerza: 0.06, dura: 0.2 });
  });
  e.luego(1.75);
  mira.cierra(); e.camara.pon({ x: 320, y: 1050, zoom: 1.9, rot: 0 });
  v.derrite(0.3, { dura: 1.2 }).pose('caidos').siente('nervioso');
  v.dice('¿Ya está? Me *transpira* la salsa.', { mira: 'derecha', pausa: 0.1 });
  c.pon({ x: 790 }); e.corteA(c, { zoom: 1.9, dy: 120 }); v.seVa('nada'); cucharita.seVa('nada'); // que no asomen por el borde del plano corto
  c.dice('Ahora con luz de *ventana*.', { siente: 'pensativo', mira: 'arribaIzquierda', pausa: 0.1 });
});

/* 3. No da mas. */
h.escena('basta', { musica: 'suspenso' }, (e) => {
  lugar(e);
  const v = e.pone(vaso, { x: 380, y: 1530, escala: 1.7, siente: 'asustado', capa: 25 }), c = e.pone(celu, { x: 850, y: 1540, escala: 1.15, siente: 'neutral', mira: v, capa: 24 });
  const foto = camara(e);
  v.derrite(0.3, { en: 0, dura: 0 }).derrite(0.65, { en: 0.1, dura: 2.6 });
  c.pon({ x: 1500 }, { en: 0 }); // primero el solo, cada vez mas cerca
  e.camara.pon({ x: 400, y: 1050, zoom: 1.45 }).va({ y: 1085, zoom: 1.75 }, { en: 0, dura: 2.6, curva: 'lineal' });
  foto(13, 0.1, 0.45);
  v.dice('Soy un *helado*, no un florero.', { en: 0.6, siente: 'enojado', mira: c });
  e.silencio(); c.pon({ x: 850 });
  e.corteA(c, { zoom: 2.2, dy: 120 });
  c.dice('*Una* más.', { siente: 'neutral', pausa: 0.35, queda: 0.4 });
});

/* 4. El giro: la foto quedo perfecta. */
h.escena('posteo', { musica: 'alegre', entra: 'destello' }, (e) => {
  e.decorado('rayos');
  e.sonido('camara', { en: 0 });
  e.svg('<rect x="-372" y="-520" width="744" height="1010" rx="44" fill="var(--papel)" stroke="var(--tinta)" stroke-width="12"/>', { x: 504, y: 800, capa: 20 }).late({ en: 0.1, fuerza: 0.05, dura: 0.3 });
  if (PRODUCTO) e.foto(PRODUCTO, { x: 504, y: 710, ancho: 680, alto: 760, radio: 22, capa: 21 });
  else { e.svg('<rect x="-340" y="-380" width="680" height="760" rx="22" fill="#7fc6b0"/>', { x: 504, y: 710, capa: 21 }); e.pone(vaso, { x: 504, y: 1060, escala: 1.6, siente: 'orgulloso', pose: 'jarra', capa: 22 }); }
  e.svg('<g transform="scale(2.6)"><path d="M0,14C-22,-2 -26,-20 -13,-24C-6,-26 -1,-21 0,-16C1,-21 6,-26 13,-24C26,-20 22,-2 0,14Z" fill="#e0344b" stroke="var(--tinta)" stroke-width="4"/></g>', { x: 250, y: 1196, capa: 23 }).late({ en: 0.5, fuerza: 0.3, dura: 0.3 }).late({ en: 1, fuerza: 0.3, dura: 0.3 }).late({ en: 1.5, fuerza: 0.3, dura: 0.3 });
  e.particulas('corazones', { x: 250, y: 1160, dura: 2.4, cantidad: 18 });
  e.sonido('brillo', { en: 0.35 });
  e.cartel('*Divino* saliste.', { estilo: 'mano', x: 590, y: 1190, letra: 72, color: '#3a1d14', en: 0.5, dura: 2, espera: false, sonido: 'mensaje' });
  e.luego(2.5);
});

/* 5. Remate: lo que quedo del modelo, y la cucharita limpia. */
h.escena('remate', { musica: 'nostalgia' }, (e) => {
  const cuchara = lugar(e), v = e.pone(vaso, { x: 504, y: 1535, escala: 1.75, escalaX: 1.12, escalaY: 0.74, siente: 'resignado', mira: 'frente', capa: 25 });
  v.derrite(1, { en: 0, dura: 0 });
  e.camara.pon({ x: 520, y: 1330, zoom: 1.5 }).va({ zoom: 1.75 }, { en: 0, dura: 4, curva: 'lineal' });
  e.sonido('gota', { en: 0.2 });
  e.luego(0.5);
  v.dice('Un montón de *me gusta*.', { siente: 'resignado' });
  cuchara.late({ en: '+0.1', fuerza: 0.18, dura: 0.3 }); e.sonido('brillo', { en: '+0.1', volumen: 0.6 });
  v.dice('*Cero* cucharadas.', { siente: 'triste', mira: 'abajoDerecha', pausa: 0.35 });
});
/* 6. Pregunta el, derretido y en su mesa: una placa aparte se siente como el aviso que viene despues. */
h.escena('cierre', { entra: 'corte' }, (e) => {
  lugar(e); e.letrero(); // el nombre del negocio, si hay kit de marca
  const v = e.pone(vaso, { x: 504, y: 1535, escala: 1.75, escalaX: 1.12, escalaY: 0.74, siente: 'picaro', pose: 'jarra', capa: 25 });
  v.derrite(1, { en: 0, dura: 0 });
  v.dice('¿Cuántas fotos le *sacás*?', { queda: 0.4, lugar: 'arriba' });
  v.mira('arriba');
  const en = e.ahora + 0.25; // cuando el globo ya se fue: una cosa para leer por vez
  e.comentario('Cinco, mínimo', { en, y: 760, paso: 0.055, espera: false });
  v.siente('resignado', { en: en + 1.6 }).mira('frente', { en: en + 1.6 });
});
