# Fechas: cuáles usar y cómo

`calendario.mjs` ya trae los feriados y las fechas que caen en el período. Acá está qué hacer con ellas.

## Qué quiere decir cada estado

| Estado | Qué es | Qué hacés |
|---|---|---|
| confirmado | Fija por ley o por costumbre, o publicada para ese año | Usarla |
| calculado | Sale de una regla que no cambia (tercer domingo de octubre, días antes de Pascua) y nadie la publicó todavía | Usarla. Si se anuncia un horario especial, mirarla antes |
| a confirmar | Depende de un anuncio o de cada provincia | No anunciar nada con esa fecha hasta verla publicada |

Los traslados de los feriados salen de la Ley 27.399: martes y miércoles pasan al lunes anterior; jueves y viernes, al siguiente. Si uno trasladable cae en fin de semana, lo decide el Gobierno, y por eso queda "a confirmar" ([Decreto 614/2025](https://www.argentina.gob.ar/normativa/nacional/norma-416911/texto)).

## Otro país

Todo lo que trae `calendario.mjs` es de Argentina: feriados, vuelta a clases, fechas de venta y del rubro. Con `--pais México`, o con `"pais": "México"` en `marca/marca.json`, no usa nada de eso y trabaja solo con `plan/fechas-propias.json`:

```json
[
  { "fecha": "2027-02-01", "nombre": "Día de la Constitución", "tipo": "feriado", "fuente": "Ley Federal del Trabajo, artículo 74" },
  { "fecha": "2027-02-14", "nombre": "San Valentín", "tipo": "venta", "fuente": "costumbre" }
]
```

- Los feriados salen de la ley o de una página del gobierno de ese país, nunca de memoria: muchos se corren al lunes y cambian de un año a otro. Anotá de dónde salió cada uno.
- `"tipo": "feriado"` cuenta para los fines de semana largos. `"venta"` es para el Día de la Madre, el del Niño y las fechas del rubro, que en cada país caen en otro día.
- Si una fecha no la pudiste comprobar, no la anotes: decile a la persona cuál falta.

## Usar una fecha sin caer en el saludo

Prueba rápida: si cambiás el nombre del negocio por el de al lado y el texto sigue sirviendo, no se publica. Cuatro entradas que casi siempre dan algo propio:

| Entrada | Qué es | Ejemplo |
|---|---|---|
| La víspera | Lo que pasa en el local el día anterior | Sábado, 23:40, antes del Día del Padre: el último que entra pide "algo que parezca pensado" |
| El revés | El que queda afuera de la fecha | San Valentín: un cuarto con una sola cuchara. Cero negociaciones |
| El oficio | Lo que hacen ustedes ese día y nadie ve | Navidad: cuántos kilos salen el 24 entre las 17 y las 20 |
| La pregunta | Algo de la fecha que solo tus clientes pueden contestar | Día de la Madre: "¿Qué gusto pide siempre tu vieja? Sin preguntarle." |

No hace falta estar en todas. Dos por mes alcanzan. Las del rubro (el Día del Helado, el del Panadero) suelen dar más que las generales, porque hay algo para mostrar.

## Las que no son para vender

- **24 de marzo y 2 de abril**: ni chistes ni promociones. Si abren, avisan el horario y nada más.
- **8 de marzo**: se conmemora. Sin "feliz día", sin flores y sin descuentos.
- **Viernes Santo**: sin chistes sobre la fecha.

El calendario corre solo las publicaciones que caían el 8/3, el 24/3 o el 2/4, y lo avisa. Si pasa algo grave en el barrio o en el país, se frena lo programado: eso no lo sabe ningún archivo.

## Sumar las propias

El cumpleaños del local, la feria del barrio, el día que vuelve un gusto. Van en `fechas-propias.json`, en la carpeta del plan:

```json
[
  { "fecha": "02-19", "nombre": "Cumple el local", "fuente": "lo dijo el dueño", "nota": "Abrieron en 2009." },
  { "fecha": "2027-03-13/2027-03-14", "nombre": "Feria de la plaza", "fuente": "cartel del club" },
  { "id": "soberania", "fecha": "2027-11-22", "fuente": "Boletín Oficial, 3/8/2027" }
]
```

- El mes va primero: `02-19` es el 19 de febrero. Sin año se repite siempre. Con dos fechas y una barra, dura varios días (`12-28/01-05`, las vacaciones del local).
- Con `"id"` completás una que estaba "a confirmar": el plan muestra qué `id` lleva cada una. La del 22/11 es solo un ejemplo: al 29/12/2026 no se anunció.
- Sumá `"cuidado": "motivo"` y ese día queda libre de publicaciones.

## Para dueños, antes

Al que compra se le habla en los cinco días previos. Al dueño de un comercio, entre una y tres semanas antes: todavía puede pedir potes y armar los turnos. Con `--para duenos` el calendario usa ese margen y propone otros días de la semana, así los dos planes no caen juntos si salen por la misma cuenta. Si igual se pisan, avisa.

## Cuántos días antes grabar

La columna "Hacerla" dice hasta qué día hay tiempo. Descuenta un margen que es oficio, no una medición: uno para una foto, tres con `mini-historias`, cuatro con `editar-clips` y siete con `video-con-ia`. Si va atada a una fecha son tres más, salvo las fotos, que se sacan en el momento. Lo filmado conviene juntarlo: una tarde alcanza para tres o cuatro piezas, y la hoja del plan ya trae la lista de tomas.

## Pasarlo al calendario del teléfono

Con `--ics` queda un archivo que se importa, y desde ahí se rehace cada vez que rehacés el plan. En Google se hace desde la computadora: calendar.google.com, Configuración, Importar y exportar, elegir el archivo e Importar ([ayuda](https://support.google.com/calendar/answer/37118?hl=es-419)). Creá antes un calendario aparte, "Publicaciones": si el plan cambia, se borra ese y se importa de nuevo, sin tocar lo personal.

## De dónde salen y cómo se revisan

Los datos están en `scripts/fechas.json`, cada uno con su fuente, leídos el 29/12/2026. Los feriados de 2026 y 2027 vienen de calendarios publicados; de 2028 en adelante, de las reglas.

`node "${CLAUDE_SKILL_DIR}/scripts/calendario.mjs" --probar` compara lo que dan las reglas con lo publicado. Hoy hay una sola diferencia y es correcta: en 2026 el Día del Empleado de Comercio se corrió por acuerdo.

Lo que más cambia y hay que volver a mirar: días no laborables turísticos (hasta tres por año), comienzo de clases, vacaciones de invierno, Hot Sale y CyberMonday, y la Noche de las Heladerías.
