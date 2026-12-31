#!/usr/bin/env node
// plan.mjs: el plan de un video con tomas generadas, antes de gastar nada.
//   node plan.mjs nuevo videos/mi-video/plan.json     crea la carpeta con un plan de ejemplo para cambiar
//   node plan.mjs revisar videos/mi-video/plan.json   busca lo que va a salir mal
//   node plan.mjs costo videos/mi-video/plan.json     cuanto sale, con los intentos incluidos (--por-mes 4: cuatro videos asi por mes, con cada herramienta)
//   node plan.mjs pedidos videos/mi-video/plan.json   escribe salida/pedidos.html y salida/pedidos.md, listos para copiar
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ascii, avisar, comando, corto, cuanto, fecha, guardar, limpio, mostrar, opciones, plata, slug, varios } from './comun/ayudas.mjs';
import { escribir } from './comun/hoja.mjs';
import { leerMarca } from './comun/marca.mjs';
import { deUnaVez } from './comun/pedido.mjs';
import { revisarPlan } from './comun/reglas.mjs';
import { TIPOS, conIA, contacto, leerPlan } from './comun/tomas.mjs';

const USO = 'Uso: node plan.mjs nuevo|revisar|costo|pedidos <plan.json> [--por-mes videos]';
const EJEMPLO = join(dirname(fileURLToPath(import.meta.url)), '../assets/plan-ejemplo.json');
const decir = (t) => console.log(limpio(t));

function nuevo(destino) {
  const f = /\.json$/i.test(destino) ? resolve(destino) : join(resolve(destino), 'plan.json'), carpeta = dirname(f);
  if (existsSync(f)) throw new Error(`Ya hay un plan en "${mostrar(f)}". No lo toque. Para empezar otro, elegi otra carpeta.`);
  let t = readFileSync(EJEMPLO, 'utf8'); const dato = contacto(leerMarca(carpeta));
  t = t.replace('"nombre": "el-viaje-de-tito"', () => `"nombre": ${JSON.stringify(slug(basename(carpeta)))}`); if (dato) t = t.replace('"dato": ""', () => `"dato": ${JSON.stringify(dato)}`);
  for (const d of ['imagenes', 'tomas']) mkdirSync(join(carpeta, d), { recursive: true }); guardar(f, t);
  console.log(`Listo: ${mostrar(f)}\nEs un ejemplo entero, de un negocio inventado: cambia el personaje, los lugares, la luz y las tomas por los de esta historia.\nLas fotos propias van en imagenes/ y los videos en tomas/. Despues: node plan.mjs revisar`);
}

const resumen = (p, total) => { const n = TIPOS.map((k) => [k, p.tomas.filter((t) => t.tipo === k).length]).filter(([, x]) => x).map(([k, x]) => `${x} ${k}`).join(', '); return `${p.nombre}: ${varios(p.tomas.length, 'toma')}, ${cuanto(total)} s (${n}). Con ${p.datos?.nombre || p.herramienta}, ${p.calidad}, cuenta ${p.cuenta}.`; };
function revisar(p, callado) {
  const { mal, ojo, total } = revisarPlan(p); decir(resumen(p, total));
  if (!callado) { const a = Math.max(...p.tomas.map((t) => t.id.length)); p.tomas.forEach((t) => decir(`  ${t.id.padEnd(a)}  ${t.tipo.padEnd(7)}  ${cuanto(t.dura || 0).padStart(3)} s  ${corto(t.que || t.pasos[0]?.texto || '', 78)}`)); }
  const r = avisar(mal, callado ? [] : ojo); if (!callado) decir(mal.length ? 'Arregla los MAL antes de pedir nada: cada intento fallido se paga igual.' : 'Sin errores. Sigue: node plan.mjs costo'); return r;
}

