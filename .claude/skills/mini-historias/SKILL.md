---
name: mini-historias
description: "Crea mini historias animadas verticales para Reels, TikTok, Shorts y estados, de la idea al MP4 terminado: personajes que hablan en castellano, música, efectos y la marca del local. Sirve para heladerías y para cualquier negocio. Usar cuando digan \"haceme un video para la heladería\", \"quiero una mini historia\", \"un reel con un helado que habla\", \"algo gracioso para el Insta del local\", \"un video para venderle a dueños\", \"seguí la serie con otro capítulo\", aunque no digan la palabra historia. También mezcla fotos y videos propios con dibujos. No usar para convertir formatos, hacer flyers o logos, ni para recortar un video que no lleva historia."
license: MIT
compatibility: Necesita Node 22 o más nuevo, Google Chrome y ffmpeg. El primer paso revisa qué falta y pregunta antes de instalar.
metadata:
  version: "2.0.0"
---

# Mini historias

De una idea a un corto vertical de 8 a 60 segundos, animado, con sonido y listo para publicar. La persona no programa: todo lo técnico lo resolvés vos y le hablás en criollo.

**Adaptate al país del negocio.** Estas instrucciones están en rioplatense, pero los diálogos y los textos van como se habla ahí: trato (vos, tú o usted), palabras, moneda y costumbres. El país sale de `pais` en `marca/marca.json`, de la ciudad o de cómo te escriben; si no alcanza, preguntalo. Las leyes que citan las guías son las de Argentina: en otro país, averiguá las de ahí antes de afirmar algo.

Los comandos usan `${CLAUDE_SKILL_DIR}`. Si aparece sin reemplazar, usá la carpeta donde está este archivo.

## Reglas que no se negocian

1. **Partí de tres datos reales del negocio** (un gusto raro, una manía de un cliente, una frase del mostrador). Sin eso sale una historia que serviría para cualquier local.
2. **Cinco líneas antes del guion**: qué quiere el personaje, qué se lo impide, qué pierde, qué cambia, última imagen. Escribir directo los diálogos adelanta el final y desinfla la historia.
3. **El problema se ve en el primer segundo.** A los 3 se entiende la situación y a los 6 está planteada la pregunta. Si la primera escena muestra un día normal, borrala y empezá por la segunda. Sin saludo ni logo.
4. **El giro va en el último tercio y usa algo que ya se vio.** Nada de moraleja, ni de explicar qué sentir, ni un cartel después del remate que cuente el chiste. Si hay que explicarlo, se reescribe.
5. **Sacá el negocio de la historia: si queda igual, no sirve.** El producto tiene que causar el problema, resolverlo o ser la prueba del giro.
6. **Filmala, no la pongas en una lámina.** Seis encuadres distintos cada 30 segundos, nunca el mismo en dos escenas seguidas, una cara que ocupe un tercio del ancho y un solo golpe fuerte de luz, de tamaño o de ruido, en el giro. Es lo que más se falla: un buen guion visto siempre desde el mismo lugar no lo mira nadie.
7. **Un chiste que se vea por tercio.** Si tapás los textos y no queda nada, la historia está escrita, no filmada. La tabla "Que se entienda sin leer" de `oficio.md` cambia sentimientos por imágenes.
8. **No inventes hechos.** Ni testimonios, ni precios, ni cifras. "Artesanal" y "de fruta natural" van solo si el dueño lo confirma. "Vegano" y "sin TACC", solo si el local muestra que está acreditado: la palabra no alcanza. Lo que suene a salud no va nunca.
9. **Preguntá si el producto viene envasado con sellos negros.** En Argentina la ley 27.642 (art. 10) limita dibujos, personajes, mascotas y regalos en la publicidad de esos productos. El helado que se sirve a la vista parece quedar afuera (es una lectura, no asesoramiento). Ante la duda, mostrá el servido.
10. **Mirá con Read las hojas de cuadros antes de renderizar, y no entregues un error que ya viste.** La revisión automática encuentra textos fuera de zona, caras tapadas y planos repetidos, no un ojo de más ni un chiste que no se entiende. "Sin problemas" no quiere decir que sea buena.

## Pasos

