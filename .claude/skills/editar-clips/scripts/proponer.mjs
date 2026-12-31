#!/usr/bin/env node
// proponer.mjs: primer corte. Saca silencios, muletillas y tomas repetidas, y escribe un corte.json para revisar y completar.
//   node proponer.mjs <video, foto, audio o carpeta>... [--palabras] [--sin-palabras] [--pausa 0.45] [--aire 0.1] [--pisar] [--en carpeta]
// Si existe salida/palabras/<nombre>.json lo usa: con palabras corta mucho mejor. --palabras exige que esten; --sin-palabras corta solo por el sonido.
// Si hay un audio donde alguien habla (una nota de voz) y en los videos no habla nadie, queda como "voz": las imagenes se reparten sobre sus frases.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exigirFfmpeg, ffmpeg, medir } from './comun/ffmpeg.mjs';
import { analizar, DEBILES, esRuidito, juntar, leerPcm, limpia, queSuena, signoFinal, tomasEnTexto } from './comun/habla.mjs';
import { leerMarca } from './comun/marca.mjs';
import { rasgos, repetidas, sostenido } from './comun/oido.mjs';
import { apodos, ascii, comando, corto, leerJson, materialDe, mostrar, nombres, num, numero, opciones, palabrasDe, ruta } from './comun/util.mjs';

const USO = 'Uso: node proponer.mjs <video, foto, audio o carpeta>... [--palabras] [--sin-palabras] [--pausa 0.45] [--aire 0.1] [--pisar] [--en carpeta]';

const AQUI = dirname(fileURLToPath(import.meta.url));

