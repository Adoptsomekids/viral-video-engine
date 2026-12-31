#!/usr/bin/env node
// cuadros.mjs: hoja de cuadros + revision automatica. Es la forma rapida de VER la historia antes de renderizarla.
//   node cuadros.mjs <carpeta de la historia> [--cada 0.5] [--en 1.2,3.5] [--escena nombre] [--mudo] [--max 25] [--zonas] [--red tiktok] [--nombre antes] [--tiempos] [--solo-hoja | --solo-revision]
// Sin opciones: hoja con los momentos que importan (cerca de uno por segundo) + revision. --mudo: lo mismo sin un solo texto. --cada 0.5: la historia entera, paso a paso.
// --tiempos: en que segundo empieza y termina cada escena, cada frase y cada sonido (no hace hoja). --nombre antes: guarda la hoja con ese nombre, para comparar antes y despues.
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { abrir } from './comun/chrome.mjs';
import { EFECTOS } from './comun/efectos.mjs';
import { animos } from './comun/musica.mjs';
import { consejos, niveles } from './comun/mezcla.mjs';
import { momentos } from './comun/momentos.mjs';
import { voseo } from './comun/voseo.mjs';

const args = process.argv.slice(2), op = {};
for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) { const k = args[i].slice(2); op[k] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; } else op.carpeta ??= args[i];
if (!op.carpeta) { console.log(`Uso: node cuadros.mjs <carpeta de la historia> [opciones]
  (sin opciones)     la hoja entera, la portada y lo mas cargado de cerca, y la revision
  --mudo             la hoja sin textos ni globos: se entiende igual?
  --cada 0.5         la historia paso a paso, cada tantos segundos
  --en 3.2,8.5       esos segundos; hasta tres salen grandes
  --escena remate    una sola escena (se combina con --cada)
  --tiempos          en que segundo cae cada frase y cada sonido
  --zonas            marca lo que tapan las apps
  --red tiktok       avisa que textos tapan los botones de TikTok
  --nombre antes     guarda la hoja con otro nombre, para comparar
  --max 25           cuantos cuadros como mucho en la hoja
  --solo-hoja, --solo-revision`); process.exit(1); }
const carpeta = resolve(op.carpeta), html = join(carpeta, 'index.html');
if (!existsSync(html)) { console.error(`No encuentro ${html}. Crea la historia con: node nueva.mjs <carpeta>`); process.exit(1); }
mkdirSync(join(carpeta, 'salida'), { recursive: true });

