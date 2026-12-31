// efectos.mjs: efectos de sonido. Campanas, maderas, palmas, piano y tambores son grabaciones (instrumentos.mjs); lo demas se sintetiza. Cada uno devuelve mono a 48 kHz.
import { A_LA_PAR, enCelular } from './celular.mjs';
import { SR, Bus, generador, limitador, biquad, ruido, envolver, saturar, bombo, cuerdas, bronce, madera as palito, hz } from './sintesis.mjs';
import { pega, reiniciar, marimba, campanita, madera, piano } from './instrumentos.mjs';
const TAU = Math.PI * 2;
const tono = (seg, f, g, arm = [1]) => { const n = Math.ceil(seg * SR), y = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += TAU * f(t) / SR; let s = 0; for (let k = 0; k < arm.length; k++) s += Math.sin(p * (k + 1)) * arm[k]; y[i] = s * g(t); } return y; };
const juntar = (seg, partes) => { const y = new Float32Array(Math.ceil(seg * SR)); for (const [x, t, v = 1] of partes) { const o = Math.round(t * SR); for (let i = 0; i < x.length && o + i < y.length; i++) y[o + i] += x[i] * v; } return y; };
const exp = (k) => (t) => Math.exp(-t * k);
const BRONCA = [0.8, 0.75, 0.7, 0.62, 0.55, 0.46, 0.38, 0.3, 0.24, 0.18]; // chicharra de error
const barrido = (x, f, q = 1.2) => { const y = new Float32Array(x.length); let l = 0, b = 0; for (let i = 0; i < x.length; i++) { const c = 2 * Math.sin(Math.PI * Math.min(0.24, f(i / SR) / SR)); l += c * b; const h = x[i] - l - b / q; b += c * h; y[i] = b; } return y; };

