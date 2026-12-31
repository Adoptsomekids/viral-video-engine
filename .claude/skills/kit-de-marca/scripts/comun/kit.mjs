// kit.mjs: que campos tiene un kit de marca, con que valores arranca, como se escribe y que frases conviene frenar.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { decorar } from './paleta.mjs';

export const plano = (t) => String(t ?? '').normalize('NFD').replace(/[^\x20-\x7e]/g, ''); // la consola de Windows rompe las tildes
export const busca = (t) => plano(t).replace(/\*/g, '').toLowerCase();
export const queja = (e) => 'ERROR ' + String(e.message).split(/\n\s+at /)[0].replace(/^(Uncaught )?Error: /, ''); // sin el rastro de pila de Chrome

/* Una opcion mal escrita no puede pasar en silencio: el kit saldria sin el logo y nadie se entera. */
export const exigirOpciones = (op, validas) => { const mala = Object.keys(op).find((k) => !validas.includes(k)); if (mala !== undefined) throw new Error(`No existe la opcion --${mala}. Las que hay: ${validas.filter((k) => k !== 'carpeta').map((k) => '--' + k).join(' ')}.`); };

/* Lo que entiende el motor de mini-historias (sus scripts/marca.mjs y motor/decorados.js). */
export const LETRAS = { titulo: ['Caprasimo', 'Chango', 'Fraunces', 'Archivo'], globo: ['Grandstander', 'Bricolage', 'Archivo'], relato: ['Bricolage', 'Archivo', 'Grandstander'], mano: ['Gochi Hand'] };
export const DIBUJOS = ['rombos', 'lunares', 'rayas', 'ondas', 'ninguno'];
export const FRENTES = ['toldo', 'ventanal'];
export const CUERPOS = ['batea', 'cucurucho', 'vasito', 'pote', 'paleta', 'taza', 'medialuna', 'porcion', 'celular', 'bolsa', 'caja', 'moto', 'heladera', 'frasco', 'cuaderno', 'freezer', 'registradora', 'balanza', 'pizarra', 'espejo', 'tornillo', 'persona', 'libre', 'foto'];
export const VOCES = ['media', 'grave', 'aguda', 'nene', 'abuelo', 'abuela', 'galan', 'diva', 'ansiosa', 'seca'];
export const ROLES = { tinta: 'letra y contornos', papel: 'globos y placas', acento: 'la palabra que resalta', acento2: 'remates y títulos', fondo: 'portadas y cierres' };
export const NEUTROS = { tinta: '#3a1d14', papel: '#fff6e6', acento: '#d44a22', acento2: '#f2c14e', fondo: '#241a3a' };

/* Letra de titulo segun el rubro: un punto de partida, el logo manda. */
const TITULOS = [[/helad|neveria|paleter|raspados|kiosc|golosin|juguet|pelotero|cotillon|hamburg|panch/, 'Chango'], [/ferret|taller|mecan|gimnas|corralon|pintur|electric|repuest|bicicl|informat|celular|constru|carnicer|barber|tatuaj/, 'Archivo'], [/vino|flor|joyer|estetic|\bspa\b|estudio|inmob|peluq|librer|optic|decor|modista|boutique|ropa/, 'Fraunces']];

const DE_VOS = /argentin|uruguay|paraguay/; // en los demas paises el trato se pregunta
export function kitNeutro(nombre, rubro = '', pais = '') {
  const { decorado, guarda } = decorar(NEUTROS), titulo = (TITULOS.find(([r]) => r.test(busca(rubro))) || [, 'Caprasimo'])[1];
  return {
    version: 1, nombre, rubro, pais, lema: '', logo: '', colores: { ...NEUTROS },
    letras: { titulo, globo: 'Grandstander', relato: 'Bricolage', mano: 'Gochi Hand' },
    decorado, guarda: { dibujo: '', ...guarda }, frente: 'toldo',
    contacto: { pedidos: '', whatsapp: '', instagram: '', direccion: '' },
    voz: { trato: !pais || DE_VOS.test(busca(pais)) ? 'vos' : '', tono: [], decimos: [], no_decimos: [] },
    datos: [], locales: [], productos: [], series: [],
  };
}

