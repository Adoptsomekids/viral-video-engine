// registro.mjs: lee y guarda plan/ideas.json, busca ideas parecidas y marca lo que conviene mirar antes de producir.
import { existsSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { busca, cerca, corto, guardar, leerJson } from './basico.mjs';
import { iso, leerFecha } from './fechas.mjs';

export const ESTADOS = ['propuesta', 'usada', 'descartada'], PUBLICOS = ['clientes', 'duenos'];
/* con que se hace cada pieza y cuantos dias antes de publicarla conviene hacerla. Los dias son oficio, no una medicion */
export const SKILLS = { 'mini-historias': 3, 'editar-clips': 4, 'video-con-ia': 7, 'a mano': 1 };
/* de mini-historias: lo que dura cada plantilla, y sus topes de palabras (segundos, habladas, en pantalla) */
export const PLANTILLAS = { vitrina: 35, objeto: 21, duenos: 29, fotos: 27, base: 30 };
const TOPES = [[0, 0, 0], [15, 18, 33], [20, 25, 42], [30, 38, 60], [45, 58, 90], [60, 80, 120]];
export const topes = (s) => { const k = Math.max(1, TOPES.findIndex(([t]) => t >= Math.min(s, 60))), [a, b] = [TOPES[k - 1], TOPES[k]], p = (Math.min(s, 60) - a[0]) / (b[0] - a[0]); return [1, 2].map((i) => Math.floor(a[i] + (b[i] - a[i]) * p)); };
export const LINEAS = ['Qué quiere el personaje', 'Qué se lo impide', 'Qué pierde', 'Qué cambia', 'Última imagen'];
export const NUMEROS = ['vistas', 'tres', 'final', 'reenvios', 'guardados', 'comentarios', 'seguidores', 'mensajes', 'pedidos'];
export const TEXTOS = ['primera', 'descripcion', 'pedido', 'hashtags', 'estado'];
const CAMPOS = ['n', 'estado', 'para', 'titulo', 'premisa', 'personaje', 'remate', 'mecanismo', 'dato', 'fuente', 'confirmado', 'formato', 'dura', 'producto', 'skill', 'plantilla', 'gancho', 'lineas', 'pista', 'tomas', 'falta', 'fecha', 'hora', 'textos', 'serie', 'capitulo', 'numeros', 'resultado', 'motivo', 'anotada'];

export const publico = (t) => { const x = busca(t); return /^duen/.test(x) ? 'duenos' : /^client/.test(x) ? 'clientes' : null; };
export const nombrePublico = (p) => (p === 'duenos' ? 'dueños' : 'clientes');

/* Acepta la carpeta, el ideas.json o el .md del plan: los tres llevan al mismo registro. */
export function abrir(donde = 'plan', { exigir = false } = {}) {
  const r = resolve(donde), carpeta = /\.(md|json)$/i.test(r) ? dirname(r) : r, archivo = /\.json$/i.test(r) ? r : join(carpeta, 'ideas.json');
  if (!existsSync(archivo)) { if (exigir) throw new Error(`No hay ideas anotadas en ${cerca(archivo)}. Se anotan con ideas.mjs anotar.`); return { archivo, carpeta, ideas: [] }; }
  const j = leerJson(archivo), ideas = Array.isArray(j) ? j : j?.ideas;
  if (!Array.isArray(ideas)) throw new Error(`${cerca(archivo)} no tiene la lista "ideas". Si lo tocaste a mano, volve a la forma { "ideas": [ ... ] }.`);
  /* si lo tocaron a mano: lo que se puede completar solo se completa, y lo demas se dice con el numero de la idea */
  const vistos = new Set(); for (const x of ideas) {
    if (!x || typeof x !== 'object') throw new Error(`En ${cerca(archivo)} hay algo que no es una idea: cada una va entre llaves.`);
    x.n = Number(x.n ?? Math.max(0, ...vistos, ...ideas.map((i) => +i?.n || 0)) + 1); x.estado ??= 'propuesta'; const { error } = revisar(acomodar(x));
    if (!Number.isInteger(x.n)) error.push('"n" es un numero entero'); if (error.length) throw new Error(`En ${cerca(archivo)}, la idea ${x.n} "${corto(x.titulo || 'sin titulo', 40)}": ${error.join('; ')}. Corregilo ahi y volve a correr.`);
    if (vistos.has(x.n)) throw new Error(`En ${basename(archivo)} hay dos ideas con el numero ${x.n}: cambiale el numero a una.`); vistos.add(x.n);
  }
  return { archivo, carpeta, ideas };
}
/* los numeros como los muestra cada red: 2.310, 2,310, "2,3 mil", 2.3K, 1,2 M o 61% */
const DE_CIEN = ['tres', 'final']; /* porcentajes; los demas son cantidades */
function numero(v, k) {
  const [, n, u] = /^(\d+(?:[.,]\d+)*)\s*(k|mil|m|mill\w*|%)?$/i.exec(String(v).trim()) || []; if (!n) return v; const por = !u || u === '%' ? 1 : /^(k|mil)$/i.test(u) ? 1e3 : 1e6;
  return por === 1 && !DE_CIEN.includes(k) && /^\d{1,3}([.,]\d{3})+$/.test(n) ? +n.replace(/[.,]/g, '') : +(n.replace(',', '.') * por).toFixed(2);
}
/* "dueños" da duenos y 2027-2-5 da 2027-02-05: las fechas se comparan como texto */
export const acomodar = (x) => {
  x.para = publico(x.para) || x.para; if (x.fecha) try { x.fecha = iso(leerFecha(x.fecha, 'fecha')); } catch { /* lo dice revisar */ }
  if (x.numeros) x.numeros = Object.fromEntries(Object.entries(x.numeros).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => [k, typeof v === 'string' ? numero(v, k) : v])); return x;
};
/* Volver a anotar el archivo corregido no puede duplicar todo. Sin "n", es la misma si coinciden dos de tres: titulo, premisa y fecha. Lo que ya se publico otro dia es otra pieza, aunque se llame igual (la promo de siempre) */
export function yaEsta(x, ideas) {
  const igual = (i, c) => busca(i[c]) === busca(x[c]), l = ideas.filter((i) => i.para === x.para && ['titulo', 'premisa', 'fecha'].filter((c) => igual(i, c)).length > 1 && !(i.estado === 'usada' && x.fecha && i.fecha && !igual(i, 'fecha')) && !(x.capitulo && i.capitulo && !igual(i, 'capitulo')));
  return l.find((i) => igual(i, 'fecha')) || l[0];
}
export const salvar = (reg) => guardar(reg.archivo, JSON.stringify({ version: 1, ideas: reg.ideas }, null, 2) + '\n');
export const buscarIdea = (reg, n) => { const x = reg.ideas.find((i) => i.n === +n); if (!x) throw new Error(`No hay una idea ${n}. ${reg.ideas.length ? `Van de la ${reg.ideas[0].n} a la ${reg.ideas.at(-1).n}: miralas con ideas.mjs usadas --todas.` : 'El registro esta vacio.'}`); return x; };

