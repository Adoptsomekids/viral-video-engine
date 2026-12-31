// banda.mjs: el sonido del reel. Limpia y empareja la voz, baja el ruido de ambiente, pone la musica por debajo y deja todo en -14 LUFS.
import { existsSync } from 'node:fs';
import { ffmpeg } from './ffmpeg.mjs';
import { efecto } from './efectos.mjs';
import { analizar, leerPcm, queSuena } from './habla.mjs';
import { componer } from './musica.mjs';
import { Bus, limitador, lufs, SR } from './sintesis.mjs';

const flot = (d) => new Float32Array(d.buffer.slice(d.byteOffset, d.byteOffset + Math.floor(d.length / 4) * 4)), db = (x) => Math.pow(10, x / 20), limitar = (x, a, b) => Math.min(b, Math.max(a, x));
const ATRASO = 0.025; // lo que demora afftdn: sin descontarlo la voz queda un cuadro atras de la boca
const CRUDO = ['-f', 'f32le', '-ac', '2', '-ar', String(SR)];
const bus = (y) => { const b = new Bus(y.length / 2 / SR); for (let i = 0; i < b.n; i++) { b.L[i] = y[i * 2] || 0; b.R[i] = y[i * 2 + 1] || 0; } return b; };

/* Lee un rango ya limpio. Voz (an: lo medido en ese video): saca graves de viento y de mano, baja unos 10 dB el ruido parejo y junta fuerte con bajo.
   afftdn solo sirve si el piso que se le dice esta unos 14 dB arriba del ruido medido; como acepta de -80 a -20, se corre el nivel para dejarlo en -40. */
async function leer(archivo, desde, dura, an) {
  const c = an ? Math.max(-80, an.piso) + 54 : 0, sube = an ? limitar(-17 - an.nivel, -12, 26) : 0;
  const f = ['aresample=async=1:first_pts=0', ...(an ? ['highpass=f=80', `volume=${(-c).toFixed(1)}dB`, 'afftdn=nr=12:nf=-40', `volume=${(c + sube).toFixed(1)}dB`, 'acompressor=threshold=0.1:ratio=2.5:attack=6:release=150:makeup=1'] : ['highpass=f=60'])];
  return flot((await ffmpeg(['-ss', desde.toFixed(3), '-t', dura.toFixed(3), '-i', archivo, '-map', '0:a:0', '-vn', '-af', f.join(','), ...CRUDO, 'pipe:1'])).datos);
}
async function velocidad(y, v) { const f = []; for (let x = v; x !== 1; ) { const p = limitar(x, 0.5, 2); f.push(`atempo=${p}`); x /= p; if (Math.abs(x - 1) < 1e-6) x = 1; } return flot((await ffmpeg([...CRUDO, '-i', 'pipe:0', '-af', f.join(','), ...CRUDO, 'pipe:1'], { entrada: Buffer.from(y.buffer, y.byteOffset, y.byteLength) })).datos); }

/* Que suena en cada video usado. Se escucha una vez. */
export async function escuchar(videos) {
  const r = new Map(); for (const [v, m] of videos) { if (!m.tieneAudio) { r.set(v, { que: 'nada' }); continue; } const y = await leerPcm(v), an = analizar(y); r.set(v, { que: queSuena(y, an), an }); } return r;
}

