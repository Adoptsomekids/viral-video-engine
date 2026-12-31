// comun/voz.mjs: limpia una voz grabada y calcula lo que el motor necesita (duracion y apertura de boca).
import { ffmpeg } from './ffmpeg.mjs';
import { SR, Bus, biquad, escribirWav, generador, limitador, lufs } from './sintesis.mjs';

const FPS = 30;
export async function pcm(archivo, filtros = [], { desde, dura } = {}) {
  const { datos } = await ffmpeg([...(desde ? ['-ss', String(desde)] : []), ...(dura ? ['-t', String(dura)] : []), '-i', archivo, '-vn', ...(filtros.length ? ['-af', filtros.join(',')] : []), '-ac', '1', '-ar', String(SR), '-f', 'f32le', 'pipe:1']);
  return new Float32Array(datos.buffer.slice(datos.byteOffset, datos.byteOffset + Math.floor(datos.length / 4) * 4));
}
/* recorta el silencio de las puntas mirando la energia, no un umbral fijo: sirve igual para una grabacion baja */
export function recortar(y, aire = 0.04) {
  const v = 480, e = []; for (let i = 0; i + v <= y.length; i += v) { let s = 0; for (let j = i; j < i + v; j++) s += y[j] * y[j]; e.push(Math.sqrt(s / v)); }
  if (!e.length) return y;
  const o = e.slice().sort((a, b) => a - b), piso = o[Math.floor(o.length * 0.1)], techo = o[Math.floor(o.length * 0.95)], u = Math.max(piso * 2.2, techo * 0.05);
  let a = e.findIndex((x) => x > u), b = e.length - 1; while (b > a && e[b] <= u) b--;
  if (a < 0) return y;
  a = Math.max(0, a * v - Math.round(aire * SR)); b = Math.min(y.length, (b + 1) * v + Math.round((aire + 0.06) * SR));
  return y.slice(a, b);
}
/* Un susurro: se queda con la forma que toma la boca en cada momento (prediccion lineal) y cambia la cuerda vocal por aire. */
export function susurrar(y) {
  const P = 44, N = 1440, H = 360, C = 400, n = y.length, az = generador(41), sal = new Float32Array(n + N), x = new Float32Array(n), aire = Float32Array.from({ length: n + N + C }, () => az() + az() + az() - 1.5);
  for (let i = 1; i < n; i++) x[i] = y[i] - 0.86 * y[i - 1]; // un susurro tiene menos graves que la voz
  const v = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)), f = new Float64Array(N), r = new Float64Array(P + 1), a = new Float64Array(P + 1), t = new Float64Array(P + 1), m = new Float64Array(N + C);
  for (let o = 0; o + N <= n; o += H) {
    for (let i = 0; i < N; i++) f[i] = x[o + i] * v[i];
    for (let k = 0; k <= P; k++) { let s = 0; for (let i = k; i < N; i++) s += f[i] * f[i - k]; r[k] = s * Math.exp(-0.5 * ((2 * Math.PI * 45 * k) / SR) ** 2); }
    if (r[0] < 1e-7) continue;
    r[0] *= 1.0002; a.fill(0); a[0] = 1; let e = r[0];
    for (let k = 1; k <= P && e > 0; k++) { let s = r[k]; for (let j = 1; j < k; j++) s += a[j] * r[k - j]; const g = -s / e; for (let j = 1; j < k; j++) t[j] = a[j] + g * a[k - j]; for (let j = 1; j < k; j++) a[j] = t[j]; a[k] = g; e *= 1 - g * g; }
    const g = Math.sqrt(Math.max(e, 0) / (N * 0.375));
    for (let i = 0; i < N + C; i++) { let s = aire[o + i] * g; for (let j = 1; j <= P && j <= i; j++) s -= a[j] * m[i - j]; m[i] = s; }
    for (let i = 0; i < N; i++) sal[o + i] += m[i + C] * v[i];
  }
  return sal.slice(0, n);
}
/* tono 1.2 = un nene; 0.9 = mas grave. Cambia la voz sin cambiar cuanto dura. sintetica: ya viene limpia, no se le saca ruido. */
export async function limpiar(archivo, { tono = 1, desde, dura, volumen = -19, sintetica = false, susurro = false } = {}) {
  const f = ['highpass=f=75', ...(sintetica ? [] : ['afftdn=nr=10:nf=-45']), 'acompressor=threshold=-22dB:ratio=3:attack=6:release=120:makeup=1.5'];
  const sube = tono === 1 ? null : [[`rubberband=pitch=${tono}:formant=${tono > 1.1 ? 'shifted' : 'preserved'}:pitchq=quality`], [`aresample=${SR}`, `asetrate=${Math.round(SR * tono)}`, `aresample=${SR}`, `atempo=${(1 / tono).toFixed(4)}`]];
  let crudo; if (!sube) crudo = await pcm(archivo, f, { desde, dura }); else try { crudo = await pcm(archivo, [...sube[0], ...f], { desde, dura }); } catch { crudo = await pcm(archivo, [...sube[1], ...f], { desde, dura }); } // no todos los ffmpeg traen rubberband
  if (susurro) { crudo = susurrar(crudo); volumen -= 3; }
  const y = recortar(crudo), b = new Bus(Math.max(0.1, y.length / SR));
  b.suma(y, 0, 1); const L = lufs(b), r = Number.isFinite(L) ? L : -40; b.escala(Math.pow(10, Math.min(30, volumen - r) / 20)); limitador(b);
  const n = Math.min(b.n, Math.floor(0.012 * SR)); for (let i = 0; i < n; i++) { const k = i / n; b.L[i] *= k; b.R[i] *= k; b.L[b.n - 1 - i] *= k; b.R[b.n - 1 - i] *= k; }
  const paso = SR / FPS, env = []; for (let i = 0; i < b.n; i += paso) { let s = 0, c = 0; for (let j = Math.floor(i); j < i + paso && j < b.n; j += 2) { s += b.L[j] * b.L[j]; c++; } env.push(Math.sqrt(s / Math.max(1, c))); }
  const tope = env.slice().sort((p, q) => p - q)[Math.floor(env.length * 0.92)] || 1;
  return { wav: escribirWav(b), dura: b.n / SR, fps: FPS, envolvente: env.map((x) => Math.round(Math.min(1, Math.pow(x / tope, 0.8)) * 100) / 100) };
}
/* tramos con voz de una grabacion larga; busca la pausa minima que da exactamente la cantidad de lineas pedida */
export async function tramos(archivo, cuantos) {
  const y = await pcm(archivo, ['highpass=f=75', 'afftdn=nr=10:nf=-45']), v = 960, e = [];
  for (let i = 0; i + v <= y.length; i += v) { let s = 0; for (let j = i; j < i + v; j++) s += y[j] * y[j]; e.push(Math.sqrt(s / v)); }
  const o = e.slice().sort((a, b) => a - b), u = Math.max(o[Math.floor(o.length * 0.15)] * 2.5, o[Math.floor(o.length * 0.95)] * 0.06), voz = [];
  e.forEach((x, i) => { if (x > u) { const t = (i * v) / SR, u2 = voz[voz.length - 1]; if (u2 && t - u2[1] < 0.12) u2[1] = t + v / SR; else voz.push([t, t + v / SR]); } });
  const junta = (p) => voz.reduce((r, [a, b]) => { const u2 = r[r.length - 1]; if (u2 && a - u2[1] < p) u2[1] = b; else r.push([a, b]); return r; }, []).filter(([a, b]) => b - a > 0.14);
  const pausas = [1.2, 1, 1.4, 0.85, 1.7, 0.7, 2, 0.55, 2.5, 0.45], bien = pausas.map(junta).filter((r) => r.length === cuantos);
  return { exacto: bien.length > 0, tramos: bien[0] || junta(1.2) };
}
