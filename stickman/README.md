# Vídeos con muñecos (stickman)

Skills de https://github.com/i-amraj/free_stick_man_video_skill, commit `e8660507960319a8c58495bde2e878cb7b71d5c9`.
Las instala el script de arranque del entorno "Default" en cada sesión nueva (22 skills en `~/.claude/skills`).

## Skills más útiles
- `character-animation`: muñecos que andan, hablan, se sientan y bailan, y unos 35 objetos.
- `make-2d-video`: guía del proceso completo.
- `procedural-backgrounds`, `threejs-scenes`: fondos 2D y 3D con código.
- `faceless-shorts`, `video-sound`, `captions-overlay`: Shorts, sonido y subtítulos.

## A tener en cuenta
- En vídeos de Kurio mandan las normas de la skill `videos-kurio`, no el estilo "GrowKaz" de estas.
- `render_pipeline.py` de `make-2d-video` no genera vídeo. Usar `render.cjs` de esta carpeta.
- Al renderizar, `seek(t, false)`: con `seek(t)` los muñecos no gesticulan.
- La escena carga GSAP desde cdnjs. Si no hay acceso, copiar al lado de la escena
  `~/code2video-tools/node_modules/gsap/dist/gsap.min.js` y cambiar el `<script src>`.

## Render
    node stickman/render.cjs escena.html salida.mp4 30 1080 1920

`demo.mp4` es la escena de ejemplo de `character-animation` (13 s, sin sonido, 540x960).
