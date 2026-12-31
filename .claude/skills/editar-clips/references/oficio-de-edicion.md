# Oficio de edición: de un montón de tomas a un reel que se mira entero

Índice: una frase antes de cortar · elegir tramos · el gancho · el ritmo · estructuras por tipo · títulos y placas · sonido · final y portada · diagnóstico · de dónde sale esto

## Una frase antes de cortar

Escribila antes de tocar `corte.json`: "Este video muestra que ___". "Que el sambayón se hace a mano y tarda." Si para terminarla hace falta un "y además", son dos reels: proponé hacer el segundo con lo que sobra.

Después pasá cada toma por esa frase. La que no la prueba, no va, aunque sea linda.

## Elegir tramos

Con la hoja de cuadros abierta:

- **Buscá gestos completos**: la cuchara que entra, la persiana que sube, la cara al probar. El tramo empieza un par de décimas antes del movimiento y termina apenas se cumple.
- **Tirá las puntas.** El primer y el último segundo de casi toda toma de celular son una mano apretando el botón.
- **De un gesto repetido, suele servir el último**: ya salió la vergüenza.
- **De tres tomas parecidas, una.** La segunda no suma, alarga.
- **Lo quieto va corto.** Una vitrina sin nada que se mueva aguanta 2 segundos; con una mano que entra, 4.
- **Si el mejor momento está al final del material**, poné un segundo y medio de eso adelante y contá cómo se llegó.
- Para afinar el corte: `mirar.mjs` con `--desde` y `--hasta` muestra ese pedazo de a décimas, con la onda del sonido abajo.

Cuando alguien habla, leé de corrido lo que quedó en `dice`. Tiene que sonar a una persona, no a un telegrama, y decir lo mismo que quiso decir. Un "no" que se fue con el silencio da vuelta la frase.

## El gancho

El primer cuadro se mueve y ya muestra de qué se trata. El título va encima de esa imagen, no en una pantalla aparte.

| Tipo | Se ve | Título |
|---|---|---|
| El resultado primero | El budín que se corta y humea | Esto a las 6 era *harina* |
| La pregunta del mostrador | Un pote vacío y la cuchara lista | ¿Cuántos gustos entran en *un cuarto*? |
| Lo que no cierra | Una batea sin cartelito | El gusto que *no* está en el cartel |
| Está por pasar | La pila de cajones que se inclina | Aguantá |
| Te vi | Alguien comiendo del pote con la heladera abierta | Vos, a las *11 de la noche* |
| El error de todos | Un ramo ahogado en agua | Así se te *mueren* las flores |

No son gancho: "hola, ¿cómo están?", el logo, la fachada, "en este video les voy a contar". Si la persona saluda, empezá por su frase más fuerte y mandá el saludo al segundo 4, o afuera.

## El ritmo

- Algo cambia cada 2,5 a 4 segundos, y por primera vez antes del 3. Cambiar no es solo cortar: también es un acercamiento, una placa o una imagen encima.
- La toma que vale el video se deja respirar: el chorro, el corte, la cara. Ahí, 4 segundos sin texto.
- Cuando alguien habla se corta en los puntos, no en las comas.
- Una sola idea: 15 a 30 segundos. Menos, si es un chiste o un gesto. Más, solo si hay historia.

## Estructuras por tipo

**Una persona hablando** (20 a 40 s)

| Tiempo | Qué va |
|---|---|
| 0-3 | Su frase más fuerte, con título arriba |
| 3-25 | Dos o tres ideas. Cada cosa que nombra se ve: `encima` con la toma o la foto |
| final | Lo que pide, y cierre |

Subtítulos `palabra`, `zoom` 1.12 en un segmento sí y otro no para que el corte no salte, música `calma` a volumen 0.7 o ninguna. El error común es dejar la introducción.

**Producto en primer plano** (9 a 20 s)

Entre cuatro y siete tomas de 1,5 a 3 s, de lo grande a lo chico: el conjunto, la mano que entra, la textura, el corte o la cucharada, el bocado. Dos o tres textos con datos de verdad: cómo se llama, qué lleva, cuánto sale si el dueño lo quiere mostrar. Si cruje, chorrea o burbujea, dejá el sonido y sacá la música.

**Detrás de escena** (20 a 45 s)

Un segundo y medio del resultado, y vuelta al principio. La hora en placas ordena todo: "5:40", "7:10", "8:00, abrimos". Lo repetido va a `velocidad` 3 o 4; el gesto difícil, a velocidad normal. Si hay algo que avanza (una obra, un gusto nuevo en prueba), conviene en capítulos: "un día en el local" es de lo que menos rinde.

**Antes y después** (9 a 20 s)

El antes, 2 s. El trabajo, acelerado, 3 a 6 s. El después, 3 s o más, desde el mismo lugar y con el mismo encuadre. El título promete el cambio sin mostrarlo.

