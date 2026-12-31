#!/usr/bin/env node
// palabras.mjs: que se dice y en que segundo. Escribe salida/palabras/<nombre>.json (para editar.mjs) y un .txt facil de corregir a mano.
//   node palabras.mjs <video> --texto "lo que dijo"  |  --guion texto.txt      reparte ese texto sobre la voz; no descarga nada
//   node palabras.mjs <video> --transcribir [--bajar] [--nombres "Copo, sambayon"]   escucha y escribe solo (faster-whisper, con uv)
//   node palabras.mjs <video> --corregir salida/palabras/<nombre>.txt          vuelve a leer el .txt corregido
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARPETA, exigirFfmpeg, ffmpeg, medir } from './comun/ffmpeg.mjs';
import { analizar, leerPcm, limpia, queSuena, signoFinal, silabas } from './comun/habla.mjs';
import { leerMarca } from './comun/marca.mjs';
import { alinear } from './comun/oido.mjs';
import { ascii, comando, corto, leerJson, leerTexto, num, opciones, palabrasDe, ruta, slug } from './comun/util.mjs';

const USO = 'Uso: node palabras.mjs <video> [--texto "lo que dijo" | --guion texto.txt | --transcribir [--bajar] | --corregir archivo.txt] [--nombres "Copo, sambayon"] [--nombre x] [--en carpeta]';
const MODELOS = join(CARPETA, 'modelos'), MODELO = 'small';

