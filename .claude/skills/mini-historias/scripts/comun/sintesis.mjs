// sintesis.mjs: instrumentos y utilidades de audio en JavaScript puro. 48 kHz, Float32.
export const SR = 48000;
export const generador = (semilla) => { let a = semilla >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const TAU = Math.PI * 2;

/* ---------- mezcla estereo ---------- */
export class Bus {
  constructor(seg) { this.n = Math.ceil(seg * SR); this.L = new Float32Array(this.n); this.R = new Float32Array(this.n); }
  suma(mono, t, vol = 1, pan = 0) { // pan -1 izquierda, 1 derecha
    const i0 = Math.round(t * SR), gl = vol * Math.cos((pan + 1) * Math.PI / 4) * 1.2, gr = vol * Math.sin((pan + 1) * Math.PI / 4) * 1.2;
    for (let i = Math.max(0, -i0), n = Math.min(mono.length, this.n - i0); i < n; i++) { this.L[i0 + i] += mono[i] * gl; this.R[i0 + i] += mono[i] * gr; }
  }
  sumaBus(b, t = 0, vol = 1) { const i0 = Math.round(t * SR); for (let i = Math.max(0, -i0), n = Math.min(b.n, this.n - i0); i < n; i++) { this.L[i0 + i] += b.L[i] * vol; this.R[i0 + i] += b.R[i] * vol; } }
  escala(k) { for (let i = 0; i < this.n; i++) { this.L[i] *= k; this.R[i] *= k; } return this; }
  rms() { let s = 0, c = 0; for (let i = 0; i < this.n; i += 3) { const v = this.L[i] * this.L[i] + this.R[i] * this.R[i]; if (v > 1e-7) { s += v / 2; c++; } } return c ? Math.sqrt(s / c) : 0; }
}

/* ---------- filtros ---------- */
export function biquad(x, tipo, f, q = 0.707, gdb = 0) {
  const w = TAU * Math.min(f, SR * 0.45) / SR, c = Math.cos(w), a = Math.sin(w) / (2 * q), A = Math.pow(10, gdb / 40);
  let b0, b1, b2, a0, a1, a2;
  if (tipo === 'bajos') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; }
  else if (tipo === 'altos') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; }
  else if (tipo === 'banda') { b0 = a; b1 = 0; b2 = -a; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a; }
  else { b0 = 1 + a * A; b1 = -2 * c; b2 = 1 - a * A; a0 = 1 + a / A; a1 = -2 * c; a2 = 1 - a / A; } // pico
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}
export const ruido = (seg, az) => Float32Array.from({ length: Math.ceil(seg * SR) }, () => az() * 2 - 1);
export const envolver = (x, f) => { for (let i = 0; i < x.length; i++) x[i] *= f(i / SR); return x; };
export const saturar = (x, k = 1.5) => { const m = Math.tanh(k); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * k) / m; return x; };

