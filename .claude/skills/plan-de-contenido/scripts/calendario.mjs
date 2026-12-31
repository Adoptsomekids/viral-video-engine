#!/usr/bin/env node
// calendario.mjs: arma la grilla de publicaciones con los feriados y las fechas utiles de Argentina, y la completa con las ideas anotadas.
//   node calendario.mjs --desde 2027-02-01 --hasta 2027-02-28 [--por-semana 3 | --dias "lun,mie,vie"] [--rubro heladeria] [--pais Argentina] [--para clientes|duenos] [--negocio "Heladeria Copo" --contacto "@heladeriacopo"] [--salida plan/2027-02.md] [--ics]
//   node calendario.mjs plan/2027-02.md      rehace ese plan con las ideas que se anotaron despues; lo escrito fuera de las marcas no se toca
//   node calendario.mjs --probar             compara las reglas con los calendarios publicados que trae fechas.json
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { busca, cerca, comando, corto, cuantas, guardar, opciones, plano, slug, texto } from './comun/basico.mjs';
import { corta, DATOS, DIAS, dm, entre, fecha, fechasEntre, finesLargos, iso, leerFecha, leerPropias, mas, MESES, porRegla, rubroDe, soloPropias, tramo } from './comun/fechas.mjs';
import { hoja } from './comun/hoja.mjs';
import { leerMarca } from './comun/marca.mjs';
import { abrir, CONTACTO, faltantes, INICIO, nombrePublico, publico, seFilma, sinContacto, SKILLS, textoCompleto } from './comun/registro.mjs';

const USO = 'Uso: node calendario.mjs --desde 2027-02-01 --hasta 2027-02-28 [--por-semana 3 | --dias "lun,mie,vie"] [--rubro heladeria] [--pais Argentina] [--para clientes|duenos] [--salida plan/2027-02.md] [--ics] | <plan.md ya armado> [--ics] | --probar\n  Si no hay kit de marca: --negocio "Nombre" --contacto "@usuario, o por donde se pide"';
/* los dias si no los eligen. Es oficio: el que compra piensa en el fin de semana; el duenio mira cuando el local esta tranquilo. Distintos a proposito, por si los dos planes van en la misma cuenta */
const TODOS = 'lun,mar,mie,jue,vie,sab,dom', REPARTO = {
  clientes: { 1: 'vie', 2: 'mar,vie', 3: 'lun,mie,vie', 4: 'lun,mie,vie,dom', 5: 'lun,mar,jue,vie,dom', 6: 'lun,mar,mie,jue,vie,dom', 7: TODOS },
  duenos: { 1: 'jue', 2: 'lun,jue', 3: 'lun,mie,jue', 4: 'lun,mar,mie,jue', 5: 'lun,mar,mie,jue,vie', 6: 'lun,mar,mie,jue,vie,sab', 7: TODOS },
};
const FIN = '<!-- calendario: fin -->', decir = (t) => console.log(plano(t));
const mayus = (t) => t.replace(/^./, (c) => c.toUpperCase()), celda = (t) => String(t ?? '').replace(/\|/g, '/').replace(/\s*\n\s*/g, ' ');
const DE_COMERCIOS = /\b(sistema|software|programa|aplicacion|proveedor|distribuidor|insumo|maquina|equipamiento|asesor|consultor|estudio contable)\w* (para|de|a)\b/;
const vende = (x) => /venta|rubro/.test(x.tipo) && !x.cuidado, lunesDe = (f) => +mas(f, -((f.getUTCDay() + 6) % 7));

function probar() {
  let bien = 0; const mal = [];
  for (const x of DATOS.fechas) for (const [a, p] of Object.entries(x.anios || {})) { const r = porRegla(x, +a)[0]; if (!r || Array.isArray(p)) continue; const va = typeof p === 'string' ? p : p.fecha, dio = [r.desde, r.hasta].map((f) => iso(f).slice(5)); if (va === (dio[0] === dio[1] ? dio[0] : dio.join('/'))) bien++; else mal.push(`${x.nombre} ${a}: la regla da ${[...new Set(dio)].join(' al ')} y lo publicado dice ${va}`); }
  decir(`${bien} fechas de ${Object.keys(DATOS.listas).join(' y ')}: la regla da lo mismo que lo publicado.`); mal.forEach((m) => decir(`  OJO  ${m}. Vale lo publicado${/Comercio/.test(m) ? ' (se corre por acuerdo)' : ''}.`)); return 0;
}