export const EFECTOS = {
  pop: () => tono(0.09, (t) => 340 + 900 * Math.min(1, t / 0.035), (t) => Math.min(1, t / 0.002) * Math.exp(-t * 52) * 0.8),
  click: () => palito(1900),
  whoosh: (az) => envolver(barrido(ruido(0.42, az), (t) => 420 + 3400 * Math.sin(Math.PI * Math.min(1, t / 0.42))), (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.42)), 1.6) * 0.62),
  boing: () => tono(0.42, (t) => 205 + 130 * Math.min(1, t / 0.07) + 46 * Math.sin(TAU * 21 * t) * Math.exp(-t * 7), (t) => Math.min(1, t / 0.004) * Math.exp(-t * 8) * 0.6, [1, 0.75, 0.55, 0.4, 0.28, 0.18]),
  ding: () => campanita(hz('A6'), 1.4),
  campana: () => juntar(1.6, [[campanita(hz('E6'), 1.2), 0, 0.9], [campanita(hz('C6'), 1.4), 0.16, 0.9]]), // puerta del local
  tictac: () => juntar(1, [[palito(1500), 0, 0.9], [palito(1050), 0.5, 0.8]]),
  splat: (az) => juntar(0.4, [[envolver(barrido(ruido(0.3, az), (t) => 2900 * Math.exp(-t * 13) + 480, 1.4), (t) => Math.min(1, t / 0.003) * Math.exp(-t * 13)), 0, 1.3], [tono(0.16, (t) => 260 * Math.exp(-t * 14) + 90, exp(18), [1, 0.7, 0.4]), 0, 0.4]]),
  crunch: (az) => juntar(0.5, Array.from({ length: 13 }, (_, i) => [envolver(biquad(ruido(0.045, az), 'banda', 1700 + az() * 3800, 1.4), exp(85)), (i < 7 ? i * 0.016 : 0.2 + (i - 7) * 0.02) + az() * 0.012, 0.8 + az() * 0.8])),
  gota: () => tono(0.16, (t) => 620 + 1500 * Math.pow(Math.min(1, t / 0.1), 2), (t) => Math.min(1, t / 0.004) * Math.exp(-t * 26) * 0.6),
  lamida: (az) => envolver(barrido(ruido(0.36, az), (t) => 500 + 1900 * (t / 0.36), 2.6), (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.36)), 2) * (0.7 + 0.3 * Math.sin(TAU * 34 * t)) * 0.6),
  golpe: (az) => saturar(juntar(0.6, [[bombo(0.5, 42), 0, 0.7], [envolver(biquad(ruido(0.22, az), 'banda', 640, 0.8), exp(24)), 0, 2], [tono(0.18, (t) => 430 * Math.exp(-t * 10) + 175, exp(20), [1, 0.8, 0.6, 0.4]), 0, 0.5], [envolver(biquad(ruido(0.05, az), 'banda', 1900, 0.8), exp(90)), 0, 0.9]]), 2.2), // el bombo solo no se oye en un celular: lo que se oye es el cuerpo
  chan: (az) => { // acorde de telenovela: chan, chan, chaaan. Orquesta sintetizada con un piano grabado abajo
    const g = (notas, seg, v) => { const p = [[piano(hz(notas[0] - 24), seg + 0.2), 0, 0.3 * v], [piano(hz(notas[0] - 12), seg + 0.2), 0, 0.26 * v]]; for (const n of notas) { p.push([cuerdas(hz(n), seg, { ataque: 0.008, suelta: 0.12, brillo: 4300 }), 0, 0.44 * v], [bronce(hz(n - 12), seg), 0, 0.4 * v], [bronce(hz(n), seg), 0, 0.2 * v]); } p.push([bombo(0.5, 42), 0, 0.4 * v]); return juntar(seg + 0.1, p); };
    return juntar(2.1, [[g([62, 65, 68], 0.2, 0.75), 0], [g([62, 65, 68], 0.2, 0.8), 0.26], [g([61, 64, 67, 70], 1.5, 1), 0.52]]); },
  sorpresa: () => juntar(1.3, [[piano(hz('C5'), 0.12), 0, 0.5], [piano(hz('E5'), 0.12), 0.09, 0.5], ...['C4', 'G4', 'C5', 'E5', 'G5', 'C6'].map((n) => [piano(hz(n), 0.7), 0.18, 0.4]), [pega('bombo', { g: 1.6, seg: 0.7 }), 0.18, 0.45], [envolver(pega('suspendido', { seg: 1 }), exp(2.6)), 0.18, 0.4]]),
  derrota: () => juntar(1.7, ['Bb4', 'A4', 'Ab4', 'G4'].map((n, i) => [((y) => y)(tono(i === 3 ? 0.85 : 0.3, (t) => hz(n) * (1 + (i === 3 ? 0.022 * Math.sin(TAU * 6.2 * t) : 0) - 0.03 * Math.exp(-t * 30)), (t) => Math.min(1, t / 0.02) * Math.exp(-t * (i === 3 ? 2.3 : 5)) * 0.42, [1, 0.62, 0.44, 0.28, 0.16])), i * 0.28])),
  redoble: () => envolver(pega('redoble', { seg: 1.52 }), (t) => 0.22 + 0.78 * Math.pow(Math.min(1, t / 1.47), 1.7)),
  magia: (az) => juntar(1.5, ['C6', 'E6', 'G6', 'B6', 'D7', 'G7'].map((n, i) => [campanita(hz(n), 1), i * 0.055, 0.42 - i * 0.03])),
  brillo: () => juntar(0.9, [[campanita(hz('E7'), 0.7), 0, 0.35], [campanita(hz('B7'), 0.7), 0.07, 0.28]]),
  caja: (az) => juntar(0.9, [[madera(1300), 0, 0.7], [envolver(biquad(ruido(0.09, az), 'altos', 3500), exp(45)), 0.05, 0.5], [campanita(hz('C7'), 0.7), 0.12, 0.6], [campanita(hz('E7'), 0.7), 0.14, 0.45]]),
  aplauso: (az) => { const p = []; for (let i = 0; i < 110; i++) { const t = az() * 1.7; p.push([pega('palmas', { k: 0.82 + az() * 0.42 }), t, (0.1 + az() * 0.2) * Math.sin(Math.PI * Math.min(1, (t + 0.12) / 1.9))]); } return juntar(1.95, p); },
  latido: () => { const p = (f) => saturar(juntar(0.26, [[bombo(0.24, 42), 0, 0.5], [tono(0.2, (t) => f * Math.exp(-t * 13) + 130, exp(17), [0.8, 0.9, 0.9, 0.8, 0.6, 0.4]), 0, 0.5]]), 1.8); return juntar(0.7, [[p(250), 0, 1], [p(205), 0.24, 0.8]]); },
  error: () => juntar(0.5, [[tono(0.17, () => 158, (t) => Math.min(1, t / 0.004) * (t < 0.15 ? 1 : 0.2) * 0.32, BRONCA), 0], [tono(0.24, () => 132, (t) => Math.min(1, t / 0.004) * (t < 0.21 ? 1 : 0.2) * 0.32, BRONCA), 0.2]]),
  mensaje: () => juntar(0.6, [[marimba(hz('G5'), 0.3), 0, 0.7], [marimba(hz('C6'), 0.4), 0.1, 0.8]]),
  teclas: (az) => juntar(0.62, Array.from({ length: 7 }, (_, i) => [palito(1500 + az() * 700), i * 0.085 + az() * 0.02, 0.35 + az() * 0.25])),
  lapiz: (az) => envolver(biquad(ruido(0.5, az), 'banda', 3300, 1.1), (t) => (0.3 + 0.7 * Math.abs(Math.sin(TAU * 7 * t + Math.sin(t * 31)))) * Math.min(1, t / 0.02) * Math.min(1, (0.5 - t) / 0.06) * 0.24),
  camara: (az) => juntar(0.26, [[envolver(biquad(ruido(0.05, az), 'altos', 2400), exp(80)), 0, 0.8], [envolver(biquad(ruido(0.06, az), 'altos', 1800), exp(70)), 0.1, 0.7]]),
  suspiro: (az) => envolver(barrido(ruido(0.85, az), (t) => 1500 * Math.exp(-t * 1.6) + 320, 1.7), (t) => Math.sin(Math.PI * Math.pow(Math.min(1, t / 0.85), 0.6)) * 0.42),
  moto: () => tono(1.8, (t) => 62 + 46 * Math.sin(Math.PI * Math.min(1, t / 1.8)), (t) => Math.sin(Math.PI * Math.min(1, t / 1.8)) * 0.3 * (0.8 + 0.2 * Math.sin(TAU * 31 * t)), [0.8, 0.8, 0.78, 0.74, 0.68, 0.62, 0.56, 0.5, 0.44, 0.38, 0.32, 0.27, 0.22, 0.18, 0.14]),
  viento: (az) => envolver(barrido(ruido(3, az), (t) => 420 + 260 * Math.sin(t * 2.1) + 150 * Math.sin(t * 5.3), 4), (t) => Math.sin(Math.PI * Math.min(1, t / 3)) * 0.3),
  freezer: (az) => { const y = tono(3, () => 100, (t) => Math.min(1, t / 0.3) * Math.min(1, (3 - t) / 0.3) * 0.12, [0.6, 0.5, 0.42, 0.42, 0.36, 0.3, 0.2, 0.14]), r = biquad(ruido(3, az), 'bajos', 900); for (let i = 0; i < y.length; i++) y[i] += r[i] * 0.09 * Math.min(1, i / SR / 0.3) * Math.min(1, (3 - i / SR) / 0.3); return y; },
  tambor: (az) => saturar(juntar(0.45, [[bombo(0.4, 52), 0, 0.6], [tono(0.26, (t) => 210 * Math.exp(-t * 12) + 150, exp(15), [0.8, 0.9, 0.8, 0.6, 0.35]), 0, 0.5], [envolver(biquad(ruido(0.12, az), 'banda', 820, 0.8), exp(34)), 0, 1.4]]), 1.8),
  // lugares y maquinas: lo que hace ruido en cualquier local
  grillo: () => juntar(1.25, [0.02, 0.2, 0.72, 0.9].flatMap((a) => [0, 1, 2, 3].map((k) => [tono(0.021, () => 4350, (s) => Math.sin(Math.PI * Math.min(1, s / 0.021))), a + k * 0.03, 0.5]))), // silencio incomodo
  maquina: (az) => { // motor viejo que gargarea (freezer, cortadora, impresora): redoble de cajon y bombo, veintipico de golpes por segundo, sobre un zumbido bajito
    const p = [[tono(1.7, (t) => 98 + 3 * Math.sin(t * 7), () => 0.05, [0.5, 0.6, 0.5, 0.42, 0.3, 0.2, 0.12]), 0]];
    for (let t = 0, i = 0; t < 1.66; t += 0.0414 + az() * 0.0053, i++) { const v = 0.72 + 0.28 * Math.sin(t * 8.5); p.push([pega('cajon', { k: 1.02 + 0.1 * Math.sin(t * 5) + az() * 0.05, seg: 0.13 }), t, 0.6 * v]); if (i % 2 === 0) p.push([pega('bombo', { k: 1.5, seg: 0.16 }), t, 0.55 * v]); }
    return envolver(juntar(1.7, p), (t) => Math.min(1, t / 0.03) * Math.min(1, (1.7 - t) / 0.25)); },
  chirrido: (az) => { // bisagra, puerta o tapa vieja
    const n = Math.ceil(0.95 * SR), x = new Float32Array(n); for (let s = 0; s < 0.88; s += (1 / (38 + 95 * Math.pow(s / 0.88, 1.4))) * (0.9 + az() * 0.2)) x[Math.floor(s * SR)] = 1;
    const a = biquad(x.slice(), 'banda', 760, 9), b = biquad(x.slice(), 'banda', 1480, 10), c = biquad(x.slice(), 'banda', 2700, 9); return envolver(a.map((v, i) => v + b[i] * 0.9 + c[i] * 0.55), (s) => Math.min(1, s / 0.05) * Math.min(1, (0.95 - s) / 0.17)); },
  vapor: (az) => envolver(biquad(biquad(ruido(1.2, az), 'altos', 2600), 'bajos', 9000), (s) => Math.min(1, s / 0.03) * (s < 0.75 ? 1 : Math.exp(-(s - 0.75) * 9)) * (0.75 + 0.25 * Math.sin(TAU * 13 * s + 2 * Math.sin(s * 17)))), // cafetera, plancha, sifon
  persiana: (az) => { const p = []; for (let s = 0, i = 0; s < 1.25; s += 0.085 - 0.045 * (s / 1.25), i++) p.push([tono(0.07, ((h) => () => h)(620 + az() * 900), exp(60), [1, 0.5, 0.6, 0.3]), s, 0.3 + az() * 0.2], [envolver(biquad(ruido(0.05, az), 'banda', 2400, 0.9), exp(70)), s, 0.5]); p.push([bombo(0.3, 60), 1.3, 0.9], [envolver(biquad(ruido(0.25, az), 'banda', 900, 0.8), exp(18)), 1.3, 2.6]); return juntar(1.6, p); }, // abrir o cerrar el local
  murmullo: (az) => { const p = []; for (let i = 0; i < 46; i++) { const h = 95 + az() * 150, d = 0.11 + az() * 0.16, m = 0.92 + az() * 0.2; p.push([biquad(tono(d, (s) => h * (1 + (m - 1) * (s / d)), (s) => Math.sin(Math.PI * Math.min(1, s / d)), [1, 0.8, 0.7, 0.55, 0.45, 0.35, 0.25]), 'banda', 420 + az() * 700, 1.3), ((i + az()) / 46) * 2.42, 0.25 + az() * 0.4]); } return envolver(juntar(2.7, p), (s) => Math.min(1, s / 0.25) * Math.min(1, (2.7 - s) / 0.4)); }, // gente hablando de fondo
  // para rematar chistes, todos grabados
  remate: () => saturar(juntar(1.9, [[pega('tambor', { seg: 0.2 }), 0, 0.75], [pega('tambor', { seg: 0.2, k: 0.94 }), 0.15, 0.85], [pega('bombo', { g: 1.5, seg: 0.7 }), 0.37, 0.8], [envolver(pega('suspendido', { seg: 1.5 }), exp(2.2)), 0.37, 0.7]]), 1.7), // ba-dum-tss
  platillo: () => envolver(pega('suspendido'), exp(1)),
  triangulo: () => pega('triangulo'),
  latigo: () => saturar(pega('latigo', { k: 0.85, g: 1.3 }), 2.6),
  cascabel: () => pega('vibraslap'), // vibraslap: el ruido de las escenas raras
  pandereta: () => pega('pandereta'),
  rasca: () => pega('guirolargo'),
};
/* Cuan fuerte suena cada uno en un celular con volumen 1, contra una voz: los golpes a la par o un poco arriba, lo chiquito abajo.
   Se empareja por lo que reproduce el parlante de un telefono (de unos 380 Hz para arriba): con el pico parejo, los graves ganaban en el papel y no se oian. */
