// tomas.mjs: lee plan.json y lo deja listo para usar: fichas, pasos de cada accion, archivos que ya existen y datos de la herramienta.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AUDIO, HEIC, VIDEO, leerJson, num, slug } from './ayudas.mjs';
import { leerMarca } from './marca.mjs';

const DE_FABRICA = join(dirname(fileURLToPath(import.meta.url)), '../precios.json');
export const TIPOS = ['FILMAR', 'ANIMAR', 'GENERAR'];
/* las tres imagenes de un personaje: nombre del archivo, como se dice, y como se pide */
export const VISTAS = [['frente', 'de frente', 'Front view, head and shoulders, looking straight at the camera, neutral expression'], ['tres-cuartos', 'de tres cuartos', 'Three-quarter view, upper half of the body, neutral expression'], ['entero', 'de cuerpo entero', 'Full body view, still, in a natural resting pose, the whole figure inside the frame']];
export const lista = (x) => (x == null || x === '' ? [] : Array.isArray(x) ? x : [x]);
export const aSegundos = (x) => (typeof x === 'number' ? x : parseFloat(String(x ?? '').replace(',', '.')));

/* Vale el precios.json mas cercano al plan (o en las carpetas de arriba): asi se actualiza sin tocar la skill. Uno que no sea de esto se ignora. */
export function leerPrecios(desde) {
  for (let d = resolve(desde), i = 0; i < 5; i++, d = dirname(d)) {
    const f = join(d, 'precios.json'); if (existsSync(f) && /"herramientas"/.test(readFileSync(f, 'utf8'))) return { ...leerJson(f), archivo: f, propio: true };
  }
  return { ...leerJson(DE_FABRICA), archivo: DE_FABRICA, propio: false };
}

