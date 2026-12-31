// montaje.mjs: convierte cada segmento de corte.json en un pedazo de video ya vertical, a 30 cuadros fijos y en color comun (BT.709).
// Cada pedazo se guarda en salida/partes/ y se vuelve a usar si no cambio: retocar un texto o la musica no rehace la imagen.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { aSdr, ffmpeg } from './ffmpeg.mjs';
import { deAPocos } from './util.mjs';

export const CPS = 30;
const VERSION = 3; // subirlo cuando cambia la forma de armar los pedazos

/* Los celulares guardan el color de maneras distintas. Todo sale en BT.709 rango tv, que es lo que esperan las redes. */
function escala(m, w, h, modo = 'bicubic') {
  if (m.hdr) return `scale=${w}:${h}:flags=${modo},${aSdr(m).replace(/,$/, '')}`;
  const conocida = /\((?:tv|pc)?[^()]*\b(bt709|bt470bg|smpte170m|bt2020nc|fcc|smpte240m)\b/.test(/Video:[^\n]*/.exec(m.crudo)?.[0] || '');
  return `scale=${w}:${h}:flags=${modo}:in_color_matrix=${conocida ? 'auto' : m.alto * m.ancho >= 900000 ? 'bt709' : 'bt601'}:out_color_matrix=bt709:out_range=tv,format=yuv420p`;
}
const par = (x) => Math.max(2, Math.round(x / 2) * 2), limitar = (x, a, b) => Math.min(b, Math.max(a, x));

/* Levantar una toma oscura: estira la luz entre lo mas oscuro y lo mas claro que tiene, asi el negro sigue negro. Subir el brillo parejo la deja
   gris y lavada. El color crece junto con la luz. Si hay que subir mucho saca un poco de grano, y recien al final: antes de levantar, una mano oscura que se mueve
   se diferencia tan poco del fondo que el filtro la toma por grano y la deja transparente. */
async function levantar(entrada, luz, m) {
  if (!luz || luz === 1) return ''; if (luz < 1) return `eq=gamma=${luz}`;
  const { datos } = await ffmpeg([...entrada.args, '-an', '-vf', `${entrada.foto ? '' : 'fps=4,'}scale=96:96:flags=area,${aSdr(m)}format=gray`, '-f', 'rawvideo', 'pipe:1'], { entrada: entrada.foto }), o = Uint8Array.from(datos).sort(), q = (p) => (o[Math.floor((o.length - 1) * p)] ?? 128) / 255;
  const fuerza = Math.min(1, (luz - 1) / 0.4), a = Math.min(q(0.01), 0.14) * fuerza, b = Math.max(1 - (1 - Math.max(q(0.99), 0.3)) * fuerza, a + 1 / (luz * 1.9)), sube = 1 / (b - a), color = (Math.min(2, sube) ** 0.9).toFixed(3);
  return `lutyuv=y='16+219*pow(clip(((val-16)/219-${a.toFixed(4)})/${(b - a).toFixed(4)},0,1),${(1 / (1 + (luz - 1) * 0.55)).toFixed(4)})':u='128+(val-128)*${color}':v='128+(val-128)*${color}'${sube > 1.5 ? ',hqdn3d=4:4:8:8' : ''}`;
}

/* s: { encuadre, zoom, velocidad } ya revisados; n: cuadros que tiene que durar; luz: el filtro que devuelve levantar(). */
function filtros(s, m, W, H, n, luz) {
  const f = [], [zi, zf] = Array.isArray(s.zoom) ? s.zoom : [s.zoom, s.zoom], zb = Math.max(1, Math.min(zi, zf)), [x, y] = Array.isArray(s.encuadre) ? s.encuadre : [s.encuadre === 'entero' ? 50 : s.encuadre, zb > 1 || zi !== zf ? 42 : 50];
  const sar = /SAR (\d+):(\d+)/.exec(m.crudo), sr = sar && sar[1] !== sar[2] ? sar[1] / sar[2] : 1; let mw = m.ancho; if (sr !== 1) { mw = par(m.ancho * sr); f.push(`scale=${mw}:${m.alto},setsar=1`); }
  if (s.velocidad !== 1) f.push(`setpts=PTS/${s.velocidad}`);
  f.push(`fps=${CPS}:start_time=0`);
  let fijo = [W / 2, H / 2];
  if (s.encuadre === 'entero') { // se ve completo, sobre una copia desenfocada
    const p = par(W / 4), q = par(H / 4);
    f.push(`split[a][b];[b]scale=${p}:${q}:force_original_aspect_ratio=increase:flags=area,crop=${p}:${q},${escala(m, p, q)},gblur=sigma=11,eq=brightness=-0.07:saturation=1.1,scale=${W}:${H}:flags=bicubic[f];[a]${(() => { const k = Math.min(W / mw, H / m.alto) * zb; return escala(m, par(mw * k), par(m.alto * k)); })()}[v];[f][v]overlay=(W-w)/2:(H-h)/2:format=yuv420`);
  } else {
    const cw = Math.min(mw, (m.alto * W) / H) / zb, ch = (cw * H) / W, cx = limitar((x / 100) * mw - cw / 2, 0, mw - cw), cy = limitar((y / 100) * m.alto - ch / 2, 0, m.alto - ch);
    f.push(`crop=${par(cw)}:${par(ch)}:${Math.floor(cx / 2) * 2}:${Math.floor(cy / 2) * 2}`, escala(m, W, H, cw < W ? 'lanczos' : 'bicubic')); fijo = [limitar((((x / 100) * mw - cx) / cw) * W, 0, W), limitar((((y / 100) * m.alto - cy) / ch) * H, 0, H)];
  }
  if (luz) f.push(luz);
  if (zi !== zf) f.push(acercar(zi / zb, zf / zb, n, W, H, fijo));
  f.push('setsar=1,tpad=stop_mode=clone:stop_duration=2'); return f.join(',');
}
/* Zoom lento sin saltitos: perspective trabaja con fracciones de pixel; zoompan y crop redondean y tiembla. */
function acercar(z0, z1, n, W, H, [fx, fy]) {
  const z = `(${z0}+(${z1 - z0})*min(on/${Math.max(1, n - 1)}\\,1))`, x0 = `${fx.toFixed(2)}*(1-1/${z})`, y0 = `${fy.toFixed(2)}*(1-1/${z})`, x1 = `${x0}+${W}/${z}`, y1 = `${y0}+${H}/${z}`;
  return `perspective=x0='${x0}':y0='${y0}':x1='${x1}':y1='${y0}':x2='${x0}':y2='${y1}':x3='${x1}':y3='${y1}':interpolation=cubic:sense=source:eval=frame`;
}

/* A que altura de un cuadro esta lo que importa: la banda con mas dibujo, prefiriendo un poco arriba del medio, donde suele estar la cara. */
function masDibujo(y, W, H, alto) {
  const fila = Array.from({ length: Math.floor(H / 8) }, (_, r) => { let s = 0; const o = r * 8 * W; if (r) for (let x = 8; x < W; x += 8) s += Math.min(60, Math.abs(y[o + x] - y[o + x - 8]) + Math.abs(y[o + x] - y[o + x - 8 * W])); return s; }), v = Math.round(alto / 8), nota = (a) => { let s = 0; for (let r = a; r < a + v; r++) s += fila[r]; return s * (1 - 0.5 * Math.abs((a + v / 2) / fila.length - 0.42)); };
  let m = 0; for (let a = 1; a + v <= fila.length; a++) if (nota(a) > nota(m)) m = a; return m * 8;
}

/* segs: [{ tipo, archivo, desde, n, encuadre, zoom, velocidad, luz, color, m, fondo, alto }]. Devuelve la lista de archivos .h264 en orden.
   fondo: el cuadro que se ve detras del cierre, con los mismos datos que un segmento; alto: hasta donde se ve nitido, sobre 1920. */
export async function armarPartes(segs, carpeta, { W, H, foto, avisar = () => {} }) {
  mkdirSync(carpeta, { recursive: true }); let hechos = 0, nuevos = 0;
  const nombre = (s) => { const e = s.archivo ? statSync(s.archivo) : {}; return createHash('sha1').update(JSON.stringify([VERSION, W, H, s.tipo, s.archivo, e.size, e.mtimeMs, s.desde, s.n, s.encuadre, s.zoom, s.velocidad, s.luz, s.color, s.alto, s.fondo && { ...s.fondo, m: 0 }])).digest('hex').slice(0, 16) + '.h264'; };
  const partes = segs.map((s) => join(carpeta, nombre(s))), unicas = [...new Set(partes)], falta = unicas.filter((p) => !existsSync(p));
  await deAPocos(falta, 2, async (destino) => {
    const s = segs[partes.indexOf(destino)], tmp = `${destino}.${process.pid}.tmp`, x264 = ['-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '15', '-pix_fmt', 'yuv420p', '-g', '30', '-bf', '0', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-frames:v', String(s.n), '-r', String(CPS), '-f', 'h264', tmp];
    const PNG = ['-f', 'image2pipe', '-c:v', 'png', '-i', 'pipe:0'], quieta = `loop=loop=-1:size=1,setpts=N/${CPS}/TB`;
    const cuadro = async (q, zoom) => { const b = await foto(q, zoom), luz = await levantar({ args: PNG, foto: b }, q.luz, {}); return { b, filtro: `scale=${W}:${H}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p${luz && ',' + luz}` }; };
    if (s.tipo === 'video') { const de = ['-ss', s.desde.toFixed(3), '-t', ((s.n / CPS) * s.velocidad + 0.5).toFixed(3), '-i', s.archivo]; await ffmpeg([...de, '-filter_complex', `[0:v:0]${filtros(s, s.m, W, H, s.n, await levantar({ args: de }, s.luz, s.m))}[v]`, '-map', '[v]', ...x264]); }
    else if (s.tipo === 'foto') { const [zi, zf] = Array.isArray(s.zoom) ? s.zoom : [s.zoom, s.zoom], z = Math.min(zi, zf), { b, filtro } = await cuadro(s, z); await ffmpeg([...PNG, '-vf', `${filtro},${quieta}${zi !== zf ? ',' + acercar(zi / z, zf / z, s.n, W, H, [W / 2, H / 2]) : ''}`, ...x264], { entrada: b }); }
    else if (s.fondo) { // cierre: arriba el cuadro nitido, corrido para que se vea lo importante; abajo el mismo, desenfocado. La franja de textos tapa la union
      const q = s.fondo, alto = par((s.alto * W) / 1080), UNO = ['-frames:v', '1', '-pix_fmt', 'yuv420p', '-f', 'rawvideo', 'pipe:1'], de = q.tipo === 'video' && ['-ss', Math.min(q.desde, Math.max(0, q.m.dura - 0.2)).toFixed(3), '-t', '0.5', '-i', q.archivo], c = de ? null : await cuadro(q, q.zoom);
      const { datos } = de ? await ffmpeg([...de, '-filter_complex', `[0:v:0]${filtros(q, q.m, W, H, 1, await levantar({ args: de }, q.luz, q.m))}[v]`, '-map', '[v]', ...UNO]) : await ffmpeg([...PNG, '-vf', c.filtro, ...UNO], { entrada: c.b });
      await ffmpeg(['-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', `${W}x${H}`, '-i', 'pipe:0', '-filter_complex', `[0:v]split[a][b];[b]scale=${par(W / 6)}:${par(H / 6)}:flags=area,gblur=sigma=9,eq=brightness=-0.06:saturation=1.15,scale=${W}:${H}:flags=bicubic[f];[a]crop=${W}:${alto}:0:${masDibujo(datos, W, H, alto)}[v];[f][v]overlay=0:0:format=yuv420,${quieta},${acercar(1, 1.08, s.n, W, H, [W / 2, alto / 2])},setsar=1[o]`, '-map', '[o]', ...x264], { entrada: datos });
    }
    else await ffmpeg(['-f', 'lavfi', '-i', `color=c=0x${s.color.replace('#', '')}:s=${W}x${H}:r=${CPS}`, '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', ...x264]);
    try { renameSync(tmp, destino); } catch (e) { rmSync(tmp, { force: true }); if (!existsSync(destino)) throw e; } nuevos++; // otro proceso puede haber hecho el mismo pedazo
    hechos++; avisar(hechos, falta.length);
  });
  for (const f of readdirSync(carpeta)) if (/\.(h264|tmp)$/.test(f) && !unicas.includes(join(carpeta, f)) && Date.now() - statSync(join(carpeta, f)).mtimeMs > 3600000) rmSync(join(carpeta, f), { force: true }); // lo viejo que ya no se usa
  return { partes, nuevos };
}
