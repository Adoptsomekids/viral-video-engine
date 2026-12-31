// reglas.mjs: lo que suele salir mal en una toma generada, buscado en el plan antes de gastar un credito.
import { EN_HEIC, corto, cuanto, num, palabras, slug, varios } from './ayudas.mjs';
import { paraElCuadro, paraElVideo } from './pedido.mjs';
import { TIPOS, conIA, enHeic, habla, imagen, limites, lista } from './tomas.mjs';

/* Palabras que aparecen de verdad: "no signs" o "without any text or logos" es pedir que no esten, y no cuenta. */
export function aparece(texto, re) {
  const r = new Set();
  for (const f of String(texto || '').split(/(?<=[.;!?])\s+|\n/)) for (const m of f.matchAll(new RegExp(re.source, 'gi'))) {
    const antes = f.slice(0, m.index), n = [...antes.matchAll(/\b(?:no|not|never|without|free of|sin|blank|unmarked)\b/gi)].pop(), medio = n && antes.slice(n.index + n[0].length);
    if (n && palabras(medio) <= 7 && !/\b(?:\w+ing|with|reads?|says?|that|but|while|then|on|in|at|under|con|dice|que)\b/i.test(medio)) continue; r.add(m[0].toLowerCase().trim());
  }
  return [...r];
}
const citar = (l) => l.slice(0, 4).map((x) => `"${x}"`).join(', ');

