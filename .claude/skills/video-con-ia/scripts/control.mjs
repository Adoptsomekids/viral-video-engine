#!/usr/bin/env node
// control.mjs: mira lo que volvio de la herramienta. Mide cada toma y arma una hoja con el principio, el medio y el final de todas, una por fila: ahi se ve si cambio la cara, el producto o la luz.
//   node control.mjs videos/mi-video/tomas [--plan videos/mi-video/plan.json]
//   node control.mjs videos/mi-video/imagenes      lo mismo con las imagenes fijas, antes de pagar el video
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { EN_HEIC, HEIC, IMAGEN, VIDEO, avisar, comando, cuanto, deAPocos, mostrar, num, opciones, slug, varios } from './comun/ayudas.mjs';
import { abrir } from './comun/chrome.mjs';
import { aImagen, aSdr, ffmpeg } from './comun/ffmpeg.mjs';
import { escribir } from './comun/hoja.mjs';
import { cambio, comoCambia, entre, mirarImagen, mirarToma, sinBandas } from './comun/medidas.mjs';
import { deUnaVez } from './comun/pedido.mjs';
import { revisarPlan } from './comun/reglas.mjs';
import { conIA, elegida, faltaVoz, imagen, leerPlan, letraDe, paraAdjuntar, tramo, vertical } from './comun/tomas.mjs';

const USO = 'Uso: node control.mjs <carpeta de tomas o de imagenes> [--plan plan.json]';
const e = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const nombre = (f) => basename(f, extname(f)), POR_HOJA = 4, POR_GRILLA = 10;
const deUna = (hacer) => { const ya = new Map(); return (f) => { if (!ya.has(f)) ya.set(f, hacer(f)); return ya.get(f); }; }; // la misma imagen aprobada sirve para todos los intentos de una toma

/* un cuadro en jpg, listo para poner en la hoja */
async function cuadro(archivo, t, m) { const { datos } = await ffmpeg([...(t == null ? [] : ['-ss', Math.max(0, t).toFixed(3)]), '-i', archivo, '-an', '-frames:v', '1', '-vf', `scale=620:1100:force_original_aspect_ratio=decrease:flags=area,${m ? aSdr(m) + aImagen(m) : 'format=yuvj420p'}`, '-c:v', 'mjpeg', '-q:v', '3', '-f', 'image2pipe', 'pipe:1']); return `data:image/jpeg;base64,${datos.toString('base64')}`; }

const CSS = `*{box-sizing:border-box}body{margin:0;background:#1d1815;color:#ffe9c9;font:600 20px/1.3 "Segoe UI",Arial}h1{margin:0 0 4px;font-size:30px}.dato{margin:0 0 16px;color:#cdb898}main{padding:20px;width:max-content}
.fila{display:flex;gap:10px;padding:14px 0;border-top:2px solid #4a3d33}.quien{width:250px;padding-right:12px;overflow-wrap:anywhere}.quien b{display:block;font-size:27px;line-height:1.15;color:#fff}.quien span{display:block;margin-top:6px;color:#cdb898}.quien em{display:block;margin-top:8px;font-style:normal;color:#ffd23f}.quien em.mal{color:#ff8d6b}.quien .va{color:#9fdc8f}
figure{margin:0;width:300px}figure div{width:300px;height:533px;background:#0c0a09;border-radius:6px;display:grid;place-items:center;overflow:hidden}figure.nada div{background:none;border:2px dashed #4a3d33;color:#8a7a68;font-size:18px}figure img{width:100%;height:100%;object-fit:contain}figcaption{padding:4px 2px 0;font-size:18px;color:#cdb898}.ref div{outline:3px solid #ffd23f;outline-offset:-3px}
.grilla{display:flex;flex-wrap:wrap;gap:16px 10px;width:1540px}.grilla figcaption{overflow-wrap:anywhere;color:#ffe9c9}.grilla em{display:block;font-style:normal;color:#ffd23f}.grilla em.mal{color:#ff8d6b}`;
/* reparte los pedazos en paginas y saca una foto de cada una */
async function hojas(l, cada, titulo, dato, base, envolver = (x) => x) {
  for (const f of readdirSync(dirname(base)).filter((x) => new RegExp(`^${basename(base)}(-\\d+)?\\.jpg$`).test(x))) rmSync(join(dirname(base), f)); if (!l.length) return; // las de la vez anterior
  const n = Math.ceil(l.length / cada), p = await abrir('data:text/html,<meta charset=utf-8>', { ancho: 1600, alto: 900 }), r = [];
  try {
    await p.evaluar(`document.head.innerHTML='<style>'+${JSON.stringify(CSS)}+'</style>'`);
    for (let i = 0; i < n; i++) {
      const x = `<main><h1>${titulo}${n > 1 ? `, hoja ${i + 1} de ${n}` : ''}</h1><p class="dato">${dato}</p>${envolver(l.slice(i * cada, (i + 1) * cada).join(''))}</main>`;
      const [w, h] = await p.evaluar(`(async()=>{document.body.innerHTML=${JSON.stringify(x)};await Promise.all([...document.images].map((i)=>i.decode().catch(()=>0)));const m=document.querySelector('main').getBoundingClientRect();return[Math.ceil(m.width),Math.ceil(m.height)]})()`);
      await p.tamano(w, h); const f = `${base}${n > 1 ? `-${i + 1}` : ''}.jpg`; writeFileSync(f, await p.foto({ calidad: 88 })); r.push(f);
    }
  } finally { await p.cerrar(); }
  console.log(`\nHoja${n > 1 ? 's' : ''} para mirar: ${r.map(mostrar).join('\n                 ')}\n`);
}

