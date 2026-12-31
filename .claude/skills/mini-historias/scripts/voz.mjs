#!/usr/bin/env node
// voz.mjs: las voces de la historia. Sin voces, el video sale con globos, musica y efectos.
//   node voz.mjs <carpeta> generar              cada personaje habla con una voz distinta, sin cuenta ni costo. Se instalan una vez: preparar.mjs --voces
//     --voz "Raul=M2,Nena=F2"   --tono "Abuelo=0.9"   --ritmo "Raul=0.95"   --moneda soles   --solo 03,07 (otra toma de esas lineas)   --de-nuevo (otra toma de todas)   --pisar (cambia tambien las que grabo una persona)
//   node voz.mjs <carpeta> lista                arma voces/PARA-GRABAR.md: cada linea, quien la dice y como
//   node voz.mjs <carpeta> importar             toma voces/grabado/01.m4a, 02.ogg... (un audio por linea) y los limpia
//   node voz.mjs <carpeta> partir <audio>       una sola grabacion con todas las lineas en orden: la corta por las pausas
//   node voz.mjs <carpeta> generar --motor elevenlabs|azure --voz "Nena=ID"     con la cuenta de la persona
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { abrir } from './comun/chrome.mjs';
import { PESO, VOCES, instalado, prender, repartir } from './comun/locutor.mjs';
import { leer as paraDecir } from './comun/leer.mjs';
import { escribirWav } from './comun/sintesis.mjs';
import { leerMarca } from './comun/marca.mjs';
import { limpiar, tramos } from './comun/voz.mjs';

const Habla = createRequire(import.meta.url)('../assets/motor/habla.js');
const args = process.argv.slice(2), op = {}, sueltos = [];
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { const k = args[i].slice(2); op[k] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; } else sueltos.push(args[i]);
const [dir, que = 'lista', extra] = sueltos, ORDENES = ['lista', 'importar', 'partir', 'generar'];
if (!dir || !ORDENES.includes(que)) { console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 8).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(1); }
const carpeta = resolve(dir), V = join(carpeta, 'voces'), G = join(V, 'grabado'), cfg = join(V, 'config.json');
const pares = (s) => (typeof s === 'string' ? Object.fromEntries(s.split(/,(?=[^,=]*=)/).map((x) => { const i = x.lastIndexOf('='); return i < 0 ? ['*', x.trim()] : [x.slice(0, i).trim(), x.slice(i + 1).trim().replace(/(\d),(\d)/, '$1.$2')]; })) : {});
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const llano = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(), sello = (f) => { const s = statSync(f); return `${s.size}-${Math.round(s.mtimeMs)}`; };
const huella = (s) => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36).slice(0, 5); };

