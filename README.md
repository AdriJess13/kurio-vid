# kurio-vid

Vídeos verticales (1080x1920) estilo explicador: personaje animado en un escenario con foco,
título fijo, cartel de cartón por sección, subtítulos palabra a palabra, CTA y encuesta final.

## Crear un vídeo

1. Copia `videos/borracho-cama/script.json` a `videos/<slug>/script.json` y cambia el guion.
   Cada segmento tiene `text` (voz), `sign` (cartel; `*palabra*` = resaltada), `scene`, `char`
   (`left`/`right`/`center`/`none`) y `keywords` (palabras en amarillo en los subtítulos).
2. Voz en off (ElevenLabs) y línea de tiempo: `python3 tools/tts.py videos/<slug>`
3. Vista previa de fotogramas: `node tools/render.js videos/<slug> --preview 2,10,20`
4. Render final: `node tools/render.js videos/<slug>` → `videos/<slug>/out/<slug>.mp4`

Las escenas (`scene`) se dibujan en `tools/scene.html` (objeto `SCENES`).

Opciones extra en `script.json`:
- `"character": "casero"` usa el personaje del casero (por defecto, el chico de Kurio).
- `note` en un segmento: línea pequeña bajo el cartel para citar la fuente.
- `cta_title` (escena `cta`) y `options` + `option_words` (escena `poll`).

Escena genérica `card` (tarjeta con `badge`, `icon`, `title` y `lines` [texto, palabra que la activa]) y
`pron` en `script.json` para corregir la pronunciación de Piper.

Vídeos: `borracho-cama` (escenas bed, stomach, ear, deep, heart, liver, wake, tip, myth) y
`casero-irpf` (calendar, bars, bars100, contracts, money, calc) y
`cafe-sueno` (coffee, stomachCoffee, locks, locksBlock, halflife, sleepLoss, crash, postpone).

## Voz gratuita (Piper)

Si no hay créditos de ElevenLabs, pon en `script.json`:
`"engine": "piper", "piper_voice": "es_ES-sharvard-medium", "piper_speaker": 0`.
Descarga la voz (no va en git por su tamaño) en `assets/voices/`:

```
cd assets/voices
for ext in onnx onnx.json; do curl -sSLO "https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/es/es_ES/sharvard/medium/es_ES-sharvard-medium.$ext"; done
```
Requiere `pip install piper-tts faster-whisper` (Whisper calcula el tiempo de cada palabra).
Escribe los números con letras en `text` para que se lean bien.