/* ---------- videos ---------- */
/* Una toma no pega cuando casi todas las que tendrian que ser parecidas se parecen entre si, y ella no. */
function laRara(d, sanas, plan) {
  const junta = (x, y) => (!plan ? true : !!x.toma && !!y.toma && (x.toma === y.toma || (conIA(x.toma) && conIA(y.toma) && !!x.toma.lugar && x.toma.lugar.nombre === y.toma.lugar?.nombre && x.toma.luz === y.toma.luz)));
  const l = sanas.filter((x) => x === d || junta(d, x)), pega = (x, y) => !cambio(x.color, y.color, plan ? 0.5 : 0.4, plan ? 14 : 20); if (l.length < 2) return null;
  if (l.length === 2) { const [a, b] = l; return plan && b === d && !pega(a, b) ? { color: a.color, que: nombre(a.archivo) } : null; }
  const grupo = l.filter((x) => l.filter((y) => y !== x && pega(x, y)).length >= (l.length - 1) / 2); return grupo.length >= l.length / 2 && !grupo.includes(d) ? { color: grupo[0].color, que: plan ? 'las otras del mismo lugar' : 'las demas' } : null;
}
async function controlarTomas(archivos, plan, salida, ojo) {
  const mal = [], filas = [], mirarRef = deUna(mirarImagen), fotoRef = deUna((f) => cuadro(f));
  const datos = await deAPocos(archivos, 2, async (f) => {
    let d = await mirarToma(f); const t = plan?.tomas.find((x) => x.intentos.includes(f)) || null; if (d.roto) return Object.assign(d, { toma: t, nota: [] });
    /* de lo filmado, y de la toma a la que ya se le marco un tramo, importa solo el pedazo que va */
    if (t && elegida(plan, t).archivo === f && (t.tipo === 'FILMAR' || t.crudo.desde != null || t.crudo.hasta != null)) try { const r = tramo(t, d.m); d = { ...entre(d, r.desde, r.hasta), parte: true, va: `va de ${num(r.desde, 2)} a ${num(r.hasta, 2)} s` }; } catch (x) { mal.push(x.message); }
    const x = t && elegida(plan, t); if (x?.elegir) d.va = `"usar": "${letraDe(t, f)}"`; else if (x?.archivo && t.crudo.usar) { d.no = x.archivo !== f; d.va ??= d.no ? 'no se usa' : 'es la elegida'; }
    const ref = t && conIA(t) ? imagen(plan.carpeta, paraAdjuntar(plan.carpeta, t.foto)) : null, r = ref && (await mirarRef(ref)); return Object.assign(d, { toma: t, nota: [], ref: r && !r.roto ? ref : null, colorRef: r?.color });
  });
  const sanas = datos.filter((d) => !d.roto);
  for (const d of datos) {
    const q = nombre(d.archivo), t = d.toma, aviso = (l, corta, x) => { if (!d.no) l.push(`${q}: ${x}`); d.nota.push([corta, l === mal]); };
    if (d.roto) { aviso(mal, 'no se puede leer', 'no se puede leer como video. Bajalo de nuevo.'); continue; }
    const { m, contenido: c } = d, r = c.w / c.h, ia = !t || conIA(t), otraVez = ia ? 'Pedila de nuevo en 9:16' : 'Filmala de nuevo con el celular parado', pierde = Math.round((1 - 9 / 16 / r) * 100), util = Math.round(Math.min(c.w, (c.h * 9) / 16)), dura = d.hasta - d.desde;
    if (c.bandas) { const z = sinBandas(c, m).zoom, grave = z >= 1.15; aviso(grave ? mal : ojo, 'bandas negras', `tiene bandas negras en el ${Math.round(c.bandas * 100)}% del cuadro. ${grave ? `${otraVez}. Si no hay otra, armar.mjs la agranda ${num(z, 2)} veces para taparlas: pierde los costados y queda borrosa.` : 'armar.mjs las deja afuera.'}`); }
    else if (pierde > 4) aviso(r > 0.95 ? mal : ojo, r > 1.05 ? 'horizontal' : r > 0.95 ? 'cuadrada' : 'más ancha que 9:16', `mide ${m.ancho}x${m.alto} y el video va en 9:16: al armarlo pierde el ${pierde}% de los costados. ${otraVez}${r > 0.95 ? '' : ', o mira que no corte nada'}.`);
    if (util < 680 && r <= 0.95) aviso(ojo, 'borrador', `${c.bandas ? `sin las bandas quedan ${util} puntos de ancho` : `mide ${m.ancho}x${m.alto}`}: alcanza para elegir, no para publicar. ${!ia ? 'Pedi el archivo original: por WhatsApp llega achicado.' : c.bandas ? 'Pedila de nuevo en 9:16.' : 'La definitiva va en 720p o mas.'}`);
    const quieto = d.quieta.reduce((s, [a, b]) => s + b - a, 0), donde = d.parte ? ' que se usan' : '';
    if (quieto > dura * 0.6) aviso(ia ? mal : ojo, 'casi todo quieto', `no se mueve nada en ${num(quieto)} de los ${num(dura)} s${donde}. ${ia ? 'Es una foto, no una toma: pedi un movimiento que se note' : 'Usa el pedazo donde pasa algo ("desde" y "hasta")'}.`); else if (ia) for (const [a, b] of d.quieta) aviso(ojo, 'se congela', `se congela de ${num(a)} a ${num(b)} s. Usa solo el tramo que se mueve ("desde" y "hasta").`);
    for (const [a, b] of d.negro) aviso(ojo, 'pantalla negra', `tiene negro de ${num(a)} a ${num(b)} s: dejalo afuera con "desde" y "hasta".`);
    if (d.cortes.length) aviso(ojo, d.cortes.length > 1 ? 'tiene cortes' : 'tiene un corte', `cambia de golpe en ${d.cortes.slice(0, 4).map((x) => num(x)).join(' y ')} s: parecen tomas distintas pegadas. Quedate con un solo tramo ("desde" y "hasta").`);
    if (ia && cambio(d.empieza, d.termina, 0.55, 14)) { const como = comoCambia(d.empieza, d.termina); aviso(ojo, `termina ${como}`, `cambia entre el principio y el final: termina ${como}. Si no es a proposito, usa el tramo parejo.`); }
    /* contra que se compara el color: la imagen aprobada; si no hay, las del mismo lugar; sin plan, la mayoria */
    const otra = d.colorRef ? (cambio(d.colorRef, d.empieza, 0.6, 10) ? { color: d.colorRef, de: d.empieza, que: `la imagen aprobada (${basename(d.ref)})` } : null) : laRara(d, sanas, plan);
    if (otra) { const como = comoCambia(otra.color, otra.de || d.color); aviso(ojo, `sale ${como}`, `sale ${como} que ${otra.que}. Mira en la hoja si pega con el resto.`); }
    if (plan && !t) aviso(ojo, 'fuera del plan', `no se a que toma corresponde. Copiala con el numero adelante (01-...-a), o pone en su toma "usar": "${basename(d.archivo)}".`);
    if (t && t.dura - m.dura > 0.6) aviso(ojo, 'más corta', `dura ${num(m.dura)} s y el plan pedia ${cuanto(t.dura)}.`);
    if (m.fps && m.fps < 23) aviso(ojo, `${cuanto(m.fps)} cuadros`, `tiene ${cuanto(m.fps)} cuadros por segundo: se ve a los saltos.`);
  }
  const no = datos.filter((d) => d.no && d.nota.length); if (no.length) ojo.push(`De las que no se usan: ${no.map((d) => `${nombre(d.archivo)} (${d.nota.map(([x]) => x).join(', ')})`).join('; ')}.`);
  for (const t of plan?.tomas || []) { const { falta } = elegida(plan, t); if (falta) ojo.push(`${t.id}: ${falta}.`); const x = faltaVoz(plan, t); if (x) ojo.push(`${t.id}: ${x}`); }

  const ancho = Math.max(...datos.map((d) => nombre(d.archivo).length)), mudo = (d) => d.volumen == null || d.volumen < -55; console.log('');
  for (const d of sanas) console.log(`  ${nombre(d.archivo).padEnd(ancho)}  ${`${d.m.ancho}x${d.m.alto}`.padStart(9)}  ${cuanto(d.m.fps).padStart(2)} cps  ${num(d.m.dura).padStart(4)} s  ${d.volumen == null ? 'sin sonido' : mudo(d) ? 'sonido mudo' : `con sonido (${num(d.volumen, 0)} dB)`}${d.va ? `, ${d.va}` : ''}`);
  if (sanas.some(mudo)) ojo.push('Hay tomas sin sonido. No es un error: al armar quedan en silencio y despues se cubren con ambiente o musica en editar-clips.');

  const conRef = sanas.some((d) => d.ref);
  for (const d of sanas) {
    const tiempos = [d.desde + 0.1, (d.desde + d.hasta) / 2, d.hasta - 0.2], fotos = await deAPocos(tiempos, 3, (t) => cuadro(d.archivo, t, d.m)), ref = d.ref ? await fotoRef(d.ref) : null;
    filas.push(`<div class="fila"><div class="quien"><b>${e(nombre(d.archivo))}</b><span>${num(d.m.dura)} s, ${d.m.ancho}x${d.m.alto}</span><span>${mudo(d) ? 'sin sonido' : 'con sonido'}</span>${d.va ? `<span${d.no ? '' : ' class="va"'}>${d.va}</span>` : ''}${d.nota.map(([x, es]) => `<em${es ? ' class="mal"' : ''}>${e(x)}</em>`).join('')}</div>${conRef ? (ref ? `<figure class="ref"><div><img src="${ref}"></div><figcaption>la imagen aprobada</figcaption></figure>` : '<figure class="nada"><div>sin imagen fija</div></figure>') : ''}${fotos.map((f, i) => `<figure><div><img src="${f}"></div><figcaption>${['principio', 'medio', 'final'][i]}, ${num(tiempos[i])} s</figcaption></figure>`).join('')}</div>`);
  }
  await hojas(filas, POR_HOJA, 'Control de tomas', 'Leela de arriba para abajo: la cara, la ropa, el producto y la luz tienen que ser los mismos.', join(salida, 'control-tomas')); const r = avisar(mal, ojo);
  const elegir = (plan?.tomas || []).filter((t) => elegida(plan, t).elegir); if (sanas.length) console.log(`Abri la hoja y mira lo que no se mide: que los tres cuadros sean del mismo lugar, cara, ropa, cantidad de dedos, forma del producto, sombras y letras inventadas.${elegir.length ? `\nFalta elegir en el plan, con "usar": ${elegir.map((t) => `${t.id} (${elegida(plan, t).elegir.map((f) => letraDe(t, f)).join(', ')})`).join('; ')}.` : ''}`);
  return r;
}

