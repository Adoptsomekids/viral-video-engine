#!/usr/bin/env node
// ideas.mjs: el registro de ideas del negocio (plan/ideas.json): propuestas, usadas y descartadas, para no repetir ni perder nada.
//   node ideas.mjs [carpeta] anotar nuevas.json                          una o varias; con "n" completa esa, y si el archivo ya se habia anotado, actualiza en vez de duplicar
//   node ideas.mjs [carpeta] anotar 4 --estado usada --fecha 2027-02-05 --vistas 2300 --reenvios 41
//   node ideas.mjs [carpeta] usadas [--para clientes|duenos] [--todas]   lo publicado, con sus numeros contra lo habitual
//   node ideas.mjs [carpeta] parecidas "texto de la idea" | 4 | nuevas.json
//   node ideas.mjs [carpeta] sacar 4 --motivo "ya lo hizo la competencia"
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { cerca, comando, corto, leerJson, opciones, plano, texto } from './comun/basico.mjs';
import { dm, iso, leerFecha } from './comun/fechas.mjs';
import { leerMarca } from './comun/marca.mjs';
import { abrir, acomodar, avisoParecida, buscarIdea, NUMEROS, parecidas, publico, quehacer, revisar, salvar, TEXTOS, yaEsta } from './comun/registro.mjs';

const USO = 'Uso: node ideas.mjs [carpeta, si no es plan] anotar <nuevas.json | numero --campo valor> | usadas [--todas] [--para clientes|duenos] | parecidas <"texto" | numero | nuevas.json> | sacar <numero> --motivo "..."\n  Al anotar un numero sirve cualquier campo: --estado usada --fecha 2027-02-05 --hora 19:30 --titulo --premisa --dato --fuente --confirmado si --skill --falta "una cosa; otra"\n  Con "nada" se vacia: --falta nada, --fecha nada\n  y lo que midieron: --vistas --tres --final --reenvios --guardados --comentarios --seguidores --mensajes --pedidos';
const VERBOS = ['anotar', 'usadas', 'parecidas', 'sacar'];
const op = opciones(process.argv.slice(2), ['todas']), corte = VERBOS.includes(op._[0]) ? 0 : 1, verbo = op._[corte], resto = op._.slice(corte + 1), decir = (t) => console.log(plano(t));
const marcaONada = () => { try { return leerMarca(); } catch { return null; } };
const linea = (x) => `${String(x.n).padStart(3)}  ${x.estado.padEnd(10)} ${(x.fecha ? dm(leerFecha(x.fecha, 'fecha')) : '-').padEnd(6)} ${x.titulo}${x.serie ? ` (${x.serie}${x.capitulo ? ' ' + x.capitulo : ''})` : ''}: ${corto(x.premisa, 90)}`;

/* De la linea de comandos: cualquier campo de texto, los de "textos", los numeros de la red y las listas (separadas con punto y coma). "nada" vacia el campo, salvo los que una idea no puede dejar de tener. */
const LISTAS = ['falta', 'tomas', 'lineas'], FIJOS = ['titulo', 'premisa', 'para', 'estado'];
function deOpciones() {
  const x = {}; for (const [k, v] of Object.entries(op)) {
    if (k === '_') continue; if (v === true) throw new Error(`--${k} vino vacio: pone el valor al lado, entre comillas si tiene espacios.`);
    const nada = /^nada$/i.test(v) && !FIJOS.includes(k);
    if (NUMEROS.includes(k)) (x.numeros ??= {})[k] = nada ? undefined : v; else if (TEXTOS.includes(k) && k !== 'estado') (x.textos ??= {})[k] = nada ? undefined : v;
    else x[k] = LISTAS.includes(k) ? (nada ? [] : v.split(/\s*;\s*/).filter(Boolean)) : nada ? undefined : k === 'dura' || k === 'capitulo' ? Number(v) : k === 'confirmado' ? /^(si|true)$/i.test(plano(v)) : v;
  } return x;
}
const juntar = (a, b) => ({ ...a, ...b, ...(b.textos && { textos: { ...a.textos, ...b.textos } }), ...(b.numeros && { numeros: { ...a.numeros, ...b.numeros } }) });
const ideasDe = (archivo) => { const j = leerJson(archivo), l = [].concat(j?.ideas ?? j ?? []); if (!l.length) throw new Error(`${archivo} no trae ninguna idea. Es una lista: [ { "para": "clientes", "titulo": "...", "premisa": "..." } ]`); return l; };

