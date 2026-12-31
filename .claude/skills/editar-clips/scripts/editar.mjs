#!/usr/bin/env node
// editar.mjs: arma el reel que describe corte.json: cortes, encuadre vertical, subtitulos, titulo, musica, logo, cierre y portada.
//   node editar.mjs <corte.json> [--borrador] [--sin-musica] [--liviano] [--revisar] [--red tiktok] [--salida nombre]
// --borrador: la mitad de tamanio, para mirar ritmo y textos. --revisar: controla el archivo y los textos sin armar el video. --red tiktok: avisa que textos tapan sus botones.
// --sin-musica: agrega una segunda version sin musica, para ponerle un tema desde la app. --liviano: agrega una copia chica para aprobar por WhatsApp.
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { banda, escuchar } from './comun/banda.mjs';
import { abrir } from './comun/chrome.mjs';
import { exigirFfmpeg, ffmpeg, libre } from './comun/ffmpeg.mjs';
import { armarPartes, CPS } from './comun/montaje.mjs';
import { plan, revisarTextos } from './comun/plan.mjs';
import { escribirWav } from './comun/sintesis.mjs';
import { srt } from './comun/subtitulos.mjs';
import { apodos, ascii, comando, corto, mostrar, num, opciones, slug } from './comun/util.mjs';
import { revisar } from './revisar-video.mjs';

