// leer.mjs: de lo que muestra el globo a lo que se dice en voz alta. "$1.500" -> "mil quinientos pesos", "24/12" -> "veinticuatro de diciembre".
// El orden importa: primero la plata, despues fechas y telefonos, y al final los numeros que quedaron sueltos.
const HASTA29 = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(' ');
const DECENAS = { 3: 'treinta', 4: 'cuarenta', 5: 'cincuenta', 6: 'sesenta', 7: 'setenta', 8: 'ochenta', 9: 'noventa' }, CIENTOS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
const ORDEN = ['', 'primer', 'segund', 'tercer', 'cuart', 'quint', 'sext', 'séptim', 'octav', 'noven', 'décim'];

export function numero(n) {
  if (n < 30) return HASTA29[n];
  if (n < 100) return DECENAS[Math.floor(n / 10)] + (n % 10 ? ' y ' + HASTA29[n % 10] : '');
  if (n === 100) return 'cien';
  if (n < 1000) return CIENTOS[Math.floor(n / 100)] + (n % 100 ? ' ' + numero(n % 100) : '');
  const corto = (x) => numero(x).replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un');
  if (n < 1e6) { const m = Math.floor(n / 1000); return (m === 1 ? 'mil' : corto(m) + ' mil') + (n % 1000 ? ' ' + numero(n % 1000) : ''); }
  const m = Math.floor(n / 1e6); return (m === 1 ? 'un millón' : corto(m) + ' millones') + (n % 1e6 ? ' ' + numero(n % 1e6) : '');
}
/* "1.500" y "1,500" son miles; "1,5" y "12.50" llevan decimales; "1.500,50", las dos cosas */
const N = '\\d{1,3}(?:[.,]\\d{3})+(?:[.,]\\d{1,2})?(?!\\d)|\\d+(?:[.,]\\d{1,2})?(?!\\d)';
const partir = (s) => { const m = /^(\d{1,3}(?:[.,]\d{3})+)(?:[.,](\d{1,2}))?$/.exec(s); if (m) return [Number(m[1].replace(/\D/g, '')), m[2] || '']; const [a, b] = s.split(/[.,]/); return [Number(a), b || '']; };
const decir = (s) => { const [a, b] = partir(s); return numero(a) + (b ? ' coma ' + (b[0] === '0' ? 'cero ' : '') + numero(Number(b)) : ''); };
const antes = (t) => t.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un'), enElla = (t) => t.replace(/uno$/, 'una').replace(/(c|n)ientos\b/g, '$1ientas'); // delante de un sustantivo: "un kilo", "doscientas porciones"
/* "una noche", "doscientas porciones", "un problema": el genero sale de la palabra que sigue */
const ELLAS = new Set('vez veces noche noches clase clases tarde tardes flor flores mujer mujeres llave llaves calle calles nuez nueces serie series torre torres base bases imagen imágenes orden órdenes piel pieles red redes carne carnes leche leches sal miel gente crepe crepes'.split(' '));
const ELLOS = new Set('día días problema problemas tema temas programa programas sistema sistemas idioma idiomas mapa mapas planeta planetas clima climas poema poemas drama dramas sofá sofás papá papás gorila gorilas pijama pijamas agua'.split(' '));
const deElla = (p) => { const x = p.toLowerCase(); return ELLAS.has(x) || /(?:ci[óo]n|si[óo]n|ciones|siones|dad|dades|tad|tades|tud|tudes|umbres?)$/.test(x) || (/as?$/.test(x) && !ELLOS.has(x)); };
const NO_CUENTA = /^(?:a|y|e|o|u|de|más|menos|por|en|al|del|son|es|para|cada|hasta|contra|con|sin|ya|era|está|va|da|queda|falta|que|no|si|sí|pero|off|a las)$/i; // despues de estas, el numero va solo: "uno por persona"
const cuantos = (n, p) => (deElla(p) ? enElla(n) : antes(n));

