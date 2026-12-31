// oido.mjs: escucha la grabacion sin transcribirla. Reconoce tomas repetidas, muletillas largas y ubica cada palabra de un guion.
// No usa modelos ni descarga nada: aprende como suena cada letra de la misma persona, en esa misma grabacion.
import { leida, repartir, esRuidito, juntar, signoFinal, tomasEnTexto } from './habla.mjs';

const SR = 16000, NF = 512, BANDAS = 26, COEF = 12, PASO = 0.01; // una medida cada 10 ms

/* ---------- timbre: 12 coeficientes cepstrales + energia, y como cambian ---------- */
const COS = Float64Array.from({ length: NF / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / NF)), SEN = Float64Array.from({ length: NF / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / NF));
function fft(re, im) {
  for (let i = 1, j = 0; i < NF; i++) { let b = NF >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let n = 2; n <= NF; n <<= 1) for (let i = 0, p = NF / n; i < NF; i += n) for (let k = 0; k < n / 2; k++) {
    const a = i + k, b = a + n / 2, wr = COS[k * p], wi = -SEN[k * p], xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
    re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
  }
}
const mel = (f) => 2595 * Math.log10(1 + f / 700), hz = (m) => 700 * (Math.pow(10, m / 2595) - 1);
const FILTROS = (() => {
  const a = mel(120), b = mel(7000), p = Array.from({ length: BANDAS + 2 }, (_, i) => (hz(a + ((b - a) * i) / (BANDAS + 1)) * NF) / SR);
  return Array.from({ length: BANDAS }, (_, k) => { const f = []; for (let i = Math.ceil(p[k]); i <= Math.floor(p[k + 2]); i++) f.push([i, i < p[k + 1] ? (i - p[k]) / (p[k + 1] - p[k]) : (p[k + 2] - i) / (p[k + 2] - p[k + 1])]); return f; });
})();
const DCT = Array.from({ length: COEF }, (_, c) => Float64Array.from({ length: BANDAS }, (_, b) => Math.cos((Math.PI * (c + 1) * (b + 0.5)) / BANDAS)));
const VENTANA = Float64Array.from({ length: 400 }, (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / 399));

/* y: audio mono a 16 kHz; an: lo que devuelve analizar(). Se normaliza sobre la voz: queda que se dice, no con que microfono. */
export function rasgos(y, an) {
  const n = an.db.length, re = new Float64Array(NF), im = new Float64Array(NF), X = [], con = an.contraste || 1, D = COEF + 1;
  for (let i = 0; i < n; i++) {
    re.fill(0); im.fill(0); const o = i * SR * PASO - 120;
    for (let j = 0; j < 400; j++) re[j] = ((y[o + j] || 0) - 0.95 * (y[o + j - 1] || 0)) * VENTANA[j];
    fft(re, im);
    const e = FILTROS.map((f) => { let s = 0; for (const [k, w] of f) s += w * (re[k] * re[k] + im[k] * im[k]); return Math.log(s + 1e-6); }), v = new Float64Array(D);
    for (let c = 0; c < COEF; c++) { let s = 0; for (let b = 0; b < BANDAS; b++) s += DCT[c][b] * e[b]; v[c] = s; }
    v[COEF] = (an.db[i] - an.piso) / con; X.push(v);
  }
  const voz = X.filter((_, i) => conVoz(an, i));
  for (let c = 0; c < D; c++) { let m = 0, s = 0; for (const v of voz) m += v[c]; m /= voz.length || 1; for (const v of voz) s += (v[c] - m) ** 2; s = Math.sqrt(s / (voz.length || 1)) || 1; for (const v of X) v[c] = Math.max(-4, Math.min(4, (v[c] - m) / s)); }
  return X.map((v, i) => { const a = X[Math.max(0, i - 2)], b = X[Math.min(n - 1, i + 2)], z = new Float64Array(2 * D); for (let c = 0; c < D; c++) { z[c] = v[c]; z[D + c] = (b[c] - a[c]) * 0.6; } return z; });
}
const conVoz = (an, i) => an.db[i] > an.piso + an.contraste * 0.24;

