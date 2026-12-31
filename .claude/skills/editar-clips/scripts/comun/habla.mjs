// habla.mjs: encuentra donde hay voz (por energia) y reparte palabras sobre esos tramos (por silabas). No descarga nada.
import { ffmpeg } from './ffmpeg.mjs';

const SR = 16000, PASO = 0.01; // una medida de energia cada 10 ms

export async function leerPcm(archivo, { pista = 0, desde = 0, dura } = {}) {
  const { datos } = await ffmpeg([...(desde ? ['-ss', String(desde)] : []), ...(dura ? ['-t', String(dura)] : []), '-i', archivo, '-map', `0:a:${pista}`, '-vn', '-af', 'aresample=async=1:first_pts=0,highpass=f=100', '-ac', '1', '-ar', String(SR), '-f', 'f32le', 'pipe:1']);
  return new Float32Array(datos.buffer.slice(datos.byteOffset, datos.byteOffset + Math.floor(datos.length / 4) * 4));
}

/* Energia en dB cada 10 ms, piso de ruido, nivel de la voz y tramos con voz [inicio, fin] en segundos. */
export function analizar(y) {
  const v = SR * PASO, crudo = [];
  for (let i = 0; i + v <= y.length; i += v) { let s = 0; for (let j = i; j < i + v; j++) s += y[j] * y[j]; crudo.push(s / v); }
  const db = crudo.map((_, i) => 10 * Math.log10(((crudo[i - 1] ?? crudo[i]) + crudo[i] * 2 + (crudo[i + 1] ?? crudo[i])) / 4 + 1e-10));
  if (!db.length) return { db, piso: -100, nivel: -100, contraste: 0, hayVoz: false, micro: [], tramos: [] };
  const o = Float32Array.from(db).sort(), q = (p) => o[Math.min(o.length - 1, Math.floor(o.length * p))];
  const piso = Math.max(q(0.08), -78), nivel = q(0.95), contraste = nivel - piso;
  const hayVoz = nivel > -52 && contraste >= 10, alto = piso + contraste * 0.42, bajo = piso + Math.max(3.5, contraste * 0.24), micro = [];
  if (hayVoz) {
    for (let i = 0; i < db.length; i++) {
      if (db[i] <= alto) continue;
      let a = i, b = i; while (a > 0 && db[a - 1] > bajo) a--; while (b < db.length - 1 && db[b + 1] > bajo) b++;
      const u = micro[micro.length - 1]; if (u && a * PASO - u[1] < 0.045) u[1] = (b + 1) * PASO; else micro.push([a * PASO, (b + 1) * PASO]);
      i = b;
    }
  }
  const claros = micro.filter(([a, b]) => b - a >= 0.06);
  return { db, piso, nivel, contraste, hayVoz: hayVoz && claros.length > 0, micro: claros, tramos: juntar(claros, 0.16).filter(([a, b]) => b - a >= 0.1) };
}
export const juntar = (t, pausa) => t.reduce((r, [a, b]) => { const u = r[r.length - 1]; if (u && a - u[1] < pausa) u[1] = Math.max(u[1], b); else r.push([a, b]); return r; }, []);

