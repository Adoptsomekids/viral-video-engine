#!/usr/bin/env node
// clips.mjs: prepara un video filmado para usarlo dentro de una historia con e.clip('nombre').
//   node clips.mjs <carpeta de la historia> <video> [--nombre sirviendo] [--desde 2 --hasta 7] [--encuadre 50] [--entero]
// --encuadre: que parte queda al recortar a vertical (0 = izquierda o arriba, 50 = centro, 100 = derecha o abajo).
// --entero: no recorta; muestra el video completo sobre una copia desenfocada de fondo.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { ffmpeg, medir, aSdr, aImagen } from './comun/ffmpeg.mjs';
import { SR, Bus, escribirWav, limitador, lufs } from './comun/sintesis.mjs';

const args = process.argv.slice(2), op = {}, sueltos = [];
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { const k = args[i].slice(2); op[k] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; } else sueltos.push(args[i]);
const [dir, video] = sueltos;
if (!dir || !video) { console.log('Uso: node clips.mjs <carpeta de la historia> <video> [--nombre sirviendo] [--desde 2 --hasta 7] [--encuadre 50] [--entero]'); process.exit(1); }
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
try {
  const carpeta = resolve(dir), C = join(carpeta, 'clips'); if (!existsSync(join(carpeta, 'historia.js'))) throw new Error(`No hay una historia en ${carpeta}.`); if (!existsSync(video)) throw new Error(`No existe "${video}".`);
  const m = await medir(video); if (!m.tieneVideo) throw new Error(`"${video}" no tiene imagen.`);
  const nombre = slug(typeof op.nombre === 'string' ? op.nombre : basename(video).replace(/\.[^.]+$/, '')), desde = Number(op.desde) || 0, hasta = Math.min(m.dura, Number(op.hasta) || m.dura), dura = hasta - desde;
  if (!(dura > 0.1)) throw new Error(`El tramo pedido no existe: el video dura ${m.dura.toFixed(1)} s.`);
  if (dura > 20) console.log(`Aviso: ${dura.toFixed(0)} s es mucho para un solo plano y ocupa unos ${Math.round(dura * 7)} MB. Recorta con --desde y --hasta.`);
  const d = join(C, nombre); rmSync(d, { recursive: true, force: true }); mkdirSync(d, { recursive: true });
  const enc = Math.min(100, Math.max(0, op.encuadre === undefined ? 50 : Number(op.encuadre))) / 100, luz = aSdr(m);
  const vf = op.entero ? `${luz}split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=34,eq=brightness=-0.09[f];[b]scale=1080:1920:force_original_aspect_ratio=decrease[v];[f][v]overlay=(W-w)/2:(H-h)/2,fps=30,${aImagen(m)}`
    : `${luz}scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920:(iw-1080)*${enc}:(ih-1920)*${enc},fps=30,${aImagen(m)}`;
  await ffmpeg(['-ss', String(desde), '-t', String(dura), '-i', video, '-an', '-filter_complex', vf, '-q:v', '3', join(d, '%05d.jpg')]);
  const cuadros = readdirSync(d).filter((x) => x.endsWith('.jpg')).length; if (!cuadros) throw new Error('No salio ningun cuadro del video.');
  let audio = null;
  if (m.tieneAudio) {
    const { datos } = await ffmpeg(['-ss', String(desde), '-t', String(dura), '-i', video, '-vn', '-ac', '1', '-ar', String(SR), '-af', 'highpass=f=60', '-f', 'f32le', 'pipe:1']), y = new Float32Array(datos.buffer.slice(datos.byteOffset, datos.byteOffset + Math.floor(datos.length / 4) * 4)), b = new Bus(Math.max(0.1, y.length / SR));
    b.suma(y, 0, 1); const L = lufs(b); if (Number.isFinite(L) && L > -55) { b.escala(Math.pow(10, Math.min(18, -19 - L) / 20)); limitador(b); audio = `clips/${nombre}.wav`; writeFileSync(join(carpeta, audio), escribirWav(b)); }
  }
  const js = join(C, 'clips.js'); let todos = {}; try { todos = JSON.parse(readFileSync(js, 'utf8').replace(/^[^{]*/, '').replace(/;\s*$/, '')); } catch {}
  todos[nombre] = { cuadros, fps: 30, dura: Math.round((cuadros / 30) * 1000) / 1000, audio }; writeFileSync(js, 'window.CLIPS = ' + JSON.stringify(todos) + ';\n');
  console.log(`Clip listo: ${nombre} (${(cuadros / 30).toFixed(1)} s, original ${m.ancho}x${m.alto}${luz ? ', convertido de HDR' : ''}${audio ? '' : ', sin sonido'}).\nEn historia.js: e.clip('${nombre}');   // dura ${(cuadros / 30).toFixed(1)} s; opciones: desde, hasta, velocidad, volumen`);
} catch (e) { console.error('ERROR ' + e.message); process.exitCode = 1; }
