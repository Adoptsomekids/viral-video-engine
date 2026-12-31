// paleta.mjs: de los puntos de una imagen a una paleta corta, y de la paleta a los roles que usan los videos.
import { aHex, aLab, aLch, contraste, deLch, distHex, hastaLeer, luminancia, mezclar, nombrar, tonoLejos, uno } from './color.mjs';

/* Agrupa los puntos parecidos. Deja afuera lo transparente y los blancos (el papel del logo, el fondo de la captura).
   Los bordes entre dos colores pesan poco, porque ahi la imagen inventa colores intermedios. */
export function agrupar({ w, h, px }, cuantos = 6) {
  const n = w * h, lab = new Float32Array(n * 3), sirve = new Uint8Array(n), memo = new Map();
  let transparentes = 0, blancos = 0;
  for (let i = 0; i < n; i++) {
    if (px[i * 4 + 3] < 200) { transparentes++; continue; }
    const k = (px[i * 4] << 16) | (px[i * 4 + 1] << 8) | px[i * 4 + 2];
    let c = memo.get(k); if (!c) memo.set(k, (c = aLab([k >> 16, (k >> 8) & 255, k & 255])));
    lab.set(c, i * 3);
    const C = Math.hypot(c[1], c[2]);
    if (c[0] > 0.945 && (C < 0.017 || (c[0] > 0.975 && C < 0.03))) blancos++; else sirve[i] = 1; // el halo de un JPG tambien es blanco
  }
  const visibles = n - transparentes - blancos;
  if (visibles < 20) return { paleta: [], transparentes: transparentes / n, blancos: blancos / n, foto: false };

  // casilleros finos: agrupar miles de casilleros es mucho mas rapido que agrupar cientos de miles de puntos
  const caja = new Map(), de = new Int32Array(n).fill(-1), peso = new Float32Array(n), dif = (a, b) => (sirve[b] ? Math.hypot(lab[a * 3] - lab[b * 3], lab[a * 3 + 1] - lab[b * 3 + 1], lab[a * 3 + 2] - lab[b * 3 + 2]) : 0.08);
  const cajas = [];
  for (let i = 0; i < n; i++) {
    if (!sirve[i]) continue;
    const x = i % w, g = Math.max(x ? dif(i, i - 1) : 0, x < w - 1 ? dif(i, i + 1) : 0, i >= w ? dif(i, i - w) : 0, i < n - w ? dif(i, i + w) : 0);
    peso[i] = 1 / (1 + (g / 0.03) ** 2);
    const L = lab[i * 3], a = lab[i * 3 + 1], b = lab[i * 3 + 2], k = `${Math.round(L / 0.02)},${Math.round(a / 0.012)},${Math.round(b / 0.012)}`;
    let q = caja.get(k); if (q === undefined) { q = cajas.length; caja.set(k, q); cajas.push({ L: 0, a: 0, b: 0, p: 0, n: 0 }); }
    const c = cajas[q]; c.L += L * peso[i]; c.a += a * peso[i]; c.b += b * peso[i]; c.p += peso[i]; c.n++; de[i] = q;
  }
  for (const c of cajas) { c.L /= c.p; c.a /= c.p; c.b /= c.p; }
  const d2 = (u, v) => (0.8 * (u.L - v.L)) ** 2 + (u.a - v.a) ** 2 + (u.b - v.b) ** 2;

  // centros: el mas pesado y despues, cada vez, el que quedo mas lejos (sin azar: la misma imagen da siempre lo mismo)
  const centros = [{ ...cajas.reduce((m, c) => (c.p > m.p ? c : m)) }], cerca = cajas.map((c) => d2(c, centros[0]));
  while (centros.length < Math.min(16, cajas.length)) {
    let m = 0, mejor = -1; cajas.forEach((c, i) => { const v = Math.sqrt(c.p) * cerca[i]; if (v > mejor) { mejor = v; m = i; } });
    if (cerca[m] < 0.0004) break;
    centros.push({ ...cajas[m] }); cajas.forEach((c, i) => { cerca[i] = Math.min(cerca[i], d2(c, cajas[m])); });
  }
  const reparte = (cs) => cajas.map((c) => { let m = 0, v = Infinity; cs.forEach((k, i) => { const x = d2(c, k); if (x < v) { v = x; m = i; } }); return m; });
  const promedia = (cs, r) => cs.map((_, i) => { const s = { L: 0, a: 0, b: 0, p: 0, n: 0 }; cajas.forEach((c, j) => { if (r[j] === i) { s.L += c.L * c.p; s.a += c.a * c.p; s.b += c.b * c.p; s.p += c.p; s.n += c.n; } }); return s.p ? { L: s.L / s.p, a: s.a / s.p, b: s.b / s.p, p: s.p, n: s.n } : null; }).filter(Boolean);
  let cs = centros;
  for (let i = 0; i < 14; i++) cs = promedia(cs, reparte(cs));
  // une los que el ojo no separa, y las luces y sombras de un mismo color
  const total = cs.reduce((s, c) => s + c.p, 0);
  cs = cs.filter((c) => c.p / total > 0.003);
  for (let junto = true; junto && cs.length > 1;) {
    junto = false;
    let par = null, v = Infinity;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i], b = cs[j], Ca = Math.hypot(a.a, a.b), Cb = Math.hypot(b.a, b.b), dL = Math.abs(a.L - b.L), tono = tonoLejos(Math.atan2(a.b, a.a) * 57.3, Math.atan2(b.b, b.a) * 57.3), d = Math.sqrt(d2(a, b));
      const mismo = d < 0.05 || (Ca > 0.04 && Cb > 0.04 && tono < 13 && dL < 0.1 && Math.abs(Ca - Cb) < 0.06) || (Ca < 0.025 && Cb < 0.025 && dL < 0.13);
      if (mismo && d < v) { v = d; par = [i, j]; }
    }
    if (par) { const [i, j] = par, a = cs[i], b = cs[j], p = a.p + b.p; cs[i] = { L: (a.L * a.p + b.L * b.p) / p, a: (a.a * a.p + b.a * b.p) / p, b: (a.b * a.p + b.b * b.p) / p, p, n: a.n + b.n }; cs.splice(j, 1); junto = true; }
  }
  // el color que se informa es el que mas se repite en la zona lisa, no un promedio: asi un logo plano devuelve su codigo exacto
  const r = reparte(cs), votos = cs.map(() => new Map()), cuenta = cs.map(() => 0);
  for (let i = 0; i < n; i++) {
    if (de[i] < 0) continue;
    const g = r[de[i]]; cuenta[g]++;
    const k = ((px[i * 4] >> 2) << 12) | ((px[i * 4 + 1] >> 2) << 6) | (px[i * 4 + 2] >> 2), v = votos[g].get(k) || [0, 0, 0, 0];
    v[0] += peso[i]; v[1] += px[i * 4] * peso[i]; v[2] += px[i * 4 + 1] * peso[i]; v[3] += px[i * 4 + 2] * peso[i]; votos[g].set(k, v);
  }
  const todos = cs.map((_, g) => {
    let m = null; for (const v of votos[g].values()) if (!m || v[0] > m[0]) m = v;
    if (!m) return null;
    const hex = aHex([m[1] / m[0], m[2] / m[0], m[3] / m[0]]);
    return { hex, parte: cuenta[g] / visibles, ...aLch(hex) };
  }).filter((c) => c && c.parte > 0.004);
  // en un logo unos pocos colores cubren casi todo; en una foto hay miles
  const veces = new Map(); for (let i = 0; i < n; i++) if (sirve[i]) { const k = ((px[i * 4] >> 3) << 10) | ((px[i * 4 + 1] >> 3) << 5) | (px[i * 4 + 2] >> 3); veces.set(k, (veces.get(k) || 0) + 1); }
  const planos = [...veces.values()].sort((a, b) => b - a).slice(0, 12).reduce((s, v) => s + v, 0) / visibles, foto = planos < 0.62;
  // el borde entre dos colores de una foto deja uno intermedio que en el cartel no existe
  const deBorde = (c) => foto && todos.some((a) => todos.some((b) => a !== b && Math.min(a.parte, b.parte) > c.parte * 2 && [0.3, 0.4, 0.5, 0.6, 0.7].some((k) => distHex(mezclar(a.hex, b.hex, k), c.hex) < 0.025)));
  const peso2 = (c) => Math.sqrt(c.parte) * (0.35 + Math.min(1, c.C / 0.12));
  const paleta = todos.filter((c) => !deBorde(c)).sort((a, b) => peso2(b) - peso2(a)).slice(0, cuantos).sort((a, b) => b.parte - a.parte);
  return { paleta, transparentes: transparentes / n, blancos: blancos / n, foto, planos };
}

