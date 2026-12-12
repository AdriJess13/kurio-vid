# Short: Por qué los aviones vuelan en curva

- Voz: ver `../../config/voz.json` (Antonio, vidIQ).
- Rehacer el vídeo: `npm i d3-geo d3-array topojson-client world-atlas`, después `node render.js full` (necesita `voz_final.wav` y `timing.json`).
- Subtítulos: `python3 align.py` (faster-whisper) genera `timing.json` a partir de `voz_final.wav` y `guion1.txt`.
