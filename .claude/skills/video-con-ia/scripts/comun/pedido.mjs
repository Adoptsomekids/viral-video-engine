// pedido.mjs: arma cada pedido con las fichas del plan. Se copian tal cual, letra por letra: por eso el personaje, el lugar y la luz son los mismos en todas las tomas.
import { basename, extname } from 'node:path';
import { slug } from './ayudas.mjs';
import { VISTAS, conIA, habla, paraAdjuntar } from './tomas.mjs';

const punto = (t) => { const x = String(t || '').trim(); return x && !/[.!?]["”]?$/.test(x) ? x + '.' : x; };
const mayus = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);
const renglones = (l) => l.filter(Boolean).join('\n');

/* las fichas, tal cual, con su rotulo adelante */
const fichas = (t) => [...t.personajes.map((x) => `Character: ${punto(x.texto)}`), t.producto?.texto && `Object: ${punto(t.producto.texto)}`, t.lugar?.texto && `Place: ${punto(t.lugar.texto)}`, t.luz && `Light and look: ${punto(t.luz)}`];
/* la imagen del lugar vacio vale la pena cuando dos tomas o mas pasan ahi */
const pasanAhi = (p, t) => p.tomas.filter((x) => x.tipo === 'GENERAR' && x.lugar?.nombre === t.lugar.nombre);
export const lugarRepetido = (p, t) => !!t.lugar && pasanAhi(p, t).length > 1;
/* Las vistas de un personaje que se adjuntan. Con dos en cuadro mas el lugar se pasa el tope de algunas herramientas: ahi van la primera (de frente) y la ultima (de cuerpo entero). */
function vistas(p, t, x) {
  const otras = (t.producto?.archivos.length || 0) + (lugarRepetido(p, t) ? t.lugar.archivos.length : 0), entran = Math.floor(((p.datos?.imagenes || 99) - otras) / t.personajes.length), l = x.archivos;
  return l.length > entran && entran > 1 ? [l[0], ...l.slice(1 - entran)] : l;
}

/* que imagenes se adjuntan: para el primer cuadro, las fichas; para el video, solo el primer cuadro, que ya trae todo adentro */
export const paraElCuadro = (p, t) => [...t.personajes.flatMap((x) => vistas(p, t, x)), ...(t.producto?.archivos || []), ...(lugarRepetido(p, t) ? t.lugar.archivos : [])];
export const paraElVideo = (p, t) => (t.foto ? [t.foto, t.fotoFinal].filter(Boolean).map((f) => paraAdjuntar(p.carpeta, f)) : paraElCuadro(p, t));

/* cual de las tres vistas es: la que dice el nombre del archivo o, si no dice ninguna, la de su lugar en la lista */
export const vistaDe = (f, i) => { const k = VISTAS.findIndex(([v]) => slug(basename(f, extname(f))).endsWith(v)); return k < 0 ? i : k; };
export function pedidoVista(ficha, i) {
  const [, , pose] = VISTAS[vistaDe(ficha.archivos[i], i)] || VISTAS[2];
  return renglones([i ? `Same character as in the attached image: keep the face, the body, the colors and the clothes exactly as they are.` : 'Reference picture of one single character.', `Character: ${punto(ficha.texto)}`, `${pose}.`, 'Plain light gray background, soft even light. Nobody else, no other objects, no text, no logos.']);
}
export const pedidoLugar = (t) => renglones(['Reference picture of an empty place: nobody in it.', ...fichas({ personajes: [], lugar: t.lugar, luz: t.luz }), 'Vertical 9:16 frame, eye level. No text, no signs, no logos.']);

/* de quien es cada imagen adjunta, en el orden en que se adjuntan */
function quienEsQuien(p, t) {
  const grupos = [...t.personajes.map((x) => [vistas(p, t, x).length, `${x.nombre}: keep the same face, body, colors and clothes.`]), [t.producto?.archivos.length, 'the object: keep its shape, colors and texture.'],
    /* la imagen del lugar se hizo con la luz de la primera toma que pasa ahi: si esta tiene otra, manda la de la ficha */
    lugarRepetido(p, t) ? [t.lugar.archivos.length, `the place: keep the same place${pasanAhi(p, t)[0].luz === t.luz ? ' and the same light' : ', but with the light described below'}.`] : [0]].filter(([n]) => n);
  return grupos.map(([n, que], i) => `${grupos.length === 1 ? 'The' : i === 0 ? 'The first' : i === grupos.length - 1 ? 'The last' : 'The next'} ${n > 1 ? `${n} attached images show` : 'attached image shows'} ${que}`);
}
export function pedidoCuadro(p, t) {
  const primero = t.pasos[0]?.texto;
  return renglones(['One vertical 9:16 still image.', ...quienEsQuien(p, t), ...fichas(t), t.plano && `Framing: ${punto(t.plano)}`, t.cuadro ? `Moment: ${punto(t.cuadro)}` : primero && `Moment: the instant just before this happens: ${punto(primero)}`, 'No text, no signs, no logos.']);
}
/* la imagen del final, cuando la toma tiene que terminar en algo exacto: sale de la primera, con un solo cambio */
export const pedidoFinal = (t) => renglones(['One vertical 9:16 still image.', 'The attached image shows the start of the shot: keep the same framing, place, shapes, faces, colors and clothes.', t.pasos.length && `Moment: the instant when this is already finished: ${punto(t.pasos.at(-1).texto)}`, 'No text, no signs, no logos.']);
export function pedidoVideo(p, t) {
  if (t.crudo.pedido) return String(t.crudo.pedido).trim(); // escrito a mano: revisar controla que traiga las fichas iguales
  const quien = t.personajes[0]?.nombre || 'the person', dice = habla(t), voz = dice && t.dice.voz ? `, ${t.dice.voz.trim().replace(/[.,]$/, '')}` : '';
  return renglones([
    t.foto && t.fotoFinal ? `Use the first attached ${t.tipo === 'ANIMAR' ? 'photo' : 'image'} as the opening frame and the second one as the last frame.${t.tipo === 'ANIMAR' ? ' They are real photos: keep the shapes, the colors, the textures and the light exactly as they are, with no change of style.' : ''}` : t.tipo === 'ANIMAR' ? 'Use the attached photo as the opening frame. It is a real photo: keep the shapes, the colors, the textures and the light exactly as they are, with no change of style.' : t.foto ? 'Use the attached image as the opening frame. Keep everything in it exactly as it is: shapes, faces, colors, clothes and light.' : null, ...(t.foto ? [] : quienEsQuien(p, t)),
    'Single continuous shot, no cuts.', ...fichas(t), ...t.pasos.map((x) => mayus(x.de == null ? `${x.de === undefined && t.pasos.length === 1 ? 'Action: ' : ''}${punto(x.texto)}` : `${x.de}-${x.a}s: ${punto(x.texto)}`)),
    `Camera: ${punto([t.plano, t.camara || 'locked-off camera, no movement'].filter(Boolean).join(', '))}`,
    `Audio: ${dice ? `${quien} speaks in Argentine Spanish${voz}: "${t.dice.texto.trim()}" ` : ''}${mayus(punto(t.sonido || 'quiet natural ambience'))} ${dice ? 'No music.' : 'No dialogue, no music.'}`, 'No subtitles, no on-screen text, no logos.',
  ]);
}

/* de la mas dificil a la mas facil: si esa no sale, se cambia el plan antes de pagar el resto */
const dificil = (t) => (habla(t) ? 4 : 0) + (t.personajes.length ? 2 : 0) + (t.personajes.length > 1 ? 2 : 0) + (/\b(hands?|fingers?)\b/i.test(t.pasos.map((x) => x.texto).join(' ')) ? 2 : 0) + t.pasos.length + (t.crudo.probar ? 3 : 0) + (t.n === 1 ? 0.5 : 0);
export function enOrden(p) { const l = p.tomas.filter(conIA), d = [...l].sort((a, b) => dificil(b) - dificil(a) || a.n - b.n)[0]; return d ? [d, ...l.filter((t) => t !== d)] : []; }
/* las imagenes que hay que hacer una sola vez: personajes y lugares de las tomas generadas, y el principio (y a veces el final) de cada una */
export function deUnaVez(p) {
  const g = p.tomas.filter((t) => t.tipo === 'GENERAR'), P = new Map(), L = new Map();
  for (const t of g) { for (const x of t.personajes) if (!x.falta) P.set(x.nombre, x); if (t.lugar && !t.lugar.falta && lugarRepetido(p, t) && !L.has(t.lugar.nombre)) L.set(t.lugar.nombre, t); }
  return { personajes: [...P.values()], lugares: [...L.values()], cuadros: g.filter((t) => t.foto && !t.crudo.foto), finales: g.filter((t) => t.foto && t.fotoFinal) };
}