1. **Revisar la máquina**: `node "${CLAUDE_SKILL_DIR}/scripts/preparar.mjs"`. Si falta algo, contá qué es y pedí permiso antes de instalar (ffmpeg se baja con `--instalar`, unos 80 MB). Las voces de los personajes se bajan una sola vez con `--voces`: son unos 400 MB, gratis y sin cuenta. Ofrecelo ahora, así baja mientras escribís. Si no quieren, sale con globos, música y efectos.
2. **Juntar lo que hay.** Si existe `marca/marca.json` en el proyecto, leelo. Preguntá todo junto y una sola vez, cinco cosas como máximo: para quién es (clientes o dueños), qué se quiere lograr, tres datos reales (elegí cuáles pedir de la lista de `oficio.md` o de `heladerias.md`), si hay fotos o videos propios, y cómo se pide o dónde queda. Si venden envasado, sumá lo de los sellos. Si pidieron que no preguntes, avanzá con lo que haya y al entregar decí qué supusiste.
3. **Proponer tres historias distintas**, dos líneas cada una, y recomendar una. Leé antes `references/oficio.md`: escribí cinco premisas y tachá las que podrían ser de cualquier comercio. Esperá la elección; si te dijeron que avances, elegí la recomendada y avisá.
4. **Escribir las cinco líneas, repartir el tiempo** con la tabla de abajo **y hacer la lista de planos**: segundo, qué se ve, desde dónde y qué cambia ("Planos, luz y tamaño" de `puesta-en-escena.md`). Si dos filas seguidas tienen el mismo "desde dónde", cambiá una antes de escribir código. Marcá en qué plano aparece cada dato que te dieron: es fácil olvidarse del mejor.
5. **Crear la carpeta**: `node "${CLAUDE_SKILL_DIR}/scripts/nueva.mjs" historias/el-de-siempre --titulo "El de siempre" --plantilla vitrina`. Si hay kit de marca, se aplica solo. Si no hay, elegí en `historia({ paleta })` la que mejor va con el tono (`motor.md` dice cuáles hay), o poné los colores del local en `estilo.css`. La línea sale dibujada a pulso; si la marca es muy prolija, `trazo: 'limpio'`. Para el nombre, el logo y cómo pedir alcanza con un `marca/marca.json` al lado de `historias/`: `{ "nombre": "Lola", "pais": "Perú", "logo": "logo.png", "contacto": { "pedidos": "WhatsApp 900 000 000" } }`, con el logo al lado. Del país salen el trato y cómo se leen los precios.
6. **Escribir `historia.js`.** Mirá las láminas del catálogo y leé `references/motor.md`, `references/puesta-en-escena.md` y, entera, la plantilla que elegiste: muestra el nivel que se espera, no el chiste. Reescribila toda, también `portada` y `paleta`, y no repitas sus remates: "el de siempre", "once pruebas", "un montón" y "una más" ya están gastados. Los ejemplos de las referencias tampoco se copian: enseñan la jugada, y otro negocio puede haber recibido el mismo. El código del motor no hace falta leerlo. Definí la portada en un segundo donde la imagen ya cuente el chiste sola, con el título sobre un hueco.
7. **Revisar**: `node "${CLAUDE_SKILL_DIR}/scripts/cuadros.mjs" historias/el-de-siempre`. Deja dos imágenes en `salida/`, y las dos se abren con Read. `hoja.jpg` es la historia entera (el primer cuadro es la portada; si es larga, son dos hojas). `de-cerca.jpg` tiene en grande la portada y lo más cargado: ahí aparece el ojo de más, la mano suelta o el dibujo cortado que en la hoja no se ve. Corregí todo junto lo que diga MAL y decidí sobre cada OJO, también los de sonido (si termina con código 2 no falló: quedó algún MAL). Cuando esté bien, dos miradas más: `--mudo`, que saca los textos, para contar qué pasa sin leer (donde no se entienda, falta una imagen), y `--cada 0.5`, la historia paso a paso. `--en 3.2,8.5` muestra en grande los segundos que pidas, `--tiempos`, cuándo cae cada frase y cada sonido tuyo, y `--red tiktok` avisa qué textos tapan sus botones.
   **Cuándo parar.** Corregir y volver a mirar es una ronda; a la tercera, dejá de buscarle mejoras. Lo que está mal a la vista (algo cortado, repetido, tapado o que no se entiende) no entra en esa cuenta: se arregla siempre, aunque el video ya esté renderizado.
