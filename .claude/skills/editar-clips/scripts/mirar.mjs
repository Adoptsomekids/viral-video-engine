#!/usr/bin/env node
// mirar.mjs: inventario del material y una hoja de cuadros por video, con el segundo escrito en cada uno, mas una con todas las fotos.
// Es la forma de VER lo que mandaron.
//   node mirar.mjs <video, foto o carpeta>... [--cada s] [--desde s --hasta s] [--en carpeta]
// Con --desde y --hasta mira de cerca un pedazo: sirve para elegir justo donde cortar.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { abrir } from './comun/chrome.mjs';
import { aImagen, aSdr, exigirFfmpeg, ffmpeg, medir } from './comun/ffmpeg.mjs';
import { analizar, juntar, leerPcm, queSuena } from './comun/habla.mjs';
import { ascii, comando, deAPocos, leerJson, materialDe, mostrar, nombres, num, numero, opciones, ruta } from './comun/util.mjs';

const USO = 'Uso: node mirar.mjs <video, foto o carpeta>... [--cada segundos] [--desde s --hasta s] [--en carpeta]';
const PASOS = [0.1, 0.2, 0.25, 0.5, 1, 1.5, 2, 3, 4, 5, 8, 10, 15, 20, 30, 60];

/* Donde esta lo importante en cada momento: [[desde, hasta, x]], con x de 0 a 100. C: lo que midio la pagina en cada cuadro (cuanto dibujo y cuanto
   movimiento hay en cada columna); w: que parte del ancho entra en vertical. Cambia solo si se gana bastante: un encuadre que baila es peor que uno corrido. */
function encuadres(C, tiempos, w, dura) {
  const N = C[0].forma.length, v = Math.round(N * w), L = N - v + 1, suma = (l) => l.reduce((a, b) => a + b, 0) || 1, CAMBIO = 0.6;
  const nota = C.map((_, t) => { // un cuadro solo no alcanza para saber que se mueve: mira tambien los de al lado
    const V = C.slice(Math.max(0, t - 2), t + 3), F = Array.from({ length: N }, (_, x) => V.reduce((s, c) => s + c.forma[x], 0)), M = F.map((_, x) => V.reduce((s, c) => s + c.mueve[x], 0)), sf = suma(F), sm = M.reduce((a, b) => a + b, 0), p = 0.8 * Math.min(1, sm / 1.5), col = F.map((x, i) => (x / sf) * (1 - p) + (sm ? (M[i] / sm) * p : 0));
    return Array.from({ length: L }, (_, a) => { let s = 0; for (let x = a; x < a + v; x++) s += col[x] * (1 - 0.6 * ((x + 0.5 - a - v / 2) / (v / 2)) ** 2); return s * (1 - 0.25 * Math.abs((a + v / 2) / N - 0.5)); }); // vale mas lo que queda en el medio de la ventana: en el borde se corta
  });
  let S = nota[0]; const de = [];
  for (let t = 1; t < nota.length; t++) { const m = S.indexOf(Math.max(...S)), d = [], q = S.map((x, a) => { const queda = x >= S[m] - CAMBIO; d.push(queda ? a : m); return (queda ? x : S[m] - CAMBIO) + nota[t][a]; }); de.push(d); S = q; }
  const lugar = [S.indexOf(Math.max(...S))]; for (let t = de.length - 1; t >= 0; t--) lugar.unshift(de[t][lugar[0]]);
  const r = []; lugar.forEach((a, t) => { const x = Math.round(((a + v / 2) / N) * 100), u = r[r.length - 1]; if (u && u[2] === x) return; const t0 = t ? +((tiempos[t - 1] + tiempos[t]) / 2).toFixed(2) : 0; if (u) u[1] = t0; r.push([t0, dura, x]); });
  return { tramos: r, cuadros: lugar.map((a) => Math.round(((a + v / 2) / N) * 100)) };
}
/* Oscuro no es "promedio bajo": una flor con fondo negro esta bien. Es que ni lo mas claro del cuadro llega a verse claro. Devuelve cuanta "luz" pedir
   para que eso se vea claro, con la misma cuenta que hace montaje.mjs al levantarla. */
