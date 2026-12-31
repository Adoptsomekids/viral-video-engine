// voseo.mjs: la primera palabra que solo diria quien trata de vos ("probá", "contanos", "querés"), o null. Las plantillas estan en rioplatense y en otro pais no puede quedar ninguna.
const VERBOS = 'prob mir llev compr busc esper necesit cont mand pas cobr habl trabaj qued dej escuch pag us anot avis entr lleg llam olvid prepar cocin coment sum agarr cambi guard etiquet anim apur acerc invit regal fij jug peg sent acord mostr encontr pens and toc aprovech reserv consult disfrut retir ahorr pregunt registr festej descarg visit enter conect relaj abrig brind celebr combin contact ingres sac calific recomend'.split(' ').join('|');
const DE_VOS = new RegExp(`^(?:vos|sos|che|(?:ten|quer|pod|sab|hac|pon|tra|com|volv|conoc|vend|corr|aprend|deb|prefer)és|(?:ten|hac|pon|tra|com|volv|conoc|corr|vend|aprend)é|preferís|vení|venís|venite|decí|decís|decime|decile|(?:ped|escrib|segu|compart|eleg|sub|suscrib|inscrib|divert|vest|serv)i(?:lo|la|los|las|nos|me|te|le|les)|hac[ei]te|haceme|ponete|ponele|traeme|tomá|tomal[oa]|(?:${VERBOS})(?:ás|á|ate|ame|anos|al[oa]s?|ales?))$`);
const EMPIEZA = /^[¡¿"«\s]*((?:eleg|ped|escrib|sub|compart|descubr|segu|sent)í)\s+(?:tus?|el tuyo|la tuya|ya|hoy|online)(?!\p{L})/iu; // "Pedí el tuyo": suelto no, porque "pedí" tambien es pasado
const NO_ES = new Set('está acá allá ojalá quizá mamá papá sofá maracuyá ananá guaraná jacarandá bogotá panamá canadá paraná chachachá animales mandala mandalas'.split(' '));
export function voseo(texto, pais = '') {
  const espania = /espa[ñn]a/i.test(pais); // ahi "venís" y "decís" son de vosotros
  for (const [p] of String(texto).replace(/\*/g, '').matchAll(/\p{L}+/gu)) {
    const x = p.toLowerCase(); if (NO_ES.has(x) || p === 'SOS' || (espania && /ís$/.test(x))) continue;
    if (p.length > 1 && p === p.toUpperCase() && !/[áéí]/.test(x) && x !== 'vos') continue; // en mayusculas suele faltar la tilde: "LLAMANOS" puede ser "llámanos"
    if (DE_VOS.test(x) || (x.length > 3 && /[^r]á$/.test(x))) return p;
  }
  const m = EMPIEZA.exec(texto); return m ? m[1] : null;
}
