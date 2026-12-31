#!/usr/bin/env node
// ficha.mjs: la ficha de una pieza, con todo lo que la skill que la produce necesita para no volver a preguntar.
//   node ficha.mjs plan/2027-02.md 10     la de la idea 10 (es el numero de la grilla); tambien acepta plan/ideas.json
//   node ficha.mjs plan/2027-02.md        las de todas las piezas de ese plan que faltan publicar
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cerca, comando, guardar, opciones, plano, slug, texto } from './comun/basico.mjs';
import { corta, leerFecha } from './comun/fechas.mjs';
import { leerMarca } from './comun/marca.mjs';
import { abrir, buscarIdea, CONTACTO, faltantes, INICIO, LINEAS, mismoDato, nombrePublico, plantillaDe, PLANTILLAS, sinContacto, textoCompleto, topes, trabas } from './comun/registro.mjs';

const USO = 'Uso: node ficha.mjs <plan.md o ideas.json> [numero de la idea; sin numero, todas las del plan]';
const decir = (t) => console.log(plano(t)), lista = (l, v = '- [ ]') => l.map((t, i) => `${v === '1.' ? `${i + 1}.` : v} ${t}`);
const falta = '(falta)';

/* lo propio de cada skill: carpeta, plantilla y material */
const COMO = {
  'mini-historias': (x, otros) => [
    `- Carpeta: \`historias/${slug(x.titulo)}\`. Título: "${x.titulo}". Plantilla: \`${plantillaDe(x)}\`.`, `- Tope: ${topes(segundos(x))[0]} palabras habladas y ${topes(segundos(x))[1]} en pantalla, con carteles y firma.`, '', '**Las cinco líneas**', '',
    ...LINEAS.map((q, i) => `${i + 1}. ${q}: ${x.lineas?.[i] || falta}`), ...(x.pista ? ['', `**La pista que se ve antes del giro**: ${x.pista}`] : []), ...(x.tomas?.length ? ['', '**Fotos o videos propios que suman**', '', ...lista(x.tomas)] : []),
    ...(otros.length ? ['', '**Otros datos confirmados del negocio**, para que no parezca el local de al lado', '', ...lista(otros, '-')] : [])],
  'editar-clips': (x) => [`- Carpeta: \`reels/${slug(x.titulo)}\`.`, `- Título en pantalla y en la portada: ${x.titulo}`, `- Cierre en pantalla: ${x.textos?.pedido || falta}`, '', '**Tomas para filmar**, con el celular parado, una por cosa, quieta y de 5 a 10 segundos', '', ...lista(x.tomas?.length ? x.tomas : [falta])],
  'video-con-ia': (x) => [`- Carpeta: \`videos/${slug(x.titulo)}\`.`, '', '**Tomas para generar**', '', ...lista(x.tomas?.length ? x.tomas : [falta], '1.'), '', 'El producto sale de una foto propia: uno inventado no es el que venden. Al publicar va con la etiqueta de contenido hecho con IA.'],
  'a mano': (x) => ['Una foto del local o una placa: se hace con el celular y no necesita otra skill.', ...(x.tomas?.length ? ['', ...lista(x.tomas)] : [])],
};
const segundos = (x) => x.dura || (x.skill === 'mini-historias' ? PLANTILLAS[plantillaDe(x)] : 25);
const SEGUIR = { 'mini-historias': 'Hacé la historia de esta ficha', 'editar-clips': 'Editá los videos con esta ficha', 'video-con-ia': 'Planificá las tomas de esta ficha' };
/* mini-historias arranca de tres datos reales: van los de otras ideas del mismo publico y los del kit de marca */
function otrosDatos(x, reg, marca) {
  const l = [x.dato || '']; for (const i of [...reg.ideas.filter((i) => i.para === x.para && i.estado !== 'descartada'), ...(marca?.datos || [])]) if (i?.confirmado && i.dato && !l.some((d) => d === i.dato || mismoDato(d, i.dato))) l.push(i.dato);
  return l.slice(1, 4);
}

