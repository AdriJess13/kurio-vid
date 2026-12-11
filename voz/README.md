# Voz del narrador · Leyendas navideñas oscuras

Voz que se usa en la serie de Shorts *faceless* de Kurio.

| Dato | Valor |
|---|---|
| Voz | **Algenib**: narrador grave, con voz rasposa y dramática (voz de catálogo de Google, no es exclusiva) |
| Modelo | `speech/gemini-3.8-flash-tts` (en Creative Claw) |
| `voice_id` | `algenib` |
| Personaje guardado en Creative Claw | **Narrador Leyendas Oscuras**, id `1997f6bc-d397-4562-8d39-6c7496a1016e` |
| Idioma | Español latino neutro |

## Indicación de estilo (pegar siempre igual en `extras.style`)

> Narrador de cuento de terror en español latino neutro, voz grave y misteriosa, ritmo pausado, con una pausa breve entre cada frase y la última frase casi susurrada.

Para nombres difíciles, añade al final cómo se pronuncian. Ejemplo: "Pronuncia Grýla como 'Gri-la'."

## Cómo generar una narración nueva

En Creative Claw, con `generate_speech`:

```json
{
  "model": "speech/gemini-3.8-flash-tts",
  "character_id": "1997f6bc-d397-4562-8d39-6c7496a1016e",
  "text": "<guion completo, frases cortas>",
  "extras": { "style": "<indicación de estilo de arriba>" }
}
```

- Cuesta unos **2 créditos por cada 100 caracteres** de guion: un guion de unos 350 caracteres son unos 7 créditos (unos 35 segundos de audio).
- El resultado trae los tiempos de cada palabra, que se usan para sincronizar los subtítulos.

## Audios

| Archivo | Contenido |
|---|---|
| `audios/muestra_algenib.wav` | Muestra de 5 s de la voz, del catálogo |
| `audios/ep1_krampus_narracion.mp3` | Narración del Ep. 1: Krampus (48 s) |
| `audios/ep2_gryla_narracion.mp3` | Narración del Ep. 2: Grýla (36 s) |

### Guion del Ep. 2 (tal como está narrado)
En Islandia, la Navidad la traía una ogra de las montañas: Grýla. Cada invierno bajaba con un saco a buscar a los niños que se portaban mal. Según la leyenda, los cocinaba en su caldero. Sus trece hijos hacían travesuras las noches antes de Navidad. Y su gato gigante devoraba a quien no estrenara ropa. Sígueme para la próxima leyenda.