async function lineas() {
  if (!existsSync(join(carpeta, 'index.html'))) throw new Error(`No hay una historia en ${carpeta}.`);
  const p = await abrir(pathToFileURL(join(carpeta, 'index.html')).href + '#render', { escala: 0.2 });
  try {
    await p.evaluar('window.__listo');
    const v = (await p.evaluar('__sonido()')).voces.filter((x) => !(x.voz && x.voz.muda)), vistas = new Set(), frase = (x) => `${x.quien}|${x.texto}`;
    // la misma frase, dicha y gritada, son dos voces; si siempre se dice igual, es una sola
    const clave = (x) => (x.modo !== 'normal' && v.some((y) => frase(y) === frase(x) && y.modo !== x.modo) ? `${frase(x)}|${x.modo}` : frase(x));
    return v.filter((x) => { const k = clave(x); if (vistas.has(k)) return false; vistas.add(k); return true; }).map((x, i) => ({ ...x, n: String(i + 1).padStart(2, '0'), clave: clave(x) }));
  } finally { await p.cerrar(); }
}
/* Una toma mala se nota sin escucharla: dura demasiado o demasiado poco para lo que dice, o tiene un hueco en el medio. 0 es que esta bien. */
function rareza(y, sr, espera) {
  const v = Math.round(sr * 0.02), e = []; for (let i = 0; i + v <= y.length; i += v) { let s = 0; for (let j = i; j < i + v; j++) s += y[j] * y[j]; e.push(Math.sqrt(s / v)); }
  const tope = Math.max(...e, 1e-6), a = e.findIndex((x) => x > tope * 0.05), b = e.findLastIndex((x) => x > tope * 0.05), dura = (b - a + 1) * 0.02; let hueco = 0, h = 0; for (let i = a; i <= b; i++) { h = e[i] < tope * 0.03 ? h + 0.02 : 0; hueco = Math.max(hueco, h); }
  const k = dura / Math.max(0.3, espera); return (k > 2.4 ? k - 2.4 : k < 0.45 ? 0.45 - k : 0) + (hueco > 1 ? hueco - 1 : 0) + (tope < 0.01 ? 5 : 0);
}
const aEstereo = (y, sr, n) => { const L = new Float32Array(n), k = sr / 48000; for (let i = 0; i < n; i++) { const p = i * k, q = Math.floor(p), f = p - q, a = y[q - 1] ?? 0, b = y[q] || 0, c = y[q + 1] || 0, d = y[q + 2] || 0; L[i] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); } return { L, R: L }; };
const leer = () => { try { return JSON.parse(readFileSync(join(V, 'voces.js'), 'utf8').replace(/^[^{]*/, '').replace(/;\s*$/, '')); } catch { return {}; } };
const guardar = (o) => writeFileSync(join(V, 'voces.js'), 'window.VOCES = ' + JSON.stringify(o) + ';\n');

async function poner(voces, l, archivo, origen, tonos, recorte = {}, mas = {}) {
  const tono = Number(tonos[l.quien] || tonos['*'] || 1) * (mas.tono || 1); if (!(tono > 0.5 && tono < 2)) throw new Error(`El tono de ${l.quien} tiene que estar entre 0.5 y 2.`);
  const r = await limpiar(archivo, { tono, ...recorte }), nombre = `${slug(l.quien)}-${slug(l.texto).slice(0, 24)}-${huella(l.clave)}.wav`;
  writeFileSync(join(V, nombre), r.wav);
  voces[l.clave] = { archivo: `voces/${nombre}`, dura: Math.round(r.dura * 1000) / 1000, fps: r.fps, envolvente: r.envolvente, origen, ...(mas.firma ? { firma: mas.firma, semilla: mas.semilla } : {}), ...(mas.de ? { de: mas.de } : {}) };
  const raro = r.dura > l.dura * 3 + 1 ? '  OJO: dura mucho para esta frase, escuchala' : r.dura < l.dura * 0.35 ? '  OJO: quedo muy corta, puede estar cortada' : '';
  console.log(`  ${l.n} ${l.quien}: "${l.texto}" ${r.dura.toFixed(1)} s${mas.dicho && mas.dicho.toLowerCase() !== l.texto.toLowerCase() ? `  (se dice: ${mas.dicho})` : ''}${raro}`);
}

const MOTORES = {
  async elevenlabs(l, voz, destino) {
    const k = process.env.ELEVENLABS_API_KEY; if (!k) throw new Error('Falta la variable de entorno ELEVENLABS_API_KEY. La carga la persona en su terminal; no la pegues en el chat ni en un archivo.');
    const r = await fetch(`${process.env.ELEVENLABS_URL || 'https://api.elevenlabs.io'}/v1/text-to-speech/${encodeURIComponent(voz)}?output_format=mp3_44100_128`, { method: 'POST', headers: { 'xi-api-key': k, 'content-type': 'application/json' }, body: JSON.stringify({ text: l.dicho, model_id: typeof op.modelo === 'string' ? op.modelo : 'eleven_multilingual_v2' }) });
    if (!r.ok) throw new Error(`ElevenLabs respondio ${r.status}: ${(await r.text()).slice(0, 300)}`);
    writeFileSync(destino + '.mp3', Buffer.from(await r.arrayBuffer())); return destino + '.mp3';
  },
  async azure(l, voz, destino) {
    const k = process.env.AZURE_SPEECH_KEY, reg = process.env.AZURE_SPEECH_REGION; if (!k || !reg) throw new Error('Faltan las variables de entorno AZURE_SPEECH_KEY y AZURE_SPEECH_REGION. Las carga la persona en su terminal; no las pegues en el chat ni en un archivo.');
    const x = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), idioma = /^[a-z]{2}-[A-Z]{2}/.exec(voz)?.[0] || 'es-AR';
    const r = await fetch(`${process.env.AZURE_SPEECH_URL || `https://${reg}.tts.speech.microsoft.com`}/cognitiveservices/v1`, { method: 'POST', headers: { 'Ocp-Apim-Subscription-Key': k, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'riff-24khz-16bit-mono-pcm', 'User-Agent': 'mini-historias' }, body: `<speak version="1.0" xml:lang="${idioma}"><voice name="${x(voz)}">${x(l.dicho)}</voice></speak>` });
    if (!r.ok) throw new Error(`Azure respondio ${r.status}: ${(await r.text()).slice(0, 300)}`);
    writeFileSync(destino + '.wav', Buffer.from(await r.arrayBuffer())); return destino + '.wav';
  },
};

try {
  mkdirSync(G, { recursive: true });
  const L = await lineas(); if (!L.length) throw new Error('La historia no tiene lineas habladas.');
  const quienes = [...new Set(L.map((l) => l.quien))], deAca = (o, donde) => Object.fromEntries(Object.entries(o).map(([k, v]) => { const q = k === '*' ? k : quienes.find((x) => x === k) || quienes.find((x) => llano(x) === llano(k)); if (!q) throw new Error(`En ${donde} dice "${k}" y en esta historia no habla nadie con ese nombre. Hablan: ${quienes.join(', ')}.`); return [q, v]; }));
  // lo elegido se recuerda en voces/config.json, con las voces separadas por motor (el ID de uno no le sirve al otro)
  const motor = typeof op.motor === 'string' ? op.motor : 'local', previo = existsSync(cfg) ? JSON.parse(readFileSync(cfg, 'utf8')) : {}, tonos = { ...(previo.tono || {}), ...deAca(pares(op.tono), '--tono') }, ritmos = { ...(previo.ritmo || {}), ...deAca(pares(op.ritmo), '--ritmo') }, nuevas = deAca(pares(op.voz), '--voz'), tipos = { ...(previo.tipos || {}) };
  const moneda = typeof op.moneda === 'string' ? op.moneda : previo.moneda, pais = (() => { try { return (leerMarca(carpeta) || {}).pais; } catch { return ''; } })(), dicho = (l) => paraDecir(l.suena || l.texto, { moneda, pais });
  const eleccion = nuevas['*'] ? nuevas : { ...((previo.voces || {})[motor] || {}), ...nuevas }, recordar = () => { if (que === 'generar' || op.tono) writeFileSync(cfg, JSON.stringify({ ...previo, tono: tonos, ritmo: ritmos, ...(moneda ? { moneda } : {}), ...(Object.keys(tipos).length ? { tipos } : {}), voces: { ...(previo.voces || {}), ...(que === 'generar' ? { [motor]: eleccion } : {}) } }, null, 1)); };
  const solo = typeof op.solo === 'string' ? op.solo.split(',').map((x) => x.trim().padStart(2, '0')) : null, van = L.filter((l) => !solo || solo.includes(l.n)), voces = leer(), antes = JSON.stringify(voces);
  const demas = (solo || []).filter((n) => !L.some((l) => l.n === n)); if (demas.length) throw new Error(`No hay ninguna linea ${demas.join(', ')}: la historia tiene de 01 a ${L[L.length - 1].n}.`);
  if (que === 'lista') {
    const f = (l) => `| ${l.n} | ${l.quien} | ${l.texto}${l.suena ? ` (decir: ${l.suena})` : ''} | ${[l.indicacion, { grito: 'gritando', susurro: 'susurrando' }[l.modo]].filter(Boolean).join(', ') || 'natural'} | ${voces[l.clave] ? 'lista' : ''} |`;
    writeFileSync(join(V, 'PARA-GRABAR.md'), `# Para grabar\n\n| N.º | Quién | Qué dice | Cómo | Voz |\n|---|---|---|---|---|\n${L.map(f).join('\n')}\n\n## Cómo grabar con el celular\n\n- Un lugar sin eco y sin heladeras prendidas cerca: el auto cerrado o un cuarto con ropa funcionan muy bien.\n- El teléfono a un palmo de la boca, un poco al costado para que no sople.\n- Actuala de más: lo que parece exagerado en persona queda justo en el video.\n- Si una sola persona hace todas las voces, no hace falta fingir: el tono de cada personaje se cambia después con \`--tono\`.\n\n## Cómo entregarlo (elegí una)\n\n1. **Un audio por línea**, con el número como nombre (\`01.m4a\`, \`02.m4a\`...), en la carpeta \`voces/grabado/\`.\n2. **Un solo audio** leyendo todas las líneas en este orden, con dos segundos de silencio entre una y otra.\n`);
    console.log(`${L.length} lineas. Hoja para grabar: ${join(V, 'PARA-GRABAR.md')}`); for (const l of L) console.log(`  ${l.n} ${l.quien}: "${l.texto}"${voces[l.clave] ? '  (ya tiene voz)' : ''}`);
    if (op.tono) console.log('El tono quedo anotado: se aplica al importar, partir o generar.');
  } else if (que === 'importar') {
    const audios = readdirSync(G).filter((x) => /\.(wav|mp3|m4a|ogg|opus|aac|flac|webm|mp4|amr|3gp)$/i.test(x)), por = {}, usados = new Set(), pone = (l, a) => { por[l.n] = a; usados.add(a); };
    if (!audios.length) throw new Error(`No hay audios en ${G}. Van con el numero de linea como nombre: 01.m4a, 02.m4a...`);
    const cuando = (a) => statSync(join(G, a)).mtimeMs, deOtra = (a, l) => Object.entries(voces).some(([k, v]) => k !== l.clave && v.de && v.de === sello(join(G, a)));
    for (const l of L) { const suyos = audios.filter((a) => (/^0*(\d{1,3})(?!\d)/.exec(a) || [])[1]?.padStart(2, '0') === l.n).sort((a, b) => deOtra(a, l) - deOtra(b, l) || cuando(b) - cuando(a)); if (suyos.length) pone(l, suyos[0]); suyos.slice(1).forEach((a) => usados.add(a)); if (suyos.length > 1) console.log(`  Hay ${suyos.length} audios con el ${l.n}: uso ${suyos[0]}.`); } // si se grabo de nuevo, vale el ultimo
    // sin numero: por el nombre de quien habla ("Nena 1", "Nena 2") y, si nadie esta nombrado, por orden de grabacion. Se dice cual fue a cada una, para que un cruce se note
    const orden = (a) => Number((/(\d{1,3})\D*$/.exec(a.replace(/\.\w+$/, '')) || [])[1]), sinNumero = audios.filter((a) => !usados.has(a)).sort((a, b) => cuando(a) - cuando(b) || a.localeCompare(b)), adivino = [];
    for (const q of [...quienes].sort((a, b) => b.length - a.length)) { const sus = sinNumero.filter((a) => !usados.has(a) && llano(a).includes(llano(q))).sort((a, b) => orden(a) - orden(b) || 0), suyas = van.filter((l) => l.quien === q && !por[l.n]); suyas.slice(0, sus.length).forEach((l, k) => { pone(l, sus[k]); adivino.push(l); }); }
    if (!usados.size && sinNumero.length === van.length) van.forEach((l, k) => { pone(l, sinNumero[k]); adivino.push(l); });
    if (adivino.length) console.log(`Hay audios sin numero: los puse por nombre o por orden de grabacion. Fijate que coincidan:\n${adivino.sort((a, b) => a.n - b.n).map((l) => `  ${por[l.n]} -> ${l.n} ${l.quien}: "${l.texto}"`).join('\n')}`);
    const quedan = audios.filter((a) => !usados.has(a) && !Object.values(voces).some((v) => v.de && v.de === sello(join(G, a)))); if (!usados.size) throw new Error(`En ${G} hay ${audios.length} audios y la historia tiene ${van.length} lineas. Nombralos con el numero de linea: 01.m4a, 02.m4a...`); if (quedan.length) console.log(`  OJO  No use ${quedan.join(', ')}: ponele el numero de su linea.`);
    for (const l of van) { // si se agrego o se saco una linea, los numeros se corren: un audio ya puesto no se muda a otra frase
      const a = por[l.n]; if (!a) continue; const de = sello(join(G, a)), duena = !solo && Object.entries(voces).find(([k, v]) => k !== l.clave && v.de === de), sigue = duena && L.find((x) => x.clave === duena[0]);
      if (duena && (sigue || voces[l.clave])) console.log(`  OJO  ${a} ${sigue ? `es la voz de "${sigue.texto}", que ahora es la ${sigue.n}: la dejo ahi.` : `era la voz de una frase que ya no esta: la ${l.n} sigue con la suya.`}${voces[l.clave] ? '' : ` A la ${l.n}, "${l.texto}", le falta la suya: grabala con ese numero.`}`); else await poner(voces, l, join(G, a), 'grabada', tonos, {}, { de });
    }
    guardar(voces);
  } else if (que === 'partir') {
    const a = extra && [extra, join(G, extra), join(carpeta, extra)].find((x) => existsSync(x)); if (!a) throw new Error('Decime que audio partir: node voz.mjs <carpeta> partir toma.m4a');
    const manual = typeof op.cortes === 'string' ? op.cortes.split(',').map((x) => x.split('-').map(Number)) : null, r = manual ? { exacto: manual.length === van.length, tramos: manual } : await tramos(a, van.length);
    if (!r.exacto) throw new Error(`Encontre ${r.tramos.length} frases y la historia tiene ${van.length} lineas. No adivino: pasame los cortes con --cortes "inicio-fin,inicio-fin,...".\nLo que encontre: ${r.tramos.map(([x, y]) => `${x.toFixed(1)}-${y.toFixed(1)}`).join(',')}`);
    for (const [i, l] of van.entries()) { const [x, y] = r.tramos[i]; await poner(voces, l, a, 'grabada', tonos, { desde: Math.max(0, x - 0.12), dura: y - x + 0.3 }); }
    guardar(voces);
  } else {
    // lo que grabo una persona, y lo que ya se pago, no se toca salvo que lo pidan
    const de = (l) => (voces[l.clave] || {}).origen || '', grabada = (l) => !op.pisar && de(l) === 'grabada', servicio = (o) => /^sintetica \((?!Supertonic)(\w+)/.exec(o)?.[1], pago = (q) => !op.pisar && motor === 'local' && L.filter((l) => l.quien === q).map((l) => servicio(de(l))).find(Boolean);
    const libres = L.filter((l) => !grabada(l) && !pago(l.quien)), hacer = van.filter((l) => libres.includes(l)), esta = (l, firma) => { const hay = voces[l.clave]; return hay && !solo && !op['de-nuevo'] && hay.firma === firma && existsSync(join(carpeta, hay.archivo)); };
    const deGente = solo ? van.filter(grabada) : []; if (deGente.length) console.log(`  OJO  ${deGente.map((l) => l.n).join(', ')}: la voz la grabo una persona y no la toque. Para cambiarla igual, suma --pisar.`);
    for (const l of van) if (pago(l.quien) && !voces[l.clave]) console.log(`  OJO  A ${l.quien} le falta la ${l.n} y habla con ${pago(l.quien)}: completala con --motor ${pago(l.quien)} --solo ${l.n}.`);
    let estaban = van.filter((l) => !hacer.includes(l) && voces[l.clave]).length, hechas = 0; const tmp = mkdtempSync(join(tmpdir(), 'voces-'));
    try {
      if (motor === 'local' && hacer.length) {
        if (!instalado()) throw new Error(`Faltan las voces. Se bajan una sola vez (${PESO}), con permiso de la persona:\n  node "${fileURLToPath(new URL('./preparar.mjs', import.meta.url))}" --voces`);
        const tipoDe = (q) => { const v = L.find((l) => l.quien === q).voz || {}; return [v.tipo, v.gente].filter(Boolean).join(', '); };
        for (const q of quienes) if (nuevas[q] || nuevas['*']) tipos[q] = 'elegida'; else if (eleccion[q] && tipos[q] && tipos[q] !== 'elegida' && tipos[q] !== tipoDe(q)) { delete eleccion[q]; delete tipos[q]; console.log(`  ${q}: cambio su voz en historia.js, le elijo otra.`); }
        const reparto = repartir(libres, eleccion['*'] ? Object.fromEntries(libres.map((l) => [l.quien, eleccion['*']])) : eleccion);
        for (const [q, r] of Object.entries(reparto)) { eleccion[q] = r.voz + (r.tono === 1 ? '' : '*' + r.tono); tipos[q] ??= tipoDe(q); console.log(`  ${q}: ${eleccion[q]}, ${VOCES[r.voz]}`); } delete eleccion['*']; let boca;
        for (const l of hacer) {
          const r = reparto[l.quien], hay = voces[l.clave], d = dicho(l), susurro = l.modo === 'susurro', grito = l.modo === 'grito', ritmo = r.ritmo * (Number(ritmos[l.quien] || ritmos['*']) || 1) * (susurro ? 0.95 : 1);
          const firma = huella([r.voz, r.tono, tonos[l.quien] || tonos['*'] || 1, ritmo.toFixed(3), l.modo, d].join('|')); if (!/\p{L}/u.test(d)) continue; if (esta(l, firma)) { estaban++; continue; }
          boca ??= await prender(); const espera = Habla.silabear(d, { ritmo }).dura; let mejor = null, semilla = hay && hay.firma === firma ? (hay.semilla || 0) : 0;
          for (let vez = 0; vez < 3; vez++) { semilla++; const y = await boca.decir(d, r.voz, { ritmo, semilla }), falla = rareza(y, boca.sr, espera); if (!mejor || falla < mejor.falla) mejor = { y, falla, semilla }; if (falla === 0) break; }
          const f = join(tmp, l.n + '.wav'), n = Math.ceil((mejor.y.length / boca.sr) * 48000); writeFileSync(f, escribirWav({ n, ...aEstereo(mejor.y, boca.sr, n) }));
          await poner(voces, l, f, `sintetica (Supertonic, ${r.voz})`, tonos, { sintetica: true, susurro, volumen: grito ? -17 : -19 }, { tono: r.tono * (grito ? 1.03 : 1), firma, semilla: mejor.semilla, dicho: d }); guardar(voces); hechas++;
        }
      } else if (motor !== 'local') {
        const m = MOTORES[motor]; if (!m) throw new Error(`Elegi un motor: ${Object.keys(MOTORES).join(', ')}. Sin --motor usa las voces de la computadora.`);
        const base = { azure: 'es-AR-ElenaNeural' }[motor]; if (motor === 'azure' && hacer.some((l) => !eleccion[l.quien] && !eleccion['*'])) console.log(`  OJO  Sin --voz uso ${base}, que es argentina. Si el negocio es de otro pais, elegi una de ahi.`);
        const pedidos = {}; for (const l of hacer) {
          const voz = eleccion[l.quien] || eleccion['*'] || base, d = dicho(l), firma = huella([motor, voz, op.modelo || '', tonos[l.quien] || tonos['*'] || 1, l.modo, d].join('|')); if (!voz) throw new Error(`Falta decir que voz usa cada uno: --voz "${quienes.map((q) => `${q}=ID`).join(',')}"`); if (esta(l, firma)) { estaban++; continue; }
          const grito = l.modo === 'grito', audio = (pedidos[`${voz}|${d}`] ??= await m({ ...l, dicho: d }, voz, join(tmp, l.n))); // la misma frase con la misma voz se paga una vez
          await poner(voces, l, audio, `sintetica (${motor}, ${voz})`, tonos, { sintetica: true, susurro: l.modo === 'susurro', volumen: grito ? -17 : -19 }, { tono: grito ? 1.03 : 1, firma, dicho: d }); guardar(voces); hechas++;
        }
      }
    } finally { rmSync(tmp, { recursive: true, force: true }); }
    if (estaban) console.log(estaban === 1 ? '1 linea ya tenia su voz y quedo como estaba.' : `${estaban} lineas ya tenian su voz y quedaron como estaban.`);
    if (L.some((l) => /^sintetica/.test(de(l)))) console.log('Estas voces estan hechas con IA: hay que avisarlo al publicar, lo piden su licencia y las redes (ver Entrega en SKILL.md).');
  }
  recordar();
  if (que !== 'lista') { const faltan = L.filter((l) => !voces[l.clave]); console.log(faltan.length ? `Faltan ${faltan.length}: ${faltan.map((l) => l.n).join(', ')} (esas van sin voz).` : 'Todas las lineas tienen voz.'); if (JSON.stringify(voces) !== antes) console.log('La duracion de las lineas cambio: volve a correr cuadros.mjs antes de renderizar.'); }
} catch (e) { console.error('ERROR ' + e.message); process.exitCode = 1; }