/* ---------- notas ---------- */
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function midi(n) { const m = /^([A-G])([#b]?)(-?\d)$/.exec(n); if (!m) throw new Error('nota invalida ' + n); return SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12; }
export const hz = (n) => 440 * Math.pow(2, ((typeof n === 'number' ? n : midi(n)) - 69) / 12);
const TIPOS = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dim: [0, 3, 6, 9], sus4: [0, 5, 7] };
export function acorde(nombre, octava = 4) { // 'Dm', 'A7', 'C/E' -> { notas:[midi], bajo:midi }
  const [cif, baj] = nombre.split('/'), m = /^([A-G][#b]?)(.*)$/.exec(cif), r = midi(m[1] + octava);
  const notas = TIPOS[m[2]].map((s) => r + s); let b = midi((baj || m[1]) + 2); if (b > 47) b -= 12; if (b < 33) b += 12;
  return { notas, bajo: b, raiz: r };
}
/* 'A4/1 C5/.5 r/.5' -> [{ m, t, d }] en tiempos (negras) */
export const frase = (s) => { let t = 0; return s.trim().split(/\s+/).map((x) => { const [n, d] = x.split('/'); const o = { m: n === 'r' ? null : midi(n), t, d: Number(d) }; t += o.d; return o; }).filter((o) => o.m !== null); };

/* ---------- instrumentos: devuelven mono ---------- */
const parciales = (f, seg, lista, ataque = 0.002) => { const n = Math.ceil(seg * SR), y = new Float32Array(n); for (const [r, a, d] of lista) { if (f * r > SR * 0.45) continue; const w = TAU * f * r / SR; for (let i = 0; i < n; i++) y[i] += Math.sin(w * i) * a * Math.exp(-i / SR / d); } const at = Math.max(1, ataque * SR); for (let i = 0; i < at && i < n; i++) y[i] *= i / at; const fin = Math.floor(0.01 * SR); for (let i = 0; i < fin && i < n; i++) y[n - 1 - i] *= i / fin; return y; };
const blep = (t, dt) => { if (t < dt) { t /= dt; return t + t - t * t - 1; } if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; } return 0; };
export function sierra(f, seg, { desafina = [0], vibra = 0, ancho = 0 } = {}) { // sierra o pulso sin aliasing audible, varias voces
  const n = Math.ceil(seg * SR), y = new Float32Array(n);
  desafina.forEach((cent, k) => { let p = (k * 0.37) % 1; const f0 = f * Math.pow(2, cent / 1200);
    for (let i = 0; i < n; i++) { const dt = (f0 * (1 + vibra * 0.006 * Math.sin(TAU * 5.4 * i / SR + k))) / SR; p += dt; if (p >= 1) p -= 1; let s = 2 * p - 1 - blep(p, dt); if (ancho) { let q = p + ancho; if (q >= 1) q -= 1; s -= 2 * q - 1 - blep(q, dt); } y[i] += s / desafina.length; } });
  return y;
}
const adsr = (y, at, re) => { const n = y.length, A = Math.max(1, at * SR), R = Math.max(1, re * SR); for (let i = 0; i < n; i++) y[i] *= Math.min(1, i / A) * Math.min(1, (n - i) / R); return y; };
export const cuerdas = (f, seg, { ataque = 0.09, suelta = 0.18, brillo = 2100 } = {}) => adsr(biquad(sierra(f, seg, { desafina: [-9, -3, 4, 10], vibra: 0.7 }), 'bajos', brillo, 0.6), ataque, suelta).map((v) => v * 0.8);
export const bandoneon = (f, seg, { ataque = 0.018, suelta = 0.05, fuerza = 1 } = {}) => { // dos lenguetas por nota y mucho armonico medio
  const y = biquad(biquad(sierra(f, seg, { desafina: [-4, 5], ancho: 0.27 }), 'bajos', 2500 + 1100 * fuerza, 0.8), 'altos', 180, 0.7), z = biquad(y, 'pico', 1150, 1.1, 5); return adsr(z, ataque, suelta).map((v) => v * 0.7); };
export const bronce = (f, seg) => { const n = sierra(f, seg, { desafina: [-5, 5] }), y = new Float32Array(n.length); let l = 0; for (let i = 0; i < n.length; i++) { const t = i / SR, c = 300 + 2600 * Math.min(1, t / 0.07) * Math.exp(-t * 1.4), a = 1 - Math.exp(-TAU * c / SR); l += (n[i] - l) * a; y[i] = l; } return adsr(y, 0.02, 0.12); };
/* ---------- percusion ---------- */
export const bombo = (seg = 0.26, f1 = 46) => { const n = Math.ceil(seg * SR), y = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += TAU * (f1 + 95 * Math.exp(-t * 38)) / SR; y[i] = Math.sin(p) * Math.exp(-t * 13) * Math.min(1, i / 30); } return y; };
export const guira = (az, seg = 0.09) => envolver(biquad(ruido(seg, az), 'banda', 4600, 1.1), (t) => (0.55 + 0.45 * Math.sin(TAU * 92 * t)) * Math.min(1, t / 0.01) * Math.exp(-t * 22) * 1.3);
export const madera = (f = 1000) => parciales(f, 0.09, [[1, 0.8, 0.022], [1.51, 0.4, 0.014], [2.7, 0.14, 0.007]], 0.0006);
/* ---------- reverberacion (Freeverb reducido) ---------- */
export function reverberar(bus, { mezcla = 0.18, sala = 0.78, apaga = 0.35 } = {}) {
  const c = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], al = [556, 441, 341, 225], k = SR / 44100;
  const hacer = (x, d) => { const y = new Float32Array(x.length); for (const n of c) { const b = new Float32Array(Math.round((n + d) * k)); let i = 0, l = 0; for (let j = 0; j < x.length; j++) { const o = b[i]; l = o * (1 - apaga) + l * apaga; b[i] = x[j] * 0.03 + l * sala; i = (i + 1) % b.length; y[j] += o; } } for (const n of al) { const b = new Float32Array(Math.round((n + d) * k)); let i = 0; for (let j = 0; j < x.length; j++) { const o = b[i], v = y[j]; b[i] = v + o * 0.5; y[j] = o - v; i = (i + 1) % b.length; } } return y; };
  const l = hacer(bus.L, 0), r = hacer(bus.R, 23), s = mezcla * 3.2;
  for (let i = 0; i < bus.n; i++) { bus.L[i] += l[i] * s; bus.R[i] += r[i] * s; }
  return bus;
}

/* ---------- sonoridad (ITU-R BS.1770) ---------- */
export function lufs(bus) {
  const K = (x) => { const y = new Float32Array(x.length), f = [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]]; let e = x; for (const [b0, b1, b2, a1, a2] of f) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * e[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = e[i]; y2 = y1; y1 = v; y[i] = v; } e = y.slice(); } return e; };
  const l = K(bus.L), r = K(bus.R), B = Math.floor(0.4 * SR), P = Math.floor(0.1 * SR), z = [];
  for (let i = 0; i + B <= bus.n; i += P) { let s = 0; for (let j = i; j < i + B; j++) s += l[j] * l[j] + r[j] * r[j]; z.push(s / B); }
  const db = (v) => -0.691 + 10 * Math.log10(v || 1e-12), med = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  const g1 = z.filter((v) => db(v) > -70); if (!g1.length) return -Infinity; const u = db(med(g1)) - 10; return db(med(g1.filter((v) => db(v) > u)));
}
export function limitador(bus, techo = 0.84) { // mira 4 ms adelante y baja suave: evita recortes al subir el volumen
  const n = bus.n, A = Math.floor(0.004 * SR), g = new Float32Array(n + A).fill(1); let gan = 1;
  for (let i = 0; i < n; i++) { const p = Math.max(Math.abs(bus.L[i]), Math.abs(bus.R[i])); if (p > techo) { const o = techo / p; for (let j = Math.max(0, i - A); j <= i; j++) { const m = 1 - (1 - o) * ((j - (i - A)) / A); if (g[j] > m) g[j] = m; } g[i] = Math.min(g[i], o); } }
  const rel = 1 - Math.exp(-1 / (0.09 * SR)); for (let i = 0; i < n; i++) { gan = g[i] < gan ? g[i] : gan + (g[i] - gan) * rel; bus.L[i] *= gan; bus.R[i] *= gan; }
  return bus;
}
export function escribirWav(bus) {
  const b = Buffer.alloc(44 + bus.n * 4), az = generador(1); b.write('RIFF', 0); b.writeUInt32LE(36 + bus.n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(bus.n * 4, 40);
  const q = (v) => Math.max(-32768, Math.min(32767, Math.round(v * 32767 + az() - az()))); for (let i = 0; i < bus.n; i++) { b.writeInt16LE(q(bus.L[i]), 44 + i * 4); b.writeInt16LE(q(bus.R[i]), 46 + i * 4); }
  return b;
}