function cuantaLuz(M) {
  const medio = (k) => M.map((x) => x[k]).sort((a, b) => a - b)[M.length >> 1] / 255, claro = medio('claro'), negro = Math.min(0.14, medio('negro')); if (claro > 0.39) return null;
  let luz = 1.2; while (luz < 2 && ((claro - negro) * luz * 1.9) ** (1 / (1 + (luz - 1) * 0.55)) < 0.7) luz = +(luz + 0.1).toFixed(1); return luz;
}

/* varios JPG pegados uno atras del otro, como los devuelve ffmpeg */
const jpgs = (b) => { const r = []; for (let i = b.indexOf('ffd8ff', 0, 'hex'); i >= 0; ) { const j = b.indexOf('ffd9ffd8ff', i, 'hex'); r.push(b.subarray(i, j < 0 ? b.length : j + 2).toString('base64')); i = j < 0 ? -1 : j + 2; } return r; };

async function mirar(p, video, nombre, sal, base, op, cerca) {
  const m = await medir(video); if (!m.tieneVideo || !m.dura) throw new Error('No tiene imagen o esta incompleto. Pedi que lo manden de nuevo, como archivo.');
  const horizontal = m.ancho > m.alto, desde = op.desde ?? 0, hasta = Math.min(m.dura, op.hasta ?? m.dura), largo = hasta - desde;
  if (largo <= 0) throw new Error(`El tramo pedido queda afuera: el video dura ${num(m.dura)} s.`);
  const porHoja = horizontal ? 20 : 18, cada = op.cada ?? PASOS.find((x) => largo / x <= porHoja) ?? largo / porHoja;
  let tiempos = []; for (let t = desde; t < hasta - 0.04; t += cada) tiempos.push(Math.min(t, Math.max(0, m.dura - 0.12)));
  if (tiempos.length > porHoja * 6) { tiempos = tiempos.slice(0, porHoja * 6); console.log(`Son muchos cuadros: van los primeros ${tiempos.length}. Para ver el resto usa --desde y --hasta.`); }
  const variable = (() => { const x = /([\d.]+) fps, ([\d.]+) tbr/.exec(m.crudo); return x ? Math.abs(x[1] - x[2]) / x[2] > 0.02 : false; })();

  // sonido: se decodifica una sola vez, para medir volumen y encontrar donde hablan
  let an = null, son = { hay: false };
  if (m.tieneAudio) {
    const y = await leerPcm(video), { texto } = await ffmpeg(['-i', video, '-map', '0:a:0', '-vn', '-af', 'ebur128=peak=sample', '-f', 'null', '-']), fin = texto.split('Summary').pop();
    an = analizar(y); const que = queSuena(y, an), habla = que === 'voz' ? juntar(an.tramos, 0.45) : [];
    son = { hay: true, suena: que, lufs: Number(/I:\s+(-?[\d.]+) LUFS/.exec(fin)?.[1] ?? -70), pico: Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(fin)?.[1] ?? -90), separacion: Math.round(an.contraste), habla: habla.map((t) => t.map((x) => +x.toFixed(2))), callado: habla.length ? +(m.dura - habla.reduce((s, [a, b]) => s + b - a, 0)).toFixed(1) : null };
  }
  // cuadros: se salta directo a cada segundo, sin leer el video entero. Si hay que recortar, van cinco seguidos: con ellos se ve que se mueve (una boca, una mano)
  const cols = horizontal ? 4 : 6, W = Math.floor((1560 - 12 * (cols + 1)) / cols), H = Math.round((W * m.alto) / m.ancho);
  const util = Math.min(m.ancho, (m.alto * 9) / 16), recorta = util / m.ancho < 0.92;
  const sacar = async (t) => jpgs((await ffmpeg(['-ss', t.toFixed(3), '-i', video, '-an', ...(recorta ? ['-t', '0.7', '-frames:v', '5'] : ['-frames:v', '1']), '-vf', `${recorta ? 'fps=8,' : ''}scale=${W * 2 > m.ancho ? W : Math.round(W * 1.3)}:-2:flags=area,${aSdr(m)}${aImagen(m)}`, '-c:v', 'mjpeg', '-q:v', '4', '-f', 'image2pipe', 'pipe:1'])).datos);
  const tandas = await deAPocos(tiempos, 3, async (t) => { const b = await sacar(t); return b.length ? b : sacar(Math.max(0, t - 0.4)); }), fotos = tandas.map((x) => x[0] || '');

  const hojas = [], medidas = await p.evaluar(`medirCuadros(${JSON.stringify(tandas)})`), enc = recorta ? encuadres(medidas, tiempos, util / m.ancho, m.dura) : null;
  for (let i = 0, k = 1; i < tiempos.length; i += porHoja, k++) {
    const T = tiempos.slice(i, i + porHoja), F = fotos.slice(i, i + porHoja), t0 = cerca || tiempos.length > porHoja ? T[0] : 0, t1 = cerca || tiempos.length > porHoja ? Math.min(hasta, T[T.length - 1] + cada) : m.dura;
    const onda = an ? Array.from({ length: 512 }, (_, j) => { let x = -99; const a = Math.floor((t0 + ((t1 - t0) * j) / 512) * 100), b = Math.max(a + 1, Math.floor((t0 + ((t1 - t0) * (j + 1)) / 512) * 100)); for (let q = a; q < b; q++) x = Math.max(x, an.db[q] ?? -99); return +Math.max(0, Math.min(1, (x - an.piso + 3) / Math.max(12, an.nivel - an.piso + 6))).toFixed(2); }) : null;
    const alto = await p.evaluar(`armar(${JSON.stringify({ titulo: `${nombre}   ${m.ancho}x${m.alto}   ${num(m.dura)} s`, F, T, W, H, cols, onda, habla: son.habla || [], t0, t1, ventanas: enc ? T.map((_, j) => ({ x: enc.cuadros[i + j], w: util / m.ancho })) : null })})`);
    await p.tamano(1560, alto); const f = join(sal, `${nombre}${cerca ? `-${num(desde)}-a-${num(hasta)}`.replace(/,/g, '_') : ''}${tiempos.length > porHoja ? `-${k}` : ''}.jpg`); writeFileSync(f, await p.foto({ calidad: 88 })); hojas.push(ruta(base, f));
  }
  const brillo = medidas.reduce((s, x) => s + x.luz, 0) / medidas.length, luz = cuantaLuz(medidas), ojo = [], bpp = (m.kbps * 1000) / (m.ancho * m.alto * (m.fps || 30));
  if (!cerca) {
    if (luz) ojo.push(`Esta oscuro. En corte.json se levanta con "luz": ${luz}, pero aparece grano: usa los segundos mas claros o pedi otra toma cerca de una ventana.`);
    if (medidas.some((x) => x.luz > 215)) ojo.push('Tiene partes muy quemadas (blanco sin detalle): evita esos segundos.');
    if (util < 500) ojo.push(`Baja resolucion: en vertical quedan ${Math.round(util)} px de ancho de los 1080 que pide un reel. ${horizontal ? 'Con "encuadre": "entero" se disimula. ' : ''}Pedi el original, sin pasar por WhatsApp.`);
    else if (util < 700) ojo.push(`Al llevarlo a vertical quedan ${Math.round(util)} px de ancho: se ve algo blando. No le agregues zoom; para lo importante usa "encuadre": "entero".`);
    if (bpp && bpp < 0.03 && /h264/.test(m.codecVideo || '')) ojo.push('Esta muy comprimido (parece pasado por WhatsApp): pedi el original mandado como documento.');
    if (!m.tieneAudio) ojo.push('No tiene audio: necesita musica o una voz aparte.');
    else if (son.suena === 'nada') ojo.push('El audio esta practicamente mudo.');
    else if (son.suena === 'voz' && son.lufs < -33) ojo.push(`Se escucha muy bajo (${num(son.lufs, 0)} LUFS): editar lo levanta, pero tambien sube el ruido. Escuchalo antes de usarlo como voz.`);
    if (son.suena === 'voz' && an.contraste < 16) ojo.push('Hay mucho ruido detras de la voz: puede costar entenderla. Los subtitulos ayudan.');
    if (son.pico > -0.1) ojo.push('El audio esta saturado en los momentos fuertes: no se puede arreglar del todo.');
  }
  const q = { voz: 'hay alguien hablando', musica: 'suena musica o algo parejo', ambiente: 'sonido ambiente, sin voz clara', nada: 'casi mudo' };
  console.log(`\n${ascii(nombre)}  (${ruta(base, video)})`);
  console.log(`  ${horizontal ? 'horizontal' : m.ancho === m.alto ? 'cuadrado' : 'vertical'} ${m.ancho}x${m.alto}, ${num(m.dura)} s, ${num(m.fps, 0)} cps${variable ? ' variables' : ''}, ${m.codecVideo}${m.hdr ? ' HDR (se convierte solo)' : ''}`);
  console.log(son.hay ? `  audio: ${q[son.suena]}, ${num(son.lufs, 0)} LUFS${son.suena === 'voz' ? `, la voz sobresale ${son.separacion} dB del ruido` : ''}` : '  sin audio');
  if (son.habla?.length) console.log(`  habla en: ${son.habla.slice(0, 14).map(([a, b]) => `${num(a)}-${num(b)}`).join('  ')}${son.habla.length > 14 ? ` y ${son.habla.length - 14} mas` : ''}`);
  if (recorta) console.log(`  para vertical entra el ${Math.round((util / m.ancho) * 100)}% del ancho. Donde parece estar lo importante: ${enc.tramos.map(([a, b, x]) => `"encuadre": ${x}${enc.tramos.length > 1 ? ` de ${num(a)} a ${num(b)}` : ''}`).join(', ')} (es la linea punteada de la hoja; miralo)`);
  hojas.forEach((h) => console.log(`  hoja: ${mostrar(join(base, h))}`)); ojo.forEach((x) => console.log('  OJO  ' + x));
  return { video: ruta(base, video), nombre, ancho: m.ancho, alto: m.alto, orientacion: horizontal ? 'horizontal' : 'vertical', dura: m.dura, cps: m.fps, cpsVariables: variable, hdr: m.hdr, audio: son, brillo: Math.round(brillo), luz, anchoUtil: Math.round(util), encuadres: enc?.tramos || null, hojas, ojo };
}