8. **Ponerles voz**, con el guion ya cerrado: `node "${CLAUDE_SKILL_DIR}/scripts/voz.mjs" historias/el-de-siempre generar`. Leé lo que muestra: si una voz no va o dijo mal una palabra, `voces-y-sonido.md` dice cómo se arregla. Si las van a grabar, en vez de `generar` va `lista`, que arma la hoja con las frases. Después, `cuadros.mjs` otra vez: cambian las duraciones.
9. **Renderizar en segundo plano**, porque tarda minutos: `node "${CLAUDE_SKILL_DIR}/scripts/render.mjs" historias/el-de-siempre --sin-musica --liviano`. `--sin-musica` suma otra versión con voces y efectos solos (la principal sale con música) y `--liviano`, una copia chica para WhatsApp: para que la aprueben o, si el video va por chat, la definitiva. A las redes se sube la grande. La carpeta va siempre primera. Para una prueba rápida, `--borrador`; si la computadora queda lenta, `--procesos 2`. Si después solo cambia la portada, `--solo-portada` la rehace en segundos.
10. **Mirar la hoja del video terminado** que deja el render y `portada.jpg`, y entregar. Si ahí aparece un error, arreglalo y renderizá de nuevo. `node "${CLAUDE_SKILL_DIR}/scripts/revisar-video.mjs" video.mp4` hace el mismo control sobre cualquier otro MP4.

| Dura | Reparto en segundos | Planos | Palabras habladas | En pantalla, con carteles y firma |
|---|---|---|---|---|
| 15 s | gancho 0-3, complicación 3-9, giro y remate 9-12, cierre 12-15 | 6 a 8 | 18 | 33 |
| 20 s | gancho 0-3, complicación 3-11, giro y remate 11-17, cierre 17-20 | 8 a 10 | 25 | 42 |
| 30 s | gancho 0-3, situación 3-9, complicación 9-19, giro 19-25, cierre 25-30 | 11 a 14 | 38 | 60 |
| 45 s | gancho 0-3, situación 3-12, intento 12-22, empeora 22-32, giro 32-39, cierre 39-45 | 15 a 20 | 58 | 90 |
| 60 s | gancho 0-3, situación 3-14, intento 14-26, empeora 26-40, giro 40-50, cierre 50-60 | 20 a 26 | 80 | 120 |

Las palabras son topes medidos en historias hechas con el motor: con más, no queda tiempo para actuar. El cierre es la reacción y la pregunta, dicha por el personaje en su lugar: de 3 a 5 s. Si no te piden otra cosa, hacela de 21 a 34 segundos. Si ponen un máximo, manda ese: escribilo en `historia({ maximo: 30 })` y la revisión avisa si te pasás y dónde sobra.

## Con qué plantilla empezar

| Pedido | Plantilla |
|---|---|
| Sketch en el local con varios personajes | `vitrina` (35 s) |
| Un objeto que se queja o cuenta algo | `objeto` (21 s); con gente alrededor, `vitrina` con el decorado `salon` |
| Para dueños: un dolor del negocio contado con humor | `duenos` (29 s) |
| Fotos propias del local o del producto con dibujos encima | `fotos` (27 s) |
| Todo lo demás | `base` (lo mínimo) |

Para otro rubro cambiá quién se queja, no la estructura: el espejo de la peluquería, el tornillo que nadie encuentra, la última medialuna. Dale un cuerpo que no se parezca a otro: la tapa del freezer o el cajón de la registradora pueden ser la boca (`boca: 'propia'`), y con cuerpo `libre` dibujás el que falte. No mezcles públicos: al cliente no se le cuentan problemas de margen.

## Qué leer y cuándo

Cada uno en su momento: leer todo al principio solo hace esperar.

| Cuándo | Archivo |
|---|---|
| Antes de proponer historias | `references/oficio.md` |
| Para elegir la forma, o si piden una serie | `references/formatos.md` |
| Es una heladería, o le vendés a heladerías | `references/heladerias.md` |
| Es otro rubro | `references/otros-rubros.md` |
| Para elegir personajes, gestos, lugares y colores | las láminas `references/catalogo-personajes.jpg`, `references/catalogo-gestos.jpg`, `references/catalogo-decorados.jpg` y `references/catalogo-paletas.jpg` (se abren con Read) |
| Antes de escribir `historia.js` | `references/motor.md` y `references/puesta-en-escena.md` |
| Si dibujás algo que toca a un personaje: un papel en la mano, un sombrero tuyo | `references/medidas.md` |
| Antes de poner voces, y para elegir músicas y efectos | `references/voces-y-sonido.md` |
| Al entregar | `references/plataformas.md` |

Hay skills hermanas para lo que esta no hace: `editar-clips` (cortar y subtitular videos ya filmados), `video-con-ia` (tomas realistas generadas), `kit-de-marca` (colores, logo y voz del negocio) y `plan-de-contenido` (qué publicar cada semana). Si no están instaladas, seguí con esta y decí qué quedó afuera.

