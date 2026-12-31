// ayudas.mjs: lo que usan los tres comandos de esta skill: opciones, lectura tolerante de archivos y textos para la consola.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, relative, resolve } from 'node:path';

export const VIDEO = /\.(mp4|mov|m4v|webm|mkv|avi|3gp)$/i, IMAGEN = /\.(png|jpe?g|webp)$/i, HEIC = /\.hei[cf]$/i, AUDIO = /\.(ogg|opus|m4a|mp3|wav|aac|amr|flac)$/i;
export const EN_HEIC = 'es una foto HEIC de iPhone y aca no se abre. Pedila en JPG, o que la manden por WhatsApp.';

/* con: opciones que llevan un valor. si: las que se ponen o no. Una que no conoce es un error: ignorarla deja creer que se uso. Los sueltos quedan en op._ */
export function opciones(argv, con, si, uso) {
  const op = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) { op._.push(argv[i]); continue; }
    const [k, v] = argv[i].slice(2).split(/=(.*)/s);
    if (con.includes(k)) { op[k] = v ?? argv[++i]; if (op[k] === undefined || (v === undefined && op[k].startsWith('--'))) throw new Error(`A --${k} le falta el valor.\n${uso}`); } else if (si.includes(k)) op[k] = true; else throw new Error(`No existe la opcion --${k}.\n${uso}`);
  }
  return op;
}
export function leerJson(archivo) {
  if (!existsSync(archivo)) throw new Error(`No encuentro "${archivo}".`);
  const b = readFileSync(archivo); let t = b.toString(b[0] === 0xff && b[1] === 0xfe ? 'utf16le' : 'utf8').replace(/^\uFEFF/, ''); if (t.includes('\uFFFD')) t = b.toString('latin1'); // PowerShell 5.1 guarda con marca, en UTF-16 o en ANSI segun el comando
  if (!t.trim()) throw new Error(`"${basename(archivo)}" esta vacio.`);
  try { return JSON.parse(t); } catch (e) {
    const p = Number(/position (\d+)/.exec(e.message)?.[1]), L = t.split('\n'); let i = Number.isFinite(p) ? t.slice(0, p).split('\n').length - 1 : L.length - 1; while (i > 0 && !L[i]?.trim()) i--;
    throw new Error(`"${basename(archivo)}" tiene un error de escritura cerca del renglon ${i + 1}: ${ascii(L[i].trim().slice(0, 70))}  Suele ser una coma de mas o de menos, o una comilla sin cerrar.`);
  }
}
/* Primero en un archivo al lado y despues se cambia el nombre: si se corta a la mitad, lo de antes queda sano. */
export function guardar(archivo, contenido) { mkdirSync(dirname(archivo), { recursive: true }); writeFileSync(archivo + '.nuevo', contenido); renameSync(archivo + '.nuevo', archivo); }

export const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'video';
/* la consola de Windows rompe las tildes: lo que se imprime va sin ellas */
export const ascii = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/·/g, '-').replace(/…/g, '...').replace(/[^\x20-\x7e\n]/g, '');
/* lo que va entre comillas es un nombre o una ruta: queda tal cual, para poder copiarlo */
export const limpio = (s) => String(s).split(/("[^"\n]*")/).map((x, i) => (i % 2 ? x : ascii(x))).join('');
export const num = (x, d = 1) => Number(x).toFixed(d).replace('.', ',');
export const cuanto = (x) => (Number.isInteger(+x.toFixed(2)) ? String(Math.round(x)) : num(x)); // 45 y no 45,0
export const corto = (s, n = 46) => { const t = ascii(s).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 3).trimEnd() + '...' : t; };
export const plata = (x, moneda) => `${moneda} ${Number(x).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const fecha = (iso) => String(iso).slice(0, 10).split('-').reverse().join('/');
export const palabras = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;
export const varios = (n, uno, muchos = uno + 's') => `${n} ${n === 1 ? uno : muchos}`;
/* Rutas con barra comun y relativas al trabajo: el mismo archivo sirve en cualquier sistema. */
export const ruta = (desde, a) => { const r = relative(desde, a); return (r && !isAbsolute(r) && !/^(\.\.[\\/]){3}/.test(r) ? r : a).replace(/\\/g, '/'); };
export const mostrar = (f) => resolve(f).replace(/\\/g, '/');

/* Corre tareas de a pocas: la PC sigue respondiendo. */
export async function deAPocos(lista, cuantos, hacer) {
  const r = []; let i = 0; await Promise.all(Array.from({ length: Math.min(cuantos, lista.length) }, async () => { while (i < lista.length) { const k = i++; r[k] = await hacer(lista[k], k); } })); return r;
}
/* Muestra lo encontrado y devuelve el codigo de salida: 2 si quedo algo para corregir. */
export function avisar(mal, ojo) { [...new Set(mal)].forEach((x) => console.log('  MAL  ' + limpio(x))); [...new Set(ojo)].forEach((x) => console.log('  OJO  ' + limpio(x))); return mal.length ? 2 : 0; }
/* Envuelve cada comando: los errores explican que hacer y no muestran la traza. */
export async function comando(hacer) {
  try { process.exitCode = (await hacer()) || 0; } catch (e) {
    const raro = e instanceof TypeError || e instanceof RangeError || /^ERR_/.test(e.code); // un dato con otra forma llega hasta aca con un mensaje en ingles
    console.error('ERROR ' + limpio(raro ? `Algun dato no tiene la forma esperada (${e.message}). En el plan, los textos van entre comillas y los numeros sin ellas: comparalo con el ejemplo que deja "plan.mjs nuevo".` : e.message)); if (process.env.TRAZA) console.error(e.stack); process.exitCode = 1;
  }
  setTimeout(() => process.exit(), 3000).unref();
}
