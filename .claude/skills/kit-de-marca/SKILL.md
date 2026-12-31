---
name: kit-de-marca
description: "Arma el kit de marca de un negocio: colores sacados del logo o del cartel, letras, forma de hablar, datos reales y una lámina para aprobar. Lo leen las demás skills de video, así todo sale con la cara del local. Alcanza con un manual de marca o con apenas un Instagram y una foto del frente. Usar cuando digan \"armame la marca del local\", \"sacá los colores del logo\", \"cada video me sale distinto\", \"te paso el Instagram y fijate cómo somos\", \"cambiamos el logo\", o si otra skill busca marca/marca.json y no existe. No diseña logos. No usar para hacer el video: eso es de `mini-historias` o `editar-clips`."
license: MIT
compatibility: Necesita Node 22 o más nuevo y Google Chrome. No instala nada.
metadata:
  version: "1.1.0"
---

# Kit de marca

Una carpeta `marca/` con los colores, el logo, las letras, la forma de hablar y los datos reales de un negocio, más dos láminas para que las apruebe quien manda en la marca. Las demás skills la leen solas y dejan de preguntar lo mismo. La persona no programa: lo técnico lo resolvés vos y le hablás en criollo.

**Adaptate al país del negocio.** Estas instrucciones están en rioplatense, pero lo que anotes y lo que le digas a la persona van como se habla ahí: trato (vos, tú o usted), palabras, moneda y costumbres. El país sale de `pais` en `marca/marca.json`, de la ciudad o de cómo te escriben; si no alcanza, preguntalo. Las leyes que citan las guías son las de Argentina: en otro país, averiguá las de ahí antes de afirmar algo.

Los comandos usan `${CLAUDE_SKILL_DIR}`. Si aparece sin reemplazar, usá la carpeta donde está este archivo. Se corren parado en la carpeta del negocio. Si no podés, todos aceptan esa carpeta: es el primer argumento de `nueva-marca.mjs`, `revisar-marca.mjs` y `muestra.mjs`, y va después de `--guardar` o `--decorado` en `colores.mjs`.

## Reglas que no se negocian

1. **Mirá antes de preguntar.** Si preguntás lo que está escrito en el cartel, la persona se cansa y no contesta lo único que no se podía ver.
2. **En lo ajeno, solo lectura.** No publiques, no comentes, no sigas ni edites nada en sus cuentas: lo ven sus clientes. Los archivos originales no se tocan: el logo se copia.
3. **Cada dato dice de dónde salió**, y lo que viste vos arranca con `"confirmado": false`. Si no, un horario viejo de la web termina en un video.
4. **Lo que no sabés queda vacío.** Un lema o una historia inventados se vuelven oficiales: la próxima skill los lee como ciertos.
5. **Cinco preguntas como mucho, juntas y con tu propuesta adentro.** "¿Qué tono quieren?" no lo contesta nadie. "Los haría cercanos y con humor seco, sin diminutivos, ¿va?" se contesta con un sí.
6. **La voz se copia, no se embellece.** Van frases textuales del mostrador. "Calidad y servicio" le queda bien a cualquiera, así que no dice nada. El lema es de ellos: si piden uno gastado, anotalo, decí en una línea qué pierde y ofrecé otro apoyado en un hecho.
7. **Lo que promete salud no entra.** "Sin TACC" y "vegano", solo con el papel a la vista; "artesanal", si lo confirma quien lo hace. Tabaco, vapeadores y apuestas no se publicitan. Lo que se anota acá se repite en todos los videos.
8. **Mirá las láminas con Read y esperá el sí.** Los controles no ven un logo mordido ni un verde que no es el del cartel.

## Pasos

1. **Mirar.** Leé `references/relevar.md` y recorré lo que haya: archivos de la carpeta, web, Instagram, carta, fotos, Canva u otro conector. Anotá cada cosa con dónde la viste. Si ya existe `marca/marca.json`, andá a "Si ya hay un kit".
2. **Sacar los colores, sin guardar**: `node "${CLAUDE_SKILL_DIR}/scripts/colores.mjs" logo-original.png`. Si es una foto del frente o una captura, abrila con Read, fijate dónde está el cartel y pasá solo eso: `--zona "10,5,80,25"` (desde la izquierda, desde arriba, ancho y alto, en porcentaje). Si hay manual, van los códigos en lugar de la imagen: `"#1f5fa8,#ffc83d"`. Con un logo en blanco y negro, los colores son los del local.
3. **Proponer y preguntar en un solo mensaje**: colores por su nombre, letra de los títulos, tres palabras de tono con una frase de ejemplo, los datos que encontraste y lo que falte saber. Si ya tenés nombre y colores, no frenes a esperar: armá el borrador y mandá ese mensaje junto con las láminas. Con algo adelante se contesta más rápido, y lo dudoso queda en "Qué falta".
4. **Crear el kit**: `node "${CLAUDE_SKILL_DIR}/scripts/nueva-marca.mjs" --nombre "Panadería La Espiga" --rubro "panadería" --pais Argentina --logo logo-original.png`. Si no hay logo, va sin `--logo`. Después, el comando del paso 2 con `--guardar`: `node "${CLAUDE_SKILL_DIR}/scripts/colores.mjs" logo-original.png --guardar`.
5. **Completar a mano** `marca/marca.json` (voz, datos, contacto, guarda, frente, productos y, si hay personajes que vuelven, `elenco`) según `references/formato.md`, y `marca/marca.md` según `references/voz.md`.
6. **Revisar**: `node "${CLAUDE_SKILL_DIR}/scripts/revisar-marca.mjs"`. Corregí cada MAL y decidí sobre cada OJO.
7. **Armar las láminas**: `node "${CLAUDE_SKILL_DIR}/scripts/muestra.mjs"`. Abrí con Read `marca/salida/muestra-marca.jpg` y `marca/salida/muestra-video.jpg`, arreglá lo que moleste y recién ahí mostralas. En vez de "¿te gusta?", preguntá algo que se conteste mirando: "¿este es el azul del cartel?", "¿cuál de las cuatro guardas se parece a su vaso?", "¿esto lo dirían así?".
8. **Cerrar.** Con el sí, pasá a `true` los datos que confirmaron, anotá en `marca.md` quién aprobó y cuándo, y repetí el paso 6. Sin el sí, el kit queda como borrador y lo decís.

