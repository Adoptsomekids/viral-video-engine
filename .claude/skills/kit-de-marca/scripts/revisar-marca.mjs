#!/usr/bin/env node
// revisar-marca.mjs: controla el kit antes de usarlo: campos, contrastes, logo, letras, datos sin respaldo y frases.
//   node revisar-marca.mjs [carpeta del negocio]
// MAL = hay que corregirlo. OJO = mirarlo y decidir. Termina con 2 si hay algun MAL.
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { esHex } from './comun/color.mjs';
import { leerPuntos } from './comun/imagen.mjs';
import { afirmaciones, busca, CUERPOS, DIBUJOS, familia, formaMal, FRENTES, leerCrudo, LETRAS, NEUTROS, plano, queja, quemada, ROLES, VOCES } from './comun/kit.mjs';
import { buscarMarca, leerMarca } from './comun/marca.mjs';
import { detrasDelLogo, logoSobre, revisarColores } from './comun/paleta.mjs';

const carpeta = process.argv[2];
if (carpeta?.startsWith('--')) { console.log('Uso: node revisar-marca.mjs [carpeta del negocio]\n  Sin carpeta, usa la actual.'); process.exit(1); }
const sale = [], mal = (t) => sale.push(['MAL', t]), ojo = (t) => sale.push(['OJO', t]), corta = (t) => (t.length > 46 ? t.slice(0, 45).trim() + '...' : t);