/* Paleta escrita a mano (los codigos de un manual de marca): el primero pesa mas. */
export const deLista = (hexes) => hexes.map((hex, i) => ({ hex: hex.toLowerCase(), parte: [0.5, 0.22, 0.12, 0.08][i] || 0.04, ...aLch(hex) }));

const amarillento = (h) => h > 66 && h < 118, calido = (h) => h > 40 && h < 118;
const marron = (x) => x.h > 25 && x.h < 80 && x.C < 0.1 && x.L < 0.62;
const pastel = (x) => x.L > 0.75 || (amarillento(x.h) && x.L > 0.6); // no aguantan letra clara encima
/* Cuanto color tiene, de 0 a 1, contra lo mas vivo que se puede ser con esa luz: asi un verde ingles o un rosa claro cuentan, y un gris azulado no. */
const viveza = ({ L, C, h }) => Math.min(1, C / (aLch(deLch(L, 0.4, h)).C || 1)) * Math.min(1, C / 0.05);
const esVivo = (x) => viveza(x) >= 0.2 && x.L > 0.12 && !(x.L > 0.9 && x.C < 0.05);
/* Cuanto se recuerda: la superficie que ocupa y la fuerza que tiene. El marron pesa menos: casi siempre es contorno, madera o cacao. */
const pesa = (x) => Math.sqrt(x.parte * Math.min(1, x.C / x.L / 0.17)) * (marron(x) ? 0.6 : 1);
const avivar = (x, C) => deLch(0.62, Math.max(C, x.C * 1.5), x.h); // un pastel oscurecido tal cual da un color sucio

