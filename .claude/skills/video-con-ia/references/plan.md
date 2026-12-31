# El plan: `plan.json`

Un archivo por video. `plan.mjs nuevo` deja un ejemplo entero, de un negocio inventado, para cambiarlo todo. Lo que lee la herramienta va en inglés; lo que lee la persona, en castellano.

Índice: qué toma va primero · el video entero · las fichas · cada toma · dónde va cada archivo · elegir y armar · cuando la revisión no tiene razón · solo para unir tomas

## Qué toma va primero

La herramienta hace imágenes lindas, no una historia. Antes de completar el archivo, contala en una frase: quién quiere qué, y qué se lo complica.

| Lugar | Qué va |
|---|---|
| La primera | el problema o lo más raro, ya empezado. A los 3 segundos se tiene que entender qué pasa |
| Las del medio | lo que lo complica. Otra toma linda del mismo lugar no suma |
| La que resuelve | lo de verdad, filmado: la puerta, el mostrador, el producto |
| La última | algo que ya se vio, cambiado. En el ejemplo, el vasito que vuelve a estar vacío |

Un personaje inventado no entra al local de verdad. Filmá lo que él ve: una mano que empuja la puerta, el cartel, el mostrador que se acerca. Al cortar de una toma a la otra, se entiende que llegó.

Si sacás el negocio y la historia queda igual, falta algo suyo: una costumbre, una frase del mostrador, un objeto.

## El video entero

| Dato | Qué es |
|---|---|
| `nombre` | corto y sin espacios: con él se llaman los archivos |
| `titulo` | lo que se lee en el primer segundo, hasta 45 letras. Entre asteriscos va la palabra que se destaca |
| `cierre` | `{ "texto": "¿Vos cuántas cuadras caminarías?", "dato": "@copo.ejemplo" }`. Con kit de marca, el dato se completa solo |
| `vende` | lo que vende el negocio, en inglés y en singular: `["backpack"]`. Si aparece en una toma GENERAR, la revisión avisa. La comida ya la conoce |
| `herramienta` | `flow` si no se pone nada. También `kling`, `runway-omni`, `runway-kling`, `omni-api`, `kling-api` |
| `cuenta` | `gratis` o `paga`. Cambia los límites, el costo y si se puede publicar |
| `calidad` | `360p`, `720p`, `1080p` o `4K`, según la herramienta |
| `intentos` | cuántas veces se genera cada toma. Tres, si no se pone nada |

El título y el cierre no se le piden a la herramienta: pasan a `corte.json` y se escriben al editar.

## Las fichas

Se escriben una vez y se copian letra por letra en cada pedido. Cómo se hace una buena está en `consistencia.md`.

```json
"personajes": { "Tito": "Tito, a small round penguin puppet made of matte navy blue felt, ..." },
"lugares":    { "nieve": "an endless snowy plain at blue dusk, ..." },
"productos":  { "cucurucho": { "texto": "a waffle cone with two scoops, ...", "fotos": ["imagenes/cucurucho.jpg"] } },
"luz":        "soft cold blue ambient light with one small warm lamp on the right, 50mm lens, ..."
```

- Un personaje con imágenes propias, como la mascota del local, las lleva en `fotos`, igual que el producto. Sin eso, la skill pide las tres vistas y las busca en `imagenes/`.
- Si la historia pasa por dos momentos, o de la calle a un interior, `luz` puede ser `{ "afuera": "...", "adentro": "..." }` y cada toma elige con `"luz": "adentro"`. Con una sola, el farol de la vereda aparece en el living. El lente y los colores van iguales en las dos.

## Cada toma