/* ---------- imagenes fijas ---------- */
/* El video sale con la forma de su primera imagen, y la foto de un celular es mas ancha que 9:16. Se deja una copia recortada en salida/; la original no se toca. */
async function aVertical(f, m, destino, encuadre) {
  const [x, y] = [encuadre ?? 50, 50].flat(), par = (v) => Math.floor(v / 2) * 2, w = par(Math.min(m.ancho, (m.alto * 9) / 16)), h = par(Math.min(m.alto, (w * 16) / 9)), en = (p, todo, parte) => Math.round(Math.min(todo - parte, Math.max(0, ((Number(p) || 0) / 100) * todo - parte / 2)));
  await ffmpeg(['-i', f, '-frames:v', '1', '-vf', `crop=${w}:${h}:${en(x, m.ancho, w)}:${en(y, m.alto, h)},scale='min(1440,iw)':-2:flags=area`, '-q:v', '2', destino]); return w;
}
async function controlarImagenes(archivos, plan, salida, ojo) {
  const mal = [], falta = [], datos = await deAPocos(archivos, 3, mirarImagen), por = (f) => datos.find((d) => d.archivo === f); for (const d of datos) { d.nota = []; if (d.roto) mal.push(`${basename(d.archivo)}: no se puede leer como imagen. Bajala de nuevo.`); }
  for (const t of plan?.tomas.filter(conIA) || []) for (const foto of [t.foto, t.fotoFinal]) if (foto) {
    const f = imagen(plan.carpeta, foto), d = f && por(f); if (!f) { falta.push(foto); continue; } if (!d || d.roto || d.muestra) continue;
    const { ancho, alto } = d.m, r = ancho / alto, chica = (w, x) => { if (w < 700) { ojo.push(`${basename(f)}: ${x} y el video va a salir borroso. ${t.tipo === 'GENERAR' ? 'Bajala con el boton de descargar de la herramienta, no con una captura' : 'Pedi la foto original, o saca otra mas de cerca'}.`); d.nota.push(['chica', false]); } }; if (Math.abs(r - 9 / 16) <= 0.03) { chica(ancho, `mide ${ancho}x${alto}`); continue; }
    if (t.tipo === 'GENERAR' && r > 0.8) { mal.push(`${basename(f)}: mide ${ancho}x${alto} y es el ${foto === t.foto ? 'primer' : 'ultimo'} cuadro de ${t.id}. Pedila de nuevo en vertical 9:16: el video sale con la forma de la imagen.`); d.nota.push(['no es 9:16', true]); continue; }
    d.muestra = vertical(plan.carpeta, f); const w = await aVertical(f, d.m, d.muestra, t.crudo.encuadre); d.nota.push(['recortada a 9:16', false]);
    ojo.push(`${basename(f)}: mide ${ancho}x${alto} y el video sale con la forma de la imagen. Deje una copia en 9:16, salida/${basename(d.muestra)}, y es la que se adjunta; la original no la toque. Mira en la hoja que no corte nada. ${t.crudo.encuadre == null ? `Para correrla, en ${t.id}: "encuadre": 30 (izquierda) o 70 (derecha).` : `Va con el "encuadre" de ${t.id}: ${JSON.stringify(t.crudo.encuadre)}.`}`); chica(w, `recortada queda de ${w} puntos de ancho`);
  }
  const vistos = new Set(); for (const t of plan?.tomas.filter((x) => x.tipo === 'GENERAR') || []) for (const x of t.personajes) if (!vistos.has(x.nombre)) {
    vistos.add(x.nombre); const l = x.archivos.map((a) => imagen(plan.carpeta, a)); x.archivos.forEach((a, i) => { if (!l[i]) falta.push(a); }); const d = l.map((f) => f && por(f)).filter((y) => y && !y.roto);
    for (const y of d.slice(1)) if (cambio(d[0].color, y.color, 0.5, 16)) { const como = `sale ${comoCambia(d[0].color, y.color)}`; ojo.push(`${basename(y.archivo)}: ${como} que ${basename(d[0].archivo)}. Tienen que tener el mismo fondo, la misma luz y los mismos colores.`); y.nota.push([como, false]); }
  }
  if (plan) for (const t of deUnaVez(plan).lugares) falta.push(...t.lugar.archivos.filter((a) => !imagen(plan.carpeta, a)));
  if (falta.length) ojo.push(`Todavia no ${falta.length === 1 ? 'esta' : 'estan'}: ${[...new Set(falta)].join(', ')}.`);
  /* primero la historia en orden, despues las fichas: asi se aprueba de una mirada */
  const orden = plan ? plan.tomas.flatMap((t) => [t.foto, t.fotoFinal]).map((f) => f && imagen(plan.carpeta, f)) : [], sanas = datos.filter((d) => !d.roto).map((d) => [d, orden.indexOf(d.archivo)]).sort(([, a], [, b]) => (a < 0 ? 1e4 : a) - (b < 0 ? 1e4 : b)).map(([d]) => d), figuras = [];
  for (const d of sanas) { console.log(`  ${basename(d.archivo)}  ${d.m.ancho}x${d.m.alto}`); figuras.push(`<figure><div><img src="${await cuadro(d.muestra || d.archivo)}"></div><figcaption>${e(nombre(d.archivo))}${d.nota.map(([x, es]) => `<em${es ? ' class="mal"' : ''}>${e(x)}</em>`).join('')}</figcaption></figure>`); }
  await hojas(figuras, POR_GRILLA, 'Imágenes fijas', 'Lo que esté mal acá va a estar mal en el video.', join(salida, 'control-imagenes'), (x) => `<div class="grilla">${x}</div>`); const r = avisar(mal, ojo);
  if (sanas.length) console.log('Abri la hoja y compara: misma cara, mismos colores, misma ropa, nada escrito, manos con cinco dedos. Mostrasela a la persona: los videos se piden cuando las aprueba.'); return r;
}