/* ---------- texto ---------- */
/* Saca acotaciones entre parentesis y pega los signos sueltos a la palabra de al lado. */
function enPalabras(texto) {
  const r = [];
  for (const w of texto.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').split(/\s+/)) { if (!w) continue; if (/[\p{L}\p{N}]/u.test(w)) r.push(w); else if (r.length && !/^[-–—*•]+$/.test(w)) r[r.length - 1] += w; }
  return r;
}
/* Un renglon por frase: corta en el punto, en una pausa o cuando se hace largo. */
function frases(palabras) {
  const r = []; let f = [];
  palabras.forEach((p, i) => { f.push(p); const s = palabras[i + 1]; if (!s || /[.!?…]["'»”)]*$/.test(p.texto) || s.t - (p.t + p.d) > 0.6 || (f.length >= 9 && /[,;:]$/.test(p.texto)) || f.length >= 18) { r.push(f); f = []; } });
  return r;
}
function escribirTxt(archivo, palabras, video, origen) {
  const h = (t) => num(t, 2).padStart(6, ' ');
  writeFileSync(archivo, `# Lo que se dice en "${basename(video)}". ${origen === 'transcripcion' ? 'Lo escribió la PC escuchando: puede tener errores, sobre todo en nombres propios.' : 'Los tiempos los calculó la PC.'}
# Cada renglón es una frase: [empieza - termina] y lo que se dice. Se puede corregir el texto, los tiempos o borrar un renglón entero.
# Cuando esté, guardá el archivo y avisale a Claude: lo vuelve a leer con --corregir. Lo que empieza con # no cuenta.

${frases(palabras).map((f) => `[${h(f[0].t)} - ${h(f[f.length - 1].t + f[f.length - 1].d)}] ${f.map((p) => p.texto).join(' ')}`).join('\n')}
`);
}

/* ---------- volver a leer el .txt ---------- */
function corregir(archivo, viejas) {
  const T = '(\\d+(?::\\d+)?(?:[.,]\\d+)?)', re = new RegExp(`^\\s*\\[?\\s*${T}\\s*(?:-|–|—|a)\\s*${T}\\s*\\]?\\s*(.*)$`), s = (x) => { const [m, q] = x.replace(',', '.').split(':'); return q === undefined ? Number(m) : Number(m) * 60 + Number(q); }, lineas = [];
  leerTexto(archivo).split(/\r?\n/).forEach((l, i) => {
    if (!l.trim() || /^\s*#/.test(l)) return; const m = re.exec(l);
    if (!m) { if (!lineas.length) throw new Error(`Al renglon ${i + 1} le falta el tiempo. Tiene que quedar asi: [1,20 - 3,45] lo que se dice.`); lineas[lineas.length - 1].texto += ' ' + l; return; } // alguien apreto Enter en el medio de una frase
    const a = s(m[1]), b = s(m[2]); if (b <= a) throw new Error(`En el renglon ${i + 1} la frase termina (${m[2]}) antes de empezar (${m[1]}).`); lineas.push({ a, b, texto: m[3], n: i + 1 });
  });
  if (!lineas.length) throw new Error('El archivo no tiene ningun renglon con texto.');
  lineas.sort((x, y) => x.a - y.a); const r = []; let nuevas = 0;
  for (const l of lineas) {
    const w = enPalabras(l.texto); if (!w.length) continue;
    const o = viejas.filter((p) => p.t + p.d / 2 > l.a - 0.02 && p.t + p.d / 2 < l.b + 0.02), A = o.map((p) => limpia(p.texto)), B = w.map(limpia);
    // palabras que siguen iguales conservan su tiempo; las cambiadas se reparten en el hueco, segun sus silabas
    const M = Array.from({ length: A.length + 1 }, () => new Int32Array(B.length + 1)); for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) M[i][j] = A[i] === B[j] ? M[i + 1][j + 1] + 1 : Math.max(M[i + 1][j], M[i][j + 1]);
    const par = new Array(B.length).fill(null); if (A.length === B.length) o.forEach((p, i) => (par[i] = p)); else for (let i = 0, j = 0; i < A.length && j < B.length; ) { if (A[i] === B[j]) par[j++] = o[i++]; else if (M[i + 1][j] >= M[i][j + 1]) i++; else j++; }
    const f = w.map((texto, j) => (par[j] ? { t: par[j].t, d: par[j].d, texto } : { texto }));
    nuevas += f.filter((p) => p.t === undefined).length;
    for (let j = 0; j < f.length; j++) {
      if (f[j].t !== undefined) continue; let i = j, k = j; const sigue = () => { while (k < f.length && f[k].t === undefined) k++; }; sigue();
      const P = f.map((p) => silabas(p.texto) + 0.3), desde = () => (i ? f[i - 1].t + f[i - 1].d : Math.min(l.a, f[k]?.t ?? l.a)), hasta = () => (k < f.length ? f[k].t : l.b), suma = () => P.slice(i, k).reduce((x, y) => x + y, 0);
      while (hasta() - desde() < suma() * 0.09 && (i > 0 || k < f.length)) { if (i > 0) i--; if (k < f.length) { k++; sigue(); } } // no hay lugar: las vecinas se corren un poco
      const a = desde(), b = Math.max(hasta(), a + 0.1), S = suma(); let t = a; for (let q = i; q < k; q++) { const d = ((b - a) * P[q]) / S; f[q].t = t; f[q].d = Math.max(0.05, d); t += d; } j = k - 1;
    }
    // si movieron los tiempos del renglon, las palabras se estiran para calzar
    const a0 = f[0].t, b0 = f[f.length - 1].t + f[f.length - 1].d; if (Math.abs(a0 - l.a) > 0.03 || Math.abs(b0 - l.b) > 0.03) { const k = (l.b - l.a) / Math.max(0.05, b0 - a0); for (const p of f) { p.t = l.a + (p.t - a0) * k; p.d *= k; } }
    r.push(...f);
  }
  return { palabras: r, nuevas };
}

/* ---------- transcribir ---------- */
const modeloListo = () => { const d = join(MODELOS, `models--Systran--faster-whisper-${MODELO}`, 'snapshots'); return existsSync(d) && readdirSync(d).some((x) => existsSync(join(d, x, 'model.bin'))); };
const PEDIR = `Para escuchar y escribir sola, la PC tiene que bajar una vez el modelo de voz (unos 480 MB) y sus programas (unos 100 MB). Queda en ${CARPETA} y despues anda sin internet.
Si la persona esta de acuerdo, corre el mismo comando agregando --bajar.
Para no bajar nada: pedile que escriba o dicte lo que dijo, palabra por palabra, y usa --texto "..." o --guion archivo.txt.`;
async function transcribir(video, sal, nombres, bajar) {
  const propio = process.env.PYTHON_PALABRAS; // para quien ya tiene un Python con faster-whisper
  if (!modeloListo() && !bajar) throw new Error(`Falta el modelo de voz.\n${PEDIR}`);
  if (!propio && spawnSync('uv', ['--version'], { encoding: 'utf8' }).status !== 0) throw new Error('Falta uv, el programa que instala lo de Python sin ensuciar la PC.\nWindows: winget install astral-sh.uv   |   Mac o Linux: https://docs.astral.sh/uv/   (preguntale a la persona antes de instalarlo)');
  mkdirSync(MODELOS, { recursive: true });
  const wav = join(sal, '.voz.wav'), json = join(sal, '.voz.json'), py = join(dirname(fileURLToPath(import.meta.url)), 'transcribir.py');
  await ffmpeg(['-i', video, '-map', '0:a:0', '-vn', '-af', 'aresample=async=1:first_pts=0', '-ac', '1', '-ar', '16000', wav]);
  const a = [py, '--wav', wav, '--salida', json, '--modelos', MODELOS, '--modelo', MODELO, '--hilos', String(Math.max(1, Math.min(8, cpus().length))), ...(nombres ? ['--nombres', nombres] : []), ...(bajar ? ['--bajar'] : [])];
  const env = { ...process.env, PYTHONUTF8: '1', HF_HUB_DISABLE_TELEMETRY: '1', HF_HUB_DISABLE_SYMLINKS_WARNING: '1', ...(bajar ? {} : { HF_HUB_OFFLINE: '1' }), UV_CACHE_DIR: join(CARPETA, 'uv') };
  console.log(bajar && !modeloListo() ? 'Bajando el modelo la primera vez (unos 480 MB). Puede tardar varios minutos...' : 'Escuchando el video...');
  try {
    const { c, err } = await new Promise((ok, mal) => {
      const p = propio ? spawn(propio, a, { env }) : spawn('uv', ['run', ...(bajar ? [] : ['--offline']), '--script', ...a], { env }); let err = '', dicho = 0;
      p.stdout.on('data', (d) => { const m = /AVANCE ([\d.]+) ([\d.]+)/.exec(String(d)); if (m && m[1] - dicho > 60) { dicho = Number(m[1]); console.log(`  va por el segundo ${num(m[1], 0)} de ${num(m[2], 0)}`); } });
      p.stderr.on('data', (d) => (err += d)); p.on('error', mal); p.on('close', (c) => ok({ c, err }));
    });
    if (c === 0 && existsSync(json)) return leerJson(json);
    if (!bajar && (c === 3 || c === 4 || /offline|not found in the cache|no solution|network/i.test(err))) throw new Error(`Falta bajar una parte.\n${PEDIR}`);
    throw new Error(`No se pudo transcribir: ${err.trim().split('\n').slice(-3).join(' ').slice(0, 400)}`);
  } finally { for (const f of [wav, json]) rmSync(f, { force: true }); }
}

/* ---------- comando ---------- */
await comando(async () => {
  const op = opciones(process.argv.slice(2), ['guion', 'texto', 'corregir', 'nombres', 'nombre', 'en'], USO), video = op._[0] && resolve(op._[0]);
  if (!video) { console.log(USO); return 1; }
  if (op._.length > 1) throw new Error(`Sobra "${ascii(op._[1])}": va un solo video. Si el texto tiene comillas adentro, guardalo en un .txt y pasalo con --guion.`);
  if (!existsSync(video)) throw new Error(`No encuentro "${op._[0]}". Si el nombre tiene espacios, ponelo entre comillas.`);
  if (!(op.guion || op.texto || op.transcribir || op.corregir)) throw new Error(`Falta decir de donde salen las palabras: --texto o --guion si las tenes escritas, --transcribir para que las escuche la PC.\n${USO}`);
  exigirFfmpeg();
  const base = resolve(op.en || '.'), sal = join(base, 'salida', 'palabras'), anotadas = palabrasDe(base), ocupado = (n) => [...anotadas].some(([v, x]) => v !== video && basename(x.archivo, '.json') === n);
  let nombre = op.nombre || (anotadas.has(video) ? basename(anotadas.get(video).archivo, '.json') : slug(video)); for (let k = 2; !op.nombre && ocupado(nombre); k++) nombre = `${slug(video)}-${k}`; // dos "video.mp4" de carpetas distintas no se pisan
  const json = join(sal, nombre + '.json'), txt = join(sal, nombre + '.txt'), m = await medir(video), ojo = []; mkdirSync(sal, { recursive: true });
  let palabras, origen, tomas = [];
  if (op.corregir) {
    const antes = existsSync(json) ? leerJson(json) : null, r = corregir(op.corregir, antes?.palabras || []); palabras = r.palabras; tomas = antes?.tomas || []; origen = 'corregido';
    if (palabras.length && palabras[palabras.length - 1].t > (m.dura || 1e9)) throw new Error(`Hay tiempos mas alla del final del video (${num(m.dura)} s). Revisa el ultimo renglon.`);
    console.log(`${palabras.length} palabras leidas de ${ascii(basename(op.corregir))}${r.nuevas ? `; ${r.nuevas} cambiaron y se acomodaron en su lugar` : ''}.`);
  } else {
    if (!m.tieneAudio && !m.dura) throw new Error(`"${basename(video)}" no se puede leer. Pedi que lo manden de nuevo, como archivo.`); if (!m.tieneAudio) throw new Error('Este video no tiene audio: no hay palabras que ubicar. Para poner texto en pantalla usa "titulo" o "placas" en corte.json.');
    if (op.transcribir) {
      const k = leerMarca(base), propios = [op.nombres, k?.nombre, ...(k?.productos || []).slice(0, 25)].filter((x) => typeof x === 'string' && x).join(', ').slice(0, 400);
      const r = await transcribir(video, sal, propios, op.bajar); origen = 'transcripcion'; palabras = r.map(({ t, d, texto }) => ({ t, d, texto }));
      const dudas = r.filter((p) => p.seguro < 0.5); if (dudas.length) ojo.push(`Palabras que no se entendieron bien: ${dudas.slice(0, 12).map((p) => `"${ascii(p.texto)}" (${num(p.t)})`).join(', ')}. Corregilas en el .txt.`);
      if (!palabras.length) throw new Error('No se escucho ninguna palabra en este video.');
    } else {
      const w = enPalabras(op.guion ? leerTexto(op.guion) : op.texto); if (!w.length) throw new Error('El texto esta vacio.');
      const y = await leerPcm(video), an = analizar(y), que = queSuena(y, an); if (!an.micro.length) throw new Error('No se escucha ninguna voz en este video. Fijate si es el archivo correcto.');
      const r = alinear(y, an, w); palabras = r.palabras; tomas = r.tomas.map((g) => [g.desde, g.hasta]); origen = 'guion';
      if (que !== 'voz') ojo.push('No parece haber una voz clara: puede que los tiempos no sirvan. Mira los subtitulos en un borrador.');
      const solos = an.tramos.filter(([a, b]) => { const s = b - a - palabras.reduce((q, p) => q + Math.max(0, Math.min(b, p.t + p.d) - Math.max(a, p.t)), 0); return s > 0.5 && s > (b - a) * 0.5 && !tomas.some(([c, d]) => a < d && b > c); }); // se oye voz y no hay palabras
      if (r.sinDecir.length) ojo.push(`Esto esta en el texto y no se oye: ${r.sinDecir.map((x) => `"${corto(x, 60)}"`).join(', ')}. Lo deje afuera. Si se dice, agregalo en el .txt con su tiempo.`);
      if (solos.length) ojo.push(`Se oye voz y el texto no dice que es en ${solos.slice(0, 8).map(([a, b]) => `${num(a)}-${num(b)}`).join(', ')}. Si es algo que se tira ("bueno, ahi va"), no hace falta nada: proponer.mjs lo saca. Si es parte de lo que cuenta, agregala al texto y volve a correr.`);
      if (r.forzado || r.calce > -0.36) ojo.push('El texto no se parece a lo que se oye: puede ser de otro video, o haber mucho ruido. Fijate que sea el de este, y si es, mira los subtitulos en un borrador antes de confiar en los tiempos.');
      if (w.length > 20 && w.filter((x) => signoFinal(x)).length < w.length / 25) ojo.push('Al texto le faltan puntos y comas: los subtitulos salen tal cual, y sin ellos los tiempos se ubican peor. Escribilo bien, tambien con tildes, y volve a correr.');
      if (tomas.length) console.log(`Se oyen ${tomas.length} toma${tomas.length > 1 ? 's repetidas que no estan' : ' repetida que no esta'} en el texto: ${tomas.map(([a, b]) => `${num(a)}-${num(b)}`).join(', ')}. Quedan afuera.`);
    }
  }
  palabras = palabras.map((p) => ({ t: +p.t.toFixed(3), d: +p.d.toFixed(3), texto: p.texto }));
  writeFileSync(json, JSON.stringify({ video: ruta(base, video), origen, ...(tomas.length ? { tomas: tomas.map((t) => t.map((x) => +x.toFixed(2))) } : {}), palabras }).replace(/\{"t"/g, '\n{"t"'));
  if (!op.corregir || resolve(op.corregir) !== txt) escribirTxt(txt, palabras, video, origen);
  console.log(`${palabras.length} palabras, del segundo ${num(palabras[0].t)} al ${num(palabras[palabras.length - 1].t + palabras[palabras.length - 1].d)}.`);
  for (const f of frases(palabras).slice(0, 40)) console.log(`  ${num(f[0].t, 2).padStart(6)} - ${num(f[f.length - 1].t + f[f.length - 1].d, 2).padStart(6)}  ${corto(f.map((p) => p.texto).join(' '), 90)}`);
  ojo.forEach((x) => console.log('  OJO  ' + x));
  console.log(`Para corregir a mano: ${ruta(process.cwd(), txt)}`);
  return 0;
});
