#!/usr/bin/env node
// colores.mjs: saca la paleta de un logo, una foto del local o una captura, y propone los colores del kit.
//   node colores.mjs <imagen> [--cuantos 6] [--zona "x,y,ancho,alto"] [--fondo "#1f5fa8"] [--mueble "#8fd2c1"] [--guardar [carpeta]]
//   node colores.mjs "#1f5fa8,#ffc83d,#ffffff" [--guardar [carpeta]]
//   node colores.mjs --decorado [carpeta]
// Sin --guardar solo muestra. Con --guardar cambia colores, decorado y colores de la guarda en marca.json; lo demas no se toca.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { contraste, esHex, nombrar, nombrarRoles, uno } from './comun/color.mjs';
import { leerPuntos, leerZona } from './comun/imagen.mjs';
import { bloqueMd, comoTexto, exigirOpciones, leerCrudo, NEUTROS, plano, queja, ROLES } from './comun/kit.mjs';
import { buscarMarca } from './comun/marca.mjs';
import { agrupar, decorar, deLista, proponer, revisarColores } from './comun/paleta.mjs';

const args = process.argv.slice(2), op = {}, sueltos = [], UNO = '#?(?:[0-9a-f]{6}|[0-9a-f]{3})', CODIGO = new RegExp(`^${UNO}(\\s*,\\s*${UNO})*,?$`, 'i');
for (let i = 0; i < args.length; i++) {
  if (!args[i].startsWith('--')) { sueltos.push(args[i]); continue; }
  const k = args[i].slice(2); op[k] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true;
  if (k === 'zona') while (/^[\d.,]+$/.test(args[i + 1] || '')) op.zona += ',' + args[++i]; // PowerShell sin comillas parte 1,2,3,4 en cuatro
}
if (!sueltos.length && typeof op.guardar === 'string' && !op.decorado) { sueltos.push(op.guardar); op.guardar = true; } // --guardar escrito antes de la imagen
if (!sueltos.length && !op.decorado) {
  console.log(`Uso: node colores.mjs <imagen> [--cuantos 6] [--zona "x,y,ancho,alto"] [--guardar [carpeta]]
     node colores.mjs "#1f5fa8,#ffc83d,#ffffff" [--guardar [carpeta]]   codigos de un manual; el primero pesa mas
     node colores.mjs --decorado [carpeta]                              rehace los colores del local desde los del kit
  --zona   mira solo una parte (en porcentaje de la imagen): "10,5,80,25" es el cartel de una foto del frente
  --tinta, --papel, --acento, --acento2, --fondo "#codigo"   fija ese color a mano y acomoda el resto
  --mueble, --pared, --zocalo, --piso "#codigo"              lo mismo con el local dibujado (mueble = mostrador, toldo y vasos)`);
  process.exit(1);
}

