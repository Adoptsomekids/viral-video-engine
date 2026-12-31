# El registro: qué se anota de cada idea

Índice: los campos · dos ideas completas · los comandos · qué avisa al anotar

Todo vive en `plan/ideas.json`. No hace falta editarlo a mano: `ideas.mjs anotar` lo escribe, controla y numera. De ahí salen la grilla, la hoja, los textos y las fichas.

## Los campos

Obligatorios: `para`, `titulo` y `premisa`. El resto se completa cuando se sabe.

| Campo | Qué lleva |
|---|---|
| `para` | `clientes` o `duenos` |
| `titulo` | El que va en pantalla y en la portada. Menos de 45 letras |
| `premisa` | Una o dos frases: quién, qué pasa, dónde |
| `dato`, `fuente`, `confirmado` | El hecho real que la hace de este negocio, quién lo dijo o dónde se vio, y `true` solo si el negocio lo confirmó |
| `mecanismo` | De qué tipo es: "gustos con personalidad", "el mostrador", "promo". Usá siempre las mismas palabras: con eso se comparan los números |
| `formato` | "sketch de mostrador", "objeto que se queja", "desafío filmado" |
| `personaje`, `remate` | Quién la lleva y cómo termina |
| `gancho` | Qué se ve o se lee en los primeros tres segundos. En una foto, qué se ve |
| `producto` | Qué se ve de lo que venden y en qué momento. Para dueños no puede faltar; en una serie alcanza con un capítulo |
| `dura` | Segundos. Hasta 60. Si no va, en `mini-historias` la ficha usa lo que dura la plantilla |
| `skill` | `mini-historias`, `editar-clips`, `video-con-ia` o `a mano` |
| `plantilla` | Solo `mini-historias`: `vitrina`, `objeto`, `duenos`, `fotos` (contada con fotos propias) o `base`. Si no va, la ficha elige |
| `lineas` | Solo `mini-historias`, cinco: qué quiere el personaje, qué se lo impide, qué pierde, qué cambia, última imagen |
| `pista` | Lo que se ve al principio y explica el giro |
| `tomas` | Lista de tomas para filmar, de fotos o para generar. Cada una dice qué pasa en el cuadro |
| `falta` | Lista de lo que hay que preguntar o conseguir |
| `fecha`, `hora` | `2027-02-05`, `19:30` |
| `textos` | `primera`, `descripcion`, `pedido`, `hashtags`, `estado` (el de WhatsApp). Lo que no se sabe va como `___` |
| `serie`, `capitulo` | El nombre de la serie, igual en todas, y el número |
| `estado` | `propuesta`, `usada` o `descartada` |
| `numeros`, `resultado` | Lo que midieron y una nota tuya |

## Dos ideas completas

Una animada, con su dato confirmado, y una filmada a la que todavía le falta preguntar.

