// hoja.mjs: los pedidos en el orden en que conviene hacerlos. Sale en dos formatos: pedidos.html (para la persona: boton de copiar y las imagenes a adjuntar) y pedidos.md.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cuanto, guardar, slug, varios } from './ayudas.mjs';
import { deUnaVez, enOrden, paraElCuadro, paraElVideo, pedidoCuadro, pedidoFinal, pedidoLugar, pedidoVideo, pedidoVista, vistaDe } from './pedido.mjs';
import { VISTAS, elegida, imagen, letraDe, paraAdjuntar } from './tomas.mjs';

const MODELO = join(dirname(fileURLToPath(import.meta.url)), '../../assets/pedidos.html');
const LETRAS = 'abcdefghij';

/* Cada parte: { titulo, intro, items: [{ titulo, que, guardar, ajustes, adjuntar, texto, hecho }] } */
function partes(p) {
  const una = deUnaVez(p), esta = (f) => !!imagen(p.carpeta, f), r = [];
  const propias = [
    ...p.tomas.filter((t) => t.tipo === 'FILMAR').map((t) => ({ titulo: `Filmar ${t.id}`, que: t.que, ajustes: `Celular en vertical y firme, unos ${cuanto(t.dura + 4)} segundos`, guardar: `tomas/${t.id}.mp4`, hecho: t.intentos.length > 0 })),
    ...p.tomas.filter((t) => t.tipo === 'ANIMAR' && t.foto).flatMap((t) => [{ titulo: `Foto para ${t.id}`, que: `${t.que ? t.que + ' ' : ''}La foto va vertical, cerca de una ventana, con el objeto solo, sin nada escrito a la vista y con aire a los costados: el video es más angosto que la foto del celular.`, guardar: t.foto, hecho: esta(t.foto) }, ...(t.fotoFinal ? [{ titulo: `Foto del final de ${t.id}`, que: 'Sin mover el celular de lugar y con la misma luz: cambia solo lo que tiene que cambiar.', guardar: t.fotoFinal, hecho: esta(t.fotoFinal) }] : [])]),
    ...p.tomas.filter((t) => t.dice?.grabada).map((t) => ({ titulo: `Grabar la voz de ${t.id}`, que: `“${t.dice.texto.trim()}”${t.dice.voz ? ` Cómo: ${t.dice.voz.trim()}.` : ''}`, ajustes: 'Celular a un palmo de la boca, en un lugar chico y sin eco: adentro del auto, o frente al placard abierto', guardar: `voces/${t.id}.m4a`, hecho: !!t.dice.archivo })),
  ];
  if (propias.length) r.push({ titulo: 'Con el celular', intro: 'Esto no se genera: es lo de verdad, lo que la gente va a ir a buscar.', items: propias });
  const fijas = [
    ...una.personajes.flatMap((x) => x.archivos.map((f, i) => ({ titulo: `${x.nombre}, ${VISTAS[vistaDe(f, i)]?.[1] || `imagen ${i + 1}`}`, guardar: f, adjuntar: i ? [x.archivos[0]] : [], texto: pedidoVista(x, i), hecho: esta(f) }))),
    ...una.lugares.map((t) => ({ titulo: `Lugar: ${t.lugar.nombre}`, guardar: t.lugar.archivos[0], ajustes: 'Vertical 9:16', adjuntar: [], texto: pedidoLugar(t), hecho: esta(t.lugar.archivos[0]) })),
  ];
  if (fijas.length) r.push({ titulo: una.personajes.length ? 'Las fichas: una sola vez' : 'El lugar: una sola vez', intro: `Son imágenes, no videos.${p.datos.imagenes_con ? ' ' + p.datos.imagenes_con : ''} Van primero y se miran todas juntas: de acá sale el resto. Si algo no convence, se cambia ahora.`, items: fijas });
  if (una.cuadros.length + una.finales.length) r.push({ titulo: 'El primer cuadro de cada toma', intro: 'También son imágenes. Cada una es el arranque de un video, así que lo que esté mal acá va a estar mal allá: se corrige antes de pagarlo.', items: [...una.cuadros.map((t) => ({ titulo: t.id, que: t.que, guardar: t.foto, ajustes: 'Vertical 9:16', adjuntar: paraElCuadro(p, t), texto: pedidoCuadro(p, t), hecho: esta(t.foto) })),
    ...una.finales.map((t) => ({ titulo: `${t.id}, el final`, que: 'En qué tiene que terminar esa toma.', guardar: t.fotoFinal, ajustes: 'Vertical 9:16', adjuntar: [paraAdjuntar(p.carpeta, t.foto)], texto: pedidoFinal(t), hecho: esta(t.fotoFinal) }))] });
  const videos = enOrden(p);
  if (videos.length) r.push({
    titulo: 'Los videos', intro: `${videos.length > 1 ? `Primero ${videos[0].id}, que es la más difícil: si esa no sale, conviene cambiar el plan antes de pagar las demás. ` : ''}Hasta ${varios(p.vueltas, 'intento')} por toma. Cada uno se guarda con su letra, también los que salieron mal.`,
    items: videos.map((t) => {
      const ya = t.intentos.map((f) => letraDe(t, f)), prox = [...LETRAS].find((x) => !ya.includes(x)) || 'z';
      return { titulo: t.id, que: t.que, guardar: `tomas/${t.id}-${prox}.mp4`, ajustes: `Vertical 9:16 · ${cuanto(t.dura)} segundos · ${p.calidad}`, adjuntar: paraElVideo(p, t), texto: pedidoVideo(p, t), hecho: ya.length >= p.vueltas || (!!t.crudo.usar && !!elegida(p, t).archivo), van: ya.length };
    }),
  });
  return r;
}
const titulo = (p) => { const x = p.plan.titulo?.texto ?? p.plan.titulo, t = (typeof x === 'string' && x.replace(/\*/g, '').trim()) || p.nombre.replace(/[-_]+/g, ' ').trim() || 'el video'; return t[0].toUpperCase() + t.slice(1); }; // el nombre es para los archivos, sin tildes: se usa solo si no hay titulo
const estado = (x) => (x.hecho ? 'listo' : x.van ? `${varios(x.van, 'intento hecho', 'intentos hechos')}` : '');