/* ---------- silabas ---------- */
const UNI = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciseis', 'diecisiete', 'dieciocho', 'diecinueve'];
const DEC = ['', '', 'veinti', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'], CEN = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
function enLetras(n) {
  if (n === 0) return 'cero'; if (n >= 1e9) return String(n).split('').map((d) => UNI[d] || 'cero').join(' ');
  if (n >= 1e6) return `${n < 2e6 ? 'un millon' : enLetras(Math.floor(n / 1e6)) + ' millones'} ${n % 1e6 ? enLetras(n % 1e6) : ''}`;
  if (n >= 1000) return `${n < 2000 ? '' : enLetras(Math.floor(n / 1000))} mil ${n % 1000 ? enLetras(n % 1000) : ''}`;
  if (n === 100) return 'cien'; if (n > 100) return `${CEN[Math.floor(n / 100)]} ${n % 100 ? enLetras(n % 100) : ''}`;
  if (n < 20) return UNI[n]; if (n === 20) return 'veinte'; return n < 30 ? DEC[2] + UNI[n % 10] : DEC[Math.floor(n / 10)] + (n % 10 ? ' y ' + UNI[n % 10] : '');
}
/* como se lee en voz alta: 2.500 -> dos mil quinientos */
export const leida = (palabra) => palabra.toLowerCase().replace(/\$\s*([\d.,]+)/g, '$1 pesos').replace(/%/g, ' por ciento ').replace(/(\d)[.](?=\d{3}\b)/g, '$1').replace(/\d+/g, (d) => ` ${enLetras(Number(d))} `);
export function silabas(palabra) {
  const t = leida(palabra); let n = 0;
  for (const p of t.split(/\s+/)) {
    const g = p.replace(/y$/, 'i').replace(/[^a-záéíóúüñ]/g, '').match(/[aeiouáéíóúü]+/g) || [];
    for (const x of g) { n++; for (let i = 1; i < x.length; i++) if ('aeoáéóíú'.includes(x[i - 1]) && 'aeoáéóíú'.includes(x[i])) n++; } // dos vocales fuertes: hiato
  }
  return n;
}
export const DEBILES = new Set('a al ante con contra de del desde el en entre es ese esa este esta la las le les lo los me mi mis muy ni no o para pero por que se si sin sobre son su sus te tu tus un una unas unos y ya'.split(' '));
export const limpia = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

/* como termina una palabra: 2 cierra la frase, 1 es una coma o parecido, 0 sigue de largo */
export const signoFinal = (w) => { const c = w.replace(/["'»”)\]]+$/, '').slice(-1); return /[.!?…]/.test(c) ? 2 : /[,;:]/.test(c) ? 1 : 0; };

/* ---------- reparto del guion ----------
   Decide que palabras caen en cada tramo con voz: que la cantidad de silabas cierre con la duracion y que las pausas caigan en la puntuacion.
   Un tramo puede quedar sin palabras (una tos, una muletilla que no esta en el guion); salta: que tan facil es eso, 1 es lo normal.
   Devuelve { palabras: [{t, d, texto}], sinTexto: tramos sin palabras, costo, ritmo }. Con sacar: true suma "ideas": cuanto costaria todo sin cada
   pedazo de la grabacion, [{ tramos, voz, costo }]. Sirve para encontrar una frase que se dijo y no esta en el texto. */
export function repartir(textos, an, { salta = 1, sacar = false } = {}) {
  const T = juntar(an.micro, 0.2).filter(([a, b]) => b - a >= 0.09), N = textos.length, K = T.length;
  if (!N || !K) return { palabras: [], sinTexto: T, costo: 1e6, ideas: [] };
  const S = [0], F = [0], fin = textos.map(signoFinal), punto = fin.slice(0, -1).includes(2); textos.forEach((w, i) => { S.push(S[i] + Math.max(0.6, silabas(w)) + 0.25); F.push(F[i] + (fin[i] === 2 ? 1 : 0)); });
  const corte = textos.map((w, i) => (i === N - 1 || fin[i] ? 0 : DEBILES.has(limpia(w)) ? 1.5 : 1.1));
  // cruzar un silencio largo en medio de una frase cuesta, salvo que el texto venga sin puntuacion: ahi no se sabe donde respira
  const cruza = [0, ...fin.map((f, i) => (punto && i < N - 1 ? [2.5, 0.8, 0][f] : 0))], hueco = (i, k) => (i < 0 || k >= K ? 0 : Math.max(0, T[k][0] - T[i][1] - 0.35)), nada = () => new Float64Array(N + 1).fill(Infinity);
  const d = T.map(([a, b]) => b - a), salto = d.map((x) => (1.4 + 0.8 * x) * salta), raro = (r) => ((r - 6.6) / 1.5) ** 2 * 0.6; // r: silabas por segundo
  // desde i y con el tramo k: cada j donde podria terminar, y cuanto cuesta
  const cada = (k, i, r, f) => { for (let j = i + 1; j <= N; j++) { const e = (S[j] - S[i]) / r; if (e > d[k] * 2.2 + 0.5) return; const x = (e - d[k]) / (0.1 + 0.18 * d[k]); f(j, x * x * 0.5 + corte[j - 1] + 2.5 * (F[j - 1] - F[i])); } };
  const ventanas = []; if (sacar) for (let a = 0; a < K; a++) for (let b = a + 1, voz = 0; b <= K && (voz += d[b - 1]) <= 9; b++) if (voz >= 0.25 && b - a < K) ventanas.push({ a, b, voz, costo: Infinity });
  let mejor = null;
  for (let r = 4.4; r <= 9.2; r += 0.4) {
    const C = [nada()], D = []; C[0][0] = 0; // ida: C[k][i], lo mas barato para llegar al tramo k con i palabras puestas
    for (let k = 0; k < K; k++) {
      const c = nada(), de = new Int32Array(N + 1).fill(-1);
      for (let i = 0; i <= N; i++) {
        if (C[k][i] === Infinity) continue; const b = C[k][i] + cruza[i] * hueco(k - 1, k), s = b + salto[k] + cruza[i] * d[k];
        if (s < c[i]) { c[i] = s; de[i] = i; } cada(k, i, r, (j, x) => { if (b + x < c[j]) { c[j] = b + x; de[j] = i; } });
      }
      C.push(c); D.push(de);
    }
    const total = C[K][N] + raro(r); if (!mejor || total < mejor.total) mejor = { total, r, D, ok: C[K][N] < Infinity };
    if (!ventanas.length) continue;
    const V = []; V[K] = nada(); V[K][N] = 0; // vuelta: V[k][i], lo que falta desde el tramo k con i palabras puestas
    for (let k = K - 1; k >= 0; k--) { const v = (V[k] = nada()), h = hueco(k, k + 1); for (let i = 0; i <= N; i++) { let m = salto[k] + cruza[i] * (d[k] + h) + V[k + 1][i]; cada(k, i, r, (j, x) => { const y = x + cruza[j] * h + V[k + 1][j]; if (y < m) m = y; }); v[i] = m; } }
    for (const w of ventanas) { const h = hueco(w.a - 1, w.b), c = C[w.a], v = V[w.b]; let m = Infinity; for (let i = 0; i <= N; i++) { const x = c[i] + v[i] + cruza[i] * h; if (x < m) m = x; } w.costo = Math.min(w.costo, m + raro(r)); }
  }
  const ideas = ventanas.filter((w) => w.costo < Infinity).map((w) => ({ tramos: T.slice(w.a, w.b), voz: w.voz, costo: w.costo }));
  if (!mejor.ok) { // el texto no entra de ninguna manera: se reparte parejo sobre todo lo que suena
    const largo = d.reduce((s, x) => s + x, 0), donde = (x) => { let y = x * largo; for (const [a, b] of T) { if (y <= b - a) return a + y; y -= b - a; } return T[K - 1][1]; };
    return { palabras: textos.map((texto, i) => { const a = donde(S[i] / S[N]), b = donde(S[i + 1] / S[N]); return { t: a, d: Math.max(0.05, b - a), texto }; }), sinTexto: [], forzado: true, ritmo: S[N] / largo, costo: 1e6, ideas };
  }
  const de = []; for (let k = K - 1, j = N; k >= 0; k--) { de[k] = [mejor.D[k][j], j]; j = mejor.D[k][j]; }
  const palabras = [], sinTexto = [];
  de.forEach(([i, j], k) => {
    const [a, b] = T[k]; if (i === j) { sinTexto.push(T[k]); return; }
    const w = S[j] - S[i], borde = [a]; for (let q = i + 1; q < j; q++) borde.push(valle(an.db, a + ((S[q] - S[i]) / w) * (b - a), borde[borde.length - 1] + 0.06, b - 0.06 * (j - q))); borde.push(b);
    for (let q = i; q < j; q++) palabras.push({ t: borde[q - i], d: borde[q - i + 1] - borde[q - i], texto: textos[q] });
  });
  return { palabras, sinTexto, ritmo: mejor.r, costo: mejor.total, ideas };
}
/* corre un limite entre palabras hasta el pozo de energia mas cercano, si hay uno claro */
function valle(db, t, min, max) {
  const c = Math.round(t / PASO); let m = c, e = Infinity, s = 0, n = 0;
  for (let i = c - 9; i <= c + 9; i++) { if (db[i] === undefined || i * PASO < min || i * PASO > max) continue; s += db[i]; n++; if (db[i] + Math.abs(i - c) * 0.25 < e) { e = db[i] + Math.abs(i - c) * 0.25; m = i; } }
  return n && s / n - e > 3 ? m * PASO : Math.min(Math.max(t, min), Math.max(min, max));
}

/* ---------- lo que sobra, mirando el texto ---------- */
/* Una muletilla que no es una palabra: eh, em, mmm, ah. */
/* La "e" sola es una palabra ("padre e hijo") y la "m" son metros: la "e" cuenta como ruidito solo si la escribieron estirada ("e..."). */
export const esRuidito = (w) => /^(ee+|e+h+m*|e+m+|h+m+|mm+|a+h+|u+h+)$/.test(limpia(w)) || /^[eé](\.\.|…)/i.test(w);
/* Lo que no se escribe en un subtitulo aunque se oiga. "¿eh?" y "ah" dicen algo: se quedan. */
export const esMuletilla = (w) => !/[?!]/.test(w) && ((esRuidito(w) && !/^[au]/.test(limpia(w))) || /^este(\.\.|…)/i.test(w));
const CORRIGE = /^(perdon|perdona|digo|mentira|corte|corta|denuevo|otravez|uy|ay|no|bueno|pará|para|espera|esperame|ups)$/;
/* Tomas repetidas en una lista de palabras: [i, j) se dijo mal o a medias y desde j se dice de nuevo. Queda la ultima.
   Pide que lo descartado sea el comienzo de lo que sigue; asi "hay de limon, hay de frutilla" no cuenta como repeticion. */
export function tomasEnTexto(textos) {
  const w = textos.map(limpia), n = w.length, r = []; let i = 0;
  while (i < n) {
    let mejor = null;
    for (let j = i + 2; j < n && j - i <= 45; j++) {
      if (w[j] !== w[i] && w[j + 1] !== w[i + 1]) continue; // tiene que arrancar igual
      const A = []; let marca = false; for (let k = i; k < j; k++) { if (esRuidito(w[k]) || (w[k] === 'este' && k === j - 1)) continue; if (A.length >= 2 && k >= j - 3 && CORRIGE.test(w[k])) { marca = true; continue; } A.push(w[k]); }
      const B = []; for (let k = j; k < n && B.length < A.length + 3; k++) if (!esRuidito(w[k])) B.push(w[k]);
      if (A.length < 2 || B.length < 2) continue;
      const m = iguales(A, B), corta = A[A.length - 1], cortada = !B.includes(corta) && B.some((x) => x.length > corta.length && x.startsWith(corta)) ? 1 : 0, vale = m + cortada, falta = A.length - vale;
      const parejo = w[i] === w[j] ? 0 : 1, seguido = A.length === 2 && w[i] === w[i + 1]; // "muy muy rico" no es una toma repetida
      if (!seguido && vale >= Math.max(2, marca ? A.length * 0.6 : A.length * 0.85) && (marca || falta + parejo <= (A.length >= 6 ? 1 : 0)) && (A.length > 2 || marca || limpiaLargo(A) >= 7)) if (!mejor || j > mejor[1]) { mejor = [i, j]; if (A.length > 12) break; }
    }
    if (mejor) { r.push(mejor); i = mejor[1]; } else i++;
  }
  return r;
}
const limpiaLargo = (l) => l.join('').length;
function iguales(A, B) { // palabras en comun, en orden
  let f = new Int32Array(B.length + 1); for (const a of A) { const g = new Int32Array(B.length + 1); for (let j = 1; j <= B.length; j++) g[j] = a === B[j - 1] ? f[j - 1] + 1 : Math.max(f[j], g[j - 1]); f = g; } return f[B.length];
}

/* Que parte de lo que suena tiene tono de voz (0 a 1). Separa a alguien hablando de una licuadora, platos o viento. */
function tonoDeVoz(y, tramos) {
  let con = 0, n = 0; const paso = SR / 8000;
  for (const [a, b] of tramos) for (let t = a; t < b - 0.04; t += 0.04) {
    const o = Math.round(t * SR), L = 320, x = new Float32Array(L); let e = 0; for (let i = 0; i < L; i++) { x[i] = ((y[o + i * paso] || 0) + (y[o + i * paso + 1] || 0)) / 2; e += x[i] * x[i]; }
    if (e / L < 1e-7) continue; n++; let mejor = 0;
    for (let lag = 20; lag <= 107; lag++) { let s = 0, p = 0, q = 0; for (let i = 0; i < L - lag; i++) { s += x[i] * x[i + lag]; p += x[i] * x[i]; q += x[i + lag] * x[i + lag]; } const c = s / Math.sqrt(p * q + 1e-12); if (c > mejor) mejor = c; }
    if (mejor > 0.6) con++;
  }
  return n ? con / n : 0;
}
/* Que se oye: 'voz', 'musica' (o algo parejo con tono), 'ambiente' o 'nada'. Es una pista, no una certeza. */
export function queSuena(y, an) {
  if (an.nivel < -58) return 'nada';
  if (!an.hayVoz || !an.tramos.length) return 'ambiente';
  const suena = an.tramos.reduce((s, [a, b]) => s + b - a, 0), tono = tonoDeVoz(y, an.tramos);
  return tono < 0.42 ? 'ambiente' : suena / (y.length / SR) > 0.86 && suena / an.tramos.length > 5 ? 'musica' : 'voz';
}
