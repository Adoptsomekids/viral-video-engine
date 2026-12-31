// celular.mjs: cuan fuerte se oye algo en el parlante de un telefono. Nadie escucha el resultado antes que la persona: esto es lo mas parecido.
// El parlante casi no reproduce lo que esta por debajo de unos 380 Hz, asi que se mide lo que queda arriba.
import { SR, biquad } from './sintesis.mjs';
export const db = (v) => 20 * Math.log10(Math.abs(v) + 1e-9);
export const porTelefono = (y) => biquad(biquad(y, 'altos', 380), 'altos', 380);
/* Nivel en dB de las partes que suenan: el cuarto mas fuerte de los tramos de una decima. Sirve igual para un golpe corto y para un ruido largo. */
export function enCelular(y) {
  const x = porTelefono(y), v = Math.round(0.1 * SR), w = [];
  for (let a = 0; a < x.length; a += v) { const b = Math.min(x.length, a + v); let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; if (b - a > v / 3 || !w.length) w.push(Math.sqrt(s / (b - a))); }
  w.sort((p, q) => q - p); const suena = w.filter((q) => q > w[0] / 18);
  return db(suena[Math.floor(suena.length * 0.25)] || 0);
}
export const A_LA_PAR = -14; // nivel que tiene que dar un efecto suelto para quedar igual de fuerte que una voz en la mezcla