**Respuesta a un comentario** (15 a 30 s)

La pregunta en una placa arriba los primeros 3 segundos, copiada como la escribieron y sin el nombre. La respuesta corta en la primera frase: "No lleva." Después la prueba, en imagen. Cerrá pidiendo otra pregunta.

**Nota de voz sobre imágenes** (15 a 30 s)

Para quien no quiere salir en cámara. Una imagen por frase, que muestre lo que se nombra y no otra cosa. Pasale la nota de voz a `proponer.mjs` junto con las fotos y los videos: reparte el tiempo sobre las frases y vos elegís qué imagen va en cada una.

## Títulos y placas

| En vez de | Probá | Por qué |
|---|---|---|
| ¡Imperdible promo! | Martes: *2 docenas* al precio de una | Dice qué y cuándo |
| Pasión por lo que hacemos | A las 4:50 ya estamos *amasando* | Lo prueba en vez de decirlo |
| Calidad y variedad | 11 maneras de pedir *una factura* | Un número se imagina |
| Los mejores precios | Llevate el repuesto y *te lo coloco* | Nadie más dice eso |
| Nuestro producto estrella | El que se *acaba* a las 10 | Cuenta algo |

- Los datos los da el dueño. Si no te los dio, preguntá o escribí un texto que no los necesite. Los de esta tabla son de comercios inventados.
- El texto agrega lo que la imagen no dice. Si se ve una medialuna, no escribas "medialuna".
- Un precio que puede cambiar va mejor en la descripción de la publicación que grabado en el video.
- Una palabra destacada por texto. Si todo grita, no se oye nada.

## Sonido

- El ánimo se elige por lo que tiene que sentir el que mira, no por el rubro. Una ferretería puede ser `picara`.
- Dos o tres efectos por video, y cada uno sobre algo que se ve: un `pop` cuando aparece la placa, un `ding` cuando sale del horno.
- El sonido real vende: el cuchillo en la corteza, el papel que envuelve. Probá `volumen` 1.5 en esa toma.

## Final y portada

- La última imagen antes del cierre es la segunda mejor del video. La mejor va primera.
- Un solo pedido, y que se conteste sin pensar: "¿Con o sin crema?". Pedir que sigan, comenten, compartan y compren junta cuatro pedidos y no logra ninguno.
- Portada: un cuadro que se entienda en chiquito, con la cara o el producto grande y de dos a cuatro palabras. La cara y el texto, en el medio: los bordes se recortan en la grilla del perfil.

## Diagnóstico

| Se siente así | Suele ser | Arreglo |
|---|---|---|
| Arranca lento | Saludo o fachada al principio | Empezá por el tercer segmento |
| Parece un aviso | Adjetivos | Cambiá cada adjetivo por un dato |
| Marea | Todo corta igual de rápido | Dejá dos tomas largas y sacá los acercamientos |
| Se notan los cortes | Mismo encuadre antes y después | `zoom` 1.12 en uno, o `encima` |
| No se sabe qué venden | Nadie lo nombró | Una placa en la primera toma del producto |
| Se hace largo | Dos ideas | Partilo en dos reels |
| Suena a robot | Se cortó todo el aire | `--aire 0.15`, o dejá una pausa antes de lo importante |
| Está prolijo y no pasa nada | Falta una persona | Poné la toma donde alguien se ríe, prueba o se equivoca |

## De dónde sale esto

Es criterio de oficio, apoyado en algunos datos leídos el 29/12/2026. Ninguno garantiza vistas ni ventas, y no hay que prometerlas.

- En 28 Shorts con más de un millón de vistas, la mediana fue de 3,4 s entre cortes (la mitad central, de 2,4 a 4,2) y el primer corte llegó a los 2,8 s. Es de una empresa que vende un editor, y aclara que no prueba causa ([Viibeo](https://www.viibeo.com/research/viral-shorts-pacing)).
- TikTok aconseja a los anunciantes presentar la propuesta en los primeros 3 segundos y el gancho dentro de los primeros 6 ([TikTok](https://ads.tiktok.com/help/article/creative-best-practices?lang=en)).
- En 16.923 videos de comida en TikTok, los que empezaban con una toma linda del plato (34,8%) o con movimiento (33,3%) duplicaron lo habitual de su cuenta más seguido que los que empezaban con un texto (24,9%) ([Virlo](https://virlo.ai/tiktok-ideas/food)).
- La misma medida por formato: antes y después 27,5%, persona hablando 23,5%, un día en la vida 18%, con un promedio de 24,4%. Las diferencias son chicas y no prueban causa ([Virlo](https://virlo.ai/tiktok-formats)).
- No hay acuerdo sobre la duración ideal: cada estudio da otra.
