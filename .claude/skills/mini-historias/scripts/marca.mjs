#!/usr/bin/env node
// marca.mjs: viste una historia con el kit de marca (marca/marca.json, buscado desde la historia hacia arriba).
//   node marca.mjs <carpeta de la historia>
// Escribe marca.js (logo, colores del local, guarda, elenco) y el bloque de colores y letras de estilo.css. Se puede correr las veces que haga falta.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { leerMarca, trato } from './comun/marca.mjs';

const TIPOS = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const LETRAS = { titulo: ['Caprasimo', 'Chango', 'Fraunces', 'Archivo'], globo: ['Grandstander', 'Bricolage', 'Archivo'], relato: ['Bricolage', 'Archivo', 'Grandstander'], mano: ['Gochi Hand'] };
export function vestir(carpeta) {
  const m = leerMarca(carpeta) || leerMarca(process.cwd()); if (!m) return null;
  const avisos = [], c = m.colores || {}, color = (k) => (/^#[0-9a-f]{3,8}$/i.test(c[k] || '') ? c[k] : (c[k] && avisos.push(`El color "${k}" (${c[k]}) no es un hexadecimal: queda el de fabrica.`), null));
  let logo = null;
  if (m.logoRuta) { const t = TIPOS[extname(m.logoRuta).toLowerCase()]; if (t) logo = `data:${t};base64,${readFileSync(m.logoRuta).toString('base64')}`; else avisos.push(`El logo ${m.logo} no es PNG, JPG, WEBP ni SVG: sale el nombre escrito.`); } else avisos.push('El kit no tiene logo: en el cartel y en la firma sale el nombre escrito.');
  const { nombre, rubro, decorado, guarda, frente, contacto } = m, elenco = {}, ajenos = Object.keys(contacto || {}).filter((x) => !/^(pedidos|instagram|whatsapp|direccion)$/.test(x) && contacto[x]);
  if (ajenos.length) avisos.push(`En contacto, ${ajenos.map((x) => `"${x}"`).join(' y ')} no se usa. El cierre muestra el primero que haya de estos: pedidos, instagram, whatsapp, direccion.`);
  for (const [k, p] of Object.entries(m.elenco || {})) { // la foto de un personaje fijo viaja adentro, asi la historia no depende de otra carpeta
    elenco[k] = { ...p }; if (!p.imagen) continue;
    const f = join(m.carpeta, p.imagen), t = TIPOS[extname(f).toLowerCase()];
    if (t && existsSync(f)) elenco[k].imagen = `data:${t};base64,${readFileSync(f).toString('base64')}`; else avisos.push(`No encontre la foto ${p.imagen} de "${k}" dentro de la carpeta marca.`);
  }
  writeFileSync(join(carpeta, 'marca.js'), `/* Generado por scripts/marca.mjs desde ${m.nombre || 'el kit'}: no editar a mano. */\nwindow.MARCA = ${JSON.stringify({ nombre, rubro, pais: m.pais || '', trato: trato(m), logo, decorado, guarda, frente, contacto, elenco, conColores: Object.values(c).some(Boolean) })};\n`);
  const L = m.letras || {}, filas = [['--tinta', color('tinta')], ['--papel', color('papel')], ['--acento', color('acento')], ['--acento-2', color('acento2')], ['--noche', color('fondo')]].filter(([, v]) => v);
  for (const k of Object.keys(LETRAS)) if (L[k]) { if (LETRAS[k].includes(L[k])) filas.push([`--fuente-${k}`, `'${L[k]}', ${k === 'mano' ? 'cursive' : 'sans-serif'}`]); else avisos.push(`La letra "${L[k]}" no viene para ${k} (opciones: ${LETRAS[k].join(', ')}): queda la de fabrica.`); }
  const css = join(carpeta, 'estilo.css'), bloque = `/* marca: inicio (lo escribe scripts/marca.mjs) */\n:root {\n${filas.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}\n/* marca: fin */`, viejo = existsSync(css) ? readFileSync(css, 'utf8') : '';
  writeFileSync(css, /\/\* marca: inicio[\s\S]*?marca: fin \*\//.test(viejo) ? viejo.replace(/\/\* marca: inicio[\s\S]*?marca: fin \*\//, () => bloque) : `${viejo.trimEnd()}\n\n${bloque}\n`);
  return { nombre: m.nombre || 'sin nombre', avisos, elenco: Object.entries(elenco).map(([k, p]) => `${k} (${p.nombre || k}${p.es ? ': ' + p.es : ''})`) };
}
if (process.argv[1] && resolve(process.argv[1]).endsWith('marca.mjs')) {
  const d = process.argv[2]; if (!d) { console.log('Uso: node marca.mjs <carpeta de la historia>'); process.exit(1); }
  try {
    if (!existsSync(join(resolve(d), 'historia.js'))) throw new Error(`No hay una historia en ${resolve(d)}.`);
    const r = vestir(resolve(d)); if (!r) throw new Error('No encontre marca/marca.json en esta carpeta ni mas arriba. Se crea con la skill kit-de-marca, o deja los colores de estilo.css.');
    console.log(`Marca aplicada: ${r.nombre}.`); if (r.elenco.length) console.log(`Personajes fijos, con h.elenco('...'): ${r.elenco.join(' | ')}`); r.avisos.forEach((a) => console.log('  OJO  ' + a));
  } catch (e) { console.error('ERROR ' + e.message); process.exitCode = 1; }
}
