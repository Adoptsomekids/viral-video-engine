/* "El de siempre": sketch de vitrina con varios personajes (35 s).
   Verdad de fondo: todos vimos a alguien probar ocho gustos y pedir el de siempre.
   Punto de vista: los gustos, que cada noche esperan que los elijan. La boina se ve desde el principio y paga al final. */
const h = historia({ titulo: '{{TITULO}}', paleta: 'neon', semilla: 12, portada: { escena: 'derrota', en: 1.65, titulo: 'El de *siempre*', y: 424 } });

const samba = h.personaje('Sambayón', { cuerpo: 'batea', color: '#f0c45a', accesorios: ['bigoteBlanco', 'boina'], voz: 'abuelo' });
const pista = h.personaje('Pistacho', { cuerpo: 'batea', color: '#b4bf72', textura: 'nueces', color2: '#7d8a3c', accesorios: ['monio'], voz: 'galan' });
const limon = h.personaje('Limón', { cuerpo: 'batea', color: '#f6f1b4', voz: 'ansiosa' });
const menta = h.personaje('Menta', { cuerpo: 'batea', color: '#9ed8c2', textura: 'granizado', accesorios: ['pestanias'], voz: 'aguda' });
const ddl = h.personaje('Dulce de leche', { cuerpo: 'batea', color: '#c4783a', textura: 'vetas', rotulo: 'D. de leche', accesorios: ['lentesSol'], brazos: true, voz: 'galan' });
const cliente = h.personaje('Cliente', { cuerpo: 'persona', piel: '#e0a67c', pelo: 'corto', colorPelo: '#3b241a', barba: true, ropa: '#4f8f86', voz: 'grave' });
const nena = h.personaje('Nena', { cuerpo: 'persona', piel: '#c98a5c', pelo: 'flequillo', colorPelo: '#2d1b14', ropa: '#e4572e', accesorios: ['flor'], voz: 'nene' });
const sambaCono = h.personaje('Sambayón', { cuerpo: 'cucurucho', color: '#f0c45a', accesorios: ['bigoteBlanco', 'boina'], voz: 'abuelo' });

const CUCHARITA = `<g stroke="var(--tinta)" stroke-width="9" stroke-linejoin="round"><path d="M-13,-900H13L11,-120H-11Z" fill="#ff8fb8"/>
  <path d="M0,-134C46,-134 56,-78 52,-30C48,24 26,44 0,44C-26,44 -48,24 -52,-30C-56,-78 -46,-134 0,-134Z" fill="#ff8fb8"/></g>
  <path d="M-24,-88C-32,-60 -30,-20 -18,4" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".7"/>`;
const lugar = { momento: 'noche', gustos: ['dulce de leche', 'sambayón', 'pistacho', 'menta granizada', 'limón'], pizarra: 'GUSTOS' };

/* 1. Gancho: algo baja del cielo y ellos tiemblan. */
h.escena('gancho', { musica: 'suspenso' }, (e) => {
  e.decorado('vitrina', lugar);
  e.cerca('cucuruchos'); // conos fuera de foco pegados a la camara: dan profundidad y se van solos cuando se acerca
  const p = e.pone(pista, { x: 130, y: 1500, siente: 'asustado', mira: 'arribaDerecha' });
  const s = e.pone(samba, { x: 545, y: 1500, siente: 'ilusionado', mira: 'arriba' });
  const l = e.pone(limon, { x: 960, y: 1500, siente: 'nervioso', mira: 'arribaIzquierda' });
  const c = e.svg(CUCHARITA, { x: 545, y: 440, capa: 40 });
  c.va({ y: 790 }, { en: 0, dura: 3, curva: 'lineal' }).suma('rot', (t) => Math.sin(t * 1.7) * 4);
  e.camara.pon({ zoom: 1.12, y: 1020 }, { en: 0 }).va({ zoom: 1.42, y: 1190 }, { en: 0, dura: 3.2, curva: 'lineal' });
  [p, l].forEach((x) => x.tiembla({ en: 0.2, dura: 2.6, fuerza: 5 }));
  e.cartel('Domingo, *21:40*', { estilo: 'placa', y: 800, dura: 1.1, entra: 'nada', sonido: false });
  s.dice('Ahí viene la *cucharita*.', { susurra: true });
});