const ESCRITO = /\b(?:signs?(?! of\b)|signage|numbers?(?! of\b)|lettering|letters?|texts?|words?|captions?|titles?|subtitles?|logos?|logotypes?|brand(?:ing|ed)?(?![ -]new)|labels?|price ?tags?|prices?|menus?|chalkboards?|blackboards?|posters?|banners?|billboards?|neon signs?|writing|written|handwritten|phone numbers?|address|qr|url|website|receipts?|newspapers?|cartel(?:es)?|letreros?|pizarras?|precios?)\b|\$\s?\d|\bARS\b|\bUSD\b/;
const ARRIESGADO = [
  [/\b(?:bit(?:es?|ing|ten)|chew\w*|lick\w*|eat(?:s|ing)?|tast(?:es?|ing)|sip(?:s|ping)?|drinking|drinks? (?:from|the|a|his|her|it|some|up)|swallow\w*|muerde\w*|morder|mordisco|lamer?|lamiendo|comiendo|mastica\w*)\b/, 'morder, lamer o tomar', 'la comida no cambia o la boca se deforma. Corta justo antes y segui despues en otra toma, o filmalo'],
  [/\b(?:pour(?:s|ing|ed)?|serves|serving(?! (?:of|size))|scooping|scoops? (?:up|out|some|the|ice|gelato|into)|fill(?:s|ing)? (?:the|a|up)\b(?! (?:(?:whole|entire|full|upper|lower) )?(?:frame|screen|shot|image|picture|background))|slic(?:es|ing)|cut(?:s|ting)? (?:the|a|into|through)|spread(?:s|ing)? (?:the|some)|sirve\w*|servir|vierte\w*|verter|corta(?:r|ndo)? (?:el|la|un|una))\b/, 'servir, volcar o cortar', 'lo que cae cambia de cantidad y se atraviesa. Mostra el antes y el despues en dos tomas, o filmalo'],
  [/\b(?:banknotes?|(?:dollar|peso) bills?|cash(?! register)|coins?|count(?:s|ing)? (?:the |his |her )?(?:money|bills|change)|money|credit cards?|billetes?|monedas?|contando (?:la )?plata)\b/, 'billetes, monedas o tarjetas', 'salen con numeros y caras inventadas, y los dedos se funden. Filmalo'],
  [/\b(?:hand(?:s|ing) (?:over|him|her|them|it to|(?:the|a|an) [\w ]{2,30}? to)|(?:pass|giv)(?:es|ing) (?:him|her|them|it to|(?:the|a|an) [\w ]{2,30}? to)|exchang\w+|handshakes?|shak(?:es|ing) hands|high[- ]fives?|(?:le|se lo|se la) (?:pasa|entrega|da)|de mano en mano)\b/, 'pasar algo de una mano a otra', 'las manos se pegan o el objeto salta. Corta entre el que da y el que recibe, o filmalo'],
  [/\b(?:unwrap\w*|open(?:s|ing) (?:the|a|his|her) (?:package|box|wrapper|bag|jar|bottle|can|tub|lid)|typ(?:es|ing) (?:on|a|the)|tying|juggl\w*|kneads?|kneading|abre (?:el|la) (?:paquete|caja|pote|bolsa|frasco|lata)|desenvuelve\w*|amasa\w*)\b/, 'abrir, atar, amasar o escribir', 'son varias acciones finas seguidas y se rompen. Mostra el resultado, o filmalo'],
];
const MANOS = /\b(?:hands?(?!-| in (?:his|her|its|their|the) pockets?)|fingers?|palms?|thumbs?|manos?|dedos?)\b/;
const VENTA = /\b(?:ice[- ]?creams?|gelatos?|(?<!pine |traffic )cones?|sundaes?|popsicles?|milkshakes?|pizzas?|(?:ham)?burgers?|sandwich(?:es)?|empanadas?|croissants?|medialunas?|breads?|loa(?:f|ves)|cakes?|cookies?|pastr(?:y|ies)|chocolates?(?![- ](?:brown|colou?red))|coffees?(?! tables?)|lattes?|espressos?|beers?|wines?(?![- ](?:red|colou?red))|steaks?|pastas?|bouquets?|dulce de leche|alfajor(?:es)?|products?|merchandise|packaging)\b/;
const LOCAL = /\b(?:our (?:place|bakery|counter|kitchen|nursery|salon|gym)|(?:the |this )?real (?:place|bakery)|store ?fronts?|shop ?fronts?|(?:(?!(?:no|not|never|without|any|or|and)\b)[a-z]+[- ])?(?:barber)?(?:shop|store)(?:s|'s)?(?: (?:window|facade|interior|counter)s?)?|ice[- ]cream parlou?rs?|baker(?:y|ies)|pizzerias?|restaurants?|caf(?:e|é)s?|(?:cocktail|wine|juice) bars?|pubs?|butcher(?:'s|s')|(?:garden|plant) cent(?:er|re)s?|(?:plant |garden )?nurser(?:y|ies)|greenhouses?|pharmac(?:y|ies)|drugstores?|supermarkets?|kiosks?|(?:hair|beauty|nail) salons?|gyms?)\b/;
const REAL = /\b(?:owners?|our (?:customers?|clients?|staff|team|employees?)|real (?:person|people|customers?|clients?|owner|employee)|happy customers?|satisfied customers?|testimonials?|celebrit(?:y|ies)|famous|look-?alikes?|(?:el|la) dueñ[oa]|client[ea]s? reales?|famos[oa]s?)\b/;
const PERSONA = /\b(?:persons?|people|m[ae]n|wom[ae]n|he|she|his|her|faces?|smil(?:es?|ing)|persona|hombre|mujer|señora?)\b/;
const MENOR = /\b(?:child(?:ren)?|kids?|boys?|girls?|toddlers?|teen(?:s|age|aged|agers?)?|infants?|bab(?:y|ies)(?! (?:blue|pink|penguins?|animals?|birds?|bears?|elephants?|owls?|dragons?))|school(?:boy|girl)s?|niñ[oa]s?|nen[ea]s?|bebés?|adolescentes?)\b/;
const VACIAS = /\b(?:perfect(?:ly)?|delicious(?:ly)?|premium|amazing|beautiful(?:ly)?|stunning|breathtaking|epic|gorgeous|appetizing|mouth-?watering|high[- ]quality|masterpiece|award[- ]winning|(?:hyper|ultra)-?realistic|[48]k|best quality|trending|professional)\b/;
const ROPA = /\b(?:wear(?:s|ing)|dressed|puts? on|takes? off (?:his|her|the))\b/;
const LUZ = /\b(?:golden hour|sunset light|sunlight|moonlight|backlit|(?:soft|hard|warm|cold|neon|natural|studio) light(?:ing)?)\b/;
/* encuadres en los que no se nota si la boca va con lo que se oye */
const SIN_BOCA = /\b(?:(?:from|seen from) (?:behind|the back)|back to (?:the )?camera|turned away|over[- ]the[- ]shoulder|silhouettes?|(?:extreme )?wide shot|far away|distant|off[- ]?screen|mouth (?:hidden|covered)|asleep|sleeping)\b/;
const CASTELLANO = /\b(?:el|la|los|las|una|que|con|para|por|del|sobre|mientras|muy|hacia|desde|está|tiene|mira|camina)\b/g;
/* cada familia es un movimiento: "push in" y "dolly in" cuentan una sola vez */
const CAMARA = [['acercarse', /\b(?:push(?:es|ing)?[- ](?:in|toward|forward)|doll(?:y|ies|ying)[- ](?:in|forward)|zoom(?:s|ing)?(?![- ]out)|mov(?:es?|ing) (?:closer|forward))\b/], ['alejarse', /\b(?:pull(?:s|ing)?[- ](?:back|out)|doll(?:y|ies|ying)[- ]out|zoom(?:s|ing)?[- ]out|mov(?:es?|ing) (?:away|back))\b/], ['girar al costado', /\b(?:pan(?:s|ning)?|whip[- ]pan)\b/], ['inclinarse', /\btilt(?:s|ing)?\b(?! (?:his|her|its|their|the) (?:head|body|hat|cup|bowl|beak))/], ['dar la vuelta', /\b(?:orbit(?:s|ing)?|arc(?:s|ing)?|circl(?:es|ing)|360)\b/], ['subir o bajar', /\b(?:cranes?|jib|boom(?:s|ing)?|ris(?:es|ing)|pedestal)\b/], ['seguir', /\b(?:track(?:s|ing)?|follow(?:s|ing)?|trucking)\b/], ['volar', /\b(?:drone|aerial|fly(?:ing)?[- ](?:over|through)|fpv)\b/]];
export function movimientos(t) {
  const suelto = [t.pasos.map((x) => x.texto).join('. '), t.cuadro, t.crudo.pedido].join('. ').split(/(?<=[.;!?])\s+/).filter((f) => /\bcamera\b|\b(?:doll(?:y|ies)|zoom(?:s|ing)?|crane shot|tracking shot|push(?:es|ing)? in)\b/i.test(f)).join(' ');
  return CAMARA.filter(([, re]) => aparece(`${t.camara}. ${t.plano}. ${suelto}`, re).length).map(([n]) => n);
}

export function revisarPlan(p) {
  const mal = [...p.avisos], ojo = [], { plan, datos } = p, lim = limites(p), con = p.tomas.filter(conIA), vistos = new Map();
  /* "vende": lo que se vende en ese negocio, en ingles. La lista de arriba solo conoce comida */
  const propio = lista(plan.vende).map((x) => String(x).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).filter(Boolean), vende = (t) => [...new Set([...aparece(t, VENTA), ...(propio.length ? aparece(t, new RegExp(`\\b(?:${propio.join('|')})(?:e?s)?\\b`)) : [])])];
  if (!datos) mal.push(`"herramienta": "${p.herramienta}" no esta en precios.json. Las que hay: ${Object.keys(p.precios.herramientas).join(', ')}.`);
  if (!['gratis', 'paga'].includes(p.cuenta)) mal.push(`"cuenta": "${p.cuenta}" no se entiende: va "gratis" o "paga".`);
  if (datos && !(p.calidad in datos.por_segundo)) mal.push(`"calidad": "${p.calidad}" no existe en ${datos.nombre}: ${Object.keys(datos.por_segundo).join(', ')}.`);
  if (datos?.sin_gratis && p.cuenta === 'gratis' && con.length) mal.push(`Con cuenta gratis, ${datos.nombre} no sirve para esto. ${datos.sin_gratis} Pone "cuenta": "paga" si la persona ya la tiene o la aprobo, o usa "herramienta": "flow".`);
  for (const [grupo, uno] of [['personajes', 'personaje'], ['lugares', 'lugar'], ['productos', 'producto']]) for (const [n, x] of Object.entries(plan[grupo] || {})) {
    const t = typeof x === 'string' ? x : x?.texto, k = palabras(t), q = `${uno} "${n}"`; if (!t) { if (grupo !== 'productos') mal.push(`Al ${q} le falta el "texto" que lo describe.`); continue; }
    if (grupo === 'personajes' && (k < 15 || k > 60)) ojo.push(`La ficha de "${n}" tiene ${k} palabras: con 25 a 40 (forma, colores, ropa y un detalle raro) se mantiene igual de una toma a otra.`);
    const a = aparece(t, ESCRITO); if (a.length) mal.push(`La ficha del ${q} pide algo escrito (${citar(a)}): sale con letras inventadas en todas las tomas. Sacalo; los textos y el logo se ponen al editar.`);
    if (grupo === 'personajes') { const m = aparece(t, MENOR), r = aparece(t, REAL); if (m.length) mal.push(`"${n}" parece menor de edad (${citar(m)}). No se generan chicos: TikTok lo prohibe y en las demas es un riesgo. Si es una persona adulta, escribi la edad: "a woman in her twenties".`); if (r.length || x.real) mal.push(`"${n}" parece una persona de verdad${r.length ? ` (${citar(r)})` : ''}. A nadie real se lo pone en una escena que no paso: filmala, o hace un personaje inventado que no se le parezca.`); }
  }

  for (const t of p.tomas) {
    const q = t.id, m = (x) => mal.push(`${q}: ${x}`), o = (x) => ojo.push(`${q}: ${x}`), num1 = /^\d+/.exec(t.id)?.[0];
    if (!TIPOS.includes(t.tipo)) { m(`"tipo" tiene que ser FILMAR, ANIMAR o GENERAR.`); continue; }
    if (!num1) o(`el "id" empieza con numero ("${String(t.n).padStart(2, '0')}-${t.id}"): asi se encuentra el video cuando baja con otro nombre.`); const clave = num1 ? Number(num1) : t.id; if (vistos.has(clave)) m(`usa el mismo numero que ${vistos.get(clave)}. Cada toma lleva el suyo.`); else vistos.set(clave, t.id);
    if (!(t.dura > 0)) { m('le falta "dura", en segundos.'); continue; }
    if (!t.que) o('le falta "que": una linea en castellano con lo que se ve, para que la persona la apruebe.');
    if (t.dice && (conIA(t) || t.dice.grabada)) {
      const k = palabras(t.dice.texto), hace = k / 2.6 + 0.6; if (!k) m('"dice" no tiene "texto".');
      else if (hace > t.dura) m(`la frase tiene ${k} palabras y necesita unos ${num(hace)} s; la toma dura ${cuanto(t.dura)}. Acortala a ${Math.max(1, Math.floor((t.dura - 0.6) * 2.6))} palabras.`);
    }
    if (t.tipo === 'FILMAR') continue;

    if (t.dura < lim[0] || t.dura > lim[1]) m(`dura ${cuanto(t.dura)} s y ${datos?.nombre || 'la herramienta'}, con cuenta ${p.cuenta}, hace de ${lim[0]} a ${lim[1]} s.`);
    else if (t.dura < 4 || t.dura > 6) o(`dura ${cuanto(t.dura)} s. ${t.dura > 6 ? 'Pasados los 6 s la cara y los objetos empiezan a cambiar, y cada intento cuesta mas: partila en dos.' : 'Con menos de 4 s no queda margen para recortar las puntas.'}`);
    if (datos?.enteros && !Number.isInteger(t.dura)) m(`dura ${num(t.dura)} s y la herramienta pide segundos enteros.`);
    const propio = String(t.crudo.pedido || ''), accion = t.pasos.map((x) => x.texto).join('. '), escena = [t.cuadro, accion, t.plano, t.camara, propio].filter(Boolean).join('. '), todo = [escena, t.que].join('. ');
    if (!accion && !propio) m('le falta "accion": que pasa, en ingles y con tiempos ("0-2s: he looks up").');
    if (t.tipo === 'GENERAR' && t.foto && !t.crudo.foto && propio && !accion && !t.cuadro) o('le falta "cuadro": sin el, el pedido de la primera imagen no dice que se ve.');

    /* las fichas: iguales letra por letra */
    for (const [x, g] of [...t.personajes.map((x) => [x, 'personajes']), [t.lugar, 'lugares'], [t.producto, 'productos']]) if (x?.falta) m(`usa "${x.nombre}" y no esta en "${g}".`);
    if (t.luzPropia) m(`trae su propia luz ("${corto(t.luzPropia, 40)}"). La luz va una sola vez, en "luz" del plan: con dos textos distintos las tomas no pegan. Si la historia cambia de momento, "luz" puede ser { "dia": "...", "noche": "..." } y cada toma elige.`);
    if (t.luz === null) m(`pide la luz "${t.crudo.luz}" y no esta en "luz".`); else if (!t.luz && t.tipo === 'GENERAR') ojo.push('El plan no tiene "luz": una frase con luz, lente y colores, igual para todas las tomas, es lo que hace que parezcan del mismo video.');
    if (propio) for (const [x, n] of [...t.personajes.map((y) => [y.texto, `la ficha de ${y.nombre}`]), [t.lugar?.texto, 'la ficha del lugar'], [t.luz, 'la luz'], [habla(t) && t.dice.texto, 'la frase de "dice"']]) if (x && !propio.includes(x.trim())) m(`su "pedido" escrito a mano no trae ${n} igual, letra por letra. Copiala del plan o borra "pedido" y se arma solo.`);
    if (t.personajes.length && aparece([t.cuadro, accion].join('. '), ROPA).length) m('describe ropa en la accion. El vestuario va solo en la ficha del personaje: dicho de dos maneras, cambia de una toma a otra.');
    const luz = aparece([t.cuadro, accion, t.plano].join('. '), LUZ); if (luz.length && t.luz) o(`habla de la luz en la accion (${citar(luz)}). Si contradice la ficha de luz, la toma no pega con las demas.`);

    /* que se puede pedir y que no. "que" no se le manda a la herramienta: ahi solo se mira quien aparece */
    const mov = movimientos(t); if (mov.length > 1) m(`pide ${mov.length} movimientos de camara (${mov.join(', ')}). Deja uno: con dos, la imagen se deforma en el cambio.`);
    const escrito = aparece(escena, ESCRITO), citas = [...escena.matchAll(/["“]([^"”]{2,})["”]/g)].map((x) => x[1]).filter((x) => !t.dice?.texto || !t.dice.texto.includes(x.replace(/[.!?]$/, '')));
    if (escrito.length) m(`pide algo escrito en la imagen (${citar(escrito)}). Sale con letras y numeros inventados: textos, precios, direccion y logo se ponen al editar. Si es para que no aparezca, escribi "no text, no signs".`);
    if (citas.length) m(`tiene texto entre comillas ("${corto(citas[0], 30)}"): la herramienta lo escribe o lo dice. Si alguien lo dice, va en "dice".`);
    for (const [re, que, porque] of ARRIESGADO) { const a = aparece(escena, re); if (a.length) (t.crudo.probar ? o : m)(`pide ${que} (${citar(a)}): ${porque}.${t.crudo.probar ? '' : ' Si igual queres intentarlo, agrega "probar": true.'}`); }
    if (aparece(escena, MANOS).length) o('hay manos. Que agarren algo simple y que el agarre ya este en la primera imagen; al mirar la toma, conta los dedos.');
    const menor = aparece(todo, MENOR), real = aparece(todo, REAL);
    if (menor.length) m(`muestra a alguien menor de edad (${citar(menor)}). No se generan chicos: TikTok lo prohibe y en las demas es un riesgo. Si es una persona adulta, escribi la edad: "a woman in her twenties".`);
    if (real.length) m(`parece mostrar a una persona de verdad (${citar(real)}). A nadie real se lo pone en una escena que no paso: filmala.`);
    if (t.tipo === 'GENERAR') {
      if (t.producto) m(`genera el producto "${t.producto.nombre}". Uno inventado no es el que venden, y es mentirle al que compra: filmalo, o usa ANIMAR con una foto propia en "foto".`);
      else if (!t.crudo.fantasia) { const raiz = (x) => slug(x).replace(/e?s$/, ''), util = lista(t.crudo.utileria).map(raiz), v = vende([escena, t.lugar?.texto, ...t.personajes.map((x) => x.texto)].join('. ')).filter((x) => !util.includes(raiz(x))), l = aparece([escena, t.lugar?.texto].join('. '), LOCAL); if (v.length || l.length) m(`parece mostrar ${v.length && l.length ? 'el local y lo que venden' : v.length ? 'lo que venden' : 'el local'} (${citar([...v, ...l])}). Si es el de verdad, va FILMAR, o ANIMAR desde una foto propia. Si es tan de fantasia que nadie lo confunde, agrega "fantasia": true.${v.length ? ` Si es una cosa del personaje y no lo que ofrecen, "utileria": ["${v[0]}"].` : ''}`); }
    } else {
      if (!t.foto) m('es ANIMAR y le falta "foto": la foto propia de la que sale el movimiento.');
      if (!t.personajes.length && !propio && !real.length && aparece(accion, PERSONA).length) m('anima la foto de una persona. Es hacerle hacer algo que no hizo: filmala. Las fotos que se animan son de cosas.');
    }
    if (t.fotoFinal && !t.foto) m('tiene "foto_final" y no tiene "foto": las dos van juntas.'); else if (t.fotoFinal && !accion) o('tiene "foto_final" y no tiene "accion": sin ella, el pedido de la imagen final no dice que cambio.');
    if (t.foto && (t.tipo === 'ANIMAR' || t.crudo.foto) && !imagen(p.carpeta, t.foto)) { const h = enHeic(p.carpeta, t.foto); o(h ? `"${h}" ${EN_HEIC}` : `todavia no esta ${t.foto}${t.tipo === 'ANIMAR' ? ': saca la foto vertical, cerca de una ventana, con aire a los costados y sin nada escrito a la vista' : ''}.`); }
    if (t.fotoFinal && t.tipo === 'ANIMAR' && !imagen(p.carpeta, t.fotoFinal)) o(`todavia no esta ${t.fotoFinal}: sacala sin mover el celular de lugar y con la misma luz que la primera.`);

    /* los tiempos */
    const conTiempo = t.pasos.filter((x) => x.a != null);
    if (conTiempo.length) { const fin = Math.max(...conTiempo.map((x) => x.a)); if (fin > t.dura + 0.01) m(`la accion llega al segundo ${cuanto(fin)} y la toma dura ${cuanto(t.dura)}.`); else if (fin < t.dura - 1) o(`desde el segundo ${cuanto(fin)} no dice que pasa: la herramienta inventa. Llega hasta ${cuanto(t.dura)}.`); conTiempo.forEach((x, i) => { if (i && Math.abs(x.de - conTiempo[i - 1].a) > 0.51) o(`hay un hueco o un encime entre ${cuanto(conTiempo[i - 1].a)} y ${cuanto(x.de)} s.`); }); }
    if (t.pasos.length > Math.max(2, Math.ceil(t.dura / 2))) o(`son ${t.pasos.length} acciones en ${cuanto(t.dura)} s. Una cada dos segundos, como mucho: el resto lo saltea.`);

    /* lo que se dice */
    if (habla(t) && t.personajes.length > 1) o('hay mas de un personaje y uno habla: suele moverle la boca al otro. Que hable uno solo en cuadro.');
    if (t.dice?.grabada && t.personajes.length && !aparece(escena, SIN_BOCA).length) o('la voz va grabada aparte y no va a coincidir con la boca. Mostra al que habla de espaldas o de lejos, o al que escucha.');
    /* limites de la herramienta y calidad del pedido */
    const adj = paraElCuadro(p, t).length; if (datos?.imagenes && adj > datos.imagenes) m(`lleva ${adj} imagenes adjuntas y la herramienta acepta ${datos.imagenes}. Son demasiadas cosas juntas: partila en dos tomas.`);
    if (datos?.personajes && t.personajes.length > datos.personajes) m(`tiene ${t.personajes.length} personajes y la herramienta mantiene iguales a ${datos.personajes}.`);
    if (paraElVideo(p, t).length === 2 && t.fotoFinal && t.dura > 10) m('con primer y ultimo cuadro la toma dura 10 s como mucho.');
    const v = aparece(escena, VACIAS); if (v.length) o(`${citar(v)} no se ve en una imagen. Cambialo por algo que se pueda mirar: textura, color, de donde viene la luz.`);
    const cas = (escena.replace(/["“][^"”]*["”]/g, '').match(CASTELLANO) || []).length; if (cas > 2) o('el pedido parece estar en castellano. Escribilo en ingles, que es lo que mejor entienden; lo que se dice en voz alta va en castellano, en "dice".');
  }

  /* el video entero */
  const total = p.tomas.reduce((s, t) => s + (t.dura || 0), 0), hablan = con.filter(habla), sinCastellano = datos && datos.voz_en_castellano === false;
  if (total > 60) ojo.push(`Suma ${cuanto(total)} s: pasa el minuto y no entra entero en Stories. Con 15 a 45 alcanza.`); else if (total && total < 5) ojo.push(`Suma ${cuanto(total)} s: es corto para contar algo.`);
  if (hablan.length) { const q = `${varios(hablan.length, 'toma habla', 'tomas hablan')} (${hablan.map((t) => t.id).join(', ')})`; ojo.push(sinCastellano ? `${q} y ${datos.nombre} solo tiene confirmado el ingles. Lo seguro es que la voz la grabe una persona con el celular: en "dice", agrega "grabada": true.` : `${q}: el acento argentino no esta confirmado en ninguna herramienta. Escuchala antes de aprobarla; si suena de otro lado, que la grabe una persona ("grabada": true).`); }
  if (con.length > 1 && con.length === p.tomas.length) ojo.push('Todo el video es hecho con IA. Con una toma filmada de verdad (el mostrador, el producto, la puerta) se nota que el negocio existe.');
  const titulo = typeof plan.titulo === 'object' ? plan.titulo?.texto : plan.titulo; if (titulo && String(titulo).replace(/\*/g, '').length > 45) ojo.push('El "titulo" pasa las 45 letras: en el celular no se llega a leer.');
  return { mal: [...new Set(mal)], ojo: [...new Set(ojo)], total };
}
