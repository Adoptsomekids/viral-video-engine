// imagen.mjs: abre imagenes con Chrome (png, jpg, webp, avif, gif, svg), saca sus puntos y prepara el logo. Nunca toca el original.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';
import { abrir } from './chrome.mjs';
import { detrasDelLogo, pierdeSobre, sePierde } from './paleta.mjs';

const esSvg = (archivo) => /\.svg$/i.test(archivo);
const texto = (b) => { const t = b.toString('utf8'); return t.includes('\ufffd') ? b.toString('latin1') : t; }; // Chrome lee todo SVG como UTF-8, y los viejos no lo son
/* Muchos programas exportan el SVG sin ancho ni alto, y asi Chrome lo dibuja recortado en un lienzo: se le ponen los de su viewBox. */
const conMedidas = (t) => t.replace(/<svg\b[^>]*>/, (tag) => {
  const dice = (n) => tag.match(new RegExp(`\\s${n}\\s*=\\s*["']([^"']*)["']`))?.[1], [, , w, h] = (dice('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  if (['width', 'height'].every((n) => parseFloat(dice(n)) > 0 && !dice(n).includes('%'))) return tag;
  if (!(w > 0 && h > 0)) throw new Error('El SVG no dice cuanto mide y saldria recortado. Pedi que lo exporten de nuevo con sus medidas, o en PNG sin fondo.');
  return tag.replace(/\s(width|height)\s*=\s*["'][^"']*["']/g, '').replace('<svg', `<svg width="${w}" height="${h}"`);
});

export function aUrl(archivo) {
  if (!existsSync(archivo)) throw new Error(`No encuentro la imagen ${archivo}. Revisa la ruta.`);
  if (statSync(archivo).isDirectory()) throw new Error(`${archivo} es una carpeta. Hace falta la ruta de una imagen.`);
  const b = readFileSync(archivo), cabeza = b.subarray(0, 40).toString('latin1'), n = basename(archivo);
  if (/ftyp(heic|heix|hevc|mif1|heif)/.test(cabeza) && !/avif/.test(cabeza)) throw new Error(`${n} es una foto HEIC de iPhone y Chrome no la abre. Pedi que la manden por WhatsApp o que la exporten como JPG.`);
  if (cabeza.startsWith('%PDF')) throw new Error(`${n} es un PDF. Leelo con Read; si trae codigos de color, pasalos asi: node colores.mjs "#112233,#445566". Para el logo hace falta una imagen (PNG o SVG).`);
  return esSvg(archivo) ? `data:image/svg+xml;base64,${Buffer.from(conMedidas(texto(b))).toString('base64')}` : `data:image/png;base64,${b.toString('base64')}`;
}

/* Corre una funcion dentro de una pagina vacia de Chrome. */
async function enChrome(fn, ...datos) {
  const p = await abrir('about:blank', { ancho: 200, alto: 200 });
  try { return await p.evaluar(`(${fn})(${datos.map((d) => JSON.stringify(d)).join(',')})`); } catch (e) {
    if (/NO_ABRE/.test(e.message)) throw new Error('Chrome no pudo abrir la imagen: el archivo esta danado o no es una imagen.');
    throw e;
  } finally { await p.cerrar(); }
}

/* "10,5,80,25" -> [10, 5, 80, 25]: desde la izquierda, desde arriba, ancho y alto, en porcentaje de la imagen. */
export function leerZona(texto) {
  if (!texto) return null;
  const z = String(texto).split(/[,\s]+/).map(Number);
  if (z.length !== 4 || z.some((v) => !(v >= 0 && v <= 100)) || !z[2] || !z[3] || z[0] + z[2] > 100.5 || z[1] + z[3] > 100.5) throw new Error('--zona lleva cuatro porcentajes: desde la izquierda, desde arriba, ancho y alto. Ejemplo: --zona "10,5,80,25"');
  return z;
}

/* zona = [x, y, ancho, alto] en porcentaje de la imagen. Devuelve { W, H, w, h, px } con px en RGBA. */
export async function leerPuntos(archivo, { lado = 480, zona } = {}) {
  const r = await enChrome(async (url, vector, lado, zona) => {
    const i = new Image(); i.src = url;
    try { await i.decode(); } catch { throw new Error('NO_ABRE'); }
    const W = i.naturalWidth || 1000, H = i.naturalHeight || 1000, z = (zona || [0, 0, 100, 100]).map((v, k) => (v / 100) * (k % 2 ? H : W));
    const e = lado / Math.max(z[2], z[3]), k = vector ? e : Math.min(1, e), w = Math.max(1, Math.round(z[2] * k)), h = Math.max(1, Math.round(z[3] * k));
    const g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high'; g.drawImage(i, ...z, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data; let s = '';
    for (let j = 0; j < d.length; j += 32768) s += String.fromCharCode.apply(null, d.subarray(j, j + 32768));
    return { W, H, w, h, b: btoa(s) };
  }, aUrl(archivo), esSvg(archivo), lado, zona || null);
  return { W: r.W, H: r.H, w: r.w, h: r.h, px: Buffer.from(r.b, 'base64') };
}

/* Deja el logo listo para usar encima de cualquier fondo: PNG, sin aire alrededor y de hasta 2000 px.
   sinFondo: 'borde' saca el fondo parejo que toca los bordes; 'blanco' hace lo mismo solo si es blanco; 'todo' saca ese color tambien adentro (huecos de las letras).
   placa: colores posibles para el rectangulo redondeado de atras. Queda el que deja ver mas logo; si empatan, el primero. */
export async function prepararLogo(archivo, { sinFondo = null, zona = null, placa = null } = {}) {
  const r = await enChrome(async (url, vector, sinFondo, zona, placa) => {
    const i = new Image(); i.src = url;
    try { await i.decode(); } catch { throw new Error('NO_ABRE'); }
    const z = (zona || [0, 0, 100, 100]).map((v, k) => (v / 100) * (k % 2 ? i.naturalHeight || 1000 : i.naturalWidth || 1000)), W = z[2], H = z[3];
    const e = vector ? 1600 / Math.max(W, H) : Math.min(1, 2000 / Math.max(W, H)), w = Math.max(1, Math.round(W * e)), h = Math.max(1, Math.round(H * e)), n = w * h;
    const c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high'; g.drawImage(i, ...z, 0, 0, w, h);
    const im = g.getImageData(0, 0, w, h), d = im.data, borde = [];
    for (let x = 0; x < w; x++) borde.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) borde.push(y * w, y * w + w - 1);
    const opacos = borde.filter((p) => d[p * 4 + 3] > 200), yaTransparente = opacos.length < borde.length * 0.5;
    let color = null, parejo = 0, sacado = 0;
    if (opacos.length) {
      const medio = (k) => { const v = opacos.map((p) => d[p * 4 + k]).sort((a, b) => a - b); return v[v.length >> 1]; };
      color = [medio(0), medio(1), medio(2)];
      const dist = (p) => Math.hypot(d[p * 4] - color[0], d[p * 4 + 1] - color[1], d[p * 4 + 2] - color[2]);
      parejo = opacos.filter((p) => dist(p) < 30).length / borde.length;
      if (sinFondo && !yaTransparente && parejo > 0.8 && (sinFondo !== 'blanco' || Math.min(...color) > 234)) {
        const T = 30, fuera = new Uint8Array(n), pila = [];
        const mete = (p) => { if (!fuera[p] && dist(p) < T) { fuera[p] = 1; pila.push(p); } };
        if (sinFondo === 'todo') for (let p = 0; p < n; p++) mete(p); else borde.forEach(mete);
        while (pila.length) { const p = pila.pop(), x = p % w; if (x) mete(p - 1); if (x < w - 1) mete(p + 1); if (p >= w) mete(p - w); if (p < n - w) mete(p + w); }
        const junta = (p0, visto, entra) => { // todos los puntos pegados a p0 que cumplen; de paso, con que otros puntos limitan
          const grupo = [p0], limite = []; visto[p0] = 1;
          for (let q = 0; q < grupo.length; q++) { const p = grupo[q], x = p % w; for (const v of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p >= w ? p - w : -1, p < n - w ? p + w : -1]) if (v >= 0 && !visto[v]) { if (entra(v)) { visto[v] = 1; grupo.push(v); } else limite.push(v); } }
          return { grupo, limite };
        };
        // el hueco de una "o" es chico y su letra tiene pocos; muchos huecos en una misma pieza son letras caladas y se dejan
        let caja = 0; for (let p = 0; p < n; p++) if (!fuera[p]) caja++;
        const pieza = new Int32Array(n), vistoP = new Uint8Array(n), vistoH = new Uint8Array(n), huecos = [], cuenta = [0];
        for (let p = 0; p < n; p++) if (!fuera[p] && dist(p) >= T && !vistoP[p]) { const { grupo } = junta(p, vistoP, (v) => !fuera[v] && dist(v) >= T); cuenta.push(0); for (const v of grupo) pieza[v] = cuenta.length - 1; }
        for (let p = 0; p < n; p++) if (!fuera[p] && dist(p) < T && !vistoH[p]) { const { grupo, limite } = junta(p, vistoH, (v) => !fuera[v] && dist(v) < T); const de = pieza[limite[0]] || 0; if (grupo.length > n * 0.00002) cuenta[de]++; huecos.push({ grupo, de }); }
        for (const { grupo, de } of huecos) if (grupo.length < caja * 0.03 && cuenta[de] <= 2) for (const p of grupo) fuera[p] = 1;
        // manchitas sueltas del JPG: grupos muy chicos rodeados de fondo
        const visto = new Uint8Array(n), chico = Math.max(6, n * 0.00002);
        for (let p = 0; p < n; p++) if (!fuera[p] && !visto[p]) { const { grupo } = junta(p, visto, (v) => !fuera[v]); if (grupo.length < chico) for (const v of grupo) fuera[v] = 1; }
        // borde suave: el punto mezclado se separa en "logo" y "fondo", y se guarda solo la parte de logo
        const o = d.slice();
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const p = y * w + x;
          if (fuera[p]) { d[p * 4 + 3] = 0; sacado++; continue; }
          let cerca = false;
          for (let dy = -2; dy <= 2 && !cerca; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && fuera[Y * w + X]) { cerca = true; break; } }
          if (!cerca) continue;
          let mejor = p, lejos = dist(p); // el color limpio del logo es el vecino mas distinto del fondo (se mide sobre la copia intacta)
          for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
            const X = x + dx, Y = y + dy, q = Y * w + X;
            if (X < 0 || Y < 0 || X >= w || Y >= h || fuera[q]) continue;
            const l = Math.hypot(o[q * 4] - color[0], o[q * 4 + 1] - color[1], o[q * 4 + 2] - color[2]);
            if (l > lejos) { lejos = l; mejor = q; }
          }
          const F = [0, 1, 2].map((k) => o[mejor * 4 + k] - color[k]), P = [0, 1, 2].map((k) => o[p * 4 + k] - color[k]);
          const a = Math.min(1, Math.max(0, (P[0] * F[0] + P[1] * F[1] + P[2] * F[2]) / (F[0] ** 2 + F[1] ** 2 + F[2] ** 2 || 1)));
          if (a < 0.97) { for (let k = 0; k < 3; k++) d[p * 4 + k] = o[mejor * 4 + k]; d[p * 4 + 3] = Math.round(o[p * 4 + 3] * a); }
        }
        g.putImageData(im, 0, 0);
      }
    }
    // sin aire alrededor
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) throw new Error('VACIO');
    const aire = Math.round(Math.max(x1 - x0, y1 - y0) * 0.015) + 1;
    x0 = Math.max(0, x0 - aire); y0 = Math.max(0, y0 - aire); x1 = Math.min(w - 1, x1 + aire); y1 = Math.min(h - 1, y1 + aire);
    const s = new OffscreenCanvas(x1 - x0 + 1, y1 - y0 + 1); s.getContext('2d').drawImage(c, -x0, -y0);
    const texto = (v) => { let t = ''; for (let j = 0; j < v.length; j += 32768) t += String.fromCharCode.apply(null, v.subarray(j, j + 32768)); return btoa(t); };
    const listo = async (l, detras) => ({ detras, ancho: l.width, alto: l.height, b: texto(new Uint8Array(await (await l.convertToBlob({ type: 'image/png' })).arrayBuffer())) });
    const m = Math.round(Math.max(s.width, s.height) * 0.1), opciones = [], q = Math.min(1, 260 / Math.max(s.width, s.height)), chico = new OffscreenCanvas(Math.max(1, Math.round(s.width * q)), Math.max(1, Math.round(s.height * q))), gc = chico.getContext('2d');
    for (const detras of placa || []) {
      const l = new OffscreenCanvas(s.width + m * 2, s.height + m * 2), t = l.getContext('2d');
      t.fillStyle = detras; t.beginPath(); t.roundRect(0, 0, l.width, l.height, Math.min(l.width, l.height) * 0.16); t.fill(); t.drawImage(s, m, m); opciones.push(await listo(l, detras));
    }
    gc.imageSmoothingQuality = 'high'; gc.drawImage(s, 0, 0, chico.width, chico.height);
    return { W, H, yaTransparente, parejo, color, sacado: sacado / n, opciones: placa ? opciones : [await listo(s, null)], w: chico.width, h: chico.height, px: texto(gc.getImageData(0, 0, chico.width, chico.height).data) };
  }, aUrl(archivo), esSvg(archivo), sinFondo, zona, placa).catch((e) => { throw /VACIO/.test(e.message) ? new Error('El logo quedo vacio: la imagen es toda del color del fondo.') : e; });
  const { opciones, w, h, px, ...datos } = r, puntos = { w, h, px: Buffer.from(px, 'base64') }, nota = ({ detras }) => { const s = sePierde(puntos, detras); return s.todo + s.zonas; };
  if (placa && detrasDelLogo(puntos) === 'placa') throw new Error(`${basename(archivo)} ya tiene una placa atras, y quedaria una encima de otra. Pasa el archivo original, o el logo-anterior.png que quedo en marca/.`);
  const { b, ...gana } = opciones.length > 1 ? opciones.map((o) => [nota(o), o]).sort((x, y) => x[0] - y[0])[0][1] : opciones[0];
  return { ...datos, ...gana, pierde: gana.detras ? pierdeSobre(puntos, gana.detras) : 0, png: Buffer.from(b, 'base64') };
}
