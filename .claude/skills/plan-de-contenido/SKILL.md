---
name: plan-de-contenido
description: "Arma el plan de contenido de un negocio: ideas propias, calendario con los feriados bien puestos, series y textos listos para copiar, más la ficha de cada video para producirlo. Sirve para hablarle a clientes o a dueños de otros comercios. Usar cuando digan \"no sé qué subir esta semana\", \"armame febrero con tres publicaciones por semana\", \"tirame ideas para la heladería\", \"ideas de videos para dueños\", \"hacé una serie\", \"escribime el texto para publicar\" o \"te paso los números, decime qué repito\". No usar para hacer el video: eso es de `mini-historias` o `editar-clips`."
license: MIT
compatibility: Necesita Node 22 o más nuevo. No instala nada ni publica nada.
metadata:
  version: "1.1.0"
---

# Plan de contenido

Responde "¿qué publico esta semana?" con ideas que solo puede hacer ese negocio, en un calendario con las fechas bien puestas y los textos listos. La persona no programa: lo técnico lo resolvés vos y le hablás en criollo.

**Adaptate al país del negocio.** Estas instrucciones están en rioplatense, pero las ideas y los textos van como se habla ahí: trato (vos, tú o usted), palabras, moneda y costumbres. El país sale de `pais` en `marca/marca.json`, de la ciudad o de cómo te escriben; si no alcanza, preguntalo. Las leyes que citan las guías son las de Argentina: en otro país, averiguá las de ahí antes de afirmar algo.

Los comandos usan `${CLAUDE_SKILL_DIR}`. Si aparece sin reemplazar, usá la carpeta donde está este archivo. Se corren parado en la carpeta del negocio: ahí queda todo, dentro de `plan/`.

## Reglas que no se negocian

1. **Primero, para quién es: clientes o dueños.** Un plan por público. Mezclados, el que compra se aburre con los márgenes y el dueño no se siente nombrado.
2. **Sin un dato real no hay idea.** Un gusto que sale un solo día, una frase del mostrador, un objeto que nadie tira. Sin eso, sirve para el local de al lado.
3. **Planificá lo que pueden sostener.** Dos buenas por semana durante tres meses valen más que siete la primera semana y silencio después.
4. **No inventes hechos.** Ni precios, ni promociones, ni testimonios, ni cifras. Lo que no está confirmado va en `falta`, y en el texto queda el espacio a la vista: "Abrimos hasta las ___". Un precio equivocado lo reclaman en el mostrador.
5. **Las fechas salen de `calendario.mjs`, no de memoria.** Un feriado anunciado el día que no es deja gente en la puerta.
6. **Una fecha no es una idea.** "¡Feliz día!" con el logo lo publican todos el mismo día. O hay algo del local para contar, o se deja pasar.
7. **Mirá lo ya hecho antes de proponer.** El que se da cuenta de un chiste repetido es justo el cliente más fiel.
8. **Un solo pedido por pieza**, y mejor una pregunta fácil de contestar.
9. **No prometas vistas ni ventas, y no publiques ni contestes nada en sus cuentas.** Vos dejás todo listo; publica la persona.

## Según lo que pidan

| Piden | Qué hacés |
|---|---|
| "No sé qué subir esta semana" | Los pasos, con dos o tres piezas. Una tiene que poder hacerse hoy, con el celular |
| Un mes o un calendario | Todos los pasos |
| "Tirame diez ideas" | Pasos 1, 2, 5 y 7, sin fecha: quedan en el banco. Las diez con su dato o con lo que falta preguntar. Después ofrecé la grilla |
| Una serie | `references/series.md`: la biblia y tres capítulos escritos |
| Solo el texto de un video | `references/textos.md`: tres primeras líneas distintas y una recomendada. Sin grilla |
| Te pasan números | `references/medir.md`: qué repetir, qué dejar, qué probar |

## Pasos

