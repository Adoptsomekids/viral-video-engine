# corte.json: todo lo que se puede poner

Índice: cómo se lee · ejemplo completo · segmentos · encuadre · textos · subtítulos y palabras · voz aparte · música y sonidos · logo, cierre, portada y colores · recetas · comandos y opciones · lo que ya se hace solo

## Cómo se lee

Es la lista de qué pedazo va, en qué orden y con qué encima. `proponer.mjs` escribe el borrador y vos lo completás.

- **Segundos**: `desde` y `hasta` son los del video original, los que están escritos en la hoja de cuadros. `en` (placas, sonidos, portada) es el segundo del reel terminado: `editar.mjs` imprime esa tabla cada vez que corre.
- **Rutas**: se buscan desde la carpeta de `corte.json`. Con barra común: `videos/marta.mp4`.
- **Textos**: `*palabra*` la destaca con el color de acento. `|` parte el renglón donde vos digas.
- Lo que no se pone toma un valor razonable. Una clave mal escrita se avisa y se ignora.

Lo mínimo que funciona:

```json
{ "segmentos": [ { "video": "videos/vitrina.mp4", "desde": 2, "hasta": 6 } ] }
```

## Ejemplo completo

```json
{
  "nombre": "domingo",
  "titulo": { "texto": "El gusto que *no* está en el cartel", "dura": 2.8 },
  "segmentos": [
    { "video": "videos/marta.mp4", "desde": 7.43, "hasta": 9, "dice": "Se llama Domingo en la abuela." },
    { "video": "videos/marta.mp4", "desde": 14.07, "hasta": 16.92, "zoom": 1.12, "encima": { "foto": "fotos/pote.jpg", "en": 0.9, "dura": 1.5 } },
    { "placa": "A las seis de la *mañana*", "dura": 1.5 },
    { "video": "videos/marta.mp4", "desde": 19.99, "hasta": 22.67 },
    { "video": "videos/vitrina.mp4", "desde": 5, "hasta": 8, "encuadre": 40, "titulo": "La vitrina, *recién cargada*" }
  ],
  "subtitulos": { "estilo": "palabra", "lugar": "abajo" },
  "musica": "alegre",
  "sonidos": [ { "nombre": "whoosh", "en": 4.4 } ],
  "logo": true,
  "cierre": { "texto": "¿Qué gusto *falta*?", "dato": "Pedí en copo.com.ar", "dura": 2.6 },
  "portada": { "en": 9.4, "titulo": "El gusto *escondido*" }
}
```

## Segmentos

Van uno atrás del otro, en el orden de la lista. Cada uno es un `video`, una `foto` o una `placa`.

| Clave | Qué hace | Si falta |
|---|---|---|
| `video`, `desde`, `hasta` | un pedazo de un video. En vez de `hasta` se puede poner `dura` | el video entero |
| `foto`, `dura` | una foto JPG, PNG o WEBP, que se acerca despacio sola | 2.5 s |
| `placa`, `dato`, `dura` | pantalla de color de la marca con un texto y, abajo, un dato chico | lo que tarda en leerse |
| `encuadre` | qué parte se ve en vertical (ver abajo) | 50, el centro |
| `zoom` | de 1 a 4. Con `[1, 1.15]` se acerca de a poco | 1 |
| `luz` | de 0.5 a 2.5. Con 1.3 se levanta una toma oscura; `mirar.mjs` dice cuánto pide cada una | 1 |
| `velocidad` | de 0.25 a 10. 2 es el doble de rápido. Fuera de 0.5 a 2 va sin sonido | 1 |
| `volumen` | de 0 a 3. Con 0 no se oye | 1, o 0 si hay `voz` |
| `titulo` | un texto en placa mientras dura ese segmento | nada |
| `encima` | otra imagen que lo tapa un rato, mientras sigue el sonido de abajo | nada |
| `dice`, `nota` | apuntes para vos. No cambian el video | nada |

`encima` lleva `video` (con `desde`) o `foto`, y además `en` (segundos desde que empieza el segmento), `dura`, `encuadre`, `zoom`, `luz` y `velocidad`. Puede ser una lista. Es la mejor forma de tapar un corte: mientras la persona cuenta el gusto, se ve el gusto.

## Encuadre

- `50` muestra el centro, `0` lo de más a la izquierda, `100` lo de más a la derecha. Los videos horizontales traen esa regla dibujada en la hoja de `mirar.mjs`, con la ventana que propone en punteado. Si lo importante cambia de lugar, propone un encuadre para cada tramo y `proponer.mjs` usa el que corresponde.
- `[30, 70]` elige a lo ancho y a lo alto. La segunda cifra sirve cuando hay zoom o el video es más alto que 9:16.
- `"entero"` muestra la toma completa, con la misma imagen desenfocada de fondo. Usalo cuando lo que importa ocupa todo el ancho: una vitrina, un equipo de gente, una mesa servida.

## Textos