## Qué preguntar

De estas, hasta cinco, y solo las que no se pudieron ver:

- ¿Tenés el logo original, o sabés quién lo hizo? Sirve un PNG sin fondo o un SVG. Si solo hay un PDF, que lo exporten.
- Encontré esto en tu Instagram y en el cartel: (los datos). ¿Sigue siendo así?
- Los haría (tono). ¿De qué no se quieren reír nunca?
- ¿Cómo se pide: por WhatsApp, por la página, en el local?
- Si venden comida: ¿tienen algo envasado con sellos negros?
- ¿Quién da el sí final?

## Si ya hay un kit

No lo rehagas: actualizá lo que cambió y seguí desde el paso 6.

| Cambió | Qué hacer |
|---|---|
| El logo | `node "${CLAUDE_SKILL_DIR}/scripts/nueva-marca.mjs" --actualizar --logo nuevo.png`. El anterior queda como `logo-anterior.png` |
| Los colores | `node "${CLAUDE_SKILL_DIR}/scripts/colores.mjs" nuevo.png --guardar`. Lo de antes queda al lado, en `marca-anterior.json` |
| Un solo color | El mismo comando, fijándolo: `--acento "#c0392b" --guardar`. Los demás se acomodan. Con `--mueble "#8fd2c1"` se fija el mostrador |
| Frases, datos, guarda, contacto, personajes fijos | Editá `marca.json` a mano |

Las historias ya hechas no cambian solas: `mini-historias` les aplica el kit nuevo con su opción `--actualizar`.

## Qué leer y cuándo

| Cuándo | Archivo |
|---|---|
| Antes de mirar, o si faltan datos | `references/relevar.md` |
| Al completar `marca.json` | `references/formato.md` |
| Al escribir el tono, las frases y `marca.md` | `references/voz.md` |
| Un color sale MAL, hay uno solo, el logo se pierde o la lámina no parece del local | `references/colores.md` |
| Venden comida, alcohol o medicamentos, o alguna frase promete algo | `references/afirmaciones.md` |

## Trampas conocidas

- **El logo quedó con relleno blanco adentro de las letras**: volvé a traerlo con `nueva-marca.mjs --actualizar --logo archivo --sin-fondo todo`. **Le falta un pedazo**: lo mismo, con `--con-fondo`.
- **El logo se pierde, entero o una palabra**: en los cierres, si es del color de `fondo`; en los vasos y la bolsa, si es claro. Una placa detrás lo resuelve en todas las skills: `node "${CLAUDE_SKILL_DIR}/scripts/nueva-marca.mjs" --actualizar --logo marca/logo.png --placa`. Si no quieren placa, `references/colores.md` tiene otras salidas.
- **El logo parece un parche pegado**: salió de una foto o una captura. Dejá `"logo": ""` y sale el nombre escrito hasta que llegue el original. Lo mismo si piden un logo nuevo: acá no se diseña, y con el nombre alcanza para arrancar.
- **Hay marrones o grises que no son de la marca**: se metió la calle o la comida. Usá `--zona`.
- **La historia da error con la guarda**: `guarda.dibujo` solo acepta rombos, lunares, rayas, ondas o ninguno.
- **Cambiaste un color a mano y el local dibujado sigue igual**: `node "${CLAUDE_SKILL_DIR}/scripts/colores.mjs" --decorado` lo rehace desde los colores del kit.
- **El video sale con otra marca**: las skills usan la carpeta `marca/` más cercana hacia arriba. Fijate si quedó una en una subcarpeta.
- **`colores.mjs` dice que falta el código, o muestra la ayuda**: el color iba sin comillas. `#` suelto corta el comando.
- **La imagen no abre**: las fotos HEIC de iPhone se piden en JPG. Un manual en PDF se lee con Read y se pasan los códigos; el logo del PDF hay que pedirlo en PNG o SVG.
- **Instagram pide entrar**: no entres con ninguna cuenta. Pedí capturas.

## Entrega

En `marca/` quedan `marca.json`, `marca.md`, `logo.png` y, dentro de `salida/`, las dos láminas. Acompañalas con un mensaje corto:

- Qué colores y qué letra quedaron, por su nombre. Separá lo que es de la marca de lo que propusiste vos.
- Cómo van a hablar, con dos frases de ejemplo.
- Qué datos están sin confirmar: no salen en ningún video hasta que digan que sí.
- Qué falta y a quién pedírselo. Lo más común es el logo original en alta.
- Lo que no comprobaste: si el color es igual al del cartel real, porque la luz y la pantalla lo cambian. Y que lo legal es una lectura, no asesoramiento.

Con el kit aprobado se puede hacer el primer video: `mini-historias` para una historia animada, `editar-clips` si ya filmaron algo, `video-con-ia` para tomas generadas, `plan-de-contenido` para decidir qué publicar. Si alguna no está instalada, el kit sirve igual para cuando esté.