/* Reparte la paleta en cinco roles que se leen. Prueba todas las combinaciones y se queda con la que mas usa los colores de la marca
   tal como son. Cuando ninguno cumple, lo deriva y lo dice (de = de donde sale cada uno).
   recorte: la persona ya eligio que parte de la foto mirar. fijos: roles que ya eligio la persona; el resto se acomoda a ellos. */
export function proponer(paleta, { foto = false, recorte = false, fijos = {}, local = {} } = {}) {
  const notas = [], mejor = (lista, nota) => lista.map((x) => [nota(x), x]).sort((a, b) => b[0] - a[0])[0]?.[1];
  const vivos = paleta.filter(esVivo), suma = vivos.reduce((s, x) => s + x.parte, 0) || 1, recuerdo = (x) => pesa(x) / Math.sqrt(suma);
  const ajeno = (x) => foto && !recorte && x.C < 0.12 && x.h > 25 && x.h < 95; // en una foto entera, los marrones suelen ser madera, piel o comida
  const gris = foto ? null : mejor(paleta.filter((x) => !vivos.includes(x) && x.L < 0.65 && x.parte > 0.15), (x) => x.parte); // el gris o el negro de un logo tambien es de la marca
  const crema = mejor(paleta.filter((x) => x.L > 0.9 && x.C >= 0.017 && x.C < 0.055 && x.h > 45 && x.h < 115 && x.parte > 0.03), (x) => x.parte);
  const oscuro = mejor(paleta.filter((x) => x.L < 0.33 && !(foto && x.C < 0.05)), (x) => x.parte);
  const blanco = paleta.find((x) => x.L > 0.97), aMano = (k) => (fijos[k] ? [fijos[k], 'elegido a mano'] : null); // un blanco solo llega hasta aca si vino escrito en la lista
  const papel = aMano('papel') || (crema ? [crema.hex, 'el crema de la marca'] : blanco ? [blanco.hex, 'tal cual está en la marca'] : ['#fffdf8', 'blanco apenas cálido']);

  // tinta: contornos y letra. Bien oscura, para que un dibujo se recorte sobre cualquier pared.
  const tintaDe = (f) => {
    if (fijos.tinta) return aMano('tinta');
    const base = f && f !== gris ? { C: Math.min(f.C, 0.08), h: amarillento(f.h) ? 55 : f.h } : { C: 0.012, h: f ? f.h : 60 };
    const t = !oscuro || oscuro === f || (f && oscuro.parte <= 0.04) ? [deLch(f ? Math.min(0.28, Math.max(0.18, f.L - 0.1)) : 0.28, base.C, base.h), f ? `${f.hex} mucho más oscuro` : 'gris muy oscuro']
      : oscuro.L < 0.17 ? [deLch(0.2, Math.min(0.02, base.C), base.h), 'el negro de la imagen, apenas suavizado'] : [oscuro.hex, 'el oscuro de la imagen'];
    return [hastaLeer(t[0], papel[0], 7), t[1]];
  };
  // fondo: portadas y cierres, con letra papel encima. Es donde la marca se reconoce de lejos: si se puede, va exacto.
  const fondoDe = (f, tinta) => {
    if (fijos.fondo) return aMano('fondo');
    if (!f || f === gris) { const t = aLch(f ? f.hex : tinta); return [hastaLeer(deLch(f ? Math.min(0.42, Math.max(0.33, t.L)) : 0.35, Math.min(0.06, t.C * 1.2), t.h), papel[0], 4.5), f ? `el ${nombrar(f.hex)} de la marca, ajustado` : 'la tinta un poco más clara']; }
    const x = hastaLeer(f.L > 0.75 ? avivar(f, 0.13) : f.hex, papel[0], 4.5);
    if (distHex(x, tinta) < 0.06) { const l = aLch(x); return [hastaLeer(deLch(l.L + 0.1, l.C + 0.01, l.h), papel[0], 4.5), `${f.hex} un poco más claro que la tinta`]; }
    return [x, x === f.hex ? 'tal cual está en la marca' : `${f.hex} más oscuro, para que se lea la letra clara`];
  };
  // acento: la palabra que resalta. Se lee sobre papel, no se confunde con la tinta y no es igual al fondo.
  const acentoDe = (a, tinta, fondo) => {
    if (fijos.acento) return aMano('acento');
    if (!a) return [hastaLeer(vivos.length ? deLch(0.6, 0.18, 42) : '#c8452d', papel[0], 3.7), 'propuesto: no sale de la marca'];
    const ajusta = (hex) => { const l = aLch(hex); let x = l.L > 0.75 ? avivar(l, 0.14) : hex; for (let L = l.L; L < 0.72 && contraste(x, tinta) < 2.1; L += 0.01) x = deLch(L, Math.max(l.C, 0.12), l.h); return hastaLeer(x, papel[0], 3.7); };
    let x = ajusta(a.hex), de = x === a.hex ? 'tal cual está en la marca' : `${a.hex} ${a.L > 0.75 ? 'más fuerte, para que se lea' : 'ajustado para que se lea'}`;
    if (distHex(x, fondo) < 0.09) { const l = aLch(x); x = ajusta(deLch(Math.min(0.62, l.L + 0.1), Math.min(0.2, Math.max(0.14, l.C * 1.2)), l.h)); de = `${a.hex} más vivo, para no confundirse con el fondo`; }
    return [x, de];
  };
  // acento2: fondo de los remates y palabra fuerte de los titulos. Claro y vivo, con la tinta encima, y visible sobre el fondo.
  const acento2De = (b, tinta) => {
    if (fijos.acento2) return aMano('acento2');
    if (!b) return [hastaLeer(deLch(0.86, 0.15, 87), tinta, 4.5, 1), 'propuesto: no sale de la marca'];
    const x = hastaLeer(b.L < 0.7 ? deLch(0.78, Math.max(b.C, 0.1), b.h) : b.C < 0.058 ? deLch(Math.min(b.L, 0.86), 0.065, b.h) : b.hex, tinta, 4.5, 1);
    return [x, x === b.hex ? 'tal cual está en la marca' : `${b.hex} ${b.L < 0.7 ? 'más claro, para que se lea la tinta encima' : 'un poco más fuerte, para que se note'}`];
  };

  const cede = (x) => aLch(hastaLeer(x.hex, papel[0], 4.5)).L > x.L - 0.1; // un naranja muy oscurecido ya es marron: no va de fondo
  const fondos = fijos.fondo ? [{ hex: fijos.fondo, parte: 0.5, ...aLch(fijos.fondo) }] : [...vivos.filter((x) => !(calido(x.h) && (pastel(x) || !cede(x)))), ...(gris ? [gris] : []), null];
  const sirven = vivos.filter((x) => !amarillento(x.h) || x.L < 0.76), acentos = sirven.length ? sirven : [null], segundos = [...vivos.filter((x) => x.L > 0.6), null];
  let gana = null;
  for (const f of fondos) {
    const tinta = tintaDe(f || (oscuro ? null : gris || mejor(vivos, pesa)) || null), fondo = fondoDe(f, tinta[0]), F = aLch(fondo[0]);
    for (const a of acentos) for (const b of segundos) {
      const acento = acentoDe(a, tinta[0], fondo[0]), acento2 = acento2De(b, tinta[0]), B = aLch(acento2[0]);
      if (a && a === b && acento2[0] !== b.hex && !amarillento(b.h)) continue; // el mismo color dos veces, solo si uno de los dos queda como es
      const c2 = contraste(acento2[0], fondo[0]), chocan = tonoLejos(B.h, F.h) > 95 && B.C > 0.1 && F.C > 0.1 && c2 < 3.6; // rojo con verde vibra
      const nota = (!f ? -0.05 : f === gris ? 0.3 * Math.sqrt(f.parte) : recuerdo(f) - 1.2 * distHex(f.hex, fondo[0])) + (a ? 0.75 * recuerdo(a) - (marron(a) ? 2.6 : 1.3) * distHex(a.hex, acento[0]) : -0.15) + (b ? 0.75 * recuerdo(b) - 1.3 * distHex(b.hex, acento2[0]) : -0.15)
        + (f && a && b && a !== b && a !== f && b !== f ? 0.12 : 0) - [f, a, b].filter((x) => x && ajeno(x)).length * 0.4 - (tonoLejos(B.h, aLch(acento[0]).h) < 24 ? 0.08 : 0) - (distHex(acento2[0], papel[0]) < 0.12 ? 0.15 : 0)
        - Math.max(0, 3 - c2) * 0.25 - (chocan ? 0.3 : 0) - (distHex(acento[0], fondo[0]) < 0.1 ? 0.12 : 0);
      if (!gana || nota > gana.nota) gana = { nota, tinta, acento, acento2, fondo, a, b };
    }
  }
  if (!vivos.length && !(fijos.acento && fijos.acento2)) notas.push('La imagen no tiene colores vivos. Los dos acentos son propuestas: preguntá qué color se ve en el local (toldo, delantal, vasos, bolsas).');
  else if (vivos.length) {
    if (!gana.a && !fijos.acento) notas.push(`El amarillo no se lee como letra sobre papel${fijos.acento2 ? '' : ': queda para los remates (acento2)'}. El acento es un naranja propuesto.`);
    if (!gana.b && !fijos.acento2) notas.push('Falta un segundo color claro y vivo. El acento2 es un amarillo propuesto: confirmalo o cambialo por otro color del local.');
  }
  const roles = { tinta: gana.tinta, papel, acento: gana.acento, acento2: gana.acento2, fondo: gana.fondo };
  const colores = Object.fromEntries(Object.entries(roles).map(([k, v]) => [k, v[0]])), de = Object.fromEntries(Object.entries(roles).map(([k, v]) => [k, v[1]]));
  const propios = vivos.filter((x) => !ajeno(x));
  return { colores, de, notas, ...decorar(colores, propios.length ? propios : vivos, local) };
}

