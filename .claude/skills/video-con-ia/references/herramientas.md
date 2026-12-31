# Con qué generar: límites y precios

Leído el **29/12/2026** en las páginas de cada empresa, salvo donde dice otra cosa. En 2026 cambió varias veces: pasados 30 días, volvé a mirarlo antes de decir un número. `plan.mjs costo` avisa cuando venció.

Índice: qué conviene · límites · precios · cuánto sale un video · gastar menos · si hay un conector · lo que ya no existe · otras · volver a verificar · sin confirmar · fuentes

## Qué conviene

| Para | Herramienta | Por qué |
|---|---|---|
| Empezar, y casi todo | **Google Flow**, con el modelo Omni 1.2 Flash | anda en Argentina, da créditos gratis todos los días, hace vertical con sonido, y ahí mismo se hacen las imágenes |
| Un personaje que habla en castellano a cámara | **Kling 4.0**, con membresía paga | es la que pone el español entre sus idiomas. Sin membresía no deja usarlo para un negocio |
| Probar varios modelos con un solo pago | **Runway** | revende Omni, Kling y otros |
| Que lo pida un programa o un conector | la API de Google o la de Kling | se paga lo que se usa |

Antes de elegir, dos preguntas que ahorran más que cualquier plan. ¿Se puede filmar con el celular? Sale gratis y es de verdad. ¿El personaje puede ser un dibujo? `mini-historias` lo anima en la computadora, sin créditos.

Que esté hecho con IA no lo hace andar mejor. En TikTok, según Virlo (videos del 1/10 al 5/11/2026), los que no usan IA tuvieron 1,12 veces las vistas de videos parecidos; los hechos enteros con IA, 0,79; los filmados con agregados de IA, 0,61. En Instagram casi no hubo diferencia. No prueba la causa, pero alcanza para no usarla donde se puede filmar.

## Límites

| | Flow sin suscripción | Flow con plan | Kling 4.0 |
|---|---|---|---|
| Segundos por toma | 3 a 10, enteros | hasta 15 | 3 a 30 |
| Calidad | 360p y 720p | además, pasar a 1080p los de hasta 10 s, sin costo | 720p, 1080p y 4K |
| Imágenes para adjuntar | hasta 6: tres por personaje, dos personajes | igual | hasta 10 |
| Voz en castellano | no evaluada por Google | igual | sí, sin acento argentino confirmado |
| Usarlo para un negocio | la ayuda no lo contesta y remite a los términos | igual | solo con membresía paga |
| Marca | una invisible en todo; la visible se controla desde el menú del perfil | igual | sin membresía, hay que aclarar que se hizo con Kling |

- El límite de imágenes de Flow es el que Google publica para el modelo en su API. En Flow puede ser otro.
- Flow es para mayores de 18. Sin suscripción, en horas pico (de 11 a 14 de Argentina, más o menos) puede no dejar generar.
- En Kling, la primera imagen y las imágenes de referencia son dos modos que no se combinan.

## Precios

| Herramienta | Cada segundo | Planes |
|---|---|---|
| Flow | 1 crédito en 360p, 3 en 720p. En 720p, los segundos que pasan de 10 cuestan 6 | gratis: 50 por día. Plus: 200 por mes, ARS 7.460,05. Pro: 1.000, ARS 29.885,05. Ultra: desde 10.000, ARS 149.485,05. Nada se acumula |
| Kling, en su web | no lo publica | Standard: 660 créditos, USD 10. Pro: 3.000, USD 37. Los dos según un tercero, 8/12/2026 |
| Runway | Omni en 1080p, 10 créditos. Kling 4.0 en 1080p, 23,5 | Standard: 625 créditos, USD 15; trae los dos modelos (visto el 30/12/2026). Pro: 2.250, USD 35. Max: 9.500, USD 95 |
| API de Google | USD 0,023 en 360p, 0,07 en 720p, 0,104 en 1080p, 0,209 en 4K | sin nivel gratis. Cada imagen fija, USD 0,0336 |
| API de Kling | USD 0,157 en 720p, 0,235 en 1080p, 0,549 en 4K | sin nivel gratis |

## Cuánto sale un video

El plan de ejemplo de la skill tiene cuatro tomas con IA que suman 19 segundos. Con tres intentos cada una y sin contar las imágenes fijas:

| Con | Un video | Cuatro por mes |
|---|---|---|
| Flow, 720p | 171 créditos: 4 días sin pagar, o entra en Plus | 684: Pro, ARS 29.885,05. O sin pagar, generando 16 días |
| Runway con Omni, 1080p | 570 créditos: Standard, USD 15 | 2.280: Max, USD 95 |
| API de Google, 720p | USD 3,99 | USD 15,96 |
| API de Kling, 720p | USD 8,95 | USD 35,80 |

