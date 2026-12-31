#!/usr/bin/env node
// nueva-marca.mjs: crea el kit de un negocio en marca/ (marca.json, marca.md y, si se pasa, logo.png).
//   node nueva-marca.mjs [carpeta] --nombre "Panaderia La Espiga" [--rubro panaderia] [--pais Argentina] [--logo archivo]
//   node nueva-marca.mjs [carpeta] --actualizar --logo archivo [--placa]       cambia solo el logo de un kit que ya existe
// El logo se copia como PNG, sin aire alrededor. Si viene sobre fondo blanco, se lo saca. El archivo original no se toca.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aHex, aLch, esHex, nombrar } from './comun/color.mjs';
import { leerZona, prepararLogo } from './comun/imagen.mjs';
import { comoTexto, exigirOpciones, kitNeutro, leerCrudo, NEUTROS, plano, queja } from './comun/kit.mjs';
import { buscarMarca } from './comun/marca.mjs';

const args = process.argv.slice(2), op = {}, SOLAS = ['actualizar', 'con-fondo'];
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { const k = args[i].slice(2); op[k] = !SOLAS.includes(k) && args[i + 1] && !args[i + 1].startsWith('--') && (k !== 'sin-fondo' || args[i + 1] === 'todo') ? args[++i] : true; if (k === 'zona') while (/^[\d.,]+$/.test(args[i + 1] || '')) op.zona += ',' + args[++i]; } else op.carpeta ??= args[i];
const texto = (k) => (typeof op[k] === 'string' && op[k].trim() ? op[k].trim() : null);
if (!texto('nombre') && !op.actualizar) {
  console.log(`Uso: node nueva-marca.mjs [carpeta] --nombre "Panaderia La Espiga" [--rubro panaderia] [--pais Argentina] [--logo archivo]
     node nueva-marca.mjs [carpeta] --actualizar --logo archivo [--placa]    cambia solo el logo
  --zona "x,y,ancho,alto"   recorta el logo de una foto o captura (porcentajes de la imagen)
  --con-fondo        deja el fondo blanco del logo (por defecto se saca)
  --sin-fondo        saca el fondo aunque sea de color
  --sin-fondo todo   saca ese color tambien adentro de las letras
  --placa            lo apoya en una placa redondeada con los colores del kit, para que se lea en cualquier lado. O del color que digas: --placa "#1f5fa8"`);
  process.exit(1);
}

