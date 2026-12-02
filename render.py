#!/usr/bin/env python3
"""Renderiza los vídeos de carreras de stickmen.

Uso:
    python render.py                 # todos los vídeos
    python render.py ego miedo       # sólo algunos
    python render.py --report ego    # tiempos/posiciones (para ajustar guiones)
    python render.py --preview ego   # PNGs de fotogramas clave
    python render.py --cuaderno ego  # estilo cuaderno dibujado a mano (en output/cuaderno/)
    python render.py luna test       # formatos nuevos (curiosidades, test...) en output/formatos/
"""
import sys
from concurrent.futures import ProcessPoolExecutor

from stickrace.formats import FORMATS
from stickrace.scenarios import ALL

ALL_KEYS = {**ALL, **FORMATS}

OUT = "output"


def _render(job):
    key, style = job
    if key in FORMATS:
        return FORMATS[key]().render(f"{OUT}/formatos")
    return ALL[key]().render(OUT if style == "noche" else f"{OUT}/{style}", style=style)


def main(argv):
    style = "noche"
    if "--cuaderno" in argv:
        style = "cuaderno"
        argv = [a for a in argv if a != "--cuaderno"]
    mode = None
    if argv and argv[0].startswith("--"):
        mode, argv = argv[0], argv[1:]
    keys = argv or list(ALL)
    for k in keys:
        if k not in ALL_KEYS:
            sys.exit(f"Vídeo desconocido: {k}. Opciones: {', '.join(ALL_KEYS)}")
    if mode == "--report":
        for k in keys:
            ALL_KEYS[k]().report()
    elif mode == "--preview":
        for k in keys:
            for p in ALL_KEYS[k]().render(OUT + "/preview", preview_frames=[1.0, 4, 7, 11, 13, 15, 18, 21, 25],
                                     style=style):
                print(p)
    else:
        with ProcessPoolExecutor() as ex:
            for path in ex.map(_render, [(k, style) for k in keys]):
                print("OK", path)


if __name__ == "__main__":
    main(sys.argv[1:])
