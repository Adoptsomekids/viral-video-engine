# Otros rubros: la misma máquina, otro mostrador

Índice: método · tabla por rubro · tres semillas desarrolladas · dibujar lo que falta · temas delicados

## Método

La estructura no cambia. Cambian tres cosas:

1. **Quién se queja.** Buscá el objeto que está siempre, ve todo y no puede hablar.
2. **El dato que solo sabe quien atiende.** Pedilo con las preguntas de `oficio.md`.
3. **La regla rara del rubro.** Todo oficio tiene una: no se corta el pelo antes de una fiesta, el pan de ayer no se nombra, la última empanada no la agarra nadie.

## Tabla por rubro

| Rubro | Quién se queja | Preguntá | Semilla | Piezas del motor |
|---|---|---|---|---|
| Panadería | la última medialuna | ¿a qué hora se acaba qué? | Nadie se la lleva por educación. Son las ocho. | `medialuna`, `mostrador` |
| Cafetería | la taza de siempre | ¿quién se queda tres horas con un café? | La taza lleva dos horas vacía y él sigue "terminando un mail". | `taza`, `mostrador` |
| Pizzería | la porción fría | ¿cuál es la mitad y mitad más rara? | Media y media de dos que no se hablan. | `porcion`, `cocina` |
| Rotisería, vianda | el tupper que no volvió | ¿qué te devuelven y qué no? | Vuelve al local después de tres años. Con otra tapa. | `pote` con `rotulo: 'DEVOLVER'`, `mostrador` |
| Kiosco | la moneda, la persiana | ¿qué se pide a las tres de la mañana? | La moneda gastada que hace meses da vueltas y nadie quiere recibir. (Una golosina con sellos no va de personaje.) | `libre`, `fachada` de noche |
| Juguería | la licuadora | ¿qué piden "con todo" y no terminan? | "Con todo", pide. La licuadora ya sabe quién va a dejar la mitad. | `libre`, `mostrador` con `estantes: 'frutas'` |
| Verdulería | el tomate del fondo | ¿qué toca la gente sin comprar? | Lo aprietan todos y no lo lleva nadie. | `libre`, `mostrador` |
| Librería escolar | la lapicera del mostrador | ¿qué te piden prestado y no vuelve? | La prestan "un segundito" para firmar. Ya conoció once bolsillos. | `libre`, `mostrador` |
| Ferretería | el tornillo sin nombre | ¿cómo piden lo que no saben nombrar? | "Un coso que va en la cosa." | `tornillo`, `mostrador` |
| Peluquería | el espejo | ¿qué dicen antes de arrepentirse? | "Solo las puntas." El espejo ya sabe. | `espejo`, `persona` |
| Veterinaria | la balanza | ¿quién llega más nervioso, el perro o el dueño? | El que tiembla no es el perro. | `balanza`, `persona` |
| Gimnasio | la bicicleta del fondo | ¿en qué mes no viene nadie? | Todos la eligen en septiembre, para llegar al verano. En octubre le cuelgan una toalla. | `libre`, `lunares` |
| Taller mecánico | el ruidito | ¿cómo te imitan el ruido? | El ruido desaparece apenas entra al taller. | `moto`, `libre` |
| Inmobiliaria | la llave | ¿qué mira la gente que no es la casa? | Mostró el departamento cuarenta veces. Nadie abrió la ventana. | `libre`, `living` |
| Tienda de ropa | la percha | ¿qué se prueban siempre y nunca llevan? | Todos los sábados se prueba el mismo saco. "Lo estoy pensando." Van dos inviernos. | `libre`, `persona` |
| Consultorio, estudio | la silla de la sala | ¿qué leen mientras esperan? | La revista es de 2014 y todos la conocen de memoria. | `libre`, `living` |
| Software, servicios | la planilla | ¿qué hacen a mano que da vergüenza contar? | "Versión final final 3" ya no recuerda quién era. | `cuaderno`, `celular` |
| Reparto, logística | el paquete | ¿cuál es la dirección más difícil? | "Tocá timbre, no anda. Gritá Marta." | `caja`, `moto`, `calle` |

## Tres semillas desarrolladas

**Panadería, "La última" (20 s).** La medialuna quiere que alguien se la lleve antes del cierre. Se lo impide la educación: todos dicen "no, llevala vos". Pierde si se hace de noche: mañana es "de ayer". Cambia cuando entra un pibe que no saluda a nadie y la señala con el dedo. Última imagen: la bandeja vacía y dos señoras que se miran ofendidas. Pista: al principio una de ellas ya la estaba mirando.

