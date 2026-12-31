// mezcla.mjs: arma la banda de sonido completa a partir de la lista de sonidos que declara la historia.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { SR, Bus, lufs, limitador } from './sintesis.mjs';
import { componer } from './musica.mjs';
import { PEGA, efecto } from './efectos.mjs';
import { A_LA_PAR, db, enCelular, porTelefono } from './celular.mjs';
import { ffmpeg } from './ffmpeg.mjs';

const esArchivo = (x) => /[\\/.]/.test(x);
/* Ambiente: repite un sonido hasta donde haga falta. Los continuos se enciman para que no se note la costura; los que tienen pulso van justos. */
const SOLAPE = { viento: 1.5, freezer: 0.3, murmullo: 0.4, maquina: 0.25, moto: 0.9, vapor: 0.45 };
export function sostener(y, seg, solape = 0, entra = 0.06, sale = 0.06) {
  const n = Math.ceil(seg * SR), z = new Float32Array(n), paso = Math.max(SR * 0.05, y.length - Math.round(solape * SR)), a = Math.min(n / 2, entra * SR), b = Math.min(n / 2, sale * SR);
  for (let o = 0; o < n; o += paso) for (let i = 0, d = Math.round(o); i < y.length && d + i < n; i++) z[d + i] += y[i];
  for (let i = 0; i < a; i++) z[i] *= i / a;
  for (let i = 0; i < b; i++) z[n - 1 - i] *= i / b;
  return z;
}

export async function leerAudio(archivo, { desde, hasta, estereo = false } = {}) {
  if (!existsSync(archivo)) throw new Error(`No encuentro el audio "${archivo}".`);
  const { datos } = await ffmpeg([...(desde ? ['-ss', String(desde)] : []), ...(hasta ? ['-t', String(hasta - (desde || 0))] : []), '-i', archivo, '-vn', '-ac', estereo ? '2' : '1', '-ar', String(SR), '-f', 'f32le', 'pipe:1']);
  return new Float32Array(datos.buffer.slice(datos.byteOffset, datos.byteOffset + Math.floor(datos.length / 4) * 4));
}