/* Colores para dibujar el local de dia (la tarde y la noche las saca el motor de estos) y para la guarda.
   marca = los colores vivos de la marca, tal cual son. Sin ellos se arregla con los roles del kit. local = lo que ya eligio la persona. */
export function decorar(col, marca, local = {}) {
  const lista = marca || [[col.fondo, 0.4], [col.acento2, 0.35], [col.acento, 0.15]].map(([hex, parte]) => ({ hex, parte, ...aLch(hex) })).filter(esVivo);
  const peso = (x) => pesa(x) * x.parte ** 0.2, orden = [...lista].sort((x, y) => peso(y) - peso(x)), rojo = (x) => x.h < 40 || x.h > 345;
  const b = aLch(col.acento2), papel = aLch(col.papel), entibia = b.h > 40 && b.h < 115, cremita = papel.C > 0.03;
  // mueble: el color por el que reconocen el local. Si el de las portadas pesa parecido al primero, ese
  const deFondo = lista.find((x) => x.hex === col.fondo), m = local.mueble ? { hex: local.mueble, ...aLch(local.mueble) } : deFondo && peso(deFondo) >= (marron(deFondo) ? 1 : 0.6) * peso(orden[0]) ? deFondo : orden[0] || { hex: col.fondo, ...aLch(col.fondo) };
  let mueble = local.mueble || (m.L >= 0.4 && m.L <= 0.86 && m.C <= 0.19) ? m.hex : deLch(Math.min(0.86, Math.max(0.4, m.L)), Math.min(m.C, 0.18), m.h);
  if (!local.mueble && distHex(mueble, col.acento) < 0.09 && m.L > 0.46) { const l = aLch(mueble); mueble = deLch(l.L - 0.09, l.C, l.h); } // que la palabra resaltada del subtitulo se despegue del mostrador
  const pared = cremita ? deLch(0.93, 0.05, papel.h) : entibia ? deLch(0.925, 0.055, b.h) : deLch(0.93, 0.03, b.h);
  // zocalo: otro color de la marca que todavia no se vea; si no hay, el del mueble aclarado. Un rojo aclarado da rosa: mejor ladrillo
  const z = orden.find((x) => !marron(x) && tonoLejos(x.h, m.h) > 35 && tonoLejos(x.h, aLch(pared).h) > 35), aclara = (x) => (rojo(x) ? deLch(0.76, 0.065, 48) : deLch(0.77, Math.min(0.085, x.C * 0.6 + 0.02), x.h));
  const zocalo = z ? (z.L > 0.7 && z.C < 0.12 ? z.hex : aclara(z)) : m.L > 0.68 ? deLch(0.9, 0.022, m.h) : aclara(m);
  const suave = entibia ? deLch(0.81, Math.min(0.115, b.C), b.h - 4) : deLch(0.82, Math.min(0.09, b.C), b.h), seVe = (hex) => distHex(hex, mueble) > 0.16;
  return {
    decorado: { pared, zocalo, piso: deLch(0.8, 0.055, 74), mueble, luz: deLch(0.957, 0.055, 92), ...local },
    guarda: { color: cremita ? col.papel : deLch(0.955, 0.045, entibia ? b.h : 90), color2: seVe(suave) ? suave : seVe(col.fondo) ? col.fondo : col.tinta }, // sobre un mueble claro, el segundo dibujo va oscuro
  };
}