/* ---------- que palabras sobran ---------- */
/* Lo que se dice antes de arrancar y despues de terminar. Solo si es una frase aparte, en la punta: "le pones sal y listo" se queda. */
const PUNTAS = /^(bueno )?(a ver|ahi va|ahi vamos|ahi esta|vamos|dale|listo|corta|corte|ya esta|probando|(ya )?(esta|estoy|estamos) grabando|bueno)( (ya|esta|grabando|listo|corta|dale))*$/;
function sobrantes(P) {
  const motivo = new Array(P.length).fill(null), fin = (i) => P[i].t + P[i].d, antes = (i) => (i ? P[i].t - fin(i - 1) : 9), despues = (i) => (i + 1 < P.length ? P[i + 1].t - fin(i) : 9);
  for (const [i, j] of tomasEnTexto(P.map((p) => p.texto))) for (let k = i; k < j; k++) motivo[k] = 'toma repetida';
  const frases = []; P.forEach((p, i) => { if (!i || signoFinal(P[i - 1].texto) === 2 || antes(i) > 0.8) frases.push([i, i]); else frases[frases.length - 1][1] = i; });
  const punta = ([a, b]) => PUNTAS.test(P.slice(a, b + 1).map((p) => limpia(p.texto)).join(' ')), tirar = ([a, b]) => { for (let k = a; k <= b; k++) motivo[k] ??= 'arranque o final'; };
  while (frases.length > 1 && punta(frases[0])) tirar(frases.shift()); while (frases.length > 1 && punta(frases[frases.length - 1])) tirar(frases.pop());
  const arranca = (i) => i === 0 || antes(i) > 0.3 || /[.!?…]["'»”)]*$/.test(P[i - 1].texto) || motivo[i - 1] === 'muletilla';
  P.forEach((p, i) => {
    if (motivo[i]) return; const w = limpia(p.texto);
    if (esRuidito(p.texto) && !/\?/.test(p.texto) && (!/^[au]h+$/.test(w) || (antes(i) > 0.25 && despues(i) > 0.25))) motivo[i] = 'muletilla'; // "esta bueno, ¿eh?" se queda
    else if (w === 'este' && (/(\.\.|…)/.test(p.texto) || despues(i) > 0.25)) motivo[i] = 'muletilla'; // "este helado" se queda
    else if (w === 'o' && i + 1 < P.length && limpia(P[i + 1].texto) === 'sea' && arranca(i)) motivo[i] = motivo[i + 1] = 'muletilla';
  });
  return motivo;
}

/* ---------- de lo que queda, segmentos ---------- */
/* piezas: [{ a, b, texto, queda, motivo }] en orden. Une las que quedan si entre ellas no hay nada que sacar ni una pausa larga, y pone aire sin pisar lo de al lado. */
function segmentar(piezas, an, { pausa, aire, dura }) {
  const voz = (t) => (an.db[Math.round(t * 100)] ?? -99) > an.piso + Math.max(3.5, an.contraste * 0.24), segs = [];
  piezas.forEach((p, i) => { if (!p.queda) return; const u = segs[segs.length - 1]; if (u && u.j === i - 1 && p.a - piezas[u.j].b <= pausa) u.j = i; else segs.push({ i, j: i }); });
  for (const s of segs) {
    const lim0 = s.i ? piezas[s.i - 1].b : 0, lim1 = s.j + 1 < piezas.length ? piezas[s.j + 1].a : dura; let a = piezas[s.i].a, b = piezas[s.j].b;
    for (let k = 0; k < 18 && a - 0.01 > lim0 && voz(a - 0.01); k++) a -= 0.01; // la palabra puede empezar un poco antes o terminar un poco despues de lo anotado
    for (let k = 0; k < 30 && b + 0.01 < lim1 && voz(b + 0.01); k++) b += 0.01;
    const pozo = (x, y) => { let m = x, e = 99; for (let t = x; t <= y + 1e-6; t += 0.01) { const v = an.db[Math.round(t * 100)] ?? -99; if (v < e) { e = v; m = t; } } return m; };
    let k = 0; while (k < aire && a - k - 0.02 > lim0 && !voz(a - k - 0.02)) k += 0.01; s.a = k < 0.03 && a - lim0 < 0.12 ? pozo(Math.min(lim0, a), a) : a - k;
    k = 0; while (k < aire && b + k + 0.02 < lim1 && !voz(b + k + 0.02)) k += 0.01; s.b = k < 0.03 && lim1 - b < 0.12 ? pozo(b, Math.max(lim1, b)) : b + k;
    s.a = Math.max(0, s.a); s.b = Math.min(dura, s.b); s.dice = piezas.slice(s.i, s.j + 1).map((p) => p.texto).filter(Boolean).join(' ');
  }
  return segs;
}

/* Clip sin nadie hablando: busca el pedazo con mejor luz, foco y movimiento parejo. Es una sospecha: hay que mirar la hoja. z0 y z1: en que parte del clip buscar. */
async function mejorPedazo(video, m, quiero, [z0, z1]) {
  const largo = Math.min(quiero, z1 - z0), n = 8, W = 64, H = 64;
  if (z1 - z0 <= quiero + 0.4) return [z0, z1];
  const { datos } = await ffmpeg([...(m.dura > 45 ? ['-skip_frame', 'nokey'] : []), '-i', video, '-an', '-vf', `fps=${n},scale=${W}:${H}:flags=area,format=gray`, '-f', 'rawvideo', 'pipe:1']), T = Math.floor(datos.length / (W * H)), foco = [], luz = [], mov = [];
  for (let f = 0; f < T; f++) { const o = f * W * H; let s = 0, l = 0, d = 0; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = o + y * W + x, v = datos[k]; l += v; s += Math.abs(4 * v - datos[k - 1] - datos[k + 1] - datos[k - W] - datos[k + W]); if (f) d += Math.abs(v - datos[k - W * H]); } const q = (W - 2) * (H - 2); foco.push(s / q); luz.push(l / q); mov.push(f ? d / q : 0); }
  const z = (l) => { const p = l.reduce((a, b) => a + b, 0) / l.length, s = Math.sqrt(l.reduce((a, b) => a + (b - p) ** 2, 0) / l.length) || 1; return l.map((x) => (x - p) / s); }, F = z(foco), M = z(mov), v = Math.round(largo * n), borde = Math.min(0.6, (z1 - z0 - largo) / 3); let mejor = [-1e9, Math.ceil(z0 * n)]; // en las puntas la camara se mueve
  for (let i = Math.ceil((z0 + borde) * n); i + v <= Math.min(T, (z1 - borde) * n); i++) { let s = 0; for (let k = i; k < i + v; k++) s += F[k] + (M[k] > 2 ? -1.5 : Math.min(0.8, M[k]) * 0.7) - (luz[k] < 45 ? 1.5 : 0); if (s > mejor[0]) mejor = [s, i]; }
  return [mejor[1] / n, Math.min(z1, mejor[1] / n + largo)];
}

