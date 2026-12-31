# Formato de `marca/marca.json`

Índice: dónde va · campos · letras · guarda, frente y decorado · elenco · qué va en `marca.md` · ejemplo de heladería · ejemplo de ferretería

## Dónde va

Las skills buscan `marca/marca.json` desde la carpeta de trabajo hacia arriba y usan el primero que aparece. Un negocio, una carpeta `marca/` en la raíz del proyecto. Si llevás varios clientes, cada uno en su carpeta con su `marca/` adentro.

Es JSON común, en UTF-8 y sin comentarios. **Todo campo puede faltar**: la skill que lo lee usa un valor neutro y avisa. Por eso conviene dejar vacío lo que no se sabe antes que inventarlo.

## Campos

"Motor" es el de `mini-historias`, que dibuja con esto sin preguntar. `editar-clips` lee lo mismo para títulos, subtítulos y placas, salvo `letras.globo`, `decorado` y `frente`. "Claude" sos vos, cuando escribís guiones, textos o calendarios con cualquiera de las skills.

| Campo | Qué se pone | Quién lo usa | Si falta |
|---|---|---|---|
| `version` | `1` | nadie todavía | nada |
| `nombre` | como lo dice la gente, sin razón social | motor: cartel y cierre | dice "Tu local" |
| `rubro` | en minúscula: "heladería" | Claude y `revisar-marca.mjs` | no se revisa qué se puede prometer |
| `pais` | "Argentina", "México" | Claude, para el trato, las palabras, la moneda y las leyes; `plan-de-contenido`, para los feriados | se supone Argentina y se avisa |
| `lema` | el que ya usan o el que pidan | Claude y la lámina | nada. No inventes uno |
| `logo` | archivo dentro de `marca/`: PNG, JPG, WEBP o SVG | motor: cierre, cartel redondo, vasos y bolsa | sale el nombre escrito |
| `colores` | cinco roles, cada uno con seis cifras: `"#1f5fa8"` | motor: letra, globos, placas, portadas | los de fábrica |
| `letras` | una por rol, de la lista de abajo | motor | las de fábrica |
| `decorado` | colores del local dibujado, de día | motor: todas las escenas en el local | los de fábrica |
| `guarda` | el dibujo que se repite, y sus dos colores | motor: vasos, mostrador y marquesina | sin dibujo |
| `frente` | `toldo` o `ventanal` | motor: decorado `fachada` | toldo |
| `contacto.pedidos` | lo que se lee al final: "copo.ejemplo", "WhatsApp 11...", "pedí en el local" | motor: última placa | usa `contacto.instagram` |
| `contacto.instagram` | `@usuario`, sin enlace | motor si no hay `pedidos`, y Claude | usa `contacto.whatsapp` |
| `contacto.whatsapp`, `contacto.direccion` | número y una referencia que ubique ("frente a la plaza, Boedo"). Otros campos no se usan | motor si faltan los de arriba, en ese orden, y Claude en el texto de publicación | el cierre no dice cómo pedir |
| `voz` | `trato`, `tono`, `decimos`, `no_decimos` | Claude, el motor (`trato`) y la lámina | sale genérico; el trato, según el país: vos en Argentina, Uruguay y Paraguay, tú en los demás |
| `datos` | hechos, con `fuente` y `confirmado` | Claude: de acá salen las historias | sirve para cualquier local |
| `locales` | `nombre` y `zona` de cada uno | Claude | se habla de uno solo |
| `productos` | qué venden y en qué formato, sin precios | Claude | hay que preguntar cada vez |
| `series` | `nombre`, `idea` y `recurso` que se repite | Claude | cada video arranca de cero |
| `elenco` | los personajes fijos, con nombre, quién es cada uno y cómo se dibuja | motor: `h.elenco('norma')` | en cada capítulo salen distintos |

Tres cosas que se pasan por alto:

- **Si se pide por WhatsApp, escribilo en `pedidos`.** El motor no mira `whatsapp`: con ese campo solo, la historia termina sin decir cómo pedir.
- **`confirmado: false` no sale en ningún video.** Es tu lista de cosas para preguntar.
- **En `decimos` podés marcar la palabra que resalta con asteriscos**, igual que en las historias: `"¿Y qué *ruido* hace?"`. Sin asteriscos, la lámina elige sola.

## Letras

| Rol | Opciones | Dónde se ve |
|---|---|---|
| `titulo` | Caprasimo, Chango, Fraunces, Archivo | portada, títulos, remates y cartel |
| `globo` | Grandstander, Bricolage, Archivo | lo que dicen los personajes |
| `relato` | Bricolage, Archivo, Grandstander | subtítulos y placas |
| `mano` | Gochi Hand | pizarras y notas |

