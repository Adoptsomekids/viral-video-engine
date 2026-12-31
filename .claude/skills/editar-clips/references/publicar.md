# Publicar: qué marcar en cada red, y lo que no se puede mostrar

Leído en las páginas oficiales el 29/12/2026. Cambia seguido: si pasaron más de tres meses, volvé a mirar los enlaces antes de asegurar algo.

## Antes de subir

1. Verlo entero en un celular, primero sin sonido y después con el parlante del teléfono.
2. Que el dueño lea los subtítulos y confirme precios, fechas y lo que se afirma del producto.
3. Que las personas que se reconocen hayan dicho que sí. Si hay chicos, los padres.
4. Subir en cada red el archivo de `salida/`, no uno bajado de otra aplicación: viene con su marca de agua y peor imagen.
5. No mandarlo por WhatsApp como video para subirlo desde otro teléfono: se achica. Como documento, no.

## Red por red

| Red | Duración | Qué hay que hacer |
|---|---|---|
| Instagram Reels | con más de 3 minutos no se recomienda a gente nueva | dejar la portada elegida antes de publicar |
| Historias de Instagram y Facebook | hasta 60 s | nada especial |
| TikTok | hasta 3 minutos en todas las cuentas | antes de publicar: Más opciones > Divulgación de contenido y anuncios > Divulgar contenido comercial > **Tu marca** |
| YouTube Shorts | hasta 3 minutos | la miniatura sale de un cuadro del video y se elige en la aplicación del teléfono |
| Facebook Reels | 3 s como mínimo; con 60 o menos no hay conflicto | nada especial |
| Estados de WhatsApp | corta a los 90 s | letra grande y lo importante al principio: comprime |

- Lo de TikTok es obligatorio aunque promociones tu propio local. Sale como "Contenido promocional" y, una vez puesta, la etiqueta no se cambia. Si te olvidaste, se puede activar en el video ya publicado, desde sus opciones. TikTok dice que no baja el alcance.
- Como el sonido es propio, TikTok pide confirmar que no hay música protegida. Se acepta: la compuso el programa.
- Un Short de más de un minuto con un reclamo de música queda bloqueado. Otro motivo para no pasar de 60 segundos.

## Música

| De dónde | Dónde se puede usar |
|---|---|
| La que compone `editar.mjs` | en todas: no es de nadie |
| Colección de sonidos de Meta | solo en Instagram y Facebook |
| Biblioteca Musical Comercial de TikTok | solo en TikTok |
| Biblioteca de audio de YouTube | YouTube; los temas con licencia Creative Commons piden crédito. Al armar un Short desde la aplicación, los sonidos comunes son para uso personal: a un negocio le sirven los que salen al buscar "YouTube Audio Library", así, en inglés, y tienen ese nombre en la tapa verde |
| Mixkit, Pixabay | en todas, dentro del video: guardá el enlace y la fecha. En YouTube, para un negocio, lo seguro es su Biblioteca de audio o la que compone `editar.mjs`: algún tema de Pixabay recibe reclamos aunque el uso sea válido |

Una canción de moda no está habilitada para promocionar un negocio, aunque la aplicación la deje elegir: pueden silenciar o borrar el video, y el responsable es quien publica. Si la piden igual, contalo y ofrecé la versión `-sin-musica` para ponerle un tema permitido desde la aplicación.

## Etiqueta de IA

Un video filmado, cortado, con subtítulos, música compuesta por programa y corrección de luz no la lleva. Va si se agregó una imagen, un video o una voz hechos con IA que parezcan reales; TikTok la recomienda también para cualquier otra cosa hecha con IA. Se activa antes de publicar: en TikTok, Más opciones > "Contenido generado por IA"; en Instagram, "Agregar etiqueta de IA"; en YouTube Studio, Atributos > "Uso de IA". Ponerla en un video que es todo filmado, para TikTok, es una infracción.

## Lo que no se publicita, o lleva algo más

- **Alcohol** (bar, vinoteca, cervecería): lleva a la vista "Beber con moderación" y "Prohibida su venta a menores de 18 años" (ley 24.788, art. 6). Entran juntas en una de las `placas`, con `"dura": 4` para que se lleguen a leer. Nada dirigido a menores ni con menores tomando.
- **Tabaco, vapeadores y apuestas**: no se hacen, aunque el dueño quiera (ley 26.687, art. 5; ley 27.834, arts. 8 y 9). En un kiosco, elegí tomas donde no se vean ni atrás.
- **Medicamentos**: los de venta bajo receta no se anuncian al público (ley 16.463, art. 19). Las reglas para los de venta libre están sin confirmar: frená hasta que la farmacia lo consulte.
- **Envasados con sellos negros**: si se ve el envase, se ven todos los sellos, enteros, con la marca y la denominación del producto (ley 27.642, art. 10, y disposición ANMAT 11378/2024). Ojo con el encuadre que los corta y con el texto que los tapa. Más simple: mostrar el producto servido.
- **"Sin TACC", "vegano", "sin azúcar"**: solo si el local muestra que está acreditado. Lo que suene a salud no va nunca, aunque lo diga la persona en el video: ese pedazo queda afuera.