/* La palabra resaltada de un remate va sobre acento2: el motor la dibuja con el acento oscurecido con tinta. */
export const fuerteEnRemate = (c) => mezclar(c.acento, c.tinta, 0.26);

/* Los minimos para que se lea. Devuelve [{ nivel: 'MAL' | 'OJO', texto }]. */
export function revisarColores(c) {
  const sale = [], n = (a, b) => (c[a] && c[b] ? contraste(c[a], c[b]) : Infinity), di = (nivel, texto) => sale.push({ nivel, texto }), claro = (h) => aLch(h).L;
  if (c.tinta && c.papel && claro(c.tinta) > claro(c.papel)) { di('MAL', 'La tinta tiene que ser el color oscuro y el papel el claro: con la tinta se dibujan los contornos.'); return sale; }
  if (n('tinta', 'papel') < 7) di('MAL', `tinta sobre papel contrasta ${uno(n('tinta', 'papel'))} (mínimo 7): los globos cuestan leer. Oscurecé la tinta.`);
  if (n('acento', 'papel') < 3) di('MAL', `acento sobre papel contrasta ${uno(n('acento', 'papel'))} (mínimo 3): la palabra resaltada no se lee. Oscurecé el acento.`);
  if (n('tinta', 'acento2') < 4.5) di('MAL', `tinta sobre acento2 contrasta ${uno(n('tinta', 'acento2'))} (mínimo 4,5): los remates no se leen. Aclará el acento2.`);
  if (n('papel', 'fondo') < 4.5) di('MAL', `papel sobre fondo contrasta ${uno(n('papel', 'fondo'))} (mínimo 4,5): los cierres no se leen. Oscurecé el fondo.`);
  if (c.acento && c.tinta && (distHex(c.acento, c.tinta) < 0.12 || n('acento', 'tinta') < 1.5)) di('OJO', 'acento y tinta son casi iguales: la palabra resaltada no se va a notar.');
  if (c.acento2 && c.papel && distHex(c.acento2, c.papel) < 0.08) di('OJO', 'acento2 y papel son casi iguales: un remate se va a ver como una placa común.');
  if (n('acento2', 'fondo') < 2) di('OJO', `acento2 sobre fondo contrasta ${uno(n('acento2', 'fondo'))}: en las portadas no resaltes palabras.`);
  const f = c.acento && c.acento2 && c.tinta ? contraste(fuerteEnRemate(c), c.acento2) : Infinity;
  if (f < 2.6) di('OJO', `la palabra resaltada del remate contrasta ${uno(f)} con acento2: en los remates no resaltes palabras.`);
  return sale;
}