/* Escribe el JSON para que se lea y se corrija a mano: lo corto en un renglon, lo largo en varios. */
const ORDEN = ['version', 'nombre', 'rubro', 'pais', 'lema', 'logo', 'colores', 'letras', 'decorado', 'guarda', 'frente', 'contacto', 'voz', 'datos', 'locales', 'productos', 'series', 'elenco'];
export function comoTexto(m) {
  const linea = (v) => (Array.isArray(v) ? (v.length ? `[${v.map(linea).join(', ')}]` : '[]') : v && typeof v === 'object' ? (Object.keys(v).length ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${linea(x)}`).join(', ')} }` : '{}') : JSON.stringify(v));
  const valor = (v, s) => {
    const l = linea(v);
    if (v === null || typeof v !== 'object' || l.length + s.length < (Array.isArray(v) || s.length < 4 ? 124 : 190)) return l;
    const s2 = s + '  ', items = Array.isArray(v) ? v.map((x) => s2 + valor(x, s2)) : Object.entries(v).map(([k, x]) => `${s2}${JSON.stringify(k)}: ${valor(x, s2)}`);
    return `${Array.isArray(v) ? '[' : '{'}\n${items.join(',\n')}\n${s}${Array.isArray(v) ? ']' : '}'}`;
  };
  return `{\n${[...ORDEN.filter((k) => k in m), ...Object.keys(m).filter((k) => !ORDEN.includes(k))].map((k) => `  ${JSON.stringify(k)}: ${valor(m[k], '  ')}`).join(',\n')}\n}\n`;
}
export function leerCrudo(archivo) {
  let m; try { m = JSON.parse(readFileSync(archivo, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { throw new Error(`El kit ${archivo} tiene un error de escritura: ${e.message}`); }
  if (!m || typeof m !== 'object' || Array.isArray(m)) throw new Error(`El kit ${archivo} tiene que empezar con una llave, como el ejemplo de references/formato.md.`);
  return m;
}
/* Lo tipico al escribirlo a mano: una frase suelta donde va una lista. Devuelve los campos mal escritos, con como van. */
const FORMA = { 'va entre comillas': 'nombre rubro pais lema logo frente voz.trato', 'va entre llaves, con sus claves': 'colores letras decorado guarda contacto voz elenco', 'es una lista, entre corchetes': 'datos locales productos series voz.tono voz.decimos voz.no_decimos' };
export function formaMal(m) {
  const es = (v) => (typeof v === 'string' ? 0 : Array.isArray(v) ? 2 : typeof v === 'object' ? 1 : -1);
  return Object.entries(FORMA).flatMap(([como, campos], i) => campos.split(' ').filter((c) => { const v = c.split('.').reduce((o, k) => o?.[k], m); return v !== undefined && v !== null && es(v) !== i; }).map((c) => `${c} ${como}`));
}

/* Reemplaza en marca.md lo que esta entre <!-- nombre: inicio --> y <!-- nombre: fin -->. El resto es de la persona y no se toca. */
export function bloqueMd(archivo, nombre, texto) {
  if (!existsSync(archivo)) return false;
  const viejo = readFileSync(archivo, 'utf8'), r = new RegExp(`(<!-- ${nombre}: inicio -->)[\\s\\S]*?(<!-- ${nombre}: fin -->)`);
  if (!r.test(viejo)) return false;
  writeFileSync(archivo, viejo.replace(r, (_, a, b) => `${a}\n${texto}\n${b}`));
  return true;
}

/* ---------- frases ---------- */
/* Dichas tantas veces que ya no dicen nada. Se buscan sin tildes y en minusculas. La lista comentada esta en references/voz.md. */
export const QUEMADAS = [
  [/no es (solo|solamente|simplemente|un simple|una simple)\b/, 'no es solo un...'], [/(^|\b(es|son|somos|mucho) )mas que (un|una)\b/, 'mas que un...'], [/en un mundo (donde|en el que)/, 'en un mundo donde...'],
  [/cada \w+ (cuenta|tiene) una historia/, 'cada bocado cuenta una historia'], [/hech[oa]s? con (mucho )?(amor|pasion|carino|el corazon)/, 'hecho con amor'], [/el secreto (esta|es)\b/, 'el secreto esta en...'],
  [/porque a veces/, 'porque a veces...'], [/\by ahi (mismo )?entendi(o|mos)? que/, 'y ahi entendio que...'], [/(viaje|explosion|mundo|festival|fiesta) de (sabor|sensacion)/, 'un viaje de sabores'],
  [/momentos (que se derriten|unicos|inolvidables|especiales|magicos)/, 'momentos unicos'], [/descubri (la|el|un|una) (magia|mundo|verdadero)/, 'descubri la magia'], [/experiencia (unica|inolvidable|diferente|irrepetible)/, 'una experiencia unica'],
  [/pasion por/, 'pasion por...'], [/calidad y (servicio|precio|calidez|atencion|compromiso)/, 'calidad y servicio'], [/(sabor|color|aroma|precio)(es)?s? que (enamora|conquista|abraza)/, 'sabores que enamoran'],
  [/endulza (tu|tus)/, 'endulza tu dia'], [/tradicion que/, 'una tradicion que...'], [/(somos|como) (una|en) (gran )?familia\b(?! de)/, 'somos una familia'], [/tu lugar en el mundo/, 'tu lugar en el mundo'],
  [/el sabor de (lo nuestro|siempre|la infancia|casa)/, 'el sabor de siempre'], [/veni a (vivir|disfrutar)/, 'veni a vivir...'], [/dale like|seguinos y compart/, 'seguinos y dale like'], [/al (siguiente|proximo) nivel/, 'al siguiente nivel'],
  [/(atencion|servicio) personalizad/, 'atencion personalizada'], [/anos de (experiencia|trayectoria)/, 'anos de trayectoria'], [/soluciones integrales/, 'soluciones integrales'], [/todo lo que necesitas/, 'todo lo que necesitas'], [/no te lo pierdas/, 'no te lo pierdas'],
];
export const quemada = (t) => QUEMADAS.find(([r]) => r.test(busca(t)))?.[1] || null;

/* De que familia es el negocio: cambia que se puede prometer. */
export const familia = (rubro) => {
  const r = busca(rubro);
  if (/helad|neveria|paleter|raspados|panader|confiter|paster|pizz|resto|restaur|\bbar\b|cafe|rotiser|fiambr|carnicer|verdul|fruter|dietet|\bpan\b|casa de te\b|almacen|kiosc|cervec|vino|chocolat|sandw|hamburg|empanad|parrill|comida|cocina|catering|mercado|poller|pescader|granja|pasta|taquer|\btacos?\b|arep|pupus|tortill|tamal|cevich|chifa|\bfonda|\bjugos?\b|jugueria|batidos|salten|abarrot|colmado|pulper|charcuter/.test(r)) return 'comida';
  if (/farmac|medic|odonto|dent|kinesi|nutri|psico|clinic|consultorio|optic|veterin|estetic|\bspa\b|gimnas|yoga|masaj|cosmet|peluq|barber/.test(r)) return 'salud';
  return 'otro';
};

/* Lo que no se puede escribir sin respaldo. aval: un dato confirmado del kit que contenga eso lo habilita. papel: ademas, su fuente tiene que nombrar el documento.
   El por que esta en references/afirmaciones.md. */
const AFIRMACIONES = [
  { que: 'suena a promesa de salud', r: /\bcura(n|tiv\w*)?\b|medicinal|terapeutic|antiestres|(baja|calma|saca) (el|tu) (estres|ansiedad)|saludable|nutritiv|\bsan[oa]s?\b|detox|adelgaza|defensas|\bhacen? bien\b(?! (el|la|los|las|lo)\b)|\brelaja(n|ntes?)?\b|digestiv|probiotic|\bbuen\w* para (la|el|tu) (salud|panza|digestion|corazon|piel)|aportan? (vitamina|proteina|fibra|energia)/, solo: 'comida', nivel: 'MAL', hace: 'En comida no va nunca, ni en redes. Sacala y conta la escena.' },
  { que: 'promete salud o un resultado', r: /\bcura(n|tiv\w*)?\b|medicinal|terapeutic|garantiza|sin dolor|resultados? (seguro|inmediato)|adelgaza|rejuvenece|elimina/, solo: 'salud', nivel: 'OJO', hace: 'Sacala, o que la revise quien firma como profesional.' },
  { que: 'dice sin TACC', r: /sin tacc|sin gluten|celiac|libre de gluten/, solo: 'comida', nivel: 'MAL', aval: /tacc|gluten|celiac/, papel: /certific|registro|analisis|rotulo|etiqueta|anmat|rnpa|constancia|aprobacion|sello/, hace: 'Es un dato de salud: hasta ver la aprobacion de ese producto como libre de gluten, afuera. La palabra del dueno no alcanza. Cuando la veas, nombrala en fuente.' },
  { que: 'dice vegano o vegetariano', r: /vegan|vegetarian/, solo: 'comida', nivel: 'OJO', aval: /vegan|vegetarian/, hace: 'Pregunta como lo acreditan antes de escribirlo.' },
  { que: 'dice artesanal o casero', r: /artesan|caser[oa]/, nivel: 'OJO', aval: /artesan|caser|elabor|fabric|amas|cocina|a mano|hech[oa]s? (aca|en el local)/, hace: 'Va solo si lo confirma quien lo hace. Mejor, mostrar como se hace.' },
  { que: 'dice sin azucar, natural o parecido', r: /sin (azucar|conservante|aditivo|quimico|colorante|lactosa)|\blight\b|\bnatural(es)?\b|organic|100 ?%|\bpur[oa]\b/, solo: 'comida', nivel: 'OJO', aval: /azucar|conservante|aditivo|colorante|lactosa|light|natural|organic|100|pur[oa]/, hace: 'Necesita respaldo: receta, etiqueta o proveedor.' },
  { que: 'nombra tabaco, vapeadores o apuestas', r: /cigarr|tabaco|\bvape|vaporizador|apuestas? (online|en linea|deportiv)|casino|quiniela|loteria|ruleta|tragamoneda/, nivel: 'MAL', hace: 'No se pueden publicitar: sacalo del kit aunque lo vendan.' },
  { que: 'nombra una bebida alcoholica', r: /\bvinos\b|vinoteca|\bvino (tinto|blanco|rosado|espumante|de la casa)|cerveza|\bbirra|fernet|\bgin\b|champagne|aperitivo|vermu/, nivel: 'OJO', hace: 'Si se muestra en un video, lleva "Beber con moderacion" y "Prohibida su venta a menores de 18 anos".' },
  { que: 'usa un superlativo', r: /\b(el|la|los|las|lo) (mejor|mejores|mas ric\w+|mas barat\w+|unic\w+)\b|numero (uno|1)\b|\bn(ro)?\.? ?1\b|lider(es)?\b|insuperable|inigualable/, nivel: 'OJO', hace: 'No se puede probar. Cambialo por un hecho: que se acaba, a que hora, quien vuelve siempre.' },
  { que: 'tiene un precio o una promo', r: /\$ ?\d|\d+ ?(pesos|luca|% ?(off|de descuento|dto))|\b[2-4]x[1-3]\b/, nivel: 'OJO', hace: 'Vence. Se pide para cada video y no se guarda en el kit.' },
];
/* confirmados = los datos del kit que alguien ya confirmo, con su fuente */
export const afirmaciones = (texto, rubro, confirmados = []) => AFIRMACIONES.filter((a) => (!a.solo || a.solo === familia(rubro)) && a.r.test(busca(texto)) && !(a.aval && confirmados.some((c) => a.aval.test(busca(c.dato)) && (!a.papel || a.papel.test(busca(c.fuente))))));
