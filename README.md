# kurio-vid

Producción de YouTube Shorts sin cara del nicho **«Misterios del universo y de la historia»**.

- `tendencias-youtube-nov-2026.md`: análisis de tendencias de los últimos 30 días y plan de contenidos.
- `videos/<slug>/`: cada vídeo, con sus recursos (voz e imágenes), `project.json`, texto para publicar y MP4 final.
- `tools/make_short.py`: monta el Short (1080x1920, zoom lento, subtítulos palabra a palabra, música ambiente).

```bash
python3 tools/make_short.py videos/senal-wow/project.json
```
Requisitos: ffmpeg con libass. Los tiempos de cada palabra se sacan con faster-whisper.
