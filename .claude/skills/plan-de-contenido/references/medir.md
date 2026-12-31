# Medir: qué mirar y qué decidir

Índice: qué se mira · dónde está en cada red · cuándo · anotar y comparar · leer los números · si te pasan los últimos diez · lo que no se puede concluir · cómo se cuenta

Los números sirven para elegir la próxima tanda, no para prometer nada. Ningún plan garantiza vistas ni ventas.

## Qué se mira

Cuatro preguntas, en este orden:

1. **¿Se quedaron?** Cuántos pasan los primeros tres segundos y cuántos llegan al final.
2. **¿Lo mandaron?** Los reenvíos dicen que alguien pensó en otra persona. En un negocio de barrio es lo más parecido a una recomendación.
3. **¿Pasó algo en el local?** Mensajes, pedidos que nombran el video, gente que lo comenta en el mostrador. Se anota a mano, y es lo que más importa.
4. **¿Cuánta gente lo vio?** Va al final a propósito: depende mucho de a quién se lo mostró la red ese día.

Instagram dice que para recomendar mira el tiempo visto, los compartidos, los seguidores nuevos, los me gusta, los comentarios y las visitas al perfil ([Instagram](https://creators.instagram.com/faq)). Su sistema de reels estima, entre otras cosas, si alguien va a ver menos de tres segundos y si lo va a mandar ([Meta](https://transparency.meta.com/features/explaining-ranking/ig-reels-chaining/)). Cuánto pesa cada cosa no lo publica.

## Dónde está en cada red

| Red | Dónde tocar | Qué anotar |
|---|---|---|
| Instagram | Hace falta cuenta profesional. Abrir el reel, "Ver estadísticas" | vistas, compartidos, guardados, comentarios, tiempo visto, seguidores |
| TikTok | En el video, los tres puntos, "Estadísticas" | vistas, porcentaje que lo vio completo, tiempo promedio |
| YouTube Shorts | Estadísticas del video ([ayuda](https://support.google.com/youtube/answer/12220281?hl=es-419)) | "Se quedaron para mirar", que compara a los que miraron con los que lo descartaron, y "Vistas interesadas". Las "vistas" a secas cuentan cada arranque |
| WhatsApp | Novedades, "Mi estado", el ojo | cuántos lo vieron. No aparecen quienes apagaron la confirmación de lectura |

Los nombres cambian entre versiones. Solo la fila de YouTube sale de su ayuda oficial; las otras, de guías de terceros. Si no encontrás un dato, pedí una captura y leelo vos. Lo que no esté, no se inventa: queda vacío.

## Cuándo

A los siete días de publicado, siempre igual para todos. Comparar uno de ayer con uno de hace un mes no dice nada. Es oficio, no una regla de las redes.

## Anotar y comparar

Una pieza, cuando se publica y a la semana:

`node "${CLAUDE_SKILL_DIR}/scripts/ideas.mjs" anotar 10 --estado usada --vistas 2300 --tres 61 --final 38 --reenvios 41 --guardados 12 --comentarios 9 --mensajes 3`

- `tres`: porcentaje que pasó los tres segundos. `final`: porcentaje que llegó al final. Los demás son cantidades.
- También van `seguidores` y `pedidos`. Los que falten no se ponen.
- Copialos como los muestra la red, entre comillas si llevan espacio: `2.310`, `"2,3 mil"` y `2.3K` valen igual.

Después, `node "${CLAUDE_SKILL_DIR}/scripts/ideas.mjs" usadas` compara cada pieza con lo habitual de esa misma cuenta (la del medio, no el promedio: un solo video que explota arruina el promedio). `1,7x` es 1,7 veces lo habitual; los porcentajes se leen contra el habitual que dice arriba. Los reenvíos, guardados y comentarios se comparan cada mil vistas, así un video chico puede ganarle a uno grande.

No mezcles redes: si publican el mismo video en dos, anotá los números de la principal, siempre la misma.

## Leer los números

| Ves | Puede ser | Probá |
|---|---|---|
| Se van antes de los tres segundos, y los que quedan llegan al final | El arranque | La misma idea con otra primera imagen: empezá por el segundo más raro |
| Arrancan bien y caen a la mitad | Es largo, o se adivina | Sacale un tercio, o adelantá el problema |
| Llegan al final y nadie lo manda | Entretiene, pero no nombra a nadie | Otro pedido: "mandáselo al que..." |
| Pocas vistas y muchos reenvíos | La red no lo movió; a la gente le gustó | El mismo tipo de idea con otro arranque. Son las que más conviene insistir |
| Muchas vistas y nada en el local | Lo vieron lejos, o no se entiende de quién es | Barrio, día y horario en el texto; el cartel en cuadro |
| Muchos comentarios | Leelos antes de festejar: puede ser enojo | Contestá, y anotá lo que sirva como dato |
| Una promo con pocas vistas y muchos guardados | Es normal: le sirve a quien ya compra | Pasala al estado de WhatsApp y dejá el lugar para otra cosa |

**Para decidir** hacen falta tres piezas del mismo tipo (mismo `mecanismo` o mismo `formato`). Con menos, es suerte. Los cortes que siguen son oficio:

- **Repetí** lo que está en 1,3x o más en reenvíos, o diez puntos arriba de lo habitual en gente que llega al final. Repetir es usar otra vez el mecanismo con otro problema, otro lugar u otro ganador; el mismo video, no.
- **Dejá** lo que quedó en 0,7x o menos tres veces seguidas, salvo que traiga mensajes o pedidos.
- **Seguí probando** el resto, cambiando una sola cosa por vez. Si cambiás el arranque, el largo y el día juntos, no te enterás de qué funcionó.
- Guardá uno de cada cuatro lugares para algo que no hayan hecho nunca.

## Si te pasan los últimos diez

1. Anotalos juntos en un archivo, uno por video, con lo que haya. No hace falta el dato ni los textos:

```json
[ { "para": "clientes", "estado": "usada", "fecha": "2026-12-11", "titulo": "El que dice sorprendeme",
    "premisa": "Pide que lo sorprendan y rechaza los seis gustos que le ofrecen.",
    "mecanismo": "manías de clientes", "formato": "sketch de mostrador",
    "numeros": { "vistas": 6100, "tres": 73, "final": 47, "reenvios": 210, "guardados": 60, "comentarios": 48 } } ]
```

2. `node "${CLAUDE_SKILL_DIR}/scripts/ideas.mjs" anotar plan/historial.json` y después `usadas`.
3. Si no sabés de qué se trataba un video, pedí el título o una captura: sin `mecanismo` no hay con qué agrupar.
4. Mirá los dos de arriba y los dos de abajo. ¿Qué tienen en común que no sea el tema? El primer cuadro, quién habla, si pasa algo o solo se muestra.
5. Contestá con tres listas cortas: qué repetir, qué dejar, qué probar. Y el plan que sigue arranca de ahí.

## Lo que no se puede concluir

- Que fue por la hora, la música o "el algoritmo", si no probaste cambiando solo eso.
- Que un formato es malo por un video malo.
- Que un número es bajo porque el de otro negocio es alto. Se compara con lo propio.
- Que más vistas son más ventas. Para eso está la pregunta en el mostrador: "¿Cómo te enteraste?". Una semana, anotada en un papel, dice más que un mes de estadísticas.

## Cómo se cuenta

Al dueño, en cuatro renglones y sin porcentajes sueltos:

> Los de clientes indecisos se mandan casi el doble que los demás: hacemos otros tres, con otra situación.
> Las placas de promo no las ve casi nadie en el feed: van al estado.
> El del piso nuevo no funcionó. Uno solo no alcanza para saber por qué.
> Esta semana dos personas pidieron "el del video". Eso lo anotó Marta.

Leído el 29/12/2026.
