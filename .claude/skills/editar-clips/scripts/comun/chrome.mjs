// chrome.mjs: abre Chrome (o Edge, Brave, Chromium) sin ventana y lo maneja por CDP. Sin dependencias.
// Un proceso por pagina: en modo headless Chrome congela las pestanias que quedan atras.
// Sin GPU: leer la pantalla desde la GPU es hasta 25 veces mas lento que dibujar por software.
import { spawn, execFileSync } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, rm } from 'node:fs';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const vivos = new Set();
const matar = () => { for (const p of vivos) try { p.kill(); } catch {} };
process.on('exit', matar);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { matar(); process.exit(130); });

export function buscarChrome() {
  const e = process.env, c = [e.CHROME_PATH];
  if (process.platform === 'win32') {
    for (const base of [e.PROGRAMFILES, e['PROGRAMFILES(X86)'], e.LOCALAPPDATA].filter(Boolean))
      c.push(join(base, 'Google/Chrome/Application/chrome.exe'), join(base, 'Microsoft/Edge/Application/msedge.exe'), join(base, 'BraveSoftware/Brave-Browser/Application/brave.exe'), join(base, 'Chromium/Application/chrome.exe'));
  } else if (process.platform === 'darwin') {
    for (const base of ['/Applications', join(homedir(), 'Applications')])
      c.push(`${base}/Google Chrome.app/Contents/MacOS/Google Chrome`, `${base}/Microsoft Edge.app/Contents/MacOS/Microsoft Edge`, `${base}/Brave Browser.app/Contents/MacOS/Brave Browser`, `${base}/Chromium.app/Contents/MacOS/Chromium`);
  } else for (const n of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge']) {
    try { c.push(execFileSync('which', [n], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()); } catch {}
  }
  return c.find((x) => x && existsSync(x)) || null;
}

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

/* En Windows, Chrome no abre archivos locales con rutas de mas de 259 letras. Cuando la carpeta es larga se la sirve por http, solo para esta computadora. */
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
async function servir(raiz) {
  const s = createServer((q, r) => {
    const a = normalize(join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
    if (!a.startsWith(raiz + sep) || !existsSync(a) || !statSync(a).isFile()) { r.writeHead(q.url === '/favicon.ico' ? 204 : 404); return r.end(); }
    r.writeHead(200, { 'content-type': TIPOS[extname(a).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' }); createReadStream(a).pipe(r);
  });
  await new Promise((ok, mal) => { s.on('error', mal); s.listen(0, '127.0.0.1', ok); }); s.unref(); s.raiz = raiz;
  return s;
}

/* Los perfiles de Chrome que quedaron de una corrida anterior: cortada, o porque Windows no solto los archivos a tiempo. Los crea este programa y el nombre dice que proceso lo hizo:
   si ese proceso ya no existe se borran, de fondo y sin demorar nada. Los que no dicen de quien son, recien al dia. */
let limpio = false;
const sigue = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const limpiarViejos = () => {
  if (limpio) return; limpio = true;
  try {
    readdirSync(tmpdir()).map((n) => /^historia-chrome-(?:(\d+)-)?\w{6}$/.exec(n)).filter(Boolean).filter(([n, pid]) => { try { return Date.now() - statSync(join(tmpdir(), n)).mtimeMs > (pid && !sigue(+pid) ? 6e4 : 864e5); } catch { return false; } })
      .slice(0, 40).forEach(([n]) => rm(join(tmpdir(), n), { recursive: true, force: true }, () => {}));
  } catch {}
};

export async function abrir(destino, { ancho = 1080, alto = 1920, escala = 1, transparente = false } = {}) {
  const exe = buscarChrome();
  if (!exe) throw new Error('No encontre Chrome, Edge ni Brave. Instala Google Chrome o defini CHROME_PATH con la ruta al ejecutable.');
  if (typeof WebSocket === 'undefined') throw new Error(`Hace falta Node 22 o mas nuevo (este es ${process.version}).`);
  limpiarViejos();
  const perfil = mkdtempSync(join(tmpdir(), `historia-chrome-${process.pid}-`));
  const proc = spawn(exe, ['--headless=new', '--disable-gpu', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, `--window-size=${Math.max(200, Math.round(ancho))},${Math.max(200, Math.round(alto))}`, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--mute-audio', '--force-color-profile=srgb', '--disable-extensions', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--disable-default-apps', '--no-pings', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    '--disable-background-timer-throttling', '--allow-file-access-from-files', '--font-render-hinting=none', ...(process.platform === 'linux' ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore' });
  vivos.add(proc);
  let murio = false; proc.on('exit', () => { murio = true; vivos.delete(proc); });
  const cerrar = async () => {
    try { ws && ws.readyState === 1 && ws.send(JSON.stringify({ id: 999999, method: 'Browser.close' })); } catch {}
    for (let i = 0; i < 20 && !murio; i++) await dormir(50);
    if (!murio) { proc.kill(); proc.unref(); } // con la maquina cargada, Windows tarda en terminarlo: que no deje colgado al comando
    if (servidor) { servidor.closeAllConnections(); servidor.close(); }
    for (let i = 0; i < 12; i++) try { rmSync(perfil, { recursive: true, force: true }); break; } catch { await dormir(150); } // Windows tarda en soltar los archivos
  };
  let ws, servidor;
  const archivo = join(perfil, 'DevToolsActivePort'), t0 = Date.now();
  while (!existsSync(archivo)) { if (murio || Date.now() - t0 > 60000) { proc.kill(); throw new Error('Chrome no arranco. Si hay otro video renderizando, espera a que termine; si no, cerra programas y proba de nuevo.'); } await dormir(40); }
  let pag;
  for (const hasta = Date.now() + 25000; Date.now() < hasta && !pag; ) {
    try { const puerto = readFileSync(archivo, 'utf8').split('\n')[0].trim(); pag = (await (await fetch(`http://127.0.0.1:${puerto}/json/list`, { signal: AbortSignal.timeout(3000) })).json()).find((x) => x.type === 'page'); } catch {}
    if (!pag) await dormir(50);
  }
  if (!pag) { proc.kill(); throw new Error('Chrome arranco pero no abrio ninguna pagina.'); }
  ws = new WebSocket(pag.webSocketDebuggerUrl);
  await new Promise((ok, mal) => { const tope = setTimeout(() => { proc.kill(); mal(new Error('Chrome arranco pero no contesta. Cerra programas, o espera a que termine otro render, y proba de nuevo.')); }, 25000); ws.onopen = () => { clearTimeout(tope); ok(); }; ws.onerror = () => { clearTimeout(tope); proc.kill(); mal(new Error('No pude conectarme a Chrome.')); }; });
  let n = 0; const espera = new Map(), avisos = [], oyentes = [];
  ws.onclose = () => { for (const { mal } of espera.values()) mal(new Error('Chrome se cerro en medio del trabajo.')); espera.clear(); };
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id) { const p = espera.get(m.id); if (p) { espera.delete(m.id); m.error ? p.mal(new Error(m.error.message)) : p.ok(m.result); } return; }
    if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; avisos.push(limpiar(d.exception?.description || d.text)); }
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') avisos.push(`${m.params.entry.text} ${m.params.entry.url || ''}`.trim());
    for (const o of oyentes.slice()) o(m);
  };
  const cdp = (method, params = {}) => new Promise((ok, mal) => { // si Chrome se queda sin memoria deja de contestar: mejor avisar que esperar para siempre
    const id = ++n, tope = setTimeout(() => { espera.delete(id); mal(new Error('Chrome no contesta hace dos minutos. Suele ser falta de memoria: cerra programas, o espera a que termine otro render, y proba de nuevo.')); }, 120000);
    espera.set(id, { ok: (r) => { clearTimeout(tope); ok(r); }, mal: (e) => { clearTimeout(tope); mal(e); } }); ws.send(JSON.stringify({ id, method, params }));
  });
  const limpiar = (s) => String(s).replace(/(?:file|http):\/\/[^\s)]*\/([^/\s)]+)/g, '$1');
  await Promise.all([cdp('Page.enable'), cdp('Runtime.enable'), cdp('Log.enable')]);
  await cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: escala, mobile: false });
  if (transparente) await cdp('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  const ir = async (pedido) => {
    let url = /^(https?|file|data|about):/.test(pedido) ? pedido : pathToFileURL(pedido).href;
    const ruta = url.startsWith('file:') ? fileURLToPath(url) : '';
    if (ruta && !existsSync(ruta)) throw new Error(`No existe ${ruta}`);
    if (process.platform === 'win32' && ruta.length > 180) { if (servidor?.raiz !== dirname(ruta)) { servidor?.close(); servidor = await servir(dirname(ruta)); } url = `http://127.0.0.1:${servidor.address().port}/${encodeURIComponent(basename(ruta))}${new URL(url).hash}`; }
    const cargo = new Promise((ok) => { const o = (m) => { if (m.method === 'Page.loadEventFired') { oyentes.splice(oyentes.indexOf(o), 1); ok(); } }; oyentes.push(o); });
    const { errorText } = await cdp('Page.navigate', { url });
    if (errorText) throw new Error(`Chrome no pudo abrir ${ruta || limpiar(url)} (${errorText}).`);
    let corte;
    await Promise.race([cargo, new Promise((ok) => { corte = setTimeout(ok, 30000); })]);
    clearTimeout(corte);
  };
  const evaluar = async (expression) => {
    const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(limpiar(r.exceptionDetails.exception?.description || r.exceptionDetails.exception?.value || r.exceptionDetails.text));
    return r.result.value;
  };
  const foto = async ({ formato = 'jpeg', calidad = 95, recorte } = {}) =>
    Buffer.from((await cdp('Page.captureScreenshot', { format: formato, ...(formato === 'jpeg' ? { quality: calidad } : {}), optimizeForSpeed: true, ...(recorte ? { clip: { scale: 1, ...recorte } } : {}) })).data, 'base64');
  const tamano = (w, h, e = 1) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: e, mobile: false });
  if (destino) await ir(destino);
  return { cdp, ir, evaluar, foto, tamano, avisos, cerrar };
}
