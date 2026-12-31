// instrumentos.mjs: instrumentos de verdad, grabados nota por nota. Vienen de VCSL, de Versilian Studios, que los dejo en el dominio publico (CC0).
// Cada funcion tiene el mismo nombre y las mismas medidas que usaba la sintesis: musica.mjs compone igual y lo que suena es una grabacion.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SR, biquad } from './sintesis.mjs';
import { exigirFfmpeg } from './ffmpeg.mjs';

const BANCO = new URL('../../assets/instrumentos/', import.meta.url), indice = JSON.parse(readFileSync(new URL('indice.json', BANCO), 'utf8')), cache = new Map();
function notas(id) {
  if (cache.has(id)) return cache.get(id);
  const r = spawnSync(exigirFfmpeg(), ['-v', 'error', '-i', fileURLToPath(new URL(id + '.ogg', BANCO)), '-ac', '1', '-ar', String(SR), '-f', 'f32le', 'pipe:1'], { maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`No pude leer el instrumento ${id}: ${String(r.stderr).slice(-200)}`);
  const t = new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + (r.stdout.length & ~3))), l = indice[id].map((n) => { const y = t.subarray(Math.round(n.a * SR), Math.round((n.a + n.d) * SR)), z = new Float32Array(y.length + 5); z.set(y, 1); return { ...n, y: z, n: y.length }; }); // un lugar vacio antes y varios despues: asi se lee entre muestras sin mirar los bordes
  cache.set(id, l); return l;
}
const lee = (y, p) => { const i = p | 0, f = p - i, a = y[i], b = y[i + 1], c = y[i + 2], d = y[i + 3]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
const SOSTIENE = new Set(['armonica', 'ocarina']), BUCLE = [0.5, 1.2, 0.14]; // desde, hasta y cuanto se funden, en segundos de la grabacion

/* Las notas se repiten todo el tiempo: cada una se calcula una sola vez por tema. */
const hechas = new Map(), recuerda = (nombre, hace) => (...a) => { const k = nombre + JSON.stringify(a, (q, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : typeof v === 'function' ? 0 : v)); let y = hechas.get(k); if (!y) hechas.set(k, (y = hace(...a))); return y; };
/* Una nota: la grabacion mas cercana, llevada a la altura justa. suelta: cuanto tarda en apagarse despues de seg. */
export function toca(id, f, seg, { suelta = 0.14, ataque = 0, g = 1, desafina = 0 } = {}) {
  const l = notas(id), m = 69 + 12 * Math.log2(f / 440); let n = l[0]; for (const x of l) if (Math.abs(x.midi - m) < Math.abs(n.midi - m)) n = x;
  const k = Math.pow(2, (m - n.midi + desafina / 100) / 12), sost = SOSTIENE.has(id), largo = Math.max(1, Math.round(Math.min(seg + suelta, sost ? 1e9 : (n.n - 2) / SR / k) * SR)), z = new Float32Array(largo), s0 = Math.round(seg * SR), sn = Math.max(1, suelta * SR), an = ataque * SR, [A, B, C] = BUCLE.map((x) => x * SR);
  if (!sost) { for (let i = 0; i < largo; i++) z[i] = lee(n.y, i * k) * g * (i < an ? i / an : 1) * (i > s0 ? Math.max(0, 1 - (i - s0) / sn) ** 1.6 : 1); return z; }
  for (let i = 0; i < largo; i++) {
    let p = i * k, v; if (p >= B) { p = A + ((p - B) % (B - A)); const r = (p - A) / C; v = r < 1 ? lee(n.y, p) * Math.sqrt(r) + lee(n.y, p + B - A) * Math.sqrt(1 - r) : lee(n.y, p); } else v = lee(n.y, p);
    z[i] = v * g * (i < an ? i / an : 1) * (i > s0 ? Math.max(0, 1 - (i - s0) / sn) ** 1.6 : 1);
  }
  return z;
}
/* Un golpe de percusion. Si hay varias tomas las alterna, para que no suene a maquina. */
const vuelta = {};
export function pega(id, { k = 1, g = 1, seg } = {}) { const l = notas(id), n = l[(vuelta[id] = ((vuelta[id] ?? -1) + 1) % l.length)], largo = Math.round(Math.min((n.n - 2) / k, (seg || 9) * SR)), z = new Float32Array(largo), c = Math.min(largo, 0.03 * SR); for (let i = 0; i < largo; i++) z[i] = lee(n.y, i * k) * g * (seg && i > largo - c ? (largo - i) / c : 1); return z; }
export const reiniciar = () => { for (const k of Object.keys(vuelta)) delete vuelta[k]; hechas.clear(); };
const suma = (...l) => { const z = new Float32Array(Math.max(...l.map((x) => x.length))); for (const y of l) for (let i = 0; i < y.length; i++) z[i] += y[i]; return z; };

export const cuerda = recuerda('cuerda', (f, seg, { brillo = 0.5, cola = 1.6 } = {}) => { const suelta = Math.min(0.5, 0.05 + cola * 0.12); return brillo >= 0.7 ? toca('rasgueo', f, seg, { suelta, g: 1.14 }) : toca('arpa', f, seg, { suelta, g: 2.08 }); });
export const marimba = recuerda('marimba', (f, seg = 0.7) => toca('marimba', f, Math.max(seg, 0.6), { suelta: 0.3, g: 3.26 }));
export const campanita = recuerda('campanita', (f, seg = 1.6) => toca('campanita', f, seg, { suelta: 0.4, g: 4.08 }));
export const piano = recuerda('piano', (f, seg = 1.6) => toca('piano', f, seg, { suelta: 0.35, g: 2.74 }));
export const arpa = recuerda('arpa', (f, seg = 1.8) => toca('arpa', f, seg, { suelta: 0.5, g: 2.6 }));
export const silbido = recuerda('silbido', (f, seg) => toca('ocarina', f > 1250 ? f / 2 : f, seg, { suelta: 0.09, ataque: 0.012, g: 5.11 }));
/* notas tenidas: graves con piano (la armonica estirada dos octavas suena rota), cortas con arpa, largas con armonica apagada */
export const cuerdas = recuerda('cuerdas', (f, seg, { ataque = 0.09, suelta = 0.18, brillo = 2100 } = {}) => (f < 175 ? toca('piano', f, seg, { suelta: 0.4, g: 2.4 }) : seg < 0.32 ? toca('arpa', f, seg, { suelta: 0.14, g: 2.6 }) : biquad(toca('armonica', f, seg, { ataque: Math.max(0.12, ataque), suelta: Math.max(0.2, suelta), g: 3.4 }), 'bajos', Math.max(700, brillo * 0.8), 0.6)));
export const acordeon = recuerda('acordeon', (f, seg) => toca('armonica', f, seg, { suelta: 0.05, ataque: 0.01, g: 4.6 }));
export const bronce = recuerda('bronce', (f, seg) => suma(toca('piano', f, seg, { suelta: 0.3, g: 2.6 }), toca('piano', f * 2, seg, { suelta: 0.3, g: 2 })));
export const bajo = recuerda('bajo', (f, seg) => biquad(toca('arpa', f, seg, { suelta: 0.12, g: 1.55 }), 'bajos', 900, 0.7));

export const bombo = (seg = 0.26) => (seg >= 0.29 ? pega('bombo', { g: 2.23, seg: Math.max(0.7, seg * 1.6) }) : pega('cajon', { g: 0.7, k: 0.86 }));
export const tambor = (az, seg = 0.2) => pega('tambor', { g: 1.57, seg: seg + 0.12 });
export const platillo = (az, seg = 0.05) => pega(seg > 0.12 ? 'platilloabierto' : 'platillo', { g: 1.06, seg: seg + 0.1 });
export const maraca = () => pega('maraca', { g: 1.00 });
export const palmas = () => pega('palmas', { g: 1.37 });
export const madera = (f = 1000) => pega('madera', { k: Math.min(1.5, Math.max(0.7, f / 1000)), g: 1.93 });
export const conga = (f = 210) => (f >= 300 ? pega('congaalta', { k: f / 330, g: 3.21 }) : f >= 230 ? pega('conga', { k: f / 262, g: 3.21 }) : pega('tumba', { k: f / 196, g: 3.21 }));