## Material de otros

Instagram deja de recomendar a las cuentas que publican sobre todo cosas de otros, y TikTok no pone ese material en Para Ti. Un marco o subtítulos encima no lo vuelven propio. Si el video lo filmó un cliente, pedile permiso por escrito y que mande el original.

## Zona segura

Los textos se ubican solos dentro de x 120 a 888, y 288 a 1248, sobre 1080x1920. Es el peor caso de tres mediciones: Meta pide libre el 14% de arriba, el 35% de abajo y el 6% de cada lado; YouTube, 288 px arriba, 672 abajo, 48 a la izquierda y 192 a la derecha; TikTok no publica píxeles, y los terceros que lo midieron dan 240 arriba, 660 abajo y 120 a los lados. Son medidas para anuncios: en una publicación común sobra lugar. Desde y=840 la columna de botones de TikTok llega hasta x=780: si el video va ahí, corré `editar.mjs` con `--red tiktok` y te dice qué texto queda debajo.

La portada se ve entera en 9:16, en 3:4 en la grilla del perfil (de y=240 a 1680) y a veces cuadrada (de 420 a 1500).

## Lo que no está confirmado

- Si la portada de Instagram se puede cambiar después de publicar: las fuentes se contradicen.
- El peso máximo de un estado de WhatsApp.
- El volumen que usa cada red. Los -14 LUFS que deja la skill son una costumbre, no una norma de Instagram ni de TikTok.
- El texto oficial de la ley 27.834, que se leyó en una nota, y si las otras leyes tuvieron cambios posteriores: la de los sellos tenía un proyecto de derogación (186/26) pendiente. Es una lectura propia, no asesoramiento.

## Fuentes

[Meta, zonas](https://www.facebook.com/business/ads-guide/update/video/instagram-reels) · [YouTube, zonas](https://services.google.com/fh/files/helpcenter/ytadsafezones.pdf) · [TikTok, zonas](https://ads.tiktok.com/help/article/video-ads-specifications?lang=en) y [AdKit](https://adkit.so/tools/safe-zones/tiktok) · [Instagram, duración](https://help.instagram.com/2720958398006062/) · [Instagram, historias](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media) · [Instagram, música](https://help.instagram.com/402084904469945) · [Instagram, contenido original](https://creators.instagram.com/blog/rewarding-original-creators-on-instagram) · [Colección de sonidos](https://www.facebook.com/sound/collection/terms) · [Meta, IA](https://transparency.meta.com/enforcement/taking-action/transparency-for-ai-generated-media/) · [TikTok, contenido comercial](https://www.tiktok.com/support/faq_detail?id=7636670088170904085&category=web_monetization) · [TikTok, música](https://ads.tiktok.com/help/article/commercial-music-library) · [TikTok, normas](https://www.tiktok.com/community-guidelines/en/integrity-authenticity) · [YouTube, Shorts](https://support.google.com/youtube/answer/15424877?hl=en) · [YouTube, sonidos y uso comercial](https://support.google.com/youtube/answer/10383400?hl=en) · [Facebook, reels](https://creators.facebook.com/tools/reels) · [WhatsApp, estados](https://faq.whatsapp.com/454876960047011) · Leyes [24.788](https://www.argentina.gob.ar/normativa/nacional/ley-24788-42480/texto), [26.687](https://www.argentina.gob.ar/normativa/nacional/ley-26687-183207/texto), [16.463](https://www.argentina.gob.ar/normativa/nacional/ley-16463-20414/texto), [27.642](https://www.argentina.gob.ar/normativa/nacional/ley-27642-356607/texto) con su [disposición](https://www.argentina.gob.ar/normativa/nacional/norma-407694/texto), y [27.834](https://comercioyjusticia.info/leyes-y-comentarios/oficializan-ley-de-prevencion-de-la-ludopatia-y-regulacion-de-juegos-de-azar-y-apuestas-en-linea/) · [Mixkit](https://mixkit.co/license/modal/musicFree) · [Pixabay](https://pixabay.com/service/license-summary/)