/* ---------- parecidas: palabras en comun, contando tambien temas que se dicen de muchas maneras ---------- */
const VACIAS = new Set('a al algo alguien alla ante antes aqui asi aun aunque cada como con contra cual cuando de del desde donde dos el ella ellas ellos en entre era es esa ese eso esta estan estar este esto fue ha hace hacen hacia han hasta hay la las le les lo los mas me mi mientras muy ni no nos o otra otro para pero por porque pues que quien se sea ser si sin sobre solo son su sus tal tan te tiene tienen todo todos tres tu un una uno unos va van vez ya yo'.split(' '));
const COMUNES = /^(helad|gust|clent|local|negoc|perso|barri|video|sempr|quer|entr|gent|(don|nad|hac|dic|pid|sal|ven|kil)$)/; // ya como raiz: pesan poco porque estan en casi todas
const TEMAS = {
  probar: /\bprueb|\bprob(ar|o|aron|ando)\b|cucharit|degusta/, decidir: /decid|elegir|\belig|indecis|no sabe (que|cual)|tarda en pedir/, cierre: /\bcerr(ar|ando|ado|amos)|\bcierr|persiana|ultima hora|por cerrar/,
  calor: /\bcalor|\b(3[4-9]|4\d) grados|derrit|derret|\bsol\b/, invierno: /\bfrio|invierno|temporada baja|no entra nadie|local vacio/, reparto: /deliver|repart|\bmoto\b|\benvio|cadete/,
  cola: /\bcola\b|\bfila\b|\bturno/, familia: /famili|herman|abuel|\bhij[oa]|\bmadre|\bpadre|\bmama\b/, grupo: /whatsapp|\bgrupo|\baudio/, igual: /de siempre|siempre (pide|lo mismo|el mismo|igual)|(pide|lleva) (siempre )?(lo|el) mismo/,
  juicio: /juicio|fiscal|veredicto|acusad|culpable/, cuentas: /cuaderno|planilla|no cierra|anota(r|do|n)\b/, ultimo: /se (termin|acab|agot)|\bultim[oa]|no queda|queda (uno|poco)/, regla: /prohib|cartel/,
};
/* "ponerse" y "pone", "prueba" y "probar", "cierre" y "cerrar" tienen que dar lo mismo */
const saca = (p, r) => { const q = p.replace(r, ''); return q.length > 2 ? q : p; };
const raiz = (p) => { let q = p.replace(/([aei]r)(se|me|te|l[aeo]s?|nos)$/, '$1').replace(/ue/g, 'o').replace(/ie/g, 'e'); q = q.length > 5 ? q.slice(0, 5) : saca(q, /[aei]r$/); return saca(q, /([ae]s|[aeo]n|[aeos])$/); };
/* una palabra que ya nombra un tema cuenta como tema y no dos veces */
export function huella(t) {
  const x = busca(t), temas = Object.entries(TEMAS), s = new Set(temas.filter(([, r]) => r.test(x)).map(([k]) => '#' + k));
  for (const p of x.match(/[a-z0-9]+/g) || []) if (p.length > 2 && !VACIAS.has(p) && !temas.some(([, r]) => r.test(p))) s.add(raiz(p)); return s;
}
/* el nombre de quien siempre aparece (Marta, del mostrador) pesa poco: que este en dos ideas no las hace la misma */
const nombres = (...l) => new Set(l.flatMap((x) => String(x.personaje || '').match(/(?<!\p{L})\p{Lu}\p{L}+/gu) || []).map((p) => raiz(busca(p))));
/* cuanto de la mas corta esta en la otra, de 0 a 1. Con una sola palabra en comun no alcanza, salvo que sea un tema y la acompanie otra, o la acompanien dos comunes. */
function comparten(a, b, flojas = new Set(), minimo = 1) {
  const propia = (p) => !COMUNES.test(p) && !flojas.has(p), suma = (l) => [...l].reduce((s, p) => s + (p[0] === '#' ? 1.4 : propia(p) ? 1 : 0.2), 0);
  const A = huella(a), B = huella(b), c = [...A].filter((p) => B.has(p)), propias = c.filter(propia).length;
  const conTema = c.length > 1 && c.some((p) => p[0] === '#');
  if (propias < minimo || (c.length < 3 && !conTema && propias < Math.min(2, [...A].filter(propia).length, [...B].filter(propia).length))) return 0;
  return suma(c) / Math.max(1, Math.min(suma(A), suma(B)));
}
export function parecidas(x, ideas) {
  const sale = [];
  for (const i of ideas) {
    if (i === x || (x.n && i.n === x.n) || (x.para && i.para && publico(x.para) !== publico(i.para))) continue;
    const gente = nombres(x, i), p = comparten(`${x.titulo || ''} ${x.premisa || ''}`, `${i.titulo} ${i.premisa}`, gente), r = Math.max(comparten(x.remate, i.remate), x.remate ? 0 : comparten(x.premisa, i.remate, gente, 2) * 0.8), quien = comparten(x.personaje, i.personaje) >= 0.6, serie = x.serie && busca(x.serie) === busca(i.serie);
    const en = []; if (p >= 0.42 || (p >= 0.3 && quien)) en.push('la premisa'); if (r >= 0.5) en.push('el remate'); if (!serie && comparten(x.dato || x.premisa, i.dato, gente) >= 0.75) en.push('el dato'); if (quien && !serie && (en.length || (x.mecanismo && busca(x.mecanismo) === busca(i.mecanismo)))) en.push('el personaje');
    if (en.length) sale.push({ idea: i, en, serie, puntos: p + r + (quien ? 0.3 : 0) });
  }
  return sale.sort((a, b) => b.puntos - a.puntos);
}
/* dos datos que dicen lo mismo, uno con una palabra mas que el otro */
export const mismoDato = (a, b) => comparten(a, b) >= 0.6;
/* una serie repite a proposito su frase de cierre: ahi el aviso es otro */
export const quehacer = (p) => (p.serie ? 'Es de la misma serie: si es la frase de cierre, esta bien; si es el chiste, cambialo.' : 'Cambia el conflicto, el lugar o quien gana, o sacala.');
export const avisoParecida = ({ idea: i, en }) => `repite ${en.join(' y ').replace(/ y (?=.* y )/, ', ')} de la ${i.n}, "${i.titulo}" (${i.estado}${i.fecha ? ' ' + i.fecha : ''}${i.estado === 'descartada' && i.motivo ? `: ${i.motivo}` : ''}).`;

