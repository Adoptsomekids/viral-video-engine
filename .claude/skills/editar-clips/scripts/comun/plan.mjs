// plan.mjs: lee corte.json, lo controla y lo convierte en una lista exacta de que se ve, que se escucha y que se escribe en cada cuadro.
// Los problemas se juntan todos (mal: no se puede seguir; ojo: conviene revisar) para no ir corrigiendo de a uno.
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, resolve } from 'node:path';
import { EFECTOS } from './efectos.mjs';
import { medir } from './ffmpeg.mjs';
import { leerMarca } from './marca.mjs';
import { CPS } from './montaje.mjs';
import { animos } from './musica.mjs';
import { esMuletilla } from './habla.mjs';
import { paginar } from './subtitulos.mjs';
import { corto, leerJson, num, palabrasDe, slug } from './util.mjs';

const NEUTRO = { colores: { tinta: '#3a1d14', papel: '#fff6e6', acento: '#e4572e', acento2: '#f2c14e', fondo: '#fff6e6' }, letras: { titulo: 'Caprasimo', relato: 'Bricolage', mano: 'Gochi Hand' } };
const LETRAS = ['Caprasimo', 'Chango', 'Gochi Hand', 'Grandstander', 'Bricolage', 'Fraunces', 'Archivo'], LUGARES = ['arriba', 'medio', 'abajo'], ESTILOS = ['titulo', 'placa', 'mano'];
const IMAGEN = ['encuadre', 'zoom', 'luz'], limpio = (t) => String(t || '').replace(/\*/g, '').replace(/\s*[|\n]\s*/g, ' ').trim(), leer = (t) => 0.4 + limpio(t).length / 14; // segundos que hacen falta para leer un texto
const cua = (t) => Math.round(t * CPS);

