#!/usr/bin/env node
// ver.mjs: muestra la historia en el navegador mientras se escribe. Se recarga sola al guardar y sigue en el mismo segundo.
//   node ver.mjs <carpeta> [--puerto 4180]
// Solo escucha en esta computadora (127.0.0.1). Queda corriendo: lanzalo en segundo plano y cortalo con Ctrl+C o parando la tarea.
import { createReadStream, existsSync, readFileSync, statSync, watch } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';

const args = process.argv.slice(2), op = {};
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { const k = args[i].slice(2); op[k] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; } else op.carpeta ??= args[i];
if (!op.carpeta) { console.log('Uso: node ver.mjs <carpeta> [--puerto 4180]'); process.exit(1); }
const raiz = resolve(op.carpeta);
if (!existsSync(join(raiz, 'index.html'))) { console.error(`ERROR No hay una historia en ${raiz}.`); process.exit(1); }

const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.mp4': 'video/mp4' };
/* al recargar vuelve al segundo donde estaba */
const RECARGA = `<script>new EventSource('/__cambios').onmessage=()=>{const b=document.querySelector('#barra');if(b)sessionStorage.setItem('segundo',b.value);location.reload()};
addEventListener('load',async()=>{const t=sessionStorage.getItem('segundo');if(!t)return;for(let i=0;i<100;i++){const b=document.querySelector('#barra');if(b){b.value=Math.min(t,b.max);b.dispatchEvent(new Event('input'));return}await new Promise(r=>setTimeout(r,50))}})</script>`;
const oyentes = new Set();

const servidor = createServer((q, r) => {
  const ruta = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (ruta === '/__cambios') { r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }); r.write(':ok\n\n'); oyentes.add(r); q.on('close', () => oyentes.delete(r)); return; }
  const archivo = normalize(join(raiz, ruta === '/' ? 'index.html' : ruta));
  if (!(archivo + sep).startsWith(raiz + sep) || !existsSync(archivo) || !statSync(archivo).isFile()) { r.writeHead(404); return r.end('No existe'); }
  const cabeza = { 'content-type': TIPOS[extname(archivo).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store', 'accept-ranges': 'bytes' };
  if (archivo.endsWith('index.html')) { r.writeHead(200, cabeza); return r.end(readFileSync(archivo, 'utf8').replace('</body>', RECARGA + '</body>')); }
  const largo = statSync(archivo).size, m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
  if (m && (m[1] || m[2])) { // sin pedazos el navegador no puede saltar dentro del audio
    const a = m[1] ? Number(m[1]) : largo - Number(m[2]), b = m[1] && m[2] ? Math.min(Number(m[2]), largo - 1) : largo - 1;
    if (a > b) { r.writeHead(416, { 'content-range': `bytes */${largo}` }); return r.end(); }
    r.writeHead(206, { ...cabeza, 'content-range': `bytes ${a}-${b}/${largo}`, 'content-length': b - a + 1 }); return createReadStream(archivo, { start: a, end: b }).pipe(r);
  }
  r.writeHead(200, { ...cabeza, 'content-length': largo }); createReadStream(archivo).pipe(r);
});

let espera = null;
watch(raiz, { recursive: true }, (_, f) => {
  if (!f || (/^salida[\\/]/.test(f) && !/audio\.wav$/.test(f))) return; // los videos y hojas que salen no son cambios de la historia
  clearTimeout(espera); espera = setTimeout(() => oyentes.forEach((r) => r.write('data: ya\n\n')), 250);
});
let puerto = Number(op.puerto) || 4180, intentos = 0;
servidor.on('error', (e) => { if (e.code === 'EADDRINUSE' && !op.puerto && intentos++ < 20) servidor.listen(++puerto, '127.0.0.1'); else { console.error(`ERROR ${e.code === 'EADDRINUSE' ? `El puerto ${puerto} esta ocupado: proba con --puerto ${puerto + 1}.` : e.message}`); process.exit(1); } });
servidor.on('listening', () => console.log(`Historia en http://localhost:${puerto}  (se recarga sola al guardar; Ctrl+C para cortar)`));
servidor.listen(puerto, '127.0.0.1');
