// fechas.mjs: cuentas de calendario y las fechas argentinas de fechas.json, cada una con su estado.
// Todo va en UTC: el resultado no depende de la hora ni del huso de la PC.
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { busca, cerca, leerJson } from './basico.mjs';

export const DATOS = leerJson(join(dirname(fileURLToPath(import.meta.url)), '../fechas.json'));
export const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIA = 864e5;

export const fecha = (a, m, d) => new Date(Date.UTC(a, m - 1, d));
export const iso = (f) => f.toISOString().slice(0, 10);
export const mas = (f, n) => new Date(+f + n * DIA);
export const entre = (a, b) => Math.round((b - a) / DIA);
export const dm = (f) => `${f.getUTCDate()}/${f.getUTCMonth() + 1}`;
export const corta = (f) => `${DIAS[f.getUTCDay()]} ${dm(f)}`;
export const tramo = (x) => (+x.desde === +x.hasta ? corta(x.desde) : `${corta(x.desde)} al ${corta(x.hasta)}`);
export function leerFecha(t, que) {
  if (t === undefined || t === true || t === '') throw new Error(`Falta ${que}: va anio-mes-dia, por ejemplo 2027-02-28.`);
  const m = /^(\d{4})-(\d\d?)-(\d\d?)$/.exec(String(t ?? '').trim()), f = m && fecha(+m[1], +m[2], +m[3]);
  if (!f || f.getUTCMonth() + 1 !== +m[2] || f.getUTCDate() !== +m[3]) throw new Error(`${que}: "${t}" no es una fecha que exista. Va anio-mes-dia, por ejemplo 2027-02-28.`);
  return f;
}

