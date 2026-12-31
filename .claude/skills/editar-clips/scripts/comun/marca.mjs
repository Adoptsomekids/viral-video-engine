// marca.mjs: encuentra y lee el kit de marca (marca/marca.json), buscando desde la carpeta de trabajo hacia arriba.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

export function buscarMarca(desde = process.cwd()) {
  for (let d = resolve(desde); ; d = dirname(d)) {
    const f = join(d, 'marca', 'marca.json');
    if (existsSync(f)) return f;
    if (dirname(d) === d) return null;
  }
}
const llano = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
/* 'vos', 'tu' o 'usted': lo que diga el kit y, si no lo dice, lo del pais. Sin pais, ''. */
export const trato = (m) => llano(m.voz?.trato) || (m.pais ? (/argentin|uruguay|paraguay/.test(llano(m.pais)) ? 'vos' : 'tu') : '');
/* null si no hay kit. El logo vuelve como ruta completa en logoRuta (null si falta el archivo). */
export function leerMarca(desde) {
  const f = buscarMarca(desde);
  if (!f) return null;
  let m;
  try { m = JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { const linea = /line (\d+)/.exec(e.message)?.[1]; throw new Error(`El kit de marca ${f} tiene un error de escritura${linea ? ` en la linea ${linea}` : ''}: suele ser una coma de mas o de menos, o una comilla sin cerrar.`); }
  const carpeta = dirname(f), logo = m.logo ? join(carpeta, m.logo) : null;
  return { ...m, carpeta, archivo: f, logoRuta: logo && existsSync(logo) ? logo : null };
}