await comando(async () => {
  const op = opciones(process.argv.slice(2), ['plan'], [], USO); if (!op._.length) { console.log(USO); return 1; }
  let d = resolve(op._[0]); if (/\.json$/i.test(d)) { op.plan ??= d; d = dirname(d); } if (!existsSync(d) || !statSync(d).isDirectory()) throw new Error(`No encuentro la carpeta "${op._[0]}".`);
  const leer = (c, re) => (existsSync(c) ? readdirSync(c).filter((f) => re.test(f) && !f.startsWith('.')).sort((a, b) => a.localeCompare(b, 'es', { numeric: true })).map((f) => join(c, f)) : []);
  if (!leer(d, VIDEO).length && !leer(d, IMAGEN).length && existsSync(join(d, 'tomas'))) d = join(d, 'tomas'); // pasaron la carpeta del trabajo
  const hay = op.plan || [join(d, 'plan.json'), join(dirname(d), 'plan.json')].find((f) => existsSync(f)), plan = hay ? leerPlan(hay) : null, videos = leer(d, VIDEO), fotos = leer(d, IMAGEN), heic = leer(d, HEIC).map((f) => `"${basename(f)}" ${EN_HEIC}`);
  if (!videos.length && !fotos.length) throw new Error(`En "${mostrar(d)}" no hay videos ni imagenes todavia.${heic.length ? ` ${heic.join(' ')}` : ''}`);
  const trabajo = plan ? plan.carpeta : /^(tomas|imagenes)$/.test(slug(basename(d))) ? dirname(d) : d, salida = join(trabajo, 'salida'); mkdirSync(salida, { recursive: true });
  console.log(`${varios(videos.length || fotos.length, videos.length ? 'toma' : 'imagen', videos.length ? 'tomas' : 'imagenes')} en ${mostrar(d)}${plan ? `, contra el plan ${basename(plan.archivo)}` : ', sin plan'}.`);
  const r = videos.length ? await controlarTomas(videos, plan, salida, heic) : await controlarImagenes(fotos, plan, salida, heic);
  if (plan && existsSync(join(salida, 'pedidos.html'))) { const p = leerPlan(plan.archivo); if (!revisarPlan(p).mal.length) { escribir(p); console.log('pedidos.html quedo al dia: muestra las imagenes que ya estan y con que nombre guardar lo que sigue.'); } }
  return r;
});