/* la ficha no se rehace sola: la que queda vieja manda a producir lo que ya se corrigio */
const fichasDe = (reg, x) => { const d = join(reg.carpeta, 'fichas'); return existsSync(d) ? readdirSync(d).filter((v) => v.startsWith(`${String(x.n).padStart(2, '0')}-`)).map((v) => cerca(join(d, v))) : []; };

function anotar(reg) {
  const suelta = resto[0], archivo = suelta && !/^\d+$/.test(suelta), entran = archivo ? ideasDe(suelta) : [{ ...(suelta && { n: +suelta }), ...deOpciones() }];
  if (!archivo && !Object.keys(entran[0]).some((k) => k !== 'n')) throw new Error('No dijiste que anotar. Pasa un archivo con las ideas, o un numero y los campos: anotar 4 --estado usada --fecha 2027-02-05');
  if (archivo && (op.para || op.fecha)) for (const x of entran) { x.para ??= texto(op.para); x.fecha ??= texto(op.fecha); }
  const marca = marcaONada(), tocadas = [], nuevas = [], errores = [], avisos = []; let mal = 0, sig = Math.max(0, ...reg.ideas.map((i) => i.n)) + 1;
  const todas = [...reg.ideas], libres = new Set(reg.ideas), pares = new Set(), par = (a, b) => [a.n, b.n].sort().join('-'); /* libres: las de antes, cada una para una sola de las que entran */
  for (const e of entran) {
    if (!e || typeof e !== 'object') throw new Error('Cada idea va entre llaves: { "para": "clientes", "titulo": "...", "premisa": "..." }');
    const vieja = e.n !== undefined ? todas.find((i) => i.n === +e.n) : yaEsta(acomodar(e), [...libres]); if (e.n !== undefined && !vieja) throw new Error(`No hay una idea ${e.n} para completar. Si es nueva, saca el "n": el numero lo pongo yo.`);
    const x = acomodar(vieja ? { ...juntar(vieja, e), n: vieja.n } : { n: sig++, estado: 'propuesta', ...e, anotada: iso(new Date()) }); libres.delete(vieja); if (!vieja) nuevas.push(x.n);
    const r = revisar(x, marca), nombre = `${x.n} "${corto(x.titulo || 'sin titulo', 40)}"`; if (r.error.length) { errores.push(`${vieja ? nombre : `"${corto(x.titulo || x.premisa || 'sin titulo', 40)}"`}: ${r.error.map((t) => t.replace(/\.$/, '')).join('; ')}`); continue; }
    if (vieja) todas[todas.indexOf(vieja)] = x; else todas.push(x); tocadas.push(x);
    if (vieja && e.n === undefined && vieja.fecha && x.fecha !== vieja.fecha) avisos.push(['OJO', nombre, `ya estaba, y cambia de fecha: del ${dm(leerFecha(vieja.fecha))} al ${dm(leerFecha(x.fecha))}. Si es otra pieza, cambiale el titulo`]);
    if (x.estado === 'propuesta' && (!vieja || e.premisa || e.remate)) for (const p of parecidas(x, todas).filter((p) => (p.idea.n < x.n || vieja) && !pares.has(par(p.idea, x))).slice(0, 2)) { pares.add(par(p.idea, x)); avisos.push(['OJO', nombre, `${avisoParecida(p)} ${quehacer(p)}`]); }
    r.mal.forEach((m) => avisos.push(['MAL', nombre, m])); r.ojo.forEach((m) => avisos.push(['OJO', nombre, m])); mal += r.mal.length;
  }
  if (errores.length) { console.error(plano(`ERROR No anote nada: corregi esto y volve a correr.\n  ${errores.join('\n  ')}`)); return 1; }
  const de = (que, l) => l.length && (l.length === 1 ? `${que} la ${l[0].n}: ${l[0].titulo} (${l[0].estado}).` : `${que}s ${l.length}: ${l.map((x) => x.n).join(', ')}.`);
  reg.ideas = todas; salvar(reg); decir([de('Anotada', tocadas.filter((x) => nuevas.includes(x.n))), de('Actualizada', tocadas.filter((x) => !nuevas.includes(x.n))), `Registro: ${cerca(reg.archivo)}`].filter(Boolean).join(' '));
  for (const [n, q, m] of avisos) decir(`  ${n}  ${q}: ${m}${/[.)]$/.test(m) ? '' : '.'}`);
  const viejas = tocadas.filter((x) => x.estado === 'propuesta' && fichasDe(reg, x).length).map((x) => x.n).sort((a, b) => a - b);
  decir(`Para verlas en la grilla, volve a correr calendario.mjs con el archivo del plan${viejas.length ? `, y despues ficha.mjs: ${viejas.length === 1 ? `la ficha ${viejas[0]} quedo` : `las fichas ${viejas.join(', ')} quedaron`} con lo de antes` : ''}.`); return mal ? 2 : 0;
}

