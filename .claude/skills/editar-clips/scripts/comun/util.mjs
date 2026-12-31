// util.mjs: lo que usan todos los comandos de esta skill: opciones, lectura tolerante de archivos y textos para la consola.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';

const VIDEO = /\.(mp4|mov|m4v|webm|mkv|avi|3gp|mts)$/i;
export const AUDIO = /\.(ogg|opus|m4a|mp3|wav|aac|amr|flac)$/i, FOTO = /\.(jpe?g|png|webp|heic|heif)$/i;

/* con: opciones que llevan un valor; las otras que nombra el uso son de si o no. Una que no conoce frena: ignorar "--borador" seria hacer la version completa
   sin avisar. Los sueltos quedan en op._ */
export function opciones(argv, con = [], uso = '') {
  const op = { _: [] }, sabe = new Set([...con, ...[...uso.matchAll(/--([a-z-]+)/g)].map((x) => x[1])]);
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { op._.push(argv[i]); continue; }
    const [k, v] = argv[i].slice(2).split(/=(.*)/s); if (!sabe.has(k)) throw new Error(`No conozco la opcion --${ascii(k)}.\n${uso}`);
    if (con.includes(k)) { op[k] = v ?? argv[++i]; if (op[k] === undefined || (v === undefined && op[k].startsWith('--'))) throw new Error(`A --${k} le falta el valor.\n${uso}`); } else op[k] = true;
  }
  return op;
}
/* El numero de una opcion, o lo que vale si no se puso. Con coma o con punto. */
export function numero(op, k, def, min, max) {
  if (op[k] === undefined) return def; const x = Number(String(op[k]).replace(',', '.')); if (!(x >= min && x <= max)) throw new Error(`--${k} ${op[k]} no sirve: va un numero de ${num(min, min % 1 ? 2 : 0)} a ${num(max, max % 1 ? 2 : 0)}, en segundos.`); return x;
}
/* Los .txt de Windows vienen en cualquier codificacion: con marca, en UTF-16 (PowerShell) o en la vieja de Windows. */
export function leerTexto(ruta) {
  if (!existsSync(ruta)) throw new Error(`No encuentro "${ruta}".`);
  const b = readFileSync(ruta);
  if (b[0] === 0xff && b[1] === 0xfe) return b.subarray(2).toString('utf16le');
  if (b.length > 3 && b[1] === 0 && b[3] === 0) return b.toString('utf16le');
  const t = b.toString('utf8').replace(/^\uFEFF/, ''); return t.includes('\uFFFD') ? new TextDecoder('windows-1252').decode(b) : t;
}
export function leerJson(ruta) {
  const t = leerTexto(ruta); if (!t.trim()) throw new Error(`"${basename(ruta)}" esta vacio.`);
  try { return JSON.parse(t); } catch (e) {
    const p = Number(/position (\d+)/.exec(e.message)?.[1]), L = t.split('\n'); let i = Number.isFinite(p) ? t.slice(0, p).split('\n').length - 1 : L.length - 1; while (i > 0 && !L[i]?.trim()) i--;
    throw new Error(`"${basename(ruta)}" tiene un error de escritura cerca del renglon ${i + 1}: ${ascii(L[i].trim().slice(0, 70))}  Suele ser una coma de mas o de menos, o una comilla sin cerrar.`);
  }
}
export const slug = (s) => basename(String(s)).replace(/\.[a-z0-9]{2,5}$/i, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'video';
/* la consola de Windows rompe las tildes: lo que se imprime va sin ellas. Los nombres de archivo no: tienen que servir para copiar. */
export const ascii = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x20-\x7e\n]/g, '');
export const num = (x, d = 1) => Number(x).toFixed(d).replace('.', ',');
export const corto = (s, n = 46) => { const t = ascii(s).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 3).trimEnd() + '...' : t; };
/* Rutas con barra comun y relativas al trabajo: el mismo archivo sirve en cualquier sistema. */
export const ruta = (desde, a) => { const r = relative(desde, a); return (r && !isAbsolute(r) && !r.startsWith('..\\..\\..') && !r.startsWith('../../..') ? r : a).replace(/\\/g, '/'); };
export const mostrar = (f) => resolve(f).replace(/\\/g, '/');