/* "0-2s: he looks up" o "[0-2s] he looks up". Un solo texto con varios tiempos adentro se separa. */
const TIEMPO = /^\[?(\d+(?:[.,]\d+)?)\s*s?\s*(?:-|–|to|a)\s*(\d+(?:[.,]\d+)?)\s*s\b\s*\]?\s*[:.]?\s*/i;
const OTRO = /(?=(?<![\d.,[])\[?\d+(?:[.,]\d+)?\s*s?\s*(?:-|–|to|a)\s*\d+(?:[.,]\d+)?\s*s\b)/i;
export function pasos(accion) {
  return lista(accion).flatMap((t) => String(t).split(OTRO)).map((t) => t.trim()).filter(Boolean).map((t) => {
    const m = TIEMPO.exec(t); return m ? { de: aSegundos(m[1]), a: aSegundos(m[2]), texto: t.slice(m[0].length).trim() } : { texto: t };
  });
}

/* La persona puede guardar en .png lo que el plan nombra .jpg: vale igual. null si no esta */
export function imagen(carpeta, archivo) {
  if (!archivo) return null; const f = resolve(carpeta, archivo); if (existsSync(f)) return f;
  const base = f.slice(0, f.length - extname(f).length); return ['.png', '.jpg', '.jpeg', '.webp'].map((e) => base + e).find((x) => existsSync(x)) || null;
}
/* la misma foto, sin convertir: null si no esta */
export function enHeic(carpeta, archivo) { const f = resolve(carpeta, archivo), d = dirname(f), n = (x) => basename(x, extname(x)).toLowerCase(); return existsSync(d) ? readdirSync(d).find((x) => HEIC.test(x) && n(x) === n(f)) || null : null; }
/* La copia en 9:16 que deja control.mjs de una foto con otra forma. Si esta al dia, es la que se adjunta. */
export const vertical = (carpeta, foto) => join(carpeta, 'salida', `${slug(basename(foto, extname(foto)))}-vertical.jpg`);
export function paraAdjuntar(carpeta, foto) { const f = imagen(carpeta, foto), v = f && vertical(carpeta, f); return v && existsSync(v) && statSync(v).mtimeMs >= statSync(f).mtimeMs ? `salida/${basename(v)}` : foto; }
/* Los videos de una toma: 02-camino-a.mp4, 02-camino-b.mp4... Alcanza con que el nombre empiece con el mismo numero. Las voces grabadas, igual, en voces/. */
export function intentos(carpeta, id, sub = 'tomas', tipo = VIDEO) {
  const d = join(carpeta, sub); if (!existsSync(d)) return [];
  const n = /^\d+/.exec(id)?.[0], s = slug(id), empieza = n && new RegExp(`^0*${Number(n)}(?!\\d)`);
  return readdirSync(d).filter((f) => tipo.test(f) && !f.startsWith('.')).filter((f) => { const x = slug(basename(f, extname(f))); return x === s || x.startsWith(s + '-') || empieza?.test(x); }).sort().map((f) => join(d, f));
}
const VOZ = { test: (f) => AUDIO.test(f) || VIDEO.test(f) }; // hay quien graba la voz filmando
/* "usar" tambien puede nombrar un archivo cualquiera: la ruta desde el plan, o el nombre adentro de tomas/ */
const suelto = (carpeta, u) => [resolve(carpeta, u), join(carpeta, 'tomas', u)].find((x) => VIDEO.test(x) && existsSync(x)) || null;
/* con que letra se nombra un intento: la que trae el archivo (02-camino-b.mp4) o, si no trae o esta repetida, la primera libre. "02-camino-a (1).mp4" es otro intento, no el a */
export function letraDe(t, f) {
  const s = slug(t.id), de = new Map(), ponele = (x, y) => { if (y && !de.has(y)) de.set(y, x); }, sin = (x) => ![...de.values()].includes(x);
  for (const x of t.intentos) { const n = slug(basename(x, extname(x))); if (n !== s) ponele(x, /-([a-z])$/.exec(n)?.[1]); }
  for (const x of t.intentos.filter(sin)) ponele(x, [...'abcdefghijklmnopqrstuvwxyz'].find((y) => !de.has(y)));
  return [...de].find(([, x]) => x === f)?.[0] || 'z';
}

export function leerPlan(archivo) {
  let f = resolve(archivo); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'plan.json');
  if (!existsSync(f)) throw new Error(`No encuentro "${archivo}". Para empezar uno: node plan.mjs nuevo ${archivo}`);
  const plan = leerJson(f), carpeta = dirname(f);
  if (!plan || typeof plan !== 'object' || !Array.isArray(plan.tomas) || !plan.tomas.length) throw new Error(`"${basename(f)}" no tiene "tomas": es una lista con una entrada por toma. Para ver un ejemplo completo: node plan.mjs nuevo otra-carpeta/plan.json`);
  const precios = leerPrecios(carpeta), herramienta = plan.herramienta || 'flow', datos = precios.herramientas[herramienta] || null, avisos = [];
  let marca = null; try { marca = leerMarca(carpeta); } catch (e) { avisos.push(e.message); }
  const cuenta = plan.cuenta || 'gratis', calidad = plan.calidad || (!datos || '720p' in datos.por_segundo ? '720p' : Object.keys(datos.por_segundo)[0]);
  const ficha = (grupo, nombre) => { const x = plan[grupo]?.[nombre]; return x == null ? { nombre, falta: true, texto: '' } : { nombre, ...(typeof x === 'string' ? { texto: x } : x) }; };
  const luces = plan.luz && typeof plan.luz === 'object' ? plan.luz : null, archivo1 = (x) => (typeof x === 'string' && x.trim() ? x.trim() : null), fotos = (x) => lista(x?.fotos).map(archivo1).filter(Boolean);
  const tomas = plan.tomas.map((t, i) => {
    t = t && typeof t === 'object' ? t : {}; const id = String(t.id ?? `${String(i + 1).padStart(2, '0')}-toma`), tipo = String(t.tipo || '').toUpperCase();
    const personajes = lista(t.personaje ?? t.personajes).map((n) => { const x = ficha('personajes', n); return { ...x, archivos: fotos(x).length ? fotos(x) : VISTAS.map(([v]) => `imagenes/${slug(n)}-${v}.png`) }; });
    const lugar = t.lugar ? ficha('lugares', t.lugar) : null; if (lugar) lugar.archivos = fotos(lugar).length ? fotos(lugar) : [`imagenes/lugar-${slug(t.lugar)}.png`];
    const producto = t.producto ? ficha('productos', t.producto) : null; if (producto) producto.archivos = fotos(producto);
    /* el primer cuadro: en ANIMAR es la foto propia; en GENERAR, la imagen fija que se aprueba antes de pagar el video */
    const foto = tipo === 'GENERAR' ? (t.foto === false ? null : archivo1(t.foto) || `imagenes/${slug(id)}.png`) : tipo === 'ANIMAR' ? archivo1(t.foto) || producto?.archivos[0] || null : null;
    const videos = intentos(carpeta, id), otro = t.usar ? suelto(carpeta, String(t.usar).trim()) : null; if (otro && !videos.includes(otro)) videos.push(otro);
    const dice = !t.dice ? null : typeof t.dice === 'string' ? { texto: t.dice } : { ...t.dice, texto: String(t.dice.texto ?? '') };
    if (dice?.grabada) dice.archivo = intentos(carpeta, id, 'voces', VOZ).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0] || null; // si la grabo dos veces, va la ultima
    return {
      crudo: t, n: i + 1, id, tipo, dura: aSegundos(t.dura), pasos: pasos(t.accion), que: String(t.que || ''), cuadro: String(t.cuadro || ''), plano: String(t.plano || ''), camara: String(t.camara || ''), sonido: String(t.sonido || ''), dice,
      personajes, lugar, producto, foto, fotoFinal: archivo1(t.foto_final),
      luz: tipo === 'ANIMAR' ? '' : luces ? (luces[t.luz ?? Object.keys(luces)[0]] ?? null) : String(plan.luz ?? ''), luzPropia: tipo === 'GENERAR' && t.luz != null && !luces ? String(t.luz) : null,
      intentos: videos,
    };
  });
  return { archivo: f, carpeta, plan, nombre: String(plan.nombre || basename(carpeta)), tomas, precios, herramienta, datos, cuenta, calidad, vueltas: Math.max(1, Math.round(aSegundos(plan.intentos) || 3)), marca, avisos };
}
/* como encontrar al negocio: el primer dato de contacto de su kit de marca, o nada */
export function contacto(marca) { const c = marca?.contacto || {}; return [c.pedidos, c.instagram, c.whatsapp, c.direccion].find((x) => typeof x === 'string' && x.trim())?.trim() || ''; }
/* de cuantos segundos acepta cada toma la herramienta, con esta cuenta */
export const limites = (p) => p.datos?.dura?.[p.cuenta] || p.datos?.dura?.paga || [3, 10];
export const conIA = (t) => t.tipo === 'GENERAR' || t.tipo === 'ANIMAR';
/* la voz la hace la herramienta. Con "grabada" la hace una persona con el celular, y a la herramienta no se le pide */
export const habla = (t) => !!t.dice && !t.dice.grabada;
export function faltaVoz(p, t) {
  if (!t.dice?.grabada || t.dice.archivo) return ''; const d = join(p.carpeta, 'voces'), suya = new Set(p.tomas.flatMap((x) => intentos(p.carpeta, x.id, 'voces', VOZ))), otras = existsSync(d) ? readdirSync(d).filter((f) => VOZ.test(f) && !suya.has(join(d, f))) : [];
  return otras.length ? `falta la voz grabada. En voces/ hay ${otras.slice(0, 3).map((f) => `"${f}"`).join(', ')}: a la que es, ponele adelante "${t.id}".` : `falta la voz grabada. Guardala en voces/ con el nombre ${t.id} (sirve una nota de voz de WhatsApp).`;
}
/* el video elegido de una toma: "usar" es la letra (b), el nombre del archivo o una ruta. Devuelve { archivo }, { falta } o { elegir } */
export function elegida(p, t) {
  const u = t.crudo.usar == null ? '' : String(t.crudo.usar).trim(), l = [...t.intentos].sort((a, b) => (letraDe(t, a) < letraDe(t, b) ? -1 : 1));
  if (!l.length && u.length < 2) return { falta: `no hay ningun video. Va como tomas/${t.id}${conIA(t) ? `-${u || 'a'}` : ''}.mp4` };
  if (!u) return l.length === 1 ? { archivo: l[0] } : { elegir: l };
  const f = suelto(p.carpeta, u) || l.find((x) => (u.length === 1 ? letraDe(t, x) === u.toLowerCase() : slug(basename(x, extname(x))) === slug(u))); if (f) return { archivo: f };
  return { falta: `"usar": "${u}" no esta. ${l.length ? `Los que hay: ${l.map((x) => letraDe(t, x)).join(', ')}` : 'Va el nombre del archivo si lo copiaste a tomas/, o la ruta desde la carpeta del plan'}` };
}
/* que tramo se usa: "desde" y "hasta" del plan; si no, sin las puntas, y de lo filmado de mas, el medio */
const PUNTA = 0.25; // las puntas de una toma generada suelen arrancar quietas o terminar deformadas
export function tramo(t, m) {
  const pide = (k) => (t.crudo[k] == null ? null : aSegundos(t.crudo[k])), a = pide('desde'), b = pide('hasta'), n2 = (x) => +x.toFixed(2);
  for (const [k, v] of [['desde', a], ['hasta', b]]) if (v != null && !(v >= 0)) throw new Error(`${t.id}: "${k}" tiene que ser un numero de segundos.`);
  let desde = a ?? Math.min(PUNTA, m.dura / 10), hasta = Math.min(b ?? m.dura - Math.min(PUNTA, m.dura / 10), m.dura);
  if (a == null && b == null && t.tipo === 'FILMAR' && t.dura > 0 && hasta - desde > t.dura + 0.3) { desde = (m.dura - t.dura) / 2; hasta = desde + t.dura; }
  if (hasta - desde < 0.5) throw new Error(`${t.id}: el tramo queda de ${num(Math.max(0, hasta - desde), 2)} s ("desde" ${num(desde, 2)}, "hasta" ${num(hasta, 2)}, y el video dura ${num(m.dura)}). Tiene que ser de medio segundo o mas.`);
  return { desde: n2(desde), hasta: n2(hasta) };
}
