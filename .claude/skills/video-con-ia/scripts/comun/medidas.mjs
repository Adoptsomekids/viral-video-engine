// medidas.mjs: lo que se puede medir de una toma sin mirarla: bandas negras, partes quietas, cortes, sonido y color. Todo sale de leer el video una sola vez.
import { aSdr, ffmpeg, medir } from './ffmpeg.mjs';

/* Cada toma se achica a 90x160, seis veces por segundo. Despues se junta de a 3x3: el grano de la imagen se promedia y queda lo que de verdad cambia. */
const W = 90, H = 160, CPS = 6, B = 3, BW = W / B, BH = Math.floor(H / B);
const partir = (datos) => { const n = W * H * 3, r = []; for (let i = 0; i + n <= datos.length; i += n) r.push(datos.subarray(i, i + n)); return r; };
function bloques(px) {
  const r = new Float32Array(BW * BH * 3); for (let y = 0; y < BH * B; y++) for (let x = 0; x < W; x++) { const o = (Math.floor(y / B) * BW + Math.floor(x / B)) * 3, i = (y * W + x) * 3; for (let k = 0; k < 3; k++) r[o + k] += px[i + k] / (B * B); } return r;
}
const luz = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

/* ---------- color ---------- */
/* de pantalla a Lab: ahi la distancia entre dos colores se parece a lo que nota el ojo */
function aLab(r, g, b) {
  const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), h = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), [R, G, B] = [f(r), f(g), f(b)];
  const x = h((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), y = h(0.2126 * R + 0.7152 * G + 0.0722 * B), z = h((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/* La firma de un cuadro: el color medio y cuanto hay de cada color, sin contar las bandas. El promedio solo no alcanza: un violeta que vira a marron y un amarillo que vira a verde se compensan y da casi igual. */
const PASO = 12, N = 14;
function firma(b, c, m) {
  const lab = [0, 0, 0], hay = new Float64Array(N * N), [x0, x1, y0, y1] = c?.bandas ? [Math.ceil((c.x / m.ancho) * BW), Math.floor(((c.x + c.w) / m.ancho) * BW), Math.ceil((c.y / m.alto) * BH), Math.floor(((c.y + c.h) / m.alto) * BH)] : [0, BW, 0, BH], n = (x1 - x0) * (y1 - y0);
  for (let j = y0; j < y1; j++) for (let k = x0; k < x1; k++) {
    const i = (j * BW + k) * 3, l = aLab(b[i], b[i + 1], b[i + 2]); l.forEach((v, q) => (lab[q] += v / n)); const [x, y] = [l[1], l[2]].map((v) => Math.min(N - 1.001, Math.max(0, v / PASO + N / 2 - 0.5))), X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y;
    hay[Y * N + X] += ((1 - fx) * (1 - fy)) / n; hay[Y * N + X + 1] += (fx * (1 - fy)) / n; hay[(Y + 1) * N + X] += ((1 - fx) * fy) / n; hay[(Y + 1) * N + X + 1] += (fx * fy) / n;
  }
  return { lab, hay };
}
const juntar = (l) => ({ lab: [0, 1, 2].map((i) => l.reduce((s, x) => s + x.lab[i], 0) / l.length), hay: l[0].hay.map((_, i) => l.reduce((s, x) => s + x.hay[i], 0) / l.length) });
const enComun = (a, b) => a.hay.reduce((s, v, i) => s + Math.min(v, b.hay[i]), 0);
/* cambio de color entre dos firmas? comun: que parte de los colores tienen que compartir (0 a 1); lejos: cuanto puede correrse el promedio */
export const cambio = (a, b, comun, lejos) => enComun(a, b) < comun || Math.hypot(...a.lab.map((v, i) => v - b.lab[i])) > lejos;
/* en palabras: como quedo b al lado de a */
export function comoCambia(a, b) {
  const [l, r, y] = b.lab.map((v, i) => v - a.lab[i]), m = Math.max(Math.abs(r), Math.abs(y)); if (Math.abs(l) > 8 && Math.abs(l) >= m) return l > 0 ? 'más clara' : 'más oscura';
  if (enComun(a, b) < 0.5 || m < 3) return 'con otros colores'; return Math.abs(r) > Math.abs(y) ? (r > 0 ? 'más rojiza' : 'más verdosa') : y > 0 ? 'más amarilla' : 'más azulada';
}

/* ---------- bandas negras ---------- */
/* Las de verdad son iguales de los dos lados, no tienen nada adentro y terminan de golpe. El cielo negro de una toma de noche no cumple las tres. */
function hayBandas(cuadros) {
  const fil = new Float64Array(H), col = new Float64Array(W); // lo mas claro que llega a ser cada renglon y cada columna
  for (const px of cuadros) { const f = new Float64Array(H), c = new Float64Array(W); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 3, v = luz(px[i], px[i + 1], px[i + 2]); f[y] += v / W; c[x] += v / H; } f.forEach((v, i) => (fil[i] = Math.max(fil[i], v))); c.forEach((v, i) => (col[i] = Math.max(col[i], v))); }
  const par = (l) => { const negras = (d) => { let n = 0; while (n < l.length && d(n) < 4) n++; return n; }, de = (i) => l[i], al = (i) => l[l.length - 1 - i], a = negras(de), b = negras(al), corta = (f, n) => f(n - 2) < 1.5 && f(n + 1) - f(n - 2) > 3; return a > 1 && b > 1 && a + b < l.length && Math.abs(a - b) <= 2 && corta(de, a) && corta(al, b); };
  return { arriba: par(fil), costados: par(col) };
}
/* donde hay imagen de verdad: { x, y, w, h, bandas } en pixeles del archivo. bandas: que parte del cuadro es negro (0 si no hay) */
async function contenido(archivo, m, cuadros) {
  const todo = { x: 0, y: 0, w: m.ancho, h: m.alto, bandas: 0 }, hay = hayBandas(cuadros); if (!hay.arriba && !hay.costados) return todo;
  const l = [...(await ffmpeg(['-i', archivo, '-an', '-vf', 'cropdetect=limit=19:round=2:reset=0', '-f', 'null', '-'])).texto.matchAll(/crop=(-?\d+):(-?\d+):(-?\d+):(-?\d+)/g)].pop(); if (!l) return todo;
  const [cw, ch, cx, cy] = l.slice(1).map(Number), [x, w] = hay.costados ? [cx, cw] : [0, m.ancho], [y, h] = hay.arriba ? [cy, ch] : [0, m.alto]; return w < m.ancho * 0.15 || h < m.alto * 0.15 ? todo : { x, y, w, h, bandas: 1 - (w * h) / (m.ancho * m.alto) };
}
const achicada = (m) => `fps=${CPS}:start_time=0,scale=${W}:${H}:flags=area:in_color_matrix=${m.hdr ? 'bt709' : m.matriz},${aSdr(m)}format=rgb24`;
export async function bandas(archivo, m) { return contenido(archivo, m, partir((await ffmpeg(['-i', archivo, '-an', '-vf', achicada(m), '-f', 'rawvideo', 'pipe:1'])).datos)); }
/* cuanto hay que acercarse y a donde para que las bandas queden afuera. Son el "zoom" y el "encuadre" de editar-clips */
export function sinBandas(c, m) {
  if (!c.bandas) return { zoom: 1, encuadre: null }; const bw = Math.min(m.ancho, (m.alto * 9) / 16), bh = (bw * 16) / 9, z = Math.max(1, bw / (c.w - 2), bh / (c.h - 2));
  return { zoom: Math.min(4, Math.ceil(z * 100) / 100), encuadre: [Math.round(((c.x + c.w / 2) / m.ancho) * 100), Math.round(((c.y + c.h / 2) / m.alto) * 100)] };
}

/* ---------- partes quietas y negras ---------- */
/* Se mira la zona que mas cambia y no el promedio: en una buena toma puede moverse una sola gota. Se compara contra el primer cuadro del tramo, asi un movimiento lento tambien cuenta.
   Los topes (3 de luz, 8 de color) estan justo arriba de lo que tiembla una foto fija con grano. */
function distinto(a, b) { for (let i = 0; i < a.length; i += 3) { const r = a[i] - b[i], g = a[i + 1] - b[i + 1], z = a[i + 2] - b[i + 2]; if (Math.max(Math.abs(r), Math.abs(g), Math.abs(z)) > 8 || Math.abs(luz(r, g, z)) > 3) return true; } return false; }
function quietos(b) { const r = []; let k = 0; for (let i = 1; i <= b.length; i++) if (i === b.length || distinto(b[k], b[i])) { if (i - k >= 8) r.push([k / CPS, i / CPS]); k = i; } return r; }
const oscuro = (b) => { for (let i = 0; i < b.length; i += 3) if (luz(b[i], b[i + 1], b[i + 2]) >= 14) return false; return true; };
function negros(b) { const r = []; let k = -1; for (let i = 0; i <= b.length; i++) { const es = i < b.length && oscuro(b[i]); if (es && k < 0) k = i; if (!es && k >= 0) { if (i - k > 1) r.push([k / CPS, i / CPS]); k = -1; } } return r; }

/* ---------- cortes ---------- */
/* Un corte es un salto de un solo cuadro. Si los de al lado tambien cambian mucho es movimiento, un destello o un fundido.
   Dos planos del mismo lugar saltan poco (0,13): esos cuentan solo si alrededor esta todo quieto. Una sacudida de camara salta igual, pero sigue moviendose. */
function saltos(texto, m) {
  const l = [...texto.matchAll(/pts_time:([\d.]+)[^\n]*\n[^\n]*scene_score=([\d.]+)/g)].map((x) => [+x[1], +x[2]]), cerca = 4.5 / (m.fps || 25);
  return l.filter(([t, v], i) => { if (v < 0.1 || t <= 0.1) return false; const calma = v * (v < 0.18 ? 0.15 : 0.5); for (const paso of [-1, 1]) for (let k = i + paso; l[k] && Math.abs(l[k][0] - t) < cerca; k += paso) if (l[k][1] > calma) return false; return true; }).map(([t]) => t);
}

/* ---------- todo junto ---------- */
/* lo medido, pero solo entre dos segundos: del pedazo que no se usa no hace falta avisar nada */
export function entre(d, a, b) {
  const corta = (l, min) => l.map(([x, y]) => [Math.max(x, a), Math.min(y, b)]).filter(([x, y]) => y - x >= min), f = d.firmas.filter((_, i) => i / CPS >= a - 0.01 && i / CPS <= b), l = f.length ? f : d.firmas.slice(-1);
  return { ...d, desde: a, hasta: b, quieta: corta(d.quieta, 1.3), negro: corta(d.negro, 0.3), cortes: d.cortes.filter((t) => t > a + 0.05 && t < b - 0.05), color: juntar(l), empieza: juntar(l.slice(0, 3)), termina: juntar(l.slice(-3)) };
}
export async function mirarToma(archivo) {
  const m = await medir(archivo), roto = { archivo, m, roto: true }; if (!m.tieneVideo || !m.dura) return roto; let r;
  try {
    r = await ffmpeg(['-i', archivo, '-filter_complex', `[0:v:0]split[a][b];[a]scale=270:-2:flags=area,select='gt(scene\\,0.02)',metadata=print:key=lavfi.scene_score[c];[b]${achicada(m)}[d]`,
      '-map', '[c]', '-f', 'null', '-', ...(m.tieneAudio ? ['-map', '0:a:0', '-af', 'volumedetect', '-f', 'null', '-'] : []), '-map', '[d]', '-f', 'rawvideo', 'pipe:1']);
  } catch { return roto; }
  const cuadros = partir(r.datos); if (!cuadros.length) return roto; const c = await contenido(archivo, m, cuadros), b = cuadros.map(bloques);
  return entre({ archivo, m, contenido: c, quieta: quietos(b), negro: negros(b), cortes: saltos(r.texto, m), volumen: m.tieneAudio ? Number(/mean_volume: (-?[\d.]+) dB/.exec(r.texto)?.[1] ?? -91) : null, firmas: b.map((x) => firma(x, c, m)) }, 0, m.dura);
}
/* Los celulares guardan la foto acostada y anotan que hay que girarla: ffmpeg la gira al abrirla, y la medida que vale es la de despues. */
export async function mirarImagen(archivo) {
  const m = await medir(archivo); if (!m.tieneVideo) return { archivo, m, roto: true };
  try {
    const { datos, texto } = await ffmpeg(['-i', archivo, '-frames:v', '1', '-vf', `showinfo,scale=${W}:${H}:flags=area,format=rgb24`, '-f', 'rawvideo', 'pipe:1']), s = / s:(\d+)x(\d+) /.exec(texto); if (s) [m.ancho, m.alto] = [+s[1], +s[2]];
    return { archivo, m, color: firma(bloques(partir(datos)[0])) };
  } catch { return { archivo, m, roto: true }; }
}

/* Una voz grabada con el celular: entre que segundos habla y cuantos dB le faltan para quedar pareja con las demas. null si no se oye nada */
export async function mirarVoz(archivo) {
  const m = await medir(archivo); if (!m.tieneAudio) return null;
  const oir = async (f) => (await ffmpeg(['-i', archivo, '-vn', '-af', f, '-f', 'null', '-'])).texto, t = await oir('volumedetect,ebur128'), pico = Number(/max_volume: (-?[\d.]+) dB/.exec(t)?.[1] ?? -91), fuerza = Number(/I:\s+(-?[\d.]+) LUFS/.exec(t.split('Summary').pop())?.[1] ?? -70); if (pico < -45) return null;
  const s = await oir(`silencedetect=n=${(pico - 28).toFixed(1)}dB:d=0.2`), l = [...s.matchAll(/silence_start: (-?[\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map((x) => [+x[1], +x[2]]), r = [...s.matchAll(/time=(\d+):(\d+):([\d.]+)/g)].pop(), dura = m.dura || (r ? +r[1] * 3600 + +r[2] * 60 + +r[3] : 0);
  let desde = l[0]?.[0] <= 0.05 ? Math.max(0, l[0][1] - 0.08) : 0, hasta = l.length && l.at(-1)[1] >= dura - 0.1 ? Math.min(dura, l.at(-1)[0] + 0.15) : dura; if (hasta - desde < 0.3) [desde, hasta] = [0, dura]; // no se separa la voz del ruido: va entera
  return { desde: +desde.toFixed(2), hasta: +hasta.toFixed(2), sube: Math.min(25, Math.max(-15, -16 - fuerza)) };
}