const VOZ = 1.35, FX = 0.62, FX_AUTO = 0.42; // cuanto pesa cada cosa en la mezcla
/* Una linea hablada, ya con su volumen */
async function vozDe(v, carpeta) { return { y: await leerAudio(join(carpeta, v.archivo)), k: v.volumen === undefined ? 1 : v.volumen };
}
const recorta = (y, dura, baja = 0.15) => { const n = Math.round(dura * SR); if (n >= y.length) return y; const r = y.slice(0, n), f = Math.min(n, Math.round(baja * SR)); for (let i = 0; i < f; i++) r[n - 1 - i] *= i / f; return r; };
/* Un sonido de la historia, ya en su lugar. El de fondo sigue sonando un instante despues del corte: si se apagara antes, cada corte dejaria un hueco. */
async function sonidoDe(s, dura, carpeta) {
  let y = esArchivo(s.nombre) ? await leerAudio(join(carpeta, s.nombre)) : efecto(s.nombre, s.tono || 1);
  if (s.bucle) { const cola = s.hasta >= dura - 0.01 ? 0 : SOLAPE[s.nombre] || esArchivo(s.nombre) ? 0.14 : 0.05; y = sostener(y, s.hasta - s.t + cola, (SOLAPE[s.nombre] || 0) / (s.tono || 1), 0.06, Math.max(0.05, cola)); }
  if (s.corta && !s.bucle && SOLAPE[s.nombre]) { const n = s.corta - s.t + 0.1; y = n * SR > y.length ? sostener(y, n, SOLAPE[s.nombre] / (s.tono || 1), 0.02, 0.15) : recorta(y, n); } // un ruido que se sostiene dura lo que su dibujo, y no sigue en la escena de al lado
  return { y, t: s.corte ? Math.max(0, s.t - (PEGA[s.nombre] || 0) / (s.tono || 1)) : s.t, k: s.volumen * (s.auto ? FX_AUTO : FX) };
}
/* Cuanto se oye cada sonido en el parlante de un celular contra las voces (0 dB = igual de fuerte). Los que pone solo el motor no cuentan. */
export async function niveles(pistas, carpeta) {
  const suenan = pistas.voces.filter((v) => !(v.voz && v.voz.muda) && v.archivo && existsSync(join(carpeta, v.archivo))), paso = Math.max(1, suenan.length / 8), muestra = suenan.filter((_, i) => Math.floor(i / paso) !== Math.floor((i - 1) / paso));
  const dbVoz = []; for (const v of muestra) { try { const { y, k } = await vozDe(v, carpeta); dbVoz.push(enCelular(y) + db(k / (v.volumen || 1)) + db(VOZ)); } catch { /* sin ffmpeg no se puede leer un archivo: no frena la revision */ } }
  dbVoz.sort((a, b) => a - b); const base = dbVoz.length ? dbVoz[Math.floor(dbVoz.length / 2)] : A_LA_PAR + db(FX), lista = [];
  for (const s of pistas.sonidos.filter((x) => !x.auto)) { try { const { y, t, k } = await sonidoDe(s, pistas.dura, carpeta); lista.push({ nombre: s.nombre, t, hasta: s.hasta, fondo: !!s.bucle || (s.nombre in SOLAPE && !s.corta), volumen: s.volumen, sobreVoz: suenan.some((v) => v.t < t + y.length / SR - 0.1 && v.t + v.dura > t + 0.1), dB: enCelular(y) + db(k) - base }); } catch { /* idem */ } }
  return { conVoces: dbVoz.length > 0, lista };
}
/* De los niveles, lo que conviene corregir, con el numero que hay que poner */
export function consejos({ conVoces, lista }) {
  const n1 = (v) => v.toFixed(1).replace('.', ','), num = (v) => String(Math.max(0.05, Math.round(v * 20) / 20)), contra = conVoces ? 'las voces' : 'lo normal', vistos = new Map(), salen = [];
  for (const s of lista) {
    const mudo = s.fondo ? s.volumen >= 0.6 && s.dB < -14 : s.dB < -16, fuerte = s.dB > (s.fondo ? 3 : s.sobreVoz ? 7 : 13); /* donde no habla nadie no hay a quien tapar: el remate puede ser lo mas fuerte */ if (!mudo && !fuerte) continue;
    const clave = `${s.nombre}|${s.volumen}|${mudo}`; if (vistos.has(clave)) { vistos.get(clave).veces++; continue; }
    const meta = mudo ? (s.fondo ? -10 : -6) : s.fondo ? -4 : 2, o = { veces: 1, s, mudo, vol: num(s.volumen * Math.pow(10, (meta - s.dB) / 20)) }; vistos.set(clave, o); salen.push(o);
  }
  return salen.map(({ s, mudo, vol, veces }) => `"${s.nombre}" (${n1(s.t)} s${veces > 1 ? ` y ${veces - 1} mas` : ''}) ${mudo ? `casi no se oye en un celular: queda ${Math.round(-s.dB)} dB por debajo de ${contra}. Subile el volumen a ${vol}${vol > 1 ? ' (puede pasar de 1)' : ''}` : `suena ${Math.round(s.dB)} dB mas fuerte que ${contra}${s.sobreVoz ? ' y tapa lo que se dice' : ''}. Bajale el volumen a ${vol}`}, si no es a proposito.`);
}

/* Los tres momentos que mas fuerte se oyen en un celular: el mas fuerte tendria que ser el remate */
function masFuerte(m) {
  const x = new Float32Array(m.n); for (let i = 0; i < m.n; i++) x[i] = (m.L[i] + m.R[i]) / 2;
  const y = porTelefono(x), v = Math.round(0.4 * SR), w = []; for (let a = 0; a + v <= y.length; a += v / 4) { let s = 0; for (let i = a; i < a + v; i++) s += y[i] * y[i]; w.push([a / SR + 0.2, s]); }
  w.sort((p, q) => q[1] - p[1]); const salen = []; for (const [t, s] of w) { if (salen.every((q) => Math.abs(q.t - t) > 1.5)) salen.push({ t, menos: 10 * Math.log10(w[0][1] / (s || 1e-12)) }); if (salen.length === 3) break; } return salen;
}

