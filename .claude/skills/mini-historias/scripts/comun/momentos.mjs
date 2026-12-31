// momentos.mjs: en que segundos conviene mirar una historia.
/* Cada texto ya escrito, el principio y el final de cada escena, y lo que pasa sin texto: ningun hueco de mas de un segundo y medio.
   Si son mas que max, se van primero los rellenos, despues los bordes de escena y recien al final los textos: el remate no puede faltar.
   Devuelve los segundos; .afuera dice cuantos textos no entraron. */
export function momentos(escenas, textos, max = 19) {
  const dentro = (x) => escenas.some((e) => x.t >= e.inicio && x.t < e.fin), sale = [];
  const c = [...textos.map((x) => ({ t: x.t0 + Math.min((x.t1 - x.t0) * 0.7, x.t1 - x.t0 - 0.2), peso: 2 })), ...escenas.flatMap((e) => [{ t: e.inicio + 0.3, peso: 1 }, { t: e.fin - 0.12, peso: 1 }])].filter(dentro).sort((a, b) => a.t - b.t);
  for (const x of c) { const u = sale[sale.length - 1]; if (!u || x.t - u.t > 0.22) sale.push(x); else if (x.peso > u.peso) sale[sale.length - 1] = x; }
  for (let i = sale.length - 1; i > 0; i--) { const a = sale[i - 1].t, b = sale[i].t, n = Math.ceil((b - a) / 1.5) - 1; if (n > 0) sale.splice(i, 0, ...Array.from({ length: n }, (_, j) => ({ t: a + ((j + 1) * (b - a)) / (n + 1), peso: 0 })).filter(dentro)); }
  const conTexto = (l) => l.filter((x) => x.peso === 2).length, antes = conTexto(sale);
  while (sale.length > Math.max(3, max)) { let q = 1, menor = Infinity; for (let i = 1; i < sale.length - 1; i++) { const v = sale[i + 1].t - sale[i - 1].t + sale[i].peso * 2.5; if (v < menor) { menor = v; q = i; } } sale.splice(q, 1); }
  return Object.assign(sale.map((x) => x.t), { afuera: antes - conTexto(sale) });
}
