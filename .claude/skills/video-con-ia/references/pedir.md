# Cómo se escribe un pedido

`plan.mjs pedidos` arma cada pedido con lo que dice el plan, siempre en el mismo orden. Esto sirve para escribir buenas fichas y buenas acciones, que es donde se gana o se pierde la toma.

Índice: las partes · cómo escribir cada una · la cámara · cuando alguien habla · según la herramienta · ocho tomas listas para copiar

## Las partes, en orden

| Parte del pedido | Sale de | Qué pasa si falta |
|---|---|---|
| Para qué es cada imagen adjunta | las fichas y la primera imagen | no sabe si es el arranque, la cara o el lugar, y mezcla |
| Una sola toma, sin cortes | va siempre | a veces devuelve dos planos pegados |
| Personaje, lugar, luz | `personajes`, `lugares`, `luz` | cambian de una toma a otra |
| Qué pasa, segundo a segundo | `accion` | lo que no se dice, lo inventa |
| Cámara | `plano` y `camara` | se mueve sola |
| Sonido | `sonido` y `dice` | pone música o voces que nadie pidió |
| Lo que no tiene que aparecer | va siempre | aparecen subtítulos y logos |

## Cómo escribir cada una

- **En inglés**, salvo lo que se dice en voz alta. Es el idioma que mejor entienden: Omni, el de Google, solo garantiza ese.
- **Lo que se ve, no lo que se siente ni lo que opinás.** La herramienta dibuja formas, no adjetivos:

| En vez de | Poné |
|---|---|
| delicious, premium, perfect | matte creamy surface with spatula marks |
| he is sad | his shoulders drop |
| beautiful light | soft window light from the left |
| a busy street | three people out of focus in the background |
| fast, slow | in one second, slowly over four seconds |

- **`cuadro` es la foto del instante cero**: de qué lado está cada cosa, qué tiene en las manos, hacia dónde mira. Nada de movimiento. Si encima va un título, pedí aire arriba: "with empty wall above her head".
- **`accion` arranca justo después.** Una cosa cada dos segundos como mucho, con los tiempos pegados: `0-2s`, `2-5s`. Si la primera imagen ya lo muestra asomado, no le pidas que se asome.
- **Ni ropa ni luz en la acción.** Ya están en las fichas, y dichas de dos maneras salen dos cosas distintas.
- **Decí lo que hay, no lo que falta**: "an empty street" anda mejor que "no people". El "no" sirve para sacar texto, logos y música, y ese renglón ya va solo.

## La cámara

Un movimiento por toma, o ninguno. La quieta es la que menos falla.

| Para | En inglés |
|---|---|
| Quieta | locked-off camera, no movement |
| Acercarse, alejarse | slow push in, slow pull back |
| Seguir a alguien que camina | tracking shot moving with her |
| Girar o inclinar | slow pan to the right, slow tilt up |
| Dar la vuelta alrededor | slow orbit to the left. Es la más difícil: tiene que inventar el fondo |
| Encuadre | close-up, medium shot, wide shot |
| Altura | eye level, low angle, high angle |

## Cuando alguien habla

- Uno solo en cuadro y una frase corta: de dos a tres palabras por segundo, contando que tarda en arrancar. En 5 segundos entran unas once, y la revisión lo mide.
- El acento argentino no está confirmado en ninguna herramienta. El pedido lo nombra, pero hay que escuchar la primera toma antes de seguir. Lo que siempre sale bien es que la voz la grabe una persona con el celular: con `"grabada": true` en `dice`, los pedidos traen la frase para grabar y `armar.mjs` la pone en su toma.
- **Con la voz grabada, que no se vea la boca**: no va a coincidir. Mostrá al que habla de espaldas ("seen from behind"), de lejos ("wide shot") o a contraluz ("silhouette"), o mostrá la cara del que escucha, que suele ser más gracioso.
- Un personaje inventado puede contar lo que le pasa, no recomendar el producto. "Llueve, sí. Y yo salí igual" está bien; "es la mejor pizza del barrio" es un testimonio falso.

## Según la herramienta

- **Google Flow**: se adjunta la imagen y el mismo pedido aclara que es el arranque. A un personaje guardado se lo llama con `@` y su nombre. Para las imágenes de referencia pide fondo liso y nada de más en el cuadro.
- **Kling**: su guía usa los mismos bloques y el mismo orden, y nombra cada imagen como `@Image1`, `@Image2`. Si la web te las muestra así, cambiá "the attached image" por ese nombre. La primera imagen y las referencias son dos modos distintos y no se combinan: con los pedidos de esta skill va el de primera imagen.
- **Runway**: su guía pide frases en positivo y desaconseja los pedidos larguísimos.