/* Que parte de los bordes del logo desaparece sobre un color, de 0 a 1: { todo, zonas }. Mide bordes y no superficie: un logo con su propia placa
   se lee igual aunque la placa sea del color del fondo. La luz va en escala de contraste, porque negro sobre gris oscuro no se ve.
   zonas = cuanto del logo cae en lugares donde se borra casi entero: una palabra que no se lee, aunque el dibujo de al lado se vea.
   puntos = lo que devuelve leerPuntos(). */
export function sePierde({ px, w, h }, hex) {
  const memo = new Map(), ojo = (r, g, b) => { const k = (r << 16) | (g << 8) | b; let v = memo.get(k); if (!v) { const [, x, y] = aLab([r, g, b]); memo.set(k, (v = [Math.log10((luminancia(aHex([r, g, b])) + 0.05) / 0.05) / 1.322, x, y])); } return v; };
  const sobre = (f) => { const s = new Float32Array(w * h * 3); for (let i = 0; i < w * h; i++) { const a = px[i * 4 + 3] / 255; s.set(ojo(...[0, 1, 2].map((k) => Math.round(px[i * 4 + k] * a + f[k] * (1 - a)))), i * 3); } return s; };
  const real = sobre([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))), claro = sobre([255, 255, 255]), oscuro = sobre([0, 0, 0]);
  const salto = (s, i, j) => Math.hypot(s[i * 3] - s[j * 3], s[i * 3 + 1] - s[j * 3 + 1], s[i * 3 + 2] - s[j * 3 + 2]);
  const N = 24, hay = new Float64Array(N * N), falta = new Float64Array(N * N), suma = (v) => v.reduce((s, x) => s + x, 0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const [X, Y] of [[x + 1, y], [x, y + 1]]) {
    if (X >= w || Y >= h) continue;
    const i = y * w + x, j = Y * w + X, hace = Math.min(0.3, Math.max(salto(claro, i, j), salto(oscuro, i, j))); // con 0,3 de salto alcanza para leer
    if (hace < 0.1) continue;
    const z = Math.floor((y / h) * N) * N + Math.floor((x / w) * N); hay[z] += hace; falta[z] += Math.max(0, hace - salto(real, i, j));
  }
  const total = suma(hay) || 1;
  return { todo: suma(falta) / total, zonas: suma(hay.map((v, z) => (falta[z] > v * 0.8 ? v : 0))) / total };
}

