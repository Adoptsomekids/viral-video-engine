// subtitulos.mjs: arma las paginas de subtitulos: hasta dos renglones de 24 letras, cortados donde se respira y con tiempo para leerlos.
import { DEBILES, limpia } from './habla.mjs';

const LINEA = 24, MINIMO = 0.85, COLA = 0.35;
const largo = (w) => w.reduce((s, x) => s + x.length + 1, -1);
/* Mejor corte en dos renglones: parejos, y sin dejar "de" o "la" colgando al final del primero. */
function renglones(w) {
  if (largo(w) <= LINEA - 4 || w.length === 1) return largo(w) <= 30 ? [w] : null;
  let mejor = largo(w) <= LINEA ? { v: 2.2, l: [w] } : null;
  for (let i = 1; i < w.length; i++) { const a = w.slice(0, i), b = w.slice(i), m = Math.max(largo(a), largo(b)); if (m > LINEA + 2) continue; const v = Math.abs(largo(a) - largo(b)) * 0.12 + Math.max(0, m - LINEA) * 1.5 + (DEBILES.has(limpia(w[i - 1])) ? 2 : 0) - (/[,;:.!?…]$/.test(w[i - 1]) ? 1 : 0); if (!mejor || v < mejor.v) mejor = { v, l: [a, b] }; }
  return mejor && mejor.l;
}

/* palabras: [{ t, d, texto, seg, corte, hasta }] en segundos del video final; corte y hasta: donde empieza y termina en la imagen el segmento de esa palabra.
   Devuelve [{ de, a, lineas, desde, letras }]. */
export function paginar(palabras) {
  const P = palabras, N = P.length; if (!N) return [];
  const fin = (i) => P[i].t + P[i].d, C = new Float64Array(N + 1).fill(Infinity), de = new Int32Array(N + 1), L = []; C[0] = 0;
  const cierra = (i) => /[.!?…]["'»”)]*$/.test(P[i].texto), coma = (i) => /[,;:]["'»”)]*$/.test(P[i].texto), hueco = (i) => (i + 1 < N ? P[i + 1].t - fin(i) : 9);
  for (let i = 0; i < N; i++) {
    if (C[i] === Infinity) continue;
    for (let j = i + 1; j <= N && j - i <= 12; j++) {
      const w = P.slice(i, j).map((p) => p.texto), l = renglones(w); if (!l) { if (largo(w) > LINEA * 2 + 4) break; continue; }
      const u = j - 1, hasta = Math.min(j < N ? P[j].t : fin(u) + 0.9, fin(u) + 0.6), dura = hasta - P[i].t, lps = largo(w) / dura; let c = 0.45 + Math.max(0, MINIMO - dura) * 7 + Math.max(0, lps - 16) * 0.5;
      c += cierra(u) ? 0 : coma(u) ? 0.2 : hueco(u) > 0.25 ? 0.15 : DEBILES.has(limpia(P[u].texto)) ? 2 : 0.8;
      for (let k = i; k < u; k++) c += (cierra(k) ? 2.8 : coma(k) ? 0.12 : 0) + (hueco(k) > 0.5 ? 1.5 : 0) + (P[k].seg !== P[k + 1].seg ? 0.9 : 0); // dos frases juntas, o una pagina que cruza un corte: solo si no queda otra
      if (C[i] + c < C[j]) { C[j] = C[i] + c; de[j] = i; L[j] = l; }
    }
    if (C[i + 1] === Infinity) { C[i + 1] = C[i] + 9; de[i + 1] = i; L[i + 1] = [[P[i].texto]]; } // una palabra larguisima va sola
  }
  const r = []; for (let j = N; j > 0; j = de[j]) r.unshift({ i: de[j], j, lineas: L[j] });
  // si la frase arranca pegada a un corte, el subtitulo cambia en el corte: unos cuadros despues se ve el de antes sobre la toma nueva
  const abre = (i) => { const { t, corte: c, seg } = P[i]; return c != null && t - c < 0.35 && (!i || (P[i - 1].seg !== seg && c > fin(i - 1) - 0.02)) ? c : Math.max(0, t - 0.03); };
  return r.map((p, k) => {
    const s = r[k + 1], u = fin(p.j - 1), sig = s ? abre(s.i) : Infinity, de = abre(p.i), letras = largo(P.slice(p.i, p.j).map((x) => x.texto)), c = P[p.j - 1].hasta ?? Infinity;
    let a = sig - u < 0.6 ? sig : Math.min(sig, Math.max(u + COLA, de + MINIMO)); // un "No." suelto tambien se tiene que llegar a leer
    if (a > c && c - de >= Math.max(MINIMO, letras / 16)) a = c; // lo mismo al salir, si ya hubo tiempo de leerlo
    return { de, a, lineas: p.lineas, desde: P.slice(p.i, p.j).map((x) => x.t), letras };
  });
}
/* Archivo .srt, por si se quiere subir aparte (YouTube y Facebook lo aceptan). */
export function srt(paginas) {
  const h = (t) => { const m = Math.max(0, Math.round(t * 1000)), z = (x, n = 2) => String(x).padStart(n, '0'); return `${z(Math.floor(m / 3600000))}:${z(Math.floor(m / 60000) % 60)}:${z(Math.floor(m / 1000) % 60)},${z(m % 1000, 3)}`; };
  return paginas.map((p, i) => `${i + 1}\n${h(p.de)} --> ${h(p.a)}\n${p.lineas.map((l) => l.join(' ')).join('\n')}\n`).join('\n');
}