## Ocho tomas listas para copiar

Están escritas como tomas del plan en `assets/plantillas.json`: copiá la que sirva, con su personaje, su lugar y su luz, y cambiale lo tuyo. Acá está el pedido de video que sale de cada una.

### 1. El problema

Lo que le pasa a la gente antes de entrar al negocio: calor, lluvia, hambre, una canilla que gotea. Es un buen comienzo, porque se entiende sin que hable nadie. Cambiá el objeto que la pasa mal.

```text
Use the attached image as the opening frame. Keep everything in it exactly as it is: shapes, faces, colors, clothes and light.
Single continuous shot, no cuts.
Place: a small dining room at midday, wooden shutters half closed, a table with a checkered oilcloth, an old metal fan on a stool, a thin white curtain.
Light and look: soft natural window light from the left, warm cream and wood tones, 50mm lens, shallow depth of field, slightly muted colors.
0-4s: the fan turns slowly and unevenly, the curtain lifts a little and falls still again.
Camera: medium shot, eye level, slow push in.
Audio: Tired hum of the fan, one fly. No dialogue, no music.
No subtitles, no on-screen text, no logos.
```

### 2. En camino

Un personaje inventado sale a buscarte. La llegada, con la puerta de verdad, se filma. Cambiá quién es, el clima y qué tiene que esquivar.

```text
Use the attached image as the opening frame. Keep everything in it exactly as it is: shapes, faces, colors, clothes and light.
Single continuous shot, no cuts.
Character: Renata, a woman in her early thirties, round face, short curly dark brown hair, thick eyebrows, a small mole under the left eye, mustard yellow raincoat over a gray wool sweater, dark blue jeans, worn brown ankle boots.
Place: a narrow sidewalk in an old low neighborhood on a rainy afternoon, puddles, bare trees, plain house fronts with closed wooden shutters, no signs.
Light and look: soft gray overcast light, wet reflections on the ground, cool tones, 50mm lens, shallow depth of field, slightly muted colors.
0-5s: she walks quickly along the sidewalk from left to right and steps over a puddle without looking down.
Camera: wide shot, eye level, tracking shot moving with her.
Audio: Light rain, quick footsteps on wet stone. No dialogue, no music.
No subtitles, no on-screen text, no logos.
```

### 3. Habla a cámara

Una frase que deje una pregunta abierta. En castellano va solo lo que dice.

```text
Use the attached image as the opening frame. Keep everything in it exactly as it is: shapes, faces, colors, clothes and light.
Single continuous shot, no cuts.
Character: Renata, a woman in her early thirties, round face, short curly dark brown hair, thick eyebrows, a small mole under the left eye, mustard yellow raincoat over a gray wool sweater, dark blue jeans, worn brown ankle boots.
Place: a narrow sidewalk in an old low neighborhood on a rainy afternoon, puddles, bare trees, plain house fronts with closed wooden shutters, no signs.
Light and look: soft gray overcast light, wet reflections on the ground, cool tones, 50mm lens, shallow depth of field, slightly muted colors.
0-1s: she turns her head and looks at the camera.
1-5s: she speaks with a half smile.
Camera: medium close-up, eye level, locked-off camera, no movement.
Audio: Renata speaks in Argentine Spanish, low amused voice, unhurried: "Llueve, sí. Y yo salí igual." Light rain. No music.
No subtitles, no on-screen text, no logos.
```

### 4. El objeto vivo

Un objeto del rubro con un problema propio: el tornillo sin tuerca, la tijera sin filo, la última medialuna. Lleva `"fantasia": true` en el plan, porque nadie lo confunde con lo que se vende.

```text
Use the attached image as the opening frame. Keep everything in it exactly as it is: shapes, faces, colors, clothes and light.
Single continuous shot, no cuts.
Character: Rulo, a short old brass screw standing upright on its tip, scratched golden metal, round slotted head like a flat cap, a face made of only two small white eyes with black pupils, thin wire arms.
Place: the top of an old wooden workbench, sawdust, glass jars full of screws out of focus in the background, no labels.
Light and look: soft natural window light from the left, warm cream and wood tones, 50mm lens, shallow depth of field, slightly muted colors.
0-2s: he leans over the edge and looks down.
2-5s: he takes one small step back and turns his eyes to the camera, worried.
Camera: close-up, low angle, locked-off camera, no movement.
Audio: Quiet workshop, tiny metallic taps. No dialogue, no music.
No subtitles, no on-screen text, no logos.
```

### 5. Otra época

