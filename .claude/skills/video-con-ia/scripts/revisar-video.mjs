#!/usr/bin/env node
// revisar-video.mjs: control final de cualquier MP4 antes de publicarlo + una hoja con cuadros del archivo terminado.
//   node revisar-video.mjs <video.mp4> [--cuadros 24] [--sin-hoja] [--json]
// La hoja queda al lado del video, como <nombre>-cuadros.jpg. Si ya hay una mas nueva que el video (la del render, que elige los momentos), la deja como esta; con --cuadros la rehace.
// Con --sin-hoja no escribe nada: para revisar un archivo en la carpeta de entrega.
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { ffmpeg, medir, aImagen } from './comun/ffmpeg.mjs';
import { estructura } from './comun/mp4.mjs';

/* momentos: los segundos que hay que ver si o si; sin eso, reparte parejo: uno cada segundo y cuarto */
export async function revisar(archivo, { cuadros, hoja = true, momentos } = {}) {
  const m = await medir(archivo), mb = statSync(archivo).size / 1048576, mal = [], ojo = [], n1 = (x) => x.toFixed(1).replace('.', ',');
  if (!m.tieneVideo) throw new Error(`No pude leer video en "${archivo}".`);
  const e = /\.(mp4|mov|m4v)$/i.test(archivo) ? estructura(archivo) : {};
  const prop = m.ancho / m.alto;
  if (Math.abs(prop - 9 / 16) > 0.01) mal.push(`Mide ${m.ancho}x${m.alto}: no es vertical 9:16. Las apps le ponen bandas o lo recortan.`);
  else if (m.ancho < 1080) ojo.push(`Mide ${m.ancho}x${m.alto}: es un borrador. Para publicar tiene que ser 1080x1920.`);
  if (m.codecVideo !== 'h264' || !/^yuvj?420p$/.test(m.pixel || '')) mal.push(`Codificado en ${m.codecVideo}/${m.pixel}: exportalo en h264 yuv420p, que es lo que abren todas las redes.`);
  if (m.fps < 23 || m.fps > 60) mal.push(`${m.fps} cuadros por segundo: las redes aceptan de 23 a 60.`);
  else if (m.fps < 29.9) ojo.push(`${m.fps} cuadros por segundo: Instagram pide 30 como minimo en la subida comun.`);
  if (m.dura < 3) mal.push(`Dura ${n1(m.dura)} s: Instagram y Facebook piden 3 s como minimo.`);
  if (m.dura > 180) mal.push(`Dura ${n1(m.dura)} s: con mas de 3 minutos deja de ser Short y Reels no lo recomienda a gente nueva.`);
  else if (m.dura > 60) ojo.push(`Dura ${n1(m.dura)} s: con mas de 60 s no entra entero en Stories, y YouTube bloquea los Shorts de mas de un minuto si la musica tiene un reclamo.`);
  if (mb > 100) ojo.push(`Pesa ${n1(mb)} MB: Stories por API corta en 100 MB.`);
  if (e.moovAdelante === false) ojo.push('El indice del MP4 esta al final (moov): exporta con -movflags +faststart.');
  let lufs = null, pico = null;
  if (!m.tieneAudio) mal.push('No tiene audio. Si es a proposito, igual conviene una pista: varias apps marcan los videos mudos.');
  else {
    const { texto } = await ffmpeg(['-i', archivo, '-vn', '-af', 'silencedetect=n=-50dB:d=1,ebur128=peak=true', '-f', 'null', '-']);
    lufs = Number(/I:\s+(-?[\d.]+) LUFS/.exec(texto.split('Summary').pop())?.[1]); pico = Number(/Peak:\s+(-?[\d.]+|-inf) dBFS/.exec(texto.split('Summary').pop())?.[1]);
    if (!Number.isFinite(lufs) || lufs < -40) mal.push('El audio esta practicamente mudo.');
    else if (lufs < -17 || lufs > -11.5) ojo.push(`Volumen ${n1(lufs)} LUFS: conviene cerca de -14 para que suene parejo con el resto.`);
    if (pico > -0.5) ojo.push(`Pico real ${n1(pico)} dB: puede saturar al recomprimir. Dejalo en -1 o menos.`);
    for (const s of texto.matchAll(/silence_start: (-?[\d.]+)[\s\S]*?silence_duration: ([\d.]+)/g)) ojo.push(`Silencio total de ${n1(+s[2])} s desde ${n1(Math.max(0, +s[1]))} s: en un celular parece una falla. Si es la pausa del remate, dejalo en menos de un segundo o sumale un ambiente bajito.`);
  }
  const v = (await ffmpeg(['-i', archivo, '-an', '-vf', 'scale=270:-2,blackdetect=d=0.1:pix_th=0.06,freezedetect=n=0.0006:d=2.5', '-f', 'null', '-'])).texto;
  for (const b of v.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)) (+b[1] < 0.2 ? mal : ojo).push(`Pantalla negra de ${n1(+b[1])} a ${n1(+b[2])} s${+b[1] < 0.2 ? ': arranca en negro y se pierde el gancho' : ''}.`);
  for (const f of v.matchAll(/freeze_start: ([\d.]+)[\s\S]*?freeze_duration: ([\d.]+)/g)) ojo.push(`Imagen congelada ${n1(+f[2])} s desde ${n1(+f[1])} s.`);
  let destino = null, tiempos = [];
  if (hoja) {
    const parejo = Math.max(1, Math.min(cuadros || Math.max(12, Math.round(m.dura / 1.25)), 30));
    tiempos = momentos?.length ? momentos.map((t) => Math.max(0, Math.min(t, m.dura - 0.1))) : Array.from({ length: parejo }, (_, i) => ((i + 0.5) * m.dura) / parejo);
    const n = tiempos.length, cols = Math.min(n, 6); destino = archivo.replace(/\.[^.]+$/, '') + '-cuadros.jpg';
    const sel = tiempos.map((t) => `between(t\\,${t.toFixed(3)}\\,${(t + 0.999 / (m.fps || 30)).toFixed(3)})`).join('+');
    await ffmpeg(['-i', archivo, '-an', '-vf', `select='${sel}',scale=300:-2,tile=${cols}x${Math.ceil(n / cols)}:padding=8:margin=8:color=0x1d1815,${aImagen(m)}`, '-fps_mode', 'vfr', '-frames:v', '1', '-q:v', '3', destino]);
  }
  return { archivo, ...m, crudo: undefined, mb, lufs, pico, ...e, mal, ojo, hoja: destino, tiempos };
}

