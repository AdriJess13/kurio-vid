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

Vídeos: `borracho-cama` (escenas bed, stomach, ear, deep, heart, liver, wake, tip, myth) y
`casero-irpf` (calendar, bars, bars100, contracts, money, calc) y
`cafe-sueno` (coffee, stomachCoffee, locks, locksBlock, halflife, sleepLoss, crash, postpone).
