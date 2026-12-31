// musica.mjs: musica original por animo. Se compone para la duracion exacta y termina cuando termina la escena.
// La composicion es propia y los instrumentos son grabaciones de dominio publico (instrumentos.mjs): no hay derechos de terceros.
import { SR, Bus, generador, acorde, frase, hz, reverberar, bandoneon, cuerdas as violines, bombo as retumbo, madera as reloj, guira as raspa } from './sintesis.mjs'; // tango y suspenso piden violines y bandoneon, que no hay grabados
import { cuerda, marimba, campanita, piano, arpa, silbido, cuerdas, acordeon, bronce, bajo, bombo, tambor, platillo, maraca, palmas, madera, conga, reiniciar } from './instrumentos.mjs';

const lista = (s) => s.trim().split(/\s+/);
const compases = (s) => s.split('|').map((x) => frase(x));

/* Cada animo: bpm, tiempos por compas, armonia (un acorde por compas), melodia y como toca cada compas. */
const ANIMOS = {
  picara: { bpm: 112, por: 4, sala: 0.14, usa: 'planes, travesuras, alguien que se manda una macana',
    arm: lista('Dm Dm Gm A7 Dm Bb Gm A7'),
    mel: compases('D5/.5 r/.5 A4/.5 r/.5 D5/.5 C#5/.5 D5/.5 r/.5 | F5/.5 r/.5 D5/.5 r/.5 A4/1 r/1 | G4/.5 r/.5 Bb4/.5 r/.5 D5/.5 C#5/.5 D5/.5 r/.5 | E5/.5 r/.5 C#5/.5 r/.5 A4/1 r/1 | D5/.5 r/.5 A4/.5 r/.5 D5/.5 E5/.5 F5/.5 r/.5 | F5/.5 E5/.5 D5/.5 C5/.5 Bb4/1 r/1 | G4/.5 A4/.5 Bb4/.5 G4/.5 E5/.5 r/.5 C#5/.5 r/.5 | D5/.5 r/1.5 A4/.25 r/.25 A4/.25 r/1.25'),
    toca(c) { const { a, nota, golpe, az } = c; nota(bajo, a.bajo, 0, 0.42, 0.8); nota(bajo, a.bajo + 7, 2, 0.42, 0.68); if (c.i % 2) nota(bajo, a.bajo + 11, 3.5, 0.3, 0.5);
      for (const t of [1, 3]) for (const n of a.notas) c.cuerda(n, t, 0.16, 0.3, 0.75, 0.3); golpe(madera(880), 1, 0.3, 0.4); golpe(madera(1180), 3, 0.24, 0.4); if (c.i % 4 === 3) golpe(madera(1180), 3.5, 0.2, 0.4);
      for (let k = 0; k < 8; k++) golpe(maraca(az), k / 2, k % 2 ? 0.1 : 0.05, -0.5); for (const m of c.mel) { golpe(marimba(hz(m.m)), m.t, 0.62, -0.1); golpe(marimba(hz(m.m + 12), 0.3), m.t, 0.13, 0.2); } },
    fin(c) { c.golpe(marimba(hz('D5')), 0, 0.7); for (const n of c.a.notas) c.cuerda(n, 0, 0.5, 0.35, 0.7, 0.9); c.nota(bajo, c.a.bajo, 0, 0.9, 0.85); } },

  tierna: { bpm: 92, por: 4, sala: 0.24, usa: 'carino, familia, reencuentros, agradecimiento',
    arm: lista('F C/E Dm Bb F Gm7 C7 F'),
    mel: compases('C5/1 A4/.5 C5/.5 F5/2 | E5/1 D5/.5 C5/.5 G4/2 | A4/1 D5/.5 C5/.5 A4/2 | Bb4/1 A4/.5 G4/.5 F4/2 | C5/1 A4/.5 C5/.5 F5/2 | G5/1 F5/.5 D5/.5 Bb4/2 | C5/.5 D5/.5 E5/.5 G5/.5 Bb4/2 | A4/1 G4/.5 E4/.5 F4/2'),
    toca(c) { const { a, golpe, nota, az } = c, n = [...a.notas, a.notas[0] + 12]; [0, 2, 1, 3, 2, 1, 3, 2].forEach((k, i) => c.cuerda(n[k % n.length], i / 2, 1.1, i % 4 ? 0.34 : 0.46, 0.42, 1.5)); nota(bajo, a.bajo, 0, 1.5, 0.55); nota(bajo, a.bajo, 2, 1.1, 0.36);
      for (const m of c.mel) golpe(campanita(hz(m.m + 12), 1.8), m.t, 0.34, 0.25); if (c.i > 1) for (const x of a.notas) golpe(cuerdas(hz(x), c.dc, { ataque: 0.5, suelta: 0.5, brillo: 1100 }), 0, 0.045, -0.2); if (c.i > 3) for (let k = 0; k < 8; k++) golpe(maraca(az), k / 2, k % 2 ? 0.09 : 0.04, 0.5); },
    fin(c) { [...c.a.notas, c.a.notas[0] + 12].forEach((n, i) => c.cuerda(n, i * 0.12, 2, 0.45, 0.4, 2.2)); c.golpe(campanita(hz('F6'), 2), 0.5, 0.3, 0.2); c.nota(bajo, c.a.bajo, 0, 1.8, 0.5); } },

  tango: { bpm: 118, por: 4, sala: 0.16, usa: 'drama exagerado, celos, telenovela, despecho; termina con chan-chan',
    arm: lista('Am Am E7 E7 E7 E7 Am Am Dm Dm Am Am B7 E7 Am Am'),
    mel: compases('A4/.5 B4/.5 C5/.5 B4/.5 A4/1 E5/1 | D5/.5 C5/.5 B4/.5 C5/.5 A4/2 | G#4/.5 A4/.5 B4/.5 A4/.5 G#4/1 D5/1 | C5/.5 B4/.5 A4/.5 B4/.5 G#4/2 | E4/.5 G#4/.5 B4/.5 D5/.5 F5/1 E5/1 | D5/.5 C5/.5 B4/.5 A4/.5 G#4/2 | A4/.5 C5/.5 E5/.5 A5/.5 G5/1 E5/1 | F5/.5 E5/.5 D5/.5 C5/.5 A4/1 r/1 | D5/.5 E5/.5 F5/.5 A5/.5 F5/2 | E5/.5 D5/.5 C#5/.5 D5/.5 A4/2 | C5/.5 D5/.5 E5/.5 A5/.5 E5/2 | D5/.5 C5/.5 B4/.5 C5/.5 A4/2 | D#5/.5 E5/.5 F#5/.5 A5/.5 F#5/1 D#5/1 | E5/.5 D5/.5 B4/.5 G#4/.5 E4/2 | A4/.5 B4/.5 C5/.5 D5/.5 E5/1 G#4/1 | A4/1 r/1 E5/.5 r/.5 A4/.5 r/.5'),
    toca(c) { const { a, golpe, nota } = c; for (let k = 0; k < 4; k++) { const f = k % 2 ? 0.62 : 1; nota(bajo, a.bajo + (k % 2 ? 7 : 0), k, 0.34, 0.85 * f); for (const n of a.notas) golpe(bandoneon(hz(n - 0), 0.13, { fuerza: f }), k, 0.15 * f, -0.35); golpe(piano(hz(a.notas[0] - 12), 0.3, 0.3), k, 0.3 * f, 0.3); }
      for (const m of c.mel) { const d = Math.max(0.16, m.d * c.neg * (m.d >= 1 ? 0.92 : 0.7)); golpe(bandoneon(hz(m.m), d, { fuerza: 1 }), m.t, 0.33, 0.05); if (c.i >= 8) golpe(violines(hz(m.m + 12), d + 0.05, { ataque: 0.04, suelta: 0.07, brillo: 3200 }), m.t, 0.12, 0.35); } },
    chan: true,
    fin(c) { const V = acorde('E7', 4), h = (a, t, v) => { for (const n of a.notas) c.golpe(bandoneon(hz(n), 0.17, { fuerza: 1.2 }), t, 0.24 * v, -0.2); c.nota(bajo, a.bajo, t, 0.34, 1 * v); c.golpe(piano(hz(a.bajo + 12), 0.4, 0.4), t, 0.5 * v, 0.2); for (const n of a.notas) c.golpe(violines(hz(n + 12), 0.16, { ataque: 0.008, suelta: 0.05, brillo: 3000 }), t, 0.1 * v, 0.3); }; h(V, 0, 1); h(c.a, 1, 0.72); } },

  alegre: { bpm: 124, por: 4, sala: 0.12, usa: 'verano, promos, anuncios, buena noticia',
    arm: lista('G D Em C G D C G'),
    mel: compases('D5/.5 B4/.5 D5/.5 G5/1 D5/.5 B4/1 | A4/.5 B4/.5 A4/.5 F#4/1 A4/1.5 | B4/.5 E5/.5 B4/.5 G4/1 B4/.5 E5/1 | D5/.5 C5/.5 B4/.5 A4/.5 G4/1 r/1 | D5/.5 B4/.5 D5/.5 G5/1 A5/.5 B5/1 | A5/.5 G5/.5 F#5/.5 D5/1 A4/1.5 | C5/.5 E5/.5 G5/.5 E5/.5 D5/1 B4/1 | A4/.5 B4/.5 G4/1 r/2'),
    toca(c) { const { a, golpe, nota, az } = c, n = [...a.notas, a.notas[0] + 12]; for (const [t, sube, v] of [[0, 0, 1], [1, 0, 0.8], [1.5, 1, 0.6], [2.5, 1, 0.7], [3, 0, 0.8], [3.5, 1, 0.6]]) (sube ? [...n].reverse() : n).forEach((x, i) => c.cuerda(x, t + i * 0.018 / c.neg, 0.42, 0.3 * v, 0.72, 0.5));
      nota(bajo, a.bajo, 0, 0.5, 0.75); nota(bajo, a.bajo, 1.5, 0.3, 0.5); nota(bajo, a.bajo + 7, 2, 0.5, 0.65); golpe(bombo(), 0, 0.62); golpe(bombo(), 2, 0.55); golpe(palmas(az), 1, 0.4, 0.15); golpe(palmas(az), 3, 0.44, -0.15); for (let k = 0; k < 8; k++) golpe(maraca(az), k / 2, k % 2 ? 0.2 : 0.1, 0.45);
      if (c.i > 0) for (const m of c.mel) { golpe(silbido(hz(m.m + 12), Math.max(0.12, m.d * c.neg * 0.85), az), m.t, 0.2, -0.1); if (c.i >= 4) golpe(campanita(hz(m.m + 12), 0.7), m.t, 0.13, 0.35); } },
    fin(c) { [...c.a.notas, c.a.notas[0] + 12].forEach((n, i) => c.cuerda(n, i * 0.03, 1.2, 0.42, 0.7, 1.1)); c.nota(bajo, c.a.bajo, 0, 1, 0.8); c.golpe(bombo(), 0, 0.6); c.golpe(palmas(c.az), 0, 0.4); c.golpe(campanita(hz('G6'), 1.4), 0, 0.22, 0.3); } },

  cumbia: { bpm: 96, por: 4, sala: 0.13, usa: 'fiesta, barrio, promo de fin de semana, final feliz',
    arm: lista('Am Am Dm Dm E7 E7 Am Am'),
    mel: compases('E5/.5 r/.25 E5/.25 D5/.5 C5/.5 E5/1 r/1 | C5/.5 r/.25 C5/.25 B4/.5 A4/.5 C5/1 r/1 | F5/.5 r/.25 F5/.25 E5/.5 D5/.5 F5/1 r/1 | A5/.5 G5/.5 F5/.5 E5/.5 D5/1 r/1 | G#4/.5 B4/.5 E5/.5 D5/.5 B4/1 r/1 | D5/.5 C5/.5 B4/.5 G#4/.5 E4/1 r/1 | A4/.5 C5/.5 E5/.5 A5/.5 E5/1 r/1 | C5/.5 B4/.5 A4/1 r/2'),
    toca(c) { const { a, golpe, nota, az } = c; nota(bajo, a.bajo, 0, 0.6, 0.9); nota(bajo, a.bajo + 7, 2, 0.32, 0.72); nota(bajo, a.bajo + 12, 3, 0.32, 0.66); for (let k = 0; k < 4; k++) { golpe(raspa(az), k, 0.3, 0.45); golpe(raspa(az, 0.05), k + 0.5, 0.2, 0.45); golpe(raspa(az, 0.05), k + 0.75, 0.16, 0.45); for (const n of a.notas) c.cuerda(n, k + 0.5, 0.13, 0.26, 0.8, 0.25); }
      golpe(bombo(), 0, 0.6); golpe(bombo(), 2, 0.5); golpe(conga(196), 1, 0.26, -0.4); golpe(conga(262), 3, 0.38, -0.4); golpe(conga(262), 3.5, 0.32, -0.4); if (c.i % 4 === 3) [0, 0.25, 0.5, 0.75].forEach((x, i) => golpe(conga(330 - i * 30), 3 + x, 0.3, -0.2)); for (const m of c.mel) golpe(acordeon(hz(m.m), Math.max(0.09, m.d * c.neg * 0.8)), m.t, 0.27, 0.05); },
    fin(c) { for (const n of c.a.notas) { c.golpe(acordeon(hz(n), 0.5), 0, 0.17); c.cuerda(n, 0, 0.5, 0.3, 0.8, 0.6); } c.nota(bajo, c.a.bajo, 0, 0.8, 0.9); c.golpe(bombo(), 0, 0.6); c.golpe(raspa(c.az, 0.2), 0, 0.3, 0.4); } },

  nostalgia: { bpm: 96, por: 3, sala: 0.32, usa: 'recuerdos, el abuelo, la historia del local, despedidas',
    arm: lista('C G/B Am F C/E Dm G7 C'),
    mel: compases('E5/2 D5/1 | D5/2 B4/1 | C5/2 E5/1 | A4/3 | G4/1 C5/1 E5/1 | F5/2 D5/1 | B4/1 D5/1 F5/1 | E5/3'),
    toca(c) { const { a, golpe } = c; golpe(piano(hz(a.bajo + 12), 1.9), 0, 0.42, -0.2); [1, 2].forEach((t) => a.notas.slice(0, 3).forEach((n) => golpe(piano(hz(n), 0.9, 0.6), t, 0.12, -0.05))); for (const m of c.mel) golpe(piano(hz(m.m + 12), 1.2 + m.d * 0.5), m.t, 0.36, 0.15); if (c.i > 1) for (const n of a.notas.slice(0, 3)) golpe(cuerdas(hz(n), c.dc + 0.2, { ataque: 0.45, suelta: 0.5, brillo: 1300 }), 0, 0.055, 0); },
    fin(c) { [...c.a.notas, c.a.notas[0] + 12, c.a.notas[1] + 12].forEach((n, i) => c.golpe(piano(hz(n), 2.4, 1.6), i * 0.16, 0.3, i * 0.08)); c.golpe(piano(hz(c.a.bajo + 12), 2.4, 1.6), 0, 0.4, -0.2); } },

  suspenso: { bpm: 76, por: 4, sala: 0.34, usa: 'espera, decision, alguien llega, cuenta regresiva',
    arm: lista('Dm Dm Dm Dm'), mel: [[]],
    toca(c) { const { golpe } = c, s = Math.min(5, Math.floor(c.i / 1)); golpe(violines(hz(38 + (s > 2 ? 1 : 0)), c.dc + 0.1, { ataque: 0.3, suelta: 0.3, brillo: 700 }), 0, 0.34); const n = 62 + s; for (let k = 0; k < 16; k++) { golpe(violines(hz(n), 0.13, { ataque: 0.01, suelta: 0.05, brillo: 1700 }), k / 4, 0.055 + 0.012 * s, -0.3); golpe(violines(hz(n + 1), 0.13, { ataque: 0.01, suelta: 0.05, brillo: 1700 }), k / 4 + 0.125, 0.04 + 0.01 * s, 0.3); }
      for (let k = 0; k < 4; k++) golpe(reloj(k % 2 ? 760 : 1020), k, 0.26, 0.2); golpe(retumbo(0.3, 40), 0, 0.62); golpe(retumbo(0.3, 40), 0.32, 0.42); golpe(retumbo(0.3, 40), 2, 0.62); golpe(retumbo(0.3, 40), 2.32, 0.42); },
    fin(c) { for (const n of [38, 50, 62, 65, 69]) c.golpe(violines(hz(n), 1, { ataque: 0.01, suelta: 0.7, brillo: 1800 }), 0, 0.13); c.golpe(retumbo(0.4, 38), 0, 0.8); } },

  epica: { bpm: 104, por: 4, sala: 0.28, usa: 'hazanas chicas contadas en grande, el delivery que llega a tiempo, lanzamientos',
    arm: lista('Dm Bb F C Dm Bb Gm A7'), mel: compases('D5/1.5 E5/.5 F5/2 | D5/1.5 F5/.5 Bb5/2 | A5/1.5 G5/.5 F5/2 | E5/1.5 D5/.5 C5/2 | D5/1.5 E5/.5 F5/2 | F5/1.5 G5/.5 Bb5/2 | A5/1 G5/1 D5/2 | C#5/2 E5/2'),
    toca(c) { const { a, golpe, az } = c, r = a.bajo + 12, p = [0, 0, 7, 0, 12, 0, 7, 0]; p.forEach((s, k) => golpe(cuerdas(hz(r + s), 0.22, { ataque: 0.008, suelta: 0.08, brillo: 2300 }), k / 2, k % 4 ? 0.19 : 0.28, k % 2 ? 0.25 : -0.25)); golpe(cuerdas(hz(a.bajo), c.dc, { ataque: 0.05, suelta: 0.2, brillo: 600 }), 0, 0.26); golpe(bombo(0.45, 44), 0, 0.95); golpe(bombo(0.4, 52), 1.5, 0.6); golpe(bombo(0.45, 44), 2, 0.8); golpe(tambor(az), 3, 0.34); golpe(bombo(0.4, 60), 3.5, 0.5);
      if (c.i > 1) for (const m of c.mel) { golpe(bronce(hz(m.m - 12), m.d * c.neg), m.t, 0.26, -0.1); golpe(cuerdas(hz(m.m), m.d * c.neg, { ataque: 0.05, brillo: 2800 }), m.t, 0.13, 0.2); } },
    fin(c) { for (const n of c.a.notas) { c.golpe(bronce(hz(n), 1.3), 0, 0.2); c.golpe(cuerdas(hz(n + 12), 1.3, { ataque: 0.01, suelta: 0.8, brillo: 2600 }), 0, 0.12); } c.golpe(bombo(0.6, 40), 0, 1); c.nota(bajo, c.a.bajo, 0, 1.3, 0.8); } },

  calma: { bpm: 78, por: 4, sala: 0.22, usa: 'noche tranquila, sobremesa, explicar algo sin apuro, fondo para voz',
    arm: lista('Fmaj7 Em7 Dm7 Cmaj7'), mel: compases('A4/1.5 C5/.5 E5/2 | D5/1.5 B4/.5 G4/2 | F4/1.5 A4/.5 C5/2 | B4/1.5 G4/.5 E4/2'),
    toca(c) { const { a, golpe, nota, az } = c; a.notas.forEach((n, i) => { golpe(arpa(hz(n), 1.9), 0 + i * 0.02, 0.17, -0.2 + i * 0.12); golpe(arpa(hz(n), 1), 2.5 + i * 0.02, 0.11, -0.2 + i * 0.12); }); nota(bajo, a.bajo, 0, 1.2, 0.6); nota(bajo, a.bajo + 7, 2.66, 0.6, 0.4); golpe(bombo(0.24, 50), 0, 0.5); golpe(bombo(0.24, 50), 1.66, 0.34); golpe(tambor(az, 0.14), 1, 0.15); golpe(tambor(az, 0.14), 3, 0.16); for (let k = 0; k < 4; k++) { golpe(platillo(az), k, 0.13, 0.35); golpe(platillo(az), k + 0.62, 0.08, 0.35); } if (c.i > 1) for (const m of c.mel) golpe(arpa(hz(m.m + 12), 1.4), m.t, 0.16, 0.2); },
    fin(c) { c.a.notas.forEach((n, i) => c.golpe(arpa(hz(n), 2.4), i * 0.07, 0.2, -0.2 + i * 0.12)); c.nota(bajo, c.a.bajo, 0, 1.6, 0.55); } },
};