const di = (t, ruta = '', sigue = '') => console.log(plano(t) + ruta + sigue);
const abrirLogo = (colores = {}) => prepararLogo(resolve(op.logo), { sinFondo: op['con-fondo'] ? null : op['sin-fondo'] === 'todo' ? 'todo' : op['sin-fondo'] || op.placa ? 'borde' : 'blanco', zona: leerZona(op.zona), placa: op.placa ? queplaca(colores) : null });
function queplaca({ papel, fondo, acento2 }) {
  if (typeof op.placa === 'string') { const c = op.placa.replace(/^#?/, '#').toLowerCase(); if (!esHex(c)) throw new Error(`--placa "${op.placa}" no es un color. Va con seis cifras y entre comillas: --placa "#1f5fa8". Sin nada, usa los del kit.`); return [c]; }
  if (!esHex(papel) || !esHex(fondo) || fondo === NEUTROS.fondo) throw new Error('La placa usa los colores del kit y todavia no estan: primero colores.mjs con --guardar, o deci el color: --placa "#1f5fa8".');
  return [papel, fondo, acento2].filter(esHex);
}
function ponerLogo(r, marca) {
  const destino = join(marca, 'logo.png');
  if (existsSync(destino) && !readFileSync(destino).equals(r.png)) { let n = 1, viejo; do viejo = join(marca, `logo-anterior${n > 1 ? '-' + n : ''}.png`); while (existsSync(viejo) && ++n); renameSync(destino, viejo); di(`  El logo que habia quedo en ${viejo.split(/[\\/]/).pop()}.`); }
  writeFileSync(destino, r.png);
  const lado = Math.max(r.ancho, r.alto), color = r.color && aHex(r.color), claro = color && aLch(color).L > 0.95;
  di(`  logo.png    ${r.ancho}x${r.alto}${r.yaTransparente ? ', ya venia sin fondo' : r.sacado ? `, le saque el fondo ${claro ? 'blanco' : nombrar(color)}` : ''}${r.detras ? `, sobre una placa en ${nombrar(r.detras)} (${r.detras})` : ''}`);
  if (r.detras) di('  OJO  Si despues cambian los colores, rehace la placa desde el archivo original.');
  if (r.pierde) di(`  ${r.pierde === 2 ? 'MAL  El logo se pierde' : 'OJO  El logo pierde una parte'} sobre esa placa. ${typeof op.placa === 'string' ? 'Proba --placa sin color: usa el del kit que mejor lo muestra.' : 'Proba con otro color: --placa "#1f5fa8".'}`);
  if (r.sacado) di(`  OJO  Mira el logo en la lamina. ${op['sin-fondo'] === 'todo' ? '' : 'Si quedo relleno adentro de las letras: --sin-fondo todo. '}Si le falta un pedazo: --con-fondo.`);
  else if (!r.yaTransparente && r.parejo > 0.8) di(`  OJO  El logo tiene fondo ${nombrar(color)} parejo. Si ese color no es parte del logo, repeti con --actualizar --logo y --sin-fondo.`);
  else if (!r.yaTransparente) di('  OJO  El logo viene sobre una foto o un fondo con dibujo: en el video queda como un parche. Pedi el archivo original (PNG sin fondo o SVG) y mientras tanto deja "logo": "" en marca.json, que sale el nombre escrito.');
  if (lado < 300) di(`  MAL  El logo mide ${lado} px: en el video se ve borroso. Pedi el original; mientras tanto conviene el nombre escrito (deja "logo": "" en marca.json).`);
  else if (lado < 600) di(`  OJO  El logo mide ${lado} px: sirve chico (vaso, cartel), no para una portada. Pedi el original en alta.`);
  return lado < 300 || r.pierde === 2;
}

try {
  exigirOpciones(op, ['carpeta', 'nombre', 'rubro', 'pais', 'logo', 'actualizar', 'zona', 'con-fondo', 'sin-fondo', 'placa']);
  const carpeta = resolve(op.carpeta || '.'), marca = join(carpeta, 'marca'), json = join(marca, 'marca.json'), md = join(marca, 'marca.md');
  if (op.logo === true) throw new Error('--logo lleva la ruta de una imagen: --logo "C:/fotos/logo.png"');
  let flojo = false;
  if (op.actualizar) {
    const f = buscarMarca(carpeta);
    if (!f) throw new Error(`No hay ningun kit en ${carpeta} ni mas arriba. Para crearlo, usa --nombre en vez de --actualizar.`);
    if (!op.logo) throw new Error('--actualizar cambia el logo: falta --logo archivo. Los colores se cambian con colores.mjs y el resto se edita en marca.json.');
    const m = leerCrudo(f), logo = await abrirLogo(m.colores);
    di('Kit en ', dirname(f));
    flojo = ponerLogo(logo, dirname(f));
    if (m.logo !== 'logo.png') { m.logo = 'logo.png'; writeFileSync(f, comoTexto(m)); }
  } else {
    if (existsSync(json)) throw new Error(`Ya hay un kit en ${marca} y no lo piso. Para cambiar el logo: --actualizar --logo archivo. Para los colores: colores.mjs. El resto se edita en marca.json.`);
    const arriba = buscarMarca(carpeta), m = kitNeutro(texto('nombre'), texto('rubro') || '', texto('pais') || '');
    const logo = op.logo ? await abrirLogo() : null; // antes de crear nada: si la imagen no sirve, no queda un kit a medias
    mkdirSync(marca, { recursive: true });
    di(`Kit de ${m.nombre} en `, marca);
    if (logo) { flojo = ponerLogo(logo, marca); m.logo = 'logo.png'; }
    writeFileSync(json, comoTexto(m));
    di(`  marca.json  con colores neutros y letra de titulo ${m.letras.titulo}`);
    if (!existsSync(md)) { writeFileSync(md, readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'plantillas', 'marca.md'), 'utf8').replace('{{NOMBRE}}', () => m.nombre)); di('  marca.md    con las secciones para completar'); } else di('  marca.md    ya estaba: no lo toque');
    if (!m.rubro) di('  OJO  Falta el rubro: agregalo en marca.json, cambia que se puede prometer.');
    if (!m.pais) di('  OJO  Falta el pais: agregalo en marca.json. De ahi salen el trato, la moneda y los feriados.'); else if (!m.voz.trato) di(`  OJO  Falta voz.trato: pregunta como le hablan a la gente en ${m.pais}, de vos, de tu o de usted.`);
    if (!op.logo) di('  OJO  Sin logo: en los videos va a salir el nombre escrito.');
    if (arriba) di('  OJO  Mas arriba ya habia otro kit: ', arriba, '. Lo que este dentro de esta carpeta va a usar el nuevo.');
    di('Sigue: node colores.mjs con el logo o una foto del frente, y --guardar.');
  }
  if (flojo) process.exitCode = 2;
} catch (e) { console.error(queja(e)); process.exitCode = 1; }
