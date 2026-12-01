# kurio-vid

Generador de vídeos verticales (1080×1920, 30 fps, ~30 s) de **carreras de stickmen** que comparan
dos actitudes: cada carril es un rasgo (Ego vs Humildad, Motivación vs Disciplina…), con bocadillos,
subtítulos, obstáculos simbólicos, cuenta atrás, barra de progreso, música y efectos generados por código.

## Vídeos incluidos

| clave        | vídeo                    | mensaje final                                                       |
|--------------|--------------------------|---------------------------------------------------------------------|
| `ego`        | EGO vs HUMILDAD          | El ego quiere ganar. La humildad quiere mejorar.                   |
| `motivacion` | MOTIVACIÓN vs DISCIPLINA | La motivación te hace empezar. La disciplina te hace terminar.     |
| `envidia`    | ENVIDIA vs ENFOQUE       | Mientras miras la carrera de otro, la tuya se queda parada.        |
| `miedo`      | MIEDO vs VALENTÍA        | El miedo no te hace perder. Te hace no empezar.                    |

## Uso

```bash
pip install pycairo numpy      # + ffmpeg en el sistema
python render.py               # renderiza todos en output/
python render.py ego miedo     # sólo algunos
python render.py --preview ego # PNGs de fotogramas clave en output/preview/
python render.py --report ego  # quién gana, cuándo y posiciones (para ajustar guiones)
```

## Crear un vídeo nuevo

Añade una función en `stickrace/scenarios.py` y regístrala en `ALL`. Cada corredor tiene un guion de
segmentos `(acción, duración, {opciones})`:

- Acciones: `ready`, `run`, `walk`, `stand`, `fall`, `lie`, `crash`, `lie_back`, `getup`, `sit`,
  `sofa`, `sulk`, `brag`, `point`, `celebrate`, `tremble`.
- Opciones: `speed` (px/s, 100 px = 1 m), `look` (`fwd`/`back`/`cam`), `mouth`
  (`smile`/`frown`/`o`/`flat`), `sfx` (`fail`, `powerup`, `powerdown`, `boing`…), `blend`.
- Accesorios: `crown`, `flame` (con `energy`), `headband`, `glasses`, `cape`.
- Obstáculos: `hurdle`, `wall`, `rock`, `sofa`, `sign`, colocados con `at=(corredor, segundo, dx)`
  para que coincidan con el momento del tropiezo.