/* ---------- lo publicado y sus numeros ---------- */
const medio = (l) => { const s = l.filter(Number.isFinite).sort((a, b) => a - b), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : NaN; };
const veces = (v, h) => (Number.isFinite(v) && h > 0 ? `${(v / h).toFixed(1).replace('.', ',')}x` : '-');
function usadas(reg) {
  const para = op.para && publico(op.para); if (op.para && !para) throw new Error('--para es clientes o duenos.');
  const l = reg.ideas.filter((i) => (op.todas || i.estado === 'usada') && (!para || i.para === para)).sort((a, b) => String(a.fecha || '9').localeCompare(String(b.fecha || '9')) || a.n - b.n);
  if (!l.length) { decir(reg.ideas.length ? 'No hay ideas usadas todavia. Con --todas se ven tambien las propuestas y las descartadas.' : `El registro esta vacio (${cerca(reg.archivo)}). Anota primero lo que ya publicaron, asi no se repite.`); return 0; }
  for (const p of ['clientes', 'duenos']) { const s = l.filter((i) => i.para === p); if (s.length) decir(`Para ${p}: ${s.length}\n${s.map((i) => '  ' + linea(i)).join('\n')}`); }
  for (const p of ['clientes', 'duenos']) {
    const c = l.filter((i) => i.para === p && i.numeros?.vistas > 0); if (!c.length) continue; if (c.length < 3) { decir(`Con numeros hay ${c.length} para ${p}: hacen falta 3 o mas para comparar.`); continue; }
    const tasa = (i, k) => (Number.isFinite(i.numeros[k]) ? (i.numeros[k] * 1000) / i.numeros.vistas : NaN), h = { vistas: medio(c.map((i) => i.numeros.vistas)) }; for (const k of ['reenvios', 'guardados', 'comentarios', 'seguidores']) h[k] = medio(c.map((i) => tasa(i, k)));
    const pc = (v) => (Number.isFinite(v) ? `${Math.round(v)}%` : '-'), del = (l, k) => medio(l.map((i) => i.numeros[k] ?? NaN)), comun = [`${Math.round(h.vistas)} vistas`, ...[['tres', 'pasa los 3 s'], ['final', 'llega al final']].filter(([k]) => Number.isFinite(del(c, k))).map(([k, q]) => `${pc(del(c, k))} ${q}`)];
    decir(`\nNumeros para ${p}. Lo habitual de la cuenta: ${comun.join(', ')}. 1,0x es lo habitual; reenvios, guardados y comentarios se comparan cada mil vistas.`); decir('    n   vistas  a los 3 s  al final  reenvios  guardados  comentarios  mensajes  pieza');
    for (const i of [...c].sort((a, b) => b.numeros.vistas - a.numeros.vistas)) decir(`  ${String(i.n).padStart(3)}  ${veces(i.numeros.vistas, h.vistas).padStart(6)}  ${pc(i.numeros.tres).padStart(9)}  ${pc(i.numeros.final).padStart(8)}  ${veces(tasa(i, 'reenvios'), h.reenvios).padStart(8)}  ${veces(tasa(i, 'guardados'), h.guardados).padStart(9)}  ${veces(tasa(i, 'comentarios'), h.comentarios).padStart(11)}  ${String(i.numeros.mensajes ?? '-').padStart(8)}  ${corto(i.titulo, 40)}`);
    for (const [campo, que] of [['mecanismo', 'mecanismo'], ['formato', 'formato']]) {
      const g = Object.entries(Object.groupBy(c.filter((i) => i[campo]), (i) => i[campo])).sort((a, b) => b[1].length - a[1].length), bien = g.filter(([, v]) => v.length > 2), pocas = g.filter(([, v]) => v.length < 3); if (g.length < 2) continue;
      decir(`  Por ${que}`); for (const [k, v] of bien) decir(`    ${k}, ${v.length} piezas: vistas ${veces(medio(v.map((i) => i.numeros.vistas)), h.vistas)}, reenvios ${veces(medio(v.map((i) => tasa(i, 'reenvios'))), h.reenvios)}, guardados ${veces(medio(v.map((i) => tasa(i, 'guardados'))), h.guardados)}, llega al final ${pc(del(v, 'final'))}`);
      if (pocas.length) decir(`    con menos de 3 piezas, no alcanza para decidir: ${pocas.map(([k]) => k).join(', ')}`);
    }
  } return 0;
}

