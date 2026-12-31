# Que sea siempre el mismo

Cada toma se genera de cero. La herramienta no se acuerda de la anterior: sabe lo que dice el pedido y lo que muestran las imágenes adjuntas, nada más. Por eso se le repite todo igual, palabra por palabra, y se le muestra la misma cara cada vez.

## La ficha de un personaje

De 25 a 40 palabras en inglés, en este orden: quién es y qué edad tiene, cuerpo, cara y pelo, ropa, un detalle raro.

| Floja | Sirve |
|---|---|
| a cute penguin with a scarf | a small round penguin puppet made of matte navy blue felt, cream belly, short orange beak, two shiny black button eyes, bare round head, red knitted scarf with one loose thread |
| a nice young woman | a woman in her early thirties, round face, short curly dark brown hair, thick eyebrows, a small mole under the left eye, mustard yellow raincoat over a gray wool sweater, dark blue jeans |

- **Color y material con nombre.** "Matte navy blue felt" sale igual diez veces; "cute" sale distinto cada vez.
- **Un detalle raro y chico**: un hilo suelto, un lunar. Es lo que después permite ver si es el mismo.
- **Un solo vestuario en todo el video.** Si se cambia de ropa, es otra ficha con otras imágenes.
- **Lo que lleva siempre encima va en su ficha**, con color y material: un paraguas, una valija, una planta enorme. Si no, cada toma trae otro. Si aparece solo en algunas, escribilo ahí con las mismas palabras cada vez.
- **La edad, si es una persona.** Con "girl" puede salir una nena, y chicos no se generan.
- **Que no se parezca a nadie**: ni un famoso, ni un cliente, ni el dueño.
- Un muñeco o un objeto con ojos aguanta mejor que una persona: en una cara humana se nota cualquier cambio.

Las tres imágenes (de frente, de tres cuartos, de cuerpo entero) van con el mismo fondo liso y la misma luz. Primero la de frente; cuando gusta, se adjunta para hacer las otras dos. Si dos personajes comparten una toma, el pedido lleva dos vistas de cada uno: es lo que entra en Flow.

## La ficha del producto

Es siempre una foto propia: uno inventado no es el que venden.

- **La foto**: vertical, al lado de una ventana, con la luz de costado y sin flash. El objeto entero, solo, con fondo liso. Dejale aire a los costados: el video es más angosto que la foto del celular, y `control.mjs` la recorta a 9:16. Sacá varias y quedate con la más nítida.
- **Nada escrito a la vista.** El logo del vaso o la etiqueta se deforman al moverse: girá el envase, o filmalo.
- **El texto enumera lo que no puede cambiar**: la forma, los colores, cuántas bochas, de qué es el vaso.
- **Se mueve una sola cosa**: el vapor, una gota, la cámara. El resto es la foto.
- Para un helado: "matte creamy surface with spatula marks". El brillo parejo parece plástico.

## El lugar y la luz

- El lugar lleva tres o cuatro cosas fijas ("three dark pine trees far away"). Si dos tomas o más pasan ahí, `plan.mjs pedidos` pide además una imagen del lugar vacío.
- El local de verdad no se describe ni se genera: se filma.
- La luz es una sola frase para todo el video: de dónde viene, de qué color, qué lente, cuánto color. Es lo que hace que cinco tomas parezcan del mismo día.
- Si la historia pasa del día a la noche, o de la calle a un interior, van dos luces con nombre y el cambio cae en un corte. El lente y los colores se repiten en las dos.

## Primero las imágenes, después el video

1. La vista de frente de cada personaje. Si gusta, las otras dos.
2. El lugar vacío, si se repite.
3. La primera imagen de cada toma, con las fichas adjuntas.
4. `node "${CLAUDE_SKILL_DIR}/scripts/control.mjs" videos/el-viaje/imagenes`. En la hoja se compara cara, ropa y colores, se cuentan los dedos y se busca que no haya nada escrito.
5. La persona la mira y dice que sí. Recién ahí se piden los videos.

Repetir una imagen cuesta poco y tarda segundos. Si el error está en la primera imagen, el video sale con el mismo error y se paga entero.

## Si cambia igual

| Qué cambia | Qué hacer |
|---|---|
| La cara, desde el principio | compará con la primera imagen: el error suele estar ahí |
| La cara, a mitad de camino | acortá la acción y que no se dé vuelta: cuando vuelve a mirar, la cara es inventada. Mientras tanto, usá el tramo bueno con `hasta` |
| La ropa o un accesorio | sacalo de la acción y dejalo solo en la ficha, con color y material |
| El color de toda la toma | pedila de nuevo desde la misma imagen: emparejarla al editar no alcanza |
| El producto | menos movimiento. Si en tres intentos no queda igual a la foto, filmalo |
| Dos personajes se parecen o se mezclan | uno por toma, y se corta de uno al otro |

## Personajes guardados en la herramienta

Flow deja guardar un personaje y llamarlo con `@` y su nombre, y fijarle una voz con `@Voice` cuando se genera a partir de ingredientes. Kling acepta elementos y voces en su modo de referencias. Ayudan, pero la ficha se sigue copiando entera: es lo que queda si se cambia de herramienta.

## Para el próximo video

Copiá al plan nuevo la ficha, la luz y las tres imágenes: así un personaje dura toda una serie. Anotá con qué herramienta y modelo salió, porque con otro la misma ficha da otra cara.

Fuente de lo que se dice de Flow y de Kling, leída el 29/12/2026: [Flow, personajes y referencias](https://support.google.com/flow/answer/16353334?hl=en&co=GENIE.Platform%3DDesktop) · [Kling 4.0](https://kling.ai/quickstart/kling-4-model-user-guide). Lo demás es oficio.
