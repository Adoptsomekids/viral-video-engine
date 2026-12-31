#!/usr/bin/env node
// muestra.mjs: arma las dos laminas que aprueba quien manda en la marca. Salen en marca/salida/.
//   node muestra.mjs [carpeta del negocio]
// muestra-marca.jpg: logo sobre claro y oscuro, guarda, colores con nombre y el local dibujado de dia y de noche.
// muestra-video.jpg: titulo, globo, subtitulo, placa y remate, con frases del kit y las mismas letras que usan los videos.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrir } from './comun/chrome.mjs';
import { contraste, esHex, nombrarRoles } from './comun/color.mjs';
import { leerPuntos } from './comun/imagen.mjs';
import { DIBUJOS, formaMal, kitNeutro, leerCrudo, LETRAS, NEUTROS, plano, queja, ROLES } from './comun/kit.mjs';
import { buscarMarca, leerMarca } from './comun/marca.mjs';
import { decorar, fuerteEnRemate, logoSobre } from './comun/paleta.mjs';

const TIPOS = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const carpeta = process.argv[2], avisos = [];
if (carpeta?.startsWith('--')) { console.log('Uso: node muestra.mjs [carpeta del negocio]\n  Sin carpeta, usa la actual. Las laminas quedan en marca/salida/.'); process.exit(1); }

/* Si la frase no trae *asteriscos*, resalta el numero o la palabra mas larga. Entre dos parecidas, la ultima: ahi suele estar el remate. */
function resaltar(frase) {
  if (/\*/.test(frase)) return frase;
  const largo = (p) => { const t = p.replace(/[^\p{L}]/gu, ''); return /\d/.test(p) ? 99 : /(ando|iendo|mente)$/.test(t) ? 0 : t.length; }, palabras = frase.split(/\s+/), tope = Math.max(...palabras.map(largo));
  const elegida = palabras.filter((p) => largo(p) >= (tope === 99 ? 99 : Math.max(Math.min(5, tope), tope - 1))).pop();
  return palabras.length < 2 || largo(elegida) < 4 ? frase : palabras.map((p) => (p === elegida ? `*${p}*` : p)).join(' ');
}