/* ---------- parecido entre dos tramos ---------- */
const lejos = (a, b) => { let s = 0; for (let i = 0; i < COEF; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s / COEF); };
const tramo = (X, a, b) => { const r = []; for (let i = Math.max(0, Math.round(a / PASO)); i < Math.min(X.length, Math.round(b / PASO)); i += 2) r.push(X[i]); return r; }; // de a 20 ms alcanza

/* Compara A entero con el comienzo de B que mejor le calza, estirando el tiempo. 0 es identico; dos frases distintas dan cerca de 1.
   Devuelve { d, usa, arranque }: distancia media, segundos de B que ocupa, y distancia en los primeros 0,6 s de A. */
function calza(A, B) {
  const n = A.length, m = Math.min(B.length, Math.ceil(n * 1.9) + 8), w = m + 1; if (n < 8 || m < 6) return { d: 9, usa: 0, arranque: 9 };
  const de = new Uint8Array((n + 1) * w); let ant = new Float64Array(w).fill(Infinity); ant[0] = 0;
  for (let i = 1; i <= n; i++) {
    const f = new Float64Array(w).fill(Infinity);
    for (let j = 1; j <= m; j++) {
      const r = j / i; if (i > 12 && (r > 2 || r < 0.5)) continue;
      const d = lejos(A[i - 1], B[j - 1]), x = ant[j - 1] + 2 * d, y = ant[j] + d, z = f[j - 1] + d; f[j] = Math.min(x, y, z); de[i * w + j] = f[j] === x ? 0 : f[j] === y ? 1 : 2;
    }
    ant = f;
  }
  let d = 9, u = 0; for (let j = Math.max(1, Math.floor(n * 0.5)); j <= m; j++) { const x = ant[j] / (n + j); if (x < d) { d = x; u = j; } }
  const local = new Float64Array(n); for (let i = n, j = u; i > 0 && j > 0; ) { local[i - 1] = lejos(A[i - 1], B[j - 1]); const p = de[i * w + j]; if (p !== 2) i--; if (p !== 1) j--; }
  const k = Math.min(30, n); let s = 0; for (let i = 0; i < k; i++) s += local[i]; return { d, usa: u * PASO * 2, arranque: s / k };
}

/* Tomas repetidas: algo que se vuelve a decir enseguida, entero o desde el principio. Queda la ultima.
   Prefiere no ver una repeticion antes que tirar una frase buena: por eso exige que las dos arranquen igual.
   Devuelve { sobra, grupos }. sobra: indices de T que no van. grupos: [{ desde, hasta, por, parecido }] en segundos; por es donde arranca la toma buena. */
export function repetidas(X, T, { tope = 0.59, inicio = 0.68 } = {}) {
  const r = [], sobra = new Set();
  for (let p = 1; p < T.length; p++) {
    const B = tramo(X, T[p][0], T[p][0] + 9); if (B.length < 20) continue;
    let mejor = null, piso = 0; for (const g of r) if (g.p < p && T[p][0] < T[g.p][0] + g.usa * 0.96) piso = g.p; // ya es la continuacion de una toma buena: no se compara de nuevo con la mala
    for (let salta = 0; salta <= 2; salta++) { // entre toma y toma puede haber un "perdon" o un "eh"
      const j = p - 1 - salta; if (j < 0) break;
      let medio = 0; for (let k = j + 1; k < p; k++) medio += T[k][1] - T[k][0]; if (medio > 1.3) break;
      const pide = tope - (salta ? 0.06 : 0);
      for (let i = j; i >= piso && T[j][1] - T[i][0] < 8 && T[p][0] - T[i][0] < 12; i--) {
        const A = []; for (let k = i; k <= j; k++) A.push(...tramo(X, ...T[k])); const seg = A.length * PASO * 2; if (seg < 0.6) continue;
        const { d, usa, arranque } = calza(A, B); if (arranque > inicio || d > (seg < 1 ? Math.min(pide, tope - 0.07) : pide) || usa < seg * 0.55) continue;
        if (!mejor || seg - salta * 0.4 > mejor.seg) mejor = { i, p, usa, d, seg: seg - salta * 0.4 };
      }
    }
    if (mejor) { for (let k = mejor.i; k < p; k++) sobra.add(k); r.push(mejor); }
  }
  return { sobra, grupos: r.map((g) => ({ desde: T[g.i][0], hasta: T[g.p - 1][1], por: T[g.p][0], parecido: g.d })) };
}
/* Un "eeeh" o un "mmm" largo: el timbre casi no cambia. Los cortitos no se distinguen de un "si", asi que no se marcan. */
const cambio = (X, a, b) => { const F = tramo(X, a + 0.03, b - 0.03); if (F.length < 12) return 9; let s = 0; for (let k = 3; k < F.length; k++) s += lejos(F[k], F[k - 3]); return s / (F.length - 3); };
export function sostenido(X, a, b, tramos) {
  const v = b - a < 0.6 || b - a > 1.8 ? 9 : cambio(X, a, b); if (v >= 0.97) return false; // nadie dice "ehhh" mas de un par de segundos
  // hay voces parejas de punta a punta: tiene que ser parejo al lado del resto de lo que dice esa persona
  const L = tramos.map(([c, d]) => [cambio(X, c, d), d - c]).filter((x) => x[0] < 9).sort((p, q) => p[0] - q[0]), mitad = L.reduce((s, x) => s + x[1], 0) / 2; let s = 0; const normal = (L.find((x) => (s += x[1]) >= mitad) || [0])[0];
  return v < normal * 0.88;
}