try {
  const desde = resolve(carpeta || '.');
  if (!buscarMarca(desde)) { if (!carpeta) console.log('Uso: node revisar-marca.mjs [carpeta del negocio]'); throw new Error(`No hay marca/marca.json en ${desde} ni mas arriba. Primero se crea con nueva-marca.mjs.`); }
  const torcidos = formaMal(leerCrudo(buscarMarca(desde)));
  if (torcidos.length) { console.log(`Hay ${torcidos.length} campos mal escritos en marca.json. Corregilos y volve a revisar: con esto asi, lo demas no se puede mirar.`); for (const t of torcidos) console.log(plano(`  MAL  ${t}`)); process.exit(2); }
  const m = leerMarca(desde), lista = (v) => (Array.isArray(v) ? v : []), textos = (v) => lista(v).filter((t) => typeof t === 'string' && t.trim());

  if (!m.nombre) mal('Falta el nombre: es lo que va en el cartel y en el cierre.');
  if (!m.rubro) ojo('Falta el rubro: sin eso no puedo revisar que se puede prometer.');
  if (!m.pais) ojo('Falta el pais ("pais": "Argentina"): de ahi salen el trato, la moneda y los feriados.');
  else if (busca(m.pais) !== 'argentina') ojo(`Lo que se puede prometer lo reviso con las reglas de Argentina. En ${m.pais} pueden ser otras: buscalas antes de afirmar algo de salud, alcohol o envasados.`);

  // colores
  const c = m.colores || {}, faltan = Object.keys(ROLES).filter((k) => !c[k]), rotos = Object.keys(ROLES).filter((k) => c[k] && !esHex(c[k]));
  if (faltan.length) ojo(`Faltan colores (${faltan.join(', ')}): los videos usan uno neutro. Se sacan con colores.mjs.`);
  for (const k of rotos) mal(`El color ${k} dice "${c[k]}": se escribe con seis cifras, como "#1f5fa8".`);
  if (!faltan.length && Object.keys(ROLES).every((k) => c[k] === NEUTROS[k])) ojo('Los colores son los neutros de fabrica. Saca los del negocio con colores.mjs.');
  sale.push(...revisarColores(Object.fromEntries(Object.entries(c).filter(([, v]) => esHex(v)))).map((x) => [x.nivel, x.texto]));

  // local, guarda y letras
  const d = m.decorado || {}, sueltos = (o) => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]] : v && typeof v === 'object' && !Array.isArray(v) ? sueltos(v).map(([a, b]) => [`${k}.${a}`, b]) : []));
  if (!d.mueble) ojo('Falta decorado: el local se dibuja con colores de fabrica. Lo arma colores.mjs --decorado.');
  for (const [k, v] of sueltos(d)) if (v.startsWith('#') && !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) mal(`decorado.${k} dice "${v}": no es un color.`);
  const g = m.guarda || {};
  if (!g.dibujo) ojo('Falta elegir la guarda. La lamina muestra las cuatro; si no llevan ninguna, escribi "ninguno".');
  else if (!DIBUJOS.includes(g.dibujo)) mal(`La guarda "${g.dibujo}" no existe y la historia da error al armarse. Opciones: ${DIBUJOS.join(', ')}.`);
  if (m.frente && !FRENTES.includes(m.frente)) ojo(`frente dice "${m.frente}": solo hay ${FRENTES.join(' y ')}. Va a salir toldo.`);
  for (const [k, hay] of Object.entries(LETRAS)) if (m.letras?.[k] && !hay.includes(m.letras[k])) mal(`La letra "${m.letras[k]}" no viene para ${k}. Opciones: ${hay.join(', ')}.`);

  // logo
  if (!m.logo) ojo('No hay logo: sale el nombre escrito. Sirve para arrancar; anota en marca.md que falta el original.');
  else if (!m.logoRuta) mal(`El logo ${m.logo} no esta en la carpeta marca. Traelo con nueva-marca.mjs --actualizar --logo archivo.`);
  else if (!/^\.(png|jpe?g|webp|svg)$/i.test(extname(m.logoRuta))) mal(`El logo ${m.logo} tiene que ser PNG, JPG, WEBP o SVG. Convertilo con nueva-marca.mjs --actualizar --logo archivo.`);
  else {
    const p = await leerPuntos(m.logoRuta, { lado: 260 }), lado = Math.max(p.W, p.H);
    if (!/svg$/i.test(m.logoRuta)) { if (lado < 300) mal(`El logo mide ${lado} px y se va a ver borroso. Pedi el original en alta; mientras tanto deja "logo": "" y sale el nombre.`); else if (lado < 600) ojo(`El logo mide ${lado} px: alcanza para el vaso o el cartel, no para una portada. Pedi el original en alta.`); }
    if (detrasDelLogo(p) === 'fondo') ojo('El logo tiene fondo: sobre otro color se ve un rectangulo. Si no es parte del logo: nueva-marca.mjs --actualizar --logo archivo --sin-fondo.');
    const s = logoSobre(p, c); if (s.aviso) ojo(s.aviso);
  }

  // contacto
  const k = m.contacto || {};
  if (!Object.values(k).some(Boolean)) ojo('Falta contacto: el video termina sin decir como pedir ni donde queda. Alcanza con pedidos o instagram.');
  const ajenos = Object.keys(k).filter((x) => !/^(pedidos|instagram|whatsapp|direccion)$/.test(x) && k[x]); if (ajenos.length) ojo(`En contacto, ${ajenos.map((x) => `"${x}"`).join(' y ')} no lo usa nadie: van pedidos, instagram, whatsapp y direccion (el barrio puede ir en direccion).`);
  for (const [n, v] of Object.entries(k)) if (/https?:/.test(v || '')) ojo(`contacto.${n} es un enlace largo: escribilo como se lee en voz alta ("${n === 'instagram' ? '@local' : 'local.com.ar'}").`);

  // voz
  const v = m.voz || {}, dichos = textos(v.decimos), lema = typeof m.lema === 'string' ? m.lema.trim() : '';
  if (!v.trato) ojo('Falta voz.trato: vos, usted o tu.');
  if (textos(v.tono).length < 2) ojo('Faltan palabras de tono (dos o tres). "Cercano" solo no alcanza: que se note en que.');
  if (dichos.length < 5) ojo(`Frases en voz.decimos: ${dichos.length}. Junta al menos cinco, dichas de verdad en el mostrador.`);
  if (!textos(v.no_decimos).length) ojo('voz.no_decimos esta vacio: pregunta que frase o tema no quieren ver nunca.');
  for (const t of dichos) {
    if (quemada(t)) mal(`"${corta(t)}" es una frase quemada (${quemada(t)}). Cambiala por algo que solo se diga ahi.`);
    if (t.split(/\s+/).length > 12) ojo(`"${corta(t)}" tiene ${t.split(/\s+/).length} palabras: en un globo entran unas doce.`);
    if (busca(v.trato) === 'tu' && /\b(vos|tenes|queres|podes|sos|veni)\b/.test(busca(t))) ojo(`"${corta(t)}" esta en voseo y el kit dice que tratan de tu.`);
    if (busca(v.trato) === 'vos' && /\b(tienes|quieres|puedes|eres|vienes|contigo)\b/.test(busca(t))) ojo(`"${corta(t)}" no esta en voseo y el kit dice que tratan de vos.`);
    if (textos(v.no_decimos).some((n) => busca(n).length > 3 && busca(t).includes(busca(n)))) mal(`"${corta(t)}" usa algo que esta en no_decimos.`);
  }
  if (lema && quemada(lema)) ojo(`El lema es una frase quemada (${quemada(lema)}). Si es el de siempre se respeta, pero no lo repitas en los videos.`);

  // datos
  for (const x of lista(m.datos)) if (typeof x?.dato !== 'string') mal(`En datos hay algo mal escrito (${corta(JSON.stringify(x))}). Cada uno va asi: { "dato": "...", "fuente": "...", "confirmado": false }.`);
  const datos = lista(m.datos).filter((x) => x && typeof x.dato === 'string' && x.dato.trim()), firmes = datos.filter((x) => x.confirmado === true && x.fuente);
  if (datos.length < 3) ojo(`Datos propios: ${datos.length}. Con menos de tres, la historia sirve para cualquier local. La meta es diez (references/relevar.md).`);
  for (const x of datos) { if (!x.fuente) mal(`El dato "${corta(x.dato)}" no dice de donde salio. Completa fuente, o borralo.`); if (quemada(x.dato)) ojo(`El dato "${corta(x.dato)}" no es un dato, es una frase hecha (${quemada(x.dato)}).`); }
  const dudas = datos.filter((x) => x.fuente && x.confirmado !== true);
  if (dudas.length) ojo(`${dudas.length} ${dudas.length === 1 ? 'dato' : 'datos'} sin confirmar: no se ${dudas.length === 1 ? 'usa' : 'usan'} en ningun video hasta que alguien del negocio diga que si (${dudas.slice(0, 3).map((x) => corta(x.dato)).join('; ')}${dudas.length > 3 ? '...' : ''}).`);

  // personajes fijos: los dibuja mini-historias
  for (const [clave, p] of Object.entries(m.elenco && typeof m.elenco === 'object' ? m.elenco : {})) {
    if (!p || typeof p !== 'object' || !p.cuerpo) { mal(`Al personaje "${clave}" del elenco le falta cuerpo. Opciones: ${CUERPOS.join(', ')}.`); continue; }
    if (!CUERPOS.includes(p.cuerpo)) mal(`El personaje "${clave}" tiene cuerpo "${p.cuerpo}", que no existe. Opciones: ${CUERPOS.join(', ')}.`);
    if (p.voz && !VOCES.includes(p.voz)) mal(`El personaje "${clave}" tiene voz "${p.voz}", que no existe. Opciones: ${VOCES.join(', ')}.`);
    if (p.imagen && !existsSync(join(m.carpeta, p.imagen))) mal(`La foto ${p.imagen} de "${clave}" no esta en la carpeta marca.`);
    if (!p.nombre || !p.es) ojo(`Al personaje "${clave}" le falta ${!p.nombre ? '"nombre"' : '"es", una frase que diga como es'}: en cada capitulo hay que volver a pensar quien es.`);
  }

  // lo que se promete
  const donde = [...(lema ? [['El lema', lema]] : []), ...dichos.map((t) => ['La frase', t]), ...datos.map((x) => ['El dato', x.dato, x.confirmado !== true]), ...textos(m.productos).map((t) => ['El producto', t])], avisado = new Set();
  for (const [cual, t, pendiente] of donde) for (const a of afirmaciones(t, m.rubro, firmes)) { // un dato anotado como pendiente no esta mal: falta el respaldo
    const clave = a.que + t; if (avisado.has(clave)) continue;
    avisado.add(clave); (a.nivel === 'MAL' && !(pendiente && a.aval) ? mal : ojo)(`${cual} "${corta(t)}" ${a.que}. ${a.hace}`);
  }
  if (familia(m.rubro) === 'comida' && ![...datos.map((x) => x.dato), ...textos(m.productos)].some((t) => /envasad|sello|paquete/.test(busca(t)))) ojo('No dice si venden algo envasado con sellos negros. Preguntalo y anotalo en productos: cambia si se pueden usar dibujos y regalos en la publicidad.');

  // notas
  const md = join(m.carpeta, 'marca.md');
  if (!existsSync(md)) ojo('Falta marca.md, con la forma de hablar y lo que no se dice.');
  else { const n = (readFileSync(md, 'utf8').match(/\[completar/g) || []).length; if (n) ojo(`En marca.md quedan ${n} partes sin completar. Lo que no se sepa va en "Que falta".`); }

  const n = sale.filter(([x]) => x === 'MAL').length, o = sale.length - n;
  console.log(`Kit de ${plano(m.nombre || 'nombre sin completar')}: ${n} para corregir, ${o} para mirar.`);
  for (const [nivel, t] of sale.sort((a, b) => a[0].localeCompare(b[0]))) console.log(plano(`  ${nivel}  ${t}`));
  if (!sale.length) console.log('Esta completo. Falta que lo apruebe quien manda en la marca: muestra.mjs arma la lamina.');
  if (n) process.exitCode = 2;
} catch (e) { console.error(queja(e)); process.exitCode = 1; }