/* Todas las fotos en una hoja, con la misma regla para elegir el encuadre. */
async function mirarFotos(p, lista, sal, base) {
  const r = [], malas = [];
  for (const f of lista) {
    const tipo = { '.png': 'png', '.webp': 'webp' }[extname(f).toLowerCase()] || 'jpeg', q = await p.evaluar(`achicar("data:image/${tipo};base64,${readFileSync(f).toString('base64')}", 560)`).catch(() => null); if (!q) { malas.push(basename(f)); continue; }
    const util = Math.min(q.w, (q.h * 9) / 16), w = util / q.w, [m] = await p.evaluar(`medirCuadros([["${q.b}"]])`); r.push({ foto: ruta(base, f), ancho: q.w, alto: q.h, brillo: Math.round(m.luz), luz: cuantaLuz([m]), encuadre: w < 0.92 ? encuadres([m], [0], w, 1).cuadros[0] : null, w, b: q.b });
  }
  const W = 295, H = 393, hojas = [];
  for (let i = 0; i < r.length; i += 10) {
    const L = r.slice(i, i + 10), alto = await p.evaluar(`armar(${JSON.stringify({ titulo: `Fotos ${i + 1} a ${i + L.length} de ${r.length}`, F: L.map((x) => x.b), nombres: L.map((x) => basename(x.foto)), W, H, cols: 5, ventanas: L.map((x) => (x.encuadre === null ? null : { x: x.encuadre, w: x.w })), medidas: L.map((x) => [x.ancho, x.alto]) })})`);
    await p.tamano(1560, alto); const f = join(sal, `fotos${r.length > 10 ? `-${i / 10 + 1}` : ''}.jpg`); writeFileSync(f, await p.foto({ calidad: 88 })); hojas.push(f);
  }
  console.log(`\n${r.length} foto${r.length === 1 ? '' : 's'}`);
  for (const x of r) console.log(`  ${basename(x.foto)}  ${x.ancho}x${x.alto}${x.encuadre === null ? '' : `, "encuadre": ${x.encuadre}`}${x.luz ? `, oscura ("luz": ${x.luz})` : ''}${Math.min(x.ancho, (x.alto * 9) / 16) < 500 ? ', baja resolucion: pedi la original' : ''}`);
  hojas.forEach((h) => console.log(`  hoja: ${mostrar(h)}`)); malas.forEach((f) => console.log(`  MAL  ${f} no se pudo abrir.${/\.hei[cf]$/i.test(f) ? ' Es el formato del iPhone: pedila en JPG (por WhatsApp o por mail llega convertida).' : ' Pedi que la manden de nuevo.'}`));
  return { fotos: r.map(({ b, w, ...x }) => x), malas: malas.length };
}
/* De un audio interesa si hay alguien hablando: una nota de voz sirve de relato. */
async function oirAudio(f, base) {
  const m = await medir(f).catch(() => null); if (!m?.tieneAudio) { console.log(`\n${basename(f)}\n  MAL  No se puede leer. Pedi que lo manden de nuevo, como archivo.`); return null; }
  const y = await leerPcm(f), suena = queSuena(y, analizar(y)); console.log(`\n${basename(f)}\n  audio de ${num(m.dura)} s, ${{ voz: 'alguien habla: sirve de relato. Anota lo que dice con palabras.mjs', musica: 'parece musica: usala solo si es de ustedes o tienen el permiso', ambiente: 'sin voz clara', nada: 'casi mudo' }[suena]}`);
  return { audio: ruta(base, f), dura: m.dura, suena };
}