/* ---------- cuanto sale ---------- */
/* los segundos que pasan de 10 pueden costar otra cosa */
const cuesta = (d, calidad, s) => { const x = d.por_segundo[calidad]; return x == null ? null : x * Math.min(s, 10) + (d.despues_de_10?.[calidad] ?? x) * Math.max(0, s - 10); };
/* lo que no se usa en el dia se pierde: por eso se reparte intento por intento */
function dias(costos, porDia) { let d = 1, queda = porDia; for (const c of costos) { if (c > porDia) return null; if (c > queda) { d++; queda = porDia; } queda -= c; } return d; }
/* varios videos como este por mes, con cada herramienta: para elegir antes de pagar un plan */
function porMes(p, k) {
  const durs = p.tomas.filter(conIA).map((t) => t.dura || 0), filas = [];
  for (const d of Object.values(p.precios.herramientas)) {
    const cal = d.por_segundo['720p'] != null ? '720p' : Object.keys(d.por_segundo).find((c) => d.por_segundo[c] != null), [min, max] = d.dura.paga; if (!cal) { filas.push([d.nombre, '-', 'no publica cuantos creditos gasta por segundo']); continue; }
    if (durs.some((s) => s < min || s > max)) { filas.push([`${d.nombre}, ${cal}`, '-', `hace tomas de ${min} a ${max} s y el plan tiene de otra medida`]); continue; }
    const cada = durs.flatMap((s) => Array(p.vueltas).fill(cuesta(d, cal, s))), total = cada.reduce((x, y) => x + y, 0) * k; if (d.unidad !== 'creditos') { filas.push([`${d.nombre}, ${cal}`, plata(total, d.unidad), 'se paga lo que se usa']); continue; }
    const plan = d.planes.find((x) => x.creditos_por_mes >= total), gratis = p.cuenta === 'gratis' && d.planes.find((x) => x.creditos_por_dia), n = gratis && dias(Array(k).fill(cada).flat(), gratis.creditos_por_dia);
    filas.push([`${d.nombre}, ${cal}`, `${cuanto(total)} creditos`, [plan ? `${plan.nombre}, ${plata(plan.precio, plan.moneda)} por mes` : 'no entra en ningun plan', n && n <= 30 && `o sin pagar, generando ${varios(n, 'dia')} del mes`].filter(Boolean).join('; ')]);
  }
  const [a, b] = [0, 1].map((i) => Math.max(...filas.map((f) => ascii(f[i]).length))); decir(`\n${varios(k, 'video')} como este por mes, con ${varios(p.vueltas, 'intento')} por toma y sin contar las imagenes fijas:`); for (const f of filas) decir(`  ${ascii(f[0]).padEnd(a)}  ${ascii(f[1]).padStart(b)}  ${f[2]}`);
}
function costo(p, k) {
  const d = p.datos; if (!d) { avisar([`"herramienta": "${p.herramienta}" no esta en precios.json. Las que hay: ${Object.keys(p.precios.herramientas).join(', ')}.`], []); return 2; }
  const con = p.tomas.filter(conIA), v = p.vueltas, ojo = [], mal = [], errores = revisarPlan(p).mal.length, venc = p.precios.vence, vencio = !venc || new Date() > new Date(venc + 'T23:59:59');
  if (!con.length) { decir('No hay nada para generar: todas las tomas son para filmar. Sale cero.'); return 0; }
  const guia = d.por_segundo[p.calidad] == null ? p.precios.herramientas[d.referencia] : null, base = guia || d, q = base.unidad, usd = q !== 'creditos', di = (x) => (usd ? plata(x, q) : cuanto(x));
  if (!(p.calidad in base.por_segundo)) { avisar([`"calidad": "${p.calidad}" no existe en ${base.nombre}: ${Object.keys(base.por_segundo).join(', ')}.`], []); return 2; }
  decir(`${p.nombre}, con ${d.nombre}, en ${p.calidad}. Precios mirados el ${fecha(p.precios.verificado)}${p.precios.propio ? ` ("${mostrar(p.precios.archivo)}")` : ''}.\n`);
  const a = Math.max(12, ...con.map((t) => t.id.length)), W = usd ? 12 : 10, fila = (n, s, x, y) => decir(`  ${n.padEnd(a)}  ${s.padStart(5)}  ${x.padStart(W)}  ${y.padStart(W + 4)}`);
  fila('toma', 'seg.', usd ? 'una vez' : 'creditos', varios(v, 'intento')); const cada = con.map((t) => cuesta(base, p.calidad, t.dura || 0)); con.forEach((t, i) => fila(t.id, cuanto(t.dura || 0), di(cada[i]), di(cada[i] * v)));
  const una = cada.reduce((x, y) => x + y, 0), total = una * v; fila('total', cuanto(con.reduce((s, t) => s + (t.dura || 0), 0)), di(una), di(total)); console.log('');
  if (guia) ojo.push(`En ${d.nombre} no figura cuantos creditos gasta cada segundo. Estos numeros son de su API y sirven de guia: antes de generar, mira el costo que muestre la web.`);
  if (base.despues_de_10 && !(p.calidad in base.despues_de_10) && con.some((t) => t.dura > 10)) ojo.push(`No pude confirmar cuanto cuestan en ${p.calidad} los segundos que pasan de 10. Aca van al mismo precio que los primeros: mira el costo en pantalla, o acorta esa toma.`);
  const f = deUnaVez(p), imgs = f.personajes.reduce((s, x) => s + x.archivos.length, 0) + f.lugares.length + f.cuadros.length + f.finales.length;
  if (imgs) { if (d.por_imagen) decir(`Mas ${varios(imgs, 'imagen fija', 'imagenes fijas')} (fichas y primeros cuadros), con ${varios(v, 'intento')}: ${plata(imgs * v * d.por_imagen, d.unidad)}. Todo junto: ${plata(total + imgs * v * d.por_imagen, d.unidad)}.`); else decir(`Mas ${varios(imgs, 'imagen fija', 'imagenes fijas')} (fichas y primeros cuadros), que no estan en la cuenta.`); }
  let alcanza = false; if (!guia) for (const x of d.planes || []) {
    if (alcanza) break; // con el plan mas chico que alcanza ya esta: los de arriba son plata de mas
    if (x.creditos_por_dia) { if (p.cuenta !== 'gratis') continue; const n = dias(cada.flatMap((c) => Array(v).fill(c)), x.creditos_por_dia); if (n) decir(`Sin suscripcion (${x.creditos_por_dia} creditos por dia, no se juntan): ${n > 1 ? `unos ${n} dias de generar de a poco` : 'entra en un dia'}, sin pagar.`); else mal.push(`Sin suscripcion hay ${x.creditos_por_dia} creditos por dia y una toma sola cuesta mas. Acortala.`); }
    else { const n = Math.ceil(total / x.creditos_por_mes), s = x.creditos_por_mes - total; alcanza = n === 1; decir(`${x.nombre} (${x.creditos_por_mes} creditos por mes, ${plata(x.precio, x.moneda)}${x.segun_terceros ? ', segun un tercero' : ''}): ${n === 1 ? `entra en un mes y sobran ${cuanto(s)}` : `no entra en un mes, harian falta ${n}`}.`); }
  }
  else for (const x of d.planes || []) decir(`${x.nombre}: ${x.creditos_por_mes} creditos por mes, ${plata(x.precio, x.moneda)}${x.segun_terceros ? ', segun un tercero' : ''}.`);
  const barata = '360p' in base.por_segundo && p.calidad !== '360p' && con.every((t) => t.dura <= 10) ? con.reduce((s, t) => s + cuesta(base, '360p', t.dura || 0) * v, 0) + una : null;
  if (barata != null && barata < total) { const x = p.cuenta === 'gratis' && !guia && (d.planes || []).find((y) => y.creditos_por_dia), n = x && dias([...con.flatMap((t) => Array(v).fill(cuesta(base, '360p', t.dura || 0))), ...cada], x.creditos_por_dia); decir(`Para gastar menos: los intentos en 360p y una sola vez en ${p.calidad} son ${di(barata)}${usd ? '' : ' creditos'}${n ? `, ${n > 1 ? `unos ${n} dias` : 'un dia'} sin pagar` : ''}. La de ${p.calidad} es otra generacion: sale parecida, no igual.`); }
  if (k) porMes(p, k);
  if (errores) ojo.push(`El plan todavia tiene ${varios(errores, 'error', 'errores')}: la cuenta puede cambiar al arreglarlos. Corre node plan.mjs revisar.`);
  if (vencio) ojo.push(`Estos precios se miraron el ${fecha(p.precios.verificado)}${venc ? ` y valian hasta el ${fecha(venc)}` : ''}: hay que mirarlos de nuevo antes de decir un numero. ${(d.mirar || []).join('  ')}  Con los datos nuevos, ${p.precios.propio ? `corregi "${mostrar(p.precios.archivo)}"` : `guarda una copia corregida de "${mostrar(p.precios.archivo)}" al lado del plan`}, con "verificado" y "vence" al dia.`);
  ojo.push(...(d.avisos || []), ...(p.cuenta === 'gratis' ? d.avisos_gratis || [] : [])); if (d.sin_gratis && p.cuenta === 'gratis') mal.push(`${d.sin_gratis} Pone "cuenta": "paga" si la persona ya la tiene o la aprobo.`);
  console.log(''); const r = avisar(mal, ojo); decir('Mostrale el total a la persona y espera el si antes de generar.'); return r;
}