/* ---------- lo que hay que mirar en una idea. error: no se puede guardar. mal: corregir. ojo: decidir ---------- */
const GASTADAS = [[/no es (solo|solamente|simplemente|un simple)\b/, 'no es solo un...'], [/hech[oa]s? con (mucho )?(amor|pasion|carino)/, 'hecho con amor'], [/(viaje|explosion|mundo|fiesta) de sabor/, 'explosion de sabor'], [/momentos (unicos|inolvidables|especiales|magicos)/, 'momentos unicos'], [/experiencia (unica|inolvidable)/, 'experiencia unica'], [/calidad y (servicio|precio|calidez)/, 'calidad y servicio'], [/no te lo (pierdas|podes perder)/, 'no te lo pierdas'], [/endulza (tu|tus)/, 'endulza tu dia'], [/te esperamos/, 'te esperamos'], [/dale like|seguinos y/, 'seguinos y...'], [/que esperas para/, 'que esperas para...'], [/feliz (dia|finde|semana)/, 'feliz dia'], [/\bdescubri\b/, 'descubri...'], [/sabor(es)? (de siempre|que enamora)/, 'el sabor de siempre'], [/para toda la familia/, 'para toda la familia'], [/(cada|un) \w+ (cuenta|tiene) una historia/, 'cada bocha cuenta una historia'], [/soluciones? integral|al siguiente nivel|optimiza(r|cion|mos)?\b|potencia(r|mos)? tu negocio/, 'palabras de folleto']];
const AFIRMA = [
  ['MAL', /\bcura(n|tiv\w*)?\b|medicinal|terapeutic|saludable|nutritiv|adelgaza|\brelaja(n|nte)?\b|antiestres|bueno para la salud/, 'suena a promesa de salud. Sacalo'],
  ['MAL', /garantiza|vas a (vender|facturar|ganar) (mas|el doble|un \d)|duplica(r|mos)? (tus|las) ventas|aumenta(r|mos)? (tus|las) ventas/, 'promete resultados. Conta el problema, no el resultado'],
  ['OJO', /sin tacc|sin gluten|celiac/, 'dice sin TACC: va solo si el local muestra la aprobacion de ese producto como libre de gluten. La palabra del dueno no alcanza'],
  ['OJO', /vegan|vegetarian|sin azucar|\blight\b|sin lactosa|organic/, 'dice vegano, sin azucar o parecido: va solo con el rotulo, el analisis o la acreditacion de ese producto'],
  ['OJO', /artesanal|caser[oa]|natural(es)?\b|sin conservantes/, 'dice artesanal, casero, natural o parecido: va solo si el dueno lo confirma'],
  ['OJO', /\$ ?\d|\d+ ?% (de descuento|off)|\b[2-4]x[1-3]\b/, 'tiene precio o promo: confirmala con el dueno y pone hasta cuando vale'],
  ['OJO', /\d ?%(?! ?(de descuento|off))|\d de cada \d|\b(la mayoria|la mitad|miles|cientos) de (los |las )?(duen|local|comerci|helader|negoci|client)/, 'trae una cifra: que salga del dato confirmado, o que sea una cuenta que cualquiera pueda rehacer'],
  ['OJO', /\b(el|la|los|las) mejor(es)?\b|numero uno|\blider(es)?\b/, 'dice que son los mejores, y eso no se puede probar. Cambialo por un hecho'],
  ['MAL', /\bcigarr|\btabaco|\bvap(e|ea|ear|eo|er|ers|eador\w*)\b|\bcasinos?\b|quiniel|tragamoneda|casas? de apuestas|apuestas? (en linea|online|deportiv\w+)|juegos? de azar/, 'nombra tabaco, vapeadores, apuestas o juegos de azar, y no se pueden publicitar. Sacalo'],
  ['OJO', /\bcervezas?\b|\bbirras?\b|\bfernet|\bvermu|\bchamp(an|agne)|\bespumantes?\b|\bwhisky|\bvinos\b|\bvino (tinto|blanco|rosado|de la casa)\b|(copa|botella|vaso) de vino|\btragos\b|\bcocteles?\b/, 'aparece alcohol: lleva "Beber con moderacion" y "Prohibida su venta a menores de 18 anios", y nada que apunte a menores'],
  ['OJO', /medicament|\bremedios?\b|antibiotic|ibuprofeno|paracetamol/, 'nombra medicamentos: los de venta bajo receta no se anuncian, y por los de venta libre la farmacia consulta antes'],
  ['OJO', /\bsorte(o|os|ar|amos)\b/, 'es un sorteo: que consulten las reglas antes de anunciarlo'],
];
const ENVASADO = /envasad|\bgondola|\bsellos? negros?\b|\bcon sellos\b|\balfajor|\bgolosina|\bgaseosa|\bchupetin|\bsnacks?\b/;
const DE_DUENOS = /\bmargen|comision|rentabilidad|facturacion|costos?\b|\bmerma|punto de equilibrio|capital de trabajo/, DE_CLIENTES = /que gusto|cual (es tu|pedis)|\bprobal[oa]|pasa(te)? por el local|pedilo por|\bveni a\b|etiqueta a/;
const PEDIDOS = /\b(segui(nos|me)|comenta|conta(nos|me)|comparti|manda(le|selo)?|reenvia|etiqueta|guarda(lo|telo)?|pedi(lo)?|escribi(nos|me)|veni|pasa|entra|toca|deci(nos|me)|vota)\b/g;