| Dato | Va en | Qué es |
|---|---|---|
| `id` | todas | número y nombre: `02-camino`. El número no se repite: con él se encuentra el video |
| `tipo` | todas | `FILMAR`, `ANIMAR` o `GENERAR` |
| `dura` | todas | segundos. Para generar, de 4 a 6 |
| `que` | todas | lo que se ve, en castellano, para que la persona lo apruebe. No se manda a la herramienta |
| `personaje`, `lugar`, `producto` | si hay | el nombre de su ficha. Dos personajes van en lista: `["Tito", "Lola"]` |
| `cuadro` | GENERAR | la primera imagen, quieta: dónde está cada cosa |
| `accion` | con IA | qué pasa, por segundos: `["0-2s: he looks up", "2-5s: ..."]` |
| `plano`, `camara` | con IA | encuadre y un solo movimiento. Sin `camara`, queda quieta |
| `sonido` | con IA | el ambiente. Sin él, uno tranquilo |
| `dice` | si alguien habla | `{ "texto": "Llueve, sí.", "voz": "low amused voice" }`: la voz la hace la herramienta |
| `dice`, con la voz de una persona | cualquiera | `{ "texto": "Llueve, sí.", "voz": "con media sonrisa, sin apuro", "grabada": true }`: se graba con el celular y va encima. `"en": 2` la hace empezar en el segundo 2 de la toma |
| `foto` | ANIMAR | la foto propia. Si no está, usa la primera de la ficha del producto |

## Dónde va cada archivo

```
videos/el-viaje/
  plan.json
  imagenes/   tito-frente.png  tito-tres-cuartos.png  tito-entero.png
              lugar-nieve.png  01-nieve.png  cucurucho.jpg
  tomas/      01-nieve-a.mp4  01-nieve-b.mp4  03-mostrador.mp4
  voces/      02-camino.m4a   lo grabado con el celular, en cualquier formato de audio
  salida/     los pedidos, las hojas de control, las fotos recortadas a 9:16 y el video armado
  corte.json  lo deja armar.mjs, para editar-clips
```

`01-nieve.png` es la primera imagen de esa toma. En los videos y las voces alcanza con que el nombre empiece con el número; la letra del final es el intento. Vale igual `.png` que `.jpg`.

## Elegir y armar

| Dato | Para qué |
|---|---|
| `usar` | cuál intento va: `"b"`, o el nombre del archivo si se llama de otra forma. Con uno solo no hace falta |
| `desde`, `hasta` | el tramo bueno, en segundos. Si no están, se saca un cuarto de segundo de cada punta; de una toma filmada más larga que su `dura`, va el medio |
| `encuadre` | de 0 (izquierda) a 100 (derecha), o `[izquierda, arriba]`, cuando la toma o la foto propia no son 9:16 |
| `zoom` | de 1 a 4. Las bandas negras se tapan solas |
| `audio` | `false` la deja muda; un número entre 0 y 3 le cambia el volumen |

En el plan también puede ir `"musica": "tierna"`, con los nombres que usa `editar-clips`. La música se pone ahí, no acá.

## Cuando la revisión no tiene razón

Mira palabras, no entiende la historia. Si marcó algo que está bien, se le avisa en esa toma:

| Dato | Cuándo |
|---|---|
| `"utileria": ["keys"]` | esa palabra está en `vende`, pero en esta toma es una cosa del personaje: las llaves que perdió el vecino, en el video de una cerrajería |
| `"fantasia": true` | aparece algo de lo que venden, o un negocio, pero tan exagerado que nadie lo confunde con el de verdad: un planeta de bizcochuelo, un tornillo con ojos, una planta de tres metros en el colectivo |
| `"probar": true` | la persona quiere intentar igual algo que suele fallar, y sabe que lo paga |
| `"foto": false` | un fondo o una transición que no necesita imagen aprobada antes |
| `"foto_final": "imagenes/x.png"` | la toma tiene que terminar en una imagen exacta: la persiana baja y la persiana alta. Si es GENERAR, `pedidos` trae también el pedido para hacerla. Confirmado en Omni, hasta 10 segundos, y en Kling 4.0, en su modo Keyframes |
| `"pedido": "..."` | el pedido entero escrito a mano. Tiene que traer iguales, letra por letra, las fichas, la luz y lo que se dice. Completá también `cuadro`: de ahí sale la primera imagen |

`fantasia` no es un permiso para mostrar un helado realista que no existe: si alguien puede creer que es el que se vende, va filmado o desde una foto propia.

## Solo para unir tomas que ya están

Sin pedidos ni costo, alcanza con esto. Las rutas salen desde la carpeta del plan:

```json
{
  "nombre": "salio-igual",
  "titulo": "Llovía y *salió igual*",
  "tomas": [
    { "id": "01-lluvia", "tipo": "GENERAR", "usar": "descarga (3).mp4", "hasta": 4 },
    { "id": "02-puerta", "tipo": "FILMAR", "usar": "VID_0042.mp4", "dura": 4 }
  ]
}
```
