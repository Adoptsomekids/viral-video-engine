# Cuando vuelve una toma: qué mirar y cómo se arregla

`control.mjs` mide lo que se puede medir: forma, duración, bandas negras, partes quietas, cortes, sonido y color. No reconoce una cara ni cuenta dedos: eso se mira en la hoja, y después en el video entero.

## Qué mirar, en este orden

1. **Cara y ropa**, contra la primera imagen.
2. **Manos**: contar los dedos al principio, al medio y al final. ¿Tocan lo que agarran o flotan al lado?
3. **El producto**: forma, color y cantidad. Si entró con dos bochas, tiene que salir con dos.
4. **El fondo**: cosas que aparecen, desaparecen o cambian de lugar.
5. **Letras**: carteles, etiquetas o subtítulos inventados.
6. **Lo que cae, humea o hace sombra**: ¿va para donde tiene que ir?
7. **El sonido.** Vos no lo podés escuchar: pedile a la persona que diga si hay voces, música o un acento raro.

## Lo que falla, por qué y qué hacer

| Se ve | Por qué | Qué hacer |
|---|---|---|
| Dedos de más, pegados o que atraviesan algo | la mano se mueve y agarra a la vez | que ya lo tenga agarrado en la primera imagen, sin cambiar de mano. O un encuadre sin manos |
| La mano flota al lado del objeto | el contacto es lo más difícil | cortá justo antes y seguí justo después, o filmalo |
| Muerde y la comida queda entera | no entiende que falta un pedazo | tres tomas: se acerca; la cara, sin comida en cuadro; la comida ya mordida, filmada |
| Lo que se sirve cambia de cantidad | son varias acciones encadenadas | el antes y el después en dos tomas, o filmarlo |
| El helado parece de plástico | luz dura, brillo parejo, palabras como "perfect" | una foto propia con luz de ventana, y mover una sola gota |
| La cara cambia a mitad de camino | más de 6 segundos, o se da vuelta | 4 o 5 segundos y una sola acción |
| No se mueve casi nada | la acción no dice qué se mueve | un verbo que se vea en cada tramo |
| Todo se deforma cuando se mueve la cámara | dos movimientos, o una vuelta alrededor | cámara quieta o "slow push in" |
| Letras inventadas | hay un cartel en el lugar, o texto entre comillas | sacalo de la ficha. Si es chico y está en un borde, se deja afuera con `zoom` y `encuadre` |
| Bandas negras | se pidió horizontal, o la primera imagen no era vertical | elegí 9:16 en la herramienta y rehacé la imagen |
| Tiene un corte adentro | demasiadas cosas para esos segundos | usá un tramo, o partila en dos tomas |
| Habla el que no tenía que hablar | hay dos personajes en cuadro | uno solo |
| La voz suena de otro país | el acento argentino no está confirmado en ninguna, y los demás no los comprobamos | que la grabe una persona (`"grabada": true` en `dice`), y esta toma con `"audio": false`. Si la boca no coincide, otro encuadre: `pedir.md` |
| Música o voces que nadie pidió | a veces las agrega igual | `"audio": false`, y el ambiente se pone al editar |
| Una toma no pega con las demás | cambió la luz | revisá que todas usen la misma `luz` y salgan de imágenes aprobadas juntas |

## Antes de pagar otro intento

1. **¿Tiene dos segundos buenos?** Alcanzan: en un video corto una toma dura eso. Van en `desde` y `hasta`.
2. **¿Se tapa al editar?** Con un poco de `zoom`, el título, u otra imagen encima.
3. **Cambiá una sola cosa del pedido.** Con tres cambios no se sabe cuál lo arregló.
4. **Al tercer intento, cambiá el plan**, no el pedido. En este orden: menos acción, otro encuadre, animar una foto propia, filmarlo, sacar la toma. Si el video se entiende sin ella, sobraba.

## Lo que avisa `control.mjs`

De una toma con `desde` y `hasta`, y de lo filmado, mira solo el tramo que va. De un intento que no se eligió, lo dice en un renglón aparte y no lo cuenta como error.

- **Termina más oscura, sale más verdosa, sale con otros colores**: compara cuánto hay de cada tono al principio y al final, y contra la imagen aprobada. También salta cuando el cambio es a propósito (se abre una puerta y entra luz): en ese caso no hagas nada.
- **No se mueve nada** o **se congela**: la imagen se repite. Un tramo corto se deja afuera; si en una toma generada es la mayor parte, no hay toma. Si es filmada, usá el pedazo donde pasa algo.
- **Cambia de golpe**: suelen ser dos tomas pegadas en el mismo archivo, y se usa un solo tramo. Si en la hoja ves que solo se prendió una luz, seguí de largo. Un pasaje suave de un lugar a otro no lo detecta: se ve en la hoja, porque los tres cuadros no son del mismo lugar.
- **Alcanza para elegir, no para publicar**: es un borrador en 360p. La definitiva se pide de nuevo en 720p y sale parecida, no igual: se controla otra vez.
- **No sé a qué toma corresponde**: el nombre no empieza con el número. Copiá el video a `tomas/` con su nombre, o poné en `usar` el que trae.
- **Sin sonido**: no es un error. Al armar queda en silencio y se cubre con ambiente o música en `editar-clips`.

Que las manos, los mordiscos y las acciones encadenadas siguen fallando lo dice [CapCut, 16/8/2026](https://www.capcut.com/create/ai-video-physics-realism-whats-fixed-and-whats-broken), leído el 29/12/2026. Los arreglos son oficio: probalos con una toma antes de rehacer todas.