**Peluquería, "Las puntas" (25 s).** El espejo quiere una clienta que sepa lo que quiere. Se lo impide la frase "solo las puntas". Pierde la calma: hace veinte años que ve la misma cara después. Cambia cuando una dice "cortá todo" y es la única que sale contenta. Última imagen: la peluquera frente al espejo, sola, cortándose "solo las puntas".

**Taller, "El ruidito" (15 s).** El auto hace *cric cric* toda la semana. Entra al taller y se calla: no quiere que lo abran. El dueño jura que hacía ruido; el mecánico lo mira como a un chico que inventó dolor de panza para faltar. Sale, dobla la esquina: *cric cric*. Remate: el auto, aliviado: "Zafé". Se le cae el paragolpes.

## Dibujar lo que falta

Con `cuerpo: 'libre'` cualquier objeto tiene cara. El dibujo se apoya en y=0, centrado en x=0, y crece hacia arriba (y negativa). Contorno de 9 con `var(--tinta)` para que combine con el resto.

```js
const espejo = h.personaje('Espejo', {
  cuerpo: 'libre', color: '#cfe9f2', voz: 'seca', alto: 520, ancho: 360,
  cara: { x: 0, y: -300, k: 1, piel: '#cfe9f2' },
  dibujo: `<path d="M-60,0H60L30,-70H-30Z" fill="#8a5a34" stroke="var(--tinta)" stroke-width="9" stroke-linejoin="round"/>
    <ellipse cx="0" cy="-300" rx="180" ry="220" fill="#8a5a34" stroke="var(--tinta)" stroke-width="9"/>
    <ellipse cx="0" cy="-300" rx="150" ry="190" fill="#cfe9f2" stroke="var(--tinta)" stroke-width="7"/>
    <path d="M-90,-380L-20,-460" stroke="#fff" stroke-width="16" stroke-linecap="round"/>`,
});
const tornillo = h.personaje('Tornillo', {
  cuerpo: 'libre', color: '#b9c2cc', voz: 'nene', alto: 430, ancho: 260,
  cara: { x: 0, y: -330, k: 0.9, piel: '#b9c2cc' },
  dibujo: `<path d="M-48,-210H48L40,-40L0,0L-40,-40Z" fill="#b9c2cc" stroke="var(--tinta)" stroke-width="9" stroke-linejoin="round"/>
    <path d="M-50,-170L50,-190M-48,-120L48,-140M-44,-70L44,-90" stroke="var(--tinta)" stroke-width="9" stroke-linecap="round"/>
    <path d="M-130,-230Q-130,-430 0,-430T130,-230Q130,-205 0,-205T-130,-230Z" fill="#cdd5dd" stroke="var(--tinta)" stroke-width="9"/>`,
});
```

Para que quede parejo con los del motor:

- **Medidas**: de 380 a 640 de alto y de 260 a 400 de ancho. La cara va en el tercio de arriba, con `k` = ancho ÷ 256, para que lo ocupe de lado a lado.
- **Orden**: lo que se escribe primero queda atrás. La cara la pone el motor encima de todo; lo que vaya adelante de ella (anteojos, bigote, flor) no lo dibujes, usá `accesorios`.
- **Un detalle que lo distinga chiquito**, en la grilla: la raya de la media, el asa de la taza. Con dos colores alcanza.
- **Varios iguales** (medias, tuercas, llaves): escribí una función que arme el dibujo según color y medida, y dale a cada uno otros `ojos` y otro accesorio. Si hay muchos de fondo, controlá con `--en` que no quede un par de ojos encima de otro.

**Una mano que entra de arriba.** Elige, señala, deja o se lleva el producto en cualquier rubro, y evita dibujar a una persona entera. El punto 0,0 es la punta de los dedos.