const MEDIDAS = { kg: 'kilo', kgs: 'kilo', kilo: 'kilo', kilos: 'kilo', km: 'kilómetro', kms: 'kilómetro', cm: 'centímetro', cms: 'centímetro', mm: 'milímetro', m: 'metro', mt: 'metro', mts: 'metro', ml: 'mililitro', cc: 'cece', cl: 'centilitro', lt: 'litro', lts: 'litro', l: 'litro', litro: 'litro', litros: 'litro', g: 'gramo', gr: 'gramo', grs: 'gramo', oz: 'onza', lb: 'libra', lbs: 'libra', min: 'minuto', mins: 'minuto', seg: 'segundo', hs: 'hora', h: 'hora', hrs: 'hora', hr: 'hora', pz: 'pieza', pza: 'pieza', pzas: 'pieza' };
const UNIDADES = Object.keys(MEDIDAS).sort((a, b) => b.length - a.length).join('|'), plural = (u) => (u === 'cece' ? u : u + 's');
const LETRAS = { b: 'be', c: 'ce', d: 'de', f: 'efe', g: 'ge', h: 'hache', j: 'jota', k: 'ka', l: 'ele', m: 'eme', n: 'ene', ñ: 'eñe', p: 'pe', q: 'cu', r: 'erre', s: 'ese', t: 'te', v: 've', w: 'doble ve', x: 'equis', y: 'i griega', z: 'zeta', a: 'a', e: 'e', i: 'i', o: 'o', u: 'u' };
/* abreviaturas con punto o barra, y despues las que se usan tambien peladas */
const CORTAS = { 'sr.': 'señor', 'sra.': 'señora', 'srta.': 'señorita', 'dr.': 'doctor', 'dra.': 'doctora', 'av.': 'avenida', 'avda.': 'avenida', 'n.º': 'número', 'nº': 'número', 'n°': 'número', 'nro.': 'número', 'núm.': 'número', 'num.': 'número', 'tel.': 'teléfono', 'cel.': 'celular', 'etc.': 'etcétera', 'uds.': 'ustedes', 'ud.': 'usted', 'aprox.': 'aproximadamente', 'esq.': 'esquina', 'depto.': 'departamento', 'of.': 'oficina', 'cd.': 'ciudad', 'jr.': 'jirón', 'psje.': 'pasaje', 'cll.': 'calle', 'cra.': 'carrera', 'kra.': 'carrera', 'p/': 'para', 'c/': 'con', 's/': 'sin', 'e/': 'entre', 'c/u': 'cada uno', 's/n': 'sin número' };
const PELADAS = { dto: 'descuento', dcto: 'descuento', dscto: 'descuento', dsct: 'descuento', desc: 'descuento', descto: 'descuento', cra: 'carrera', wsp: 'WhatsApp', wpp: 'WhatsApp', ig: 'Instagram', fb: 'Facebook' };
const DIAS = { lun: 'lunes', mar: 'martes', mié: 'miércoles', mie: 'miércoles', jue: 'jueves', vie: 'viernes', sáb: 'sábado', sab: 'sábado', dom: 'domingo' }, DIA = '[Ll]un|[Mm]ar|[Mm]i[ée]|[Jj]ue|[Vv]ie|[Ss][áa]b|[Dd]om', dia = (x) => DIAS[x.toLowerCase()];
const MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const SIGNOS = { us$: 'dólares', u$s: 'dólares', usd: 'dólares', r$: 'reales', c$: 'córdobas', 's/': 'soles', 'b/': 'balboas', gs: 'guaraníes', '₲': 'guaraníes', '₡': 'colones', '€': 'euros', '£': 'libras', mxn: 'pesos', ars: 'pesos', cop: 'pesos', clp: 'pesos', uyu: 'pesos', dop: 'pesos', cup: 'pesos', eur: 'euros', pen: 'soles' };
const CODIGOS = 'MXN|ARS|COP|CLP|UYU|DOP|CUP|USD|EUR|PEN', PALABRAS = 'soles|pesos|d[óo]lares|euros|quetzales|lempiras|c[óo]rdobas|colones|bolivianos|bol[íi]vares|balboas|guaran[íi]es|reales|libras';

