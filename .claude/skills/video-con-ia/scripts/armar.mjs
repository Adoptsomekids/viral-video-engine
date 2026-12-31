#!/usr/bin/env node
// armar.mjs: une las tomas elegidas, en el orden del plan, a 1080x1920 y 30 cuadros: recorta las puntas, tapa bandas negras y empareja el volumen.
// Ademas deja corte.json al lado del plan, para seguir en la skill editar-clips (titulo, subtitulos, musica, logo y cierre).
//   node armar.mjs videos/mi-video/plan.json [--parcial] [--pisar]
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { basename, join } from 'node:path';
import { ascii, avisar, comando, cuanto, deAPocos, guardar, mostrar, num, opciones, ruta, slug, varios } from './comun/ayudas.mjs';
import { aSdr, ffmpeg, libre, medir } from './comun/ffmpeg.mjs';
import { bandas, mirarVoz, sinBandas } from './comun/medidas.mjs';
import { aSegundos, conIA, contacto, elegida, faltaVoz, habla, leerPlan, letraDe, tramo } from './comun/tomas.mjs';
import { revisar } from './revisar-video.mjs';

const USO = 'Uso: node armar.mjs <plan.json> [--parcial] [--pisar]';
const W = 1080, H = 1920, CPS = 30, HZ = 48000, BAJO = 0.35; // cuanto queda del sonido de una toma mientras suena una voz grabada
const par = (x) => Math.max(2, Math.round(x / 2) * 2), limitar = (x, a, b) => Math.min(b, Math.max(a, x)), n2 = (x) => +x.toFixed(2);