/* ---------- ubicar cada palabra del guion ---------- */
/* letras a sonidos del castellano; ll e y aparte, porque suenan distinto segun quien habla */
function sonidos(palabra) {
  const s = leida(palabra).normalize('NFD').replace(/n\u0303/g, 'ñ').replace(/u\u0308/g, 'w').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zñ ]/g, '').split(/\s+/).map((p) => p
    .replace(/ch/g, 'C').replace(/ll/g, 'Y').replace(/rr/g, 'R').replace(/qu(?=[ei])/g, 'k').replace(/gu(?=[ei])/g, 'g').replace(/g(?=[ei])/g, 'j').replace(/c(?=[ei])/g, 's').replace(/z/g, 's').replace(/[cq]/g, 'k')
    .replace(/h/g, '').replace(/v/g, 'b').replace(/x/g, 'ks').replace(/y$/, 'i').replace(/y(?![aeiou])/g, 'i').replace(/y/g, 'Y').replace(/^r/, 'R').replace(/w/g, 'u')).join('');
  return s ? s.split('') : ['e'];
}
const GRUPO = { a: 'V', e: 'V', i: 'V', o: 'V', u: 'V', s: 'S', C: 'S', f: 'F', j: 'F', k: 'P', t: 'P', p: 'P', b: 'B', d: 'B', g: 'B', m: 'N', n: 'N', 'ñ': 'N', l: 'L', r: 'L', R: 'L', Y: 'L' };
const cuenta = (D) => ({ n: 0, s: new Float64Array(D), q: new Float64Array(D) });
const suma = (g, x) => { g.n++; for (let d = 0; d < x.length; d++) { g.s[d] += x[d]; g.q[d] += x[d] * x[d]; } };
function perfil(g, base, peso = 0) { // media y dispersion; con pocos ejemplos se apoya en el perfil base
  const D = g.s.length, m = new Float64Array(D), v = new Float64Array(D), lv = new Float64Array(D), n = g.n + peso;
  for (let d = 0; d < D; d++) { const m1 = base ? base.m[d] : 0, v1 = base ? base.v[d] : 1; m[d] = n ? (g.s[d] + m1 * peso) / n : m1; v[d] = Math.max(0.12, (n ? (g.q[d] + (v1 + m1 * m1) * peso) / n : v1 + m1 * m1) - m[d] * m[d]); lv[d] = Math.log(v[d]); }
  return { m, v, lv };
}
/* Parte de un reparto aproximado (repartir) y lo corrige escuchando: promedia como suena cada letra con ese reparto, busca el
   camino que mejor explica la grabacion y repite. Lo que suena entre palabras y no esta en el guion queda afuera.
   fuera: tramos descartados, [[a, b]], donde no puede caer ninguna palabra. paso: segundos por medida.
   Devuelve { palabras, puntaje }: el puntaje sirve para comparar repartos distintos de la misma grabacion; mas bajo es mejor. */