comando(() => {
  if (!VERBOS.includes(verbo)) { console.log(USO); return 1; }
  const reg = abrir(corte ? op._[0] : 'plan');
  if (verbo === 'anotar') { if (!resto[0] && Object.keys(op).length < 2) { console.log(USO); return 1; } return anotar(reg); }
  if (verbo === 'usadas') return usadas(reg);
  if (verbo === 'parecidas') {
    const q = resto.join(' '); if (!q) { console.log(USO); return 1; }
    const l = /^\d+$/.test(q) ? [buscarIdea(reg, q)] : /\.json$/i.test(q) ? ideasDe(q) : [{ titulo: '', premisa: q, para: texto(op.para) }]; let sueltas = 0;
    for (const x of l) { const misma = x.titulo && !x.n && yaEsta(acomodar(x), reg.ideas), p = parecidas(x, [...reg.ideas.filter((i) => i !== misma), ...l.slice(0, l.indexOf(x)).map((y, i) => ({ n: y.n ?? `${i + 1} de esta tanda`, estado: 'propuesta', ...y }))]); sueltas += p.filter((y) => !y.serie).length; decir(`${x.titulo || corto(x.premisa, 60)}: ${p.length ? '' : `nada parecido entre ${reg.ideas.length} anotadas.`}`); p.slice(0, 4).forEach((y) => decir(`  OJO  ${avisoParecida(y)}${y.serie ? ` ${quehacer(y)}` : ''}`)); }
    if (sueltas) decir('Si es a proposito, que sea una serie: pone el mismo "serie" en las dos. Si no, cambia el conflicto, el lugar o quien gana.'); return 0;
  }
  const x = buscarIdea(reg, resto[0]); if (!texto(op.motivo)) throw new Error('Falta el motivo: --motivo "..." asi nadie la vuelve a proponer sin saber por que se saco.');
  Object.assign(x, { estado: 'descartada', motivo: op.motivo }); delete x.fecha; salvar(reg); const sobra = fichasDe(reg, x); decir(`Sacada la ${x.n}: ${x.titulo}. Queda anotada como descartada; para recuperarla, anotar ${x.n} --estado propuesta.${sobra.length ? ` Ya no va: ${sobra.join(', ')}.` : ''}`); return 0;
});