export async function plan(archivo) {
  const c = leerJson(archivo), base = dirname(archivo), mal = [], ojo = [], medidas = new Map(); if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Error('corte.json tiene que ser { "segmentos": [ ... ] }, con llaves afuera. Hay un ejemplo completo en references/corte.md.');
  const conocer = (o, claves, donde) => { for (const k of Object.keys(o)) if (!claves.includes(k)) ojo.push(`No conozco "${k}" en ${donde}: lo ignoro. Se puede usar: ${claves.join(', ')}.`); };
  const buscar = (f) => [isAbsolute(f) ? f : join(base, f), resolve(f)].find((x) => existsSync(x)), lleno = (x) => x !== undefined && x !== null && x !== '', lista = (x) => [x ?? []].flat().filter(lleno);
  const numero = (v, a, b, def, que) => { if (!lleno(v)) return def; const x = Number(String(v).replace(',', '.')); if (!Number.isFinite(x) || x < a || x > b) { mal.push(`${que}: "${v}" no sirve, va un numero de ${num(a, a % 1 ? 2 : 0)} a ${num(b, b % 1 ? 2 : 0)}.`); return def; } return x; };
  const medida = async (f) => { if (!medidas.has(f)) medidas.set(f, await medir(f)); return medidas.get(f); };
  conocer(c, ['nombre', 'titulo', 'segmentos', 'voz', 'subtitulos', 'placas', 'musica', 'sonidos', 'logo', 'cierre', 'portada', 'colores', 'nota'], 'corte.json');
  if (!Array.isArray(c.segmentos) || !c.segmentos.length) throw new Error('corte.json no tiene segmentos. Armalo con proponer.mjs o agrega "segmentos": [ { "video": "...", "desde": 0, "hasta": 3 } ].');

  /* un pedazo de video o una foto, con su encuadre: vale para los segmentos y para lo que va encima */
  async function clip(o, q) {
    const tipo = o.video ? 'video' : 'foto', r = { tipo, zoom: tipo === 'foto' ? [1, 1.1] : 1, velocidad: 1, encuadre: 50 };
    r.archivo = buscar(o[tipo]); if (!r.archivo) return void mal.push(`${q}: no encuentro "${o[tipo]}". La ruta se busca desde la carpeta de corte.json.`);
    if (lleno(o.encuadre)) r.encuadre = o.encuadre === 'entero' ? 'entero' : Array.isArray(o.encuadre) ? [0, 1].map((i) => numero(o.encuadre[i], 0, 100, 50, `${q}, encuadre`)) : numero(o.encuadre, 0, 100, 50, `${q}, encuadre (o "entero")`);
    if (lleno(o.zoom)) r.zoom = Array.isArray(o.zoom) ? [0, 1].map((i) => numero(o.zoom[i], 1, 4, 1, `${q}, zoom`)) : numero(o.zoom, 1, 4, 1, `${q}, zoom`);
    r.luz = numero(o.luz, 0.5, 2.5, 1, `${q}, luz`); if (tipo === 'foto') return r;
    const m = (r.m = await medida(r.archivo)); if (!m.tieneVideo || !m.dura) return void mal.push(`${q}: "${o.video}" no se puede leer como video.`);
    r.velocidad = numero(o.velocidad, 0.25, 10, 1, `${q}, velocidad`); r.desde = numero(o.desde, 0, 1e5, 0, `${q}, desde`); r.hasta = numero(o.hasta, 0, 1e5, m.dura, `${q}, hasta`);
    if (r.hasta > m.dura + 0.15) ojo.push(`${q}: pide hasta ${num(r.hasta, 2)} y el video termina en ${num(m.dura, 2)}. Lo corto ahi.`); r.hasta = Math.min(r.hasta, m.dura);
    if (r.hasta - r.desde < 0.1) return void mal.push(`${q}: "hasta" (${num(r.hasta, 2)}) tiene que ser mayor que "desde" (${num(r.desde, 2)}) y estar dentro del video.`);
    return r;
  }

  /* segmentos, uno atras del otro */
  const segs = []; let f0 = 0;
  for (const [i, s] of c.segmentos.entries()) {
    const q = `Segmento ${i + 1}`; if (!s || typeof s !== 'object') { mal.push(`${q}: tiene que ser { "video": "...", "desde": 0, "hasta": 3 }.`); continue; } const comun = { i, titulo: s.titulo, encima: [], volumen: 0 }; let r;
    if (s.placa) { conocer(s, ['placa', 'dato', 'dura', 'nota'], `el segmento ${i + 1}`); r = { ...comun, tipo: 'placa', texto: String(s.placa), dato: s.dato || '', n: cua(numero(s.dura, 0.3, 30, Math.max(1.4, leer(s.placa)), `${q}, dura`)) }; }
    else if (s.video || s.foto) {
      conocer(s, [...(s.video ? ['video', 'desde', 'hasta', 'velocidad', 'volumen'] : ['foto']), 'dura', ...IMAGEN, 'titulo', 'encima', 'dice', 'nota'], `el segmento ${i + 1}`);
      const k = await clip(s.video && lleno(s.dura) && !lleno(s.hasta) ? { ...s, hasta: numero(s.desde, 0, 1e5, 0, q) + numero(s.dura, 0.1, 600, 3, `${q}, dura`) * numero(s.velocidad, 0.25, 10, 1, q) } : s, q); if (!k) continue;
      r = { ...comun, ...k, dice: s.dice, n: k.tipo === 'foto' ? cua(numero(s.dura, 0.3, 30, 2.5, `${q}, dura`)) : Math.max(3, cua((k.hasta - k.desde) / k.velocidad)) }; if (k.tipo === 'video') r.volumen = numero(s.volumen, 0, 3, c.voz ? 0 : 1, `${q}, volumen`);
      for (const [j, e] of lista(s.encima).entries()) { // otra imagen que lo tapa un rato, mientras sigue el sonido de abajo
        const d = `${q}, encima${j ? ' ' + (j + 1) : ''}`; if (!e.video && !e.foto) { mal.push(`${d}: le falta "video" o "foto".`); continue; } conocer(e, [...(e.video ? ['video', 'desde', 'hasta', 'velocidad'] : ['foto']), 'en', 'dura', ...IMAGEN, 'nota'], d); const k = await clip(e, d); if (!k) continue;
        let a = cua(numero(e.en, 0, 600, 0, `${d}, en`)), b = Math.min(r.n, a + cua(numero(e.dura, 0.2, 600, lleno(e.hasta) ? (k.hasta - k.desde) / k.velocidad : 600, `${d}, dura`))); if (a < 5) a = 0; if (r.n - b < 5) b = r.n;
        if (k.tipo === 'video') { const hay = cua((k.m.dura - k.desde) / k.velocidad); if (b - a > hay) { ojo.push(`${d}: al video le quedan ${num(hay / CPS)} s desde ahi y tiene que tapar ${num((b - a) / CPS)}. Tapa lo que alcanza.`); b = a + hay; } }
        if (b - a < 4) { mal.push(`${d}: "en" cae fuera del segmento, que dura ${num(r.n / CPS)} s.`); continue; } if (r.encima.some((x) => a < x.b && b > x.a)) { mal.push(`${d}: se pisa con otra. Cambia "en" o "dura".`); continue; } r.encima.push({ ...k, a, b });
      }
      r.encima.sort((x, y) => x.a - y.a);
    } else { mal.push(`${q}: le falta "video", "foto" o "placa".`); continue; }
    r.f0 = f0; f0 += r.n; segs.push(r);
  }

  /* marca: colores, letras, logo y datos salen del kit; lo que falta queda neutro */
  const k = leerMarca(base), colores = { ...NEUTRO.colores, ...(k?.colores?.papel && !k.colores.fondo ? { fondo: k.colores.papel } : {}) }, letras = { ...NEUTRO.letras };
  for (const o of [k?.colores, c.colores]) for (const [n, v] of Object.entries(o || {})) if (n in colores && v) { if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) colores[n] = v; else ojo.push(`El color ${n} "${v}" no sirve: va en formato #rrggbb.`); }
  for (const n of ['titulo', 'relato', 'mano']) if (k?.letras?.[n]) { if (LETRAS.includes(k.letras[n])) letras[n] = k.letras[n]; else ojo.push(`La letra "${k.letras[n]}" no esta en la skill: uso ${letras[n]}. Hay ${LETRAS.join(', ')}.`); }
  const logoRuta = typeof c.logo === 'string' ? buscar(c.logo) : c.logo?.archivo ? buscar(c.logo.archivo) : k?.logoRuta, tipoLogo = { '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp', '.svg': 'svg+xml' }[extname(logoRuta || '').toLowerCase()];
  if (c.logo && !logoRuta) ojo.push('Pide logo y no encuentro ninguno: agregalo al kit de marca o pone "logo": "logo.png".'); if (logoRuta && !tipoLogo) ojo.push('El logo tiene que ser png, jpg, webp o svg.');

  /* cierre: una placa mas al final */
  const cuerpo = [...segs], fin = f0, ci = !c.cierre ? null : typeof c.cierre === 'object' ? c.cierre : { texto: c.cierre === true ? '' : String(c.cierre) }; if (ci) conocer(ci, ['texto', 'dato', 'dura', 'logo', 'imagen'], 'cierre');
  const texto = ci?.texto || (logoRuta ? '' : k?.nombre || ''), dato = ci?.dato || '';
  if (ci && (texto || dato || (logoRuta && ci.logo !== false))) { const n = cua(numero(ci.dura, 0.8, 10, 2.4, 'cierre, dura')); segs.push({ i: segs.length, tipo: 'placa', cierre: true, texto, dato, conLogo: ci.logo !== false, n, f0, encima: [], volumen: 0 }); f0 += n; if (!dato) ojo.push('El cierre no dice como encontrarlos: agregale "dato" (pedidos, direccion, Instagram).'); }
  else if (c.cierre !== false) ojo.push('No tiene cierre: la gente no sabe donde encontrarlos. Completa "cierre": { "texto": "...", "dato": "como pedir" }.');
  const total = f0;

  /* voz grabada aparte (una nota de voz): va encima de todo, un pedazo atras del otro */
  const voz = []; let vf = 0;
  for (const [i, x] of lista(c.voz).entries()) {
    const o = typeof x === 'string' ? { archivo: x } : x, q = `voz${i ? ' ' + (i + 1) : ''}`; conocer(o, ['archivo', 'desde', 'hasta', 'en', 'volumen', 'dice', 'nota'], q); const f = o.archivo && buscar(o.archivo); if (!f) { mal.push(`${q}: no encuentro "${o.archivo || ''}".`); continue; }
    const m = await medida(f); if (!m.tieneAudio) { mal.push(`${q}: "${o.archivo}" no tiene sonido.`); continue; } const desde = numero(o.desde, 0, 1e5, 0, `${q}, desde`), hasta = Math.min(m.dura || 1e5, numero(o.hasta, 0, 1e5, m.dura || 0, `${q}, hasta`)); if (hasta - desde < 0.1) { mal.push(`${q}: "hasta" tiene que ser mayor que "desde".`); continue; }
    const a = lleno(o.en) ? cua(numero(o.en, 0, 600, 0, `${q}, en`)) : voz.length ? vf : 5, n = cua(hasta - desde); voz.push({ archivo: f, desde, hasta, volumen: numero(o.volumen, 0, 3, 1, `${q}, volumen`), velocidad: 1, f0: a, n, i: 1000 + i, dice: o.dice }); vf = a + n;
  }
  if (vf > total + 3) mal.push(`La voz termina en ${num(vf / CPS)} s y las imagenes en ${num(total / CPS)}: faltan ${num((vf - total) / CPS)} s de video o foto. Alarga segmentos o suma otros.`);

  /* textos sobre el video */
  const capas = [], textos = [];
  const escribir = (o, donde, de, a, def) => {
    conocer(o, ['texto', 'estilo', 'lugar', 'dura', 'en'], donde); const estilo = o.estilo || def.estilo, lugar = o.lugar || def.lugar;
    if (!ESTILOS.includes(estilo)) return void mal.push(`${donde}: el estilo puede ser ${ESTILOS.join(', ')}.`); if (!LUGARES.includes(lugar)) return void mal.push(`${donde}: el lugar puede ser ${LUGARES.join(', ')}.`);
    a = Math.min(a, total); if (a <= de) return void mal.push(`${donde}: queda fuera del video, que dura ${num(total / CPS)} s.`); textos.push({ donde, texto: limpio(o.texto), capa: capas.length }); capas.push({ tipo: 'texto', estilo, lugar, texto: String(o.texto), de, a });
  };
  const objeto = (t) => (typeof t === 'string' ? { texto: t } : t), ti = objeto(c.titulo);
  if (ti && limpio(ti.texto)) escribir(ti, 'titulo', 0, cua(numero(ti.dura, 0.5, 60, Math.max(2.2, leer(ti.texto)), 'titulo, dura')), { estilo: 'titulo', lugar: 'arriba' }); else if (ti) ojo.push('El titulo esta vacio: es lo primero que se lee, sobre todo sin sonido. Completalo, o sacalo si el video arranca solo.');
  for (const s of cuerpo) { const o = objeto(s.titulo); if (!o || !limpio(o.texto)) continue; const q = `titulo del segmento ${s.i + 1}`, de = s.f0 + (s.f0 ? 3 : 0); escribir(o, q, de, lleno(o.dura) ? de + cua(numero(o.dura, 0.4, 60, 2, `${q}, dura`)) : Math.max(s.f0 + s.n - 2, de + cua(Math.max(1, leer(o.texto)))), { estilo: 'placa', lugar: 'arriba' }); }
  for (const [i, x] of lista(c.placas).entries()) { const p = objeto(x), q = `placa ${i + 1}`, de = cua(numero(p.en, 0, 1e4, 0, `${q}, en`)); if (!lleno(p.en)) ojo.push(`La ${q} no dice en que segundo va: agregale "en". Sale al principio.`); if (limpio(p.texto)) escribir(p, q, de, de + cua(numero(p.dura, 0.4, 60, Math.max(1.6, leer(p.texto)), `${q}, dura`)), { estilo: 'placa', lugar: 'arriba' }); else mal.push(`${q}: le falta "texto".`); }
  for (const s of segs) if (s.tipo === 'placa') { s.color = colores.fondo; textos.push({ donde: s.cierre ? 'cierre' : `segmento ${s.i + 1}`, texto: limpio(`${s.texto} ${s.dato}`), capa: capas.length, entera: true }); capas.push({ tipo: 'entera', de: s.f0, a: s.f0 + s.n, texto: s.texto, dato: s.dato, logo: Boolean(s.conLogo), franja: Boolean(s.cierre) }); }

  /* subtitulos: las palabras de cada video (o de la voz grabada), llevadas al tiempo del reel */
  const suena = [...cuerpo.filter((s) => s.tipo === 'video' && s.volumen > 0), ...voz.filter((v) => v.volumen > 0)], hablan = suena.filter((s) => s.velocidad >= 0.5 && s.velocidad <= 2), faltan = new Set(), su = !c.subtitulos ? null : typeof c.subtitulos === 'object' ? c.subtitulos : {}; let paginas = [];
  if (su) {
    conocer(su, ['palabras', 'estilo', 'lugar'], 'subtitulos'); const estilo = su.estilo || 'palabra', lugar = su.lugar || 'abajo'; if (!['palabra', 'frase'].includes(estilo)) mal.push('subtitulos: el estilo puede ser palabra o frase.'); if (!LUGARES.includes(lugar)) mal.push(`subtitulos: el lugar puede ser ${LUGARES.join(', ')}.`);
    const pedidos = [su.palabras].flat().filter((x) => typeof x === 'string'), de = palabrasDe(base, pedidos.length ? pedidos.map((x) => buscar(x) || void mal.push(`subtitulos: no encuentro "${x}".`)).filter(Boolean) : null), dichas = [];
    for (const s of hablan) {
      const P = de.get(resolve(s.archivo))?.palabras; if (!P) { faltan.add(s.archivo); continue; } const q = s.i >= 1000 ? 'La voz' : `El segmento ${s.i + 1}`;
      for (const p of P) { if (esMuletilla(p.texto)) continue; const a = Math.max(p.t, s.desde), b = Math.min(p.t + p.d, s.hasta), parte = (b - a) / p.d; if (parte <= 0.25) continue; if (parte < 0.75) ojo.push(`${q} corta por el medio la palabra "${corto(p.texto)}" (${num(p.t, 2)} a ${num(p.t + p.d, 2)}): corre ${p.t < s.desde ? '"desde"' : '"hasta"'}.`); if (parte >= 0.45) dichas.push({ t: s.f0 / CPS + (a - s.desde) / s.velocidad, d: (b - a) / s.velocidad, texto: p.texto, seg: s.i, corte: s.f0 / CPS, ...(s.i < 1000 ? { hasta: (s.f0 + s.n) / CPS } : {}) }); }
    }
    paginas = paginar(dichas.sort((a, b) => a.t - b.t).filter((p) => p.t < fin / CPS));
    paginas.forEach((p, i) => { p.a = Math.min(p.a, fin / CPS); capas.push({ tipo: 'subtitulo', estilo, lugar, de: cua(p.de), a: Math.max(cua(p.de) + 2, cua(p.a)), lineas: p.lineas, desde: p.desde.map(cua), entra: !i || cua(p.de) - cua(paginas[i - 1].a) > 3 }); });
  }

  /* logo: siempre en el mismo lugar; se corre cuando hay un texto arriba o una placa entera */
  if (c.logo && tipoLogo) { const tapan = capas.filter((x) => x.tipo === 'entera' || x.lugar === 'arriba').map((x) => [x.de - 3, x.a + 3]).sort((a, b) => a[0] - b[0]), tramos = []; let t = 0; for (const [a, b] of [...tapan, [total, total]]) { if (a - t > 20) tramos.push([Math.max(0, t), Math.min(total, a)]); t = Math.max(t, b); } if (tramos.length) capas.push({ tipo: 'logo', lugar: c.logo.lugar === 'derecha' ? 'derecha' : 'izquierda', tramos }); }

  /* musica y sonidos */
  let musica = null; if (c.musica) { const o = typeof c.musica === 'string' ? (/[.\\/]/.test(c.musica) ? { archivo: c.musica } : { animo: c.musica }) : c.musica; conocer(o, ['animo', 'archivo', 'desde', 'volumen', 'semilla'], 'musica'); musica = { ...o, volumen: numero(o.volumen, 0, 4, 1, 'musica, volumen'), desde: numero(o.desde, 0, 1e4, 0, 'musica, desde') }; if (o.archivo) { musica.archivo = buscar(o.archivo); if (!musica.archivo) mal.push(`No encuentro la musica "${o.archivo}".`); } else if (!(o.animo in animos())) mal.push(`No existe la musica "${o.animo}". Hay: ${Object.keys(animos()).join(', ')}. O la ruta de un archivo propio.`); }
  const sonidos = lista(c.sonidos).map((s) => (typeof s === 'string' ? { nombre: s } : s)).filter((s) => s.nombre in EFECTOS || void mal.push(`No existe el sonido "${s.nombre}". Hay: ${Object.keys(EFECTOS).join(', ')}.`)).map((s, i) => { conocer(s, ['nombre', 'en', 'volumen', 'tono'], `el sonido ${i + 1}, ${s.nombre}`); if (s.en === undefined) ojo.push(`El sonido ${i + 1}, ${s.nombre}, no dice en que segundo va ("en"): suena al principio.`); return { ...s, en: numero(s.en, 0, 1e4, 0, `sonido ${i + 1}, en`), volumen: numero(s.volumen, 0, 3, 1, `sonido ${i + 1}, volumen`) }; });

  /* portada: un cuadro del video, sin subtitulos, con su titulo */
  const po = c.portada === false ? null : { ...(typeof c.portada === 'string' ? { titulo: c.portada } : c.portada || {}) }; if (po) { conocer(po, ['en', 'titulo', 'lugar'], 'portada'); po.f = Math.min(total - 1, cua(numero(po.en, 0, 1e4, 1, 'portada, en'))); if (!limpio(po.titulo)) po.titulo = ti?.texto || ''; if (!limpio(po.titulo)) ojo.push('La portada va sin texto: completa "portada": { "en": segundo, "titulo": "dos a cuatro palabras" }.'); }

  /* lo que se ve: cada segmento, partido donde otra imagen lo tapa */
  const imagenes = [];
  for (const s of segs) { const [zi, zf] = [s.zoom ?? 1, s.zoom ?? 1].map((z, i) => (Array.isArray(z) ? z[i] : z)), z = (x) => +(zi + ((zf - zi) * x) / Math.max(1, s.n - 1)).toFixed(4), pieza = (a, b) => b > a && imagenes.push({ ...s, encima: undefined, ...(s.tipo === 'video' ? { desde: s.desde + (a / CPS) * s.velocidad } : {}), n: b - a, f0: s.f0 + a, zoom: zi === zf ? zi : [z(a), z(b - 1)] }); let x = 0; for (const e of s.encima) { pieza(x, e.a); imagenes.push({ ...e, n: e.b - e.a, f0: s.f0 + e.a }); x = e.b; } pieza(x, s.n); }
  /* detras del cierre va un cuadro del video: el de la portada, el segundo que pidan o una foto. Con "imagen": false, el color liso */
  const ultima = imagenes[imagenes.length - 1], capa = capas.find((x) => x.franja);
  if (ultima?.cierre) {
    const im = ci.imagen, f = lleno(im) && typeof im !== 'string' && im !== false ? cua(numero(im, 0, fin / CPS, 0, 'cierre, imagen (segundo del video, una foto o false)')) : po && lleno(po.en) ? po.f : fin - 1; let x = imagenes.find((q) => !q.cierre && f >= q.f0 && f < q.f0 + q.n);
    if (typeof im === 'string') { const a = buscar(im); if (!a) mal.push(`cierre: no encuentro la foto "${im}".`); else ultima.fondo = { tipo: 'foto', archivo: a, encuadre: 50, zoom: 1, luz: 1 }; }
    else if (im !== false && x && x.tipo !== 'placa') { const q = f - x.f0, z = Array.isArray(x.zoom) ? x.zoom[0] + ((x.zoom[1] - x.zoom[0]) * q) / Math.max(1, x.n - 1) : x.zoom; ultima.fondo = { tipo: x.tipo, archivo: x.archivo, m: x.m, desde: x.tipo === 'video' ? x.desde + (q / CPS) * x.velocidad : 0, encuadre: x.encuadre, zoom: z, velocidad: 1, luz: x.luz }; }
    capa.franja = Boolean(ultima.fondo);
  }
  return { c, base, nombre: slug(c.nombre || basename(base)), segs, imagenes, voz, suena, hablan, total, capas, textos, paginas, musica, sonidos, portada: po, marca: k, colores, letras, guarda: k?.guarda?.dibujo && k.guarda.dibujo !== 'ninguno' ? { color: colores.papel, color2: colores.acento, ...Object.fromEntries(Object.entries(k.guarda).filter(([, v]) => v)) } : null, logo: tipoLogo ? `data:image/${tipoLogo};base64,${readFileSync(logoRuta).toString('base64')}` : null, medidas, faltan, mal, ojo };
}