function enMd(p, l, dato) {
  const s = [`# Pedidos: ${titulo(p)}`, '', dato, '', 'Los pedidos van en inglés porque es lo que mejor entienden las herramientas. Lo que se dice en voz alta va en castellano.'];
  l.forEach((g, i) => {
    s.push('', `## ${i + 1}. ${g.titulo}`, '', g.intro);
    for (const x of g.items) {
      s.push('', `### ${x.titulo}${estado(x) ? ` (${estado(x)})` : ''}`, ''); if (x.que) s.push(x.que, '');
      if (x.ajustes) s.push(`- Ajustes: ${x.ajustes}.`); if (x.adjuntar) s.push(`- Adjuntar: ${x.adjuntar.length ? x.adjuntar.map((f) => `\`${f}\``).join(', ') + (x.adjuntar.length > 1 ? ', en ese orden' : '') : 'nada'}.`);
      s.push(`- Guardar como: \`${x.guardar}\`.`); if (x.texto) s.push('', '```text', x.texto, '```');
    }
  });
  return s.join('\n') + '\n';
}

const e = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const enlace = (p, f) => { const r = imagen(p.carpeta, f), x = r && resolve(r).slice(resolve(p.carpeta).length + 1).replace(/\\/g, '/'); return r && resolve(r).startsWith(resolve(p.carpeta)) ? '../' + x.split('/').map(encodeURIComponent).join('/') : null; };
function enHtml(p, l, dato) {
  const detalle = (x) => `${x.que ? `<p>${e(x.que)}</p>` : ''}${x.ajustes ? `<p class="ajustes">${e(x.ajustes)}</p>` : ''}${x.adjuntar?.length ? `<div class="adjuntar"><p class="rotulo">Adjuntar${x.adjuntar.length > 1 ? ', en este orden' : ''}</p><ul>${x.adjuntar.map((f) => { const u = enlace(p, f); return `<li>${u ? `<img src="${e(u)}" alt="">` : '<i>todavía no está</i>'}<span>${e(f)}</span></li>`; }).join('')}</ul></div>` : ''}${x.texto ? `<div class="texto"><pre>${e(x.texto)}</pre><button type="button">Copiar pedido</button></div>` : ''}`;
  /* lo que ya esta queda plegado: si hay que rehacerlo, el pedido sigue ahi */
  const cuerpo = l.map((g, i) => `<section id="${slug(g.titulo)}"><h2><b>${i + 1}</b> ${e(g.titulo)}</h2><p class="intro">${e(g.intro)}</p><div class="${g.items.some((x) => x.texto) ? 'pedidos' : 'propias'}">${g.items.map((x) => `<article${x.hecho ? ' class="hecho"' : ''}><header><h3>${e(x.titulo)}</h3>${estado(x) ? `<span class="estado">${e(estado(x))}</span>` : ''}</header>${x.hecho ? `<details><summary>Ver de nuevo</summary>${detalle(x)}</details>` : detalle(x)}<p class="guardar">Guardar como <code>${e(x.guardar)}</code></p></article>`).join('')}</div></section>`).join('\n');
  if (!existsSync(MODELO)) throw new Error(`Falta ${MODELO}: la skill esta incompleta.`);
  return readFileSync(MODELO, 'utf8').replaceAll('{{TITULO}}', () => e(titulo(p))).replace('{{DATO}}', () => e(dato)).replace('{{INDICE}}', () => l.map((g, i) => `<a href="#${slug(g.titulo)}">${i + 1}. ${e(g.titulo)}</a>`).join('')).replace('{{CUERPO}}', () => cuerpo);
}
/* Escribe los dos. Se vuelve a hacer cada vez que llega material: asi la pagina muestra las imagenes que ya estan y con que letra va el intento que sigue. */
export function escribir(p) {
  const l = partes(p), dato = `Vertical 9:16, ${p.calidad}, con ${p.datos.nombre}. Hasta ${varios(p.vueltas, 'intento')} por toma.`, md = join(p.carpeta, 'salida/pedidos.md'), html = join(p.carpeta, 'salida/pedidos.html');
  if (p.tomas.some((t) => t.dice?.grabada)) mkdirSync(join(p.carpeta, 'voces'), { recursive: true }); guardar(md, enMd(p, l, dato)); guardar(html, enHtml(p, l, dato)); return { l, md, html };
}