function diasDe(op, para) {
  const n = op['por-semana'] === undefined ? null : Number(texto(op['por-semana'])); if (n !== null && !REPARTO[para][n]) throw new Error('--por-semana va de 1 a 7.');
  if (!texto(op.dias)) return { nombres: REPARTO[para][n || 3].split(','), ojo: null };
  const nombres = [...new Set(op.dias.split(/[\s,;]+/).filter((d) => d && d !== 'y').map((d) => busca(d).slice(0, 3)))]; const malo = nombres.find((d) => !DIAS.some((x) => busca(x) === d)); if (malo) throw new Error(`--dias: no conozco "${malo}". Van asi: lun, mar, mie, jue, vie, sab, dom.`);
  return { nombres, ojo: n && n !== nombres.length ? `Pediste ${n} por semana y diste ${nombres.length} dias: uso los dias.` : null };
}

/* --salida puede ser una carpeta: "plan" quiere decir ahi adentro, no un plan.md al lado */
function archivoDe(salida, desde, para) {
  if (!salida) return undefined; const carpeta = /[\\/]$/.test(salida) || (existsSync(salida) && statSync(salida).isDirectory());
  return carpeta ? join(salida, `${iso(desde).slice(0, 7)}${para === 'duenos' ? '-duenos' : ''}.md`).replace(/\\/g, '/') : salida.replace(/(\.(md|html|ics))?$/i, '.md');
}