/* el mismo recorte que hace editar-clips con "encuadre" y "zoom": asi lo armado aca y lo editado alla se ven igual */
function imagenDe(s) {
  const { m, zoom, encuadre } = s, f = [], sar = /SAR (\d+):(\d+)/.exec(m.crudo), sr = sar && sar[1] !== sar[2] ? sar[1] / sar[2] : 1; let mw = m.ancho; if (sr !== 1) { mw = par(m.ancho * sr); f.push(`scale=${mw}:${m.alto},setsar=1`); }
  const [x, y] = encuadre, cw = Math.min(mw, (m.alto * W) / H) / zoom, ch = (cw * H) / W, cx = limitar((x / 100) * mw - cw / 2, 0, mw - cw), cy = limitar((y / 100) * m.alto - ch / 2, 0, m.alto - ch), modo = cw < W ? 'lanczos' : 'bicubic';
  const marcada = /\((?:tv|pc)?[^()]*\b(bt709|bt470bg|smpte170m|bt2020nc|fcc|smpte240m)\b/.test(/Video:[^\n]*/.exec(m.crudo)?.[0] || '');
  f.push(`fps=${CPS}:start_time=0`, `crop=${par(cw)}:${par(ch)}:${Math.floor(cx / 2) * 2}:${Math.floor(cy / 2) * 2}`, m.hdr ? `scale=${W}:${H}:flags=${modo},${aSdr(m).replace(/,$/, '')}` : `scale=${W}:${H}:flags=${modo}:in_color_matrix=${marcada ? 'auto' : m.alto * m.ancho >= 900000 ? 'bt709' : 'bt601'}:out_color_matrix=bt709:out_range=tv,format=yuv420p`);
  return `${f.join(',')},setsar=1,tpad=stop_mode=clone:stop_duration=1,trim=end_frame=${s.n},setpts=PTS-STARTPTS`;
}
/* El sonido de las tomas, parejo de una a otra, y encima las voces grabadas: los mismos niveles que usa editar-clips. Todo junto cerca de -14 LUFS y sin saturar. null si no hay nada que se oiga */
async function sonido(segs, voces, wav) {
  const medida = async (args) => { const t = (await ffmpeg(args)).texto.split('Summary').pop(); return Number(/I:\s+(-?[\d.]+) LUFS/.exec(t)?.[1] ?? -99); }, corte = (s) => ['-ss', String(s.desde), '-t', String(n2(s.hasta - s.desde)), '-i', s.archivo], crudo = wav.replace(/\.wav$/, '-crudo.wav');
  await deAPocos(segs.filter((s) => s.volumen > 0), 3, async (s) => { const L = await medida([...corte(s), '-vn', '-af', 'ebur128', '-f', 'null', '-']); if (L > -65) s.sube = Math.min(8, (habla(s.t) ? -16 : -20) - L); });
  const entra = segs.filter((s) => s.sube != null); if (!entra.length && !voces.length) return null;
  const pista = (k, g) => `[${k}:a:0]aresample=${HZ}:async=1:first_pts=0,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=${g.toFixed(1)}dB`, junta = (l, x) => l.map((_, i) => `[${x}${i}]`).join('');
  const abajo = segs.map((s, i) => { const S = (s.n * HZ) / CPS; return s.sube == null ? `anullsrc=r=${HZ}:cl=stereo,atrim=end_sample=${S}[a${i}]` : `${pista(entra.indexOf(s), s.sube + 20 * Math.log10(volumen(s)))},apad,atrim=end_sample=${S},afade=t=in:d=0.03,afade=t=out:st=${(s.n / CPS - 0.03).toFixed(3)}:d=0.03,asetpts=PTS-STARTPTS[a${i}]`; });
  const arriba = voces.map((v, i) => `${pista(entra.length + i, v.sube)},adelay=${Math.round(v.en * 1000)}:all=1[v${i}]`);
  let L = await medida([...[...entra, ...voces].flatMap(corte), '-filter_complex', `${[...abajo, ...arriba].join(';')};${junta(segs, 'a')}concat=n=${segs.length}:v=0:a=1[c];[c]${junta(voces, 'v')}amix=inputs=${voces.length + 1}:duration=first:normalize=0,ebur128[a]`, '-map', '[a]', '-c:a', 'pcm_f32le', crudo]);
  if (L < -48) { rmSync(crudo, { force: true }); return null; } let g = 0;
  for (let i = 0; i < 3; i++) { g = Math.min(26, g - 14 - L); L = await medida(['-i', crudo, '-af', `volume=${g.toFixed(2)}dB,alimiter=limit=0.76:attack=3:release=80:level=false,ebur128`, '-c:a', 'pcm_s16le', wav]); if (Math.abs(L + 14) < 0.4 || g === 26) break; } // techo bajo: el AAC suma picos
  rmSync(crudo, { force: true }); return { lufs: L, subio: g + Math.max(0, ...entra.map((s) => s.sube)) };
}

const volumen = (s) => n2(s.volumen * (s.conVoz ? BAJO : 1));

/* corte.json, un segmento por renglon: se lee y se corrige a mano */
function escribirCorte(c) {
  const l = (x) => JSON.stringify(x).replace(/([,:])(?=(?:[^"\\]|\\.|"(?:[^"\\]|\\.)*")*$)/g, '$1 ').replace(/^\{/, '{ ').replace(/\}$/, ' }');
  return `{\n${Object.entries(c).map(([k, v]) => (Array.isArray(v) ? `  "${k}": [\n${v.map((x) => '    ' + l(x)).join(',\n')}\n  ]` : `  "${k}": ${typeof v === 'object' && v ? l(v) : JSON.stringify(v)}`)).join(',\n')}\n}\n`;
}

await comando(async () => {
  const op = opciones(process.argv.slice(2), [], ['parcial', 'pisar'], USO); if (!op._.length) { console.log(USO); return 1; } const t0 = Date.now(), p = leerPlan(op._[0]), segs = [], falta = [], ojo = [...p.avisos];
  for (const t of p.tomas) { const x = elegida(p, t); if (x.archivo) segs.push({ t, archivo: x.archivo }); else falta.push(x.elegir ? `${t.id}: hay ${x.elegir.length} intentos. Elegi uno en el plan: "usar": "${letraDe(t, x.elegir[0])}" (o ${x.elegir.slice(1).map((f) => letraDe(t, f)).join(', ')}).` : `${t.id}: ${x.falta}.`); }
  if (falta.length && (!op.parcial || !segs.length)) { avisar(falta, []); if (segs.length) console.log('Para ver como va quedando con lo que hay: --parcial'); return 2; }

  for (const s of segs) {
    const { t } = s; s.m = await medir(s.archivo); if (!s.m.tieneVideo) throw new Error(`${basename(s.archivo)} no se puede leer como video.`); Object.assign(s, tramo(t, s.m)); s.n = Math.round((s.hasta - s.desde) * CPS);
    const v = t.crudo.audio; s.volumen = !s.m.tieneAudio || v === false ? 0 : v == null || v === true ? 1 : limitar(aSegundos(v) || 0, 0, 3);
    const c = await bandas(s.archivo, s.m), sin = sinBandas(c, s.m), e = t.crudo.encuadre, z = aSegundos(t.crudo.zoom); s.zoom = z >= 1 ? Math.min(4, z) : sin.zoom; s.tocado = e != null || s.zoom > 1;
    if (e != null && !(Array.isArray(e) ? e : [e]).every((x) => x >= 0 && x <= 100)) throw new Error(`${t.id}: "encuadre" va de 0 a 100 (0 es la izquierda), o [izquierda, arriba]. Ver el video entero con fondo desenfocado se hace en editar-clips.`);
    s.encuadre = Array.isArray(e) ? e : e != null ? [e, sin.encuadre?.[1] ?? (s.zoom > 1 ? 42 : 50)] : sin.encuadre || [50, s.zoom > 1 ? 42 : 50];
    if (c.bandas) ojo.push(`${t.id}: tiene bandas negras. La agrande ${num(s.zoom, 2)} veces para taparlas${s.zoom > 1.2 ? ': pierde los costados y nitidez. Mira si se entiende igual, o pedila de nuevo en 9:16' : ''}.`); if (s.m.ancho > s.m.alto && e == null) ojo.push(`${t.id}: es horizontal. Queda el centro; para correrlo, "encuadre": 30 (izquierda) o 70 (derecha).`);
    const lado = Math.min(s.m.ancho, s.m.alto); if (lado < 500) ojo.push(`${t.id}: es un borrador (${s.m.ancho}x${s.m.alto}) y se va a ver borrosa. Falta pedir la definitiva en 720p.`); else if (lado / s.zoom < 500 && !c.bandas) ojo.push(`${t.id}: acercada ${num(s.zoom, 2)} veces se va a ver borrosa. Proba con menos "zoom".`);
  }

  const total = segs.reduce((x, s) => x + s.n, 0) / CPS, salida = join(p.carpeta, 'salida'); mkdirSync(salida, { recursive: true }); console.log(ascii(`${p.nombre}: ${varios(segs.length, 'toma')}, ${num(total)} s${falta.length ? ' (parcial)' : ''}`));
  let en = 0; const voces = [];
  for (const s of segs) {
    const d = s.t.dice, largo = s.n / CPS, q = s.t.id; s.en = en; en += largo; if (!d?.grabada) continue; if (!d.archivo) { ojo.push(`${q}: ${faltaVoz(p, s.t)} Esta version sale sin la frase.`); continue; }
    const v = await mirarVoz(d.archivo); if (!v) throw new Error(`${basename(d.archivo)}: no se oye nada, o no se puede leer. Grabala de nuevo.`);
    const dura = v.hasta - v.desde, cuando = d.en == null ? limitar(largo - dura - 0.1, 0, 0.3) : limitar(aSegundos(d.en) - s.desde || 0, 0, largo), sobra = cuando + dura - largo;
    voces.push({ ...v, archivo: d.archivo, en: n2(s.en + cuando), dice: d.texto }); s.conVoz = true; if (sobra > 0.2) ojo.push(`${q}: la voz dura ${num(dura)} s y ${s === segs.at(-1) ? `se corta ${num(sobra)} s antes del final` : `sigue ${num(sobra)} s sobre la toma que viene`}. Si no queda bien, que la graben mas corta${d.en == null ? '' : ', o que empiece antes ("en")'}.`);
  }
  for (const s of segs) console.log(`  ${num(s.en).padStart(5)}  ${basename(s.archivo)}  de ${num(s.desde, 2)} a ${num(s.hasta, 2)}${s.volumen ? (s.volumen === 1 ? '' : `, volumen ${cuanto(s.volumen)}`) : ', sin sonido'}${s.zoom > 1 ? `, acercada ${num(s.zoom, 2)}` : ''}${s.conVoz ? `, con la voz de ${basename(s.t.dice.archivo)}` : ''}`);
  const mp4 = libre(join(salida, `${slug(p.nombre)}-armado.mp4`)), wav = join(salida, `.armado-${process.pid}.wav`);
  try {
    const son = await sonido(segs, voces, wav), k = segs.length;
    await ffmpeg([...segs.flatMap((s) => ['-ss', String(s.desde), '-t', String(n2(s.hasta - s.desde + 0.2)), '-i', s.archivo]), ...(son ? ['-i', wav] : ['-f', 'lavfi', '-t', String(total), '-i', `anullsrc=r=${HZ}:cl=stereo`]),
      '-filter_complex', `${segs.map((s, i) => `[${i}:v:0]${imagenDe(s)}[v${i}]`).join(';')};${segs.map((_, i) => `[v${i}]`).join('')}concat=n=${k}:v=1:a=0[v]`, '-map', '[v]', '-map', `${k}:a`,
      '-c:v', 'libx264', '-preset', 'faster', '-crf', '18', '-maxrate', '10M', '-bufsize', '20M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', '60', '-flags', '+cgop', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      '-af', 'atrim=start_sample=1024,asetpts=PTS-STARTPTS', '-c:a', 'aac', '-b:a', '192k', '-ar', String(HZ), '-t', total.toFixed(3), '-movflags', '+faststart+negative_cts_offsets', '-use_editlist', '0', mp4]); // el AAC agrega 1024 muestras al principio
    if (!son) ojo.push('Quedo mudo: ninguna toma trae sonido. Antes de publicar, sumale musica o voz en editar-clips.'); else if (son.subio >= 20) ojo.push(`El sonido de las tomas es muy bajo: lo subi ${num(son.subio, 0)} dB y puede traer soplido. Escuchalo, o apagalo con "audio": false.`);
  } finally { rmSync(wav, { force: true }); }
  const r = await revisar(mp4), mudo = /mudo/i, mal = r.mal.filter((x) => !mudo.test(x)); ojo.push(...r.ojo.filter((x) => !/^Silencio total/.test(x) || !r.mal.some((y) => mudo.test(y))));
  console.log(`\nVideo armado: ${mostrar(mp4)}\n  ${r.ancho}x${r.alto}, ${r.fps} cps, ${num(r.dura)} s, ${num(r.mb)} MB, en ${Math.round((Date.now() - t0) / 1000)} s\nHoja para mirar: ${mostrar(r.hoja)}`);

  if (!falta.length) {
    const nuevo = !existsSync(join(p.carpeta, 'corte.json')) || op.pisar, f = join(p.carpeta, nuevo ? 'corte.json' : 'corte-propuesto.json'), pl = p.plan, cierre = pl.cierre && (typeof pl.cierre === 'object' ? { ...pl.cierre } : { texto: String(pl.cierre) }); if (cierre) cierre.dato ||= contacto(p.marca);
    const corte = { nombre: slug(p.nombre), titulo: pl.titulo ?? '', segmentos: segs.map((s) => ({ video: ruta(p.carpeta, s.archivo), desde: s.desde, hasta: s.hasta, ...(s.tocado ? { encuadre: s.encuadre } : {}), ...(s.zoom > 1 ? { zoom: s.zoom } : {}), ...(s.m.tieneAudio && (voces.length || s.volumen !== 1) ? { volumen: volumen(s) } : {}), ...(s.t.dice?.texto && !s.conVoz ? { dice: s.t.dice.texto } : {}), nota: conIA(s.t) ? 'hecha con IA' : 'filmada' })), ...(voces.length ? { voz: voces.map((v) => ({ archivo: ruta(p.carpeta, v.archivo), desde: v.desde, hasta: v.hasta, en: v.en, dice: v.dice })) } : {}), ...(pl.musica ? { musica: pl.musica } : {}), ...(cierre ? { cierre } : {}) };
    guardar(f, escribirCorte(corte)); console.log(`Para editar: ${mostrar(f)}${nuevo ? '' : '  (ya habia un corte.json y no lo toque; con --pisar lo reemplaza)'}`);
  }
  console.log(''); const con = segs.filter((s) => conIA(s.t)).length, sale = avisar([...mal, ...(falta.length ? falta : [])], ojo);
  if (con) console.log(`Tiene ${varios(con, 'toma hecha', 'tomas hechas')} con IA: al publicar, mira si lleva etiqueta (references/etiquetas.md).`);
  return sale;
});