export function revisar(x, marca) {
  const error = [], mal = [], ojo = [], viva = x.estado === 'propuesta', t = x.textos || {}, dicho = [x.titulo, x.premisa, t.primera, t.descripcion, t.pedido, t.estado].filter(Boolean).join(' . '), b = busca(dicho);
  for (const c of ['titulo', 'premisa']) if (!String(x[c] || '').trim()) error.push(`le falta "${c}"`);
  if (!PUBLICOS.includes(x.para)) error.push('le falta "para": clientes o duenos');
  if (!ESTADOS.includes(x.estado)) error.push(`"estado" es ${ESTADOS.join(', ')}`);
  if (x.fecha) try { leerFecha(x.fecha, 'fecha'); } catch (e) { error.push(e.message); }
  if (x.hora && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(x.hora)) error.push(`la hora "${x.hora}" va asi: 19:30`);
  if (x.skill && !SKILLS[x.skill]) error.push(`"skill" es ${Object.keys(SKILLS).join(', ')}`);
  if (x.plantilla && !PLANTILLAS[x.plantilla]) error.push(`"plantilla" es ${Object.keys(PLANTILLAS).join(', ')}`);
  if (x.dura !== undefined && !(x.dura > 0)) error.push('"dura" es un numero de segundos, sin comillas');
  for (const c of ['lineas', 'tomas', 'falta']) if (x[c] !== undefined && !Array.isArray(x[c])) error.push(`"${c}" es una lista: ["...", "..."]`);
  if (Array.isArray(x.lineas) && x.lineas.length && x.lineas.length !== 5) error.push(`"lineas" son cinco (${LINEAS.join(', ').toLowerCase()}) y hay ${x.lineas.length}`);
  for (const [k, v] of Object.entries(x.numeros || {})) {
    if (!NUMEROS.includes(k)) error.push(`en "numeros" no conozco "${k}". Van: ${NUMEROS.join(', ')}`);
    else if (DE_CIEN.includes(k) ? !(v >= 0 && v <= 100) : !(Number.isInteger(v) && v >= 0)) error.push(`"${k}" es ${DE_CIEN.includes(k) ? 'un porcentaje, de 0 a 100' : 'una cantidad: "2310", "2.310" o "2,3 mil"'}, y vino "${v}"`);
  }
  for (const k of Object.keys(x)) if (!CAMPOS.includes(k)) ojo.push(`no conozco el campo "${k}": queda guardado pero no lo usa nadie`);
  for (const k of Object.keys(t)) if (!TEXTOS.includes(k)) ojo.push(`en "textos" no conozco "${k}". Van: ${TEXTOS.join(', ')}`);
  if (error.length || !viva) return { error, mal, ojo };
  if (!x.dato && !x.falta?.length) mal.push('no tiene un dato real del negocio: asi sirve para cualquier local. Pone "dato" y "fuente", o en "falta" que hay que preguntar');
  if (x.dato && !x.fuente) ojo.push('el dato no dice de donde salio: agrega "fuente"');
  if (x.dura > 60) mal.push(`dura ${x.dura} segundos: hasta 60 entra en todas las redes`);
  const tags = [].concat(t.hashtags || []).join(' ').match(/#?[\p{L}\d_]+/gu) || []; if (tags.length > 5) mal.push(`lleva ${tags.length} hashtags: van hasta 5, que es el tope de Instagram`);
  for (const [nivel, r, que] of AFIRMA) if (r.test(b)) (nivel === 'MAL' ? mal : ojo).push(que);
  const muestra = busca([dicho, x.dato, x.producto, x.personaje, ...(x.tomas || [])].join(' . ')); /* si ya esta preguntado en "falta", no se insiste */
  if (ENVASADO.test(muestra) && !/sin sellos/.test(muestra) && !/sello/.test(busca((x.falta || []).join(' ')))) ojo.push(`nombra algo que suele venir envasado: si lo que se ve viene cerrado, pregunta si lleva sellos negros. Si los lleva, se ven todos y no va ${/mini|ia$/.test(x.skill) ? 'dibujado ni como personaje' : 'con dibujos, personajes ni mascotas'}, ni con regalos (ley 27.642, en cuidados.md)`);
  const g = GASTADAS.filter(([r]) => r.test(b)).map((z) => z[1]); if (g.length) ojo.push(`usa frases gastadas (${g.join('; ')}): cambialas por algo que se diga en ese mostrador`);
  for (const f of marca?.voz?.no_decimos || []) if (f && b.includes(busca(f))) ojo.push(`usa "${f}", y el kit de marca dice que no lo dicen`);
  if (x.titulo.length > 45) ojo.push(`el titulo tiene ${x.titulo.length} letras: en pantalla y en la portada se lee bien con menos de 45`);
  if (String(t.primera || '').length > 70) ojo.push(`la primera linea tiene ${t.primera.length} letras: lo importante tiene que entrar antes del "mas". Proba con menos de 70`);
  const pide = new Set(busca(t.pedido).match(PEDIDOS) || []); if (pide.size > 1) ojo.push(`hace ${pide.size} pedidos juntos (${[...pide].join(', ')}): deja uno solo`);
  if (x.para === 'clientes' && DE_DUENOS.test(b)) ojo.push('habla de margenes, costos o comisiones: eso es para duenos, no para el que compra');
  if (x.para === 'duenos' && DE_CLIENTES.test(b)) ojo.push('le habla al que compra: un dueno no se siente nombrado');
  if (x.para === 'duenos' && /historias|clips/.test(x.skill) && !x.producto && !x.serie) ojo.push('no dice que se ve de lo que vendes ni cuando: agrega "producto"');
  return { error, mal, ojo };
}

/* Con que plantilla de mini-historias empezar, si la idea no lo dice */
export const plantillaDe = (x) => x.plantilla || (x.para === 'duenos' ? 'duenos' : /objeto|se queja/.test(busca(x.formato)) ? 'objeto' : /\bfotos?\b/.test(busca(x.formato)) ? 'fotos' : /sketch|mostrador|vitrina|novela|juicio|consenso/.test(busca(x.formato)) ? 'vitrina' : 'base');
export const textoCompleto = (t = {}) => [t.primera, t.descripcion, t.pedido, [].concat(t.hashtags || []).join(' ').split(/[\s,]+/).filter(Boolean).map((h) => (h[0] === '#' ? h : '#' + h)).join(' ')].map((p) => String(p || '').trim()).filter(Boolean).join('\n\n');
/* un dato que falta se deja a la vista en el texto: "Abrimos hasta las ___" */
export const BLANCO = /_{2,}|\[[^\]\n]+\]/;
const enBlanco = (x) => BLANCO.test([textoCompleto(x.textos), x.textos?.estado].join(' '));
/* sin esto no se puede producir */
export const trabas = (x) => [!x.dato && !x.falta?.length && 'un dato real que la haga de este negocio', !x.skill && 'decidir con qué se hace', x.skill === 'mini-historias' && x.lineas?.length !== 5 && 'las cinco líneas del relato', /clips|ia$/.test(x.skill) && !x.tomas?.length && 'la lista de tomas'].filter(Boolean);
export const faltantes = (x) => [...(x.falta || []), x.dato && !x.confirmado && `confirmar con el negocio: "${corto(x.dato, 90)}"`, ...trabas(x), !x.textos?.primera && 'el texto para publicar', enBlanco(x) && 'completar lo que quedó en blanco en el texto'].filter(Boolean);
/* Lo ponen mini-historias y editar-clips en la ultima pantalla. Sale del kit de marca o de --contacto; si falta, se avisa una sola vez por plan */
export const CONTACTO = 'cómo encontrarlos, para la última pantalla: por dónde se pide, Instagram o dirección';
export const sinContacto = (marca, dicho, ideas) => !dicho && !Object.values(marca?.contacto || {}).some(Boolean) && ideas.some((x) => /historias|clips/.test(x.skill) && x.estado !== 'usada');
/* lo de video-con-ia se genera: no va a la lista de lo que se filma */
export const seFilma = (x) => x.estado !== 'usada' && x.tomas?.length > 0 && x.skill !== 'video-con-ia';
/* la marca que calendario.mjs deja en el plan con sus opciones, para poder rehacerlo */
export const INICIO = /<!-- calendario: inicio (.*?)-->/;