function ficha(x, marca, donde, reg, plan) {
  const negocio = marca?.nombre || texto(plan.negocio), contacto = texto(plan.contacto), f = x.fecha && leerFecha(x.fecha, `la idea ${x.n}`), textos = textoCompleto(x.textos), l = [`# Ficha ${x.n}: ${x.titulo}`, '',
    `- **Para**: ${nombrePublico(x.para)}${negocio ? `${x.para === 'duenos' ? ', de parte' : ''} de ${negocio}` : ''}.`, `- **Sale**: ${f ? `${corta(f)}/${f.getUTCFullYear()}${x.hora ? `, ${x.hora}` : ''}` : 'sin fecha todavía'}.`,
    `- **Se hace con**: ${x.skill ? (x.skill === 'a mano' ? 'una foto o un texto' : `\`${x.skill}\``) : falta}${x.formato ? `, ${x.formato}` : ''}${x.skill === 'a mano' ? '' : `, ${segundos(x)} segundos`}.`, ...(x.serie ? [`- **Serie**: ${x.serie}${x.capitulo ? `, capítulo ${x.capitulo}` : ''}.`] : []), ...(contacto && x.skill !== 'a mano' ? [`- **Cómo encontrarlos**, para la última pantalla: ${contacto}`] : []),
    '', '## La idea', '', x.premisa, ...(x.gancho || x.personaje || x.remate || x.producto ? [''] : []), ...(x.gancho ? [`- **${x.skill === 'a mano' ? 'Qué se ve' : 'Primeros tres segundos'}**: ${x.gancho}`] : []), ...(x.personaje ? [`- **Personaje**: ${x.personaje}`] : []), ...(x.remate ? [`- **Remate**: ${x.remate}`] : []), ...(x.producto ? [`- **Lo que se vende aparece así**: ${x.producto}`] : []),
    '', '## El dato real que la sostiene', '', x.dato ? `${x.dato.replace(/\.$/, '')}. ${x.fuente ? `De dónde salió: ${x.fuente}. ` : ''}${x.confirmado ? 'Confirmado.' : '**Sin confirmar: no va en el video hasta que el negocio diga que sí.**'}` : falta];
  if (x.skill) l.push('', x.skill === 'a mano' ? '## Cómo se hace' : `## Para \`${x.skill}\``, '', ...COMO[x.skill](x, otrosDatos(x, reg, marca)));
  const pide = faltantes(x); if (sinContacto(marca, contacto, [x])) pide.push(CONTACTO);
  if (pide.length) l.push('', '## Qué falta conseguir', '', ...lista(pide));
  if (textos) l.push('', '## Textos para copiar', '', '```text', textos, '```', ...(x.textos.estado ? ['', 'Estado de WhatsApp:', '', '```text', x.textos.estado, '```'] : []));
  if (SEGUIR[x.skill]) l.push('', '## Para producirla', '', `El pedido para Claude: "${SEGUIR[x.skill]}: ${donde}".`);
  return l.join('\n') + '\n';
}

/* con que opciones se armo ese plan: periodo, publico y, si no hay kit, nombre y contacto */
function opcionesDe(archivo) {
  if (!/\.md$/i.test(archivo)) return {}; const p = INICIO.exec(readFileSync(archivo, 'utf8'))?.[1]; if (!p) throw new Error(`${archivo} no tiene la marca del calendario. Pasa el plan que arma calendario.mjs, o plan/ideas.json.`);
  return opciones(p.trim().split(/\s+/));
}
/* sin numero: las del periodo de ese plan. Con ideas.json, todas las que tienen fecha */
function delPlan(reg, plan) {
  const l = reg.ideas.filter((x) => x.estado === 'propuesta' && x.fecha && (!plan.desde || (x.para === plan.para && x.fecha >= plan.desde && x.fecha <= plan.hasta))).sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (!l.length) throw new Error('No hay piezas con fecha para hacerles la ficha. Se les pone con: ideas.mjs anotar <numero> --fecha 2027-02-05'); return l;
}

comando(() => {
  const [archivo, ...ns] = opciones(process.argv.slice(2))._; if (!archivo) { console.log(USO); return 1; }
  if (/^\d+$/.test(archivo)) throw new Error('Primero va el plan o el ideas.json, y despues el numero: ficha.mjs plan/ideas.json 10');
  if (!existsSync(archivo)) throw new Error(`No encuentro ${archivo}. Fijate que la ruta sea desde la carpeta del negocio.`);
  const reg = abrir(archivo, { exigir: true }), marca = leerMarca(), plan = opcionesDe(archivo), van = ns.length ? ns.map((n) => buscarIdea(reg, n)) : delPlan(reg, plan); let mal = 0;
  for (const x of van) {
    const nn = String(x.n).padStart(2, '0'), fichas = join(reg.carpeta, 'fichas'), nombre = `${nn}-${slug(x.titulo)}.md`, sale = join(fichas, nombre), t = trabas(x); guardar(sale, ficha(x, marca, cerca(sale), reg, plan)); mal += t.length;
    decir(`${cerca(sale)}\n  ${x.skill || 'sin decidir con que se hace'}${x.skill === 'mini-historias' ? `, plantilla ${plantillaDe(x)}` : ''}${x.skill === 'a mano' ? '' : `, ${segundos(x)} s`}${x.fecha ? `, sale el ${corta(leerFecha(x.fecha, 'fecha'))}` : ', sin fecha'}`);
    t.forEach((q) => decir(`  MAL  falta: ${q}. Se agrega con ideas.mjs anotar, usando el mismo "n": ${x.n}.`)); faltantes(x).filter((q) => !t.includes(q)).forEach((q) => decir(`  OJO  falta: ${q}`));
    if (x.estado !== 'propuesta') decir(`  OJO  figura como ${x.estado}.`);
    for (const v of readdirSync(fichas)) if (v.startsWith(`${nn}-`) && v !== nombre) decir(`  OJO  ${cerca(join(fichas, v))} quedo de cuando tenia otro titulo: borrala si no le agregaste nada.`);
  }
  return mal ? 2 : 0;
});