La cuenta del plan de la persona la hace `node "${CLAUDE_SKILL_DIR}/scripts/plan.mjs" costo videos/el-viaje/plan.json --por-mes 4`.

## Gastar menos

1. Filmar lo que se pueda filmar. Cada toma que sale del plan son tres intentos menos.
2. Aprobar las imágenes antes de pedir videos.
3. Empezar por la toma más difícil: si no sale, se cambia el plan antes de pagar el resto. `pedidos` ya la pone primera.
4. Los intentos en 360p y la definitiva en 720p. Es otra generación: sale parecida, no igual, así que puede hacer falta repetirla.
5. En Flow, no pasar de 10 segundos por toma: en 720p, desde ahí cada segundo cuesta el doble.
6. Usar el tramo bueno de una toma fallada antes de pedirla otra vez.

## Si hay un conector

Si en la sesión hay un conector que genera video o imágenes, podés mandar vos los pedidos de `salida/pedidos.md`. Decí antes cuánto cobra ese conector, que puede ser distinto a esta tabla, y esperá el sí por cada tanda. Mandá una sola toma, mirala, y recién después las demás. Guardá cada resultado con el nombre que dice el pedido. Si pide una clave, va en una variable de entorno que carga la persona: ni en el chat ni en un archivo.

## Lo que ya no existe

Si un tutorial las nombra, está viejo.

- **Sora**: la web y la aplicación cerraron el 26/4/2026; la API, el 24/9/2026.
- **Veo 3.1 en la API de Gemini**: se apagó el 22/10/2026 y Google manda a Omni 1.2 Flash. En Flow queda una versión liviana, Veo 3.1 Lite, de 4, 6 u 8 segundos.
- **Imagen 4**: se apagó el 17/8/2026. La reemplaza Nano Banana 3, que está dentro de Flow.

## Otras, por si preguntan

- **Seedance 2.6** (Dreamina, CapCut): tomas de 4 a 30 segundos. No pude confirmar si anda en Argentina, a qué precio, ni si habla castellano.
- **Kling 4.5**: salió el 14/12/2026 como vista previa.
- **Luma**: desde USD 30 por mes con uso comercial. **Pika**: USD 10 por mes con licencia comercial; el plan gratis no la tiene.
- **Generar en la computadora propia**: esta skill no lo contempla. Hace falta una placa de video potente.

## Volver a verificar

1. Abrí los enlaces de la herramienta que se va a usar: están en `"mirar"`, dentro de `scripts/precios.json`, y abajo.
2. Copiá `scripts/precios.json` al lado del plan, o a una carpeta de más arriba para que valga en todos los planes. Corregí ahí los números, poné la fecha de hoy en `verificado` y treinta días después en `vence`.
3. Corré `costo`: tiene que mostrar la fecha nueva y la ruta de tu copia.

El precio en pesos con impuestos lo ve la persona en la pantalla de pago. Pedile que lo mire antes de confirmar.

## Sin confirmar

- Si los precios en pesos incluyen impuestos, y si con Plus se conservan los 50 créditos diarios.
- Cuántos créditos de Flow gastan las imágenes fijas: que mire el saldo antes y después de la primera.
- Cuántos créditos gasta Kling por segundo en su web: las fuentes de terceros no coinciden.
- Cuántos segundos por toma acepta Omni adentro de Runway: la revisión deja hasta 10.
- El acento argentino, en todas.

## Fuentes

[Flow, créditos](https://support.google.com/flow/answer/16526234?hl=en), [países](https://support.google.com/flow/answer/16353544?hl=en), [modelos](https://support.google.com/flow/answer/16352836?hl=en) y [uso](https://support.google.com/flow/answer/16353333?hl=en) · [Google, planes en pesos](https://gemini.google/ar/subscriptions/?hl=es-419) · [Omni](https://aistudio.google.com/docs/omni), [precios](https://aistudio.google.com/docs/pricing) y [lo que se apagó](https://aistudio.google.com/docs/deprecations) · [Kling 4.0](https://kling.ai/quickstart/kling-4-model-user-guide), [API](https://kling.ai/document-api/pricing/base/video.md), [términos](https://kling.ai/docs/user-policy) y [términos pagos](https://kling.ai/docs/payment-policy) · [Kling, planes según Mindgrow](https://mindgrow.io/blog/best-ai-video-generator) · [Runway](https://runway.com/pricing) y [sus modelos](https://academy.runwayml.com/models-pricing) · [Sora](https://help.openai.com/en/articles/20001152-what-to-know-about-the-sora-discontinuation) · [Seedance](https://dreamina.capcut.com/seedance/seedance-2-6) · [Luma](https://lumalabs.ai/pricing) · [Pika](https://pika.art/pricing) · [Virlo, videos con IA](https://virlo.ai/data/viral-ai-videos)
