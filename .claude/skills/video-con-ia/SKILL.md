---
name: video-con-ia
description: "Planifica tomas para generadores de video con IA (Google Flow, Kling, Runway) sin gastar de más: separa qué conviene filmar, animar o generar, escribe los pedidos listos para pegar, mantiene iguales al personaje, el producto y la luz, calcula el costo, controla lo que vuelve y une las tomas. Usar cuando digan \"armame los prompts para Kling\", \"quiero una toma realista de...\", \"con qué herramienta de IA me conviene y cuánto sale\", \"me cambia la cara en cada toma\" o \"bajé estos videos de Flow, ¿sirven?\". No usar para cortar o subtitular lo filmado: eso es de `editar-clips`; ni para historias con dibujos animados: eso es de `mini-historias`."
license: MIT
compatibility: Necesita Node 22 o más nuevo, Google Chrome y ffmpeg. El primer paso revisa qué falta y pregunta antes de instalar. Las tomas se generan en la cuenta de la persona, con sus créditos.
metadata:
  version: "1.1.0"
---

# Video con IA

De una idea a un plan de tomas, los pedidos listos para pegar en el generador y las tomas elegidas unidas en un vertical. Esta skill no genera video: cada pedido lo pega la persona en su cuenta, o lo mandás vos si hay un conector y ella aprobó el gasto. La persona no programa: todo lo técnico lo resolvés vos y le hablás en criollo.

**Adaptate al país del negocio.** Estas instrucciones están en rioplatense, pero las frases, los lugares de las tomas y lo que le digas a la persona van como se habla ahí: trato (vos, tú o usted), palabras, moneda y costumbres. El país sale de `pais` en `marca/marca.json`, de la ciudad o de cómo te escriben; si no alcanza, preguntalo. Las leyes que citan las guías son las de Argentina: en otro país, averiguá las de ahí antes de afirmar algo.

Los comandos usan `${CLAUDE_SKILL_DIR}`. Si aparece sin reemplazar, usá la carpeta donde está este archivo.

## Reglas que no se negocian

1. **Lo que se vende, el local y la gente de verdad se filman.** Un helado generado no es el que le van a dar a nadie, y mostrarlo como propio engaña al que compra. Lo más que se hace es animar una foto propia.
2. **A nadie real se lo pone en algo que no pasó, y chicos no se generan.** Ni el dueño ni un cliente contento: el que lo mira cree que ocurrió. Un personaje inventado actúa, no recomienda.
3. **Nada escrito adentro de la imagen.** Carteles, precios, dirección y logo salen con letras inventadas, y un precio equivocado lo reclaman en el mostrador. Van encima, al editar.
4. **Las fichas se escriben una vez y se copian letra por letra.** Una bufanda "red" en una toma y "dark red" en otra son dos personajes. De copiar se ocupa el programa: no reescribas los pedidos a mano.
5. **Primero la imagen fija, después el video.** Una imagen se repite en segundos. Un primer cuadro con un error da un video con el mismo error, y se paga entero.
6. **Una toma, una acción, un movimiento de cámara, de 4 a 6 segundos.** Con más, la cara o la mano se deforman a mitad de camino.
7. **Decí cuánto sale y esperá el sí antes de generar.** Contá tres intentos por toma: los que salen mal también se pagan. No entres a la cuenta de la persona ni le pidas la clave.
8. **Mirá cada hoja con Read antes de decir que una toma sirve.** El control mide medidas, bandas y color; no cuenta dedos ni se da cuenta de que cambió la cara.
9. **No prometas acento argentino.** Ninguna herramienta lo tiene confirmado. Lo seguro es que la voz la grabe una persona con el celular: va con `"grabada": true`, y en esa toma no se le ve la boca al que habla.

## Pasos

