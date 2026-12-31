# Medidas de los personajes

Para cuando algo que dibujás vos (con `e.svg` o `e.foto`) tiene que tocar a un personaje: un papel en la mano, un sombrero, un gorro de ducha. Si alcanza con `sostiene`, usalo y no midas nada. Todo está en píxeles a escala 1 y sale del motor.

La cuenta, con el personaje en `{ x, y, escala }`: **punto en pantalla = x + escala × (número de lado), y − escala × (número de alto)**. Los altos se miden desde los pies. Si la cámara tiene zoom, usá las mismas medidas: la cámara agranda todo junto.

| Cuerpo | Alto | Ancho | Centro de la cara | Ancho de la cara | Hombros: a cada lado | Hombros: alto | Donde apoya un sombrero |
|---|---|---|---|---|---|---|---|
| batea | 392 | 412 | 262 | 240 | 150 | 206 | 372 |
| cucurucho | 440 | 262 | 336 | 206 | 108 | 292 | 426 |
| vasito | 410 | 292 | 324 | 192 | 128 | 190 | 392 |
| pote | 350 | 332 | 200 | 221 | 138 | 190 | 344 |
| paleta | 446 | 224 | 290 | 202 | 108 | 230 | 430 |
| persona | 530 | 352 | 372 | 216 | 150 | 178 | 492 |
| persona con piernas | 666 | 352 | 508 | 216 | 150 | 314 | 628 |
| taza | 290 | 264 | 142 | 206 | 122 | 120 | 268 |
| medialuna | 328 | 400 | 220 | 173 | 176 | 190 | 312 |
| porcion | 440 | 340 | 232 | 202 | 122 | 210 | 426 |
| celular | 470 | 268 | 278 | 206 | 128 | 220 | 458 |
| bolsa | 466 | 320 | 216 | 221 | 146 | 190 | 352 |
| caja | 340 | 360 | 148 | 221 | 170 | 130 | 268 |
| moto | 424 | 440 | 300 | 144 | 90 | 290 | 414 |
| heladera | 620 | 328 | 442 | 245 | 158 | 330 | 608 |
| frasco | 404 | 304 | 222 | 211 | 146 | 190 | 394 |
| nota | 384 | 344 | 126 | 192 | 166 | 150 | 346 |
| cuaderno | 426 | 330 | 236 | 202 | 140 | 200 | 414 |
| freezer | 322 | 496 | 162 | 226 | 226 | 160 | 314 |
| registradora | 416 | 392 | 218 | 202 | 156 | 200 | 408 |
| balanza | 404 | 352 | 176 | 163 | 130 | 170 | 394 |
| pizarra | 452 | 332 | 286 | 211 | 150 | 240 | 444 |
| espejo | 480 | 312 | 274 | 221 | 150 | 240 | 468 |
| tornillo | 428 | 300 | 284 | 230 | 142 | 222 | 408 |

En la cara, los ojos van a la altura del centro y la boca unos 66 px más abajo (78 en `persona`), por el tamaño de la cara dividido 240. Un cucurucho de dos o tres bochas es más alto: la lámina `catalogo-personajes.jpg` tiene los suyos.

## Dónde queda la mano en cada pose

Desde el hombro, en píxeles a escala 1: primero hacia afuera (negativo, hacia el cuerpo) y después hacia abajo (negativo, hacia arriba). La derecha es la de la derecha de la pantalla.

| Pose | Mano izquierda | Mano derecha |
|---|---|---|
| caidos | +45, +172 | +45, +172 |
| jarra | −17, +77 | −17, +77 |
| arriba | +67, −162 | +67, −162 |
| encogidos | +132, +3 | +132, +3 |
| saluda | +45, +172 | +97, −131 |
| ofrece | +45, +172 | +152, +19 |
| ofreceIzquierda | +152, +19 | +45, +172 |
| muestra | +45, +172 | +113, −98 |
| muestraIzquierda | +113, −98 | +45, +172 |
| senalaDerecha | +45, +172 | +177, −13 |
| senalaIzquierda | +177, −13 | +45, +172 |
| abiertos | +177, +2 | +177, +2 |
| victoria | +80, −159 | −17, +77 |

Ejemplo: un `cucurucho` en x=504, y=1700, a escala 1.5 y con `pose: 'muestra'` tiene la mano derecha en x = 504 + 1.5 × (108 + 113) = 836, y = 1700 − 1.5 × (292 + 98) = 1115.

En `cruzados`, `ruego`, `pensando` y las tres de taparse, las manos van a un punto fijo del cuerpo o de la cara.

## Letras en un dibujo propio

Ancho de cada letra, como parte del tamaño (`font-size`): con 0,4 y tamaño 80, "faltan" ocupa unos 192 px.

| Letra | Minúsculas | MAYÚSCULAS |
|---|---|---|
| `var(--fuente-mano)` | 0,4 | 0,49 |
| `var(--fuente-titulo)`, si es Caprasimo, Fraunces o Archivo | 0,56 | 0,74 |
| `var(--fuente-titulo)`, si es Chango (paletas verano, neon, chicle y medianoche) | 0,74 | 0,92 |
| `var(--fuente-globo)` | 0,48 | 0,5 |
| `var(--fuente-relato)` | 0,45 | 0,55 |

Dejale al papel un 15% de aire de cada lado: la revisión avisa si una palabra se sale.
