// basico.mjs: lo que usan los tres comandos: opciones, leer y guardar archivos, y texto sin tildes para la consola de Windows.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, relative } from 'node:path';

export const plano = (t) => String(t ?? '').normalize('NFC').replace(/\b(a)ño(s?)\b/gi, '$1nio$2').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/[·•–—]/g, '-').replace(/[^\x0a\x20-\x7e]/g, '');
export const busca = (t) => plano(t).toLowerCase();
export const slug = (t) => busca(t).replace(/[^a-z0-9]+/g, '-').slice(0, 44).replace(/^-|-$/g, '') || 'pieza';
/* la ruta como la escribiria la persona: desde donde esta parada y con barras comunes */
export const cerca = (f) => { const r = relative(process.cwd(), f).replace(/\\/g, '/'); return !r || r.startsWith('../../') ? String(f).replace(/\\/g, '/') : r; };
export const cuantas = (n) => `${n} ${n === 1 ? 'publicación' : 'publicaciones'}`;
export const corto = (t, n) => { const x = String(t ?? '').replace(/\s+/g, ' ').trim(); return x.length > n ? x.slice(0, n - 3).trimEnd() + '...' : x; };

/* PowerShell parte lun,mie,vie en tres palabras: por eso cada opcion junta todo lo que sigue hasta la proxima. */
export function opciones(args, solas = []) {
  const op = { _: [] };
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith('--')) { op._.push(args[i]); continue; }
    const k = args[i].slice(2), v = [];
    if (!solas.includes(k)) while (args[i + 1] !== undefined && !args[i + 1].startsWith('--')) v.push(args[++i]);
    op[k] = v.length ? v.join(k === 'dias' ? ',' : ' ') : true;
  }
  return op;
}
export const texto = (v) => (typeof v === 'string' ? v : undefined);

export function leerJson(archivo) {
  if (!existsSync(archivo)) throw new Error(`No encuentro ${archivo}. Fijate que la ruta sea desde la carpeta del negocio.`);
  try { return JSON.parse(readFileSync(archivo, 'utf8').replace(/^\uFEFF/, '')); } catch (e) {
    const linea = /line (\d+)/.exec(e.message)?.[1];
    throw new Error(`${archivo} tiene un error de escritura${linea ? ` en la linea ${linea}` : ''}: suele ser una coma de mas o de menos, o una comilla sin cerrar.`);
  }
}
/* Primero en un archivo al lado y despues se cambia el nombre: si se corta a la mitad, lo de antes queda sano. */
export function guardar(archivo, contenido) {
  const nuevo = archivo + '.nuevo';
  try { mkdirSync(dirname(archivo), { recursive: true }); writeFileSync(nuevo, contenido); renameSync(nuevo, archivo); } catch (e) {
    try { rmSync(nuevo, { force: true }); } catch { /* no llego a crearse */ }
    throw new Error(`No pude guardar ${cerca(archivo)}: ${{ ENOSPC: 'no queda lugar en el disco', ENOENT: 'la ruta no existe o es demasiado larga' }[e.code] || 'esta abierto en otro programa, es de solo lectura o no hay permiso en esa carpeta'}. Arreglalo y volve a correr lo mismo.`);
  }
}

export async function comando(fn) { try { process.exitCode = (await fn()) || 0; } catch (e) { console.error('ERROR ' + plano(e.message)); process.exitCode = 1; } }