export const animos = () => Object.fromEntries(Object.entries(ANIMOS).map(([k, v]) => [k, v.usa]));

/* Compone `seg` segundos. final=true hace que cierre con una cadencia; si no, se corta con un fundido corto. */
export function componer(nombre, seg, { semilla = 1, final = true } = {}) {
  const A = ANIMOS[nombre];
  if (!A) throw new Error(`No existe la musica "${nombre}". Opciones: ${Object.keys(ANIMOS).join(', ')}. Tambien podes pasar un archivo propio: "musica/tema.mp3".`);
  reiniciar(); const az = generador(semilla * 101 + 7), bus = new Bus(seg + 1.4);
  let neg = 60 / A.bpm; const cola = A.chan ? 1.5 : 1.35; // segundos que ocupa el cierre
  let hasta = seg;
  if (final && seg > cola + neg * 2) { const n = Math.max(2, Math.round((seg - cola) / neg)); neg = (seg - cola) / n; hasta = n * neg; } // ajusta el tempo para que el cierre caiga en tiempo
  const contexto = (t0, i, nom) => { const a = acorde(nom, 4); if (a.notas[0] > 67) a.notas = a.notas.map((x) => x - 12); const golpe = (y, t, v = 1, pan = 0) => { const T = t0 + t * neg; if (T < (i === null ? seg + 1 : hasta - 0.02)) bus.suma(y, T + (i === null ? 0 : az() * 0.006), v * (0.94 + az() * 0.12), pan); };
    return { a, i, az, neg, dc: A.por * neg, golpe, nota: (f, m, t, d, v) => golpe(f(hz(m), d, az), t, v), cuerda: (m, t, d, v, br, cola2) => golpe(cuerda(hz(m), d, { brillo: br, cola: cola2, az }), t, v, 0.2) }; };
  for (let i = 0; i * A.por * neg < hasta - 0.02; i++) { const c = contexto(i * A.por * neg, i, A.arm[i % A.arm.length]); c.mel = A.mel[i % A.mel.length] || []; A.toca(c); }
  if (final) A.fin(contexto(hasta, null, A.arm[0]));
  reverberar(bus, { mezcla: A.sala });
  const f = Math.floor((final ? 0.5 : 0.16) * SR), fin = Math.floor((final ? seg : seg + 0.05) * SR); // apaga antes del corte
  for (let i = fin - f; i < bus.n; i++) { const g = i >= fin ? 0 : (fin - i) / f; if (i >= 0) { bus.L[i] *= g; bus.R[i] *= g; } }
  const r = bus.rms(); if (r) bus.escala(0.1 / r); // todas parten del mismo nivel (-20 dB)
  return bus;
}
