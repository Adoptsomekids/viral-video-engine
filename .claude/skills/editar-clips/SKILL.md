---
name: editar-clips
description: "Convierte videos filmados con el celular en un reel vertical terminado para Instagram, TikTok, Shorts o estados: elige los mejores tramos, saca silencios y muletillas, encuadra y pone subtítulos, título, música, logo y cierre. Usar cuando digan \"editame este video\", \"sacale las partes donde me trabo\", \"ponele subtítulos\", \"haceme un reel con estos videos\", \"pasalo a vertical\" o \"tengo fotos del local y una nota de voz\", aunque no digan la palabra editar. No usar para inventar historias con personajes animados: eso es de `mini-historias`; ni para generar tomas con IA: eso es de `video-con-ia`."
license: MIT
compatibility: Necesita Node 22 o más nuevo, Google Chrome y ffmpeg. El primer paso revisa qué falta y pregunta antes de instalar. Transcribir solo es opcional y usa uv.
metadata:
  version: "1.2.0"
---

# Editar clips

De uno o varios videos filmados con el celular a un reel vertical terminado: los mejores tramos, subtítulos, título, música, logo y cierre. La persona no programa: todo lo técnico lo resolvés vos y le hablás en criollo.

**Adaptate al país del negocio.** Estas instrucciones están en rioplatense, pero los títulos, las placas y el cierre van como se habla ahí: trato (vos, tú o usted), palabras, moneda y costumbres. Los subtítulos copian lo que se dijo. El país sale de `pais` en `marca/marca.json`, de la ciudad o de cómo te escriben; si no alcanza, preguntalo. Las leyes que citan las guías son las de Argentina: en otro país, averiguá las de ahí antes de afirmar algo.

Los comandos usan `${CLAUDE_SKILL_DIR}`. Si aparece sin reemplazar, usá la carpeta donde está este archivo.

## Reglas que no se negocian

1. **Mirá las hojas de cuadros con Read antes de elegir.** Los números no dicen que la persona tiene los ojos cerrados o que la mano tapa la torta.
2. **Lo más fuerte va primero.** Con un saludo, la fachada o el logo adelante, la gente se va antes de saber de qué se trata.
3. **Se tiene que entender sin sonido.** Título en el primer segundo, y subtítulos si alguien habla. En el colectivo o en la cama se mira sin volumen, y un video mudo que no se entiende se pasa.
4. **No cambies lo que la persona dijo.** Leé de corrido lo que queda después de cortar: un "no" que se fue con el silencio da vuelta la frase.
5. **Leé cada subtítulo antes de entregar.** Un gusto, un nombre o un precio mal escrito es lo primero que ve el cliente, y la revisión automática no se entera.
6. **No inventes datos.** Precios, promos, premios y "artesanal" van solo si los dio el dueño. "Sin TACC", "vegano" y "sin azúcar", solo si el local muestra que está acreditado: la palabra no alcanza. Lo que suene a salud no va nunca. Un precio equivocado lo reclaman en el mostrador.
7. **Música del programa, propia o con licencia.** Una canción de moda no está habilitada para un negocio: pueden silenciar o borrar el video.
8. **Si se reconoce a alguien, preguntá si dijo que sí.** Con chicos, los padres. Elegir otra toma es gratis; bajar un video publicado, no.

## Pasos

1. **Revisar la máquina**: `node "${CLAUDE_SKILL_DIR}/scripts/preparar.mjs"`. Si falta algo, contá qué es y pedí permiso antes de instalar.
2. **Juntar lo que hay.** Si existe `marca/marca.json` en el proyecto, leelo. Preguntá como máximo cuatro cosas, y solo las que no se ven ni te dijeron: qué tiene que hacer el que lo mira, qué se dice en los videos (palabra por palabra: lo más fácil es que lo reproduzcan y lo dicten al teclado del celular), cómo se pide o dónde queda, y si los que salen están de acuerdo. Si te dijeron que avances, avanzá y avisá qué supusiste.
3. **Elegir una carpeta para este reel**, por ejemplo `reels/domingo`. Todo lo nuevo queda ahí. Los videos pueden estar en cualquier lado: no los muevas ni los renombres.
4. **Mirar el material**: `node "${CLAUDE_SKILL_DIR}/scripts/mirar.mjs" videos --en reels/domingo`. Acepta archivos sueltos o una carpeta, con videos, fotos y notas de voz. Abrí cada hoja con Read: el segundo escrito en cada cuadro es el que va en el corte.
5. **Anotar lo que se dice**, si alguien habla en un video o en una nota de voz: `node "${CLAUDE_SKILL_DIR}/scripts/palabras.mjs" videos/marta.mp4 --texto "Hola, soy Marta. Se llama Domingo en la abuela." --en reels/domingo`. Reparte ese texto sobre la voz, sin descargar nada. Escribilo como se tiene que leer, con mayúsculas, tildes, comas y puntos, aunque te lo hayan mandado de corrido: así sale en los subtítulos. Las muletillas y lo que se repitió pueden faltar. Si avisa que sobra o falta una frase, arreglá el texto y correlo de nuevo. Si nadie lo va a escribir, `--transcribir` en lugar de `--texto` lo escucha y lo escribe: cuando falta el modelo no lo baja, dice cuánto pesa, y con permiso se repite agregando `--bajar`. Los errores se corrigen en el `.txt` que deja y se vuelve a leer con `--corregir`.
6. **Primer corte**: `node "${CLAUDE_SKILL_DIR}/scripts/proponer.mjs" videos --en reels/domingo`. Saca silencios, muletillas y tomas repetidas, y muestra qué sacó y por qué. Leé esa tabla: si se llevó algo que importa, devolvelo. Con una nota de voz, reparte las fotos y los videos sobre sus frases.
7. **Completar `corte.json`** con `references/oficio-de-edicion.md` y `references/corte.md` leídos: orden, título, encuadre de lo horizontal, imágenes encima, placas, música, cierre y portada.
8. **Borrador**: `node "${CLAUDE_SKILL_DIR}/scripts/editar.mjs" reels/domingo/corte.json --borrador`. Tarda menos de un minuto. Abrí la hoja con Read, corregí lo que diga MAL y decidí sobre cada OJO. A la tercera vuelta dejá de buscarle mejoras, pero un error que se ve se arregla siempre.
9. **Versión final**, en segundo plano porque tarda uno o dos minutos: `node "${CLAUDE_SKILL_DIR}/scripts/editar.mjs" reels/domingo/corte.json --sin-musica --liviano`. Mirá la hoja del video terminado y la portada, y entregá.

