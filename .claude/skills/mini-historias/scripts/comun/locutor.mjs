// locutor.mjs: voces reales en castellano, dentro de la computadora: sin cuenta, sin costo y sin mandar nada afuera.
// Voces: Supertonic 3, de Supertone (licencia OpenRAIL-M: pide avisar que la voz esta hecha con IA). Motor: onnxruntime-web (MIT).
// Se bajan una sola vez, con permiso de la persona, y cada archivo se compara con su huella.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { pathToFileURL } from 'node:url';
import { CARPETA } from './ffmpeg.mjs';

export const LUGAR = process.env.VOCES_PATH || join(CARPETA, 'voces'), PESO = 'unos 400 MB';
const VOZ = 'https://huggingface.co/Supertone/supertonic-3/resolve/3cadd1ee6394adea1bd021217a0e650ede09a323/', ORT = '1.31.1', MOTOR = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT}/dist/`;
const DEL_MOTOR = [
  ['ort.node.min.mjs', 29181, '9bdb8aaab1d0deabe6f38572ad4d6f8b793bad8a5e184f8aa4fcc0d8cace7810'],
  ['ort-wasm-simd-threaded.mjs', 24738, '30ed0b5cd1182ede931fea448afb567d4dc705ec957af09f108a2be5f770dac3'],
  ['ort-wasm-simd-threaded.wasm', 14848852, '4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d'],
];
const DE_LA_VOZ = [
  ['onnx/duration_predictor.onnx', 3700147, 'c3eb91414d5ff8a7a239b7fe9e34e7e2bf8a8140d8375ffb14718b1c639325db'],
  ['onnx/text_encoder.onnx', 36416150, 'c7befd5ea8c3119769e8a6c1486c4edc6a3bc8365c67621c881bbb774b9902ff'],
  ['onnx/vector_estimator.onnx', 256534781, '883ac868ea0275ef0e991524dc64f16b3c0376efd7c320af6b53f5b780d7c61c'],
  ['onnx/vocoder.onnx', 101424195, '085de76dd8e8d5836d6ca66826601f615939218f90e519f70ee8a36ed2a4c4ba'],
  ['onnx/tts.json', 8253, '42078d3aef1cd43ab43021f3c54f47d2d75ceb4e75f627f118890128b06a0d09'],
  ['onnx/unicode_indexer.json', 277676, '9bf7346e43883a81f8645c81224f786d43c5b57f3641f6e7671a7d6c493cb24f'],
  ['voice_styles/F1.json', 292046, 'bbdec6ee00231c2c742ad05483df5334cab3b52fda3ba38e6a07059c4563dbc2'],
  ['voice_styles/F2.json', 292423, '7c722c6a72707b1a77f035d67f0d1351ba187738e06f7683e8c72b1df3477fc6'],
  ['voice_styles/F3.json', 290794, '12f6ef2573baa2defa1128069cb59f203e3ab67c92af77b42df8a0e3a2f7c6ab'],
  ['voice_styles/F4.json', 291808, 'c2fa764c1225a76dfc3e2c73e8aa4f70d9ee48793860eb34c295fff01c2e032b'],
  ['voice_styles/F5.json', 291479, '45966e73316415626cf41a7d1c6f3b4c70dbc1ba2bee5c1978ef0ce33244fc8d'],
  ['voice_styles/M1.json', 291748, 'e35604687f5d23694b8e91593a93eec0e4eca6c0b02bb8ed69139ab2ea6b0a5b'],
  ['voice_styles/M2.json', 292055, 'b76cbf62bac707c710cf0ae5aba5e31eea1a6339a9734bfae33ab98499534a50'],
  ['voice_styles/M3.json', 290198, 'ea1ac35ccb91b0d7ecad533a2fbd0eec10c91513d8951e3b25fbba99954e159b'],
  ['voice_styles/M4.json', 291522, 'ca8eefad4fcd989c9379032ff3e50738adc547eeb5e221b82593a6d7b3bac303'],
  ['voice_styles/M5.json', 291469, 'dd22b92740314321f8ae11c5e87f8dd60d060f15dd3a632b5adf77f471f77af2'],
];
const TODOS = [...DEL_MOTOR.map(([f, ...r]) => [MOTOR + f, f, ...r]), ...DE_LA_VOZ.map(([f, ...r]) => [VOZ + f, f, ...r])], COMUN = 'node_modules/onnxruntime-common/package.json';
const bien = (f, peso) => existsSync(join(LUGAR, f)) && statSync(join(LUGAR, f)).size === peso;
export const instalado = () => existsSync(join(LUGAR, COMUN)) && TODOS.every(([, f, peso]) => bien(f, peso));

const huella = async (f) => { const h = createHash('sha256'); await pipeline(createReadStream(f), h); return h.digest('hex'); };
/* Baja lo que falte. Si se corta, la proxima vez sigue desde donde quedo. */
export async function bajar(avisa = console.log) {
  mkdirSync(LUGAR, { recursive: true });
  if (!existsSync(join(LUGAR, COMUN))) {
    if (!existsSync(join(LUGAR, 'package.json'))) writeFileSync(join(LUGAR, 'package.json'), '{ "name": "voces", "private": true }\n');
    const r = spawnSync(`npm install onnxruntime-common@${ORT} --ignore-scripts --no-audit --no-fund --loglevel=error`, { cwd: LUGAR, shell: true, encoding: 'utf8' });
    if (r.status !== 0) throw new Error('No se pudo bajar onnxruntime-common con npm: ' + (r.stderr || '').slice(-300));
  }
  for (const [url, f, peso, sha] of TODOS) {
    if (bien(f, peso)) continue;
    const a = join(LUGAR, f), p = a + '.parcial', mb = peso / 1048576; mkdirSync(dirname(a), { recursive: true }); if (mb > 5) avisa(`  ${f} (${mb.toFixed(0)} MB)`);
    for (let vez = 1; ; vez++) {
      try {
        const hay = existsSync(p) ? statSync(p).size : 0;
        if (hay < peso) { const r = await fetch(url, { headers: hay ? { range: `bytes=${hay}-` } : {} }); if (!r.ok) throw new Error(`respondio ${r.status}`); await pipeline(Readable.fromWeb(r.body), createWriteStream(p, { flags: r.status === 206 ? 'a' : 'w' })); }
        if (statSync(p).size !== peso || (await huella(p)) !== sha) { rmSync(p, { force: true }); throw new Error('llego distinto de lo esperado'); }
        renameSync(p, a); break;
      } catch (e) { if (vez === 4) throw new Error(`No se pudo bajar ${f}: ${e.message}. Volve a correr el mismo comando: sigue desde donde quedo.`); await new Promise((k) => setTimeout(k, 2000 * vez)); }
    }
  }
}

/* Que voz le toca a cada tipo de personaje: [voz, tono, ritmo], de la mejor opcion a las suplentes. F son de mujer y M de varon. */
export const VOCES = { F1: 'mujer serena, algo grave', F2: 'mujer joven, alegre y jugada', F3: 'locutora clara', F4: 'mujer decidida, expresiva', F5: 'mujer dulce y suave', M1: 'varon animado, con energia', M2: 'varon grave y serio', M3: 'locutor seguro', M4: 'varon joven y amable', M5: 'varon calido, de contar cuentos' };
const TIPOS = {
  nene: [['F2', 1.2, 1.02], ['F4', 1.24, 1], ['F3', 1.3, 1], ['M4', 1.42, 1]], aguda: [['F2', 1, 1.03], ['F4', 1, 1.03], ['F3', 1.03, 1.02]], grave: [['M2', 1, 1.03], ['M3', 1, 1], ['M5', 1, 1.02]],
  seco: [['M2', 1, 1.02], ['M4', 1, 1], ['M3', 1, 1]], seria: [['F1', 0.95, 1.02], ['F3', 0.95, 1.02], ['F5', 0.95, 1.02]], agudo: [['M1', 1.05, 1.04], ['M4', 1.06, 1.03]], gruesa: [['F5', 0.96, 1], ['F3', 0.96, 1]], ansioso: [['M1', 1.04, 1.16], ['M4', 1.05, 1.16]],
  abuelo: [['M5', 0.95, 0.9], ['M3', 0.93, 0.88]], abuela: [['F5', 1, 0.92], ['F1', 1.03, 0.9]], galan: [['M3', 0.97, 0.95], ['M2', 1, 0.95]], diva: [['F4', 1, 0.94], ['F3', 1, 0.94]], ansiosa: [['F2', 1.02, 1.18], ['F4', 1.02, 1.18]],
  ella: [['F1', 1, 1.04], ['F4', 1, 1.02], ['F3', 1, 1.02], ['F5', 1, 1.04], ['F2', 0.97, 1.02]], el: [['M4', 1, 1.04], ['M1', 1, 1.03], ['M3', 1, 1.02], ['M5', 1, 1.04], ['M2', 1.03, 1.03]], narrador: [['M1', 1, 1.05], ['F3', 1, 1.05]],
};
const ELLAS = new Set('abril araceli azul beatriz belen betty carmen cloe consuelo dolores edith ester flor ines isabel ivonne jazmin judith lili lourdes luz mabel madre marisol mercedes miriam mujer nancy nelly nieves noemi paz pilar raquel rosario ruth sol soledad vicky zoe'.split(' ')), ELLOS = new Set('luca nicola borja papa cura guardia poeta colega'.split(' '));
const esElla = (n) => { const p = n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z]+/).filter(Boolean)[0] || ''; return ELLAS.has(p) || (/a$/.test(p) && !ELLOS.has(p)); };
/* los tipos que cambian segun sea ella o el. En un objeto, la aguda y la ansiosa quedan agudas, que es lo que se espera de un dibujo, y el abuelo y la abuela son lo que dicen */
const PAREJA = { aguda: ['aguda', 'agudo'], grave: ['gruesa', 'grave'], seca: ['seria', 'seco'], abuelo: ['abuela', 'abuelo'], abuela: ['abuela', 'abuelo'], ansiosa: ['ansiosa', 'ansioso'], media: ['ella', 'el'] };
const ALTURA = { F1: 187, F2: 201, F3: 185, F4: 210, F5: 165, M1: 154, M2: 89, M3: 101, M4: 125, M5: 90 }; // en Hz, medida en dos frases
const lejos = (h, otras) => Math.min(9, ...otras.map((o) => Math.abs(Math.log2(h / o))));
/* Reparte las voces: dos personajes de la misma historia no comparten voz mientras alcancen, y si quedan casi a la misma altura separa un poco a la segunda. fijas: { Raul: 'M2' } manda siempre. */
export function repartir(personajes, fijas = {}) {
  const usadas = new Set(Object.values(fijas).map((x) => String(x).toUpperCase().split('*')[0])), r = {};
  for (const { quien, voz = {} } of personajes) {
    if (r[quien]) continue;
    const ella = voz.gente === 'ella' || (voz.gente !== 'el' && esElla(quien)), tipo = TIPOS[voz.tipo] || PAREJA[voz.tipo] ? voz.tipo : voz.tono > 300 ? 'nene' : voz.tono > 225 ? 'aguda' : voz.tono < 115 ? 'grave' : 'media';
    const t = quien === 'narrador' ? 'narrador' : PAREJA[tipo] && (voz.gente || !/^(aguda|ansiosa|abuelo|abuela)$/.test(tipo)) ? PAREJA[tipo][ella ? 0 : 1] : tipo;
    // una voz ya elegida conserva el ritmo de su tipo: asi, repetir el comando no rehace lo que no cambio
    if (fijas[quien]) { const [v, k] = String(fijas[quien]).toUpperCase().split('*'); if (!VOCES[v]) throw new Error(`No existe la voz "${fijas[quien]}". Hay: ${Object.keys(VOCES).join(', ')}.`); r[quien] = { voz: v, tono: Number(k) || (voz.tipo === 'nene' ? (v[0] === 'M' ? 1.42 : 1.2) : 1), ritmo: (TIPOS[t].find(([x]) => x === v) || TIPOS[t][0])[2] }; continue; }
    // si las de su tipo ya estan tomadas, antes de repetir usa una libre del mismo genero, con el tono y el ritmo del tipo
    const libre = ([x]) => !usadas.has(x), [v1, tono, ritmo] = TIPOS[t].find(libre) || TIPOS[t][0], v = usadas.has(v1) && t !== 'nene' ? (TIPOS[v1[0] === 'F' ? 'ella' : 'el'].find(libre) || [v1])[0] : v1; usadas.add(v);
    const otras = [...Object.entries(fijas).filter(([q]) => !r[q]).map(([, x]) => String(x).toUpperCase().split('*')).map(([x, k]) => (ALTURA[x] || 1) * (Number(k) || 1)), ...Object.values(r).map((x) => ALTURA[x.voz] * x.tono)], es = (k) => lejos(ALTURA[v] * k, otras);
    r[quien] = { voz: v, tono: es(tono) > 0.09 ? tono : [tono, tono * 1.05, tono * 0.95].map((k) => Math.round(k * 100) / 100).sort((a, b) => es(b) - es(a))[0], ritmo };
  }
  return r;
}

const azar = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/* Prende las voces. Devuelve { sr, decir(texto, voz, { ritmo, semilla }) } */
export async function prender() {
  if (!instalado()) throw new Error('Las voces no estan instaladas.');
  const ort = await import(pathToFileURL(join(LUGAR, 'ort.node.min.mjs')).href), json = (f) => JSON.parse(readFileSync(join(LUGAR, f), 'utf8')), T = (t, d, dims) => new ort.Tensor(t, d, dims), uno = (o) => Object.values(o)[0];
  ort.env.wasm.numThreads = Math.max(1, Math.min(4, cpus().length)); ort.env.logLevel = 'error';
  const cfg = json('onnx/tts.json'), letras = json('onnx/unicode_indexer.json'), sr = cfg.ae.sample_rate, trozo = cfg.ae.base_chunk_size * cfg.ttl.chunk_compress_factor, dim = cfg.ttl.latent_dim * cfg.ttl.chunk_compress_factor, S = {}, estilos = {};
  for (const n of ['duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder']) S[n] = await ort.InferenceSession.create(readFileSync(join(LUGAR, 'onnx', n + '.onnx')), { executionProviders: ['wasm'] });
  const estilo = (v) => (estilos[v] ??= Object.fromEntries(Object.entries(json(`voice_styles/${v}.json`)).filter(([, x]) => x && x.dims).map(([k, x]) => [k, T('float32', Float32Array.from(x.data.flat(9)), x.dims)])));
  async function decir(texto, voz, { ritmo = 1.05, semilla = 1, pasos = 10 } = {}) {
    const az = azar(semilla * 7919 + 3), e = estilo(voz), ids = [...`<es>${texto.normalize('NFKD')}</es>`].map((c) => letras[c.codePointAt(0)] ?? -1).filter((x) => x >= 0), n = ids.length;
    const mascara = T('float32', new Float32Array(n).fill(1), [1, 1, n]), ti = T('int64', BigInt64Array.from(ids, BigInt), [1, n]);
    const seg = uno(await S.duration_predictor.run({ text_ids: ti, style_dp: e.style_dp, text_mask: mascara })).data[0] / ritmo, emb = uno(await S.text_encoder.run({ text_ids: ti, style_ttl: e.style_ttl, text_mask: mascara }));
    const largo = Math.ceil((seg * sr) / trozo), lm = T('float32', new Float32Array(largo).fill(1), [1, 1, largo]);
    let x = T('float32', Float32Array.from({ length: dim * largo }, () => Math.sqrt(-2 * Math.log(1 - az())) * Math.cos(2 * Math.PI * az())), [1, dim, largo]);
    for (let p = 0; p < pasos; p++) x = uno(await S.vector_estimator.run({ noisy_latent: x, text_emb: emb, style_ttl: e.style_ttl, latent_mask: lm, text_mask: mascara, current_step: T('float32', Float32Array.of(p), [1]), total_step: T('float32', Float32Array.of(pasos), [1]) }));
    return Float32Array.from(uno(await S.vocoder.run({ latent: x })).data.slice(0, Math.floor(seg * sr)));
  }
  return { sr, decir };
}