/* las horas van en femenino: "a las veintiuna". "9 pm" se dice "nueve de la noche" */
const hora = (h) => numero(+h).replace(/uno$/, 'una'), minutos = (m) => (m === '00' ? '' : ` ${m[0] === '0' ? 'y ' : ''}${numero(+m)}`);
const parteDelDia = (h, x) => { const n = (+h % 12) + (/p/i.test(x) ? 12 : 0); return n === 0 || n > 19 ? ' de la noche' : n < 5 ? ' de la madrugada' : n < 12 ? ' de la mañana' : n === 12 ? ' del mediodía' : ' de la tarde'; };
/* 24/12 es el veinticuatro de diciembre; 12/24, tambien. 10/10 es diez de diez */
const fecha = (x, a, b, anio) => { const d = +b <= 12 ? +a : +b, m = +b <= 12 ? +b : +a; if (+a === +b && !anio) return `${numero(+a)} de ${numero(+b)}`; if (!d || d > 31 || !m || m > 12) return x; return `${d === 1 ? 'primero' : numero(d)} de ${MESES[m - 1]}${anio ? ` de ${numero(+anio < 100 ? 2000 + +anio : +anio)}` : ''}`; };
/* un telefono se lee como esta escrito: los grupos de tres enteros y los de cuatro, de a dos cifras. Dos anios ("2019-2024") no son un telefono */
const telefono = (x) => {
  const g = x.trim().replace(/^\+/, '').split(/[\s-]+/); if (g.every((p) => p.length === 1) || (g.length === 2 && g.every((p) => /^(?:19|20)\d\d$/.test(p)))) return x;
  if (g.length === 1 && x.trim()[0] === '+') { const c = /^1\d{10}$/.test(g[0]) ? 1 : /^5[09]/.test(g[0]) ? 3 : 2; g.splice(0, 1, g[0].slice(0, c), g[0].slice(c)); } // el codigo del pais va aparte
  const grupos = g.flatMap((p) => (p.length <= 3 ? [p] : p.length === 9 ? p.match(/\d{3}/g) : p.length % 2 ? [p.slice(0, 3), ...p.slice(3).match(/\d{2}/g)] : p.match(/\d{2}/g)));
  return ` ${grupos.map((p) => { const c = /^0*/.exec(p)[0].length; return [...Array(c).fill('cero'), ...(c < p.length ? [numero(+p)] : [])].join(' '); }).join(', ')} `;
};
const llano = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/* donde la moneda tiene otro signo, "$" son dolares */
const dePais = (p) => (/ecuador|salvador|panama|puerto rico|estados unidos|ee\.? ?uu|\busa\b|peru|costa rica|guatemala|honduras|nicaragua|paraguay|bolivia|venezuela|espana|brasil/.test(p) ? 'dólares' : 'pesos');