/* ---------- revision de los textos ya medidos en la pagina ---------- */
export function revisarTextos(p, cajas, red = '') {
  const { mal, ojo } = p, s = (f) => num(f / CPS), fuera = ([x, y, w, h]) => [[120 - x, 'a la izquierda'], [x + w - 888, 'a la derecha'], [288 - y, 'arriba'], [y + h - 1248, 'abajo']].filter(([n]) => n > 6);
  for (const t of p.textos) {
    const c = p.capas[t.capa], dura = (c.a - c.de) / CPS, f = cajas[t.capa].cajas.map(fuera).find((x) => x.length); if (f) mal.push(`"${corto(t.texto, 40)}" (${t.donde}) se sale de la zona segura ${f.map(([n, l]) => `${n} px ${l}`).join(' y ')}: acortalo.`);
    if (t.texto.length / dura > 17 && !(t.entera && dura > 2.2)) mal.push(`No se llega a leer "${corto(t.texto, 40)}" (${t.donde}): esta ${num(dura)} s y necesita ${num(leer(t.texto))}. Dale mas tiempo o acortalo.`);
    const tope = t.entera ? 80 : c.estilo === 'placa' ? 64 : 45; if (t.texto.length > tope) ojo.push(`"${corto(t.texto, 40)}" (${t.donde}) tiene ${t.texto.length} letras: no se lee de un vistazo. Dejalo en menos de ${tope}.`);
  }
  let rapidas = 0, peor = null; p.capas.forEach((c, i) => {
    if (c.tipo !== 'subtitulo') return; const k = cajas[i], dura = (c.a - c.de) / CPS, lps = k.letras / dura, t = corto(c.lineas.flat().join(' '), 44); if (fuera(k.cajas[0]).length) mal.push(`El subtitulo "${t}" (${s(c.de)} s) se sale de la zona segura: tiene una palabra larguisima.`);
    if (dura < 0.6) ojo.push(`El subtitulo "${t}" dura ${num(dura, 2)} s (${s(c.de)} s): deja un poco mas de aire en ese corte.`); if (lps > 21) { rapidas++; if (!peor || lps > peor.lps) peor = { lps, t, de: c.de }; }
  });
  if (rapidas) { // cuanto habria que frenar ese segmento para llegar a leerlo; con menos de 0,85 la voz se nota rara
    const g = p.segs.find((x) => x.tipo === 'video' && x.volumen > 0 && peor.de >= x.f0 - 2 && peor.de < x.f0 + x.n), v = g && Math.floor(((g.velocidad * 20) / peor.lps) * 100) / 100;
    ojo.push(`${rapidas} subtitulo${rapidas > 1 ? 's pasan' : ' pasa'} demasiado rapido; el peor, "${peor.t}" (${s(peor.de)} s, ${Math.round(peor.lps)} letras por segundo). ${v >= 0.85 ? `Con "velocidad": ${v} en el segmento ${g.i + 1} se llega a leer.` : 'Habla muy ligero: saca alguna frase de ahi, o deja una pausa mas larga antes de la que sigue.'}`);
  }
  const v = p.capas.map((c, i) => ({ c, b: cajas[i].cajas[0] })).filter(({ c }) => c.tipo === 'texto' || c.tipo === 'subtitulo'), dicho = new Set(), que = (c) => corto(limpio(c.texto || c.lineas.flat().join(' ')), 30);
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
    const { c: A, b: a } = v[i], { c: B, b } = v[j]; if ((A.tipo === 'subtitulo' && B.tipo === 'subtitulo') || Math.min(A.a, B.a) - Math.max(A.de, B.de) <= 3 || dicho.has(i)) continue;
    if (Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]) > 8 && Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]) > 8) { dicho.add(i); mal.push(`Textos encimados en ${s(Math.max(A.de, B.de))} s: "${que(A)}" y "${que(B)}". Cambia el lugar de uno.`); }
  }
  if (/tik/i.test(red)) { // ahi la columna de botones es mas ancha: de y=840 para abajo llega hasta x=780
    const l = p.capas.filter((c, i) => ['texto', 'subtitulo'].includes(c.tipo) && cajas[i].cajas.some(([x, y, w, h]) => y + h > 860 && x + w > 792)); if (l.length) ojo.push(`En TikTok los botones (de y=840 para abajo, desde x=780) tapan el final de ${l.length} texto${l.length > 1 ? 's' : ''}, como "${que(l[0])}". Pasalos arriba con "lugar": "arriba".`);
  } else if (red) ojo.push('--red solo conoce tiktok; con las demas alcanza la zona segura que ya se revisa.');
  if (!p.capas.some((c) => c.tipo !== 'logo' && c.de <= 1.2 * CPS)) ojo.push('No hay ningun texto en el primer segundo: hay quien mira sin sonido. Pone un "titulo" que diga de que va.');
  const d = p.total / CPS; if (d > 60) ojo.push(`Dura ${num(d)} s: mas de un minuto cuesta sostenerlo y no entra entero en una historia.`); if (d < 5) ojo.push(`Dura ${num(d)} s: muy corto para que se entienda.`);
}
