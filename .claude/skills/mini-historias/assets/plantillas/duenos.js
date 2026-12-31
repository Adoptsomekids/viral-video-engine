/* "Un montón": historia para duenos de un comercio (29 s). El dolor se ve, no se explica, y no hay promesas ni numeros inventados.
   Verdad de fondo: cerrar un domingo sin saber cuanto se vendio.
   Planos: general, ella de cerca, la hoja entera, la mancha de muy cerca, por encima de su hombro, y el local a oscuras con el cuaderno
   adelante y ella chiquita en la puerta. El remate repite la primera respuesta, que ahora quiere decir otra cosa, y lo dice cuando ya no lo oye nadie. */
const h = historia({ titulo: '{{TITULO}}', paleta: 'retro', semilla: 9, portada: { escena: 'mancha', en: 0.3, titulo: 'Un *montón*', y: 430, alto: 190 } });

const duena = h.personaje('Dueña', { cuerpo: 'persona', piel: '#d9a07a', pelo: 'rodete', colorPelo: '#4a2c20', ropa: '#4f8f86', delantal: 'helado', voz: 'media', cara: 1.12 });
const cuaderno = h.personaje('Cuaderno', { cuerpo: 'cuaderno', color: '#b8452f', accesorios: ['lentes'], brazos: true, voz: 'abuelo' });
const celu = h.personaje('Celular', { cuerpo: 'celular', color: '#bfe6c8', rotulo: '+17', brazos: true, voz: 'ansiosa' });
const local = { momento: 'noche', caja: false, pizarra: 'HOY', lineas: ['calor: 34°', 'fila: hasta', 'la esquina'] };
/* lo unico anotado en todo el dia: un 3 y una mancha de dulce de leche que tapa el resto */
const ANOTADO = `<g transform="rotate(-5)"><text x="-250" y="52" font-family="var(--fuente-mano)" font-size="210" fill="#2c4a9a">3</text><path d="M-108,-20C-120,-92 -24,-104 26,-82C92,-112 204,-92 214,-22C262,18 214,86 134,70C82,104 6,92 -22,58C-86,70 -128,32 -108,-20Z" fill="#a4622a" stroke="var(--tinta)" stroke-width="8"/><path d="M-58,-34C-40,-62 0,-66 30,-52" fill="none" stroke="#e3a765" stroke-width="13" stroke-linecap="round"/><circle cx="262" cy="70" r="20" fill="#a4622a" stroke="var(--tinta)" stroke-width="7"/><circle cx="-150" cy="92" r="13" fill="#a4622a" stroke="var(--tinta)" stroke-width="6"/></g>`;

/* pone el cuaderno parado en x, y con lo anotado encima de la hoja; quieto, para que la tinta no se despegue */
const libreta = (e, { x, y, escala: k, capa = 20, ...o }) => {
  const c = e.pone(cuaderno, { x, y, escala: k, capa, quieto: true, ...o });
  e.svg(ANOTADO, { x: x + 11 * k, y: y - 341 * k, escala: 0.426 * k, capa: capa + 1 });
  return c;
};

/* 1. General, y corte al orgullo del cuaderno. */
h.escena('gancho', { musica: 'suspenso' }, (e) => {
  e.decorado('mostrador', local);
  e.cerca('vasos'); // vasos fuera de foco pegados a la camara: dan profundidad al plano general
  const d = e.pone(duena, { x: 560, y: 1290, capa: 12, siente: 'contento', mira: 'abajoIzquierda' });
  const c = e.pone(cuaderno, { x: 270, y: 1240, escala: 0.92, siente: 'orgulloso', mira: 'arribaDerecha', pose: 'jarra' });
  e.camara.va({ zoom: 1.14, y: 960 }, { en: 0, dura: 2.6, curva: 'lineal' });
  e.cartel('Domingo, *23:52*', { estilo: 'placa', lugar: 'arriba', dura: 1.2, entra: 'nada', sonido: false });
  d.dice('¿Cuánto vendimos hoy?', { pausa: 0.1 });
  e.corteA(c, { zoom: 1.75, dy: 210 });
  c.dice('Un *montón*.', { siente: 'feliz', pose: 'abiertos', pausa: 0.1, queda: 0.4 });
});

/* 2. Plano y contraplano: ella de cerca, la hoja entera, ella mas cerca. */
h.escena('cuanto', { musica: 'picara' }, (e) => {
  e.decorado('mostrador', local);
  const d = e.pone(duena, { x: 540, y: 1290, capa: 12, siente: 'pensativo', mira: 'abajoIzquierda' });
  e.camara.pon({ x: 540, y: 930, zoom: 1.6 });
  d.dice('¿Cuánto *es* un montón?', { pausa: 0.1 });
});
h.escena('tres', {}, (e) => {
  e.fondo('#6d2a1e');
  libreta(e, { x: 530, y: 1750, escala: 2.7, siente: 'contento', mira: 'arriba' }).dice('Acá dice *tres*.', { pausa: 0.1 });
});
h.escena('que', {}, (e) => {
  e.decorado('mostrador', local);
  const d = e.pone(duena, { x: 540, y: 1290, capa: 12, siente: 'sorprendido', mira: 'abajoIzquierda' });
  e.camara.pon({ x: 540, y: 930, zoom: 2 });
  d.dice('¿Tres *qué*?', { pausa: 0.1 });
});