function afinar(X, an, palabras, { fuera = [], vueltas = 5, paso = PASO, cerca = 260 } = {}) {
  const n = X.length, est = [], primero = []; if (!n || !palabras.length) return { palabras, puntaje: 1e9, ajuste: [] };
  const mudo = new Uint8Array(n); for (const [a, b] of fuera) mudo.fill(1, Math.max(0, Math.round((a - 0.05) / paso)), Math.max(0, Math.round((b + 0.03) / paso)));
  palabras.forEach((p, w) => { est.push({ c: 'sil', w: -1 }); primero.push(est.length); for (const c of sonidos(p.texto)) est.push({ c, w }); }); est.push({ c: 'sil', w: -1 });
  const N = est.length, signo = palabras.map((p) => signoFinal(p.texto)), pausa = signo.map((s) => [3, 1.2, 0][s]);
  let asig = new Int32Array(n).fill(-1), M;
  palabras.forEach((p, w) => { const k = primero[w], m = (primero[w + 1] ?? N) - 1 - k, a = Math.round(p.t / paso), b = Math.max(a + m, Math.round((p.t + p.d) / paso)); for (let i = Math.max(0, a); i < b && i < n; i++) asig[i] = k + Math.min(m - 1, Math.floor(((i - a) / (b - a)) * m)); });
  for (let v = 0; v < vueltas; v++) {
    M = comoSuena(X, an, est, asig);
    asig = camino({ ...M.costo, sil: M.silencio.map((x, i) => (mudo[i] ? 0 : Math.min(x, M.otro[i] + 0.35))) }, est, pausa, asig, mudo, cerca).asig; // en "sil": una pausa, o voz que no esta en el guion
  }
  const r = palabras.map((p) => ({ t: null, d: 0, texto: p.texto }));
  for (let i = 0; i < n; i++) { const w = est[asig[i]].w; if (w < 0) continue; r[w].t ??= i * paso; r[w].d = (i + 1) * paso - r[w].t; }
  r.forEach((p, i) => { if (p.t === null) { p.t = i ? r[i - 1].t + r[i - 1].d : 0; p.d = 0.05; } });
  // puntaje: lo que sobra se compara con la letra que mejor calza en cada momento. Asi no gana el reparto que tapa mas voz, sino el que la explica. Una pausa larga en medio de una frase resta
  const letras = Object.values(M.costo), libre = M.silencio.map((x, i) => { let m = Infinity; for (const l of letras) if (l[i] < m) m = l[i]; return Math.min(x, m + 0.8); }), con = signo.some((s, i) => s === 2 && i < N - 1);
  const ajuste = palabras.map(() => [0, 0]); asig.forEach((k, i) => { const e = est[k]; if (e.w >= 0) { ajuste[e.w][0] += M.costo[e.c][i] - libre[i]; ajuste[e.w][1]++; } });
  let puntaje = camino({ ...M.costo, sil: libre }, est, pausa, asig, mudo, cerca).total * (paso / PASO); for (let i = 0; i + 1 < r.length; i++) puntaje += [con ? 60 : 0, 30, 0][signo[i]] * Math.max(0, Math.min(2, r[i + 1].t - r[i].t - r[i].d - 0.6));
  return { palabras: r, puntaje, ajuste };
}
/* cuanto cuesta cada letra en cada momento, segun como sono en el reparto de la vuelta anterior */
function comoSuena(X, an, est, asig) {
  const n = X.length, D = X[0].length, todo = cuenta(D), quieto = cuenta(D), porGrupo = {}, porLetra = {}, costo = {};
  for (let i = 0; i < n; i++) { const voz = conVoz(an, i), c = asig[i] < 0 ? 'sil' : est[asig[i]].c; if (!voz) suma(quieto, X[i]); if (c === 'sil') { if (voz) suma(todo, X[i]); continue; } suma(todo, X[i]); suma((porGrupo[GRUPO[c]] ??= cuenta(D)), X[i]); suma((porLetra[c] ??= cuenta(D)), X[i]); }
  const g0 = perfil(todo), medir = (g) => { const L = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; const x = X[i]; for (let d = 0; d < D; d++) s += (x[d] - g.m[d]) ** 2 / g.v[d] + g.lv[d]; L[i] = s * 0.175; } return L; };
  for (const c of new Set(est.map((e) => e.c))) if (c !== 'sil') costo[c] = medir(perfil(porLetra[c] || cuenta(D), perfil(porGrupo[GRUPO[c]] || cuenta(D), g0, 20), 25));
  return { costo, otro: medir(g0), silencio: medir(perfil(quieto, g0, 5)) };
}
/* camino mas barato por las letras del guion, mirando solo cerca del reparto anterior (asi anda igual con grabaciones largas) */
function camino(costo, est, pausa, asig, mudo, cerca) {
  const n = asig.length, N = est.length, W = Math.min(N, cerca * 2 + 1), lo = new Int32Array(n), C = est.map((e) => costo[e.c]), S = Uint8Array.from(est, (e) => (e.c === 'sil' ? 1 : 0)), P = Float64Array.from(est, (e) => (e.w < 0 ? 0 : pausa[e.w])); let u = 0;
  for (let i = 0; i < n; i++) { if (asig[i] >= 0) u = Math.max(u, asig[i]); lo[i] = Math.max(i ? lo[i - 1] : 0, Math.min(N - W, Math.max(0, u - cerca))); }
  const de = new Uint8Array(n * W); let prev = new Float64Array(N).fill(1e15), act = new Float64Array(N).fill(1e15); prev[0] = prev[1] = 0;
  for (let i = 0; i < n; i++) {
    const a = lo[i], z = Math.min(N, a + W);
    for (let k = a; k < z; k++) {
      let q = prev[k] + (S[k] ? 0 : 0.12), d = 0;
      if (k > 0) { const x = prev[k - 1] + (S[k - 1] ? 0.02 : S[k] ? P[k - 1] : 0); if (x < q) { q = x; d = 1; } }
      if (k > 1) { const x = prev[k - 2] + (S[k - 1] ? 0.05 : 5); if (x < q) { q = x; d = 2; } } // sin pausa entre palabras, o una letra que no se pronuncio
      act[k] = q + (mudo[i] && !S[k] ? 50 : C[k][i]); de[i * W + k - a] = d;
    }
    if (a > 0) act[a - 1] = 1e15; if (a > 1) act[a - 2] = 1e15;
    const t = prev; prev = act; act = t;
  }
  let k = prev[N - 1] < prev[N - 2] ? N - 1 : N - 2; const total = prev[k], r = new Int32Array(n); for (let i = n - 1; i >= 0; i--) { r[i] = k; k = Math.max(0, k - de[i * W + Math.max(0, k - lo[i])]); }
  return { asig: r, total };
}