const CONTRA_VOZ = { golpe: 2, chan: 2, splat: 0, derrota: 0, sorpresa: 1, error: 0, tambor: 1, redoble: -1, persiana: -1, aplauso: -2, latido: -1, maquina: -5, boing: -2, crunch: -4, gota: -5, lamida: -5, tictac: -5, camara: -4, click: -7, teclas: -7, lapiz: -7, brillo: -6, magia: -4, pop: -4, murmullo: -4, viento: -4, freezer: -4, vapor: -4, remate: 1, platillo: -1, triangulo: -4, latigo: 0, cascabel: -3, pandereta: -4, rasca: -4 };
/* Los que tardan en pegar, en segundos: con en: 'corte' la mezcla los adelanta para que el golpe caiga justo ahi */
export const PEGA = { chan: 0.52, redoble: 1.47, persiana: 1.3, derrota: 0.86, whoosh: 0.23, sorpresa: 0.18, campana: 0.17, remate: 0.37 };
const cache = new Map();
export function efecto(nombre, tonoRel = 1) {
  if (!EFECTOS[nombre]) throw new Error(`No existe el sonido "${nombre}". Opciones: ${Object.keys(EFECTOS).join(', ')}. Tambien podes pasar un archivo propio: "sonidos/risa.mp3".`);
  const k = nombre + tonoRel; if (cache.has(k)) return cache.get(k);
  reiniciar(); let y = EFECTOS[nombre](generador([...nombre].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)));
  const k0 = Math.pow(10, (A_LA_PAR + (CONTRA_VOZ[nombre] ?? -3) - enCelular(y)) / 20); const tope = new Bus(y.length / SR); for (let i = 0; i < y.length; i++) tope.L[i] = tope.R[i] = y[i] * k0; limitador(tope, 0.9); y = tope.L.slice(0, y.length); // baja un instante en los picos: recortarlos los deformaba y se notaba
  if (tonoRel !== 1) { const n = Math.floor(y.length / tonoRel), z = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * tonoRel, j = Math.floor(x); z[i] = y[j] + ((y[j + 1] || 0) - y[j]) * (x - j); } y = z; }
  cache.set(k, y); return y;
}