let chrome;
try {
  const f = buscarMarca(resolve(carpeta || '.'));
  if (!f) {
    if (!carpeta) console.log('Uso: node muestra.mjs [carpeta del negocio]');
    throw new Error(`No hay marca/marca.json en ${resolve(carpeta || '.')} ni mas arriba. Primero se crea con nueva-marca.mjs.`);
  }
  const torcidos = formaMal(leerCrudo(f)); if (torcidos.length) throw new Error(`Hay campos mal escritos en marca.json: ${torcidos.join('; ')}.`);
  const m = leerMarca(resolve(carpeta || '.')), base = kitNeutro(m.nombre || 'Tu local', m.rubro);
  const colores = {}; for (const k of Object.keys(ROLES)) { if (esHex(m.colores?.[k])) colores[k] = m.colores[k]; else { colores[k] = NEUTROS[k]; avisos.push(`Falta el color ${k}: use uno neutro.`); } }
  if (Object.keys(ROLES).every((k) => colores[k] === NEUTROS[k])) avisos.push('Los colores son los neutros de fabrica. Saca los del negocio con colores.mjs.');
  const letras = {}; for (const k of Object.keys(LETRAS)) letras[k] = LETRAS[k].includes(m.letras?.[k]) ? m.letras[k] : base.letras[k];
  // el decorado va tal cual esta en el kit, para que la lamina muestre lo mismo que el video
  const sirve = (o) => Object.fromEntries(Object.entries(o || {}).flatMap(([k, v]) => (typeof v === 'string' && v.startsWith('#') && !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? [] : [[k, v && typeof v === 'object' && !Array.isArray(v) ? sirve(v) : v]])));
  const decorado = sirve(m.decorado), guarda = { dibujo: '', ...decorar(colores).guarda, ...Object.fromEntries(Object.entries(sirve(m.guarda)).filter(([, v]) => v)) };
  if (!decorado.mueble) avisos.push('Falta decorado: el local sale con colores de fabrica. Lo arma colores.mjs --decorado.');
  if (guarda.dibujo && !DIBUJOS.includes(guarda.dibujo)) { avisos.push(`La guarda "${guarda.dibujo}" no existe. Opciones: ${DIBUJOS.join(', ')}.`); guarda.dibujo = ''; }
  if (!guarda.dibujo) avisos.push('Todavia no hay guarda elegida: la lamina muestra las cuatro. La elegida se escribe en guarda.dibujo.');

  let logo = null, logoProp = 1; const logoEn = { papel: 'El nombre sobre claro', fondo: 'y sobre oscuro' };
  if (m.logoRuta && TIPOS[extname(m.logoRuta).toLowerCase()]) {
    logo = `data:${TIPOS[extname(m.logoRuta).toLowerCase()]};base64,${readFileSync(m.logoRuta).toString('base64')}`;
    const p = await leerPuntos(m.logoRuta, { lado: 260 }), s = logoSobre(p, colores); logoProp = p.W / p.H;
    for (const [k, t] of [['papel', 'Sobre claro'], ['fondo', 'Sobre oscuro']]) logoEn[k] = t + (s.pierde.includes(k) ? ' se pierde' : s.enParte.includes(k) ? ' pierde una parte' : '');
    if (s.aviso) avisos.push(s.aviso);
  } else avisos.push('Sin logo: va el nombre escrito.');

  const dichos = (m.voz?.decimos || []).filter((t) => typeof t === 'string' && t.trim()), datos = (m.datos || []).filter((d) => typeof d?.dato === 'string' && d.dato.trim()), firme = datos.find((d) => d.confirmado);
  if (dichos.length < (m.lema ? 2 : 3)) avisos.push(`Faltan frases en voz.decimos (hay ${dichos.length}): donde faltan va texto de relleno, y eso no muestra como hablan.`);
  if (!firme) avisos.push(datos.length ? 'Ningun dato esta confirmado: la placa va con texto de relleno.' : 'No hay datos: la placa va con texto de relleno.');
  const seLee = contraste(fuerteEnRemate(colores), colores.acento2) >= 2.6, remate = m.lema || dichos[2] || 'Y acá, el remate';
  const textos = { titulo: resaltar(dichos[0] || 'Acá va una frase de ustedes'), globo: resaltar(dichos[1] || 'Y acá, otra dicha en el mostrador'), placa: resaltar(firme ? firme.dato : 'Acá va un dato confirmado'), remate: seLee ? resaltar(remate) : remate.replace(/\*/g, '') };
  const Mayus = (t) => t[0].toUpperCase() + t.slice(1), nombre = nombrarRoles(colores), roles = Object.entries(ROLES).map(([rol, uso]) => ({ rol, uso: Mayus(uso), hex: colores[rol], nombre: Mayus(nombre[rol]), claro: contraste(colores[rol], colores.papel) < 3 }));
  const paquete = JSON.stringify({ marca: { nombre: m.nombre || 'Tu local', rubro: m.rubro, logo, logoProp, colores, letras, decorado, guarda, frente: m.frente }, roles, logoEn, textos });

  const salida = join(dirname(f), 'salida'); mkdirSync(salida, { recursive: true });
  chrome = await abrir(join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'muestra', 'muestra.html'));
  for (const [n, nombre] of [[1, 'muestra-marca.jpg'], [2, 'muestra-video.jpg']]) {
    await chrome.evaluar(`pinta(${n}, ${paquete})`);
    writeFileSync(join(salida, nombre), await chrome.foto({ calidad: 92 }));
  }
  if (chrome.avisos.length) avisos.push(`La pagina se quejo: ${chrome.avisos[0]}`);
  console.log(`Laminas de ${plano(m.nombre || basename(dirname(dirname(f))))} en ${salida}\n  muestra-marca.jpg  logo, guarda, colores y local\n  muestra-video.jpg  titulo, globo, subtitulo, placa y remate`);
  for (const a of avisos) console.log(plano(`  OJO  ${a}`));
  console.log('Abrilas con Read antes de mostrarlas.');
} catch (e) { console.error(queja(e)); process.exitCode = 1; } finally { await chrome?.cerrar(); }