function armar(op) {
  const desde = leerFecha(op.desde, '--desde'), hasta = leerFecha(op.hasta, '--hasta'), hoy = op.hoy ? leerFecha(op.hoy, '--hoy') : leerFecha(iso(new Date(Date.now() - new Date().getTimezoneOffset() * 6e4)), 'hoy');
  if (hasta < desde) throw new Error('--hasta es anterior a --desde: dalas vuelta.'); if (entre(desde, hasta) > 186) throw new Error('Es mucho de una vez: arma hasta seis meses por archivo.');
  const pedida = texto(op.salida), reg = abrir(pedida ? dirname(archivoDe(pedida, desde)) : 'plan'), marca = leerMarca(), avisos = [], ojo = (t) => avisos.push(t);
  const publicos = new Set(reg.ideas.filter((i) => i.estado !== 'descartada').map((i) => i.para)), para = op.para ? publico(op.para) : publicos.size === 1 ? [...publicos][0] : 'clientes'; if (!para) throw new Error('--para es clientes o duenos.');
  const salida = archivoDe(pedida, desde, para), { nombres, ojo: od } = diasDe(op, para); if (od) ojo(od);
  if (!op.para && publicos.size > 1) ojo('Hay ideas para clientes y para duenos: esta grilla es la de clientes. La otra va aparte, con --para duenos y otro archivo.');
  const pais = texto(op.pais) || marca?.pais || '', afuera = !!pais && busca(pais) !== 'argentina'; if (afuera) soloPropias(); else if (!pais) ojo('Puse los feriados de Argentina porque nadie dijo el pais. Si el negocio es de otro lado, suma --pais.');
  const dicho = texto(op.rubro) || marca?.rubro || '', rubro = rubroDe(dicho); if (afuera) { /* las del rubro tambien son de aca */ } else if (!dicho) ojo('Sin --rubro van solo las fechas generales.'); else if (!rubro) ojo(`No tengo fechas propias de "${dicho}": van las generales. Si conoces una, sumala en ${cerca(reg.carpeta)}/fechas-propias.json.`);
  if (!op.para && para === 'clientes' && DE_COMERCIOS.test(busca(marca?.rubro || dicho))) ojo(`El rubro es "${marca?.rubro || dicho}". Si el video es para vender a otros comercios, suma --para duenos.`);
  /* al que compra se le habla en los dias previos; el duenio tiene que preparar stock y turnos, asi que se le habla antes */
  const [justo, lejos] = para === 'duenos' ? [7, 21] : [0, 5];
  const propias = leerPropias(reg.carpeta), { fechas, pendientes } = fechasEntre(desde, hasta, { rubro, propias }), despues = fechasEntre(mas(hasta, 1), mas(hasta, Math.max(14, lejos)), { rubro, propias }).fechas.filter((x) => x.desde > hasta && x.tipo !== 'no laborable');
  if (afuera && !propias.some((p) => /feriado/.test(p.tipo || ''))) ojo(`Las fechas que traigo son de Argentina y para ${pais} no use ninguna. Busca sus feriados y sus fechas de venta en una pagina oficial y anotalos en ${cerca(reg.carpeta)}/fechas-propias.json, cada uno con "tipo" ("feriado" o "venta") y "fuente". Despues volve a correr esto.`);
  const delicado = (f) => fechas.find((x) => x.cuidado && f >= x.desde && f <= x.hasta), enRango = (f) => f >= desde && f <= hasta;

  /* los huecos: los dias elegidos, corriendo los que caen en una fecha que no es para chistes ni promos */
  let filas = []; for (let f = desde; f <= hasta; f = mas(f, 1)) if (nombres.includes(busca(DIAS[f.getUTCDay()]))) filas.push({ f });
  if (!filas.length) throw new Error('En ese periodo no cae ninguno de esos dias: agranda las fechas o cambia --dias.');
  for (const r of filas) {
    const x = delicado(r.f); if (!x) continue; const aire = (f) => Math.min(...filas.filter((o) => o !== r).map((o) => Math.abs(entre(o.f, f))), 9);
    const a = [1, -1, 2, -2].map((n) => mas(r.f, n)).filter((f) => enRango(f) && !delicado(f) && aire(f) > 0).sort((p, q) => aire(q) - aire(p))[0]; if (a) Object.assign(r, { corrida: r.f, por: x, f: a });
  }
  /* las ideas con fecha entran en su dia; si ese dia no tenia hueco, ocupan el mas cercano de la semana, para no sumar trabajo sin querer */
  const mias = reg.ideas.filter((i) => i.para === para && i.estado !== 'descartada' && i.fecha && enRango(leerFecha(i.fecha, `la idea ${i.n}`))), sueltas = [];
  for (const i of mias) { const d = +leerFecha(i.fecha), r = filas.find((o) => !o.idea && +o.f === d) || filas.find((o) => !o.idea && +o.corrida === d); if (r) { r.idea = i; if (+r.f !== d) { r.f = r.corrida; delete r.corrida; } } else sueltas.push(i); }
  for (const i of sueltas) { const d = leerFecha(i.fecha), r = filas.filter((o) => !o.idea && lunesDe(o.f) === lunesDe(d)).sort((a, b) => Math.abs(a.f - d) - Math.abs(b.f - d))[0]; if (r) Object.assign(r, { f: d, idea: i, corrida: undefined }); else filas.push({ f: d, idea: i }); }
  filas.sort((a, b) => a.f - b.f);
  for (const x of [...fechas, ...despues].filter(vende)) { const r = filas.findLast((o) => entre(o.f, x.desde) >= justo && entre(o.f, x.desde) <= lejos); if (r) (r.cerca ??= []).push(x); else if (x.desde > mas(desde, justo) && x.desde <= hasta) ojo(`${x.nombre} (${tramo(x)}) no tiene una publicacion ${justo ? `entre ${justo} y ${lejos} dias antes` : 'en los dias previos'}: corre una o suma un dia.`); }
  /* una foto se saca la vispera aunque haya feriado; lo demas, con fecha atada, no se puede correr y lleva mas margen */
  for (const r of filas) { const s = r.idea?.skill; r.antes = mas(r.f, -((SKILLS[s] ?? 4) + (r.cerca && s !== 'a mano' ? 3 : 0))); r.hacer = r.idea?.estado === 'usada' ? 'publicada' : r.f < hoy ? 'se pasó la fecha' : r.antes <= hoy ? 'ya' : `a más tardar el ${corta(r.antes)}`; }

  const llenas = [...Map.groupBy(filas.filter((r) => !r.corrida), (r) => lunesDe(r.f))].filter(([, v]) => v.length > nombres.length); /* lo que corrio el calendario no cuenta */
  if (llenas.length) ojo(`${llenas.length === 1 ? 'La semana' : 'Las semanas'} del ${llenas.map(([l, v]) => `${corta(new Date(l))} (${v.length})`).join(', ')} ${llenas.length === 1 ? 'tiene' : 'tienen'} mas de lo que pediste, ${nombres.length} por semana: corre una a otra semana, o devolvela al banco con ideas.mjs anotar <numero> --fecha nada.`);
  for (const r of filas) if (r.corrida) ojo(`El ${corta(r.corrida)} es ${r.por.nombre}: pase esa publicacion al ${corta(r.f)}.`);
  for (const r of filas) { const x = r.idea && delicado(r.f); if (x) ojo(`La ${r.idea.n} "${r.idea.titulo}" sale el ${corta(r.f)}, ${x.nombre}. ${x.cuidado} Si no es sobre eso, cambiale la fecha.`); }
  filas.reduce((a, b) => { const i = a.idea, j = b.idea; if (i && j && i.mecanismo && busca(i.mecanismo) === busca(j.mecanismo) && !(i.serie && i.serie === j.serie)) ojo(`La ${i.n} y la ${j.n} van seguidas y son del mismo tipo (${i.mecanismo}): separalas.`); return b; });
  const ya = filas.filter((r) => r.hacer === 'ya'); if (ya.length) ojo(`${ya.length === 1 ? 'Una publicacion ya tiene que estar en marcha' : `${ya.length} publicaciones ya tienen que estar en marcha`} (${ya.map((r) => corta(r.f)).join(', ')}): empeza por ahi, o hacelas a mano con una foto.`);
  if (hasta < hoy) ojo('Ese periodo ya paso: fijate el anio.'); else for (const r of filas) if (r.idea && r.hacer === 'se pasó la fecha') ojo(`La ${r.idea.n} "${r.idea.titulo}" era para el ${corta(r.f)} y no figura como publicada: anotala con --estado usada, o cambiale la fecha.`);
  /* los dos planes suelen salir por la misma cuenta */
  for (const r of filas) { const o = r.idea?.estado === 'propuesta' && reg.ideas.find((i) => i.para !== para && i.estado === 'propuesta' && i.fecha === iso(r.f)); if (o) ojo(`El ${corta(r.f)} tambien sale la ${o.n} "${o.titulo}", para ${o.para}. Si van en la misma cuenta, corre una un dia.`); }
  const faltaContacto = sinContacto(marca, texto(op.contacto), filas.flatMap((r) => r.idea || [])); if (faltaContacto) ojo(`Falta ${CONTACTO}. Preguntalo y ${marca ? 'completa "contacto" en marca/marca.json' : 'volve a correr sumando --contacto "@..."'}.`);
  const mesEntero = desde.getUTCDate() === 1 && +mas(hasta, 1) === +fecha(desde.getUTCFullYear(), desde.getUTCMonth() + 2, 1), titulo = mesEntero ? `${mayus(MESES[desde.getUTCMonth()])} ${desde.getUTCFullYear()}` : `Del ${dm(desde)}${desde.getUTCFullYear() < hasta.getUTCFullYear() ? `/${desde.getUTCFullYear()}` : ''} al ${dm(hasta)}/${hasta.getUTCFullYear()}`;
  const banco = reg.ideas.filter((i) => i.para === para && i.estado === 'propuesta' && !i.fecha), conIdea = filas.filter((r) => r.idea);
  return { titulo, negocio: marca?.nombre || texto(op.negocio) || '', marca, faltaContacto, para, rubro, desde, hasta, hoy, nombres, filas, conIdea, fechas, pendientes, despues, largos: finesLargos(desde, hasta, propias), banco, avisos, reg, salida };
}

