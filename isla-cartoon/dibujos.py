"""Elementos dibujados por código para las escenas 10-17 (sin generación de imágenes).

Todo sigue el estilo de las ilustraciones: contorno negro grueso, colores planos y vivos.
"""
import math
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

INK = (15, 15, 20, 255)
W, H = 1920, 1080


def _o(d, box, fill, w=6, kind="ellipse"):
    getattr(d, kind)(box, fill=fill, outline=INK, width=w)


# ------------------------------------------------------------------ fondo limpio de playa
def playa(img03, noche=0.0, arena_y=760):
    """Fondo limpio: mar y montaña de la escena 3 (desenfocados) + franja de arena dibujada."""
    bg = img03.crop((880, 250, 1280, 475)).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3))
    if noche:
        bg = Image.blend(bg, Image.new("RGB", (W, H), (10, 16, 52)), noche)
    bg = bg.convert("RGBA")
    arena(bg, arena_y, noche)
    return bg


def arena(fr, y0=760, noche=0.0, seed=2):
    d = ImageDraw.Draw(fr)
    rnd = random.Random(seed)
    top = [(x, y0 + 18 * math.sin(x / 230) + 8 * math.sin(x / 61)) for x in range(-20, W + 40, 30)]
    base = tuple(int(c * (1 - noche * 0.75) + n * noche * 0.75) for c, n in zip((242, 216, 160), (40, 45, 80)))
    d.polygon(top + [(W + 40, H + 10), (-20, H + 10)], fill=base + (255,))
    # espuma de la orilla
    d.line([(x, y - 6) for x, y in top], fill=(255, 255, 255, int(220 * (1 - noche * 0.6))), width=10)
    d.line(top, fill=INK, width=7)
    sombra = tuple(int(c * 0.85) for c in base)
    for _ in range(60):
        x, y = rnd.uniform(0, W), rnd.uniform(y0 + 40, H)
        r = rnd.uniform(3, 9)
        d.ellipse((x - r, y - r * 0.6, x + r, y + r * 0.6), fill=sombra + (255,))
    for _ in range(5):
        x, y = rnd.uniform(80, W - 80), rnd.uniform(y0 + 90, H - 40)
        d.pieslice((x - 22, y - 22, x + 22, y + 22), 180, 360,
                   fill=tuple(int(c * (1 - noche * 0.6)) for c in (255, 190, 170)) + (255,), outline=INK, width=4)