`titulo` es el primer texto del video. Puede ser una frase suelta o `{ "texto", "dura", "lugar", "estilo" }`.
`placas` es una lista de textos en cualquier momento: `{ "texto", "en", "dura", "lugar", "estilo" }`.

- `lugar`: `arriba`, `medio` o `abajo`. Todos caen dentro de la zona que no tapan los botones de las apps.
- `estilo`: `titulo` (grande, con contorno), `placa` (caja de color) o `mano` (escrito a mano, para un comentario al margen).
- La letra se achica sola para entrar. Igual, el título funciona con menos de 45 letras y la placa con menos de 64.
- Dos textos en el mismo lugar al mismo tiempo se marcan con MAL. Con subtítulos abajo, dejá los demás arriba.

## Subtítulos y palabras

`"subtitulos": { "estilo": "palabra", "lugar": "abajo" }`. Con `palabra` se resalta la que se está diciendo; con `frase` va el renglón entero sobre una banda, más sobrio. Las palabras de cada video se buscan solas en `salida/palabras/`. Si están en otro lado: `"palabras": "ruta/marta.json"`.

`palabras.mjs` deja además un `.txt` con un renglón por frase:

```
[  7,54 -   8,89] Se llama Domingo en la abuela.
[ 14,18 -  16,81] Lleva dulce de leche, nueces y un toque de café.
```

Para corregir, editá ese archivo (las palabras, o los segundos si una frase quedó corrida) y volvé a leerlo con `--corregir`. Escribí como se lee, no como suena: "$ 3.500", "1/4 kg", el nombre del gusto con mayúscula. Los "eh" y los "este..." no salen en los subtítulos, aunque se oigan.

El texto de `--texto` tiene que decir lo mismo que se oye, en el mismo orden. Las muletillas y lo que se repitió pueden faltar: `proponer.mjs` las saca igual. Si sobra una frase, avisa cuál no oyó y la deja afuera; si falta, dice en qué segundos hay voz sin texto. Con cualquiera de los dos avisos, compará los segundos del `.txt` con la onda de la hoja. Si es largo o lleva comillas adentro, guardalo en un archivo y pasalo con `--guion`.

## Voz aparte

Una nota de voz de WhatsApp, o cualquier audio, encima de las imágenes: `"voz": "nota.ogg"`. Para usar solo pedazos, una lista de `{ "archivo", "desde", "hasta" }`, que suenan uno atrás del otro. Con `en` se elige el segundo del reel donde entra. Los subtítulos salen de esa voz y los videos quedan mudos, salvo que les pongas `volumen`.

`proponer.mjs` ya lo deja armado: saca los silencios de la voz y reparte las fotos y los videos en el orden de la carpeta, cada uno con una `nota` que dice qué frase suena en ese momento. Si hay pocas imágenes, un video largo aparece más de una vez, en otro pedazo. Cambiá cuál va en cada renglón para que se vea lo que se nombra, y dejá `dura` como está: sigue a la voz.

## Música y sonidos

`"musica"` es un ánimo, la ruta de un archivo propio o `null`. Con más detalle: `{ "animo": "calma", "volumen": 0.7, "semilla": 4 }` (la semilla cambia apenas cómo la toca; para otra melodía, otro ánimo) o `{ "archivo": "tema.mp3", "desde": 12, "volumen": 1 }`. Baja sola cuando alguien habla. Sin música, el sonido de la última toma sigue por debajo del cierre y se apaga de a poco, si en esa toma no habla nadie y no hay una placa en el medio. Si alguien habla, el cierre queda mudo: poné música, aunque sea baja.

| Ánimo | Para |
|---|---|
| `alegre` | promos, anuncios, verano |
| `picara` | humor, travesuras |
| `cumbia` | fiesta, barrio, fin de semana |
| `calma` | explicar algo, fondo para voz |
| `tierna` | familia, agradecimiento |
| `nostalgia` | la historia del local |
| `suspenso` | espera, sorpresa, cuenta regresiva |
| `epica` | una hazaña chica contada en grande, un lanzamiento |
| `tango` | drama exagerado |

`sonidos` es una lista de `{ "nombre", "en", "volumen", "tono" }`. Nombres: pop, click, whoosh, boing, ding, campana, tictac, splat, crunch, gota, lamida, golpe, chan, sorpresa, derrota, redoble, magia, brillo, caja, aplauso, latido, error, mensaje, teclas, lapiz, camara, suspiro, moto, viento, freezer, tambor, grillo, maquina, chirrido, vapor, persiana, murmullo, remate, platillo, triangulo, latigo, cascabel, pandereta, rasca. Con dos o tres por video alcanza. `en` es cuando empieza, no cuando pega: casi todos pegan enseguida, pero `redoble` tarda 1,47 s, `persiana` 1,30, `derrota` 0,86, `chan` 0,52 y `remate` 0,37. Para que el `chan` caiga en el segundo 5, `"en": 4.48`.

## Logo, cierre, portada y colores