1. **Decidir el público.** Mirá quién paga. Si es alguien que come, compra o se corta el pelo: `clientes`. Si es otro comercio ("vendo un sistema", "para mandarle a heladerías"): `duenos`. Las dos cosas: dos planes, cada uno con su archivo (`plan/2027-02.md` y `plan/2027-02-duenos.md`) y en días distintos si salen por la misma cuenta. Si no se entiende, preguntá solo esto: "¿Quién querés que te escriba después de verlo, alguien que quiere un helado o el dueño de otra heladería?".
2. **Juntar lo que hay.** Leé `marca/marca.json` (datos, voz, series) y `plan/ideas.json` si existen, y lo que hayan publicado. Preguntá lo que falte con la lista de abajo, todo junto, y sumá cómo los encuentra el que mira: va en la última pantalla de cada video. Si pidieron que avances sin preguntar, avanzá: lo que no sepas va en `falta`.
3. **Anotar lo ya publicado**, si no hay registro: un archivo con el título y una frase de cada pieza, `"estado": "usada"` y la fecha si la saben, y `node "${CLAUDE_SKILL_DIR}/scripts/ideas.mjs" anotar plan/historial.json`. Si ya había, miralo con `node "${CLAUDE_SKILL_DIR}/scripts/ideas.mjs" usadas --todas`. Si nadie se acuerda, seguí igual y decilo al entregar.
4. **Armar la grilla**: `node "${CLAUDE_SKILL_DIR}/scripts/calendario.mjs" --desde 2027-02-01 --hasta 2027-02-28 --por-semana 3 --rubro heladeria --para clientes --salida plan/2027-02.md`. Leé los feriados, lo que se viene y cada OJO.
   - Un día propio (cumple el local, cierran por un casamiento) se anota antes en `plan/fechas-propias.json`: `[ { "fecha": "2027-02-14", "nombre": "Cerramos a la tarde", "fuente": "lo dijo la dueña" } ]`.
   - **Fuera de Argentina**, sumá `--pais México` (o `pais` en la marca): los feriados y fechas que trae son argentinos y ahí no usa ninguno. Buscá los de ese país en una página oficial y anotalos antes en `plan/fechas-propias.json`, como muestra `references/fechas.md`.
   - Si ya saben qué días publican, `--dias "mar,jue,sab"` en lugar de `--por-semana`.
   - Si no hay kit de marca, sumá `--negocio "Heladería Copo" --contacto "@heladeriacopo"`. El contacto puede ir después, cuando lo digan.
5. **Pensar las ideas.** Leé el banco que corresponde. Escribí el doble de las que hacen falta y tachá las que podría usar otro local, las que no tienen dato y las que se parecen entre sí. De cada una que quede: qué pasa, con qué dato, cómo termina y qué se ve en los primeros tres segundos.
6. **Mostrarlas en dos líneas cada una** y esperar el sí. Si te dijeron que avances, seguí con tu selección y avisá.
7. **Anotarlas con fecha y textos.** Escribí `plan/nuevas.json` como muestra `references/registro.md` y corré `node "${CLAUDE_SKILL_DIR}/scripts/ideas.mjs" anotar plan/nuevas.json`. Las de `mini-historias` llevan las cinco líneas del relato; las de `editar-clips`, la lista de tomas. Corregí cada MAL en el mismo archivo y volvé a correrlo: actualiza, no duplica. Decidí sobre cada OJO: avisa también si una repite a otra.
8. **Rehacer el plan** con las ideas adentro: `node "${CLAUDE_SKILL_DIR}/scripts/calendario.mjs" plan/2027-02.md --ics`. No tienen que quedar huecos, salvo los que dejaste a propósito. Si después piden otra cantidad, es el mismo comando con `--por-semana 2`.
9. **Hacer las fichas**: `node "${CLAUDE_SKILL_DIR}/scripts/ficha.mjs" plan/2027-02.md`. Una por pieza, en `plan/fichas/`, lista para que otra skill la produzca sin volver a preguntar. Para una sola, sumá su número: `plan/2027-02.md 12`.
10. **Entregar**, y a la semana de publicada cada pieza, anotar cómo le fue (`references/medir.md`).

## Qué preguntar

Hasta cinco, solo las que no se puedan ver, y con ganas de escuchar la respuesta: de acá salen las ideas.

| Para clientes | Para dueños |
|---|---|
| ¿Qué pasó en el mostrador esta semana que contaste al llegar a tu casa? | ¿Qué vendés, dicho para alguien que no es del tema? |
| ¿Qué producto tiene algo raro: sale un solo día, lo pide una sola persona, tiene un nombre propio? | El último que te compró, ¿qué le estaba pasando ese día? |
| ¿Cuántas por semana podés sostener, y quién filma? | ¿Qué te contesta el que no compra? |
| ¿Qué publicaron el último mes? | ¿Qué se ve de tu producto en diez segundos? |
| ¿Pasa algo en esas fechas: gusto nuevo, aniversario, un feriado que cierran? | ¿Hay un cliente que acepte contar su caso? |

Si venden algo que ya viene cerrado, sumá: "¿Lleva sellos negros?". Cambia cómo se puede mostrar.