/* Lo que pidieron: archivos sueltos o carpetas (sin entrar en las de adentro). Una imagen que se llama logo es de la marca, no del video. */
export function materialDe(lista) {
  const r = { videos: [], fotos: [], audios: [] }, vistos = new Set();
  for (const x of lista) {
    const p = resolve(x); if (!existsSync(p)) throw new Error(`No encuentro "${x}". Si el nombre tiene espacios, ponelo entre comillas.`); if (/\.(txt|json|srt|pdf|docx?|xlsx?|zip|rar|html?|m[jd]s?)$/i.test(p)) throw new Error(`"${x}" no es un video, una foto ni un audio.`);
    const hay = statSync(p).isDirectory() ? readdirSync(p).filter((f) => !f.startsWith('.') && !(FOTO.test(f) && /logo/i.test(f))).sort((a, b) => a.localeCompare(b, 'es', { numeric: true })).map((f) => join(p, f)).filter((f) => VIDEO.test(f) || FOTO.test(f) || AUDIO.test(f)) : [p];
    for (const f of hay) { if (vistos.has(f)) continue; vistos.add(f); (AUDIO.test(f) ? r.audios : FOTO.test(f) ? r.fotos : r.videos).push(f); }
  }
  if (!vistos.size) throw new Error(`No hay videos, fotos ni audios en ${lista.map((x) => `"${x}"`).join(', ')}. Fijate si estan en otra carpeta: no entro en las de adentro.`);
  return r;
}
/* Nombre corto y unico para los archivos de cada video: dos "video.mp4" de carpetas distintas no se pisan. */
export function nombres(videos) {
  const usados = new Map(), r = new Map();
  for (const v of videos) { const s = slug(v), n = usados.get(s) || 0; usados.set(s, n + 1); r.set(v, n ? `${s}-${n + 1}` : s); }
  return r;
}
/* Como nombrar cada archivo en la consola: el nombre solo o, si hay dos iguales, con su carpeta adelante. */
export function apodos(archivos) {
  const n = new Map(); for (const f of new Set(archivos)) n.set(basename(f), (n.get(basename(f)) || 0) + 1); return (f) => (n.get(basename(f)) > 1 ? `${basename(dirname(f))}/${basename(f)}` : basename(f));
}
/* Palabras ya anotadas: Map de video a { palabras, tomas, archivo }. Se buscan por el video que dice cada archivo, no por su nombre. */
export function palabrasDe(base, archivos) {
  const d = join(base, 'salida/palabras'), lista = archivos || (existsSync(d) ? readdirSync(d).filter((x) => /^[^.].*\.json$/.test(x)).map((x) => join(d, x)) : []), r = new Map();
  for (const f of lista) { const j = leerJson(f) || {}, v = j.video && [resolve(dirname(f), '../..', j.video), resolve(base, j.video)].find((x) => existsSync(x)); if (Array.isArray(j.palabras) && v && (!r.has(v) || basename(f, '.json') === slug(j.video))) r.set(v, { ...j, archivo: f }); }
  return r;
}
/* Corre tareas de a pocas: la PC sigue respondiendo. */
export async function deAPocos(lista, cuantos, hacer) {
  const r = []; let i = 0; await Promise.all(Array.from({ length: Math.min(cuantos, lista.length) }, async () => { while (i < lista.length) { const k = i++; r[k] = await hacer(lista[k], k); } })); return r;
}
/* Envuelve cada comando: los errores explican que hacer y no muestran la traza. Si al terminar algo queda abierto (un Chrome que no se cierra), no espera mas de 3 s. */
export async function comando(hacer) {
  try { process.exitCode = (await hacer()) || 0; } catch (e) { console.error('ERROR ' + e.message); if (process.env.TRAZA) console.error(e.stack); process.exitCode = 1; }
  setTimeout(() => process.exit(), 3000).unref();
}