/* La hoja se compone en el navegador: ahi mismo se mide el brillo y donde hay mas detalle y movimiento. */
const PAGINA = `
document.body.style.cssText='margin:0;background:#1d1815;color:#ffe9c9;font:600 20px "Segoe UI",Arial,sans-serif;width:1560px';
window.medirCuadros=async(tandas)=>{const r=[],N=96,A=384,c=new OffscreenCanvas(A,216),g=c.getContext('2d',{willReadFrequently:true});
  for(const F of tandas){let ant=null,uno=null;for(const b of F){const i=new Image();i.src='data:image/jpeg;base64,'+b;await i.decode();g.drawImage(i,0,0,A,216);const d=g.getImageData(0,0,A,216).data,y=new Float32Array(N*54);let s=0;for(let q=0;q<A*216;q++){const v=(.2126*d[q*4]+.7152*d[q*4+1]+.0722*d[q*4+2])/16;y[(q/A>>2)*N+(q%A>>2)]+=v;s+=v} // cada punto es el promedio de 16: si se saltean, lo finito y quieto (llaves, carteles) titila con el pulso y parece que se mueve
    const forma=new Array(N).fill(0),m=new Array(N).fill(0);let total=0,peso=0;for(let r=2;r<52;r++)for(let x=2;x<N-2;x++){const k=r*N+x;forma[x]+=Math.min(60,Math.abs(y[k+1]-y[k-1])+Math.abs(y[k+N]-y[k-N]));
      if(ant){let a=255,b=0;for(let j=-2;j<3;j++)for(let i=-2;i<3;i++){const v=ant[k+j*N+i];if(v<a)a=v;if(v>b)b=v}const d=Math.min(60,Math.max(0,y[k]-b-4,a-y[k]-4));m[x]+=d;total+=d}} // solo cuenta lo que antes no estaba ni al lado: asi el pulso de la mano no parece movimiento
    if(total>25){let c=0;for(const v of m)c+=(v/total)**2;peso=1-1/(c*N)} // si cambia todo el cuadro (mano que tapa, paneo) no dice donde mirar
    if(!uno){const o=Float32Array.from(y).sort();uno={luz:s/y.length,claro:o[Math.floor(o.length*.95)],negro:o[Math.floor(o.length*.01)],forma:forma.map(Math.round),mueve:new Array(N).fill(0)}}if(peso)m.forEach((v,x)=>{uno.mueve[x]+=peso*v/total});ant=y}
    r.push(uno||{luz:128,claro:200,negro:0,forma:new Array(N).fill(1),mueve:new Array(N).fill(0)})}
  return r};
window.achicar=async(url,w)=>{const i=new Image();i.src=url;await i.decode();const W=i.naturalWidth,H=i.naturalHeight,k=Math.min(1,w/W),c=document.createElement('canvas');c.width=W*k;c.height=H*k;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);return{w:W,h:H,b:c.toDataURL('image/jpeg',.88).split(',')[1]}};
window.armar=async(o)=>{const e=(t,s,x)=>{const n=document.createElement(t);n.style.cssText=s;if(x!==undefined)n.textContent=x;return n},f=(t)=>(Math.round(t*100)/100).toString().replace('.',',');document.body.replaceChildren();
  document.body.append(e('div','padding:10px 12px 8px;white-space:pre',o.titulo));const G=e('div','display:grid;gap:12px;padding:0 12px;grid-template-columns:repeat('+o.cols+','+o.W+'px)');document.body.append(G);
  for(let k=0;k<o.F.length;k++){const d=e('div','position:relative;overflow:hidden;border-radius:6px;width:'+o.W+'px'),i=new Image();i.src='data:image/jpeg;base64,'+o.F[k];await i.decode();const H=o.medidas?Math.min(o.H,o.W*o.medidas[k][1]/o.medidas[k][0]):o.H,W=o.medidas?H*o.medidas[k][0]/o.medidas[k][1]:o.W;d.style.width=W+'px';i.style.cssText='width:100%;height:'+H+'px;display:block';d.append(i);
    d.append(e('div','position:absolute;left:0;top:0;background:#1d1815e0;padding:1px 9px 3px;border-radius:0 0 8px 0;font-size:'+(o.nombres?15:25)+'px;max-width:100%;overflow:hidden;white-space:nowrap',o.nombres?o.nombres[k]:f(o.T[k])));
    const v=o.ventanas&&o.ventanas[k];if(v){const w=v.w*100,x=Math.min(100-w,Math.max(0,v.x-w/2));d.append(e('div','position:absolute;top:0;height:'+H+'px;left:'+x+'%;width:'+w+'%;outline:2px dashed #ffd23f;outline-offset:-2px'));
      const r=e('div','position:relative;height:22px;font-size:15px;color:#ffd23f');for(let n=0;n<=100;n+=10)r.append(e('span','position:absolute;top:0;left:'+n+'%;transform:translateX('+(n===0?0:n===100?-100:-50)+'%)',n%20?'\\u00b7':String(n)));d.append(r)}
    G.append(d)}
  if(o.onda){const c=e('canvas','display:block;margin:12px 12px 10px');c.width=1536;c.height=104;const g=c.getContext('2d'),X=(t)=>(t-o.t0)/(o.t1-o.t0)*1536;g.fillStyle='#2b231e';g.fillRect(0,0,1536,104);g.fillStyle='#24594e';for(const[a,b]of o.habla)g.fillRect(X(a),0,X(b)-X(a),76);g.fillStyle='#ffe9c9';o.onda.forEach((v,j)=>{const h=Math.max(1,v*66);g.fillRect(j*3,40-h/2,2,h)});
    const L=o.t1-o.t0,p=[.1,.2,.5,1,2,5,10,20,30,60].find(x=>L/x<=26)||60;g.font='600 17px Segoe UI,Arial';g.textAlign='center';for(let t=Math.ceil(o.t0/p-1e-6)*p;t<=o.t1+1e-6;t+=p){g.fillStyle='#8d7d6f';g.fillRect(X(t),76,2,7);g.fillStyle='#ffe9c9';g.fillText(f(t),Math.min(1518,Math.max(16,X(t))),99)}document.body.append(c)}
  else document.body.append(e('div','height:12px'));
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return Math.ceil(document.body.getBoundingClientRect().height)};0`;

