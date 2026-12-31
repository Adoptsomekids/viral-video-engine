// mp4.mjs: mira la estructura interna de un MP4 (lo que las apps controlan y ffmpeg no muestra).
import { closeSync, fstatSync, openSync, readSync } from 'node:fs';

export function estructura(archivo) {
  const fd = openSync(archivo, 'r'), total = fstatSync(fd).size;
  const lee = (pos, n) => { const b = Buffer.alloc(Math.min(n, total - pos)); readSync(fd, b, 0, b.length, pos); return b; };
  const cajas = (desde, hasta) => {
    const r = [];
    for (let p = desde; p + 8 <= hasta;) {
      const c = lee(p, 16); let t = c.readUInt32BE(0), cab = 8;
      if (t === 1) { t = Number(c.readBigUInt64BE(8)); cab = 16; } else if (t === 0) t = hasta - p;
      if (t < cab) break;
      r.push({ tipo: c.toString('latin1', 4, 8), ini: p + cab, fin: p + t }); p += t;
    }
    return r;
  };
  try {
    const raiz = cajas(0, total), orden = raiz.map((c) => c.tipo), moov = raiz.find((c) => c.tipo === 'moov');
    const s = { moovAdelante: orden.indexOf('moov') >= 0 && orden.indexOf('moov') < orden.indexOf('mdat'), listasDeEdicion: 0, cuadrosEntreClaves: null, cuadros: null };
    if (!moov) return s;
    for (const trak of cajas(moov.ini, moov.fin).filter((c) => c.tipo === 'trak')) {
      const h = cajas(trak.ini, trak.fin);
      for (const e of h.filter((c) => c.tipo === 'edts')) s.listasDeEdicion += cajas(e.ini, e.fin).filter((c) => c.tipo === 'elst').length;
      const mdia = h.find((c) => c.tipo === 'mdia'); if (!mdia) continue;
      const m = cajas(mdia.ini, mdia.fin), hd = m.find((c) => c.tipo === 'hdlr'), minf = m.find((c) => c.tipo === 'minf');
      if (!hd || !minf || lee(hd.ini + 8, 4).toString('latin1') !== 'vide') continue;
      const stbl = cajas(minf.ini, minf.fin).find((c) => c.tipo === 'stbl'); if (!stbl) continue;
      const t = cajas(stbl.ini, stbl.fin), sz = t.find((c) => c.tipo === 'stsz'), ss = t.find((c) => c.tipo === 'stss');
      if (sz) s.cuadros = lee(sz.ini + 8, 4).readUInt32BE(0);
      if (ss) { const b = lee(ss.ini, ss.fin - ss.ini), n = b.readUInt32BE(4), k = Array.from({ length: n }, (_, i) => b.readUInt32BE(8 + i * 4)); k.push((s.cuadros || 0) + 1); s.cuadrosEntreClaves = Math.max(...k.slice(1).map((v, i) => v - k[i])); }
    }
    return s;
  } finally { closeSync(fd); }
}
