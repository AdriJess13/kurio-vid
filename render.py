#!/usr/bin/env python3
"""Renderiza los vídeos de carreras de stickmen.

Uso:
    python render.py                 # todos los vídeos
    python render.py ego miedo       # sólo algunos
    python render.py --report ego    # tiempos/posiciones (para ajustar guiones)
    python render.py --preview ego   # PNGs de fotogramas clave
    python render.py --cuaderno ego  # estilo cuaderno dibujado a mano (en output/cuaderno/)
"""
import sys
from concurrent.futures import ProcessPoolExecutor

from stickrace.scenarios import ALL

OUT = "output"


def _render(job):
    key, style = job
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
        if k not in ALL:
            sys.exit(f"Vídeo desconocido: {k}. Opciones: {', '.join(ALL)}")
    if mode == "--report":
        for k in keys:
            ALL[k]().report()
    elif mode == "--preview":
        for k in keys:
            for p in ALL[k]().render(OUT + "/preview", preview_frames=[1.0, 4, 7, 11, 13, 15, 18, 21, 25],
                                     style=style):
                print(p)
    else:
        with ProcessPoolExecutor() as ex:
            for path in ex.map(_render, [(k, style) for k in keys]):
                print("OK", path)


if __name__ == "__main__":
    main(sys.argv[1:])