/* 2 = el logo se pierde sobre ese color, 1 = pierde una parte, 0 = se lee entero */
export const pierdeSobre = (puntos, hex) => { const { todo, zonas } = sePierde(puntos, hex); return todo > 0.4 ? 2 : zonas > 0.1 ? 1 : 0; };

/* Lo que trae atras el logo: 'placa' (llega a los bordes pero deja libres las esquinas), 'fondo' (un rectangulo entero) o null (suelto). */
export function detrasDelLogo({ px, w, h }) {
  const tapa = (i) => px[i * 4 + 3] > 200, borde = [];
  for (let x = 0; x < w; x++) borde.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) borde.push(y * w, y * w + w - 1);
  return borde.filter(tapa).length <= borde.length * 0.5 ? null : [0, w - 1, (h - 1) * w, h * w - 1].some(tapa) ? 'fondo' : 'placa';
}

/* Sobre que colores del kit se lee el logo. Devuelve { pierde: [roles], enParte: [roles], aviso: texto o null } */
export function logoSobre(puntos, colores) {
  if (detrasDelLogo(puntos)) return { pierde: [], enParte: [], aviso: null }; // con algo atras se lee igual en cualquier lado
  const nota = Object.fromEntries(['papel', 'acento2', 'fondo'].filter((k) => /^#[0-9a-f]{6}$/i.test(colores[k] || '')).map((k) => [k, pierdeSobre(puntos, colores[k])]));
  const roles = Object.keys(nota), pierde = roles.filter((k) => nota[k] === 2), enParte = roles.filter((k) => nota[k] === 1), mal = [...pierde, ...enParte];
  if (!mal.length) return { pierde, enParte, aviso: null };
  const donde = [pierde.length && `se pierde sobre ${pierde.join(' y ')}`, enParte.length && `pierde una parte sobre ${enParte.join(' y ')}`].filter(Boolean).join(' y ');
  return { pierde, enParte, aviso: `El logo ${donde}: ${mal.includes('papel') ? 'en los vasos y la bolsa' : 'en los cierres'} no se va a leer entero. Ponele una placa detras: nueva-marca.mjs --actualizar --logo marca/logo.png --placa.` };
}