Para `titulo`, mirá el cartel del local y elegí la que se le parezca:

| El cartel es | Va |
|---|---|
| Inflado, redondo, de golosina | Chango |
| Gordo y blando, de almacén o panadería de siempre | Caprasimo |
| Fino, con terminaciones, de florería o vinoteca | Fraunces |
| Recto y firme, de ferretería, taller o gimnasio | Archivo |

No hace falta la letra exacta del logo: el logo ya la trae. Otro nombre no da error, pero queda la de fábrica.

## Guarda, frente y decorado

- **`guarda.dibujo`**: `rombos`, `lunares`, `rayas`, `ondas` o `ninguno`. Es lo que se repite en el vaso, la bolsa o los azulejos del local. Otro valor hace dar error a la historia. `color` y `color2` se dibujan sobre `decorado.mueble`.
- **`frente`**: `toldo` dibuja vidriera, puerta y toldo a rayas, con el nombre escrito. `ventanal` dibuja ventanas corridas con vasos apoyados, la guarda en la marquesina y un cartel redondo con el logo: va para heladería, café o kiosco.
- **`decorado`**: `pared`, `zocalo`, `piso`, `mueble` y `luz`. `mueble` pinta mostrador, toldo, lámparas y vasos: tiene que ser el color por el que reconocen el local.
- **La tarde y la noche** las saca el motor tiñendo esos mismos colores. Si el local de noche se ve de otro color, `decorado.tarde` y `decorado.noche` aceptan las mismas claves, pero `colores.mjs` las borra al rehacer el decorado: anotalas al final.
- También acepta `cielo` (lista de dos colores), `marquesina`, `pizarra`, `acero` y `vidrio` (de 0 a 1). Hacen falta pocas veces.

## Elenco

Son los personajes que vuelven: la batidora con nombre, el freezer viejo, el gusto que nadie pide. Va vacío hasta que haya una serie, o si el local ya tiene un personaje propio. Salen de los datos confirmados, no de la nada, y los aprueba el dueño porque van a hablar en su nombre. Nadie real sin permiso.

```json
"elenco": {
  "norma": { "nombre": "Norma", "es": "La batidora del fondo. Trabaja desde las seis y no perdona al que llega tarde.", "cuerpo": "heladera", "color": "#8fb7ea", "accesorios": ["lentes"], "voz": "seca" },
  "sambayon": { "nombre": "Sambayón", "es": "El gusto que nadie pide. Todos los domingos tiene esperanza.", "cuerpo": "batea", "color": "#f0c45a", "accesorios": ["bigoteBlanco"], "voz": "abuelo" }
}
```

- `nombre` y `es` son para escribir el guion: `es` dice cómo es en una frase, con algo que quiere o que le pasa.
- `cuerpo`: batea, cucurucho, vasito, pote, paleta, taza, medialuna, porcion, celular, bolsa, caja, moto, heladera, frasco, cuaderno, nota, freezer, registradora, balanza, pizarra, espejo, tornillo, persona, libre o foto. Si no hay uno igual, elegí el más parecido o `libre`, que lleva un dibujo propio.
- `voz`: media, grave, aguda, nene, abuelo, abuela, galan, diva, ansiosa o seca.
- `ojos`: normales, grandes, chicos, juntos, altos, separados o desparejos. A cada uno los suyos: en chiquito, es lo que más los distingue. Con lentes, los normales.
- `color`, `accesorios`, `textura` y el resto son las mismas opciones que usa `mini-historias` para crear un personaje. Con `cuerpo: "foto"`, la imagen se guarda en `marca/`.
- Un producto envasado con sellos no va acá: ver `afirmaciones.md`.

## Qué va en `marca.md`

El porqué y lo que no entra en un campo: quiénes son, cómo hablan con pares "así sí / así no", las tres situaciones, de dónde salió cada cosa y qué falta. La tabla de colores la escribe `colores.mjs` entre las dos marcas `colores: inicio` y `colores: fin`; el resto es tuyo. No repitas los datos ahí: con dos listas, una queda vieja.

## Ejemplo: una heladería con logo

Negocio inventado. El nombre del logo es azul y se pierde sobre `fondo`: por eso `logo.png` lleva una placa clara detrás.

