/* habla.js: reparte un texto en silabas con tiempos.
   Lo usan el navegador (bocas y aparicion de palabras) y Node (voz sintetizada),
   por eso la boca y el sonido siempre coinciden. */
(function (g) {
  'use strict';

  const VOCALES = 'aeiouáéíóúü';
  const FUERTES = 'aeoáéóíú';
  const SIN_TILDE = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u' };
  const NUMEROS = { 0: 'cero', 1: 'uno', 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco', 6: 'seis', 7: 'siete', 8: 'ocho', 9: 'nueve' };
  const PAUSAS = { ',': 0.16, ';': 0.2, ':': 0.2, '.': 0.28, '!': 0.28, '?': 0.28, '…': 0.42 };

  const esVocal = (c) => VOCALES.includes(c);

  const limpiar = (palabra) => palabra.toLowerCase().replace(/[0-9]/g, (d) => NUMEROS[d]).replace(/[^a-záéíóúüñ]/g, '');

  /* "Nooo", "Mmm": tres letras iguales o mas son una sola, sostenida. Devuelve la palabra sin repetir y cuanto se estira cada letra. */
  function estirar(limpia) {
    let texto = '';
    const largos = [];
    for (let i = 0; i < limpia.length;) {
      const base = SIN_TILDE[limpia[i]] || limpia[i];
      let j = i;
      while (j < limpia.length && (SIN_TILDE[limpia[j]] || limpia[j]) === base) j++;
      if (j - i > 2) { const tilde = [...limpia.slice(i, j)].find((c) => c !== base); largos.push({ i: texto.length, veces: Math.min(4.5, 1 + 0.7 * (j - i - 2)) }); texto += tilde || base; } else texto += limpia.slice(i, j);
      i = j;
    }
    return { texto, largos };
  }

  function partirPalabra(palabra) {
    const limpia = estirar(limpiar(palabra)).texto;
    if (!limpia) return [];
    const partes = [];
    let actual = '';
    let tieneVocal = false;
    for (let i = 0; i < limpia.length; i++) {
      const c = limpia[i];
      if (esVocal(c)) {
        const previa = actual[actual.length - 1];
        // hiato: dos vocales fuertes seguidas van en silabas distintas (he-la-de-ri-a)
        if (tieneVocal && previa && esVocal(previa) && FUERTES.includes(previa) && FUERTES.includes(c)) {
          partes.push(actual);
          actual = '';
        }
        actual += c;
        tieneVocal = true;
      } else {
        // una consonante abre silaba nueva solo si despues viene otra vocal
        if (tieneVocal && [...limpia.slice(i)].some(esVocal)) {
          partes.push(actual);
          actual = '';
          tieneVocal = false;
        }
        actual += c;
      }
    }
    if (actual) partes.push(actual);
    return partes;
  }

  function silabaTonica(partes, palabra) {
    const conTilde = partes.findIndex((p) => /[áéíóú]/.test(p));
    if (conTilde >= 0) return conTilde;
    if (partes.length === 1) return 0;
    return /[aeiouns]$/i.test(palabra.replace(/[^a-záéíóúüñ]/gi, '')) ? partes.length - 2 : partes.length - 1;
  }

  /* Devuelve { silabas:[{t,d,vocal,ataque,tonica,palabra,final,pregunta,exclama}], palabras:[{texto,t,d}], dura }.
     ritmo 1 = habla de personaje, clara y agil (unas 6,5 silabas por segundo). */
  function silabear(texto, opciones) {
    const ritmo = (opciones && opciones.ritmo) || 1;
    const base = 0.142 / ritmo;
    const silabas = [];
    const palabras = [];
    let t = 0;
    const trozos = String(texto).replace(/\*/g, '').replace(/\.\.\./g, '…').split(/\s+/).filter(Boolean);
    trozos.forEach((trozo, iPal) => {
      const partes = partirPalabra(trozo);
      const { largos } = estirar(limpiar(trozo));
      let letra = 0;
      const inicio = t;
      const tonica = silabaTonica(partes, trozo);
      const cierre = trozo.replace(/["'»”)\]]+$/, '').slice(-1);
      const finDeFrase = /[.!?…]/.test(cierre) || iPal === trozos.length - 1;
      partes.forEach((p, i) => {
        const vocal = SIN_TILDE[[...p].find(esVocal)] || [...p].find(esVocal) || (/[mnz]/.test(p) ? 'm' : p.includes('r') ? 'r' : 'x'); // sin vocales: mmm, grrr, shhh
        const esFinal = finDeFrase && i === partes.length - 1;
        const veces = largos.filter((l) => l.i >= letra && l.i < letra + p.length).reduce((a, l) => a * l.veces, 1);
        letra += p.length;
        const d = base * (i === tonica ? 1.22 : 0.94) * (esFinal ? 1.45 : 1) * veces;
        silabas.push({
          t, d, vocal, ataque: esVocal(p[0]) ? '' : p[0], tonica: i === tonica,
          palabra: iPal, final: esFinal, pregunta: cierre === '?', exclama: cierre === '!',
        });
        t += d;
      });
      if (!partes.length) t += base * 0.6;
      palabras.push({ texto: trozo, t: inicio, d: Math.max(0.05, t - inicio) });
      if (iPal < trozos.length - 1) t += (PAUSAS[cierre] || 0) / ritmo;
    });
    return { silabas, palabras, dura: t };
  }

  /* Tiempo minimo que un texto tiene que quedar en pantalla para leerse sin apuro. */
  function tiempoDeLectura(texto, cps) {
    const largo = String(texto).replace(/\*/g, '').trim().length;
    return Math.max(0.85, 0.35 + largo / (cps || 17));
  }

  const Habla = { silabear, partirPalabra, tiempoDeLectura };
  g.Habla = Habla;
  if (typeof module !== 'undefined' && module.exports) module.exports = Habla;
})(typeof globalThis !== 'undefined' ? globalThis : this);
