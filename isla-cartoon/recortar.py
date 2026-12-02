#!/usr/bin/env python3
"""Separa al personaje del fondo en las ilustraciones 01-09 (GrabCut + semillas oscuras) para animarlo
como una capa aparte (efecto 2.5D). Guarda capas/NN_pj.png (personaje) y capas/NN_fondo.png (fondo
rellenado por inpainting)."""
import os
import sys

import cv2
import numpy as np
from scipy import ndimage

os.chdir(os.path.dirname(os.path.abspath(__file__)))
CAJAS = {  # caja del personaje en fracciones (x0, y0, x1, y1)
    "01": (0.27, 0.12, 0.76, 0.88), "02": (0.06, 0.06, 0.46, 1.0), "03": (0.16, 0.0, 0.62, 0.96),
    "04": (0.14, 0.08, 0.49, 1.0), "06": (0.33, 0.27, 0.66, 0.57), "05": (0.04, 0.04, 0.63, 1.0), "07": (0.19, 0.0, 0.56, 0.98),
    "08": (0.07, 0.08, 0.92, 0.97), "09": (0.37, 0.1, 0.53, 0.57),
}


def recorta(n, box):
    img = cv2.imread(f"img/{n}.png")
    h, w = img.shape[:2]
    x0, y0, x1, y1 = int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)
    mask = np.full((h, w), cv2.GC_BGD, np.uint8)
    mask[y0:y1, x0:x1] = cv2.GC_PR_BGD
    dark = (img.max(axis=2) < 45)
    lab, _ = ndimage.label(dark)
    inside = np.zeros_like(dark)
    inside[y0:y1, x0:x1] = True
    sizes = ndimage.sum(dark & inside, lab, range(lab.max() + 1))
    body = lab == int(np.argmax(sizes[1:]) + 1)
    body &= inside
    fill = ndimage.binary_fill_holes(ndimage.binary_closing(body, iterations=6)) & inside
    mask[fill] = cv2.GC_PR_FGD
    mask[ndimage.binary_erosion(body, iterations=2)] = cv2.GC_FGD
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(img, mask, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
    fg = (mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)
    lab, k = ndimage.label(fg)
    if k:
        sizes = ndimage.sum(fg, lab, range(k + 1))
        keep = [i for i in range(1, k + 1) if sizes[i] > sizes.max() * 0.04]
        fg = np.isin(lab, keep)
    holes = ndimage.binary_fill_holes(fg) & ~fg
    lab, k = ndimage.label(holes)
    if k:
        sizes = ndimage.sum(holes, lab, range(k + 1))
        fg |= np.isin(lab, [i for i in range(1, k + 1) if sizes[i] < h * w * 0.002])
    fg = ndimage.binary_opening(fg, iterations=2)
    alpha = cv2.GaussianBlur(fg.astype(np.uint8) * 255, (5, 5), 0)
    rgba = np.dstack([img, alpha])
    cv2.imwrite(f"capas/{n}_pj.png", rgba)
    hole = ndimage.binary_dilation(fg, iterations=14).astype(np.uint8) * 255
    small = cv2.resize(img, (w // 2, h // 2))
    hs = cv2.resize(hole, (w // 2, h // 2), interpolation=cv2.INTER_NEAREST)
    bgs = cv2.inpaint(small, hs, 9, cv2.INPAINT_TELEA)
    bg = img.copy()
    big = cv2.resize(bgs, (w, h))
    big = cv2.GaussianBlur(big, (0, 0), 6)
    bg[hole > 0] = big[hole > 0]
    cv2.imwrite(f"capas/{n}_fondo.png", bg)


def limpia_restos(n, caja):
    """Borra restos oscuros del personaje que GrabCut no separó (p. ej. bajo la hamaca de 06)."""
    p = f"capas/{n}_fondo.png"
    im = cv2.imread(p)
    h, w = im.shape[:2]
    m = np.zeros((h, w), bool)
    x0, y0, x1, y1 = int(caja[0] * w), int(caja[1] * h), int(caja[2] * w), int(caja[3] * h)
    m[y0:y1, x0:x1] = im[y0:y1, x0:x1].max(axis=2) < 70
    m = ndimage.binary_dilation(m, iterations=8).astype(np.uint8) * 255
    cv2.imwrite(p, cv2.inpaint(im, m, 9, cv2.INPAINT_TELEA))


if __name__ == "__main__":
    for n, b in CAJAS.items():
        if len(sys.argv) == 1 or n in sys.argv[1:]:
            recorta(n, b)
            if n == "06":
                limpia_restos(n, (0.42, 0.45, 0.66, 0.66))
            print("ok", n)