/* 2. Pruebas: tres completas y tres relampago. */
h.escena('pruebas', { musica: 'picara' }, (e) => {
  e.decorado('vitrina', lugar);
  const fila = [e.pone(pista, { x: 540, y: 1500 }), e.pone(limon, { x: 1040, y: 1500 }), e.pone(menta, { x: 1540, y: 1500 }), e.pone(samba, { x: 40, y: 1500 })];
  const cli = e.pone(cliente, { x: 390, y: 1130, capa: 12, mira: 'abajo', siente: 'pensativo', pose: 'pensando' });
  const cu = e.svg(CUCHARITA, { x: 540, y: -200, capa: 40 });
  // mientras prueba, atras se le junta la cola: es el chiste que se entiende sin leer
  const cola = e.cola(5, { espaldas: false, nenes: false, de: [0, 1205], a: [0, 1205], grande: 0.8, chico: 0.8, capa: 10, brillo: 0.86, siente: 'aburrido' });
  const LUGAR = [250, -330, 385, -430, 130]; // a que distancia del centro se para cada uno
  const esperan = (n, x, en, cara) => cola.forEach((c, i) => { c.pon({ x: i < n ? x + LUGAR[i] : -4000 }, { en }); if (cara) c.siente(cara, { en, dura: 0 }); });
  esperan(0, 0, 0);
  const prueba = (g, n, frase, rapida) => {
    const x = g.valor('x'), en = e.ahora;
    e.camara.pon({ x, y: 1010, zoom: rapida ? 1.42 : 1.28 }, { en });
    cli.pon({ x: x - 150 }, { en });
    e.cartel(`Prueba n.º *${n}*`, { estilo: 'placa', dura: rapida ? 0.5 : 1.7, espera: false, rapido: rapida, entra: rapida ? 'nada' : 'golpe', sonido: rapida ? 'click' : 'pop' });
    cu.pon({ x: x + 90, y: rapida ? 1120 : 700 }, { en });
    if (rapida) { g.siente('sorprendido', { en, dura: 0 }); cu.va({ y: 700 }, { en: en + 0.08, dura: 0.3 }); e.sonido('lamida', { en, volumen: 0.6 }); e.luego(0.5); return; }
    cu.va({ y: 1130 }, { en, dura: 0.26, curva: 'sale' }).va({ y: 600 }, { en: en + 0.34, dura: 0.3 });
    e.sonido('splat', { en: en + 0.2, volumen: 0.6 });
    g.siente('ilusionado', { en: en + 0.1 }).salta({ en: en + 0.3, alto: 40, sonido: false });
    g.dice(frase, { en: en + 0.34, pausa: 0.2, queda: 0.05 });
    cli.dice('No.', { siente: 'aburrido', pausa: 0.1, dura: 0.42, queda: 0, lugar: 'derecha' });
    g.siente('triste', { en: '-0.35' });
  };
  prueba(fila[0], 1, '¡Me eligió!');
  prueba(fila[1], 2, '¡Es mi *noche*!');
  esperan(1, 1540, e.ahora); prueba(fila[2], 4, 'x', true); esperan(2, 540, e.ahora); prueba(fila[0], 5, 'x', true); esperan(4, 1040, e.ahora, 'resignado'); prueba(fila[1], 7, 'x', true);
  // la octava es la de Sambayon: aca se frena todo
  const s = fila[3], en = e.ahora;
  e.silencio();
  e.ambiente('freezer', { en, volumen: 0.22 }); // sin musica se oye la heladera: es una pausa, no una falla
  e.camara.pon({ x: 40, y: 1010, zoom: 1.28 }, { en }).va({ zoom: 1.5, y: 1060 }, { en, dura: 2.6, curva: 'lineal' });
  cli.pon({ x: -60 }, { en }).siente('pensativo', { en });
  esperan(5, 40, en, 'enojado');
  cu.pon({ x: 130, y: 700 }, { en }).va({ y: 1130 }, { en, dura: 0.4, curva: 'sale' }).va({ y: 560 }, { en: en + 0.55, dura: 0.4 });
  e.cartel('Prueba n.º *8*', { estilo: 'placa', dura: 1.15, espera: false, entra: 'golpe' });
  s.siente('ilusionado', { en: en + 0.3 }).mira('arriba', { en });
  e.sonido('latido', { en: en + 0.5 }).sonido('latido', { en: en + 1.3 });
  e.luego(1.25);
  cli.dice('Mmm...', { dura: 1.1, lugar: [400, 900], letra: 84 });
});

/* 3. La decision. */
h.escena('decision', {}, (e) => {
  e.decorado('vitrina', lugar);
  e.cerca('cucuruchos');
  const s = e.pone(samba, { x: 100, y: 1500, siente: 'ilusionado', mira: 'arriba' });
  const d = e.pone(ddl, { x: 540, y: 1500, siente: 'neutral' });
  const p = e.pone(pista, { x: 990, y: 1500, siente: 'ilusionado', mira: 'arriba' });
  const cli = e.pone(cliente, { x: 540, y: 1230, capa: 12, mira: 'abajo', siente: 'contento' });
  const cola = e.cola(5, { espaldas: false, nenes: false, de: [110, 1205], a: [970, 1205], grande: 0.8, chico: 0.8, capa: 10, brillo: 0.86, siente: 'enojado' });
  e.camara.pon({ y: 1000, zoom: 1.12 }, { en: 0 });
  e.sonido('redoble', { volumen: 0.8 });
  cli.dice('Dame...', { pausa: 0.55 });
  cli.dice('...*dulce de leche*.', { siente: 'feliz', pausa: 0 });
  e.sonido('chan', { en: '-0.5' }).sacude({ en: '-0.2', fuerza: 16 });
  [s, p, ...cola].forEach((x) => x.siente('sorprendido', { en: '-0.3' }));
  e.luego(0.45);
  e.corteA(d, { zoom: 1.75, dy: 190 }); [cli, ...cola].forEach((x) => x.seVa('nada')); // en el primer plano estorban
  d.pose('encogidos').siente('picaro');
  d.dice('Perdón, *muchachos*.', { lugar: 'arriba' });
  e.luego(0.2);
});