/* Voz aparte: en que segundo cambia cada imagen. Prefiere el final de una frase; si no alcanza, una coma. Reparte parejo, sin pasar lo que dura cada una.
   momentos: [{ t, v }], donde se puede cambiar y cuanto molesta; topes: lo maximo que aguanta cada imagen. Devuelve los cortes, o null si no hay manera. */
function turnos(momentos, topes) {
  const n = topes.length, K = momentos.length, ideal = momentos[K - 1].t / n, C = Array.from({ length: n + 1 }, () => new Float64Array(K).fill(Infinity)), de = Array.from({ length: n + 1 }, () => new Int32Array(K)); C[0][0] = 0;
  for (let i = 1; i <= n; i++) for (let j = i; j < K; j++) for (let k = i - 1; k < j; k++) {
    const d = momentos[j].t - momentos[k].t; if (d > topes[i - 1] || d < 0.9 || C[i - 1][k] === Infinity) continue; const c = C[i - 1][k] + ((d - ideal) / ideal) ** 2 * 3 + (j < K - 1 ? momentos[j].v : 0); if (c < C[i][j]) { C[i][j] = c; de[i][j] = k; }
  }
  if (C[n][K - 1] === Infinity) return null; const r = [K - 1]; for (let i = n, j = K - 1; i > 0; i--) { j = de[i][j]; r.unshift(j); } return r.map((k) => momentos[k].t);
}