```js
const MANO = `<g stroke="var(--tinta)" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"><path d="M-78,-1700H78V-236H-78Z" fill="#2a6fb0"/><path d="M-92,-262H92V-190H-92Z" fill="#fff6e6"/>
  <path d="M-76,-196C-108,-150 -104,-70 -78,-24Q-62,18 -38,2Q-20,30 2,8Q24,30 42,2Q66,16 80,-24C104,-74 104,-150 76,-196Z" fill="#e0a67c"/><path d="M-38,2V-62M2,8V-66M42,2V-62" fill="none"/><path d="M-86,-150C-126,-112 -112,-50 -62,-46C-26,-44 -20,-88 -56,-92" fill="#e0a67c"/></g>`;
const mano = h.personaje('Dueño', { cuerpo: 'libre', cara: false, dibujo: MANO, alto: 260, ancho: 200, voz: 'seca' });
// en la escena: baja, habla y se lleva a la medialuna
const m = e.pone(mano, { x: 640, y: -60, sombra: false, capa: 45 });
m.va({ y: 700 }, { en: 0.3, dura: 0.5, curva: 'sale' });
m.dice('Vos te quedás.', { en: 0.9, lugar: [300, 470] });
m.va({ y: 840 }, { dura: 0.25, espera: true });
for (const x of [m, medialuna]) x.va({ y: '-=1100' }, { en: e.ahora, dura: 0.6, curva: 'entra' });
```

Si tenés una foto del objeto con fondo transparente, `cuerpo: 'foto'` le pone cara a la foto real.

El local se arma con los decorados del motor. `mostrador` y `salon` llenan la pared con lo que se vende: `e.decorado('mostrador', { estantes: ['herramientas', 'latas'] })`.

| Rubro | `estantes` |
|---|---|
| Librería, papelería | `['libros', 'cajas']` |
| Ferretería, pinturería | `['herramientas', 'latas']`, `['latas', 'cajas']` |
| Almacén, kiosco, dietética | `['frascos', 'botellas']`, `['bolsas', 'latas']` |
| Panadería | `'panes'` |
| Verdulería, juguería | `'frutas'`, `['frutas', 'frascos']` |
| Vinoteca, limpieza | `'botellas'` |
| Ropa, zapatería | `'ropa'`, `['zapatos', 'cajas']` |
| Vivero, florería | `'plantas'` |
| Juguetería | `['juguetes', 'cajas']` |
| Veterinaria, forrajería | `['bolsas', 'latas']` |
| Farmacia, perfumería | `['frascos', 'cajas']` |

Los colores son los de la marca; `productos: ['#b9c2cc', '#8a5a34']` pone otros. `fachada` lleva el nombre del local en `rotulo`, y `persiana` es la entrada vista desde adentro, para abrir o cerrar el día.

## Temas delicados

- **Salud, veterinaria, odontología, estética**: nada de antes y después inventados, curas ni plazos. Puede haber reglas del colegio profesional: que lo confirme quien atiende.
- **Gimnasio, nutrición, ropa**: el chiste nunca es el cuerpo de alguien.
- **Inmobiliaria, seguros, finanzas, abogacía**: sin promesas de ganancia ni de resultado. Revisá si hay que mostrar matrícula.
- **Tabaco, vapeadores, apuestas y juegos de azar**: no se hacen, aunque el dueño quiera. La [ley 26.687](https://www.argentina.gob.ar/normativa/nacional/ley-26687-183207/texto) (art. 5) prohíbe publicitar tabaco por cualquier medio, y el decreto 602/2013 nombra internet. La ley 27.834 ([arts. 8 y 9](https://comercioyjusticia.info/leyes-y-comentarios/oficializan-ley-de-prevencion-de-la-ludopatia-y-regulacion-de-juegos-de-azar-y-apuestas-en-linea/)), vigente desde diciembre de 2026, prohíbe publicitar juegos de azar y apuestas en línea, redes incluidas.
- **Alcohol**: nada dirigido a menores de 18 ni con menores tomando, y nada que lo muestre como ayuda para rendir, seducir o pelear. Lleva a la vista "Beber con moderación" y "Prohibida su venta a menores de 18 años" ([ley 24.788](https://www.argentina.gob.ar/normativa/nacional/ley-24788-42480/texto), art. 6).
- **Medicamentos**: los de venta bajo receta no se anuncian al público ([ley 16.463](https://www.argentina.gob.ar/normativa/nacional/ley-16463-20414/texto), art. 19). Con los de venta libre, frená hasta que la farmacia lo consulte.
- **Chicos**: no se usan imágenes de menores sin permiso escrito de madre, padre o tutor.
- **Alimentos envasados con sellos**: leé "Qué se puede decir" en `heladerias.md`; la ley es la misma para todos.
- Estas son señales para frenar y preguntar, no asesoramiento.
