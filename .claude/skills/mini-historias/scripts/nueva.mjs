#!/usr/bin/env node
// nueva.mjs: crea la carpeta de una historia, con su propia copia del motor para que siempre se pueda volver a abrir.
//   node nueva.mjs historias/el-de-siempre --titulo "El de siempre" [--plantilla base]
//   node nueva.mjs historias/el-de-siempre --actualizar     a una historia que ya existe le renueva el motor y la marca; historia.js no se toca
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { vestir } from './marca.mjs';

const base = join(dirname(fileURLToPath(import.meta.url)), '../assets'), args = process.argv.slice(2), op = {};
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { const k = args[i].slice(2); op[k] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; } else op.carpeta ??= args[i];
const modelos = readdirSync(join(base, 'plantillas')).filter((x) => x.endsWith('.js')).map((x) => x.slice(0, -3));
if (!op.carpeta) { console.log(`Uso: node nueva.mjs <carpeta> [--titulo "..."] [--plantilla ${modelos.join('|')}] | <carpeta existente> --actualizar`); process.exit(1); }
const d = resolve(op.carpeta), titulo = typeof op.titulo === 'string' ? op.titulo : basename(d).replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());
if (op.actualizar) {
  if (!existsSync(join(d, 'historia.js'))) { console.error(`No hay una historia en ${d}.`); process.exit(1); }
  rmSync(join(d, 'motor'), { recursive: true, force: true }); cpSync(join(base, 'motor'), join(d, 'motor'), { recursive: true });
  const viejo = (/<title>(.*?)<\/title>/.exec(existsSync(join(d, 'index.html')) ? readFileSync(join(d, 'index.html'), 'utf8') : '') || [])[1] || titulo;
  writeFileSync(join(d, 'index.html'), readFileSync(join(base, 'plantillas/index.html'), 'utf8').replaceAll('{{TITULO}}', viejo));
  if (!existsSync(join(d, 'marca.js'))) writeFileSync(join(d, 'marca.js'), 'window.MARCA = null;\n');
  const m = vestir(d); console.log(`Motor renovado en ${d}${m ? ` y marca de ${m.nombre} aplicada` : ''}. Volve a correr cuadros.mjs: algun detalle puede haber cambiado.`); if (m?.elenco.length) console.log(`Personajes fijos, con h.elenco('...'): ${m.elenco.join(' | ')}`); process.exit(0);
}
if (existsSync(join(d, 'historia.js'))) { console.error(`Ya hay una historia en ${d}. No la toco: elegi otra carpeta.`); process.exit(1); }
const plantilla = typeof op.plantilla === 'string' ? op.plantilla : 'base';
if (!modelos.includes(plantilla)) { console.error(`No existe la plantilla "${plantilla}". Opciones: ${modelos.join(', ')}.`); process.exit(1); }
for (const s of ['fotos', 'sonidos', 'musica', 'voces', 'clips', 'salida']) mkdirSync(join(d, s), { recursive: true });
cpSync(join(base, 'motor'), join(d, 'motor'), { recursive: true });
const pone = (de, a) => writeFileSync(join(d, a), readFileSync(join(base, 'plantillas', de), 'utf8').replaceAll('{{TITULO}}', titulo.replace(/'/g, '’')));
pone('index.html', 'index.html'); pone('estilo.css', 'estilo.css'); pone(`${plantilla}.js`, 'historia.js');
writeFileSync(join(d, 'voces/voces.js'), 'window.VOCES = {};\n'); writeFileSync(join(d, 'clips/clips.js'), 'window.CLIPS = {};\n'); writeFileSync(join(d, 'marca.js'), 'window.MARCA = null;\n');
let marca = null; try { marca = vestir(d); } catch (e) { console.log('  OJO  ' + e.message); }
console.log(`Historia creada en ${d}\n  historia.js  lo que pasa (escenas, dialogos, sonidos)\n  estilo.css   colores y letras de la marca\nAbri index.html en Chrome para verla en vivo.`);
console.log(marca ? `Con la marca de ${marca.nombre} aplicada.` : 'Sin kit de marca: usa los colores de fabrica (se cambian en estilo.css).'); marca?.avisos.forEach((a) => console.log('  OJO  ' + a));
if (marca?.elenco.length) console.log(`Personajes fijos, con h.elenco('...'): ${marca.elenco.join(' | ')}`);