Si no contestan o contestan "lo normal", pedí fotos: el pizarrón, el cuaderno, el cajón de lo que se olvidan, las últimas preguntas que les hicieron por mensaje. En una foto siempre hay tres datos.

## Cómo repartir el esfuerzo

| Pieza | Con qué | Cuándo |
|---|---|---|
| Una historia inventada, un objeto que habla, un dolor contado con humor | `mini-historias` | Una por semana, como mucho |
| Una persona, un proceso, un desafío, un caso real | `editar-clips` | Una por semana. Se filman tres en una tarde |
| Un horario, una novedad, un cartel, una promo | a mano: foto o estado | Las que hagan falta |
| Una toma que no se puede filmar | `video-con-ia` | De vez en cuando, y el producto solo desde una foto propia |

Es oficio, no una medición. De cada cuatro piezas, una puede vender directo. Las promos van a los estados, que los ve quien ya compra.

## Qué leer y cuándo

| Cuándo | Archivo |
|---|---|
| Es una heladería | `references/ideas-heladerias.md` |
| Les vendés a otros comercios | `references/ideas-para-duenos.md` |
| Es otro rubro, o las ideas salen todas iguales | `references/ideas-otros-rubros.md` |
| Antes de escribir `nuevas.json` por primera vez | `references/registro.md` |
| Al escribir lo que va en la publicación, o al contestar comentarios | `references/textos.md` |
| La pieza afirma algo (artesanal, sin TACC, un precio), o venden envasados, alcohol, cigarrillos o remedios | `references/cuidados.md` |
| Hay un feriado, una fecha del rubro o una "a confirmar" | `references/fechas.md` |
| Piden una serie, o una idea da para más de una vez | `references/series.md` |
| Hay números, o preguntan qué funcionó | `references/medir.md` |

Hay skills hermanas para lo que esta no hace: `mini-historias` (cortos animados con personajes), `editar-clips` (cortar y subtitular lo filmado), `video-con-ia` (tomas realistas generadas) y `kit-de-marca` (colores, logo y voz del negocio). Si no están instaladas, seguí con esta y decí qué quedó afuera: la ficha sirve igual para quien lo haga a mano.

## Trampas conocidas

- **Contestaron lo que faltaba, o cambiaron algo**: anotalo (`references/registro.md`) y repetí los pasos 8 y 9. La hoja y las fichas no se rehacen solas, y una ficha vieja manda a filmar lo que ya se corrigió.
- **La grilla no muestra lo que anotaste**: falta volver a correr `calendario.mjs` con el archivo del plan, o la idea no tiene `fecha`, o es del otro público.
- **Se borró una nota del plan**: lo que está entre las dos marcas `calendario` se rehace siempre. Lo que quieras conservar va abajo, en "Notas".
- **Doce historias animadas en un mes**: no lo sostiene nadie. Cambiá la mitad por fotos o por algo filmado.
- **Todas las ideas suenan igual**: es el mismo mecanismo con otro gusto. Cambiá quién cuenta: quien atiende, un cliente, el objeto.
- **Quieren promo todos los días**: hacé una por semana en el feed y mandá el resto a los estados.
- **Una fecha dice "a confirmar"**: no se anuncia nada con ella. Cuando salga, se anota y el plan se acomoda (`references/fechas.md`).
- **El plan salió con otro público**: pasá `--para` siempre que haya ideas de los dos.
- **No hay Node en la máquina**: pensá las ideas igual y sacá las fechas de `scripts/fechas.json`, que trae las publicadas de 2026 y 2027. El día de la semana miralo en un almanaque, y decí que armaste la grilla a mano.

## Entrega

En `plan/` quedan el plan (`2027-02.md`), la misma información en una hoja para abrir con doble clic, imprimir y copiar cada texto con un botón (`2027-02.html`), el archivo para importar en el calendario (`2027-02.ics`) y las fichas. A la persona dale la hoja y un mensaje corto con:

- Las tres primeras cosas para hacer, con su día.
- Qué se filma junto y cuándo. La lista de tomas está en la hoja.
- Qué falta confirmar y a quién preguntárselo. Nada de eso se publica antes.
- Cómo seguir: "¿Querés que arranque con la primera?". La ficha va directo a `mini-historias` o `editar-clips`.
- Lo que no comprobaste: si alguna fecha está "a confirmar" y que los días y horarios son una prueba, no una regla.

Lo que más se olvida al publicar: en TikTok, activar la divulgación de contenido comercial y elegir "Tu marca"; y usar solo música habilitada para negocios.

Fechas y reglas de las redes verificadas el 29/12/2026; cambian, volvé a mirarlas si pasó tiempo.