1. **Revisar la máquina**: `node "${CLAUDE_SKILL_DIR}/scripts/preparar.mjs"`. Si falta algo, contá qué es y pedí permiso antes de instalar. Para el plan y los pedidos alcanza con Node; Chrome y ffmpeg hacen falta recién en el paso 8, y `uv` no se usa.
2. **Juntar lo que hay.** Si existe `marca/marca.json` en el proyecto, leelo, y también la ficha de `plan-de-contenido` si el pedido viene de ahí. Preguntá todo junto, cuatro cosas como máximo, y solo las que no te dijeron: qué tiene que hacer el que lo mira, qué fotos o videos propios hay, si ya usan alguna herramienta y si la pagan, y si alguien habla. Si te dijeron que avances, avanzá y avisá qué supusiste.
3. **Separar las tomas** con la tabla de abajo y el comienzo de `references/plan.md`, y contarlas en castellano, una línea cada una. La primera muestra el problema o lo más raro, ya empezado: sin saludo ni logo. Que al menos una sea filmada, así se nota que el negocio existe. Con cinco o seis alcanza para 20 o 30 segundos. Esperá el visto bueno: cambiar una línea es gratis.
4. **Crear el plan**: `node "${CLAUDE_SKILL_DIR}/scripts/plan.mjs" nuevo videos/el-viaje/plan.json`. Deja un ejemplo entero de otro negocio. Cambialo todo, con `references/plan.md`, `references/pedir.md` y `references/consistencia.md` leídos.
5. **Revisar**: `node "${CLAUDE_SKILL_DIR}/scripts/plan.mjs" revisar videos/el-viaje/plan.json`. Corregí lo que diga MAL y decidí sobre cada OJO (si termina con código 2 no falló: quedó algún MAL). Es el paso que más plata ahorra.
6. **Sacar la cuenta**: `node "${CLAUDE_SKILL_DIR}/scripts/plan.mjs" costo videos/el-viaje/plan.json`. Con `--por-mes 4` compara todas las herramientas para cuatro videos así. Contale el total, lo que no entra en la cuenta y de qué día son los precios, y esperá el sí. Si lo quiere para una fecha, fijate que entren los días de generar sin pagar.
7. **Escribir los pedidos**: `node "${CLAUDE_SKILL_DIR}/scripts/plan.mjs" pedidos videos/el-viaje/plan.json`. Deja `salida/pedidos.html`, que se abre con doble clic: cada pedido con su botón de copiar, qué imagen adjuntar y con qué nombre guardar lo que baja. El orden importa: lo que se filma o se graba con el celular, las fichas, la primera imagen de cada toma y, al final, los videos, empezando por el más difícil.
8. **Controlar las imágenes**: `node "${CLAUDE_SKILL_DIR}/scripts/control.mjs" videos/el-viaje/imagenes`. Abrí la hoja con Read y mostrásela a la persona. Si una foto propia no era 9:16, la copia recortada que queda en `salida/` es la que se adjunta: mirá que no corte nada. Los videos se piden cuando dice que sí.
9. **Controlar las tomas**: `node "${CLAUDE_SKILL_DIR}/scripts/control.mjs" videos/el-viaje/tomas`. Sale una fila por toma, con el principio, el medio y el final. Elegí con `"usar": "b"` en el plan, marcá el tramo bueno con `desde` y `hasta` y correlo otra vez: mira solo lo que va. Al tercer intento fallido se cambia el plan, no el pedido.
10. **Armar**: `node "${CLAUDE_SKILL_DIR}/scripts/armar.mjs" videos/el-viaje/plan.json`. Une lo elegido, pone cada voz grabada en su toma, empareja el volumen y deja una hoja: mirala. Con `--parcial` muestra cómo va quedando aunque falten tomas. También deja `corte.json`, listo para seguir en `editar-clips`.

## Filmar, animar o generar

| Qué se ve | Cómo |
|---|---|
| Lo que venden, la porción, el local, el dueño, los clientes | FILMAR |
| Servir, morder, cortar, abrir, cobrar, pasar algo de mano en mano | FILMAR: generado es lo que peor sale |
| Lo que venden, quieto, con un detalle que se mueve: el vapor, una gota | ANIMAR una foto propia |
| Un personaje inventado, un lugar que no existe, otra época, un fondo para un texto | GENERAR |
| Un personaje dibujado | `mini-historias`, que no gasta créditos |

Si se puede filmar, decilo primero aunque te hayan pedido IA: es gratis y es de verdad. Un celular con cámara lenta al lado de una ventana resuelve buena parte de las tomas "imposibles".

## Según lo que pidan