/* segs: [{ t, dura, tipo, archivo, desde, velocidad, volumen }]; oido: lo que devuelve escuchar(). */
export async function banda({ segs, total, oido, musica, sonidos = [], semilla = 1 }) {
  const bVoz = new Bus(total), bAmb = new Bus(total), bFx = new Bus(total), avisos = []; let voces = 0;
  const suena = segs.filter((s) => s.tipo === 'video' && oido.get(s.archivo)?.an && s.volumen > 0 && s.velocidad >= 0.5 && s.velocidad <= 2);
  // sin musica, una placa o el cierre quedarian en silencio total, que en un celular parece una falla: el ambiente de la toma anterior sigue por debajo y se apaga
  if (!musica) segs.forEach((p, i) => { const s = segs[i - 1], o = s && oido.get(s.archivo); if (p.tipo !== 'placa' || !suena.includes(s) || !['ambiente', 'musica'].includes(o.que)) return; const largo = o.an.db.length / 100, desde = Math.max(0, Math.min(s.desde + s.dura * s.velocidad, largo - p.dura)); suena.push({ ...s, t: p.t, desde, dura: Math.min(p.dura, largo - desde), velocidad: 1, sigue: s }); });
  for (const archivo of new Set(suena.map((s) => s.archivo))) {
    const o = oido.get(archivo), voz = o.que === 'voz', S = suena.filter((s) => s.archivo === archivo).sort((a, b) => a.desde - b.desde), grupos = [];
    for (const s of S) { const fin = s.desde + s.dura * s.velocidad, g = grupos[grupos.length - 1]; if (g && s.desde - g.b < 20) { g.b = Math.max(g.b, fin); g.s.push(s); } else grupos.push({ a: s.desde, b: fin, s: [s] }); }
    const T = [];
    for (const g of grupos) { const a = Math.max(0, g.a - 1), y = await leer(archivo, a, g.b - a + 0.5, voz ? o.an : null); for (const s of g.s) { const i = Math.round((s.desde - a + (voz ? ATRASO : 0)) * SR) * 2; let q = y.slice(i, i + Math.round(s.dura * s.velocidad * SR) * 2); if (s.velocidad !== 1 && q.length) q = await velocidad(q, s.velocidad); const b = bus(q); T.push({ s, b, L: lufs(b) }); } }
    // cada segmento queda parejo, pero sin alejarse del resto del mismo video: un susurro sigue siendo un susurro
    const M = T.map((x) => x.L).filter(Number.isFinite).sort((a, b) => a - b), medio = M[Math.floor(M.length / 2)] ?? -20, meta = voz ? -16 : musica ? -27 : -20;
    for (const { s, b, L: suyo } of T) {
      const L = s.sigue ? T.find((x) => x.s === s.sigue).L : suyo, g = voz ? meta - limitar(Number.isFinite(L) ? L : medio, medio - 4, medio + 4) : Math.min(8, meta - (Number.isFinite(L) ? L : -20)), k = db(g) * s.volumen, F = Math.min(b.n / 2, (voz ? 0.012 : 0.04) * SR);
      for (let i = 0; i < b.n; i++) { const e = Math.min(1, i / F, (b.n - 1 - i) / F) * k * (s.sigue ? (1 - i / b.n) ** 1.5 : 1); b.L[i] *= e; b.R[i] *= e; } (voz ? bVoz : bAmb).sumaBus(b, s.t); if (voz) voces++;
    }
  }
  for (const s of sonidos) bFx.suma(efecto(s.nombre, s.tono || 1), s.en, 0.42 * (s.volumen ?? 1));

  let bMus = null;
  if (musica) {
    if (musica.animo) bMus = componer(musica.animo, total, { semilla: musica.semilla ?? semilla, final: true });
    else { // tema propio: si es mas corto que el video se repite con un cruce suave
      if (!existsSync(musica.archivo)) throw new Error(`No encuentro la musica "${musica.archivo}".`);
      const y = flot((await ffmpeg([...(musica.desde ? ['-ss', String(musica.desde)] : []), '-t', String(total + 1), '-i', musica.archivo, '-map', '0:a:0', '-vn', ...CRUDO, 'pipe:1'])).datos), b = bus(y), X = Math.min(0.6 * SR, b.n / 4); if (b.n < SR) throw new Error('El tema de musica esta vacio o dura menos de un segundo.');
      if (b.n < total * SR - SR * 0.2) avisos.push('La musica dura menos que el video: se repite. Si se nota el empalme, usa un tema mas largo.');
      bMus = new Bus(total); for (let p = 0; p < bMus.n; p += b.n - X) for (let i = 0; i < b.n && p + i < bMus.n; i++) { const e = Math.min(1, p ? i / X : 1, p + b.n < bMus.n ? (b.n - i) / X : 1); bMus.L[p + i] += b.L[i] * e; bMus.R[p + i] += b.R[i] * e; }
      const F = Math.min(1.2 * SR, bMus.n / 3); for (let i = 0; i < F; i++) { const e = i / F, j = bMus.n - 1 - i; bMus.L[j] *= e; bMus.R[j] *= e; }
    }
    // se corre para abajo cuando hablan, un instante antes, y no vuelve en cada respiro
    const c = 480, N = Math.ceil(bMus.n / c), habla = new Uint8Array(N + 60); for (let h = 0; h < N; h++) { let p = 0; for (let j = h * c; j < (h + 1) * c && j < bVoz.n; j += 3) p = Math.max(p, Math.abs(bVoz.L[j]), Math.abs(bVoz.R[j])); habla[h] = p > 0.045 ? 1 : 0; }
    for (let h = 0, u = -999; h < N; h++) if (habla[h]) { if (h - u > 1 && h - u <= 55) habla.fill(1, u, h); u = h; }
    const L = lufs(bMus), arriba = db((voces ? -23 : -16) - L) * (musica.volumen ?? 1), abajo = db(-31.5 - L) * (musica.volumen ?? 1); let g = habla[0] || habla[12] ? abajo : arriba;
    for (let i = 0; i < bMus.n; i++) { const h = Math.floor(i / c), o = habla[h] || habla[h + 12] ? abajo : arriba; g += (o - g) * (o < g ? 0.00022 : 0.00004); bMus.L[i] *= g; bMus.R[i] *= g; }
  }
  const m = new Bus(total); m.sumaBus(bVoz); m.sumaBus(bAmb); m.sumaBus(bFx); if (bMus) m.sumaBus(bMus);
  for (let i = 0; i < 4; i++) { const L = lufs(m); if (!Number.isFinite(L) || L < -65) { avisos.push('El video queda mudo: agrega "musica" en corte.json.'); break; } if (i && Math.abs(-14 - L) < 0.3) break; m.escala(db(-14 - L)); limitador(m, 0.76); } // techo bajo: el AAC suma picos
  const F = Math.floor(0.015 * SR); for (let i = 0; i < F; i++) { const e = i / F, j = m.n - 1 - i; m.L[i] *= e; m.R[i] *= e; m.L[j] *= e; m.R[j] *= e; }
  return { bus: m, lufs: lufs(m), voces, avisos };
}