/* 4. El golpe bajo. */
h.escena('derrota', { musica: 'nostalgia' }, (e) => {
  e.decorado('vitrina', lugar);
  const s = e.pone(samba, { x: 540, y: 1500, siente: 'triste', mira: 'abajo' });
  e.pone(pista, { x: 90, y: 1500, siente: 'resignado', mira: 'abajo' });
  e.pone(limon, { x: 990, y: 1500, siente: 'llorando' });
  e.camara.pon({ y: 1230, zoom: 1.45 }, { en: 0 }).va({ zoom: 1.8, y: 1300 }, { en: 0, dura: 3.6, curva: 'lineal' });
  s.derrite(0.5, { en: 0.2, dura: 2.6 }).suspira({ en: 0.2 });
  e.luego(0.9);
  s.dice('Y eso que estrené *boina*.');
  e.luego(0.3);
});

/* 5. El giro: alguien que no llega al vidrio. */
h.escena('giro', { musica: 'tierna' }, (e) => {
  e.decorado('vitrina', lugar);
  const s = e.pone(samba, { x: 380, y: 1500, siente: 'triste', mira: 'abajo' });
  s.derrite(0.5, { en: 0, dura: 0 });
  const n = e.pone(nena, { x: 720, y: 1720, escala: 0.92, capa: 12, siente: 'ilusionado', mira: 'abajoIzquierda' });
  e.camara.pon({ y: 1090, zoom: 1.28 }, { en: 0 });
  n.va({ y: 1290 }, { en: 0.25, dura: 0.45, curva: 'rebote' }); // primero asoman los ojos
  e.sonido('pop', { en: 0.3 });
  e.luego(0.8);
  n.va({ y: 1200 }, { dura: 0.25, curva: 'rebote' }); // y para hablar se estira: se le tiene que ver la boca
  n.dice('¿Y ese *amarillito*?', { en: '+0.2', lugar: 'arriba' });
  s.siente('sorprendido').derrite(0, { dura: 0.4 });
  s.mira('izquierda', { en: '+0.25' }).mira('derecha', { en: '+0.6' }).mira(n, { en: '+0.95' });
  e.luego(1);
  s.dice('¿*Yo*?', { dura: 0.9 });
});

/* 6. Remate y placa. */
h.escena('remate', { entra: 'derrite', colorTransicion: '#f0c45a' }, (e) => {
  e.decorado('fachada', { momento: 'noche' }); // el cartel toma el nombre del kit de marca; sin kit, pasale rotulo: 'El nombre'
  const n = e.pone(nena, { x: 330, y: 1945, escala: 1.45, siente: 'feliz', mira: 'derecha' });
  const s = e.pone(sambaCono, { x: 770, y: 1640, escala: 1.25, siente: 'nervioso', mira: 'izquierda', capa: 22 });
  e.luego(0.35);
  e.camara.va({ zoom: 1.34, y: 1200 }, { en: 0.7, dura: 1.2 }); // primero el lugar entero; para la charla, las caras
  s.va({ x: '-=60', rot: -9 }, { dura: 0.22 }).va({ x: '+=60', rot: 0 }, { en: '+0.35', dura: 0.3 });
  e.sonido('lamida', { en: '+0.1' });
  s.siente('asustado', { en: '+0.05' });
  n.siente('pensativo', { en: '+0.4' });
  e.luego(1);
  n.dice('Tiene gusto a mi *abuelo*.', { siente: 'enamorado', pausa: 0.3 });
  s.siente('llorando').mira('frente');
  e.particulas('corazones', { x: 760, y: 1060, dura: 2.6, cantidad: 16 });
  s.dice('Nunca me dijeron algo *tan lindo*.', { indicacion: 'llorando de emocion' });
  e.luego(0.35);
});
/* 7. Pregunta el, en la puerta del local y todavia emocionado. Una placa aparte se siente como el aviso que viene despues. */
h.escena('cierre', { entra: 'corte' }, (e) => {
  e.decorado('fachada', { momento: 'noche' });
  e.camara.pon({ y: 1070 });
  const s = e.pone(sambaCono, { x: 504, y: 1850, escala: 1.24, siente: 'contento', capa: 22 });
  s.dice('¿Qué gusto *no pide nadie*?', { queda: 0.4, lugar: 'arriba' });
  s.mira('arriba');
  const en = e.ahora + 0.25; // cuando el globo ya se fue: una cosa para leer por vez
  e.comentario('Menta granizada', { en, y: 940, paso: 0.05, espera: false });
  s.siente('feliz', { en: en + 1.4 }).mira('frente', { en: en + 1.4 }).salta({ en: en + 1.4, alto: 40 });
});