```json
{
  "version": 1,
  "nombre": "Heladería Copo",
  "rubro": "heladería",
  "pais": "Argentina",
  "lema": "",
  "logo": "logo.png",
  "colores": { "tinta": "#07294f", "papel": "#fffdf8", "acento": "#2c7cd8", "acento2": "#ffc83d", "fondo": "#1f5fa8" },
  "letras": { "titulo": "Chango", "globo": "Grandstander", "relato": "Bricolage", "mano": "Gochi Hand" },
  "decorado": { "pared": "#f7e4bd", "zocalo": "#8fb7ea", "piso": "#d3b997", "mueble": "#1f5fa8", "luz": "#fef0c8" },
  "guarda": { "dibujo": "lunares", "color": "#feefcf", "color2": "#e6b965" },
  "frente": "ventanal",
  "contacto": { "pedidos": "copo.ejemplo", "whatsapp": "", "instagram": "@copo.ejemplo", "direccion": "a la vuelta de la estación" },
  "voz": {
    "trato": "vos",
    "tono": ["cercano", "pícaro", "corto"],
    "decimos": [
      "¿Cuarto o kilo? Acá no se juzga",
      "Probá tranquilo, la cola espera",
      "El limón se termina a las ocho",
      "Ese gusto es de valiente",
      "Mañana hay más, hoy no"
    ],
    "no_decimos": ["delicias", "explosión de sabor", "chistes sobre el cuerpo o la dieta"]
  },
  "datos": [
    { "dato": "Hay 32 gustos y uno más que cambia todos los jueves", "fuente": "pizarra del local, foto del 12/12/2026", "confirmado": true },
    { "dato": "La batidora del fondo se llama Norma", "fuente": "Marta, la dueña", "confirmado": true },
    { "dato": "Un vecino pide sambayón todos los domingos a las diez de la noche", "fuente": "el que atiende a la noche", "confirmado": true },
    { "dato": "Elaboran en el local, atrás del mostrador", "fuente": "Marta, la dueña", "confirmado": true },
    { "dato": "En julio cierran los lunes", "fuente": "historia destacada de Instagram, sin fecha", "confirmado": false }
  ],
  "locales": [{ "nombre": "Copo", "zona": "cerca de la estación" }],
  "productos": ["cuarto", "medio", "kilo", "cucurucho", "palito bombón envasado, con sellos"],
  "series": [
    { "nombre": "Los domingos a las diez", "idea": "el vecino del sambayón y lo que inventa el local para que pruebe otro", "recurso": "el reloj de la pared y la misma silla" }
  ]
}
```

## Ejemplo: una ferretería sin logo

Negocio inventado. Los colores salieron de una foto del cartel; el logo queda vacío hasta que aparezca el original.

```json
{
  "version": 1,
  "nombre": "El Tornillo",
  "rubro": "ferretería",
  "pais": "Argentina",
  "lema": "Si no lo tenemos, lo buscamos",
  "logo": "",
  "colores": { "tinta": "#491514", "papel": "#fffdf8", "acento": "#d43c3e", "acento2": "#f2c12e", "fondo": "#91151d" },
  "letras": { "titulo": "Archivo", "globo": "Grandstander", "relato": "Bricolage", "mano": "Gochi Hand" },
  "decorado": { "pared": "#f5e5bd", "zocalo": "#d4a58e", "piso": "#d3b997", "mueble": "#91151d", "luz": "#fef0c8" },
  "guarda": { "dibujo": "rayas", "color": "#fdefcf", "color2": "#e3bb65" },
  "frente": "toldo",
  "contacto": { "pedidos": "WhatsApp 11 0000-0000", "whatsapp": "11 0000-0000", "instagram": "", "direccion": "frente a la plaza" },
  "voz": {
    "trato": "vos",
    "tono": ["directo", "paciente", "humor seco"],
    "decimos": [
      "¿Y qué ruido hace?",
      "Traeme el que se rompió",
      "Medí dos veces, comprá una",
      "¿Lo querés para hoy o para siempre?",
      "Eso no se rompió: lo ayudaron"
    ],
    "no_decimos": ["soluciones integrales", "la mejor calidad", "cargadas al que no sabe el nombre de la pieza"]
  },
  "datos": [
    { "dato": "La gente pide las piezas haciendo el ruido con la boca", "fuente": "Anselmo, el dueño", "confirmado": true },
    { "dato": "Hay un frasco de tornillos sin nombre arriba de la caja", "fuente": "foto del local, 3/12/2026", "confirmado": true },
    { "dato": "Prestan la escalera a los de la cuadra", "fuente": "reseña de Google, y Anselmo dijo que sí", "confirmado": true },
    { "dato": "Abren a las 7 y media por los albañiles", "fuente": "cartel de la puerta", "confirmado": false }
  ],
  "locales": [{ "nombre": "El Tornillo", "zona": "frente a la plaza" }],
  "productos": ["tornillos sueltos", "copias de llaves", "pintura", "caños"],
  "series": [
    { "nombre": "El coso", "idea": "cada capítulo alguien pide una pieza que no sabe nombrar", "recurso": "el ruido hecho con la boca" }
  ]
}
```