if (process.argv[1] && resolve(process.argv[1]).endsWith('revisar-video.mjs')) {
  const a = process.argv.slice(2), archivo = a.find((x, i) => !x.startsWith('--') && a[i - 1] !== '--cuadros'), n = a.includes('--cuadros') ? Number(a[a.indexOf('--cuadros') + 1]) : 0;
  if (!archivo) { console.log('Uso: node revisar-video.mjs <video.mp4> [--cuadros 24] [--sin-hoja] [--json]'); process.exit(1); }
  try {
    if (!existsSync(archivo)) throw new Error(`No existe "${archivo}".`);
    const ya = resolve(archivo).replace(/\.[^.]+$/, '') + '-cuadros.jpg', sirve = !n && existsSync(ya) && statSync(ya).mtimeMs >= statSync(archivo).mtimeMs;
    const r = await revisar(resolve(archivo), { cuadros: n, hoja: !sirve && !a.includes('--sin-hoja') });
    if (a.includes('--json')) console.log(JSON.stringify(r, null, 1));
    else {
      console.log(`${r.ancho}x${r.alto}, ${r.fps} cps, ${r.dura.toFixed(1)} s, ${r.codecVideo}/${r.pixel}, ${r.tieneAudio ? `${r.codecAudio} ${r.hz} Hz, ${r.lufs} LUFS, pico ${r.pico} dB` : 'sin audio'}, ${r.mb.toFixed(1)} MB`);
      if (r.hoja) console.log(`Hoja del video terminado: ${r.hoja}\n  cuadros en los segundos: ${r.tiempos.map((t) => t.toFixed(1)).join(', ')}`);
      else if (sirve && !a.includes('--sin-hoja')) console.log(`Hoja del video terminado: ${ya}  (la que ya estaba; con --cuadros 24 se rehace)`);
      if (!r.mal.length && !r.ojo.length) console.log('Control final: listo para publicar.');
      r.mal.forEach((x) => console.log('  MAL  ' + x)); r.ojo.forEach((x) => console.log('  OJO  ' + x));
    }
    process.exitCode = r.mal.length ? 2 : 0;
  } catch (e) { console.error('ERROR ' + e.message); process.exitCode = 1; }
}