const RONDAS = 8, GASTO = 5000, IDEAS = 5, DUDOSAS = 3, MEJORA = 25; // hasta cuando buscar: GASTO son segundos de audio escuchados, para que una grabacion larga no tarde minutos
/* Ubica en la grabacion las palabras de un guion. Al texto le puede faltar algo que se dijo (una toma repetida, un "bueno, ahi va") y puede
   tener una frase que al final no se dijo: se prueban varias maneras de explicar la grabacion y queda la que mejor suena.
   Devuelve { palabras, indices, tomas, sinDecir, calce, forzado }. indices: que palabra del texto es cada una; tomas: las repetidas que quedaron
   afuera, [{ desde, hasta, por, parecido }]; sinDecir: las frases del texto que no se oyen; calce: que tan bien explica el texto lo que suena,
   mas bajo es mejor. En 20 pruebas el texto propio dio de -0.62 a -0.39, y el de otra grabacion de -0.37 a -0.25. */
export function alinear(y, an, textos) {
  const X = rasgos(y, an), { grupos } = repetidas(X, an.tramos), escritas = tomasEnTexto(textos).length >= grupos.length, frases = [];
  textos.forEach((w, i) => { if (!i || signoFinal(textos[i - 1]) === 2) frases.push([i, i + 1]); else frases[frases.length - 1][1] = i + 1; });
  const pisa = ([a, b], l) => l.some(([c, d]) => a < d - 0.01 && b > c + 0.01), van = (sin) => textos.map((_, i) => i).filter((i) => !sin.some((f) => i >= frases[f][0] && i < frases[f][1]));
  const tomas = escritas ? [] : grupos.map((g) => [g.desde, g.hasta]), largas = textos.some(esRuidito) ? [] : an.micro.filter(([a, b]) => sostenido(X, a, b, an.tramos)), oido = [...tomas, ...largas];
  const X2 = X.filter((_, i) => i % 2 === 0), an2 = { ...an, db: an.db.filter((_, i) => i % 2 === 0) }, vistas = new Set(); let gasto = 0; // para comparar alcanza con una medida cada 20 ms
  /* una explicacion. fuera: voz que no va; sin: frases del texto que no van; salta: que tan facil es dejar un tramo sin palabras */
  const probar = (fuera, sin, salta = 1) => {
    const clave = [fuera.map((x) => x[0].toFixed(2)).sort().join(' '), sin.join(' '), salta].join('/'); if (vistas.has(clave)) return null; vistas.add(clave);
    const r = repartir(van(sin).map((i) => textos[i]), { ...an, micro: an.micro.filter((m) => !pisa(m, fuera)) }, { salta }); if (!r.palabras.length || r.forzado) return null;
    const mudo = salta < 1 ? [...fuera, ...r.sinTexto] : fuera, o = afinar(X2, an2, r.palabras, { fuera: mudo, vueltas: 2, paso: PASO * 2, cerca: 130 }); gasto += an.db.length * PASO;
    const repetido = tomas.filter((g) => fuera.includes(g)).reduce((s, g) => s + g[1] - g[0], 0); // que algo se diga dos veces ya es una buena razon para dejarlo afuera
    return { fuera, sin, salta, mudo, r, ajuste: o.ajuste, puntaje: o.puntaje + 40 * sin.length - 80 * repetido };
  };
  const mejorDe = (l) => l.filter(Boolean).sort((p, q) => p.puntaje - q.puntaje)[0];
  const inicio = [mejorDe([probar(oido, []), probar(oido, [], 0.35)]), probar(largas, [])].filter(Boolean); // con las tomas repetidas afuera, y con todo adentro
  let m = mejorDe(inicio) || { fuera: [], sin: [], salta: 1, mudo: [], r: repartir(textos, an), ajuste: [], puntaje: 1e9 };
  const vecinas = (m) => { // la misma explicacion con un solo cambio
    const { fuera, sin } = m, ix = van(sin), otras = [], { ideas } = repartir(ix.map((i) => textos[i]), { ...an, micro: an.micro.filter((x) => !pisa(x, fuera)) }, { sacar: true });
    for (const x of ideas.sort((p, q) => p.costo + 0.6 * p.voz - q.costo - 0.6 * q.voz).slice(0, IDEAS)) otras.push(probar([...fuera, ...x.tramos], sin)); // un pedazo que el texto no nombra
    for (const x of fuera) otras.push(probar(fuera.filter((q) => q !== x), sin)); // o uno que se habia sacado de mas
    for (const g of tomas) if (!fuera.includes(g)) otras.push(probar([...fuera.filter((x) => !pisa(x, [g])), g], sin));
    otras.push(probar(fuera, sin, m.salta < 1 ? 1 : 0.35));
    const nota = frases.map(([a, b], f) => { let s = 0, n = 0; ix.forEach((i, q) => { if (i >= a && i < b && m.ajuste[q]) { s += m.ajuste[q][0]; n += m.ajuste[q][1]; } }); return [n ? s / n : -1, f]; }).filter(([, f]) => !sin.includes(f)).sort((p, q) => q[0] - p[0]);
    if (nota.length > 1) for (const [, f] of nota.slice(0, DUDOSAS)) for (const s of [1, 0.35]) otras.push(probar(fuera, [...sin, f].sort((p, q) => p - q), s)); // las frases del texto que peor suenan: capaz que no se dijeron
    return otras;
  };
  for (let ronda = 0; ronda < RONDAS && gasto < GASTO; ronda++) {
    const otra = mejorDe((ronda || !inicio.length ? [m] : inicio).flatMap(vecinas));
    if (!otra || otra.puntaje > m.puntaje - MEJORA) break; m = otra;
  }
  return { palabras: m.r.forzado ? m.r.palabras : afinar(X, an, m.r.palabras, { fuera: m.mudo }).palabras, indices: van(m.sin), tomas: grupos.filter((g) => m.fuera.some((x) => x[0] === g.desde && x[1] === g.hasta)), sinDecir: m.sin.map((f) => textos.slice(...frases[f]).join(' ')), calce: m.ajuste.reduce((s, x) => s + x[0], 0) / Math.max(1, m.ajuste.reduce((s, x) => s + x[1], 0)), forzado: Boolean(m.r.forzado) };
}