const USO = 'Uso: node editar.mjs <corte.json> [--borrador] [--sin-musica] [--liviano] [--revisar] [--red tiktok] [--salida nombre]';
const PAGINA = join(dirname(fileURLToPath(import.meta.url)), '../assets/capas/index.html');
const MP4 = ['-movflags', '+faststart+negative_cts_offsets', '-use_editlist', '0'];
// el AAC agrega 1024 muestras de relleno al principio y, sin lista de edicion, nadie las descuenta: se sacan antes para no correr la voz
const AAC = ['-af', 'atrim=start_sample=1024,asetpts=PTS-STARTPTS', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000'];

await comando(async () => {
  const op = opciones(process.argv.slice(2), ['salida', 'red'], USO); if (!op._.length) { console.log(USO); return 1; } if (op._.length > 1) throw new Error(`Sobra "${ascii(op._[1])}": va un solo corte.json. Las opciones llevan dos guiones adelante, como --borrador.`);
  const t0 = Date.now(), van = () => num((Date.now() - t0) / 1000, 0) + ' s', pedido = resolve(op._[0]), archivo = existsSync(pedido) && statSync(pedido).isDirectory() ? join(pedido, 'corte.json') : pedido; if (!existsSync(archivo)) throw new Error(`No encuentro "${op._[0]}". Crealo con: node proponer.mjs <videos>`);
  exigirFfmpeg(); const p = await plan(archivo), { segs, total } = p, sal = join(p.base, 'salida'), dura = total / CPS;
  const avisar = () => { [...new Set(p.mal)].forEach((x) => console.log('  MAL  ' + x)); [...new Set(p.ojo)].forEach((x) => console.log('  OJO  ' + x)); return p.mal.length ? 2 : 0; };
  console.log(`${ascii(p.nombre)}: ${num(dura)} s, ${segs.length} segmento${segs.length === 1 ? '' : 's'}. ${p.marca ? `Marca: ${ascii(p.marca.nombre || basename(p.marca.archivo))}.` : 'Sin kit de marca (marca/marca.json): uso colores y letras neutros.'}`);
  if (p.mal.length) { avisar(); console.log('Corregi corte.json y volve a correr el comando.'); return 1; }
  tabla(p);

  const borrador = Boolean(op.borrador), esc = borrador ? 0.5 : 1, W = 1080 * esc, H = 1920 * esc, partesDir = join(sal, 'partes'), capasDir = join(partesDir, `capas-${process.pid}`), paginas = [];
  let destino = libre(join(sal, `${op.salida ? slug(op.salida) : p.nombre}${borrador ? '-borrador' : ''}.mp4`)); const tmp = destino.replace(/\.mp4$/, '.parcial.mp4');
  const nueva = async () => { const x = await abrir(PAGINA, { escala: esc, transparente: true }); paginas.push(x); await x.evaluar(`__armar(${orden})`).then((r) => (x.armado = r)); return x; };
  const orden = JSON.stringify({ n: total, colores: p.colores, letras: p.letras, guarda: p.guarda, logo: p.logo, capas: p.capas });
  try {
    let uno = await nueva(); revisarTextos(p, uno.armado.cajas, op.red); if (uno.armado.logoPierde > 0.3) p.ojo.push('Parte del logo se confunde con el fondo y ninguna placa lo arregla: pedi una version de un solo tono, o con su propio fondo.');
    const oido = await escuchar(new Map([...p.medidas].filter(([f]) => p.suena.some((s) => s.archivo === f)))); for (const v of p.voz) oido.get(v.archivo).que = 'voz';
    for (const v of p.faltan) if (oido.get(v)?.que === 'voz') p.ojo.push(`En "${basename(v)}" hablan y faltan sus palabras: va sin subtitulos. Hacelas con palabras.mjs.`);
    if (!p.c.subtitulos && p.hablan.some((s) => oido.get(s.archivo)?.que === 'voz')) p.ojo.push('Hay gente hablando y no pediste "subtitulos": hay quien mira sin sonido.');
    if (op.revisar) { console.log(p.mal.length + p.ojo.length ? 'Revision del corte:' : 'Revision del corte: sin problemas.'); return avisar(); }
    mkdirSync(capasDir, { recursive: true });

    // 1. imagen: cada pedazo, ya vertical
    const final = p.imagenes[p.imagenes.length - 1]; if (final.fondo) final.alto = uno.armado.cajas.find((x) => x.ventana).ventana;
    let turno = Promise.resolve(); // las fotos comparten una pagina: van de a una, o en un segmento sale la foto de otro
    const foto = (s, zoom) => (turno = turno.catch(() => {}).then(() => sacarFoto(s, zoom))), sacarFoto = async (s, zoom) => {
      const [x, y] = Array.isArray(s.encuadre) ? s.encuadre : [s.encuadre === 'entero' ? 50 : s.encuadre, 50];
      const datos = `data:image/${{ '.png': 'png', '.webp': 'webp' }[extname(s.archivo).toLowerCase()] || 'jpeg'};base64,${readFileSync(s.archivo).toString('base64')}`; // la pagina puede venir por http: no lee archivos sueltos
      await uno.evaluar(`__foto(${JSON.stringify(datos)},${x},${y},${zoom},${s.encuadre === 'entero'})`).catch(() => { throw new Error(`No se pudo abrir la foto "${basename(s.archivo)}". Si es HEIC (iPhone), pedila en JPG.`); });
      const b = await uno.foto({ formato: 'png' }); await uno.evaluar('__sinFoto()'); return b;
    };
    const { partes, nuevos } = await armarPartes(p.imagenes, partesDir, { W, H, foto }); console.log(`Imagen lista (${nuevos} pedazos nuevos de ${partes.length}), ${van()}`);

    // 2. textos: una foto por cada estado distinto. 3. sonido, al mismo tiempo
    const estados = []; uno.armado.claves.forEach((k, f) => { const u = estados[estados.length - 1]; if (u?.k === k) u.n++; else estados.push({ k, f, n: 1 }); });
    const unicos = [...new Map(estados.map((e) => [e.k, e])).values()], nombre = new Map(unicos.map((e, i) => [e.k, `${i}.png`]));
    const dibujar = async () => {
      let i = 0; const manos = [uno, ...(unicos.length > 60 ? [await nueva()] : [])];
      const sacar = async (g, e) => { await g.evaluar(`__ir(${e.f})`); return g.foto({ formato: 'png' }); };
      await Promise.all(manos.map(async (g) => {
        while (i < unicos.length) {
          const e = unicos[i++]; let b = null; // cada tanto un Chrome se queda sin contestar: se lo cambia por otro y se sigue desde ahi
          for (let falla = 0; !b; ) try { b = await conTope(sacar(g, e), 30); } catch (x) { if (++falla > 2) throw x; const muda = g; g = await nueva(); if (uno === muda) uno = g; muda.cerrar(); }
          if (b[25] !== 6) throw new Error(`La capa de textos del cuadro ${e.f} salio sin transparencia: revisa assets/capas/capas.css (.entera tiene que medir 1919px de alto).`); writeFileSync(join(capasDir, nombre.get(e.k)), b);
        }
      }));
    };
    const pistas = [...segs, ...p.voz.map((v) => ({ ...v, tipo: 'video' }))].map((s) => ({ ...s, t: s.f0 / CPS, dura: s.n / CPS })), sonar = (musica) => banda({ segs: pistas, total: dura, oido, musica, sonidos: p.sonidos });
    const [son] = await Promise.all([sonar(p.musica).then((b) => (writeFileSync(join(capasDir, 'audio.wav'), escribirWav(b.bus)), b)), dibujar()]); p.ojo.push(...son.avisos); console.log(`Textos (${unicos.length} estados) y sonido (${num(son.lufs)} LUFS) listos, ${van()}`);
    writeFileSync(join(capasDir, 'lista.ffconcat'), 'ffconcat version 1.0\n' + [...estados, estados[estados.length - 1]].map((e) => `file ${nombre.get(e.k)}\noption framerate ${CPS}\nduration ${(e.n / CPS).toFixed(6)}\n`).join(''));

    // 4. todo junto
    await codificar(partes, ['-f', 'h264', '-framerate', String(CPS), '-i', 'pipe:0', '-safe', '0', '-f', 'concat', '-i', join(capasDir, 'lista.ffconcat'), '-i', join(capasDir, 'audio.wav'),
      '-filter_complex', '[1:v]scale=out_color_matrix=bt709:out_range=tv,format=yuva420p[c];[0:v][c]overlay=0:0:format=yuv420:eof_action=repeat,setsar=1[v]', '-map', '[v]', '-map', '2:a', '-frames:v', String(total),
      '-c:v', 'libx264', '-preset', borrador ? 'veryfast' : 'faster', '-crf', borrador ? '26' : '18', '-maxrate', '10M', '-bufsize', '20M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', String(CPS * 2), '-flags', '+cgop',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', ...AAC, ...MP4, tmp]);
    destino = libre(destino); renameSync(tmp, destino);
    console.log(`${borrador ? 'Borrador' : 'Video'} listo en ${van()}: ${mostrar(destino)}`);

    if (!borrador) {
      if (p.portada) { // el cuadro elegido, sin subtitulos, con su titulo
        const i = p.imagenes.findIndex((s) => p.portada.f >= s.f0 && p.portada.f < s.f0 + s.n), f = join(sal, 'portada.jpg'), k = p.portada.f - p.imagenes[i].f0, poner = (l) => uno.evaluar(`__tapa(${JSON.stringify(p.portada.titulo || '')}, ${JSON.stringify(l)})`), h = Math.round((await poner(p.portada.lugar || 'abajo')) / 10);
        if (!p.portada.lugar && h) { // sin "lugar", el titulo va donde menos tapa: arriba o abajo, lo que tenga menos dibujo
          const { datos: y } = await ffmpeg(['-f', 'h264', '-framerate', String(CPS), '-i', partes[i], '-vf', `trim=start_frame=${k},scale=108:192:flags=area,format=gray`, '-frames:v', '1', '-f', 'rawvideo', 'pipe:1']), dibujo = (a) => { let s = 0; for (let r = a; r < a + h; r++) for (let x = 13; x < 95; x++) s += Math.min(60, Math.abs(y[r * 108 + x] - y[r * 108 + x - 1]) + Math.abs(y[r * 108 + x] - y[(r - 1) * 108 + x])); return s; };
          if (dibujo(45) < dibujo(146 - h) * 0.8) await poner('arriba');
        }
        writeFileSync(join(capasDir, 'tapa.png'), await uno.foto({ formato: 'png' }));
        await ffmpeg(['-f', 'h264', '-framerate', String(CPS), '-i', partes[i], '-i', join(capasDir, 'tapa.png'), '-filter_complex', `[0:v]trim=start_frame=${k},setpts=PTS-STARTPTS[a];[a][1:v]overlay=0:0:format=auto,scale=in_color_matrix=bt709:out_color_matrix=bt601:out_range=pc,format=yuvj420p[v]`, '-map', '[v]', '-frames:v', '1', '-q:v', '2', f]); console.log(`Portada: ${mostrar(f)}`);
      }
      if (p.paginas.length) { const f = join(sal, `${p.nombre}.srt`); writeFileSync(f, srt(p.paginas)); console.log(`Subtitulos aparte: ${mostrar(f)}`); }
      if (op['sin-musica'] && p.musica) { const b = await sonar(null), w = join(capasDir, 'sin.wav'), f = destino.replace(/\.mp4$/, '-sin-musica.mp4'); writeFileSync(w, escribirWav(b.bus)); await ffmpeg(['-i', destino, '-i', w, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', ...AAC, ...MP4, f]); console.log(`Version sin musica: ${mostrar(f)}`); }
      if (op.liviano) { const f = destino.replace(/\.mp4$/, '-liviano.mp4'); await ffmpeg(['-i', destino, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-maxrate', '4M', '-bufsize', '8M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'copy', ...MP4, f]); console.log(`Copia liviana para WhatsApp: ${mostrar(f)}`); }
    }
    // la hoja muestra cada pedazo por lo menos una vez: asi se ve una foto que no era o un encuadre corrido
    const medios = p.imagenes.filter((s) => s.n > 8).map((s) => (s.f0 + s.n * 0.6) / CPS), resto = Math.max(0, 12 - medios.length), faltan = Array.from({ length: resto }, (_, i) => ((i + 0.3) * dura) / resto).filter((t) => medios.every((x) => Math.abs(x - t) > 0.4));
    const m = await revisar(destino, { momentos: [...medios.slice(0, 24), ...faltan].sort((a, b) => a - b) }), sabido = borrador ? /borrador|^Dura/ : /^Dura/; p.mal.push(...m.mal.filter((x) => !sabido.test(x))); p.ojo.push(...m.ojo.filter((x) => !sabido.test(x)));
    console.log(`  ${m.ancho}x${m.alto}, ${m.fps} cps, ${num(m.dura)} s, ${num(m.lufs)} LUFS, ${num(m.mb)} MB\nHoja del video terminado: ${mostrar(m.hoja)}  (abrila: es lo que va a ver la gente)`);
    return avisar();
  } finally { await Promise.all(paginas.map((x) => x.cerrar())); rmSync(capasDir, { recursive: true, force: true }); rmSync(tmp, { force: true }); }
});

function conTope(promesa, seg) {
  let r; const tope = new Promise((_, mal) => { r = setTimeout(() => mal(new Error('Chrome no contesta. Suele ser falta de memoria: cerra programas y volve a correr el mismo comando; lo que ya se hizo no se repite.')), seg * 1000); });
  return Promise.race([promesa, tope]).finally(() => clearTimeout(r));
}

/* Que hay en cada momento del video terminado: con estos segundos se ubican placas, sonidos y portada. */
function tabla(p) {
  const apodo = apodos([...p.segs.flatMap((s) => [s, ...s.encima]), ...p.voz].filter((s) => s.archivo).map((s) => s.archivo)), t = (f) => num(f / CPS).padStart(5), origen = (s) => `${apodo(s.archivo)}${s.tipo === 'foto' ? '' : ` ${num(s.desde, 2)}-${num(s.hasta ?? s.desde + ((s.b - s.a) / CPS) * s.velocidad, 2)}`}${s.velocidad !== 1 ? ` a x${num(s.velocidad, 2)}` : ''}`;
  for (const s of p.segs) {
    console.log(`  ${t(s.f0)} - ${t(s.f0 + s.n)}  ${s.tipo === 'placa' ? (s.cierre ? 'cierre' : 'placa') : origen(s)}${s.dice || s.texto ? `  "${corto(String(s.dice || s.texto).replace(/\*/g, '').replace(/\|/g, ' '), 56)}"` : ''}`);
    for (const e of s.encima) console.log(`  ${t(s.f0 + e.a)} - ${t(s.f0 + e.b)}     encima ${e.tipo === 'foto' ? apodo(e.archivo) : `${apodo(e.archivo)} ${num(e.desde, 2)}-${num(e.desde + ((e.b - e.a) / CPS) * e.velocidad, 2)}`}`);
  }
  for (const v of p.voz) console.log(`  ${t(v.f0)} - ${t(v.f0 + v.n)}  voz ${origen({ ...v, tipo: 'audio' })}${v.dice ? `  "${corto(v.dice, 56)}"` : ''}`);
}

/* Los pedazos entran por la tuberia uno detras del otro: sin listas intermedias no hay saltos de tiempo entre cortes. */
async function codificar(partes, args) {
  const ff = spawn(exigirFfmpeg(), ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['pipe', 'ignore', 'pipe'] }); let err = '', roto = false; ff.stderr.on('data', (d) => (err += d)); ff.stdin.on('error', () => (roto = true));
  const fin = new Promise((ok, mal) => { ff.on('error', mal); ff.on('close', (c) => (c === 0 ? ok() : mal(new Error(`ffmpeg no pudo armar el video: ${err.slice(-700)}`)))); }); fin.catch(() => {});
  const lugar = () => new Promise((r) => { const ya = () => { ff.stdin.off('drain', ya); ff.stdin.off('close', ya); r(); }; ff.stdin.on('drain', ya); ff.stdin.on('close', ya); });
  for (const p of partes) for await (const b of createReadStream(p, { highWaterMark: 1 << 20 })) { if (roto) break; if (!ff.stdin.write(b) && !roto) await lugar(); }
  ff.stdin.end(); await fin;
}