/* Domingo de Pascua, calendario gregoriano (cuenta de Meeus, Jones y Butcher). De aca salen Carnaval y Semana Santa. */
export function pascua(a) {
  const e = Math.floor, g = a % 19, c = e(a / 100), d = a % 100, h = (19 * g + c - e(c / 4) - e((c - e((c + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (c % 4) + 2 * e(d / 4) - h - (d % 4)) % 7, m = e((g + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return fecha(a, e(n / 31), (n % 31) + 1);
}
export const domingo = (a, mes, n) => { const p = fecha(a, mes, 1); return mas(p, ((7 - p.getUTCDay()) % 7) + 7 * (n - 1)); };
/* Ley 27.399, art. 6: martes y miercoles van al lunes anterior; jueves y viernes, al siguiente. Si cae sabado o domingo no hay regla fija: devuelve null. */
export const trasladar = (f) => { const n = { 1: 0, 2: -1, 3: -2, 4: 4, 5: 3 }[f.getUTCDay()]; return n === undefined ? null : mas(f, n); };

const mesDia = (a, t) => fecha(a, ...t.split('-').map(Number));
const rango = (a, t) => { const [d, h = d] = t.split('/'); return { desde: mesDia(a, d), hasta: mesDia(a, h) }; };

/* Lo que sale solo de la regla, sin mirar lo publicado. Lo usa tambien --probar. */
export function porRegla(x, a) {
  const r = x.regla, dura = (d) => ({ desde: d, hasta: mas(d, (r.dura || 1) - 1) });
  if (!r) return [];
  if (r.dia) return [{ ...dura(mesDia(a, r.dia)), estado: 'confirmado', como: 'es la misma fecha todos los años' }];
  if (r.domingo) return [{ ...dura(domingo(a, r.mes, r.domingo)), estado: 'calculado', como: r.dice }];
  if (r.pascua !== undefined) return [{ ...dura(mas(pascua(a), r.pascua)), estado: 'calculado', como: r.dice }];
  if (r.cadaMes) return MESES.map((_, m) => fecha(a, m + 1, r.cadaMes)).filter((f) => f.getUTCDate() === r.cadaMes).map((f) => ({ ...dura(f), estado: 'confirmado', como: `el ${r.cadaMes} de cada mes` }));
  const f = mesDia(a, r.traslada), t = trasladar(f);
  return [t ? { ...dura(t), estado: 'calculado', como: `del ${dm(f)}, corrido según la ley` } : { ...dura(f), estado: 'a confirmar', como: 'cae en fin de semana', nota: 'Cae en fin de semana: puede quedar ahí o pasar al viernes o al lunes. Lo decide la Jefatura de Gabinete.' }];
}

/* fechas.json es de Argentina: en otro pais valen solo las de fechas-propias.json. */
export const soloPropias = () => { DATOS.fechas.length = 0; };

/* Todas las fechas de un anio. Las que dependen de un anuncio que no salio vuelven con desde: null. */
export function fechasDe(a, propias = []) {
  const sale = [];
  for (const x of DATOS.fechas) {
    const mias = propias.filter((p) => p.id === x.id && String(p.fecha).startsWith(String(a))), pub = x.anios?.[a], base = { ...x, fuente: DATOS.fuentes[x.fuente] };
    if (mias.length) for (const p of mias) sale.push({ ...base, ...rangoPropio(p, a), estado: 'confirmado', nota: p.nota || '', fuente: [p.fuente || 'fechas-propias.json', ''] });
    else if (pub) {
      const lista = Array.isArray(pub) ? pub : [pub], publicada = /feriado|laborable/.test(x.tipo) && DATOS.listas[a] ? DATOS.fuentes[DATOS.listas[a]] : base.fuente;
      for (const p of lista) sale.push(typeof p === 'string' ? { ...base, nota: x.suele && /provincia|publicados/.test(x.nota || '') ? '' : x.nota, ...rango(a, p), estado: 'confirmado', fuente: publicada } : { ...base, ...rango(a, p.fecha), estado: p.estado || 'confirmado', nota: p.nota ?? x.nota, fuente: publicada });
    } else if (x.regla) for (const r of porRegla(x, a)) sale.push({ ...base, ...r, nota: r.nota || x.nota });
    else if (x.suele) sale.push({ ...base, desde: null, hasta: null, meses: x.suele, anio: a, estado: 'a confirmar' });
  }
  for (const p of propias) if (!p.id && (SIN_ANIO.test(p.fecha) || p.fecha.startsWith(String(a)))) sale.push({ id: 'propia', tipo: 'venta', propia: true, ...p, ...rangoPropio(p, a), estado: 'confirmado', fuente: [p.fuente || 'fecha del negocio', ''] });
  return sale;
}
const SIN_ANIO = /^\d\d-/;
/* sin anio, un tramo como 12-28/01-05 termina en el anio que sigue, y un 29 de febrero vale el 28 si ese anio no lo tiene */
const rangoPropio = (p, a) => { const que = `fechas-propias.json, "${p.nombre || p.id}"`, leer = (t, a) => leerFecha(SIN_ANIO.test(t) ? `${a}-${t === '02-29' && a % 4 ? '02-28' : t}` : t, que), [t, u = t] = p.fecha.split('/'), desde = leer(t, a); let hasta = leer(u, a); if (hasta < desde && SIN_ANIO.test(u)) hasta = leer(u, a + 1); return { desde, hasta }; };

export function leerPropias(carpeta) {
  const f = join(carpeta, 'fechas-propias.json'), mal = (t) => { throw new Error(`${cerca(f)}: ${t}`); }; if (!existsSync(f)) return [];
  const l = leerJson(f); if (!Array.isArray(l)) mal('tiene que ser una lista: [ { "fecha": "2027-02-19", "nombre": "Cumple el local" } ]');
  return l.map((p) => {
    if (!p?.fecha || !(p.nombre || p.id)) mal('a cada fecha le hacen falta "fecha" y "nombre".');
    if (p.id && !DATOS.fechas.some((x) => x.id === p.id)) mal(`no conozco el id "${p.id}". El id va solo para completar una fecha que ya esta en la lista y lo muestra el plan; si es una fecha tuya, sacalo y pone "nombre".`);
    const partes = String(p.fecha).split('/').map((t) => /^(?:(\d{4})-)?(\d\d?)-(\d\d?)$/.exec(t.trim())); /* un 19/2 parece un tramo: se avisa, porque una fecha que falta no la nota nadie */
    if (partes.length > 2 || partes.some((m) => !m || +m[2] > 12 || (p.id && !m[1]))) mal(`no entiendo la fecha "${p.fecha}" de "${p.nombre || p.id}". Va anio-mes-dia ("2027-02-19")${p.id ? '' : ', mes-dia si se repite todos los anios ("02-19")'}, y con una barra si dura varios dias ("2027-03-13/2027-03-14").`);
    const q = { ...p, fecha: partes.map((m) => [m[1], m[2].padStart(2, '0'), m[3].padStart(2, '0')].filter(Boolean).join('-')).join('/') }, r = rangoPropio(q, +(partes[0][1] || 2028)); /* 2028 es bisiesto: vale un 02-29 */
    if (r.hasta < r.desde) mal(`"${p.nombre || p.id}" termina antes de empezar (${p.fecha}): dala vuelta.`);
    return q;
  });
}

/* El rubro escrito como lo diga la persona: "heladería artesanal" da heladeria. null si no esta en la lista. */
export const rubroDe = (t) => (t ? Object.entries(DATOS.rubros).find(([k, r]) => k === busca(t) || new RegExp(r).test(busca(t)))?.[0] || null : null);

/* Las que tocan el periodo, ordenadas. pendientes: las que todavia no tienen dia. */
export function fechasEntre(desde, hasta, { rubro = null, propias = [] } = {}) {
  const todas = []; for (let a = desde.getUTCFullYear() - 1; a <= hasta.getUTCFullYear(); a++) todas.push(...fechasDe(a, propias)); /* desde el anio anterior, por lo que empieza en diciembre y sigue en enero */
  const van = todas.filter((x) => !x.rubros || x.rubros.includes(rubro));
  const pendientes = van.filter((x, k) => !x.desde && fecha(x.anio, x.meses[0], 1) <= hasta && mas(fecha(x.anio, x.meses[1] + 1, 1), -1) >= desde && !van.slice(0, k).some((y) => y.id === x.id && !y.desde && y.anio >= desde.getUTCFullYear())); /* una sola vez, aunque el periodo cruce el anio */
  return { fechas: van.filter((x) => x.desde && x.desde <= hasta && x.hasta >= desde).sort((p, q) => p.desde - q.desde || (p.tipo > q.tipo ? 1 : -1)), pendientes };
}

/* Tres dias o mas sin trabajo seguidos, contando sabado y domingo. */
export function finesLargos(desde, hasta, propias) {
  const libre = new Map(); for (const x of fechasEntre(mas(desde, -5), mas(hasta, 5), { propias }).fechas) if (/feriado|laborable/.test(x.tipo) && x.estado !== 'a confirmar') for (let f = x.desde; f <= x.hasta; f = mas(f, 1)) libre.set(+f, x.tipo);
  const sale = []; let ini = null;
  for (let f = mas(desde, -5); f <= mas(hasta, 6); f = mas(f, 1)) {
    const si = libre.has(+f) || f.getUTCDay() % 6 === 0;
    if (si) ini ??= f; else if (ini) { const fin = mas(f, -1); if (entre(ini, fin) >= 2 && ini <= hasta && fin >= desde) sale.push({ desde: ini, hasta: fin, dias: entre(ini, fin) + 1, optativo: [...libre].some(([d, t]) => t === 'no laborable' && d >= +ini && d <= +fin) }); ini = null; }
  }
  return sale;
}