/* ---------- el .md: lo que esta entre las marcas se rehace; lo de afuera es de la persona ---------- */
const fuenteMd = ([n, u]) => (u ? `[${n}](${u})` : n), conQue = (i) => (i ? [i.skill || 'sin decidir', i.dura && `${i.dura} s`].filter(Boolean).join(', ') : ''), cercaDe = (r) => (r.cerca || []).map((x) => `${x.nombre}, ${corta(x.desde)}${x.estado === 'a confirmar' ? ' (a confirmar)' : ''}`).join('; ');
function md(m, params) {
  const l = [`<!-- calendario: inicio ${params} -->`, `_De acá hasta la marca de cierre se arma solo con las ideas anotadas: lo que escribas a mano, abajo de esa marca._`, '', `Para ${nombrePublico(m.para)}${m.negocio ? ` de ${m.negocio}` : ''}. ${cuantas(m.filas.length)}, ${m.conIdea.length} con idea.`, '', '| Día | Pieza | Con qué se hace | Hacerla | Fecha que se viene |', '|---|---|---|---|---|'];
  for (const r of m.filas) l.push(`| ${corta(r.f)}${r.idea?.hora ? `, ${r.idea.hora}` : ''} | ${r.idea ? `**${r.idea.n}. ${celda(r.idea.titulo)}**${r.idea.serie ? ` (${celda(r.idea.serie)}${r.idea.capitulo ? ` ${r.idea.capitulo}` : ''})` : ''}` : '_hueco_'} | ${conQue(r.idea)} | ${r.hacer} | ${celda(cercaDe(r))} |`);
  l.push('', `Días de margen, por oficio y no por una medición: ${Object.entries(SKILLS).map(([k, v]) => `${v} con ${k === 'a mano' ? 'una foto o un texto' : `\`${k}\``}`).join(', ')}. Si va atada a una fecha, 3 más, salvo las fotos.`, '', '## Fechas del período', '', '| Cuándo | Qué | Estado | De dónde sale |', '|---|---|---|---|');
  for (const x of m.fechas) l.push(`| ${tramo(x)} | ${celda(x.nombre)}${/feriado|laborable/.test(x.tipo) ? ` (${x.tipo})` : ''}${x.cuidado || x.nota ? `. ${celda(x.cuidado || x.nota)}` : ''} | ${x.estado} | ${x.estado === 'calculado' ? `${mayus(x.como)}. ` : ''}${fuenteMd(x.fuente)} |`);
  if (!m.fechas.length) l.push('| | Ninguna | | |');
  if (m.largos.length) l.push('', `Fines de semana largos: ${m.largos.map((x) => `${tramo(x)}${x.optativo ? ' (con un día no laborable: cada negocio decide)' : ''}`).join('; ')}. Avisá si abren y hasta qué hora.`);
  if (m.pendientes.length) l.push('', '**Sin fecha todavía**', '', ...m.pendientes.map((x) => `- ${x.nombre}${x.meses[0] === x.meses[1] ? `, suele ser en ${MESES[x.meses[0] - 1]}` : ''}. ${x.nota || ''} ${fuenteMd(x.fuente)}. Cuando salga, se anota en \`fechas-propias.json\` con \`"id": "${x.id}"\`.`));
  if (m.despues.length) l.push('', `**Justo después**: ${m.despues.map((x) => `${tramo(x)}, ${x.nombre}${x.estado === 'a confirmar' ? ' (a confirmar)' : ''}`).join('; ')}.`);
  const tomas = m.conIdea.filter((r) => seFilma(r.idea)); if (tomas.length) l.push('', '## Para filmar de una vez', ...tomas.flatMap((r) => ['', `**${r.idea.n}. ${r.idea.titulo}**, ${r.hacer}`, '', ...r.idea.tomas.map((t) => `- [ ] ${t}`)]));
  const falta = m.conIdea.filter((r) => r.idea.estado !== 'usada' && faltantes(r.idea).length); if (falta.length || m.faltaContacto) l.push('', '## Qué falta', '', ...(m.faltaContacto ? [`- [ ] **Para todos los videos**: ${CONTACTO}`] : []), ...falta.map((r) => `- [ ] **${r.idea.n}. ${r.idea.titulo}**: ${faltantes(r.idea).join('; ')}`));
  const listos = m.conIdea.filter((r) => textoCompleto(r.idea.textos)); if (listos.length) l.push('', '## Textos para copiar', ...listos.flatMap((r) => ['', `### ${corta(r.f)}: ${r.idea.n}. ${r.idea.titulo}`, '', '```text', textoCompleto(r.idea.textos), '```', ...(r.idea.textos.estado ? ['', 'Estado de WhatsApp:', '', '```text', r.idea.textos.estado, '```'] : [])]));
  if (m.banco.length) l.push('', '## En el banco, sin fecha', '', ...m.banco.map((i) => `- ${i.n}. **${i.titulo}**: ${i.premisa}`));
  return [...l, '', FIN].join('\n');
}