| Pedido | Qué hacer |
|---|---|
| "¿Con qué me conviene y cuánto sale por mes?" | `references/herramientas.md`, y los pasos 4 y 6 con `--por-mes` |
| "Armame los prompts" | Pasos 2 a 7. Entregá `pedidos.html` y pegá el primero en el chat |
| Una sola toma | Los mismos pasos con un plan de una toma, después de ver si se puede filmar |
| "Me da vergüenza salir, haceme con IA" | A nadie de verdad se lo genera. Filmá sus manos, la espalda o la llegada, que actúe un personaje inventado y, si se anima, que ponga la voz |
| "Bajé estas tomas, ¿sirven?" | El paso 9 sobre esa carpeta, sin plan. Para unirlas, el plan corto del final de `references/plan.md` |
| "Ya lo armé con otro programa, ¿está bien?" | `node "${CLAUDE_SKILL_DIR}/scripts/revisar-video.mjs" video.mp4`: mira medidas, volumen y silencios de cualquier MP4, y deja una hoja |
| "En cada toma me cambia la cara" | `references/consistencia.md`: suele faltar la ficha, o la imagen aprobada antes |

## Qué leer y cuándo

| Cuándo | Archivo |
|---|---|
| Al separar las tomas y al completar `plan.json` | `references/plan.md` |
| Antes de escribir acciones, cámara o diálogo. Trae ocho tomas listas para copiar | `references/pedir.md` |
| Algo se repite en más de una toma: una cara, un producto, un lugar | `references/consistencia.md` |
| Preguntan con qué generar o cuánto sale, los precios vencieron, o hay un conector para generar | `references/herramientas.md` |
| Volvió una toma y hay que decidir si sirve | `references/fallas.md` |
| Aparece una persona, y al entregar | `references/etiquetas.md` |

Hay skills hermanas para lo que esta no hace: `editar-clips` (título, subtítulos, música y logo sobre las tomas), `mini-historias` (cortos animados con personajes), `kit-de-marca` (colores, logo y voz del negocio) y `plan-de-contenido` (qué publicar cada semana). Si no están instaladas, seguí con esta y decí qué quedó afuera.

## Trampas conocidas

- **Las tomas no parecen del mismo video**: cada una salió con otra luz. Va una sola frase en `luz`, y todas las imágenes se aprueban juntas antes del primer video.
- **Vuelve horizontal o con bandas negras**: la herramienta estaba en 16:9, o la primera imagen no era vertical. Se elige 9:16 en cada pedido. `armar.mjs` tapa las bandas agrandando, y se ve más borroso.
- **La revisión marca algo que está bien**: mira palabras, no entiende la historia. `references/plan.md` dice cómo avisarle. No uses `"fantasia": true` para pasar un producto realista.
- **El control dice que una toma cambió de color y es a propósito**, porque se prende una luz: seguí de largo.
- **Los videos bajaron con cualquier nombre**: copialos a `tomas/` con el nombre que pide `pedidos.html`, o poné su ruta en `usar`. Los originales no se tocan.
- **`armar.mjs` dice que falta elegir**: hay más de un intento y el plan no dice cuál. Se resuelve con `usar`.
- **La definitiva no es igual al borrador**: en 720p se genera de nuevo y sale parecida. Pasala otra vez por el paso 9.
- **Carpeta muy profunda en Windows** (más de 250 letras): node no arranca parado ahí. Pasale a cada comando la ruta completa del plan desde otra carpeta, sin acortarla con nombres tipo `CLAUDE~1`.

## Entrega

En `videos/el-viaje/salida/` quedan los pedidos, las hojas de control y `el-viaje-armado.mp4`; al lado del plan, `corte.json`. El armado sale sin título, música ni logo: eso lo suma `editar-clips`. Si pidieron solo los pedidos, se entrega `pedidos.html`. Acompañalo con:

- Qué tomas son filmadas y cuáles hechas con IA, y cuántas faltan generar.
- Un texto para publicar de una a tres líneas, que no haga pasar por real lo generado.
- Si lleva etiqueta de IA y dónde se marca en cada red, desde `references/etiquetas.md`. Lo que más se olvida: en TikTok va además la divulgación de contenido comercial, con "Tu marca".
- Lo que no comprobaste. Vos no podés escuchar: pedí que oigan las voces y el volumen en un celular, y que miren manos y caras a pantalla completa antes de subirlo.

Límites, precios y reglas de las redes verificados el 29/12/2026; cambian seguido. `references/herramientas.md` y `references/etiquetas.md` tienen los enlaces para volver a mirarlos.