## Según lo que te manden

| Material | Cómo se arma |
|---|---|
| Alguien hablando a cámara | Todos los pasos. Subtítulos `palabra`, y otra imagen encima cuando nombra algo |
| Tomas sueltas, sin voz | Sin el paso 5. De cuatro a siete tomas cortas, título y dos o tres placas |
| Tomas o fotos, y una nota de voz | En el paso 5, la nota de voz. En el 6, todo junto; después cambiás qué imagen va con cada frase |
| Fotos solas | Igual que las tomas sueltas: se acercan despacio, solas |
| Un video ya editado, para subtitular | Pasos 4 y 5, y la receta de `references/corte.md` |
| Poco, oscuro o movido | Pedí las tomas que faltan con `references/como-filmar.md` antes de editar lo que no da |

Por defecto apuntá a entre 15 y 30 segundos con una sola idea. Si el material tiene dos, hacé uno y ofrecé el otro.

## Qué leer y cuándo

| Cuándo | Archivo |
|---|---|
| Antes de elegir tramos y escribir los textos | `references/oficio-de-edicion.md` |
| Antes de completar `corte.json` | `references/corte.md` |
| Falta material, o vino mal filmado | `references/como-filmar.md` |
| Se ve o se nombra alcohol, un remedio, cigarrillos, apuestas o un envase con sellos negros | `references/publicar.md`, antes de elegir las tomas |
| Al entregar | `references/publicar.md` |

Hay skills hermanas para lo que esta no hace: `mini-historias` (cortos animados con personajes), `video-con-ia` (tomas realistas generadas), `kit-de-marca` (colores, logo y voz del negocio) y `plan-de-contenido` (qué publicar cada semana). Si no están instaladas, seguí con esta y decí qué quedó afuera.

## Trampas conocidas

- **La persona sale cortada al costado**: el video es horizontal y el encuadre no la sigue. Mirá la regla amarilla de la hoja y cambiá `encuadre`. Si camina, partí el segmento en dos con encuadres distintos.
- **Un texto tapa la boca, el producto o el cartel del local**: `"lugar": "arriba"` para los subtítulos y `"abajo"` para el título, o al revés.
- **Los subtítulos van corridos**: el texto que diste no es lo que dijo, casi siempre porque falta una frase o sobra. La onda de abajo de la hoja muestra en qué segundos habla; corregí esos renglones del `.txt`.
- **Avisa que corta una palabra por el medio**: mové `desde` o `hasta` a los segundos que dice el mensaje.
- **Se ve blando**: pasó por WhatsApp como video, o era horizontal y se agrandó. Pedí el original como documento o usá `"encuadre": "entero"`.
- **Hay una radio o una batidora atrás de la voz**: eso no se puede sacar, solo el zumbido parejo. Usá esa toma sin sonido, con una nota de voz encima.
- **Una foto no abre**: las del iPhone vienen en HEIC. Pedila en JPG.
- **Cambiaste algo chico**: volvé a correr el mismo comando. Lo que no cambió no se rehace.

## Entrega

En `reels/domingo/salida/` quedan el video, la versión sin música, la copia liviana para aprobar por WhatsApp, la portada, los subtítulos en `.srt` y la hoja de cuadros. La carpeta `partes` es trabajo intermedio y ocupa lugar: borrala cuando el reel esté aprobado. Acompañalos con:

- Qué dejaste afuera, en una línea, por si quieren algo de vuelta.
- Un texto para publicar de una a tres líneas, que no repita el título.
- La música la compone el programa, así que no usa temas de nadie. Si quieren uno de la aplicación, va sobre la versión sin música: Colección de sonidos en Instagram y Facebook, Biblioteca Musical Comercial en TikTok y, en YouTube, solo los temas marcados "YouTube Audio Library".
- Qué marcar en cada red, desde `references/publicar.md`. Lo que más se olvida: en TikTok, antes de publicar, activar la divulgación de contenido comercial y elegir "Tu marca". Etiqueta de IA no lleva: es material filmado.
- Lo que no comprobaste. El volumen se mide, pero vos no podés escuchar: pedí que lo oigan en un celular, y que el dueño lea los subtítulos y confirme los precios y lo que se afirma del producto antes de subirlo.

Reglas de las redes verificadas el 29/12/2026; cambian seguido, volvé a mirarlas si pasó tiempo.
