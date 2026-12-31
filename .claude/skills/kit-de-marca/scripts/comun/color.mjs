// color.mjs: cuentas de color. Las distancias se miden en OKLab, que se parece a lo que ve el ojo; el contraste es el de la norma WCAG.
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
const lineal = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const curva = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

export const esHex = (h) => typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h);
export const aRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const aHex = (rgb) => '#' + rgb.map((v) => Math.round(limitar(v, 0, 255)).toString(16).padStart(2, '0')).join('');

export function aLab([r, g, b]) {
  r = lineal(r); g = lineal(g); b = lineal(b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const labARgb = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
};
export const distancia = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const distHex = (a, b) => distancia(aLab(aRgb(a)), aLab(aRgb(b)));
/* { L: 0 a 1, C: 0 gris, 0,2 muy vivo, h: tono en grados (30 rojo, 90 amarillo, 145 verde, 260 azul) } */
export function aLch(hex) {
  const [L, a, b] = aLab(aRgb(hex));
  return { L, C: Math.hypot(a, b), h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360 };
}
/* Vuelve a #rrggbb. Si el color no existe en pantalla, le baja la viveza hasta que exista (sin cambiarle el tono). */
export function deLch(L, C, h) {
  const prueba = (c) => labARgb([L, c * Math.cos(h * Math.PI / 180), c * Math.sin(h * Math.PI / 180)]);
  const entra = (x) => x.every((v) => v > -0.0005 && v < 1.0005);
  let bajo = 0, alto = Math.max(0, C);
  if (!entra(prueba(alto))) { for (let i = 0; i < 18; i++) { const m = (bajo + alto) / 2; if (entra(prueba(m))) bajo = m; else alto = m; } alto = bajo; }
  return aHex(prueba(alto).map((v) => curva(limitar(v, 0, 1))));
}
/* k = cuanto entra del segundo color, de 0 a 1 */
export const mezclar = (a, b, k) => { const x = aLab(aRgb(a)), y = aLab(aRgb(b)); return aHex(labARgb(x.map((v, i) => v * (1 - k) + y[i] * k)).map((v) => curva(limitar(v, 0, 1)))); };
export const luminancia = (hex) => { const [r, g, b] = aRgb(hex).map(lineal); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a, b) => { const x = luminancia(a), y = luminancia(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const tonoLejos = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
export const uno = (n) => (Math.floor(n * 10) / 10).toFixed(1).replace('.', ','); // para abajo: 4,46 no llega a 4,5

/* Un color parecido que si se lee sobre "contra". Mueve solo la luz; el amarillo al oscurecer se corre a ocre, porque si no queda verdoso. */
export function hastaLeer(hex, contra, minimo, hacia = luminancia(contra) > 0.18 ? -1 : 1) {
  const { L, C, h } = aLch(hex);
  let sale = hex;
  for (let i = 0; i <= 90 && contraste(sale, contra) < minimo; i++) {
    const l = limitar(L + hacia * i * 0.01, 0.02, 0.99), baja = Math.max(0, L - l), amarillo = h > 68 && h < 118;
    sale = deLch(l, C, amarillo ? h - Math.min(h - 62, baja * 110) : h);
  }
  return sale;
}

/* Nombre en criollo, para hablar de colores con alguien que no lee codigos. */
export function nombrar(hex) {
  const { L, C, h } = aLch(hex), entre = (a, b) => (a < b ? h >= a && h < b : h >= a || h < b);
  const segun = (...pasos) => pasos.find(([desde]) => L >= desde)[1]; // el primero al que le alcanza la luz
  if (C < 0.018) return segun([0.965, 'blanco'], [0.87, 'gris muy claro'], [0.7, 'gris claro'], [0.45, 'gris'], [0.27, 'gris oscuro'], [0, 'negro']);
  if (L < 0.24 && C < 0.05) return 'casi negro';
  if (C < 0.03 && L >= 0.3 && L < 0.88) return entre(20, 112) ? (L > 0.74 ? 'beige grisáceo' : 'marrón grisáceo') : `gris ${entre(112, 200) ? 'verdoso' : entre(200, 285) ? 'azulado' : 'violáceo'}`;
  if (entre(20, 112)) {
    if (h > 98 && L < 0.8 && C < 0.1) return L > 0.7 ? 'verde oliva claro' : L > 0.34 ? 'verde oliva' : L > 0.3 ? 'verde oscuro' : 'verde muy oscuro';
    if (C < 0.05 && L > 0.6 && L <= 0.74) return 'beige oscuro';
    if (C < (h > 60 ? 0.07 : 0.058) && L > 0.74) return L > 0.9 ? (h > 42 ? 'crema' : 'durazno muy claro') : h > 42 ? 'beige' : 'beige rosado';
    if (C < 0.115 && L > 0.86) return h > 72 ? 'amarillo pálido' : 'durazno';
    if (h > 76 && C >= 0.115 && L > 0.78) return 'amarillo';
    if (h > 66 && C >= 0.07 && L > 0.55) return L > 0.76 && C < 0.12 ? 'dorado claro' : C >= 0.155 && h < 76 ? 'naranja' : 'dorado';
    if (h < 28 && L < 0.42 && C < 0.15) return L < 0.3 ? 'bordó muy oscuro' : 'bordó';
    if (h < 36 && C >= 0.15 && L < 0.64) return L < 0.45 ? 'rojo oscuro' : 'rojo';
    if (h < 46 && C >= 0.13 && L > 0.64) return 'coral';
    if (C < 0.1) return L > 0.84 ? 'durazno' : L > 0.64 ? 'terracota claro' : segun([0.44, C < 0.05 ? 'marrón grisáceo' : 'marrón'], [0.3, 'marrón oscuro'], [0, 'marrón muy oscuro']);
    if (h < 62 && L > 0.72 && C < 0.16) return 'salmón';
    if (h < 47 && C < 0.15) return L > 0.55 ? 'terracota' : 'ladrillo';
    return L < 0.6 ? (h > 66 ? 'ocre' : 'naranja oscuro') : h < 46 ? 'naranja rojizo' : 'naranja';
  }
  if (entre(112, 172) && !(h > 165 && L > 0.5)) {
    if (h < 135 && C >= 0.13 && L > 0.65) return 'verde lima';
    if (h < 131 && C < 0.1 && L > 0.34) return L > 0.7 ? 'verde oliva claro' : 'verde oliva';
    return segun([0.9, 'verde muy claro'], [0.84, C < 0.1 ? 'verde menta' : 'verde claro'], [0.74, 'verde claro'], [0.42, 'verde'], [0.3, 'verde oscuro'], [0, 'verde muy oscuro']);
  }
  if (entre(165, 225)) return segun([0.9, 'verde agua muy claro'], [0.74, h > 205 ? 'celeste' : 'verde agua'], [0.56, 'turquesa'], [0.3, h > 200 ? 'azul petróleo' : 'verde petróleo'], [0, h > 200 ? 'azul muy oscuro' : 'verde muy oscuro']);
  if (entre(225, 283)) return L < 0.24 ? 'azul muy oscuro' : L < 0.36 ? 'azul marino' : L < 0.66 ? (C < 0.055 ? 'azul grisáceo' : 'azul') : L > 0.9 ? 'celeste muy claro' : h > 270 ? 'lavanda' : L > 0.8 ? 'celeste claro' : 'celeste';
  if (entre(283, 336)) return segun([0.9, 'lila muy claro'], [0.72, 'lila'], [0.4, 'violeta'], [0.3, 'violeta oscuro'], [0, 'violeta muy oscuro']);
  return L > 0.68 ? segun([0.9, 'rosa muy claro'], [0.84, 'rosa claro'], [0, 'rosa']) : C >= 0.19 ? 'fucsia' : L < 0.3 ? 'bordó muy oscuro' : L < (C >= 0.1 ? 0.5 : 0.42) ? 'bordó' : C >= 0.13 ? 'frambuesa' : 'rosa viejo';
}

/* Los nombres de los colores del kit, sin repetir: si dos se llaman igual, el mas claro lo dice. */
export function nombrarRoles(colores) {
  const n = Object.fromEntries(Object.entries(colores).map(([k, hex]) => [k, nombrar(hex)]));
  for (const k of Object.keys(n).sort((a, b) => aLch(colores[b]).L - aLch(colores[a]).L)) if (Object.keys(n).some((o) => o !== k && n[o] === n[k])) n[k] += ' más claro';
  return n;
}