await comando(async () => {
  const op = opciones(process.argv.slice(2), ['cada', 'desde', 'hasta', 'en'], USO);
  if (!op._.length) { console.log(USO); return 1; }
  op.cada = numero(op, 'cada', undefined, 0.04, 600); op.desde = numero(op, 'desde', undefined, 0, 1e5); op.hasta = numero(op, 'hasta', undefined, 0, 1e5); if (op.hasta <= (op.desde ?? 0)) throw new Error('--hasta tiene que ser mayor que --desde.');
  exigirFfmpeg();
  const base = resolve(op.en || '.'), sal = join(base, 'salida', 'mirar'), { videos, fotos, audios } = materialDe(op._), nom = nombres(videos), inv = join(sal, 'inventario.json'), cerca = op.desde !== undefined || op.hasta !== undefined;
  mkdirSync(sal, { recursive: true });
  const antes = existsSync(inv) ? leerJson(inv) : {}, ficha = antes.videos || [], sumar = (viejas = [], nuevas, k) => [...viejas.filter((x) => !nuevas.some((y) => y[k] === x[k])), ...nuevas];
  for (const v of videos) while (ficha.some((x) => x.nombre === nom.get(v) && x.video !== ruta(base, v))) nom.set(v, nom.get(v) + '-b'); // no pisar la hoja de otro video que se llama igual
  const p = await abrir('data:text/html,<!doctype html><meta charset=utf-8><body>', { ancho: 1560, alto: 900 }); let malos = 0, F = { fotos: [] }; const A = [];
  try {
    await p.evaluar(PAGINA);
    for (const v of videos) {
      try {
        const r = await mirar(p, v, nom.get(v), sal, base, op, cerca); if (!cerca) { const i = ficha.findIndex((x) => x.video === r.video); i < 0 ? ficha.push(r) : (ficha[i] = r); }
      } catch (e) { malos++; console.log(`\n${ascii(nom.get(v))}\n  MAL  ${ascii(e.message).split('\n').filter((l) => l.trim() && !/^\s*at /.test(l)).pop().slice(0, 200)}`); }
    }
    if (fotos.length && !cerca) { F = await mirarFotos(p, fotos, sal, base); malos += F.malas; }
    if (!cerca) for (const f of audios) { const a = await oirAudio(f, base); a ? A.push(a) : malos++; }
  } finally { await p.cerrar(); }
  if (!cerca) { writeFileSync(inv, JSON.stringify({ videos: ficha, fotos: sumar(antes.fotos, F.fotos, 'foto'), audios: sumar(antes.audios, A, 'audio') }, null, 1)); console.log(`\nInventario: ${mostrar(inv)}`); }
  if (malos < videos.length + audios.length + fotos.length && videos.length + fotos.length) console.log('Abri las hojas y miralas antes de elegir: el segundo escrito en cada cuadro es el que va en corte.json.');
  return malos ? 2 : 0;
});