export async function mezclar(pistas, carpeta, { objetivo = -14 } = {}) {
  const d = pistas.dura, bVoz = new Bus(d), bMus = new Bus(d), bFx = new Bus(d), avisos = [];
  // una linea sin voz no suena: queda su globo
  for (const v of pistas.voces) {
    if (!v.archivo || (v.voz && v.voz.muda)) continue;
    const { y, k } = await vozDe(v, carpeta); bVoz.suma(y, v.t, k, v.pan || 0);
  }
  for (const c of pistas.clips || []) { const y = await leerAudio(join(carpeta, c.archivo), { desde: c.desde, hasta: c.hasta }); if (c.velocidad === 1) bVoz.suma(y, c.t, c.volumen); else avisos.push('Un clip con velocidad distinta de 1 va sin su sonido.'); }
  for (const s of pistas.sonidos) { const { y, t, k } = await sonidoDe(s, d, carpeta); bFx.suma(y, t, k); }
  for (const [i, m] of pistas.musica.entries()) {
    const seg = m.fin - m.t, ultima = i === pistas.musica.length - 1 && m.fin >= d - 0.05;
    if (esArchivo(m.animo)) { const y = await leerAudio(join(carpeta, m.animo), { estereo: true, hasta: seg }), b = new Bus(seg), n = Math.min(b.n, y.length / 2), f = Math.floor((ultima ? 1.2 : 0.15) * SR); for (let j = 0; j < n; j++) { const g = Math.min(1, j / 2400, (n - j) / f); b.L[j] = y[j * 2] * g; b.R[j] = y[j * 2 + 1] * g; } const r = b.rms(); if (r) b.escala(0.1 / r); if (n < b.n - SR * 0.5) avisos.push(`La musica "${m.animo}" dura menos que el tramo que tiene que cubrir.`); bMus.sumaBus(b, m.t, m.volumen); }
    else bMus.sumaBus(componer(m.animo, seg, { semilla: pistas.semilla + i, final: ultima }), m.t, m.volumen);
  }
  // la musica baja sola cuando alguien habla y vuelve cuando se calla
  const habla = new Float32Array(d * 100 + 2); for (let i = 0; i < habla.length; i++) { let p = 0; const a = i * 480; for (let j = a; j < a + 480 && j < bVoz.n; j += 4) p = Math.max(p, Math.abs(bVoz.L[j]), Math.abs(bVoz.R[j])); habla[i] = p > 0.02 ? 1 : 0; }
  const hayVoz = habla.some(Boolean), baja = 0.4; let g = 1;
  for (let i = 0; i < bMus.n; i++) { const h = Math.floor(i / 480), o = habla[h] || habla[h + 6] || 0 ? baja : 1; g += (o - g) * (o < g ? 0.0005 : 0.00006); const k = g * (hayVoz ? 0.95 : 1.25); bMus.L[i] *= k; bMus.R[i] *= k; }
  const m = new Bus(d); m.sumaBus(bMus); m.sumaBus(bVoz, 0, VOZ); m.sumaBus(bFx);
  // volumen parejo con lo que usan las redes, sin recortes
  for (let i = 0; i < 4; i++) { const L = lufs(m); if (!Number.isFinite(L)) break; const dif = objetivo - L; if (i && Math.abs(dif) < 0.3) break; /* la primera vez pasa siempre por el limitador, aunque ya este en volumen */ m.escala(Math.pow(10, dif / 20)); limitador(m, 0.76); /* al comprimir a AAC los picos suben hasta 1,5 dB: con este techo no recorta */ }
  const f = Math.floor(0.02 * SR); for (let i = 0; i < f; i++) { const k = i / f; m.L[i] *= k; m.R[i] *= k; m.L[m.n - 1 - i] *= k; m.R[m.n - 1 - i] *= k; }
  let pico = 0; for (let i = 0; i < m.n; i++) pico = Math.max(pico, Math.abs(m.L[i]), Math.abs(m.R[i]));
  return { bus: m, lufs: lufs(m), pico: 20 * Math.log10(pico || 1e-9), avisos, fuertes: masFuerte(m) };
}