## Cómo se escribe

- Una idea por frase, hasta doce palabras, como se habla ahí. Leelo en voz alta.
- Palabras de mostrador, las de ese país. En Argentina: un cuarto, cucurucho, vasito, "poneme"; se dice gusto, no sabor.
- Humor: una regla absurda sostenida en serio y tres escalones, el último roto.
- Dejá una vergüenza o una pérdida sin arreglar del todo. Que no terminen todos sonriendo.
- Un solo pedido al final, y que contestarlo sea el último chiste: una pregunta que nazca de lo que acaba de pasar y se conteste en dos o tres palabras ("¿qué gusto no pide nadie en tu casa?"). "¿Qué opinás?" no la contesta nadie.
- Evitá "no es solo un helado, es...", "hecho con amor", "un viaje de sabores", el abuelo sabio con receta secreta y el nene triste que se cura con helado.

## Trampas conocidas

- **Se ven chicos y abajo**: con un personaje usá escala 2 a 2.4 (`persona`, hasta 1.9; `heladera`, hasta 1.6) y pies en y=1720; con dos, 1.4 a 1.6 en 1640; con tres, no los pongas en fila: dos adelante a 1.55 y el otro atrás, más arriba, a 1.25. Después, `e.encuadra([a, b])` acerca la cámara lo justo. El borde de abajo lo tapa el texto de la app.
- **El mostrador le tapa la boca a quien atiende**: acercá la cámara en vez de agrandarlo (receta 17 de `puesta-en-escena.md`).
- **El globo tapa a otro**: probá `lugar: 'izquierda'`, `'derecha'` o `[x, y]`, o corré al actor.
- **Nada de azar ni de fecha actual** en `historia.js`: rompe el render en paralelo. Para azar, `h.azar()`; y lo que se repite en varias escenas, dibujalo una sola vez arriba, o cambia en cada corte.
- **Carpeta muy profunda en Windows** (más de 250 letras): node no arranca parado ahí. Pasale a cada comando la ruta completa de la historia desde otra carpeta. No la acortes con nombres tipo `CLAUDE~1`: los archivos pueden terminar en otro lado.
- **El panel del navegador muestra negro** si abrís `index.html` suelto: usá `node "${CLAUDE_SKILL_DIR}/scripts/ver.mjs" historias/el-de-siempre` en segundo plano y entrá a la dirección que muestra.
- **Cambiaste el logo o los colores**: `node "${CLAUDE_SKILL_DIR}/scripts/nueva.mjs" historias/el-de-siempre --actualizar` renueva motor y marca sin tocar la historia. `scripts/marca.mjs` hace solo la parte de la marca.

## Entrega

En `salida/` quedan el video, la versión sin música, la copia liviana para WhatsApp, la portada y la hoja de cuadros. `audio.wav` es para la vista previa y la hoja que termina en `-cuadros.jpg` es para vos: no se mandan. Si el video va solo por chat, alcanza con la copia `-liviano` y un mensaje corto para pegar arriba. Decí cuál es cada archivo y acompañalos con:

- Un texto para publicar de una a tres líneas, que no cuente el final ni la sorpresa del medio.
- Dos o tres respuestas para los comentarios, en la voz del personaje: cortas, y que sigan el chiste.
- La música la compone el motor, así que no usa temas de nadie. Si quieren sumar una de la app, va sobre la versión sin música: Colección de sonidos en Instagram y Facebook, Biblioteca Musical Comercial en TikTok y, en YouTube, solo los temas marcados "YouTube Audio Library". Un tema de moda no está habilitado para un negocio.
- Qué marcar en cada red, desde `references/plataformas.md`. Lo que más se olvida: en TikTok, antes de publicar, activar la divulgación de contenido comercial y elegir "Tu marca".
- **Que las voces están hechas con IA y hay que avisarlo**, si usaste las del motor o unas pagas: la etiqueta de IA al publicar y, donde no hay etiqueta, como en un chat, una línea que diga "Voces hechas con IA". Lo piden su licencia y las redes. Sin voces, o grabadas por personas, los dibujos no obligan a etiquetar.
- Que el acento es neutro: si extrañan el de ahí, pueden grabarlas con el celular.
- Lo que no comprobaste. El volumen se mide, pero vos no podés escuchar: pedí que lo oigan en un celular antes de subirlo, y que digan si alguna voz no les gusta: se cambia.

Las reglas de las redes se leyeron el 29/12/2026. Si pasaron más de tres meses, volvé a mirar los enlaces de `plataformas.md`.
