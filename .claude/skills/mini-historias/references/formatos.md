# Formatos: qué forma darle a la historia

Índice: cómo elegir · los diez formatos · convertirlo en serie · qué se sabe del rendimiento

## Cómo elegir

| Lo que tenés | Formato |
|---|---|
| Una queja o una manía de un objeto | 1. Objeto que se queja |
| Algo que le pasa a todo el que atiende | 2. Sos vos (POV) |
| Dos personas que no se entienden | 3. Sketch de mostrador |
| Un problema mínimo que alguien toma en serio | 4. Falso documental |
| Celos, secretos o rivalidad entre productos | 5. Novela |
| Un tema que divide a la clientela | 6. Juicio |
| Algo que se termina, se derrite o vence | 7. Cuenta regresiva |
| Una anécdota verdadera y emotiva | 8. Historia real |
| Un día con una meta que se puede medir | 9. Un día en |
| Un remate que vuelve al principio | 10. Vuelta al principio |

Si dudás entre dos, elegí el más corto. Una idea chica estirada se nota más que una idea grande apretada.

## Los diez formatos

**1. Objeto que se queja** (8 a 15 s, unas 20 palabras habladas). La cara aparece en el primer cuadro. Queja reconocible, escalada, remate chico. Plantilla `objeto`: un actor grande, fondo liso, y todavía más grande en el remate. *"Trabajo tres segundos y me tiran."*

**2. Sos vos** (9 a 15 s). Quien mira ocupa un lugar: el que atiende, el que paga, el último de la fila. El personaje le habla a cámara con `mira: 'frente'`. Un cartel dice quién sos y nada más. *"Sos el heladero y te dicen: poquito, eh. Ponés poquito. Te miran."*

**3. Sketch de mostrador** (25 a 40 s). Dos personajes, un pedido que no se entiende, tres intentos. El tercero se rompe. Decorado `mostrador` o `vitrina`. El que atiende casi nunca levanta la voz: lo gracioso es la paciencia.

**4. Falso documental** (30 a 45 s). Entrevistas quietas con nombre y cargo, y tomas que desmienten lo que se dice. Usá la receta 9 de `puesta-en-escena.md`. Partí de una anécdota verdadera. *"Pidió cuatro gustos en un vasito chico. Yo estaba ahí."*

**5. Novela** (35 a 50 s por capítulo). Música `tango`, miradas largas, una traición mínima. Los personajes son productos propios y el final lo decide un cliente. Sin violencia, humillación, estereotipos de mujer o de varón ni doble sentido sexual: es el perfil comercial de un negocio de barrio.

**6. Juicio** (30 a 45 s). Acusado, fiscal, defensa y un veredicto que se deja en los comentarios. Sirve para la grieta del rubro: menta granizada, ananá en la pizza, yerba con palo. La prueba tiene que ser absurda y concreta.

**7. Cuenta regresiva** (15 a 30 s). Reloj, número que baja o algo que se derrite. `e.ambiente('tictac')`, música `suspenso`, `derrite(0.8, { dura: 6 })`. El final llega justo o tarde, pero por un motivo tonto.

**8. Historia real** (45 a 60 s). Voz en off de quien la vivió, fotos propias (`e.foto`, `e.clip`) y dibujo solo donde no hay imagen. Con permiso de quien aparece. Si hay que inventar un pedazo, deja de ser este formato y se avisa que es ficción.

**9. Un día en** (45 a 60 s). Solo con hilo: vender 200 cuartos, llegar con el gusto nuevo a las seis, aguantar un sábado de 38 grados. Hora en pantalla, el momento más raro primero, y al final el número verdadero. Fue el formato con menos despegues de la tabla de abajo: sin una meta clara, elegí otro.

**10. Vuelta al principio** (8 a 15 s). La última imagen es la primera, y ahora significa otra cosa. Terminá la última escena con `cola: 0`, sin `firma`, y con el mismo encuadre del comienzo.

## Convertirlo en serie

- Cada capítulo cierra su pregunta y abre un problema nuevo en la última imagen. Tiene que entenderse sin haber visto los anteriores.
- Se repiten el marco, la tipografía, la música y un personaje. Cambian el conflicto, el lugar y quién gana. Si solo cambia el gusto, es el mismo video dos veces.
- Escribí tres capítulos antes de animar el primero. Si el tercero no aparece, no era una serie.
- Los personajes fijos se guardan una sola vez en `elenco`, dentro de `marca/marca.json`, y cada capítulo los trae con `h.elenco('norma')`: salen idénticos. El formato está en `motor.md`. Sin kit de marca, repetí las mismas opciones de `h.personaje(...)`.
- Tandas de tres a cinco. Se miran los números y recién ahí se hacen más.

## Qué se sabe del rendimiento

Medido por Virlo, un proveedor de estadísticas, en TikTok (6/10 al 16/11/2026): porcentaje de videos que duplicaron las vistas habituales de su cuenta. Promedio general, 24,4%. **La muestra deja afuera los videos animados y los hechos con IA**: orienta sobre lo que se filma, no predice cómo van a andar estos dibujos. El formato más alto fue el unboxing (29,1%).

| Formato | % | Duración mediana de los que despegaron |
|---|---|---|
| Antes y después | 27,5 | sin dato |
| Historia contada | 26 | 63 s |
| POV | 25,2 | 9 s |
| Sketch | 25,1 | 40 s |
| Persona hablando | 23,5 | sin dato |
| ASMR | 19,8 | 64 s |
| Un día en | 18 | 73 s |

- Las diferencias son chicas y muestran relación, no causa. Sirven para desempatar, no para decidir.
- En comida, abrir con el producto lindo (34,8%) o en movimiento (33,3%) anduvo mejor que abrir con texto (24,9%). Las situaciones con las que uno se identifica, 32,2%. ([datos de comida](https://virlo.ai/tiktok-ideas/food), [por formato](https://virlo.ai/tiktok-formats))
- No hay una duración ideal: las fuentes se contradicen. TikTok recomienda 21 a 34 s para anuncios.
- El objeto que habla en 8 a 15 s lo recomienda [un vendedor de herramientas](https://www.opus.pro/blog/ai-talking-object-videos): tomalo como estructura, no como prueba.
- Las imágenes de comida hechas con IA que parecen casi reales dan más rechazo que las que se notan falsas. El estudio no probó dibujos animados. Que acá los personajes sean dibujos evidentes, y el producto real vaya en foto o video propio, es criterio nuestro. ([TechCrunch, 3/9/2026](https://techcrunch.com/2026/09/03/the-sameness-problem-behind-those-unappetizing-ai-generated-menus/))
- Copiá estructuras, nunca personajes ni clips ajenos. Las series famosas de frutas hechas con IA terminaron con capítulos borrados o la cuenta suspendida.

Leído el 29/12/2026. Ningún formato garantiza vistas ni ventas.
