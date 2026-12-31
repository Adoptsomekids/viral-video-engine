// hoja.mjs: la hoja del plan para la persona. Un solo archivo HTML: se abre con doble clic, se imprime y tiene un boton para copiar cada texto.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cuantas } from './basico.mjs';
import { corta, dm, mas, tramo } from './fechas.mjs';
import { BLANCO, CONTACTO, faltantes, nombrePublico, seFilma, textoCompleto } from './registro.mjs';

const MODELO = join(dirname(fileURLToPath(import.meta.url)), '../../assets/hoja.html');
const NEUTRO = { tinta: '#3a1d14', papel: '#fff6e6', acento: '#e4572e', acento2: '#f2c14e', fondo: '#7a2e1f' };
const e = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/* luminancia para saber si arriba de un color va letra clara u oscura */
const luz = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mezcla = (a, b, p) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * p + parseInt(b.slice(i, i + 2), 16) * (1 - p)).toString(16).padStart(2, '0')).join('');
const HACE = { 'mini-historias': 'Historia animada', 'editar-clips': 'Video filmado', 'video-con-ia': 'Tomas con IA', 'a mano': 'Foto o texto' };

export function hoja(m) {
  const c = { ...NEUTRO }; for (const k of Object.keys(c)) if (/^#[0-9a-f]{6}$/i.test(m.marca?.colores?.[k] || '')) c[k] = m.marca.colores[k];
  /* letra chica: 4,5 a 1 como minimo, sea cual sea la paleta. Si no llegan ni el blanco ni la tinta de la marca, el negro siempre llega */
  const blanco = '#ffffff', sobre = (f) => { const l = contraste(f, blanco) >= contraste(f, c.tinta) ? blanco : c.tinta; return contraste(f, l) >= 4.5 ? l : '#000000'; };
  const tinta = contraste(c.tinta, blanco) >= 7 ? c.tinta : '#1f1f1f', suave = mezcla(c.acento, blanco, 0.09), gris = [0.62, 0.7, 0.8, 0.9].map((p) => mezcla(tinta, blanco, p)).find((x) => contraste(x, suave) >= 4.5) || tinta;
  const vars = `--tinta:${tinta};--gris:${gris};--suave:${suave};--acento:${c.acento};--acento2:${c.acento2};--cabeza:${c.fondo};--sobre-cabeza:${sobre(c.fondo)};--sobre-acento:${sobre(c.acento)};--sobre-acento2:${sobre(c.acento2)}`;
  const ini = mas(m.desde, -((m.desde.getUTCDay() + 6) % 7)), fin = mas(m.hasta, (7 - m.hasta.getUTCDay()) % 7), dias = []; for (let f = ini; f <= fin; f = mas(f, 1)) dias.push(f);
  const grilla = dias.map((f) => {
    const fuera = f < m.desde || f > m.hasta, piezas = m.filas.filter((r) => +r.f === +f), fechas = fuera ? [] : m.fechas.filter((x) => f >= x.desde && f <= x.hasta), libre = fechas.some((x) => x.tipo === 'feriado');
    return `<div class="dia${fuera ? ' fuera' : ''}${libre ? ' libre' : ''}${piezas.length || fechas.length ? '' : ' vacio'}"><b class="num"><span>${corta(f).split(' ')[0]} </span>${dias[0] === f || f.getUTCDate() === 1 ? dm(f) : f.getUTCDate()}</b>${fechas.map((x) => `<span class="fecha${x.cuidado ? ' cuidado' : ''}">${e(x.nombre)}${x.estado === 'a confirmar' ? ' (a confirmar)' : ''}</span>`).join('')}${piezas.map((r) => (r.idea ? `<a class="pieza${r.idea.estado === 'usada' ? ' hecha' : ''}" href="#p${r.idea.n}">${e(r.idea.titulo)}${r.idea.hora ? `<small>${r.idea.hora}</small>` : ''}</a>` : '<span class="pieza hueco">falta idea</span>')).join('')}</div>`;
  }).join('');
  const junta = (t) => t.replace(/ (?=\d)/, '\u00a0'), hay = (s) => m.fechas.some((x) => x.estado === s); /* que "lun 4/1" no se parta en dos renglones */
  const boton = (t, dice) => (t ? `<div class="texto"><pre>${e(t).replace(new RegExp(BLANCO, 'g'), '<mark>$&</mark>')}</pre><button type="button">${dice}</button></div>` : '');
  const tarjetas = m.conIdea.map((r) => { const i = r.idea, f = i.estado === 'usada' ? [] : faltantes(i); return `<article id="p${i.n}"><header><p class="cuando">${corta(r.f)}${i.hora ? `, ${i.hora}` : ''}</p><h3>${e(i.titulo)}</h3><p class="como">${i.n} · ${HACE[i.skill] || 'Sin decidir'}${i.dura ? ` · ${i.dura} s` : ''}${i.serie ? ` · ${e(i.serie)}${i.capitulo ? ` ${i.capitulo}` : ''}` : ''} · ${/^(ya|a más)/.test(r.hacer) ? 'hacerla ' : ''}${junta(r.hacer)}</p></header><p>${e(i.premisa)}</p>${f.length ? `<p class="falta"><b>Falta:</b> ${e(f.join('; '))}.</p>` : ''}${boton(textoCompleto(i.textos), 'Copiar texto')}${i.textos?.estado ? `<p class="rotulo">Estado de WhatsApp</p>${boton(i.textos.estado, 'Copiar estado')}` : ''}</article>`; }).join('');
  const lista = (l) => `<ul class="tildes">${l.map((t) => `<li><label><input type="checkbox"> <span>${t}</span></label></li>`).join('')}</ul>`, filmar = m.conIdea.filter((r) => seFilma(r.idea)).map((r) => `<div><h3>${e(r.idea.titulo)}</h3><p class="como">${r.hacer[0].toUpperCase()}${junta(r.hacer.slice(1))}</p>${lista(r.idea.tomas.map(e))}</div>`).join('');
  const fechas = m.fechas.map((x) => `<tr><td>${tramo(x)}</td><td>${e(x.nombre)}${x.cuidado || x.nota ? `<small>${e(x.cuidado || x.nota)}</small>` : ''}</td><td><span class="estado ${x.estado.replace(/ /g, '-')}">${x.estado}</span></td></tr>`).join('') + m.pendientes.map((x) => `<tr><td>sin fecha</td><td>${e(x.nombre)}<small>${e(x.nota)}</small></td><td><span class="estado a-confirmar">a confirmar</span></td></tr>`).join('');
  const cuerpo = `<header class="cabeza"><p>${e([m.negocio, `para ${nombrePublico(m.para)}`].filter(Boolean).join(' · '))}</p><h1>${e(m.titulo)}</h1><p>${cuantas(m.filas.length)}${m.conIdea.length < m.filas.length ? `, ${m.filas.length - m.conIdea.length} sin idea todavía` : ''}</p></header>
<main><section class="mes" aria-label="Calendario"><div class="semana">${['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'].map((d) => `<b>${d}</b>`).join('')}</div><div class="dias">${grilla}</div></section>
${filmar ? `<section><h2>Para filmar de una vez</h2><div class="filmar">${filmar}</div></section>` : ''}
${tarjetas ? `<section><h2>Las piezas y sus textos</h2>${m.faltaContacto ? `<p class="falta"><b>Falta para todos los videos:</b> ${CONTACTO}.</p>` : ''}<div class="tarjetas">${tarjetas}</div></section>` : ''}
${fechas ? `<section><h2>Fechas</h2><table><tbody>${fechas}</tbody></table>${m.largos.length ? `<p>Fines de semana largos: ${m.largos.map((x) => tramo(x) + (x.optativo ? ' (con un día no laborable: cada negocio decide)' : '')).join('; ')}. Avisá si abren y hasta qué hora.</p>` : ''}</section>` : ''}</main>
<footer>Armado el ${dm(m.hoy)}/${m.hoy.getUTCFullYear()}.${hay('calculado') ? ' Las fechas "calculado" salen de una regla que no cambia, como la de Pascua.' : ''}${hay('a confirmar') || m.pendientes.length ? ' Las fechas "a confirmar" se miran otra vez antes de anunciar algo.' : ''}</footer>`;
  return readFileSync(MODELO, 'utf8').replace('{{TITULO}}', () => e(`${m.titulo}${m.negocio ? `, ${m.negocio}` : ''}`)).replace('{{COLORES}}', () => vars).replace('{{CUERPO}}', () => cuerpo);
}