/* ---------- .ics: dias enteros, para importar en el calendario del telefono ---------- */
function ics(m) {
  const e = (t) => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'), d = (f) => iso(f).replace(/-/g, ''), sello = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), vistos = {}, l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//plan-de-contenido//calendario//ES', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${e(`Publicaciones${m.negocio ? ` de ${m.negocio}` : ''} (${nombrePublico(m.para)})`)}`];
  /* el UID es lo que evita repetir al importar de nuevo: el de una pieza es su numero en ese negocio, asi se corre si cambia de dia; el de un feriado sirve para todos los planes */
  const casa = slug(m.negocio), de = { publicar: `-${m.para}-${casa}`, hacer: `-${m.para}-${casa}`, propia: `-${casa}` };
  const poner = (tipo, desde, hasta, titulo, nota, hora, n) => { const id = `${tipo}-${n ? `idea-${n}` : iso(desde)}`, k = (vistos[id] = (vistos[id] || 0) + 1); l.push('BEGIN:VEVENT', `UID:${id}-${k}${de[tipo] || ''}@plan-de-contenido`, `DTSTAMP:${sello}`, ...(hora ? [`DTSTART:${d(desde)}T${hora.padStart(5, '0').replace(':', '')}00`, 'DURATION:PT15M'] : [`DTSTART;VALUE=DATE:${d(desde)}`, `DTEND;VALUE=DATE:${d(mas(hasta, 1))}`]), `SUMMARY:${e(titulo)}`, ...(nota ? [`DESCRIPTION:${e(nota)}`] : []), 'TRANSP:TRANSPARENT', 'END:VEVENT'); };
  for (const r of m.filas) {
    const i = r.idea; if (i?.estado === 'usada') continue; const t = i ? i.titulo : 'falta elegir la idea';
    poner('publicar', r.f, r.f, `Publicar: ${t}`, [textoCompleto(i?.textos), cercaDe(r) && `Se viene: ${cercaDe(r)}`].filter(Boolean).join('\n\n'), i?.hora, i?.n);
    if (r.antes >= m.hoy) poner('hacer', r.antes, r.antes, `Hacer: ${t}`, `Sale el ${corta(r.f)}.${i && faltantes(i).length ? ` Falta: ${faltantes(i).join('; ')}.` : ''}`, undefined, i?.n);
  }
  for (const x of m.fechas) poner(x.id, x.desde, x.hasta, `${x.nombre}${x.estado === 'confirmado' ? '' : ` (${x.estado})`}`, [x.cuidado, x.nota].filter(Boolean).join(' '));
  l.push('END:VCALENDAR');
  const parte = (t) => { const s = []; let r = '', n = 0; for (const c of t) { const b = Buffer.byteLength(c); if (n + b > 74) { s.push(r); r = ' '; n = 1; } r += c; n += b; } return [...s, r].join('\r\n'); };
  return l.map(parte).join('\r\n') + '\r\n';
}

const OPCIONES = ['desde', 'hasta', 'por-semana', 'dias', 'rubro', 'pais', 'para', 'negocio', 'contacto', 'salida', 'ics', 'probar', 'hoy'];
comando(() => {
  let op = opciones(process.argv.slice(2), ['ics', 'probar']); const rara = Object.keys(op).find((k) => k !== '_' && k !== 'help' && !OPCIONES.includes(k)); if (rara) throw new Error(`No conozco --${rara}. Van: ${OPCIONES.slice(0, -1).map((k) => `--${k}`).join(', ')}.`);
  if (op.probar) return probar();
  const viejo = op._[0]; if (viejo) {
    if (!existsSync(viejo)) throw new Error(`No encuentro ${viejo}. Para crear uno nuevo van --desde, --hasta y --salida.`);
    const p = INICIO.exec(readFileSync(viejo, 'utf8'))?.[1]; if (!p) throw new Error(`${viejo} no tiene la marca del calendario: no se con que fechas armarlo. Creala con --desde, --hasta y --salida.`);
    const guardadas = opciones(p.trim().split(/\s+/)); if (op['por-semana'] !== undefined && op.dias === undefined) delete guardadas.dias; /* piden otra cantidad: los dias de antes ya no valen */
    op = { ...guardadas, ...op, salida: viejo };
  }
  if (!op.desde && !op.hasta) { console.log(USO); return 1; }
  const m = armar(op), params = `--desde ${iso(m.desde)} --hasta ${iso(m.hasta)} --dias ${m.nombres.join(',')}${op.rubro || m.rubro ? ` --rubro ${texto(op.rubro) || m.rubro}` : ''} --para ${m.para}${['pais', 'negocio', 'contacto'].map((k) => (texto(op[k]) ? ` --${k} ${op[k]}` : '')).join('')}`;
  const antes = m.salida && existsSync(m.salida) ? readFileSync(m.salida, 'utf8').replace(/^\uFEFF/, '') : null, a = antes?.search(INICIO), b = antes?.indexOf(FIN); if (antes !== null) {
    if (a < 0 || b < a) throw new Error(`${m.salida} ya existe y no tiene las marcas del calendario: no lo piso. Usa otro nombre.`);
    const era = opciones(INICIO.exec(antes)[1].trim().split(/\s+/)).para; if (!viejo && era !== m.para) throw new Error(`${m.salida} es el plan para ${era}: el de ${m.para} va en otro archivo, por ejemplo ${m.salida.replace(/\.md$/i, `-${m.para}.md`)}.`);
  }
  decir(`${m.titulo}, para ${m.para}${m.negocio ? ` de ${m.negocio}` : ''}: ${cuantas(m.filas.length)}, ${m.conIdea.length} con idea.`);
  for (const r of m.filas) decir(`  ${corta(r.f).padEnd(10)} ${plano(r.idea ? `${r.idea.n}. ${corto(r.idea.titulo, 34)}` : 'hueco').padEnd(38)} ${(/^(ya|a más)/.test(r.hacer) ? `hacerla ${r.hacer}` : r.hacer).padEnd(34)}${r.cerca ? ` se viene: ${cercaDe(r)}` : ''}`);
  decir('Fechas'); for (const x of m.fechas) decir(`  ${tramo(x).padEnd(23)} ${x.nombre}${/feriado|laborable/.test(x.tipo) ? ` (${x.tipo})` : ''} - ${x.estado}`); if (!m.fechas.length) decir('  ninguna en el periodo');
  for (const x of m.pendientes) decir(`  sin fecha todavia       ${x.nombre} - a confirmar (id: ${x.id})`); for (const x of m.largos) decir(`  fin de semana largo     ${tramo(x)}`);
  m.avisos.forEach((a) => decir(`  OJO  ${a}`));
  if (!m.salida) { decir(`No guarde nada. Para guardarlo, suma --salida plan/${archivoDe('./', m.desde, m.para)}`); return 0; }
  const nuevo = md(m, params), cabeza = `# ${m.titulo}: qué publicamos`; /* el titulo es nuestro mientras no lo hayan cambiado */
  const sale = antes === null ? `${cabeza}\n\n${nuevo}\n\n## Notas\n\n` : antes.slice(0, a).replace(/^# .*: qué publicamos(?=\r?\n)/, () => cabeza) + nuevo + antes.slice(b + FIN.length);
  guardar(m.salida, sale); const sinExt = m.salida.replace(/\.md$/i, ''); guardar(`${sinExt}.html`, hoja(m)); const hechos = [m.salida, `${sinExt}.html`]; if (op.ics || existsSync(`${sinExt}.ics`)) { guardar(`${sinExt}.ics`, ics(m)); hechos.push(`${sinExt}.ics`); } /* si ya habia uno se rehace: viejo, avisa cosas que se sacaron */
  decir(`Guardado: ${hechos.map(cerca).join(', ')}`); const h = m.filas.length - m.conIdea.length; if (h) decir(`${h === 1 ? 'Falta 1 idea. Anotala' : `Faltan ${h} ideas. Anotalas`} con su "fecha" (ideas.mjs anotar) y volve a correr: calendario.mjs ${cerca(m.salida)}`); return 0;
});