function pedidos(p) {
  const r = revisar(p, true); if (r) { decir('No escribi los pedidos: primero hay que arreglar eso.'); return r; }
  const { l, md, html } = escribir(p); decir('En orden:'); l.forEach((g, i) => decir(`  ${i + 1}. ${g.titulo}: ${g.items.map((x) => x.titulo + (x.hecho ? ' (listo)' : '')).join('; ')}`));
  console.log(`\nPara la persona, con boton de copiar: ${mostrar(html)}\nEl mismo contenido en texto: ${mostrar(md)}`); return 0;
}

comando(() => {
  const op = opciones(process.argv.slice(2), ['por-mes'], [], USO), que = op._.find((x) => /^(nuevo|revisar|costo|pedidos)$/.test(x)), archivo = op._.find((x) => x !== que);
  if (!que || !archivo) { console.log(`${USO}\n  nuevo     crea la carpeta con un plan de ejemplo para cambiar\n  revisar   busca lo que va a salir mal, antes de pagarlo\n  costo     cuanto sale, con los intentos incluidos (--por-mes 4: cuatro videos asi por mes, con cada herramienta)\n  pedidos   escribe salida/pedidos.html y salida/pedidos.md, listos para copiar`); return 1; }
  if (/\.[a-z]\w{1,4}$/i.test(archivo) && !/\.json$/i.test(archivo) && !(existsSync(archivo) && statSync(archivo).isDirectory())) throw new Error(`Esperaba un plan .json y llego "${archivo}".`);
  const k = op['por-mes'] == null ? 0 : Number(op['por-mes']); if (op['por-mes'] != null && !(Number.isInteger(k) && k > 0 && k <= 100)) throw new Error('--por-mes lleva cuantos videos se hacen por mes. Por ejemplo, --por-mes 4');
  if (que === 'nuevo') return nuevo(archivo); const p = leerPlan(archivo); return que === 'revisar' ? revisar(p) : que === 'costo' ? costo(p, k) : pedidos(p);
});