/* moneda: como se lee "$". Sin decirla, sale del pais del negocio. */
export function leer(texto, { moneda = '', pais = '' } = {}) {
  let t = ` ${String(texto).replace(/\*/g, '').replace(/\p{Extended_Pictographic}|[\u200d\ufe0f]/gu, ' ').replace(/\.\.\./g, '…')} `;
  const cambia = (r, f) => { t = t.replace(r, f); }, P = llano(pais), M = llano(moneda), es = (p, m) => p.test(P) || m.test(M);

  /* lo que se confunde con otra cosa: paginas, Buenos Aires (que no son bolivianos), direcciones, 10k, 5G */
  cambia(/\bhttps?:\/\/|\bwww\./gi, ''); cambia(/(?<!\p{L})Bs\.?\s?As(?:\.|(?!\p{L}))/gu, 'Buenos Aires'); cambia(/(?<!\p{L})y\/o(?!\p{L})/giu, 'o'); cambia(/\s\/\s/g, ', '); cambia(/(?<=[\d€$₡₲])\s?\/\s?(?=\p{L})/gu, ' por '); cambia(/(?<!\p{L})(?:Pza|Plz|Pl)\.\s?(?=\p{Lu})/gu, 'plaza ');
  if (/espana/.test(P)) cambia(/(?<!\p{L})C\/\s?(?=\p{Lu})/gu, 'calle ');
  cambia(/(?<!\p{L})([BP])[º°]\s/gu, (_, x) => (x === 'B' ? 'barrio ' : 'paseo '));
  cambia(/#\s?(?=\d)|(?<!\p{L})N[oO]\.\s?(?=\d)/gu, 'número '); cambia(/(número \d+\p{L}?)\s?[-–]\s?(?=\d)/gu, '$1, ');
  cambia(/(?<![\d.,])(\d+(?:[.,]\d{1,2})?)\s?[kK](?!\p{L})/gu, (_, n) => String(Math.round(Number(n.replace(',', '.')) * 1000)));
  cambia(/(\d)M(?!\p{L})/gu, (_, d, i, s) => `${d} ${d === '1' && !/[\d.,]/.test(s[i - 1]) ? 'millón' : 'millones'}`); cambia(/(?<!\d)([2-6])G(?!\p{L})/gu, '$1 ge'); cambia(/km\/h/gi, 'kilómetros por hora');
  /* dias: "L-V", "Lun a Vie", "Sáb. 10 a 14" */
  cambia(/(?<!\p{L})L\s?[-–a]\s?([VSD])(?!\p{L})/gu, (_, d) => `lunes a ${{ V: 'viernes', S: 'sábado', D: 'domingo' }[d]}`);
  cambia(new RegExp(`(?<!\\p{L})(${DIA})\\.?\\s*([-–]|\\sa\\s|\\sy\\s|a(?=\\s)|y(?=\\s))\\s*(${DIA})(?!\\p{L})(?:\\.(?=\\s+[\\p{Ll}\\d]))?`, 'gu'), (x, a, c, b) => (/^mar$/.test(a) && b === a ? x : `${dia(a)} ${c.trim() === 'y' ? 'y' : 'a'} ${dia(b)}`));
  cambia(/(?<!\p{L})(Lu|Ma|Mi|Ju|Vi|S[áa])\.?\s?(?:-|–|\sa\s)\s?(Ma|Mi|Ju|Vi|S[áa]|Do)(?!\p{L})/gu, (_, a, b) => { const d = (x) => ({ lu: 'lunes', ma: 'martes', mi: 'miércoles', ju: 'jueves', vi: 'viernes', sa: 'sábado', do: 'domingo' })[llano(x)]; return `${d(a)} a ${d(b)}`; });
  cambia(/(?<!\p{L})(Lun|Mar|Mi[ée]|Jue|Vie|S[áa]b|Dom)\.?(?=\s*:|\s+(?:de\s+)?\d)/gu, (_, a) => dia(a));

  /* la plata va antes que las abreviaturas: "S/ 12" son soles, "s/ sal" es sin sal */
  const dolar = moneda || dePais(P), local = { ...SIGNOS, $u: 'pesos', bs: es(/venezuela/, /bolivar/) ? 'bolívares' : 'bolivianos', ...(es(/guatemala/, /quetzal/) ? { q: 'quetzales' } : {}), ...(es(/honduras/, /lempira/) ? { l: 'lempiras' } : {}), $: dolar };
  const uno = (m) => m.split(' ').map((x) => ({ soles: 'sol', reales: 'real', dólares: 'dólar', colones: 'colón', guaraníes: 'guaraní', bolívares: 'bolívar', quetzales: 'quetzal' })[x] || x.replace(/s$/, '')).join(' '), chica = (m) => (/sol|euro|bol[ií]var|col[oó]n/.test(m) ? 'céntimos' : 'centavos'), va = (x, m) => (/libra/.test(m) ? enElla(numero(x)) : antes(numero(x)));
  const plata = (n, mil, m) => { // "8.50" son ocho soles con cincuenta, y "0.50", cincuenta centimos
    if (mil) return `${antes(decir(n))}${mil} ${/mill/i.test(mil) ? 'de ' : ''}${m}`;
    const [a, b] = partir(n), c = Number(b.padEnd(2, '0')), sueltos = `${va(c, '')} ${c === 1 ? uno(chica(m)) : chica(m)}`;
    return !a && c ? sueltos : `${va(a, m)}${a >= 1e6 && a % 1e6 === 0 ? ' de' : ''} ${a === 1 ? uno(m) : m}${c ? ` con ${c < 10 ? sueltos : numero(c)}` : ''}`;
  };
  const signos = ['[Uu][Ss]\\$', 'U\\$[Ss]', 'u\\$s', 'R\\$', 'C\\$', '(?:RD|MX|AR|COL|CO|CLP?|UY)\\$', '\\$\\s?U(?!\\p{L})', /soles/.test(M) || /peru/.test(P) ? '[Ss]/\\.?' : 'S/\\.?', 'B/\\.?', 'Bs\\.?', 'Gs\\.?', '₲', '₡', '€', '£', ...(local.q ? ['Q\\.?'] : []), ...(local.l ? ['L\\.?'] : []), CODIGOS, '\\$'], pone = (n, g) => plata(n, '', local[g.toLowerCase().replace(/[.\s]/g, '')] || 'pesos');
  cambia(new RegExp(`(?:${signos.join('|')})\\s?\\d{1,3}(?:\\s\\d{3})+(?![\\d.,]|\\s\\d)|(?<![\\d.,])\\d{1,3}(?:\\s\\d{3})+(?=\\s?(?:[€₡₲]|(?:${PALABRAS})(?!\\p{L})))`, 'gu'), (x) => x.replace(/(?<=\d)\s(?=\d)/g, '.')); // "₡ 1 500"
  cambia(/(\d)[.,]\s?-(?!\d)/g, '$1'); cambia(new RegExp(`((?:${signos.join('|')})\\s?(?:${N}))\\s+(kg|lb|lt)(?!\\p{L})`, 'giu'), (_, p, u) => `${p} ${{ kg: 'el kilo', lb: 'la libra', lt: 'el litro' }[u.toLowerCase()]}`); // "$ 2.500.-", "$8.000 lb"
  cambia(new RegExp(`\\$\\s?(${N})\\s?(?:USD|US)(?!\\p{L})`, 'gu'), 'US$ $1'); cambia(new RegExp(`\\$?\\s?(${N})\\s?(${CODIGOS})(?!\\p{L})`, 'gu'), (_, n, c) => ` ${pone(n, c)}`);
  cambia(new RegExp(`(?<![\\p{L}\\d$])(${signos.join('|')})\\s?(${N})(\\s*(?:mil|millón|millones)(?!\\p{L}))?`, 'gu'), (_, g, n, mil) => (mil ? plata(n, mil, local[g.toLowerCase().replace(/[.\s]/g, '')] || 'pesos') : pone(n, g)));
  cambia(/(\d[xX×])\s?\$\s?(?=\d)/g, '$1 $$'); cambia(new RegExp(`(?<=\\d[xX×] )\\$(${N})`, 'g'), (_, n) => pone(n, '$')); // "2x$5000"
  cambia(new RegExp(`(${N})\\s?(€|₲|₡|£|\\$(?!\\s?\\d)|[BG]s\\.?(?!\\p{L}))`, 'gu'), (_, n, g) => pone(n, g)); cambia(new RegExp(`(${N})\\s?¢`, 'g'), (_, n) => `${antes(decir(n))} centavos`);
  cambia(new RegExp(`(${N})\\s+(${PALABRAS})(?!\\p{L})`, 'giu'), (x, n, m) => (partir(n)[1] ? plata(n, '', m.toLowerCase()) : x)); // "8.50 soles"
  cambia(/(?<!\p{L})(pesos|soles|dólares|euros|colones|quetzales|lempiras|córdobas|bolivianos|bolívares|guaraníes|balboas)((?: con \p{L}+(?: y \p{L}+)?)?)\s+\1(?!\p{L})/gu, '$1$2'); // "$150 pesos"

  /* "2x1", "3 x cinco mil pesos", "x6", "por hoy": esa x se dice "por" */
  cambia(new RegExp(`(?<![\\d.,])(\\d+)\\s?[xX×]\\s?(\\d+)(?![.,]?\\d)(?!\\s?(?:${UNIDADES})(?!\\p{L}))`, 'giu'), (_, a, b) => `${numero(+a)} por ${numero(+b)}`);
  cambia(/(?<=\d)\s?[xX×]\s?(?=\d)/g, ' por '); cambia(/(?<=\d)\s?[x×]\s?(?=\p{L})(?!x*l(?!\p{L}))/gu, ' por '); cambia(/(?<!\p{L})x(?=\s+[\p{L}\d]|\d)/gu, 'por ');
  /* abreviaturas */
  cambia(/(?<=[\s(¡¿"«,])(?:c\/u|s\/n|[pcse]\/|[a-zñáéíóú]{2,6}\.|n\.?[º°])(?=[\s\d\p{L}(]|$)/giu, (x) => (CORTAS[x.toLowerCase()] ? CORTAS[x.toLowerCase()] + ' ' : x));
  cambia(new RegExp(`(?<!\\p{L})(${Object.keys(PELADAS).join('|')})(?!\\p{L})(?:\\.(?=\\s*(?:\\p{Ll}|\\d|$)))?`, 'giu'), (_, x) => PELADAS[x.toLowerCase()]); cambia(/(\d)\s?MSI(?!\p{L})/gu, '$1 meses sin intereses');

  /* mitades y cuartos */
  const medida = (u) => MEDIDAS[u.toLowerCase()] || u;
  cambia(/(?<![\d/])(\d+)\s+1\/2\s*(\p{L}+)/gu, (x, n, u) => { const m = medida(u).replace(/s$/, ''); return NO_CUENTA.test(u) ? x : `${cuantos(numero(+n), m)} ${m}${+n === 1 ? '' : 's'} y medi${deElla(m) ? 'a' : 'o'}`; }); cambia(/(?<!\p{L})una?\s+(?=1\/[24])/giu, '');
  cambia(/(?<![\d/])1\/2\s*(\p{L}+)?/gu, (x, u, i, s) => (u ? `${!NO_CUENTA.test(u) && deElla(medida(u)) ? 'media' : 'medio'} ${medida(u)}` : 'medio ')); cambia(/(?<![\d/])([13])\/4(?!\d)\s*(\p{L}+)?/gu, (_, n, u) => `${n === '1' ? 'un cuarto' : 'tres cuartos'} ${u ? (NO_CUENTA.test(u) || !MEDIDAS[u.toLowerCase()] ? u : `de ${medida(u)}`) : ''}`);
  cambia(/(?<![\d/])([12])\/3\s+(?:de\s+)?(?=(?:taza|kilo|kg|litro|vaso|porci|pizza|docena|parte|cucharad)\p{L}*)/gu, (_, n) => (n === '1' ? 'un tercio de ' : 'dos tercios de '));

  /* horas. Con punto ("9.30") es una hora solo si lo dice lo que la rodea */
  cambia(/(\d{1,2}[:.]\d{2}|[ap]\.?\s?m\.?)\s?[-–—]\s?(?=\d{1,2}(?:[:.]\d{2}|\s?(?:[ap]\.?\s?)?m(?!\p{L})))/giu, '$1 a '); cambia(/(?<![\d-])(\d{1,2})\s?[-–—]\s?(\d{1,2})(?=\s?(?:horas|hrs?|hs?|[ap]\.?\s?m)(?!\p{L}))/giu, '$1 a $2'); // "9:00-18:00", "9-18 h"
  cambia(/(?<![\d.,:])12(?:(:00)\s?m|\s?m)(?!\p{L})\.?/giu, (x, dos, i, s) => (dos || /[ap]\.?\s?m/i.test(s) || /\d\s*a\s*$/.test(s.slice(0, i)) || (/m\.$/.test(x) && /peru|colombia|mexico|ecuador|venezuela|panama|costa rica|guatemala|salvador|honduras|nicaragua|bolivia/.test(P)) ? 'doce del mediodía' : x)); // "8 a 12 m." es hasta el mediodia
  cambia(/(?<![\d.,:])(1[0-2]|0?[1-9])(?:[:.]([0-5]\d))?\s?([ap])(?:\.\s?m(?!\p{L})\.?|m(?!\p{L}))/giu, (_, h, m, x) => hora(h) + minutos(m || '00') + parteDelDia(h, x)); cambia(/(?<!\d)(\d{1,2})\s?h\s?([0-5]\d)(?!\d)/g, (_, h, m) => `${hora(h)} hora${+h === 1 ? '' : 's'} ${numero(+m)}`);
  cambia(/(?<![\d.,:])([01]?\d|2[0-3])([:.])([0-5]\d)(?![\d:]|[.,]\d)(\s?(?:horas|hrs?|hs?)(?!\p{L}))?(?!\s?[%$€])/giu, (x, h, s, m, hs, i, todo) => {
    const va = todo.slice(0, i), sigue = todo.slice(i + x.length), hasta = /^\s*(?:a|y|hasta)\s+(?:las\s+)?\d{1,2}(?:[.:]\d\d)?/i.exec(sigue);
    if (s === '.' && !hs && !/\blas?\s+$/i.test(va) && !(hasta && (/^\s?(?:horas|hrs?|hs?)(?!\p{L})/iu.test(sigue.slice(hasta[0].length)) || (/[03]0|[14]5/.test(m) && /(?<!\p{L})(?:de|desde)\s+$/iu.test(va) && !new RegExp(`^\\s?(?:[$€%]|(?:${UNIDADES}|${PALABRAS})(?!\\p{L}))`, 'iu').test(sigue.slice(hasta[0].length)))))) return x;
    return hora(h) + (m !== '00' ? minutos(m) : hs ? (+h === 1 ? ' hora' : ' horas') : /(?<!\p{L})(?:las?|de|desde|a|hasta|y|o|entre)\s+$/iu.test(va) || /^\s*(?:en punto|(?:a|hasta)\s+(?:las\s+)?\d)/i.test(sigue) ? '' : ' en punto');
  });
  cambia(/(?<=(?<!\p{L})(?:de|desde)\s[^.,;!?]{1,30}\s(?:a|hasta)\s)(?:21|1)(?=\s*(?:$|[.,;!?)]|(?:y|o)\s))/gu, (x) => hora(x)); // "de 9 a 21"
  cambia(/(?<=(?<!\p{L})las\s)(\d{1,2})(?![\d:]|[.,]\d|\s?%)(\s?(?:hs|hrs?|h)(?!\p{L}))?/giu, (x, n, hs) => (+n < 25 ? hora(n) + (hs ? ' horas' : '') : x)); cambia(/(?<=(?<!\p{L})a la\s)1(?![\d:]|[.,]\d)/giu, 'una'); cambia(/(\d)\s?['′](?![\p{L}\d'])/gu, '$1 minutos');

  /* fechas, puntajes y telefonos */
  cambia(/\b24\/7\b/g, 'veinticuatro siete'); cambia(/(\d[.,]\d)\/(5|10)(?!\d)/g, '$1 de $2'); cambia(/(?<=(?:un|nota|puntaje|puntuaci[óo]n|calificaci[óo]n):?\s)(\d{1,2})\/(5|10)(?!\d)|(?<![\d.,/])(\d{1,2})\/(5|10)(?=\s+(?:estrellas|puntos|en google))/giu, (_, a, b, c, d) => `${a || c} de ${b || d}`);
  cambia(/(?<![\d.,/-])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?![\d/])/g, fecha); cambia(/(?<![\d.,/-])(\d{1,2})-(\d{1,2})-(\d{4})(?!\d)/g, fecha); cambia(new RegExp(`(?<![\\d.,])1(?=\\s+de\\s+(?:${MESES.join('|')}|setiembre))`, 'gi'), 'primero');
  cambia(/\((0?\d{1,4})\)\s?(?=\d{3,4}[\s-]?\d{3,4})/g, '$1 '); cambia(/(?<![\d.,:/$])\+?\d(?:[\s-]?\d){6,14}(?![.,:/]?\d)/g, telefono);
  /* lo que queda con guion es un rango; con mas, una suma */
  cambia(/(\d)\s?[-–—]\s?(?=\d)/g, '$1 a '); cambia(/(\d)\s?\+\s?(?=\d)|(\d)\+(?![\d\p{L}])/gu, (_, a, b) => `${a || b} más `); cambia(/(?<![\d\p{L}]|\p{L}\s)\+(?=\d+\s+\p{L})|(?<=\p{L}\s)\+(?=\d+\s+\p{L})/gu, 'más de '); cambia(/(?<=[\s(¡¿])-(?=\d)/g, 'menos ');
  cambia(/\bkm\.?\s(?=\d)/gi, 'kilómetro '); cambia(new RegExp(`(${N})\\s?%`, 'g'), (_, n) => `${decir(n)} por ciento `);

  /* "1er piso", "10mo", "15º", "35°" */
  cambia(/(?<![\d.,])(10|[1-9])\.?(º|°|ª|er[oa]?|r[oa]|d[oa]|t[oa]|m[oa]|v[oa]|n[oa])(?![\p{L}C]|\s?C(?!\p{L}))(?:\.(?=\s+\p{Ll}))?(?=(\s+\p{L}+)?)/gu, (x, n, f, p) => { const ella = /ª|a$/.test(f), corta = !ella && /^[13]$/.test(n) && (f === 'er' || (/^\s+\p{Ll}{2}/u.test(p || '') && !NO_CUENTA.test(p.trim()))); return f === '°' && !p ? x : ORDEN[+n] + (ella ? 'a' : corta ? '' : 'o'); });
  cambia(/(\d)\s?[°º]\s?C(?!\p{L})/gu, '$1 grados '); cambia(/(\d{2,})[ºª°](?=\s+(\p{L}+))/gu, (x, n, p) => (NO_CUENTA.test(p) ? `${n} grados` : n)); cambia(/(\d)\s?[°º]/g, '$1 grados ');
  /* medidas */
  cambia(/(\d)\s?m[2²](?![\p{L}\d])/gu, '$1 metros cuadrados'); cambia(/(?<!\p{L})m[2²](?![\p{L}\d])/gu, 'metro cuadrado'); cambia(/(\d)\s?m[3³](?![\p{L}\d])/gu, '$1 metros cúbicos');
  cambia(new RegExp(`(${N})\\s?(${UNIDADES})(?!\\p{L})`, 'giu'), (_, n, m) => { const u = MEDIDAS[m.toLowerCase()], [a, b] = partir(n), solo = a === 1 && !b; return `${cuantos(decir(n), u)} ${solo ? u : plural(u)}`; });
  cambia(/((?:los|las|unos|unas|varios|varias|muchos|muchas|pocos|tantos|cu[áa]ntos|más)\s+)?(?<!\p{L})(kg|km|lb)(?!\p{L})/giu, (_, son, m) => (son || '') + MEDIDAS[m.toLowerCase()] + (son ? 's' : '')); cambia(/(?<=(?<!\p{L})por\s+)h(?!\p{L})/gu, 'hora'); cambia(/por ciento\s+(?=descuento)/g, 'por ciento de ');

  /* los numeros que quedaron, y las letras pegadas: "talle 2XL", "hoja A4" */
  cambia(/(?<=\d)(?=\p{L})|(?<=\p{L})(?=\d)/gu, ' ');
  cambia(new RegExp(`(${N})(\\s+)(\\p{L}+)?`, 'gu'), (_, n, e, p) => { const v = decir(n); return (p && !NO_CUENTA.test(p) ? cuantos(v, p) : v) + e + (p || ''); }); cambia(new RegExp(N, 'g'), (n) => decir(n));
  /* signos, siglas, gritos y risas */
  cambia(/(?<=\p{L})\.(?=\p{Ll}{2})/gu, ' punto '); cambia(/&/g, ' y '); cambia(/\s\+\s?/g, ' más '); cambia(/@/g, ' arroba '); cambia(/#/g, ' '); cambia(/=/g, ' igual '); cambia(/[_|~^<>{}[\]\\]/g, ' '); cambia(/(\p{L})\/(\p{L})/gu, '$1 o $2');
  cambia(/(?<!\p{L})(DNI|IA|OK|ok)(?!\p{L})/gu, (x) => ({ DNI: 'de ene i', IA: 'i a' })[x] || 'okéi');
  cambia(/(?<!\p{L})[BCDFGHJKLMNPQRSTVWXYZÑ]{2,4}(?!\p{L})/gu, (x) => (/(.)\1\1|^(?:SH+|M+|BR+|GR+|PS+T?|ZZ+|JJ+|HM+|PF+|TS+)$/.test(x) ? x : [...x.toLowerCase()].map((c) => LETRAS[c]).join(' '))); // DNI, TV
  cambia(/(?<!\p{L})(\p{Lu}{2,})(?!\p{L})/gu, (x) => x.toLowerCase()); // un grito en mayusculas no se deletrea
  cambia(/(\p{L})\1{2,}/gu, (x, c) => (/[aeiouáéíóú]/i.test(c) ? c + c : c.repeat(3))); for (const r of ['ja', 'je', 'ji']) cambia(new RegExp(`(?<!\\p{L})${r}(?:${r})+j?(?!\\p{L})`, 'giu'), r === 'ja' ? 'ja, ja, ja' : `${r}, ${r}`);
  return t.replace(/\s*…\s*/g, '... ').replace(/\s+([,.;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
}