Una cuadra cualquiera hace sesenta años. No es tu local de entonces: si acompaña la historia del negocio, al editar va escrito "Recreación". Si hay fotos viejas de verdad, valen más.

```text
Use the attached image as the opening frame. Keep everything in it exactly as it is: shapes, faces, colors, clothes and light.
Single continuous shot, no cuts.
Place: a cobblestone street of low houses in the 1960s, a black delivery bicycle leaning on a whitewashed wall, a wicker chair by an open door, bare walls, no signs.
Light and look: soft hazy morning light, faded warm film colors, light grain, 50mm lens, shallow depth of field.
0-5s: a cat walks slowly from the chair to the bicycle, a light curtain moves in the open door.
Camera: wide shot, eye level, slow push in.
Audio: Distant radio murmur, birds. No dialogue, no music.
No subtitles, no on-screen text, no logos.
```

### 6. El vapor, desde una foto propia

Para café, pan, sopa o pastas. Se mueve una cosa sola; el resto es tu foto.

```text
Use the attached photo as the opening frame. It is a real photo: keep the shapes, the colors, the textures and the light exactly as they are, with no change of style.
Single continuous shot, no cuts.
Object: a white ceramic cup of black coffee on a pale wood table.
0-4s: thin steam rises from the cup and drifts slowly to the right, nothing else moves.
Camera: close-up, eye level, slow push in.
Audio: Quiet room, a spoon far away. No dialogue, no music.
No subtitles, no on-screen text, no logos.
```

### 7. La cuchara, desde una foto propia

En la foto la cuchara ya está apoyada: si entra desde afuera, atraviesa lo que toca. Antes de generarla, ofrecé filmarla: casi todos los celulares tienen cámara lenta, y con el frasco lleno al lado de una ventana y tres intentos sale mejor, gratis y es de verdad.

```text
Use the attached photo as the opening frame. It is a real photo: keep the shapes, the colors, the textures and the light exactly as they are, with no change of style.
Single continuous shot, no cuts.
Object: an open glass jar of dulce de leche, thick caramel brown cream with a matte surface, a clean steel spoon resting on it.
0-5s: the spoon, already resting on the surface, sinks in slowly and the thick cream folds around it in soft ridges.
Camera: close-up, slightly high angle, locked-off camera, no movement.
Audio: Quiet room ambience. No dialogue, no music.
No subtitles, no on-screen text, no logos.
```

### 8. Un fondo para el texto

El precio o la promo se escriben encima al editar, nunca adentro del pedido.

```text
Use the attached image as the opening frame. Keep everything in it exactly as it is: shapes, faces, colors, clothes and light.
Single continuous shot, no cuts.
Place: a plain cream plaster wall with a slightly rough texture, nothing else in the frame.
Light and look: soft natural window light from the left, warm cream and wood tones, 50mm lens, shallow depth of field, slightly muted colors.
0-6s: the soft shadow of the leaves sways slowly on the wall.
Camera: flat front view, locked-off camera, no movement.
Audio: Light breeze. No dialogue, no music.
No subtitles, no on-screen text, no logos.
```

### La primera imagen

Las tomas 1 a 5 y la 8 salen de una imagen fija que se aprueba antes. Este es el pedido de la número 2; se adjuntan las tres vistas de Renata y la del lugar:

```text
One vertical 9:16 still image.
The first 3 attached images show Renata: keep the same face, body, colors and clothes.
The last attached image shows the place: keep the same place and the same light.
Character: Renata, a woman in her early thirties, round face, short curly dark brown hair, thick eyebrows, a small mole under the left eye, mustard yellow raincoat over a gray wool sweater, dark blue jeans, worn brown ankle boots.
Place: a narrow sidewalk in an old low neighborhood on a rainy afternoon, puddles, bare trees, plain house fronts with closed wooden shutters, no signs.
Light and look: soft gray overcast light, wet reflections on the ground, cool tones, 50mm lens, shallow depth of field, slightly muted colors.
Framing: wide shot, eye level.
Moment: she is on the left side of the frame, mid step, seen from the side, both hands in her pockets.
No text, no signs, no logos.
```

## Fuentes

Leídas el 29/12/2026: [Omni, guía de pedidos](https://deepmind.google/models/gemini-omni/prompt-guide/) y [documentación](https://aistudio.google.com/docs/omni) · [Kling 4.0](https://kling.ai/quickstart/kling-4-model-user-guide) · [Flow, personajes y referencias](https://support.google.com/flow/answer/16353334?hl=en&co=GENIE.Platform%3DDesktop) · [Runway](https://academy.runway.com/prompt-guide). Las palabras por segundo y el largo de la acción son oficio, no una medición de esas empresas.