/* 3. El detalle: la mancha llena la pantalla y el asoma los ojos por abajo. */
h.escena('mancha', {}, (e) => {
  e.fondo('#6d2a1e');
  const c = libreta(e, { x: 470, y: 2560, escala: 4.4, siente: 'nervioso', mira: 'arriba' });
  c.mira('frente', { en: 0.45 });
  c.dice('Hay una *mancha*.', { en: 0.5, susurra: true, siente: 'resignado', queda: 0.4, lugar: [504, 520] });
});

/* 4. Por encima del hombro de ella, que se sento del lado de los clientes: el telefono le cae en la cara. */
h.escena('celular', { entra: 'barrido' }, (e) => {
  e.decorado('mostrador', local);
  const c = libreta(e, { x: 250, y: 1240, escala: 1.05, siente: 'celoso', mira: 'derecha' });
  const t = e.pone(celu, { x: 770, y: 1240, escala: 1.1, siente: 'nervioso', entra: 'cae' });
  const d = e.pone(duena, { x: 470, y: 2330, escala: 1.75, espaldas: true, capa: 45 });
  e.sonido('mensaje', { en: 0.3 }).sonido('mensaje', { en: 0.55 }).sonido('mensaje', { en: 0.75 });
  t.tiembla({ en: 0.3, dura: 0.7, fuerza: 8 });
  e.luego(0.8);
  t.dice('¡Preguntan si hay *pistacho*!', { siente: 'asustado', pose: 'arriba', pausa: 0 });
  t.mira(c);
  e.luego(0.45);
  e.corteA(c, { zoom: 1.9, dy: 220 }); t.seVa('nada'); d.seVa('nada'); // en el plano corto, los demas asomarian por el borde
  c.siente('sorprendido').mira('frente');
  c.dice('*Había*.', { siente: 'resignado', pausa: 0.1, queda: 0.5 });
});

/* 5. El cuaderno adelante y ella chiquita, yendose. Pregunta desde la puerta, no le contestan, cierra. Recien a oscuras lo dice. */
h.escena('remate', { musica: 'nostalgia' }, (e) => {
  const s = e.decorado('salon', { momento: 'noche', puerta: 'abierta', ventana: false, rotulo: '', afiche: 'mañana|abrimos' });
  const d = e.pone(duena, { x: 880, y: 1640, escala: 0.98, piernas: true, siente: 'aburrido', mira: 'izquierda' });
  const c = libreta(e, { x: 330, y: 1960, escala: 1.75, capa: 60, siente: 'contento', mira: 'derecha' });
  e.apaga({ en: 0.45, salvo: [s.puerta, d] });
  d.suspira({ en: 0.6 });
  e.luego(1.1);
  d.dice('¿Y mañana cuánto hago?', { pausa: 0 });
  c.dice('Lo de siempre.', { siente: 'feliz' });
  e.corteA(d, { zoom: 1.9, dy: 170 }); // la pregunta que importa, en la cara de ella
  d.dice('¿Y cuánto es lo de siempre?', { siente: 'pensativo', pausa: 0.35 });
  e.silencio();
  e.camara.pon({ x: 540, y: 960, zoom: 1 });
  c.mira('frente').siente('nervioso');
  e.luego(0.8);
  d.seVa('nada', { en: '+0.12' });
  s.cierraPuerta();
  e.luego(0.6);
});
h.escena('oscuras', {}, (e) => {
  e.fondo('#1d0f14');
  const c = e.pone(cuaderno, { x: 504, y: 2140, escala: 2.7, silueta: true, siente: 'asustado', mira: 'frente' });
  c.dice('Un *montón*.', { en: 0.45, susurra: true, letra: 92, pausa: 0, queda: 0.7 });
});

/* Pregunta el cuaderno, en el mostrador, y la marca entra despues y arriba. */
h.escena('cierre', { entra: 'corte', musica: 'picara' }, (e) => { // despues de un silencio hay que volver a pedir musica
  e.decorado('mostrador', { momento: 'noche', caja: false, rotulo: '' });
  e.camara.pon({ y: 680 });
  const c = libreta(e, { x: 504, y: 1236, escala: 1.06, siente: 'picaro', mira: 'frente' });
  c.dice('¿Dónde lo anotás *vos*?', { queda: 2.2, espera: false, lugar: 'arriba' });
  // con kit de marca salen solos el logo y como pedir. Para que no parezca un aviso, la marca en chico: logo: false, nombre: '', dato: 'Tu marca, que es'
  e.firma({ en: 0.9, alto: 220, dura: 2.6 });
});