# ------------------------------------------------------------------ mono obrero
def mono(s=1.0, paso=0.0, coco=True):
    """Mono con uniforme naranja y casco amarillo. paso = fase de la caminata (radianes)."""
    S = int(320 * s)
    im = Image.new("RGBA", (S, int(S * 1.25)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    k = S / 320
    w = max(3, int(6 * k))
    brown, beige, orange = (120, 72, 40, 255), (236, 196, 150, 255), (255, 140, 40, 255)
    cx = S / 2
    # cola
    d.arc((cx + 30 * k, 200 * k, cx + 150 * k, 330 * k), 180, 360, fill=INK, width=int(22 * k))
    d.arc((cx + 30 * k, 200 * k, cx + 150 * k, 330 * k), 180, 360, fill=brown, width=int(12 * k))
    # piernas
    for sgn in (-1, 1):
        sw = math.sin(paso) * 18 * k * sgn
        _o(d, (cx + sgn * 38 * k - 22 * k + sw, 300 * k, cx + sgn * 38 * k + 22 * k + sw, 390 * k), brown, w,
           "rounded_rectangle")
        _o(d, (cx + sgn * 38 * k - 30 * k + sw, 370 * k, cx + sgn * 38 * k + 34 * k + sw, 398 * k), beige, w)
    # cuerpo con uniforme
    _o(d, (cx - 70 * k, 190 * k, cx + 70 * k, 325 * k), orange, w, "rounded_rectangle")
    d.rectangle((cx - 66 * k, 285 * k, cx + 66 * k, 300 * k), fill=(70, 70, 80, 255))
    _o(d, (cx - 40 * k, 220 * k, cx - 8 * k, 250 * k), (255, 190, 100, 255), max(2, w // 2), "rectangle")
    # brazos sujetando el coco
    for sgn in (-1, 1):
        d.line((cx + sgn * 62 * k, 215 * k, cx + sgn * 30 * k, 262 * k), fill=INK, width=int(34 * k))
        d.line((cx + sgn * 62 * k, 215 * k, cx + sgn * 30 * k, 262 * k), fill=brown, width=int(22 * k))
    if coco:
        _o(d, (cx - 38 * k, 235 * k, cx + 38 * k, 300 * k), (110, 70, 35, 255), w)
        for dx in (-12, 0, 12):
            d.ellipse((cx + dx * k - 4 * k, 252 * k, cx + dx * k + 4 * k, 260 * k), fill=INK)
    # cabeza
    for sgn in (-1, 1):
        _o(d, (cx + sgn * 92 * k - 30 * k, 95 * k, cx + sgn * 92 * k + 30 * k, 155 * k), brown, w)
        d.ellipse((cx + sgn * 92 * k - 16 * k, 110 * k, cx + sgn * 92 * k + 16 * k, 140 * k), fill=beige)
    _o(d, (cx - 85 * k, 55 * k, cx + 85 * k, 210 * k), brown, w)
    _o(d, (cx - 62 * k, 105 * k, cx + 62 * k, 200 * k), beige, max(2, w // 2))
    for sgn in (-1, 1):
        d.ellipse((cx + sgn * 26 * k - 17 * k, 112 * k, cx + sgn * 26 * k + 17 * k, 146 * k), fill=(255, 255, 255, 255),
                  outline=INK, width=max(2, w // 2))
        d.ellipse((cx + sgn * 26 * k - 8 * k, 122 * k, cx + sgn * 26 * k + 8 * k, 140 * k), fill=INK)
        d.ellipse((cx + sgn * 26 * k - 3 * k, 124 * k, cx + sgn * 26 * k + 2 * k, 129 * k), fill=(255, 255, 255, 255))
        d.ellipse((cx + sgn * 9 * k - 3 * k, 158 * k, cx + sgn * 9 * k + 3 * k, 164 * k), fill=INK)
    d.arc((cx - 30 * k, 150 * k, cx + 30 * k, 190 * k), 20, 160, fill=INK, width=max(3, int(5 * k)))
    # casco
    d.chord((cx - 80 * k, 25 * k, cx + 80 * k, 135 * k), 180, 360, fill=(255, 210, 40, 255), outline=INK, width=w)
    _o(d, (cx - 100 * k, 72 * k, cx + 100 * k, 92 * k), (255, 190, 20, 255), w, "rounded_rectangle")
    d.line((cx, 28 * k, cx, 78 * k), fill=(230, 170, 0, 255), width=int(10 * k))
    return im


def portapapeles():
    im = Image.new("RGBA", (190, 240), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    _o(d, (10, 20, 180, 230), (150, 100, 55, 255), 7, "rounded_rectangle")
    _o(d, (28, 45, 162, 212), (250, 244, 225, 255), 5, "rectangle")
    _o(d, (65, 5, 125, 40), (170, 170, 180, 255), 6, "rounded_rectangle")
    for k in range(4):
        y = 70 + k * 36
        d.line((70, y, 150, y), fill=(120, 110, 100, 255), width=5)
        d.line((40, y - 2, 50, y + 8, 64, y - 12), fill=(60, 170, 80, 255), width=6)
    return im


# ------------------------------------------------------------------ galaxia
def galaxia(seed=7):
    rnd = random.Random(seed)
    sky = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(sky)
    for y in range(H):
        q = y / H
        d.line((0, y, W, y), fill=(int(8 + 22 * q), int(8 + 18 * q), int(30 + 45 * q)))
    neb = Image.new("RGB", (W, H), (0, 0, 0))
    dn = ImageDraw.Draw(neb)
    cols = [(150, 60, 200), (60, 120, 230), (230, 80, 160), (40, 190, 200), (120, 70, 230)]
    for k in range(14):
        x, y = rnd.uniform(200, W - 200), rnd.uniform(60, 650)
        rx, ry = rnd.uniform(180, 420), rnd.uniform(80, 200)
        c = cols[k % len(cols)]
        dn.ellipse((x - rx, y - ry, x + rx, y + ry), fill=tuple(int(v * 0.55) for v in c))
    # banda de la vía láctea
    for k in range(40):
        t = k / 40
        x = -100 + t * (W + 200)
        y = 520 - 380 * t + rnd.uniform(-60, 60)
        r = rnd.uniform(60, 140)
        dn.ellipse((x - r, y - r * 0.6, x + r, y + r * 0.6), fill=(110, 90, 150))
    neb = neb.filter(ImageFilter.GaussianBlur(70))
    sky = Image.fromarray(__import__("numpy").clip(
        __import__("numpy").asarray(sky).astype(int) + __import__("numpy").asarray(neb).astype(int), 0, 255
    ).astype("uint8"))
    stars = [(rnd.uniform(0, W), rnd.uniform(0, 760), rnd.uniform(1.2, 4.5), rnd.uniform(0, 6)) for _ in range(420)]
    # constelaciones (se dibujan poco a poco)
    cons = []
    for _ in range(6):
        x, y = rnd.uniform(250, W - 250), rnd.uniform(90, 560)
        pts = [(x, y)]
        for _ in range(rnd.randint(4, 6)):
            x += rnd.uniform(-170, 170)
            y += rnd.uniform(-90, 90)
            pts.append((min(max(x, 40), W - 40), min(max(y, 40), 700)))
        cons.append(pts)
    return sky, stars, cons


def dibuja_cielo(fr, stars, cons, t, reveal):
    d = ImageDraw.Draw(fr, "RGBA")
    for x, y, s, ph in stars:
        k = s * (0.55 + 0.45 * math.sin(t * 3 + ph))
        d.ellipse((x - k, y - k, x + k, y + k), fill=(255, 248, 215, 235))
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dg = ImageDraw.Draw(glow)
    total = sum(len(c) - 1 for c in cons)
    n = reveal * total
    for c in cons:
        for a, b in zip(c, c[1:]):
            if n <= 0:
                break
            q = min(1, n)
            e = (a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q)
            dg.line((a, e), fill=(90, 230, 255, 255), width=4)
            n -= 1
        for p in c:
            dg.ellipse((p[0] - 7, p[1] - 7, p[0] + 7, p[1] + 7), fill=(160, 245, 255, 255))
    fr.alpha_composite(glow.filter(ImageFilter.GaussianBlur(6)))
    fr.alpha_composite(glow)


# ------------------------------------------------------------------ objetos grises (aburrimiento)
def libro(color=(150, 150, 150, 255), w=170):
    h = int(w * 0.7)
    im = Image.new("RGBA", (w + 20, h + 30), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    _o(d, (10, 15, w // 2 + 10, h + 15), color, 6, "rectangle")
    _o(d, (w // 2 + 10, 15, w + 10, h + 15), color, 6, "rectangle")
    for k in range(4):
        y = 40 + k * (h - 40) // 4
        d.line((25, y, w // 2 - 5, y), fill=(110, 110, 110, 255), width=4)
        d.line((w // 2 + 25, y, w - 5, y), fill=(110, 110, 110, 255), width=4)
    return im


def bobina(r=80):
    im = Image.new("RGBA", (2 * r + 20, 2 * r + 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = r + 10
    _o(d, (c - r, c - r, c + r, c + r), (140, 140, 145, 255), 7)
    for k in range(5):
        a = k * 2 * math.pi / 5
        x, y = c + math.cos(a) * r * 0.55, c + math.sin(a) * r * 0.55
        d.ellipse((x - r * 0.2, y - r * 0.2, x + r * 0.2, y + r * 0.2), fill=(70, 70, 75, 255))
    d.ellipse((c - 10, c - 10, c + 10, c + 10), fill=INK)
    return im


def pieza(s=110):
    im = Image.new("RGBA", (s + 40, s + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    _o(d, (20, 30, s + 10, s + 20), (165, 165, 165, 255), 6, "rectangle")
    _o(d, (s // 2 - 5, 5, s // 2 + 35, 42), (165, 165, 165, 255), 6)
    d.rectangle((s // 2 - 2, 30, s // 2 + 32, 40), fill=(165, 165, 165, 255))
    return im


# ------------------------------------------------------------------ máquina de olvidar
def engranaje(r=90, dientes=10, color=(200, 160, 60, 255), ang=0.0):
    im = Image.new("RGBA", (2 * r + 40, 2 * r + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = r + 20
    pts = []
    for k in range(dientes * 4):
        a = ang + k * math.pi * 2 / (dientes * 4)
        rr = r + 16 if (k % 4) in (1, 2) else r - 4
        pts.append((c + math.cos(a) * rr, c + math.sin(a) * rr))
    d.polygon(pts, fill=color, outline=INK, width=6)
    _o(d, (c - r * 0.35, c - r * 0.35, c + r * 0.35, c + r * 0.35), (120, 90, 40, 255), 6)
    return im


# ------------------------------------------------------------------ mariposa
def mariposa(fase, s=1.0):
    S = int(160 * s)
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = S / 2
    ap = 0.25 + 0.75 * abs(math.cos(fase))  # apertura de las alas
    for sgn in (-1, 1):
        wx = 60 * s * ap
        _o(d, (c + sgn * 4 - (wx if sgn < 0 else 0), c - 62 * s, c + sgn * 4 + (wx if sgn > 0 else 0), c + 2 * s),
           (255, 150, 30, 255), max(3, int(5 * s)))
        _o(d, (c + sgn * 4 - (wx * 0.75 if sgn < 0 else 0), c - 4 * s, c + sgn * 4 + (wx * 0.75 if sgn > 0 else 0),
               c + 50 * s), (255, 90, 120, 255), max(3, int(5 * s)))
        if ap > 0.4:
            x = c + sgn * wx * 0.55
            d.ellipse((x - 9 * s, c - 40 * s, x + 9 * s, c - 22 * s), fill=(255, 255, 255, 255))
    _o(d, (c - 7 * s, c - 50 * s, c + 7 * s, c + 45 * s), (40, 30, 30, 255), max(2, int(3 * s)))
    for sgn in (-1, 1):
        d.line((c, c - 48 * s, c + sgn * 22 * s, c - 75 * s), fill=INK, width=max(2, int(4 * s)))
    return im


# ------------------------------------------------------------------ ola cartoon
def ola(frente, t, fuente, rnd_seed=3):
    """Gran ola cartoon que se enrosca; frente = x de la cresta (px)."""
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    fx = frente
    cy, R = 300, 150  # centro y radio del rizo
    perfil = []
    for k in range(0, 41):
        x = -80 + (fx - 60 + 80) * k / 40
        q = k / 40
        y = 760 - 520 * q ** 1.6 + 18 * math.sin(x / 60 + t * 8) * (1 - q)
        perfil.append((x, y))
    rizo = []
    for k in range(0, 31):
        a = math.radians(200 + 230 * k / 30)
        rizo.append((fx + math.cos(a) * R, cy + math.sin(a) * R))
    interior = [(fx + 51, cy + 141), (fx - 10, cy + 200), (fx - 40, cy + 290), (fx + 40, cy + 420), (fx + 220, H + 40)]
    cuerpo = perfil + rizo + interior + [(-80, H + 40)]
    d.polygon(cuerpo, fill=(30, 120, 215, 255))
    d.polygon([(fx + 51, cy + 141), (fx - 10, cy + 200), (fx - 40, cy + 290), (fx + 40, cy + 420),
               (fx + 220, H + 40), (fx + 60, H + 40), (fx - 90, cy + 300), (fx - 60, cy + 170)],
              fill=(18, 82, 165, 255))  # sombra bajo el labio
    for k, col in enumerate(((60, 160, 240, 255), (110, 200, 255, 255))):
        band = [(x, y + 110 + k * 130) for x, y in perfil[:-3]]
        d.line(band, fill=col, width=40 - k * 12, joint="curve")
    d.line(perfil + rizo, fill=INK, width=12, joint="curve")
    d.line(interior[:-1], fill=INK, width=10, joint="curve")
    rnd = random.Random(rnd_seed)
    blobs = [(x, y, rnd.randint(26, 44)) for x, y in perfil[-12::2] + rizo[:24:2]]
    for x, y, r in blobs:
        d.ellipse((x - r - 6, y - r - 6, x + r + 6, y + r + 6), fill=INK)
    for x, y, r in blobs:
        d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, 255))
    for k in range(30):
        a = rnd.uniform(-0.9, 0.5)
        q = (t * 1.6 + k / 30) % 1
        x = fx + R + math.cos(a) * 380 * q
        y = cy - 40 - math.sin(a + 0.9) * 250 * q + 520 * q * q
        r = rnd.randint(7, 15)
        d.ellipse((x - r, y - r, x + r, y + r), fill=(200, 235, 255, 255), outline=INK, width=4)
    f = ImageFont.truetype(fuente, 54)
    for k in range(10):
        x = fx - 200 - k * 170 + 30 * math.sin(t * 5 + k)
        y = 600 + 150 * math.sin(k * 1.7 + t * 3)
        if x < -80:
            continue
        d.ellipse((x - 38, y - 38, x + 38, y + 38), fill=(255, 205, 40, 255), outline=INK, width=6)
        d.text((x, y + 2), "$", font=f, fill=(190, 120, 0, 255), anchor="mm")
    return im
