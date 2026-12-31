// ffmpeg.mjs: encuentra ffmpeg donde sea que este y lo ejecuta.
import { spawn, execFileSync } from 'node:child_process';
import { closeSync, existsSync, openSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const CARPETA = join(homedir(), '.herramientas-video'); // fuera del proyecto: se instala una sola vez
const exe = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';

export function buscarFfmpeg() {
  const c = [process.env.FFMPEG_PATH, join(CARPETA, 'node_modules/ffmpeg-static', exe)];
  try { c.push(execFileSync(process.platform === 'win32' ? 'where' : 'which', ['ffmpeg'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split(/\r?\n/)[0].trim()); } catch {}
  if (process.platform === 'win32' && process.env.LOCALAPPDATA) { // winget no siempre actualiza el PATH de la terminal abierta
    const w = join(process.env.LOCALAPPDATA, 'Microsoft/WinGet/Packages');
    try { for (const d of readdirSync(w).filter((x) => /ffmpeg/i.test(x))) for (const v of readdirSync(join(w, d))) c.push(join(w, d, v, 'bin', exe)); } catch {}
  }
  c.push('/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg');
  return c.find((x) => x && existsSync(x)) || null;
}
export function exigirFfmpeg() {
  const f = buscarFfmpeg();
  if (!f) throw new Error(`Falta ffmpeg. Instalalo con: node "${fileURLToPath(new URL('../preparar.mjs', import.meta.url))}" --instalar`);
  return f;
}
/* Si se cerro sin decir nada no fue el video: el sistema se quedo sin memoria. */
export const porQue = (err, codigo) => err.trim() || `se cerro de golpe (codigo ${codigo}). Casi siempre es falta de memoria: cerra los programas pesados (un juego, muchas pestanias) y corre lo mismo otra vez.`;
/* Ejecuta ffmpeg; devuelve lo que escribio (sirve para medir) o falla con el error util. */
export function ffmpeg(args, { entrada, silencioso = true } = {}) {
  return new Promise((ok, mal) => {
    const p = spawn(exigirFfmpeg(), ['-hide_banner', '-nostdin', '-y', ...args], { stdio: [entrada ? 'pipe' : 'ignore', 'pipe', 'pipe'] });
    let err = ''; const sal = [];
    p.stdout.on('data', (d) => sal.push(d)); p.stderr.on('data', (d) => { err += d; if (!silencioso) process.stderr.write(d); });
    p.on('error', mal);
    p.on('close', (c) => (c === 0 ? ok({ texto: err, datos: Buffer.concat(sal) }) : mal(new Error(`ffmpeg fallo:\n${porQue(err.split('\n').slice(-12).join('\n'), c)}`))));
    if (entrada) p.stdin.end(entrada);
  });
}
/* Datos de un archivo sin necesitar ffprobe. */
export async function medir(archivo) {
  const t = await new Promise((ok) => { const p = spawn(exigirFfmpeg(), ['-hide_banner', '-i', archivo], { stdio: ['ignore', 'ignore', 'pipe'] }); let e = ''; p.stderr.on('data', (d) => (e += d)); p.on('close', () => ok(e)); });
  const d = /Duration: (\d+):(\d+):([\d.]+)/.exec(t), v = /Stream.*Video: (\w+)[^\n]*?, (\w+)[^\n]*?, (\d{2,5})x(\d{2,5})[^\n]*/.exec(t), a = /Stream.*Audio: (\w+)[^\n]*?(\d+) Hz/.exec(t);
  const rot = /rotation of (-?[\d.]+)/.exec(t);
  const giro = rot ? Math.round(Math.abs(Number(rot[1]))) % 180 === 90 : false;
  const alto = v ? Math.min(+v[3], +v[4]) : 0, marca = (/\(([^)]*)\)/.exec((v?.[0] || '').split(v?.[2] || '?')[1] || '')?.[1] || '').split(',').map((x) => x.trim().split('/')[0]).find((x) => /^(bt709|smpte170m|bt470bg|bt2020n?c?|smpte240m|fcc)$/.test(x));
  return {
    dura: d ? +d[1] * 3600 + +d[2] * 60 + +d[3] : null, tieneVideo: !!v, tieneAudio: !!a,
    codecVideo: v?.[1], pixel: v?.[2], ancho: v ? +(giro ? v[4] : v[3]) : null, alto: v ? +(giro ? v[3] : v[4]) : null, fps: v ? +(/([\d.]+) fps/.exec(v[0])?.[1] || 0) : null,
    matriz: marca ? marca.replace(/^bt2020.*/, 'bt2020') : alto >= 700 ? 'bt709' : 'smpte170m', // sin marcar: HD se lee como bt709, igual que los reproductores
    hdr: /smpte2084|arib-std-b67/.test(v?.[0] || ''), codecAudio: a?.[1], hz: a ? +a[2] : null, kbps: +(/bitrate: (\d+) kb/.exec(t)?.[1] || 0), crudo: t,
  };
}
/* Los celulares nuevos filman en HDR: convertido sin cuidado queda gris y lavado. Devuelve el filtro que lo arregla ('' si no hace falta). */
export const aSdr = (m) => (m.hdr ? 'zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=mobius:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,' : '');
/* Un JPG se lee siempre como bt601 y el video HD es bt709: sin este filtro el rojo y el naranja salen corridos. Va antes de guardar cuadros como imagen. */
export const aImagen = (m) => `scale=in_color_matrix=${m.hdr ? 'bt709' : m.matriz}:out_color_matrix=bt601:out_range=pc,format=yuvj420p`;

/* Si el video anterior esta abierto en un reproductor, Windows no deja pisarlo. El trabajo no se pierde: se guarda con otro nombre. */
const trabado = (f) => { if (!existsSync(f)) return false; try { closeSync(openSync(f, 'r+')); return false; } catch { return true; } };
export function libre(f) {
  const base = f.replace(/\.mp4$/i, ''), hay = (b) => ['', '-sin-musica', '-liviano'].some((x) => trabado(b + x + '.mp4')); if (!hay(base)) return f;
  let i = 1; const otro = () => `${base}-nuevo${i > 1 ? i : ''}`; while (hay(otro())) i++;
  console.log(`Aviso: el video anterior esta abierto en otro programa. El nuevo queda como ${otro()}.mp4`); return otro() + '.mp4';
}