const pedidos = typeof op.en === 'string' ? op.en.split(',').map(Number).filter((x) => !Number.isNaN(x)) : null;
const grande = pedidos && pedidos.length <= 3;
const cada = op.cada ? Math.max(0.1, Number(op.cada) || 0.5) : 0;
const anchoMini = grande ? 540 : cada ? 200 : 300, k = anchoMini / 1080;
const normal = !pedidos && !cada && !op.escena && !op.mudo; // la hoja de siempre: suma la portada y otra con lo mas cargado en grande
const mesa = op['solo-revision'] || op.tiempos ? null : abrir(null); mesa?.catch(() => {}); // donde se arma la hoja: se abre mientras se sacan las fotos
const p = await abrir(pathToFileURL(html).href + '#render', { escala: k }).catch(async (e) => { (await mesa?.catch(() => null))?.cerrar(); console.error('ERROR ' + e.message); process.exit(1); });
let codigo = 0, armado = null;
try {
  const info = await p.evaluar('window.__listo').catch((e) => { throw new Error(`La historia no se pudo armar.\n${e.message}`); });
  const textos = await p.evaluar('__textos()');
  const seg = (t) => t.toFixed(2).replace('.', ',') + ' s';
  console.log(`"${info.titulo}": ${seg(info.dura)}, ${info.escenas.length} escenas (${info.escenas.map((e) => `${e.nombre} ${e.inicio.toFixed(1)}-${e.fin.toFixed(1)}`).join(' | ')})`);

  /* ---- tiempos ---- */
  if (op.tiempos) {
    const N = await niveles(await p.evaluar('__sonido()'), carpeta), n2 = (v) => v.toFixed(2).replace('.', ',');
    for (const e of info.escenas) {
      console.log(`${e.nombre}  ${n2(e.inicio)} a ${n2(e.fin)}`);
      const hay = [...textos.filter((x) => x.escena === e.nombre && x.t0 >= e.inicio - 1e-6 && x.t0 < e.fin).map((x) => [x.t0, `${n2(x.t0)} a ${n2(x.t1)}  ${x.quien ? x.quien + ': ' : ''}"${x.texto}"`]), ...N.lista.filter((s) => s.t >= e.inicio - 1e-6 && s.t < e.fin).map((s) => [s.t, `${n2(s.t)}${s.fondo && s.hasta ? ` a ${n2(s.hasta)}` : ''}  (${s.nombre}, volumen ${s.volumen})`])];
      for (const [, x] of hay.sort((a, b) => a[0] - b[0])) console.log('   ' + x);
    }
  }

  /* ---- hoja ---- */
  if (!op['solo-revision'] && !op.tiempos) {
    let tiempos = pedidos;
    if (!tiempos) {
      const esc = op.escena ? info.escenas.filter((e) => e.nombre === op.escena) : info.escenas;
      if (!esc.length) throw new Error(`No hay ninguna escena "${op.escena}". Escenas: ${info.escenas.map((e) => e.nombre).join(', ')}.`);
      tiempos = momentos(esc, textos, Number(op.max) || Math.min(29, Math.max(14, Math.ceil(esc.reduce((s, e) => s + e.fin - e.inicio, 0)))));
      if (cada) { tiempos = []; for (const e of esc) for (let t = e.inicio + 0.04; t < e.fin; t += cada) tiempos.push(t); }
    }
    if (op.zonas) await p.evaluar('__zonas()');
    if (op.mudo) await p.evaluar("document.documentElement.classList.add('mudo')");
    const fotos = [];
    for (const t of tiempos) { await p.evaluar(`__irA(${t})`); fotos.push({ t, b: (await p.foto({ calidad: 88 })).toString('base64') }); }
    if (op.zonas) await p.evaluar("document.getElementById('zonas').remove()");
    const tapa = async () => { await p.evaluar('__tapa()'); const f = { t: info.portada.en, portada: true, b: (await p.foto({ calidad: 88 })).toString('base64') }; await p.evaluar('__destapa()'); return f; };
    // de cerca: la portada y los momentos con mas dibujo (los que mas pesan), porque en la hoja chica no se ve un ojo de mas ni un pedazo suelto
    const cerca = [];
    if (normal && !op.zonas) {
      const elegidos = [], quedan = info.portada ? 2 : 3;
      for (const f of [...fotos].sort((a, b) => b.b.length - a.b.length)) if (elegidos.length < quedan && elegidos.every((x) => Math.abs(x - f.t) > info.dura / 8) && !(info.portada && Math.abs(info.portada.en - f.t) < 0.6)) elegidos.push(f.t);
      await p.tamano(1080, 1920, 0.6);
      if (info.portada) cerca.push(await tapa());
      for (const t of elegidos.sort((a, b) => a - b)) { await p.evaluar(`__irA(${t})`); cerca.push({ t, b: (await p.foto({ calidad: 90 })).toString('base64') }); }
      await p.tamano(1080, 1920, k);
    }
    if (info.portada && normal) fotos.unshift(await tapa());
    const nombre = (t) => info.escenas.filter((e) => t >= e.inicio - 1e-6).pop()?.nombre || '';
    const porHoja = cada ? 24 : fotos.length > 20 ? 15 : 20, hojas = [], deEscena = op.escena ? '-' + String(op.escena).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '') : '', base = typeof op.nombre === 'string' ? op.nombre.replace(/[^\w-]+/g, '-') : (cada ? 'paso' : pedidos || op.escena ? 'cuadros' : op.mudo ? 'hoja-muda' : 'hoja') + deEscena;
    const arma = async (tanda, cols, ancho, archivo) => {
      const hoja = await mesa, alto = Math.floor(ancho * (16 / 9)), filas = Math.ceil(tanda.length / cols);
      await hoja.tamano(cols * (ancho + 12) + 12, filas * (alto + 44) + 12, 1);
      await hoja.ir('data:text/html,<meta charset=utf-8><body></body>');
      await hoja.evaluar(`document.body.style.cssText='margin:0;padding:6px;background:#1d1815;display:grid;grid-template-columns:repeat(${cols},${ancho}px);gap:12px;font:600 19px Segoe UI,Arial,sans-serif;color:#ffe9c9;box-sizing:border-box'`);
      // el alto va recortado al entero: la ultima linea de una foto con alto partido trae restos de la primera
      for (const x of tanda) await hoja.evaluar(`(async()=>{const d=document.createElement('div');const i=new Image();i.src='data:image/jpeg;base64,${x.b}';i.style.cssText='width:${ancho}px;height:${alto}px;object-fit:cover;object-position:top;display:block;border-radius:6px';await i.decode();d.append(i);const s=document.createElement('div');s.style.cssText='padding:5px 2px 0;white-space:nowrap;overflow:hidden';s.textContent=${JSON.stringify(x.portada ? `PORTADA (${x.t.toFixed(2)}s)` : `${x.t.toFixed(2)}s  ${nombre(x.t)}`)};d.append(s);document.body.append(d)})()`);
      const destino = join(carpeta, 'salida', archivo); writeFileSync(destino, await hoja.foto({ calidad: 90 })); return destino;
    };
    armado = (async () => { // mientras tanto sigue la revision
    for (let de = 0; de < fotos.length; de += porHoja) { const tanda = fotos.slice(de, de + porHoja); hojas.push(await arma(tanda, grande ? tanda.length : Math.min(cada ? 8 : 5, tanda.length), anchoMini, cada || hojas.length ? `${base}-${hojas.length + 1}.jpg` : `${base}.jpg`)); }
    for (let n = hojas.length + 1; existsSync(join(carpeta, 'salida', `${base}-${n}.jpg`)); n++) rmSync(join(carpeta, 'salida', `${base}-${n}.jpg`)); // las de una pasada anterior mas larga
    console.log(`${hojas.length > 1 ? 'Hojas' : 'Hoja'} de cuadros: ${hojas.join('\n  ')}  (${hojas.length > 1 ? 'abrilas y miralas' : 'abrila y mirala'} antes de seguir)`);
    if (cerca.length) console.log(`De cerca: ${await arma(cerca, cerca.length, 648, 'de-cerca.jpg')}  (${info.portada ? 'la portada y ' : ''}lo mas cargado, a los ${cerca.filter((x) => !x.portada).map((x) => seg(x.t)).join(' y ')}: abrila tambien, que aca se ve lo que la hoja chica esconde)`);
    if (op.mudo) console.log('Sin leer nada: se entiende quien quiere que, que sale mal y como termina? Donde no se entienda falta imagen: un gesto mas grande, un objeto, un ruido dibujado, otro plano.');
    if (tiempos.afuera) console.log(`No entraron ${tiempos.afuera} textos: con --max ${tiempos.length + tiempos.afuera} salen todos.`);
    if (pedidos || cada || op.mudo) console.log('Esto no revisa nada: antes de renderizar corre cuadros.mjs sin --en, --cada ni --mudo.');
    })(); armado.catch(() => {});
  }

  /* ---- revision ---- */
  if (!op['solo-hoja'] && !pedidos && !cada && !op.mudo && !op.tiempos) {
    await p.evaluar("document.documentElement.classList.add('corriendo')"); // para medir alcanza el dibujo limpio, que es mas rapido
    const mal = [], ojo = [], z = info.zona, W = info.ancho, H = info.alto;
    await p.evaluar(`window.__px=async(b)=>{const i=new Image();i.src='data:image/jpeg;base64,'+b;await i.decode();const c=new OffscreenCanvas(i.width,i.height),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);return g.getImageData(0,0,i.width,i.height)};
      window.__lum=(r,g,b)=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
      window.__dif=async(b)=>{const d=await __px(b);let s=0;if(window.__ant)for(let i=0;i<d.data.length;i+=4)s+=Math.abs(d.data[i]-__ant.data[i])+Math.abs(d.data[i+1]-__ant.data[i+1])+Math.abs(d.data[i+2]-__ant.data[i+2]);const r=window.__ant?s/(d.data.length*.75):null;window.__ant=d;return r};
      window.__parecido=async(b,col)=>{const d=(await __px(b)).data,m=/([\\d.]+), ([\\d.]+), ([\\d.]+)/.exec(col);if(!m)return 0;let n=0,s=0;for(let i=0;i<d.length;i+=16){n++;if(Math.sqrt(2*(d[i]-m[1])**2+4*(d[i+1]-m[2])**2+3*(d[i+2]-m[3])**2)<95)s++}return s/n};
      window.__contraste=async(b,col)=>{const d=(await __px(b)).data,m=/([\\d.]+), ([\\d.]+), ([\\d.]+)/.exec(col),L=m?__lum(+m[1],+m[2],+m[3]):0;const cs=[];for(let i=0;i<d.length;i+=16){const l=__lum(d[i],d[i+1],d[i+2]);cs.push((Math.max(l,L)+.05)/(Math.min(l,L)+.05))}cs.sort((a,b)=>a-b);return cs[Math.floor(cs.length*.2)]}`);
    const mini = (r, e) => p.foto({ calidad: 80, recorte: { x: r.x, y: r.y, width: r.w, height: r.h, scale: e } }).then((b) => b.toString('base64'));
    const cajas = [], chicos = new Set(), tapados = new Set();
    for (const x of textos) {
      const dura = x.t1 - x.t0, t = x.t0 + Math.max(0.05, Math.min(dura * 0.7, dura - 0.2));
      await p.evaluar(`__irA(${t})`);
      const c = await p.evaluar(`__caja(${x.i})`), q = `"${x.texto.length > 42 ? x.texto.slice(0, 40) + '...' : x.texto}" (${x.escena}, ${seg(x.t0)})`;
      cajas.push({ ...x, c, q });
      const ruido = x.tipo === 'ruido', b = ruido ? { arriba: 0, abajo: 0, izq: 0, der: 0 } : z; // el ruido es dibujo: puede salir de la zona, no de la pantalla
      const f = [[b.arriba - c.y, 'arriba'], [c.y + c.h - (H - b.abajo), 'abajo'], [b.izq - c.x, 'a la izquierda'], [c.x + c.w - (W - b.der), 'a la derecha']].filter(([n]) => n > 6);
      if (f.length && ruido) ojo.push(`El ruido ${q} se corta contra el borde: movelo o achicalo (alto).`);
      else if (f.length) mal.push(`Texto fuera de la zona segura: ${q} se pasa ${f.map(([n, l]) => `${Math.round(n)} px ${l}`).join(' y ')}. La app lo tapa: movelo o achicalo.`);
      const cps = x.texto.length / dura;
      if (cps > 21 && !x.rapido) mal.push(`No se llega a leer: ${q} pide ${cps.toFixed(0)} letras por segundo (maximo 17). Dale ${(0.35 + x.texto.length / 17).toFixed(1).replace('.', ',')} s o acorta la frase.`);
      if (x.leida && !x.rapido && x.t1 - x.leida < Math.min(0.9, Math.max(0.36, 0.34 + x.texto.length * 0.012))) ojo.push(`${q} se ve completa solo ${seg(Math.max(0, x.t1 - x.leida))}: las palabras aparecen de a una y no se llega a leer. Dale mas queda o acorta la frase.`);
      if (x.letra < (x.tipo === 'globo' && x.estilo !== 'susurro' ? 60 : 46)) ojo.push(`Letra chica (${x.letra} px): ${q}. En el celular cuesta leerla; acorta el texto.`);
      if ((x.estilo === 'mano' || x.estilo === 'titulo') && c.visible) {
        await p.evaluar(`__ocultarTexto(${x.i},true)`);
        const k2 = await p.evaluar(`__contraste('${await mini({ x: Math.max(0, c.x), y: Math.max(0, c.y), w: Math.max(8, c.w), h: Math.max(8, c.h) }, 0.4)}','${c.color}')`), fu = c.fuerte && c.fuerte.w > 4 ? c.fuerte : null;
        const k3 = fu ? await p.evaluar(`__${x.estilo === 'mano' ? 'contraste' : 'parecido'}('${await mini({ x: Math.max(0, fu.x), y: Math.max(0, fu.y), w: Math.max(8, fu.w), h: Math.max(8, fu.h) }, 0.6)}','${fu.color}')`) : null;
        await p.evaluar(`__ocultarTexto(${x.i},false)`);
        if (k3 !== null && (x.estilo === 'mano' ? k3 < 2.5 : k3 > 0.5)) ojo.push(`Lo resaltado ("${fu.dice}") es casi del color de lo que tiene detras y se pierde: ${q}. Sacale los asteriscos, corrilo o usa el estilo placa.`);
        if (x.estilo === 'titulo') { if (k2 < 1.3) ojo.push(`El titulo ${q} tiene casi el mismo color que el fondo: se sostiene solo por el borde. Pasale color, o corrilo.`); }
        else if (k2 < 3) mal.push(`Poco contraste (${k2.toFixed(1)} a 1, minimo 3): ${q}. Cambia el color o usa el estilo placa.`);
      }
      let cubre = x.quien ? await p.evaluar(`window.__tapadas ? __tapadas(${JSON.stringify(x.quien)}) : []`) : [];
      if (cubre.length > 1 && !cubre[0].corta === !cubre[1].corta) cubre = [{ ...cubre[0], que: 'la cara' }];
      for (const r of cubre) {
        const clave = x.quien + x.escena + r.que; if (tapados.has(clave)) continue; tapados.add(clave);
        ojo.push(r.corta ? `A ${x.quien} el borde de la pantalla le corta ${r.que} cuando dice ${q}. Subilo o aleja la camara.` : `A ${x.quien} no se le ve${r.que === 'los ojos' ? 'n' : ''} ${r.que} cuando dice ${q}: ${r.que === 'los ojos' ? 'los' : 'la'} tapa ${r.quien}. ${r.quien === 'su propia mano' ? 'Cambia la pose.' : 'Subilo, cambia la capa, o acerca la camara en vez de agrandarlo.'}`);
      }
      const act = await p.evaluar('__actores()');
      for (const a of act) {
        const cx = a.x + a.w / 2, cy = a.y + a.h / 2, m = c.marco || c, seVe = (d, tope) => Math.min(tope, d[0] + d[1]) - Math.max(0, d[0]);
        const tapa = (r) => Math.max(0, Math.min(m.x + m.w, r.x + r.w) - Math.max(m.x, r.x)) * Math.max(0, Math.min(m.y + m.h, r.y + r.h) - Math.max(m.y, r.y)) / (r.w * r.h);
        if (a.sinCara) { // no hay cara que tapar, pero si es quien habla se le tiene que ver algo
          if (x.quien === a.nombre && a.nucleo && tapa(a.nucleo) > 0.35) ojo.push(`${q} tapa a ${a.nombre}, que es quien habla: pasale lugar: [x, y] (el centro del globo) o correlo.`);
        }
        else if (tapa(a) > 0.1) mal.push(`Texto tapando una cara: ${q} cubre ${Math.round(tapa(a) * 100)}% de la cara de ${a.nombre}. Corre el texto (lugar, y) o al actor.`);
        else if (a.sombrero && tapa(a.sombrero) > 0.3) ojo.push(`${q} tapa lo que ${a.nombre} lleva en la cabeza. Si importa para la historia, corre el globo.`);
        if (x.quien === a.nombre && !a.sinCara && a.w < 185) chicos.add(`${a.nombre} se ve chico cuando habla en ${x.escena} (cara de ${Math.round(a.w)} px de ancho, conviene mas de 200): subi la escala o acerca la camara.`);
        if (a.habla && x.quien === a.nombre && (a.sinCara ? seVe([a.x, a.w], W) < 90 || seVe([a.y, a.h], H) < 90 : cx < 30 || cx > W - 30 || cy < 60 || cy > H - 60)) mal.push(`${a.nombre} habla fuera de cuadro en ${q}. Move la camara o al actor; si a proposito no se ve, que lo diga e.narra(texto, { voz: ${a.nombre.toLowerCase()} }).`);
      }
    }
    for (const x of cajas) x.c = { ...x.c, ...(x.c.marco || {}) }; // de aca en mas cuenta el globo entero, no solo su texto
    for (let i = 0; i < cajas.length; i++) for (let j = i + 1; j < cajas.length; j++) {
      const a = cajas[i], b = cajas[j], junto = Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0);
      if (junto < 0.15) continue;
      const sx = Math.min(a.c.x + a.c.w, b.c.x + b.c.w) - Math.max(a.c.x, b.c.x), sy = Math.min(a.c.y + a.c.h, b.c.y + b.c.h) - Math.max(a.c.y, b.c.y);
      if (sx > 8 && sy > 8 && (sx * sy) / Math.min(a.c.w * a.c.h, b.c.w * b.c.h) > 0.04) (junto > 0.32 ? mal : ojo).push(`Textos encimados: ${a.q} y ${b.q} durante ${seg(junto)}. Corre uno, o acorta queda en el primero.`);
    }
    ojo.push(...chicos);
    // las plantillas estan en rioplatense: donde no se vosea, no puede quedar nada
    const de = await p.evaluar('window.MARCA ? { trato: MARCA.trato || "", pais: MARCA.pais || "" } : null');
    if (de && /^(tu|usted)/.test(de.trato)) {
      const l = cajas.map((x) => [x, voseo(x.texto, de.pais)]).filter(([, m]) => m);
      if (l.length) ojo.push(`Quedo voseo y ${de.pais ? `en ${de.pais}` : 'este negocio'} ${de.pais ? 'el negocio trata' : 'trata'} de ${de.trato === 'tu' ? 'tú' : de.trato}: ${l.slice(0, 5).map(([x, m]) => `"${m}" en ${x.q}`).join('; ')}${l.length > 5 ? ` y ${l.length - 5} mas` : ''}. Escribilo como se habla ahi.`);
    }
    // del giro en adelante cada frase carga el chiste: necesita mas aire que el resto
    const apuradas = cajas.filter((x) => x.tipo === 'globo' && !x.rapido && x.leida && x.t0 > info.dura * 0.6 && x.t1 - x.leida < 0.7);
    if (apuradas.length) ojo.push(`Del giro en adelante ${apuradas.length > 1 ? 'estas frases quedan completas' : 'esta frase queda completa'} menos de 0,7 s: ${apuradas.slice(0, 4).map((x) => `${x.q} ${seg(Math.max(0, x.t1 - x.leida))}`).join('; ')}. Si es el remate, dale queda: 0.8, y sacaselo a otro lado.`);
    if (/tik/i.test(op.red)) { // ahi la columna de botones es mas ancha: desde y=840 llega hasta x=780
      const l = cajas.filter((x) => x.tipo !== 'ruido' && x.c.y + x.c.h > 860 && x.c.x + x.c.w > 792);
      if (l.length) ojo.push(`En TikTok los botones (de y=840 para abajo, desde x=780) tapan el final de ${l.slice(0, 4).map((x) => `${x.q}, que llega a x=${Math.round(x.c.x + x.c.w)}`).join('; ')}${l.length > 4 ? ` y ${l.length - 4} mas` : ''}. Hacelos mas angostos, corrilos a la izquierda o subilos.`);
    } else if (op.red) ojo.push(`--red solo conoce tiktok; con las demas alcanza la zona segura que ya se revisa.`);
    // portada: titulo a la vista en todas las grillas y sin tapar a nadie
    if (!info.portada) ojo.push("Sin portada: agrega portada: { en: segundo, titulo: 'Dos o *tres* palabras' } en historia({...}). Es lo que se ve en la grilla del perfil.");
    else {
      const r = await p.evaluar('__tapa()');
      if (r) {
        if (r.y < 414 || r.y + r.h > 1506) mal.push(`El titulo de la portada se recorta en la grilla: tiene que quedar entre y 420 y 1500 (esta de ${Math.round(r.y)} a ${Math.round(r.y + r.h)}).`);
        await p.evaluar('__tapaSinLetra(true)');
        for (const [z, que] of [[r, 'El titulo de la portada'], [r.fuerte, r.fuerte && `Lo resaltado de la portada ("${r.fuerte.dice}")`]]) if (z && z.w > 4) { const igual = await p.evaluar(`__parecido('${await mini({ x: Math.max(0, z.x), y: Math.max(0, z.y), w: z.w, h: z.h }, 0.4)}','${z.color}')`); if (igual > 0.5) ojo.push(`${que} es casi del mismo color que lo que tiene detras: en la grilla, que se ve chiquita, no se lee. Movelo (y), elegi otro segundo (en) u otra escena.`); }
        await p.evaluar('__tapaSinLetra(false)');
        if (r.pisa) ojo.push(`El titulo de la portada cae encima de "${r.pisa}", que esta escrito en el dibujo: movelo (y) o elegi otra escena.`);
        for (const a of (await p.evaluar('__actores()')).filter((y) => !y.sinCara)) { const s = Math.max(0, Math.min(r.x + r.w, a.x + a.w) - Math.max(r.x, a.x)) * Math.max(0, Math.min(r.y + r.h, a.y + a.h) - Math.max(r.y, a.y)) / (a.w * a.h); if (s > 0.1) mal.push(`El titulo de la portada cubre ${Math.round(s * 100)}% de la cara de ${a.nombre}: elegi otro segundo (en) o movelo (y).`); }
      }
      for (const a of (await p.evaluar('__actores()')).filter((y) => !y.sinCara && y.w > 110)) { const c = (await p.evaluar(`window.__tapadas ? __tapadas(${JSON.stringify(a.nombre)}) : []`)).find((x) => !x.corta && x.que === 'los ojos'); if (c) ojo.push(`En la portada a ${a.nombre} no se le ven los ojos: los tapa ${c.quien}. Elegi otro segundo (en) u otra escena.`); }
      await p.evaluar('__destapa()');
    }
    // movimiento: compara cuadros chicos. El principio se mira el doble de fino y con menos paciencia: ahi se decide si la gente se queda
    const PRINCIPIO = 6, tramos = [], todo = { x: 0, y: 0, w: W, h: H }, negocio = { veces: 0 }, munecos = new Map(), flota = new Map(), letreros = new Map(), dibujos = new Map(), filos = new Map(), bocas = new Map(), planos = [], encuadres = []; let hayNegocio = false, quieto = 0, arranque = 0, plano = null, caraMax = 0, conCara = 0, grandes = 0; const cimas = [];
    // el mismo encuadre: el mismo fondo y las mismas caras en el mismo lugar y del mismo tamano, aunque sea otra escena
    const mismo = (a, b) => {
      if (a.fondo !== b.fondo) return false;
      if (!a.caras.length || !b.caras.length) return a.caras.length === b.caras.length && Math.abs(a.zoom / b.zoom - 1) < 0.15 && Math.hypot(a.x - b.x, a.y - b.y) * a.zoom < 170;
      const [m, n] = a.caras.length <= b.caras.length ? [a.caras, b.caras] : [b.caras, a.caras];
      return n.length - m.length < 2 && m.every((c) => n.some((d) => Math.hypot(c[0] - d[0], c[1] - d[1]) < 150 && Math.max(c[2], d[2]) / Math.min(c[2], d[2]) < 1.25));
    };
    const cierraTramo = (fin) => { if (quieto >= (fin <= PRINCIPIO ? 0.75 : 2.5)) tramos.push([fin - quieto, fin]); quieto = 0; };
    for (let t = 0; t < info.dura; t += t < PRINCIPIO ? 0.25 : 0.5) {
      await p.evaluar(`__irA(${t})`);
      const d = await p.evaluar(`__dif('${await mini(todo, 0.3)}')`), fino = t <= PRINCIPIO, dt = fino ? 0.25 : 0.5;
      if (d !== null) {
        if (t <= 0.5) arranque += d;
        if (t === 0.5 && arranque < 1.6) mal.push('Arranque lento: casi nada cambia en el primer medio segundo. El gancho tiene que verse en movimiento desde el cuadro cero.');
        if (d < (fino ? 1.9 : 0.9)) quieto += dt; else cierraTramo(t - dt);
      }
      const aca = (info.escenas.filter((x) => t >= x.inicio - 1e-6).pop() || {}).nombre;
      const estan = await p.evaluar('__actores()');
      for (const a of estan) if (a.muneco) { const q = `${a.nombre}|${aca}`; munecos.set(q, (munecos.get(q) || 0) + dt); }
      for (const a of estan) if (a.habla && !a.sinCara) { // no alcanza con mirar un instante de la frase: algo que pasa volando tambien tapa
        const linea = textos.find((x) => x.quien === a.nombre && t >= x.t0 - 0.05 && t <= x.t1), q = `${a.nombre}|${linea ? linea.i : aca}`, v = bocas.get(q) || { n: 0, tapa: [], linea, quien: a.nombre, donde: aca }; v.n++;
        const c = (await p.evaluar(`__tapadas(${JSON.stringify(a.nombre)})`)).filter((r) => !r.corta); if (c.length) v.tapa.push({ t, ...c[0] }); bocas.set(q, v);
      }
      if ((t * 2) % 1) continue;
      { const se = await p.evaluar('window.__negocio ? __negocio() : null'); if (se !== null) { hayNegocio = true; if (se) { negocio.veces++; negocio.desde ??= t; } } }
      for (const r of await p.evaluar('window.__escritos ? __escritos() : []')) { const q = `${r.texto}|${aca}`, v = dibujos.get(q) || { n: 0, entero: 0, medio: 0, app: 0, tapa: '', sale: 0 }; v.n++; if (r.visto > 0.99) { v.entero++; if (r.app) { v.app++; if (!v.pasa || r.app[1] < v.pasa[1]) v.pasa = r.app; } } else if (r.visto > 0.1) { v.medio++; v.tapa = r.tapa; } v.sale = Math.max(v.sale, r.sale); dibujos.set(q, v); }
      for (const r of await p.evaluar('window.__asoman ? __asoman() : []')) { const q = `${r.quien}|${r.lado}|${aca}`, v = filos.get(q) || { n: 0, px: 0, t }; v.n++; v.px = Math.max(v.px, r.px); filos.set(q, v); }
      for (const n of await p.evaluar('window.__flotando ? __flotando() : []')) { const q = `${n}|${(info.escenas.filter((x) => t >= x.inicio - 1e-6).pop() || {}).nombre}`; flota.set(q, (flota.get(q) || 0) + 1); }
      for (const r of await p.evaluar('window.__rotulos ? __rotulos() : []')) { const q = `${r.quien}|${r.texto}|${(info.escenas.filter((x) => t >= x.inicio - 1e-6).pop() || {}).nombre}`, v = letreros.get(q) || { entero: 0, medio: 0, tapa: '', ropa: r.ropa }; if (r.visto > 0.99) v.entero++; else if (r.visto > 0.1) { v.medio++; v.tapa = r.tapa; } letreros.set(q, v); }
      const pl = await p.evaluar('window.__plano ? __plano() : null');
      if (pl) { // cambia el plano si cambia el lugar, la luz o el encuadre
        if (!plano || pl.lugar !== plano.lugar || Math.abs(pl.zoom / plano.zoom - 1) > 0.12 || Math.hypot(pl.x - plano.x, pl.y - plano.y) * pl.zoom > 150) { if (plano) plano.hasta = t; plano = { ...pl, desde: t, hasta: info.dura }; planos.push(plano); }
        if (pl.caras) { const e = encuadres.find((x) => mismo(x, pl)); if (e) { e.veces++; e.escenas.add(pl.escena); } else encuadres.push({ ...pl, veces: 1, escenas: new Set([pl.escena]) }); }
        if (pl.cima !== null && pl.cima !== undefined) cimas.push([pl.cima, pl.escena]);
        if (pl.cara) { conCara++; if (pl.cara > 300) grandes++; caraMax = Math.max(caraMax, pl.cara); }
      }
    }
    cierraTramo(info.dura);
    await armado;
    for (const [a, b] of tramos) ojo.push(b <= PRINCIPIO ? `Al principio no pasa nada entre ${seg(a)} y ${seg(b)}, y ahi se va la gente: adelanta lo que sigue (pausa, queda, luego) o suma un gesto.` : `Tramo quieto entre ${seg(a)} y ${seg(b)}: agrega un gesto, un corte de camara o recorta.`);
    // un corto que se ve siempre igual aburre aunque el guion sea bueno
    for (const x of planos) if (x.hasta - x.desde > 6.4) ojo.push(`Mismo plano durante ${seg(x.hasta - x.desde)} (${x.escena}, de ${seg(x.desde)} a ${seg(x.hasta)}): acerca la camara a una cara, corta a otro angulo o cambia la luz.`);
    const total = encuadres.reduce((s, x) => s + x.veces, 0), vale = encuadres.filter((x) => x.veces > 1 || info.dura < 12), rep = [...encuadres].sort((a, b) => b.veces - a.veces)[0], parte = rep ? rep.veces / total : 0, pide = Math.round(info.dura / 5);
    for (const [q, s] of munecos) if (s >= 1.4) { const [quien, donde] = q.split('|'); ojo.push(`${quien} esta ${seg(s)} de cerca, callado y con los brazos colgando ("${donde}"): parece un muñeco. Dale algo que hacer: una pose (muestra, jarra, tapaBoca, pensando) o algo en la mano.`); }
    if (hayNegocio) {
      console.log(`Nombre del negocio: ${negocio.desde === undefined ? 'no se llega a leer entero' : `se lee entero desde ${seg(negocio.desde)}, ${seg(negocio.veces / 2)} en total`}.`);
      if (info.dura > 12 && (negocio.desde === undefined || negocio.desde > info.dura * 0.5)) ojo.push(`El nombre del negocio ${negocio.desde === undefined ? 'no se llega a leer entero en todo el video' : `recien se lee a los ${seg(negocio.desde)}`}: el que se va antes no sabe de quien es. Ponelo entero en un plano del principio, como parte del lugar: el rotulo del salon, la pizarra, la puerta.`);
    }
    if (rep) console.log(`Encuadres: ${vale.length} distintos en ${seg(info.dura)}; el que mas se repite ocupa ${Math.round(parte * 100)}%.`);
    if (rep && parte > 0.4 && info.dura > 10) ojo.push(`Un mismo encuadre ocupa el ${Math.round(parte * 100)}% del video (${seg(rep.veces / 2)}, en ${[...rep.escenas].join(', ')}): aunque cambien las caras, se ve siempre igual. Mira alguna de esas escenas desde otro lado: por encima del hombro, de muy cerca, desde atras, un detalle.`);
    else if (rep && vale.length < pide && info.dura > 10) ojo.push(`Hay ${vale.length} encuadres distintos en ${seg(info.dura)} y conviene llegar a ${pide}: cambia desde donde se mira en cada escena.`);
    const bajos = cimas.filter(([y]) => y > 790), dondeBajos = [...new Set(bajos.map(([, e]) => e))]; if (process.env.VER_CIMAS) console.log('cimas', JSON.stringify(cimas));
    if (info.dura > 10 && bajos.length > cimas.length * 0.35) ojo.push(`Arriba sobra pared en el ${Math.round((bajos.length / cimas.length) * 100)}% del video (${dondeBajos.join(', ')}): todos quedan chicos y abajo. Pone e.encuadra([quienes hablan]) despues de ubicarlos, que acerca la camara sola; si son tres o mas en fila, para uno atras y mas arriba.`);
    const leidoYa = new Set([...letreros].filter(([, v]) => v.entero && v.ropa).map(([q]) => q.split('|').slice(0, 2).join('|'))); // la ropa se repite en todas las escenas: alcanza con leerla una vez
    const cortados = new Map(); for (const [q, v] of letreros) if (v.medio > 1 && !v.entero && !(v.ropa && leidoYa.has(q.split('|').slice(0, 2).join('|')))) { const [n, x, e] = q.split('|'), k = `${n}|${e}|${v.tapa}`; cortados.set(k, [...(cortados.get(k) || []), x]); }
    for (const [k, l] of cortados) { const [n, e, tapa] = k.split('|'); ojo.push(`Lo que lleva escrito ${n} ("${l.join(' ')}") no se ve entero nunca en ${e}: ${tapa === 'el borde' ? 'lo corta el borde' : `lo tapa ${tapa}`}. Si es una pista, que se lea entera al mostrarla y al revelarla.`); }
    for (const [q, v] of dibujos) {
      const [x, e] = q.split('|'), que = `"${x}", escrito en un dibujo de ${e},`;
      if (v.sale > 8) ojo.push(`${que} se sale ${Math.round(v.sale)} px de su papel: achica la letra o agranda el dibujo.`);
      if (v.medio > 1 && !v.entero) ojo.push(`${que} no se ve entero nunca: ${v.tapa === 'el borde' ? 'lo corta el borde' : `lo tapa ${v.tapa}`}.`);
    }
    const leidos = new Set([...dibujos].filter(([, v]) => v.entero > v.app).map(([q]) => q.split('|')[0])), tapadosApp = new Map();
    for (const [q, v] of dibujos) { const [x, e] = q.split('|'); if (v.app && !leidos.has(x) && x.length > 2 && !tapadosApp.has(x)) tapadosApp.set(x, `${e}${v.pasa ? `, se pasa ${v.pasa[1]} px ${v.pasa[0]}` : ''}`); }
    if (tapadosApp.size) ojo.push(`Escrito en dibujos y nunca en la zona libre: ${[...tapadosApp].slice(0, 4).map(([x, e]) => `"${x}" (${e})`).join(', ')}${tapadosApp.size > 4 ? ` y ${tapadosApp.size - 4} mas` : ''}. Ahi las apps ponen botones y textos. Si hace falta leerlo para entender, llevalo a x 120-888, y 288-1248; se ve con --zonas.`);
    for (const [q, v] of filos) if (v.n > 2) { const [n, lado, e] = q.split('|'); ojo.push(`En ${e} asoma ${v.px > 56 ? 'un pedazo sin cara' : 'un filito'} de ${n} (${v.px} px) por el borde ${lado}: sacalo de ese plano (seVa('nada')), corre la camara o mostralo mas.`); }
    for (const v of bocas.values()) { // la primera pasada ya aviso si estaba tapada en el instante que miro
      if (!v.tapa.length || (v.tapa.length < 2 && v.n > 2) || [...tapados].some((c) => c.startsWith(v.quien + v.donde))) continue;
      tapados.add(v.quien + v.donde + v.tapa[0].que); ojo.push(`A ${v.quien} se le tapa ${v.tapa[0].que === 'la boca' ? 'la boca' : 'la mirada'} mientras habla${v.linea ? ` ("${v.linea.texto.slice(0, 40)}")` : ''}, a los ${seg(v.tapa[0].t)}: ${v.tapa[0].quien === 'su propia mano' ? 'es su propia mano, cambia la pose' : `es ${v.tapa[0].quien}, corrilo o cambiale la capa`}.`);
    }
    if (caraMax && caraMax < 330) ojo.push(`Nunca hay un primer plano: la cara mas grande ocupa ${Math.round((caraMax / W) * 100)}% del ancho. En el momento mas fuerte llevala a 35% o mas (e.corteA(actor, { zoom: 1.8 })).`);
    else if (conCara > 8 && grandes / conCara < 0.25) ojo.push(`Los personajes se ven chicos casi todo el tiempo (cara grande en ${Math.round((grandes / conCara) * 100)}% de los cuadros): en un celular la historia se cuenta con las caras. Acerca la camara o subi la escala.`);
    for (const [q, veces] of flota) if (veces > 1) { const [quien, e] = q.split('|'), [n, suelo] = quien.split('#'); if (suelo) { ojo.push(`${n} tiene los pies en la pared en ${e} y parece que flota: en ese decorado el piso empieza en y=${suelo}. Bajalo; para que quede lejos alcanza con achicarlo.`); continue; } ojo.push(`A ${n} se le ve el corte de abajo en ${e} y parece que flota: bajalo hasta que lo tape el mostrador o el borde de la pantalla, o dale piernas: true.`); }
    // lo que no hace ruido al fallar: opciones mal escritas, sonidos que no existen, musica que se corta, voces mezcladas
    for (const [a, nivel] of await p.evaluar('window.__avisos ? __avisos() : []')) (nivel === 'ojo' ? ojo : mal).push(a);
    const son = await p.evaluar('__sonido()'), nombres = (l) => [...new Set(l)];
    for (const [que, usados, hay] of [['El sonido', nombres(son.sonidos.map((s) => s.nombre)), Object.keys(EFECTOS)], ['La musica', nombres(son.musica.map((m) => m.animo)), Object.keys(animos())]]) for (const n of usados) {
      if (/[\\/.]/.test(n)) { if (!existsSync(join(carpeta, n))) mal.push(`${que} "${n}" no esta en la carpeta de la historia.`); } else if (!hay.includes(n)) mal.push(`${que} "${n}" no existe. Hay: ${hay.join(', ')}.`);
    }
    if (!mal.length || !mal.some((m) => m.startsWith('El sonido'))) ojo.push(...consejos(await niveles(son, carpeta)));
    const calla = son.musica.length ? Math.max(...son.musica.map((m) => m.fin)) : info.dura;
    if (info.dura - calla > 2.5) ojo.push(`La musica se corta a los ${seg(calla)} y no vuelve: el silencio sigue de una escena a la otra. Si no es a proposito, dale musica a la escena que sigue.`);
    const sinVoz = son.voces.filter((v) => !v.archivo && !(v.voz && v.voz.muda)); if (sinVoz.length && sinVoz.length < son.voces.length) ojo.push(`${sinVoz.length} de ${son.voces.length} lineas no tienen voz y van a salir mudas (la primera: ${sinVoz[0].quien}, "${sinVoz[0].texto}"). Pasa cuando se cambia una palabra despues: voz.mjs generar completa las que faltan.`); else if (sinVoz.length) console.log(`Sin voces todavia: ${sinVoz.length} lineas. Cuando el guion este cerrado, voz.mjs generar hace hablar a todos y cambia un poco los tiempos.`);
    if (!textos.some((x) => x.t0 <= 1.2)) ojo.push('No hay ningun texto en el primer segundo: la mayoria mira sin sonido y no va a entender el gancho.');
    if (info.maximo && info.dura > info.maximo + 0.04) {
      const largas = info.escenas.map((e) => { const u = Math.max(e.inicio, ...textos.filter((x) => x.escena === e.nombre).map((x) => Math.min(x.t1, e.fin))); return { e, d: e.fin - e.inicio, cola: e.fin - u }; }).sort((a, b) => b.d - a.d).slice(0, 3);
      mal.push(`Dura ${seg(info.dura)} y el maximo es ${seg(info.maximo)}: sobran ${seg(info.dura - info.maximo)}. Lo mas largo: ${largas.map(({ e, d, cola }) => `${e.nombre} ${seg(d)}${cola > 0.8 ? ` (${seg(cola)} despues del ultimo texto)` : ''}`).join(', ')}. Saca una linea, achica un luego o una pausa, o acorta el movimiento que estira la escena; --tiempos muestra que hay en cada segundo.`);
    }
    if (info.dura > 90) ojo.push(`Dura ${seg(info.dura)}. Para una mini historia conviene quedarse entre 15 y 60 s.`);
    if (info.dura < 8) ojo.push(`Dura ${seg(info.dura)}: cuesta contar algo con principio, vuelta y final.`);
    for (const a of new Set(p.avisos)) mal.push(`Error en la pagina: ${a}`);
    console.log(mal.length + ojo.length ? '' : 'Revision: sin problemas.');
    for (const m of mal) console.log('  MAL  ' + m);
    for (const m of ojo) console.log('  OJO  ' + m);
    if (mal.length) codigo = 2;
  }
  await armado;
} catch (e) { console.error('ERROR ' + e.message); for (const a of p.avisos.slice(0, 5)) console.error('  ' + a); codigo = 1; } finally { await Promise.all([p.cerrar(), mesa?.then((m) => m.cerrar(), () => {})]); }
process.exitCode = codigo;
