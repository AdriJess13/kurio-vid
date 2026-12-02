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
| `excusas`    | EXCUSAS vs ACCIÓN        | Las excusas te hacen sentir mejor hoy. La acción, mejor mañana.    |
| `queja`      | QUEJA vs GRATITUD        | La queja ve lo que falta. La gratitud ve lo que tiene.             |
| `opinion`    | OPINIÓN AJENA vs AUTOESTIMA | Si vives pendiente de lo que dirán, nunca sabrás hasta dónde llegas. |
| `prisa`      | PRISA vs PACIENCIA       | La prisa quiere llegar rápido. La paciencia quiere llegar.         |
| `pereza`     | PEREZA vs CONSTANCIA     | La pereza siempre dice 'luego'. La constancia dice 'hoy'.          |
| `rencor`     | RENCOR vs PERDÓN         | Guardar rencor es cargar un peso. Perdonar es soltarlo.            |
| `comodidad`  | COMODIDAD vs CRECIMIENTO | La comodidad te protege... pero también te encierra.               |
| `ansiedad`   | ANSIEDAD vs CALMA        | La ansiedad vive en el 'y si...'. La calma vive en el ahora.       |

## Uso

```bash
pip install pycairo numpy      # + ffmpeg en el sistema
python render.py               # renderiza todos en output/
python render.py ego miedo     # sólo algunos
python render.py --preview ego # PNGs de fotogramas clave en output/preview/
python render.py --report ego  # quién gana, cuándo y posiciones (para ajustar guiones)
```

## Estilos

- `noche` (por defecto): pista de atletismo nocturna, colores planos. Salida en `output/`.
- `cuaderno`: dibujado a mano en papel de libreta, trazo a lápiz que tiembla, subtítulos con
  fosforito y letra manuscrita. `python render.py --cuaderno [vídeos]`. Salida en `output/cuaderno/`.
  Usa las fuentes de `fonts/` (Patrick Hand y Permanent Marker, licencias OFL/Apache), que se
  instalan solas en `~/.fonts` si faltan.

## Voces

Cada frase (bocadillos de los personajes, subtítulos y moraleja del narrador) se locuta con
ElevenLabs (`stickrace/voice.py`). Narrador: Carmelo. Cada personaje tiene su voz en `VOCES`.
Los audios se guardan en `voices/` (caché por texto+voz), así que volver a renderizar no gasta
créditos; sólo se generan las frases nuevas o cambiadas. Fuera del entorno con proxy, define
`ELEVENLABS_API_KEY`. Un planificador evita que dos voces se pisen y ajusta cuándo aparecen
bocadillos y subtítulos; `python render.py --report` avisa si alguna frase se retrasa.
Para un vídeo sin voz: `Race(..., voiced=False)`.

## Crear un vídeo nuevo

Añade una función en `stickrace/scenarios.py` y regístrala en `ALL`. Cada corredor tiene un guion de
segmentos `(acción, duración, {opciones})`:

- Acciones: `ready`, `run`, `walk`, `stand`, `fall`, `lie`, `crash`, `lie_back`, `getup`, `sit`,
  `sofa`, `sulk`, `brag`, `point`, `celebrate`, `tremble`, `jump`, `breathe`.
- Opciones: `speed` (px/s, 100 px = 1 m), `look` (`fwd`/`back`/`cam`), `mouth`
  (`smile`/`frown`/`o`/`flat`), `sfx` (`fail`, `powerup`, `powerdown`, `boing`…), `blend`.
- Accesorios: `crown`, `flame` (con `energy`), `headband`, `glasses`, `cape`, `raincloud`, `sparkles`, `sack` (saco "PASADO", se suelta con `lose_acc_at`),
  `thoughts` ("¿y si...?" girando). Atributo `sleep` para Zzz.
- Obstáculos: `hurdle`, `wall`, `rock`, `sofa`, `sign`, `crowd` (grada que critica), colocados con `at=(corredor, segundo, dx)`
  para que coincidan con el momento del tropiezo.


## Formatos nuevos (con KURIO, la mascota)

Un solo escenario: KURIO actúa lo que cuenta el narrador, con tarjetas dibujadas encima
(icono + dato, barras o test con opciones) y subtítulos sincronizados en trozos cortos.
Motor en `stickrace/story.py`, guiones en `stickrace/formats.py`. Salida en `output/formatos/`.

| Clave | Formato | Vídeo |
|---|---|---|
| `suenyo` | Curiosidades | ¿Qué le pasa a tu cuerpo si no duermes? |
| `luna` | ¿Qué pasaría si...? | ¿Qué pasaría si la Luna desapareciera? |
| `test` | Test con cuenta atrás | 3 preguntas que casi todo el mundo falla |
| `dunning` | Psicología | El efecto Dunning-Kruger |
| `corazon` | Curiosidades | Lo que hace tu corazón sin que te enteres |
| `girar` | ¿Qué pasaría si...? | ¿Qué pasaría si la Tierra dejara de girar? |
| `test2` | Test con cuenta atrás | 3 preguntas trampa: ¿caes o no? |
| `zeigarnik` | Psicología | El efecto Zeigarnik |

```bash
python render.py suenyo luna test dunning
python render.py --report test   # tiempos de cada frase
```