```json
[
  {
    "para": "clientes",
    "titulo": "Un poco de jueves",
    "premisa": "El sambayón se hace solo los jueves. El miércoles a la noche alguien pide \"un poco de jueves\" y el pizarrón no sabe qué contestar.",
    "dato": "El sambayón lo hacen solo los jueves", "fuente": "lo contó Marta, del mostrador", "confirmado": true,
    "mecanismo": "gustos con personalidad", "formato": "objeto que se queja", "dura": 15,
    "personaje": "el pizarrón de gustos", "remate": "Se da vuelta: del otro lado ya decía jueves.",
    "gancho": "El pizarrón de cerca, con cara de miércoles",
    "skill": "mini-historias", "plantilla": "objeto",
    "lineas": ["Que lo dejen ser miércoles", "Todos le preguntan por el sambayón", "Que alguien lea los otros gustos", "Una señora pide un poco de jueves y él afloja", "El revés del pizarrón: ya decía jueves"],
    "pista": "Al girar se ve tiza a medio borrar del otro lado",
    "fecha": "2027-02-03", "hora": "19:30",
    "textos": {
      "primera": "Hoy es miércoles. Lo sabemos. Igual preguntan.",
      "descripcion": "El sambayón sale los jueves y el pizarrón ya no sabe cómo decirlo.",
      "pedido": "¿Qué gusto te hace mirar el almanaque?",
      "hashtags": ["#sambayon", "#villaluro"],
      "estado": "Mañana es jueves. Los del sambayón ya saben."
    }
  },
  {
    "para": "clientes",
    "titulo": "Un cuarto a ojo",
    "premisa": "Quien más años lleva sirve un cuarto sin mirar la balanza. Después se mira.",
    "falta": ["quién sirve mejor a ojo y si se anima"],
    "mecanismo": "desafío", "formato": "desafío filmado", "dura": 20,
    "gancho": "La mano tapa la balanza con un repasador", "remate": "Lo que marque la balanza, sea lo que sea.",
    "skill": "editar-clips",
    "tomas": ["La mano tapa la balanza con un repasador", "Sirve el cuarto, de una sola vez", "Saca el repasador, sin corte", "La cara de quien perdió la apuesta"],
    "fecha": "2027-02-05", "hora": "20:00",
    "textos": {
      "primera": "Un cuarto. Sin mirar la balanza.",
      "pedido": "¿Cuánto le erró? Poné tu número.",
      "hashtags": ["#villaluro", "#heladeria"]
    }
  }
]
```

Van todas las que quieras en la misma lista. Una comilla adentro de un texto lleva barra: `\"`.

## Los comandos

Se corren parado en la carpeta del negocio. Si el plan está en otra carpeta, va antes del verbo: `ideas.mjs plan-duenos anotar ...`.

| Para | Comando |
|---|---|
| Anotar varias | `node "${CLAUDE_SKILL_DIR}/scripts/ideas.mjs" anotar plan/nuevas.json` |
| Completar una | `node "${CLAUDE_SKILL_DIR}/scripts/ideas.mjs" anotar 12 --fecha 2027-02-10 --hora 20:00` |
| Contestaron lo que faltaba | `node "${CLAUDE_SKILL_DIR}/scripts/ideas.mjs" anotar 12 --dato "Marta sirve a ojo y se anima" --fuente "la dueña" --confirmado si --falta nada` |
| Ver lo publicado | `node "${CLAUDE_SKILL_DIR}/scripts/ideas.mjs" usadas` (con `--todas`, también propuestas y descartadas) |
| Buscar repetidas | `node "${CLAUDE_SKILL_DIR}/scripts/ideas.mjs" parecidas "el gusto que nadie pide"` (o un número, o el archivo de nuevas) |
| Descartar | `node "${CLAUDE_SKILL_DIR}/scripts/ideas.mjs" sacar 12 --motivo "no quieren salir en cámara"` |

- Las listas por comando van con punto y coma: `--falta "permiso de Marta; foto del freezer"`.
- `nada` vacía un campo: `--falta nada` tacha lo pendiente y `--fecha nada` devuelve la idea al banco.
- Volver a anotar el mismo archivo, ya corregido, actualiza esas ideas y no las duplica: las reconoce si siguen iguales dos de tres, título, premisa y fecha. Si cambiaste más, poné el `"n"`.
- Para completar varias juntas, un archivo con el `"n"` de cada una y solo los campos nuevos.
- Una descartada no se borra: queda con su motivo, así nadie la vuelve a proponer dentro de tres meses.

## Qué avisa al anotar

- **ERROR**: no guardó nada. Falta un campo o una fecha no existe.
- **MAL**: la guardó, pero así no se produce: sin dato real, promesa de salud o de ventas, tabaco, vapeadores o apuestas, más de 60 segundos, más de cinco hashtags.
- **OJO**: decidilo vos: se parece a otra, tiene un precio o una cifra, dice "artesanal", puede llevar sellos negros, aparece alcohol, un medicamento o un sorteo, hace dos pedidos, le habla al otro público. Qué hacer con lo que afirma está en `cuidados.md`.

`parecidas` compara palabras, temas, personaje, remate y dato. No entiende chistes: si dos ideas son la misma dicha con otras palabras, lo tenés que ver vos.