const di = (t, ruta = '') => console.log(plano(t) + ruta), fila = (k, v, ...x) => di(`  ${k.padEnd(8)} ${v}  ${x.join('')}`);
const hex = (t) => { if (t === true) throw new Error('Falta el codigo del color. Va entre comillas, porque # suelto corta el comando: --acento "#1f5fa8".'); const v = String(t).trim().replace(/^#?/, '#').toLowerCase().replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3'); if (!/^#[0-9a-f]{6}$/.test(v)) throw new Error(`"${t}" no es un color. Se escribe con seis letras o numeros y entre comillas: "#1f5fa8".`); return v; };
function kit(donde) {
  const desde = resolve(typeof donde === 'string' ? donde : '.'), f = buscarMarca(desde);
  if (!f) throw new Error(`No hay marca/marca.json en ${desde} ni mas arriba. Primero se crea el kit: node nueva-marca.mjs "${desde}" --nombre "..."`);
  return f;
}
/* Copia lo que habia, sin pisar una copia distinta: el kit aprobado no se pierde por probar tres colores. */
const guardarAntes = (f, m, que) => {
  const texto = comoTexto(m), copia = (n) => join(dirname(f), `marca-anterior${n > 1 ? '-' + n : ''}.json`);
  let n = 1; while (existsSync(copia(n)) && readFileSync(copia(n), 'utf8') !== texto) n++;
  writeFileSync(copia(n), texto); di(`${que} en ${basename(copia(n))}.`);
};
/* Pone el decorado nuevo sin perder lo que alguien haya sumado a mano (pizarra, marquesina, cielo). La tarde y la noche salen del dia: si el kit trae las suyas, quedarian con los colores viejos. */
const vestirLocal = (m, r) => { const { tarde, noche, ...v } = m.decorado || {}; m.decorado = { ...v, ...r.decorado }; m.guarda = { dibujo: '', ...m.guarda, ...r.guarda }; };
const muestraDecorado = (d, g) => {
  di('LOCAL DIBUJADO');
  for (const [k, que] of [['pared', ''], ['zocalo', ', los azulejos'], ['piso', ''], ['mueble', ', el mostrador, el toldo y los vasos']]) fila(k, d[k], nombrar(d[k]) + que);
  fila('guarda', `${g.color} y ${g.color2}`, `${nombrar(g.color)} y ${nombrar(g.color2)}, sobre el mueble`);
};

const LOCAL = ['mueble', 'pared', 'zocalo', 'piso'];
try {
  exigirOpciones(op, ['cuantos', 'zona', 'guardar', 'decorado', ...Object.keys(ROLES), ...LOCAL]);
  const elegidos = (roles) => Object.fromEntries(roles.filter((k) => op[k]).map((k) => [k, hex(op[k])])), fijos = elegidos(Object.keys(ROLES)), local = elegidos(LOCAL);
  if (op.decorado) {
    const f = kit(op.decorado), m = leerCrudo(f), r = decorar({ ...NEUTROS, ...Object.fromEntries(Object.entries(m.colores || {}).filter(([, v]) => esHex(v))) }, null, local);
    const antes = comoTexto(m), nuevo = JSON.parse(antes); vestirLocal(nuevo, r);
    if (m.decorado && comoTexto(nuevo) !== antes) guardarAntes(f, m, 'El decorado que habia quedo');
    writeFileSync(f, comoTexto(nuevo)); muestraDecorado(r.decorado, r.guarda); di('Guardado en ', f);
    process.exit(0);
  }

  const codigos = sueltos.every((s) => (CODIGO.test(s) || s.trim().startsWith('#')) && !existsSync(s));
  let paleta, foto = false, origen;
  if (codigos) {
    paleta = deLista([...new Set(sueltos.join(',').split(',').filter((s) => s.trim()).map(hex))]); origen = 'los códigos de la marca';
  } else {
    if (sueltos.length > 1) throw new Error(`Miro una imagen por vez, y me llegaron ${sueltos.length} cosas: ${sueltos.join(' | ')}. Si es una sola ruta con espacios, va entre comillas.`);
    if (!/[.\\/]/.test(sueltos[0]) && !existsSync(sueltos[0])) throw new Error(`"${sueltos[0]}" no es una imagen ni un codigo. Los colores van con su codigo y entre comillas: "#1f5fa8".`);
    const imagen = resolve(sueltos[0]), cuantos = Math.min(10, Math.max(2, Number(op.cuantos) || 6)), zona = leerZona(op.zona);
    const puntos = await leerPuntos(imagen, { zona }), a = agrupar(puntos, cuantos);
    paleta = a.paleta; foto = a.foto; origen = `\`${basename(imagen)}\``;
    di(`${basename(imagen)}  ${puntos.W}x${puntos.H}${zona ? `, zona ${zona.join(',')}` : ''}${foto ? ', parece una foto' : ''}${a.transparentes > 0.02 ? `, ${Math.round(a.transparentes * 100)}% transparente` : ''}${a.blancos > 0.02 ? `, ${Math.round(a.blancos * 100)}% blanco (no cuenta)` : ''}`);
    if (!paleta.length) throw new Error('La imagen es toda blanca o transparente: no tiene colores para sacar. Proba con el logo sobre color o con una foto del frente.');
  }
  di('PALETA');
  for (const c of paleta) di(`  ${codigos ? '   ' : `${String(Math.round(c.parte * 100)).padStart(3)}%`}  ${c.hex}  ${nombrar(c.hex)}`);

  const r = proponer(paleta, { foto, recorte: Boolean(op.zona), fijos, local }), c = r.colores, nombre = nombrarRoles(c);
  const mide = { tinta: ['papel', 'tinta'], papel: null, acento: ['papel', 'acento'], acento2: ['tinta', 'acento2'], fondo: ['papel', 'fondo'] };
  di('COLORES DEL KIT');
  for (const [k, uso] of Object.entries(ROLES)) fila(k, c[k], `${nombre[k]}, para ${uso}. ${r.de[k]}`, mide[k] ? ` (contraste ${uno(contraste(c[mide[k][0]], c[mide[k][1]]))} con ${mide[k][0]})` : '');
  muestraDecorado(r.decorado, r.guarda);

  const avisos = [...r.notas];
  if (foto) avisos.push('Sale de una foto, y la luz cambia los colores. Confirmalos contra el logo original o el cartel.');
  if (foto && !op.zona) avisos.push('Si se metieron colores de la calle o de la comida, mirá solo el cartel con --zona.');
  for (const t of avisos) di(`  OJO  ${t}`);
  const fallas = revisarColores(c); for (const { nivel, texto } of fallas) di(`  ${nivel}  ${texto}`);

  if (op.guardar) {
    const f = kit(op.guardar), m = leerCrudo(f), antes = m.colores || {}, propios = Object.keys(antes).some((k) => antes[k] && antes[k] !== NEUTROS[k]);
    const nuevo = JSON.parse(comoTexto(m)); nuevo.colores = c; vestirLocal(nuevo, r);
    if (propios && comoTexto(nuevo) !== comoTexto(m)) guardarAntes(f, m, 'Los colores que habia quedaron');
    writeFileSync(f, comoTexto(nuevo));
    const tabla = `| Para qué | Color | De dónde sale |\n|---|---|---|\n${Object.entries(ROLES).map(([k, uso]) => `| ${k}: ${uso} | \`${c[k]}\` ${nombre[k]} | ${r.de[k]} |`).join('\n')}`;
    const usos = fallas.filter((x) => x.nivel === 'OJO').map((x) => `\n- ${x.texto[0].toUpperCase()}${x.texto.slice(1)}`).join('');
    bloqueMd(join(dirname(f), 'marca.md'), 'colores', `Sacados de ${origen} el ${new Date().toLocaleDateString('es-AR')}.\n\n${tabla}${usos && `\n\nAl usarlos:\n${usos}`}`);
    di('Guardado en ', f);
  } else di('Solo es una propuesta. Para escribirla en el kit, repeti el comando con --guardar.');
  if (fallas.some((x) => x.nivel === 'MAL')) process.exitCode = 2;
} catch (e) { console.error(queja(e)); process.exitCode = 1; }