- `logo`: `true` usa el del kit de marca. También una ruta, o `{ "archivo": "logo.png", "lugar": "derecha" }`. Va chico, arriba, y se esconde cuando hay un texto ahí.
- `cierre`: la última pantalla. `texto` es la pregunta o el nombre, `dato` es cómo encontrarlos. Arriba se ve el cuadro de la portada. Con `imagen` va otro: un segundo del reel, la ruta de una foto, o `false` para el color liso. Con `"logo": false` no lo muestra. `false` para no ponerlo.
- `portada`: `en` es el segundo del reel que se congela, sin subtítulos, con `titulo`. Sin `lugar`, el título va arriba o abajo, donde menos tape. `false` para no hacerla.
- `colores`: `tinta`, `papel`, `acento`, `acento2` y `fondo` en formato `#rrggbb`. Pisa los del kit de marca solo en este video.

## Recetas

Subtitular un video que ya está editado, sin tocar nada más:

```json
{ "segmentos": [ { "video": "videos/marta.mp4" } ], "subtitulos": { "estilo": "frase" }, "musica": null, "cierre": false, "portada": false }
```

Tomas del producto con una nota de voz:

```json
{
  "titulo": "Cómo sale un *cuarto*",
  "voz": "nota.ogg",
  "segmentos": [
    { "video": "videos/vitrina.mp4", "desde": 1, "hasta": 4, "encuadre": 35 },
    { "foto": "fotos/pote.jpg", "dura": 2.5 },
    { "video": "videos/vitrina.mp4", "desde": 5, "hasta": 8, "encuadre": "entero" }
  ],
  "subtitulos": {},
  "musica": "calma",
  "cierre": { "texto": "Heladería Copo", "dato": "Mitre 1450" }
}
```

Antes y después, con el proceso acelerado en el medio:

```json
{
  "titulo": "De esto a *esto*",
  "segmentos": [
    { "foto": "fotos/pote.jpg", "dura": 1.8, "titulo": { "texto": "Antes", "lugar": "abajo" } },
    { "video": "videos/vitrina.mp4", "desde": 0, "hasta": 8, "velocidad": 4 },
    { "video": "videos/vitrina.mp4", "desde": 4, "hasta": 7, "zoom": [1, 1.1], "titulo": "Después" }
  ],
  "musica": "suspenso",
  "sonidos": [ { "nombre": "brillo", "en": 3.8 } ],
  "cierre": { "texto": "¿Se *nota*?", "dato": "@heladeriacopo" }
}
```

Que se escuche el producto (crocante, chorro, cuchara), sin música:

```json
{
  "titulo": { "texto": "Subí el *volumen*", "estilo": "mano" },
  "segmentos": [ { "video": "videos/vitrina.mp4", "desde": 1, "hasta": 7, "volumen": 1.6, "zoom": [1, 1.2] } ],
  "musica": null,
  "cierre": { "texto": "Heladería Copo", "dato": "Mitre 1450" }
}
```

## Comandos y opciones

| Comando | Opciones |
|---|---|
| `mirar.mjs <archivos o carpeta>` | `--cada 0.5` un cuadro cada medio segundo · `--desde 12 --hasta 16` mira de cerca ese tramo |
| `palabras.mjs <video o audio>` | `--texto "..."` · `--guion texto.txt` · `--transcribir` · `--corregir archivo.txt` · `--nombres "Copo, sambayón"` ayuda a la transcripción con palabras raras |
| `proponer.mjs <archivos o carpeta>` | `--pausa 0.45` silencio desde el que corta · `--aire 0.1` lo que deja en cada punta · `--sin-palabras` corta solo por el sonido · `--pisar` reemplaza el `corte.json` que ya había |
| `editar.mjs <corte.json>` | `--revisar` controla sin armar nada · `--borrador` a la mitad de tamaño · `--sin-musica` agrega esa versión · `--liviano` agrega una copia chica · `--red tiktok` avisa qué textos quedan debajo de sus botones · `--salida nombre` |
| `revisar-video.mjs <video.mp4>` | Controla cualquier video terminado, también uno que no salió de acá: medidas, volumen, silencios, peso, y una hoja con cuadros para mirar. `--cuadros 24` cuántos, si no alcanza con uno cada segundo y cuarto · `--json` solo los datos |

`mirar`, `palabras` y `proponer` trabajan en la carpeta de `--en`, o en la actual. `editar` usa la de `corte.json`. Los tres primeros aceptan varios archivos o una carpeta, menos `palabras`, que va de a uno.

## Lo que ya se hace solo

No hace falta tratarlo antes ni pedirle a la persona que lo haga: videos girados, HDR del iPhone, cuadros por segundo variables, 4K, notas de voz en `.ogg` u `.opus`. A cada pedazo se le saca el zumbido grave y el ruido parejo de fondo, y se emparejan los volúmenes. Al final se controla que ningún texto quede afuera, encimado o demasiado rápido, y que no se corte una palabra.