/* ---------- comando ---------- */
await comando(async () => {
  const op = opciones(process.argv.slice(2), ['pausa', 'aire', 'en'], USO); if (!op._.length) { console.log(USO); return 1; }
  exigirFfmpeg();
  const base = resolve(op.en || '.'), { videos, fotos, audios } = materialDe(op._), nom = nombres([...videos, ...audios]), pausa = numero(op, 'pausa', 0.45, 0.1, 5), aire = numero(op, 'aire', 0.1, 0, 0.5), marca = leerMarca(base), apodo = apodos([...videos, ...fotos, ...audios]), anotadas = op['sin-palabras'] ? new Map() : palabrasDe(base);
  const fichas = existsSync(join(base, 'salida/mirar/inventario.json')) ? leerJson(join(base, 'salida/mirar/inventario.json')) : {}, segmentos = [], voces = [], ojo = [], imagenes = [], largo = (l) => l.reduce((s, x) => s + (x.dura ?? x.hasta - x.desde), 0), en = op.en ? ` --en "${op.en}"` : ''; let antes = 0;
  const comandoPalabras = (v) => `node "${mostrar(join(AQUI, 'palabras.mjs'))}" "${ruta(process.cwd(), v)}" --texto "lo que dijo"${en}`;
  // que hay en cada archivo
  const M = []; for (const [lista, tipo] of [[videos, 'video'], [audios, 'audio']]) for (const v of lista) {
    const m = await medir(v), nombre = nom.get(v); if (!m.dura || !(tipo === 'audio' ? m.tieneAudio : m.tieneVideo)) { ojo.push(`${nombre}: no se puede leer, no lo use.`); continue; }
    const y = m.tieneAudio ? await leerPcm(v) : null, an = y && analizar(y); M.push({ v, tipo, m, nombre, y, an, P: anotadas.get(v), que: y ? queSuena(y, an) : 'nada', rel: ruta(base, v), ficha: (fichas.videos || []).find((q) => q.video === ruta(base, v)) });
  }
  const hablan = M.filter((x) => x.tipo === 'video' && (x.P || x.que === 'voz')), notas = M.filter((x) => x.tipo === 'audio' && (x.P || x.que === 'voz' ? !hablan.length || op._.some((q) => resolve(q) === x.v) || void ojo.push(`${basename(x.v)}: es un audio donde hablan, pero en los videos tambien. No lo use. Si es el relato, corre este comando con ese archivo y los videos que quieras ver mientras suena.`) : void ojo.push(`${basename(x.v)}: ${x.que === 'musica' ? 'parece musica. Si es de ustedes o tienen el permiso, va en "musica": { "archivo": "..." }' : 'no se oye a nadie hablando'}. No lo use.`)));
  /* encuadre y luz que midio mirar.mjs: el lugar donde estaba lo importante en ese momento del video */
  const verEn = (x, a, b) => { const T = x.ficha?.encuadres, r = {}; if (x.m.ancho * 16 > x.m.alto * 9 * 1.08) r.encuadre = T ? T.map(([c, d, q]) => [Math.min(b, d) - Math.max(a, c), q]).sort((p, q) => q[0] - p[0])[0][1] : 50; if (x.ficha?.luz) r.luz = x.ficha.luz; return r; };
  const F = fichas.fotos || [], sinMirar = [...M.filter((x) => x.tipo === 'video' && x.m.ancho * 16 > x.m.alto * 9 * 1.08 && !x.ficha).map((x) => apodo(x.v)), ...fotos.filter((f) => !F.some((z) => z.foto === ruta(base, f))).map(apodo)]; if (sinMirar.length) ojo.push(`${sinMirar.join(', ')}: no paso por mirar.mjs y va encuadrado al medio, a ciegas. Corre mirar.mjs con los mismos archivos${en} y despues este comando de nuevo.`);
  if (!M.some((x) => x.tipo === 'video') && !fotos.length) throw new Error([...ojo, 'Falta alguna imagen: sin un video o una foto no hay reel. Con una nota de voz alcanza con fotos del local o del producto.'].join('\n'));

  for (const x of [...notas, ...M.filter((q) => q.tipo === 'video')]) {
    const { v, m, nombre, rel, P, y, an, que } = x, nota = x.tipo === 'audio'; antes += m.dura;
    if (!nota && (notas.length || (que !== 'voz' && !P))) { imagenes.push(x); continue; } // sin nadie hablando, o con la voz aparte
    if (op.palabras && !P) throw new Error(`Faltan las palabras de "${basename(v)}" en esta carpeta. Primero: ${comandoPalabras(v)}   (o --transcribir)`);
    const agregar = (a, b, dice, zoom) => (nota ? voces : segmentos).push({ [nota ? 'archivo' : 'video']: rel, desde: +a.toFixed(2), hasta: +b.toFixed(2), ...(nota ? {} : verEn(x, a, b)), ...(zoom && !nota ? { zoom } : {}), ...(dice ? { dice } : {}) });
    // piezas: cada palabra (o cada tramo de voz si no hay palabras), con lo que sobra marcado
    let piezas, saco = [];
    if (P) {
      const w = P.palabras, mot = sobrantes(w); piezas = w.map((p, i) => ({ a: p.t, b: p.t + p.d, texto: p.texto, queda: !mot[i], motivo: mot[i] }));
      const huerfanos = an ? an.tramos.filter(([a, b]) => b - a > 0.12 && !w.some((p) => p.t < b - 0.03 && p.t + p.d > a + 0.03)) : [], tomas = P.tomas || [];
      for (const [a, b] of juntar(huerfanos, 0.35)) piezas.push({ a, b, texto: '', queda: false, motivo: tomas.some(([c, d]) => a < d && b > c) ? 'toma repetida' : 'sonido sin texto' });
      piezas.sort((p, q) => p.a - q.a);
    } else {
      const X = rasgos(y, an), T = an.tramos, { sobra } = repetidas(X, T);
      piezas = T.map(([a, b], i) => ({ a, b, texto: '', queda: !sobra.has(i), motivo: sobra.has(i) ? 'toma repetida' : null }));
      piezas.forEach((p, i) => { if (!p.queda) return; const solo = p.a - (piezas[i - 1]?.b ?? -9) > pausa && (piezas[i + 1]?.a ?? 1e9) - p.b > pausa; if (sostenido(X, p.a, p.b, T)) { p.queda = false; p.motivo = 'muletilla larga'; } else if (solo && p.b - p.a < 0.4) { p.queda = false; p.motivo = 'sonido corto'; ojo.push(`${nombre}: saque un sonido corto en ${num(p.a)}. Puede ser una muletilla o un golpe; si era un "si" o un "no", agregalo.`); } });
      if (!piezas.some((p) => p.queda)) piezas.forEach((p) => { p.queda = true; p.motivo = null; }); // si sobra todo, el que se equivoca es el oido
      ojo.push(`${nombre}: corte de oido, sin saber que dice. Con las palabras sale mejor y ademas hay subtitulos: ${comandoPalabras(v)}`);
    }
    const segs = segmentar(piezas, an, { pausa, aire, dura: m.dura });
    segs.forEach((s, i) => agregar(s.a, s.b, s.dice, i % 2 ? 1.12 : 0));
    // informe: que quedo, que salio y por que
    for (let i = 0; i < piezas.length; ) { if (piezas[i].queda) { i++; continue; } let j = i; while (j < piezas.length && !piezas[j].queda && piezas[j].motivo === piezas[i].motivo && (j === i || piezas[j].a - piezas[j - 1].b < 1)) j++; const t = piezas.slice(i, j).map((p) => p.texto).filter(Boolean).join(' '); saco.push({ a: piezas[i].a, b: piezas[j - 1].b, por: piezas[i].motivo + (t ? ` "${corto(t, 44)}"` : '') }); i = j; }
    const bordes = [{ b: 0 }, ...segs, { a: m.dura }]; for (let i = 0; i + 1 < bordes.length; i++) { const a = bordes[i].b, b = bordes[i + 1].a, lleno = saco.filter((s) => s.a < b && s.b > a).reduce((q, s) => q + s.b - s.a, 0); if (b - a - lleno > 0.3) saco.push({ a, b, por: `silencio (${num(b - a - lleno)} s)` }); }
    const queda = segs.reduce((s, q) => s + q.b - q.a, 0); console.log(`\n${ascii(nombre)}: ${num(m.dura)} s -> ${num(queda)} s en ${segs.length} segmento${segs.length === 1 ? '' : 's'}${P ? '' : ' (sin palabras)'}`);
    for (const l of [...segs.map((s) => ({ a: s.a, b: s.b, t: `queda  ${corto(s.dice || 'voz', 70)}` })), ...saco.map((s) => ({ a: s.a, b: s.b, t: `  saco ${s.por}` }))].sort((p, q) => p.a - q.a || p.b - q.b)) console.log(`  ${num(l.a, 2).padStart(6)} - ${num(l.b, 2).padStart(6)}  ${l.t}`);
  }
  /* imagenes: los clips sin voz y las fotos, en el orden de la carpeta */
  const todas = [...imagenes.map((x) => ({ nombre: basename(x.v), x, tope: x.m.dura - 0.05 })), ...fotos.map((f) => ({ nombre: basename(f), f, tope: 5 }))].sort((a, b) => (videos.length && fotos.length ? a.nombre.localeCompare(b.nombre, 'es', { numeric: true }) : 0));
  let sinVoz = false; const poner = async (q, dura, nota) => { // una imagen que dura tanto
    if (q.f) { const k = F.find((z) => z.foto === ruta(base, q.f)); segmentos.push({ foto: ruta(base, q.f), dura: +dura.toFixed(2), ...(k?.encuadre != null ? { encuadre: k.encuadre } : {}), ...(k?.luz ? { luz: k.luz } : {}), ...(nota ? { nota } : {}) }); return apodo(q.f); }
    sinVoz = true; const { x } = q, [a, fin] = await mejorPedazo(x.v, x.m, dura, q.zona), b = notas.length ? Math.min(x.m.dura, a + dura) : fin; segmentos.push({ video: x.rel, desde: +a.toFixed(2), ...(notas.length ? { dura: +(b - a).toFixed(2) } : { hasta: +b.toFixed(2) }), ...verEn(x, a, b), ...(nota ? { nota } : {}) }); return `${apodo(x.v)} ${num(a)}-${num(b)}`;
  };
  /* pocas imagenes: un clip largo aparece mas de una vez. Cada vez busca en su parte del clip, en orden: lo que se filmo antes se ve antes */
  const repetir = (L, faltan) => {
    const veces = (q) => L.filter((z) => z === q).length, van = new Map(); for (let k = 0; k < 3; k++) for (const q of L.filter((z) => z.x)) if (faltan() && q.x.m.dura > 4.5 * (k + 2) && veces(q) < k + 2) L.push(q);
    return L.map((q) => { if (!q.x) return q; const i = van.get(q) || 0, d = q.x.m.dura / veces(q); van.set(q, i + 1); return { ...q, zona: [d * i, d * (i + 1)], tope: d - 0.05 }; });
  };
  if (notas.length && todas.length) {
    // donde se puede cambiar de imagen, en segundos del reel. La voz arranca unos cuadros despues que la imagen
    const momentos = [{ t: 0, v: 0 }], dichas = []; let t = 0.17;
    for (const z of voces) { const W = (anotadas.get(resolve(base, z.archivo))?.palabras || []).filter((p) => p.t + p.d / 2 > z.desde && p.t + p.d / 2 < z.hasta), en = (s) => t + Math.min(z.hasta, Math.max(z.desde, s)) - z.desde; W.forEach((p, i) => { dichas.push({ t: en(p.t), texto: p.texto }); if (i + 1 < W.length) momentos.push({ t: Math.min(en(W[i + 1].t), en(p.t + p.d) + 0.08), v: [DEBILES.has(limpia(p.texto)) ? 4 : 2.5, 0.6, 0][signoFinal(p.texto)] }); }); t += z.hasta - z.desde; const s = signoFinal(W[W.length - 1]?.texto || '.'); momentos.push({ t, v: [1.5, 0.5, 0][s] }); }
    momentos[momentos.length - 1].t += 0.35; const T = momentos[momentos.length - 1].t;
    const caben = todas.slice(0, Math.max(1, Math.floor(T / 1.5))); if (caben.length < todas.length) ojo.push(`Sobran imagenes para ${num(T)} s de voz: quedaron afuera ${todas.slice(caben.length).map((q) => apodo(q.f || q.x.v)).join(', ')}.`);
    const L = repetir(caben, () => T / caben.length > 4.2);
    const cortes = turnos(momentos, L.map((q) => q.tope));
    if (cortes) for (const [i, q] of L.entries()) { const a = cortes[i], b = cortes[i + 1], dice = dichas.filter((p) => p.t >= a - 0.05 && p.t < b - 0.05).map((p) => p.texto).join(' '), cual = await poner(q, b - a, dice && `mientras dice: ${dice}`); console.log(`${i ? '' : '\nImagenes, repartidas sobre la voz:\n'}  ${num(a, 1).padStart(5)} - ${num(b, 1).padStart(5)}  ${cual}  ${dice ? `"${corto(dice, 60)}"` : ''}`); }
    else for (const q of L) await poner(q, Math.min(q.tope, T / L.length));
    if (T / L.length > 5) ojo.push(`Son ${L.length} imagen${L.length > 1 ? 'es' : ''} para ${num(T)} s: cada una queda mucho rato. Pedi ${Math.ceil(T / 3.5) - L.length} fotos o videos mas, o deja menos texto.`);
    ojo.push('Las imagenes van en el orden de la carpeta: cambia cual va en cada renglon para que se vea lo que se nombra. "dura" no se toca: sigue a las frases.');
  } else if (todas.length) {
    const L = repetir(todas, () => !segmentos.length && todas.length < 4); console.log('\nSin nadie hablando:');
    for (const q of L) { const cual = await poner(q, q.f ? 2.2 : 3); console.log(`  ${cual}${q.x ? `, de ${num(q.x.m.dura)} s` : ''}`); }
  }
  if (sinVoz) ojo.push('En los clips sin voz elegi el pedazo midiendo luz, foco y movimiento. Mira sus hojas y cambia "desde" y "hasta" si el gesto importante es otro.');
  /* mirar.mjs saca un cuadro cada tanto: sabe que alguien cambio de lugar, no el momento justo. Si cae cerca de un pedazo elegido hay que verlo, porque puede salir cortado */
  for (const x of M) {
    const cerca = (x.ficha?.encuadres || []).slice(1).map(([c]) => c).filter((c) => segmentos.some((s) => s.video === x.rel && c > s.desde - 1 && c < (s.hasta ?? s.desde + s.dura) + 1)); if (!cerca.length) continue;
    ojo.push(`${x.nombre}: lo importante cambia de lugar cerca de ${cerca.map((c) => num(c)).join(', ')}. Mira ese momento de cerca y corregi "encuadre", "desde" o "hasta" para que nadie quede cortado: node "${mostrar(join(AQUI, 'mirar.mjs'))}" "${ruta(process.cwd(), x.v)}" --desde ${Math.max(0, cerca[0] - 1.5).toFixed(1)} --hasta ${Math.min(x.m.dura, cerca[0] + 1.5).toFixed(1)}${en}`);
  }
  if (!segmentos.length) throw new Error('No quedo nada para usar. Mira el material con mirar.mjs.');
  const total = largo(segmentos), voz = [...segmentos, ...voces].some((s) => s.dice), c = marca?.contacto || {}, dato = [c.pedidos, c.instagram, c.whatsapp, c.direccion].find((x) => typeof x === 'string' && x) || '';
  const corte = { nombre: basename(base).replace(/^salida$/, 'reel'), titulo: { texto: '', dura: 2.6 }, segmentos, ...(voces.length ? { voz: voces } : {}), ...(voz ? { subtitulos: { estilo: 'palabra', lugar: 'abajo' } } : {}), musica: 'alegre', logo: Boolean(marca?.logoRuta), cierre: { texto: marca?.nombre || '', dato, dura: 2.4 }, portada: { en: 1, titulo: '' } };
  let f = join(base, 'corte.json'); if (existsSync(f) && !op.pisar) { f = join(base, 'corte-propuesto.json'); console.log('\nYa habia un corte.json: no lo toque. Lo nuevo va aparte (con --pisar lo reemplaza).'); }
  mkdirSync(base, { recursive: true }); writeFileSync(f, escribirCorte(corte));
  console.log(`\n${antes ? `De ${num(antes)} s de material quedan` : 'Son'} ${num(total)} s en ${segmentos.length} segmento${segmentos.length > 1 ? 's' : ''}: ${ruta(process.cwd(), f)}`);
  if (voces.length && largo(voces) > total + 0.2) ojo.push(`La voz dura ${num(largo(voces))} s y las imagenes ${num(total)}: suma clips o fotos, o el video queda corto.`);
  if (total > 60) ojo.push(`Quedan ${num(total)} s: es largo para un reel. Lee lo que dice cada segmento y deja solo lo que hace falta (15 a 45 s).`);
  if (total < 5) ojo.push('Queda muy poco material: suma otro clip o una foto.');
  ojo.forEach((x) => console.log('  OJO  ' + x));
  console.log(`Falta completar en ese archivo: titulo (el gancho), orden de los segmentos, portada y cierre.\nDespues: node "${mostrar(join(AQUI, 'editar.mjs'))}" "${ruta(process.cwd(), f)}" --borrador`);
  return 0;
});
/* un segmento por renglon: se lee y se corrige facil */
function escribirCorte(c) {
  const l = (x) => JSON.stringify(x).replace(/([,:])(?=(?:[^"\\]|\\.|"(?:[^"\\]|\\.)*")*$)/g, '$1 ').replace(/^\{/, '{ ').replace(/\}$/, ' }');
  return `{\n${Object.entries(c).map(([k, v]) => (Array.isArray(v) ? `  "${k}": [\n${v.map((x) => '    ' + l(x)).join(',\n')}\n  ]` : `  "${k}": ${typeof v === 'object' && v ? l(v) : JSON.stringify(v)}`)).join(',\n')}\n}\n`;
}
