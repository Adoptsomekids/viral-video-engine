#!/usr/bin/env node
// render.mjs: de la historia al MP4 listo para publicar (1080x1920, H.264, AAC, -14 LUFS).
//   node render.mjs <carpeta> [--borrador] [--desde 3 --hasta 8] [--sin-musica] [--liviano] [--solo-audio] [--solo-portada] [--procesos 3] [--salida video.mp4]
// Con --desde o --hasta sale salida/tramo.mp4: sirve para mirar una parte sin pisar el video entero.
// --sin-musica agrega una segunda version con voces y efectos solos, para ponerle musica desde la app.
// --liviano agrega una copia chica para mandar por WhatsApp: para que la aprueben o, si va por chat, la definitiva. A las redes se sube la otra.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, freemem } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { abrir } from './comun/chrome.mjs';
import { exigirFfmpeg, ffmpeg, libre, porQue } from './comun/ffmpeg.mjs';
import { consejos, mezclar, niveles } from './comun/mezcla.mjs';
import { momentos } from './comun/momentos.mjs';
import { escribirWav } from './comun/sintesis.mjs';
import { revisar } from './revisar-video.mjs';

const args = process.argv.slice(2), op = {};
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { const k = args[i].slice(2); op[k] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; } else op.carpeta ??= args[i];
if (!op.carpeta) { console.log('Uso: node render.mjs <carpeta> [--borrador] [--desde s --hasta s] [--sin-musica] [--liviano] [--solo-audio] [--solo-portada] [--procesos n] [--salida archivo.mp4]'); process.exit(1); }
const carpeta = resolve(op.carpeta), html = join(carpeta, 'index.html'), sal = join(carpeta, 'salida');
if (!existsSync(html)) { console.error(`No encuentro ${html}.`); process.exit(1); }
mkdirSync(sal, { recursive: true });
/* indice adelante y sin listas de edicion: es lo que pide la subida automatica de Instagram */
const MP4 = ['-movflags', '+faststart+negative_cts_offsets', '-use_editlist', '0'];
/* AAC agrega 1024 muestras al principio y sin lista de edicion el sonido llega 21 ms tarde: se las saco antes */
const AAC = ['-af', 'atrim=start_sample=1024,asetpts=PTS-STARTPTS', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000'];
const t0 = Date.now(), url = pathToFileURL(html).href + '#render', borrador = !!op.borrador, abiertos = [];
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'historia';

const portada = async (p, info) => { if (!info.portada) throw new Error("Esta historia no define portada: agrega portada: { en: segundo, titulo: 'Dos o *tres* palabras' } en historia({...})."); await p.evaluar('__tapa()'); writeFileSync(join(sal, 'portada.jpg'), await p.foto({ calidad: 94 })); console.log(`Portada: ${join(sal, 'portada.jpg')}`); };

try {
  if (!op['solo-portada']) exigirFfmpeg();
  const escala = borrador ? 0.5 : 1, nueva = async () => { const p = await abrir(url, { escala }); abiertos.push(p); const info = await p.evaluar('window.__listo').catch((e) => { throw new Error(`La historia no se pudo armar.\n${e.message}`); }); return { p, info }; };
  const primero = await nueva(), info = primero.info;
  if (primero.p.avisos.length) console.log('Aviso de la pagina: ' + [...new Set(primero.p.avisos)].join(' | '));

  if (op['solo-portada']) await portada(primero.p, info);
  else await hacer(primero, info, nueva);
} catch (e) { console.error('ERROR ' + e.message); process.exitCode = 1; } finally { await Promise.all(abiertos.map((p) => p.cerrar())); }

function parcialDe(o) { return !!(o.desde || o.hasta || o.borrador); }
async function hacer(primero, info, nueva) {
  const pistas = await primero.p.evaluar('__sonido()'), { bus, lufs, pico, avisos, fuertes } = await mezclar(pistas, carpeta), wav = join(sal, 'audio.wav');
  writeFileSync(wav, escribirWav(bus));
  console.log(`Audio listo: ${info.dura.toFixed(1)} s, ${lufs.toFixed(1)} LUFS, pico ${pico.toFixed(1)} dB (${pistas.voces.length} lineas, ${pistas.sonidos.length} efectos, ${pistas.musica.length} musicas)`);
  avisos.forEach((a) => console.log('Aviso: ' + a)); const mudas = pistas.voces.filter((v) => !v.archivo && !(v.voz && v.voz.muda)).length;
  if (mudas) console.log(`Aviso: ${mudas} de ${pistas.voces.length} lineas van sin voz, solo con su globo. Para que hablen: voz.mjs generar, y despues cuadros.mjs.`);
  if (!parcialDe(op)) {
    const N = await niveles(pistas, carpeta), donde = (t) => info.escenas.filter((e) => t >= e.inicio - 1e-6).pop()?.nombre || '', coma = (v) => v.toFixed(1).replace('.', ',');
    if (op['solo-audio'] && N.lista.length) {
      console.log(`Cuanto se oye cada sonido en un celular, contra ${N.conVoces ? 'las voces' : 'lo normal'} (0 = igual de fuerte; un fondo va entre -14 y -8):`);
      for (const e of info.escenas) { const l = N.lista.filter((s) => donde(s.t) === e.nombre); if (l.length) console.log(`  ${e.nombre}: ${l.map((s) => `${coma(s.t)} s ${s.nombre}${s.fondo ? ' (fondo)' : ''} ${s.dB > 0 ? '+' : ''}${Math.round(s.dB)}`).join(' | ')}`); }
    }
    if (op['solo-audio']) console.log(`Lo que mas fuerte suena: ${fuertes.map(({ t, menos }) => `${coma(t)} s (${donde(t)}${menos > 0.05 ? `, ${coma(menos)} dB menos` : ''})`).join(', ')}. El remate tendria que estar primero: si no, subile el volumen a su efecto (cada 2 dB son un 25% mas) o bajaselo al otro.`);
    consejos(N).forEach((x) => console.log('  OJO  ' + x));
  }
  if (op['solo-audio']) { console.log(wav); }
  else {
    const fps = borrador ? 15 : info.fps, desde = Math.max(0, Number(op.desde) || 0), hasta = Math.min(info.dura, Number(op.hasta) || info.dura), total = Math.max(1, Math.round((hasta - desde) * fps)), parcial = total < Math.round(info.dura * fps);
    if (hasta <= desde) throw new Error(`El tramo pedido no existe: la historia dura ${info.dura.toFixed(1)} s.`);
    // mas de 3 en una PC de 4 nucleos va mas lento, y cada navegador pide unos 800 MB: sin lugar, la PC se arrastra (en Mac freemem da siempre poco, no sirve)
    const nucleos = Math.min(3, cpus().length - 1), entran = process.platform === 'darwin' ? 3 : Math.max(1, 1 + Math.floor((freemem() - 5e8) / 8e8));
    const n = Math.max(1, Math.min(Number(op.procesos) || Math.min(nucleos, entran), total));
    if (!op.procesos && n < Math.min(nucleos, total)) console.log(`Hay poca memoria libre: uso ${n === 1 ? 'un navegador' : n + ' navegadores'} en vez de ${nucleos}. Cerrando programas va mas rapido.`);
    const obreros = [primero, ...(await Promise.all(Array.from({ length: n - 1 }, nueva)))];
    let destino = libre(resolve(sal, typeof op.salida === 'string' ? op.salida : parcial ? 'tramo.mp4' : borrador ? 'borrador.mp4' : `${slug(info.titulo)}.mp4`)); const tmp = destino.replace(/\.mp4$/i, '') + '.parcial.mp4';
    const ff = spawn(exigirFfmpeg(), ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', 'pipe:0', '-ss', String(desde), '-t', String(total / fps), '-i', wav, '-map', '0:v', '-map', '1:a',
      '-vf', 'scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p', '-c:v', 'libx264', '-preset', borrador ? 'veryfast' : 'medium', '-crf', borrador ? '27' : '18', '-maxrate', '10M', '-bufsize', '20M', '-profile:v', 'high', '-g', String(fps * 2), '-flags', '+cgop',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', ...AAC, ...MP4, tmp], { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; ff.stderr.on('data', (d) => (err += d)); let roto = null; ff.stdin.on('error', (e) => (roto = e));
    const fin = new Promise((ok, mal) => ff.on('close', (c) => (c === 0 ? ok() : mal(new Error('ffmpeg fallo: ' + porQue(err.slice(-900), c) + (err.trim() ? '' : ' Con --procesos 1 usa menos.'))))));
    fin.catch(() => {});
    const listos = new Map(); let sig = 0, escribe = 0, avisado = 0; const ini = Date.now();
    const vaciar = async () => { while (listos.has(escribe)) { const b = listos.get(escribe); listos.delete(escribe); escribe++; if (!ff.stdin.write(b) && !roto) await new Promise((r) => { const ya = () => { ff.stdin.off('drain', ya); ff.stdin.off('close', ya); r(); }; ff.stdin.on('drain', ya); ff.stdin.on('close', ya); }); } };
    let cola = Promise.resolve();
    await Promise.all(obreros.map(async ({ p }) => {
      while (sig < total && !roto) {
        const f = sig++;
        await p.evaluar(`__irA(${(desde + f / fps).toFixed(5)})`);
        listos.set(f, await p.foto({ calidad: borrador ? 85 : 95 }));
        cola = cola.then(vaciar); if (listos.size > 40) await cola;
        const pc = Math.floor((sig / total) * 4) * 25;
        if (pc > avisado && pc < 100) { avisado = pc; const v = sig / ((Date.now() - ini) / 1000); console.log(`  ${pc}%  (${v.toFixed(1)} cuadros por segundo, faltan ${Math.ceil((total - sig) / v)} s)`); }
      }
    }));
    await cola; ff.stdin.end(); await fin; destino = libre(destino); renameSync(tmp, destino);
    if (!borrador && !parcial && info.portada) await portada(primero.p, info);
    let mudo = null, medido = '';
    if (op['sin-musica'] && pistas.musica.length) {
      const s = await mezclar({ ...pistas, musica: [] }, carpeta), w2 = join(sal, 'audio-sin-musica.wav'); writeFileSync(w2, escribirWav(s.bus)); medido = `  (${s.lufs.toFixed(1)} LUFS, pico ${s.pico.toFixed(1)} dB)`;
      mudo = destino.replace(/\.mp4$/i, '-sin-musica.mp4');
      await ffmpeg(['-i', destino, '-ss', String(desde), '-t', String(total / fps), '-i', w2, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', ...AAC, ...MP4, mudo]); rmSync(w2);
    }
    let liviano = null;
    if (op.liviano) { liviano = destino.replace(/\.mp4$/i, '-liviano.mp4'); const aMedias = liviano.replace(/\.mp4$/i, '.parcial.mp4'); await ffmpeg(['-i', destino, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-maxrate', '4M', '-bufsize', '8M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'copy', ...MP4, aMedias]); renameSync(aMedias, liviano); }
    const mira = momentos(info.escenas, await primero.p.evaluar('__textos()'), Math.min(24, Math.max(12, Math.round((hasta - desde) * 0.9)))).filter((t) => t >= desde && t < hasta).map((t) => t - desde);
    const m = await revisar(destino, { momentos: mira });
    console.log(`${borrador ? 'Borrador' : 'Video'} listo en ${((Date.now() - t0) / 1000).toFixed(0)} s: ${destino}`);
    console.log(`  ${m.ancho}x${m.alto}, ${m.fps} cps, ${m.dura.toFixed(1)} s, ${m.codecVideo}/${m.pixel}, ${m.codecAudio} ${m.hz} Hz, ${m.lufs} LUFS, ${m.mb.toFixed(1)} MB`);
    if (mudo) console.log(`Version sin musica: ${mudo}${medido}`);
    if (liviano) console.log(`Copia liviana para WhatsApp: ${liviano}`);
    console.log(`Hoja del video terminado: ${m.hoja}  (abrila: es lo que va a ver la gente)`);
    const ya = borrador ? /borrador|cuadros por segundo|3 s como minimo/ : parcial ? /3 s como minimo/ : /^$/, mal = m.mal.filter((x) => !ya.test(x));
    mal.forEach((x) => console.log('  MAL  ' + x)); m.ojo.filter((x) => !ya.test(x)).forEach((x) => console.log('  OJO  ' + x));
    if (mal.length) process.exitCode = 2;
  }
}
