"""Escenarios dibujados por código para «¿Qué pasaría si durmieras 1.000 años?».

Estilo plano de dibujos animados: contorno negro grueso y colores vivos. Cada función devuelve el fondo
(RGBA, W×H) y, si hace falta, funciones que dibujan capas animadas encima.
"""
import math
import random

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1920, 1080
INK = (15, 15, 20, 255)
FONT = "fonts/LuckiestGuy.ttf"


def _o(d, box, fill, w=7, kind="rectangle", **kw):
    getattr(d, kind)(box, fill=fill, outline=INK, width=w, **kw)


def grad(top, bot, h=H, w=W):
    im = Image.new("RGBA", (w, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        q = y / max(1, h - 1)
        d.line((0, y, w, y), fill=tuple(int(a + (b - a) * q) for a, b in zip(top, bot)) + (255,))
    return im


def font(n):
    return ImageFont.truetype(FONT, n)


# ------------------------------------------------------------------ dormitorio
def dormitorio(ruina=0.0, seed=3):
    """Dormitorio de noche. ruina 0..1 añade grietas, enredaderas y humedad."""
    im = grad((52, 48, 110), (78, 66, 140))
    d = ImageDraw.Draw(im)
    # suelo de madera
    d.polygon([(0, 820), (W, 820), (W, H), (0, H)], fill=(120, 78, 50, 255))
    for k in range(8):
        y = 840 + k * 34
        d.line((0, y, W, y), fill=(95, 60, 38, 255), width=4)
    d.line((0, 820, W, 820), fill=INK, width=8)
    # ventana con luna
    _o(d, (150, 170, 560, 560), (20, 24, 70, 255), 10)
    sky = grad((15, 20, 60), (50, 50, 120), 380, 400)
    dd = ImageDraw.Draw(sky)
    rnd = random.Random(seed)
    for _ in range(40):
        x, y = rnd.uniform(0, 400), rnd.uniform(0, 380)
        r = rnd.uniform(1.5, 3.5)
        dd.ellipse((x - r, y - r, x + r, y + r), fill=(255, 250, 220, 255))
    dd.ellipse((250, 50, 340, 140), fill=(255, 245, 200, 255))
    dd.ellipse((280, 40, 360, 125), fill=(20, 26, 68, 255))
    im.alpha_composite(sky, (155, 175))
    d.line((355, 170, 355, 560), fill=INK, width=10)
    d.line((150, 365, 560, 365), fill=INK, width=10)
    _o(d, (120, 150, 590, 180), (160, 110, 70, 255), 7)
    # cortina
    for sx in (110, 560):
        d.polygon([(sx, 150), (sx + 60, 150), (sx + 40, 600), (sx - 10, 610)], fill=(200, 70, 90, 255), outline=INK, width=6)
    # póster de cohete
    _o(d, (760, 200, 1010, 520), (250, 220, 120, 255), 8)
    d.polygon([(885, 250), (930, 360), (840, 360)], fill=(230, 70, 60, 255), outline=INK, width=6)
    _o(d, (850, 340, 920, 450), (240, 240, 245, 255), 6)
    d.polygon([(860, 450), (910, 450), (885, 500)], fill=(255, 160, 40, 255))
    # mesilla
    _o(d, (1560, 640, 1760, 830), (150, 100, 65, 255), 8)
    d.line((1560, 730, 1760, 730), fill=INK, width=6)
    _o(d, (1640, 670, 1680, 690), (90, 60, 40, 255), 4, "ellipse")
    # cama (cabecero, colchón); la manta va en la capa delantera
    _o(d, (700, 520, 760, 840), (160, 105, 65, 255), 8)
    _o(d, (700, 640, 1540, 760), (245, 245, 250, 255), 8, "rounded_rectangle", radius=20)
    _o(d, (700, 740, 1540, 840), (160, 105, 65, 255), 8)
    _o(d, (740, 590, 930, 680), (255, 255, 255, 255), 7, "rounded_rectangle", radius=40)
    manta = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dm = ImageDraw.Draw(manta)
    dm.rounded_rectangle((880, 640, 1560, 790), 40, fill=(70, 130, 220, 255), outline=INK, width=8)
    for k in range(5):
        x = 960 + k * 120
        dm.line((x, 650, x - 30, 785), fill=(90, 160, 240, 255), width=14)
    if ruina > 0:
        _ruina(im, ruina, seed)
        _ruina(manta, ruina * 0.6, seed + 1, solo_polvo=True)
    return im, manta


def _ruina(im, q, seed, solo_polvo=False):
    d = ImageDraw.Draw(im)
    rnd = random.Random(seed)
    if not solo_polvo:
        # grietas
        for _ in range(int(9 * q)):
            x, y = rnd.uniform(0, W), rnd.uniform(40, 760)
            pts = [(x, y)]
            for _ in range(6):
                x += rnd.uniform(-40, 40)
                y += rnd.uniform(15, 45)
                pts.append((x, y))
            d.line(pts, fill=INK, width=5)
        # enredaderas
        for k in range(int(7 * q)):
            x = rnd.uniform(0, W)
            y = 0
            pts = []
            L = rnd.uniform(250, 700) * q
            while y < L:
                pts.append((x + 25 * math.sin(y / 40 + k), y))
                y += 15
            if len(pts) > 1:
                d.line(pts, fill=(40, 120, 50, 255), width=10)
                for j, (px, py) in enumerate(pts[::4]):
                    s = 1 if j % 2 else -1
                    d.ellipse((min(px + s * 4, px + s * 30), py - 10, max(px + s * 4, px + s * 30), py + 8), fill=(70, 170, 70, 255), outline=INK, width=3)
    # manchas de humedad / polvo
    over = Image.new("RGBA", im.size, (0, 0, 0, 0))
    do = ImageDraw.Draw(over)
    for _ in range(int(25 * q)):
        x, y = rnd.uniform(0, W), rnd.uniform(0, H)
        r = rnd.uniform(30, 120)
        do.ellipse((x - r, y - r * 0.7, x + r, y + r * 0.7), fill=(90, 80, 50, int(60 * q)))
    im.alpha_composite(over.filter(ImageFilter.GaussianBlur(12)))


def despertador(t, rapido=0.0, roto=False):
    """Despertador (sprite 160×170). rapido: vueltas por segundo de las agujas."""
    im = Image.new("RGBA", (170, 180), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    col = (150, 110, 70, 255) if roto else (230, 60, 60, 255)
    for sx in (30, 140):
        _o(d, (sx - 25, 10, sx + 25, 50), (255, 210, 60, 255) if not roto else (140, 120, 80, 255), 5, "ellipse")
    _o(d, (15, 25, 155, 165), col, 7, "ellipse")
    _o(d, (35, 45, 135, 145), (250, 250, 240, 255), 5, "ellipse")
    c = (85, 95)
    a1 = t * rapido * 2 * math.pi
    a2 = a1 / 12
    d.line((c, (c[0] + 40 * math.sin(a1), c[1] - 40 * math.cos(a1))), fill=INK, width=5)
    d.line((c, (c[0] + 26 * math.sin(a2), c[1] - 26 * math.cos(a2))), fill=INK, width=7)
    d.ellipse((c[0] - 6, c[1] - 6, c[0] + 6, c[1] + 6), fill=INK)
    if roto:
        d.line((50, 60, 80, 100, 70, 130), fill=INK, width=4)
    return im


def ruinas(seed=5):
    """La misma habitación mil años después, de día: sin techo, llena de plantas."""
    im = grad((120, 200, 255), (200, 235, 255))
    d = ImageDraw.Draw(im)
    rnd = random.Random(seed)
    for k in range(5):  # nubes
        x, y = 200 + k * 380, 90 + 40 * (k % 2)
        for j in range(4):
            d.ellipse((x + j * 50 - 60, y - 30 - 15 * (j % 2), x + j * 50 + 40, y + 40), fill=(255, 255, 255, 255))
    # restos de paredes
    d.polygon([(0, 250), (220, 300), (380, 210), (560, 330), (560, 820), (0, 820)], fill=(150, 130, 160, 255),
              outline=INK, width=8)
    d.polygon([(1300, 820), (1300, 360), (1450, 280), (1600, 380), (1760, 300), (1920, 340), (1920, 820)],
              fill=(150, 130, 160, 255), outline=INK, width=8)
    # árboles que han crecido dentro
    for x, h in ((330, 520), (1580, 600)):
        _o(d, (x - 30, 820 - h, x + 30, 820), (120, 80, 50, 255), 8)
        for j in range(6):
            a = j * math.pi / 3
            cx, cy = x + 110 * math.cos(a), 820 - h - 40 + 70 * math.sin(a)
            _o(d, (cx - 110, cy - 80, cx + 110, cy + 80), (70, 170 + 10 * j % 30, 80, 255), 7, "ellipse")
    d.polygon([(0, 820), (W, 820), (W, H), (0, H)], fill=(110, 160, 70, 255))
    d.line((0, 820, W, 820), fill=INK, width=8)
    for _ in range(120):  # hierba
        x, y = rnd.uniform(0, W), rnd.uniform(830, H)
        d.line((x, y, x + rnd.uniform(-8, 8), y - rnd.uniform(15, 35)), fill=(60, 130, 50, 255), width=5)
    # cama vieja
    _o(d, (700, 640, 1540, 760), (170, 160, 130, 255), 8, "rounded_rectangle", radius=20)
    _o(d, (700, 740, 1540, 840), (110, 90, 70, 255), 8)
    _o(d, (700, 520, 760, 840), (110, 90, 70, 255), 8)
    for k in range(9):  # flores
        x, y = rnd.uniform(60, W - 60), rnd.uniform(870, 1040)
        for j in range(5):
            a = j * 2 * math.pi / 5
            d.ellipse((x + 12 * math.cos(a) - 9, y + 12 * math.sin(a) - 9, x + 12 * math.cos(a) + 9,
                       y + 12 * math.sin(a) + 9), fill=(255, 120 + 20 * (k % 4), 160, 255), outline=INK, width=3)
        d.ellipse((x - 7, y - 7, x + 7, y + 7), fill=(255, 220, 60, 255))
    manta = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dm = ImageDraw.Draw(manta)
    dm.rounded_rectangle((880, 660, 1560, 800), 40, fill=(110, 120, 140, 255), outline=INK, width=8)
    for k in range(4):
        x = 960 + k * 150
        dm.line((x, 665, x - 30, 795), fill=(60, 130, 60, 255), width=12)
    return im, manta


# ------------------------------------------------------------------ ciudad del futuro
def ciudad(noche=False, seed=8):
    """Ciudad del año 3026: cielo degradado, torres lejanas y calle luminosa (capa estática)."""
    im = grad((20, 20, 60), (60, 40, 110)) if noche else grad((255, 150, 200), (130, 220, 255))
    d = ImageDraw.Draw(im)
    rnd = random.Random(seed)
    if noche:
        for _ in range(120):
            x, y = rnd.uniform(0, W), rnd.uniform(0, 500)
            r = rnd.uniform(1, 3)
            d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 230, 255))
        d.ellipse((1500, 90, 1640, 230), fill=(240, 240, 255, 255))
        d.ellipse((1560, 110, 1600, 150), fill=(210, 210, 230, 255))
    else:
        d.ellipse((1450, 80, 1650, 280), fill=(255, 240, 180, 255))
        d.arc((1300, 120, 1800, 240), 180, 360, fill=(255, 255, 255, 160), width=6)  # anillo planetario
    # torres lejanas
    for k in range(16):
        x = k * 130 + rnd.uniform(-20, 20)
        h = rnd.uniform(250, 560)
        w = rnd.uniform(70, 120)
        col = (70, 60, 120, 255) if not noche else (35, 30, 70, 255)
        top = 760 - h
        d.rounded_rectangle((x, top, x + w, 760), 30, fill=col)
        d.ellipse((x - 10, top - 20, x + w + 10, top + 30), fill=col)
        for j in range(int(h / 50)):
            for i in range(2):
                on = rnd.random() < (0.7 if noche else 0.4)
                c = (255, 230, 120, 255) if noche and on else (130, 230, 255, 255) if on else col
                d.rectangle((x + 15 + i * (w / 2 - 5), top + 40 + j * 45, x + 30 + i * (w / 2 - 5), top + 60 + j * 45), fill=c)
    # calle
    d.polygon([(0, 760), (W, 760), (W, H), (0, H)], fill=(60, 60, 90, 255) if not noche else (30, 30, 55, 255))
    d.line((0, 760, W, 760), fill=INK, width=8)
    for k in range(4):
        y = 800 + k * 75
        d.line((0, y, W, y), fill=(90, 240, 255, 255) if k % 2 == 0 else (255, 90, 200, 255), width=4)
    d.polygon([(0, 760), (W, 760), (W, 790), (0, 790)], fill=(200, 210, 230, 255) if not noche else (90, 90, 120, 255))
    d.line((0, 790, W, 790), fill=INK, width=6)
    return im


def islas_flotantes(t, noche=False):
    """Edificios que flotan (capa animada)."""
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for k, (x, y, w, h, c) in enumerate(((260, 260, 260, 220, (255, 200, 90)), (1000, 160, 200, 260, (130, 255, 200)),
                                         (1550, 330, 230, 180, (255, 140, 220)))):
        y += 18 * math.sin(t * 1.2 + k * 2)
        col = c + (255,) if not noche else tuple(int(v * 0.5) for v in c) + (255,)
        # roca de abajo
        d.polygon([(x - 30, y + h), (x + w + 30, y + h), (x + w * 0.6, y + h + 110), (x + w * 0.35, y + h + 140)],
                  fill=(140, 100, 80, 255), outline=INK, width=7)
        d.rounded_rectangle((x, y, x + w, y + h), 40, fill=col, outline=INK, width=8)
        d.ellipse((x + w * 0.2, y - 60, x + w * 0.8, y + 40), fill=col, outline=INK, width=8)
        for j in range(3):
            d.ellipse((x + 30 + j * (w - 60) / 2 - 18, y + h / 2 - 18, x + 30 + j * (w - 60) / 2 + 18, y + h / 2 + 18),
                      fill=(40, 60, 110, 255) if not noche else (255, 240, 150, 255), outline=INK, width=5)
        # propulsores
        for j in (0.35, 0.65):
            fx = x + w * j
            fl = 30 + 12 * math.sin(t * 20 + j * 10)
            d.polygon([(fx - 14, y + h + 120), (fx + 14, y + h + 120), (fx, y + h + 120 + fl)], fill=(120, 230, 255, 255))
    return im


def coches(t, noche=False, seed=2):
    """Coches voladores sin ruedas cruzando en dos carriles (capa animada)."""
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rnd = random.Random(seed)
    for k in range(7):
        lane = k % 2
        v = (520 + 140 * rnd.random()) * (1 if lane == 0 else -1)
        x = (rnd.uniform(0, W + 600) + v * t) % (W + 600) - 300
        y = 560 + lane * 90 + 10 * math.sin(t * 3 + k)
        c = [(255, 90, 90), (90, 200, 255), (255, 220, 70), (180, 120, 255)][k % 4]
        s = 1 if v > 0 else -1
        # estela
        d.line((x - s * 30, y + 20, x - s * 190, y + 20), fill=(255, 255, 255, 120 if not noche else 200), width=6)
        d.rounded_rectangle((x - 75, y, x + 75, y + 45), 22, fill=c + (255,), outline=INK, width=6)
        d.chord((x - 45 + s * 10, y - 35, x + 45 + s * 10, y + 25), 180, 360, fill=(180, 240, 255, 255), outline=INK, width=6)
        d.ellipse((x - 55, y + 45, x + 55, y + 60), fill=(120, 230, 255, 200))
    return im


# ------------------------------------------------------------------ laboratorio
def laboratorio(seed=4):
    im = grad((225, 240, 250), (190, 215, 235))
    d = ImageDraw.Draw(im)
    for k in range(9):  # paneles de pared
        x = k * 230
        d.rounded_rectangle((x + 10, 80, x + 210, 700), 20, outline=(170, 200, 225, 255), width=5)
    d.polygon([(0, 780), (W, 780), (W, H), (0, H)], fill=(200, 215, 230, 255))
    for k in range(13):
        d.line((k * 160, 780, k * 160 - 300 + k * 50, H), fill=(170, 190, 215, 255), width=4)
    d.line((0, 780, W, 780), fill=INK, width=8)
    # pantallas con gráficas
    rnd = random.Random(seed)
    for x0 in (80, 1500):
        _o(d, (x0, 160, x0 + 340, 420), (20, 40, 70, 255), 8, "rounded_rectangle", radius=16)
        pts = [(x0 + 20 + j * 30, 360 - rnd.uniform(0, 150)) for j in range(11)]
        d.line(pts, fill=(80, 255, 170, 255), width=5)
        for j in range(4):
            d.rectangle((x0 + 30 + j * 70, 390 - 20 * (j + 1), x0 + 70 + j * 70, 400), fill=(80, 200, 255, 255))
    # plataforma central del escáner
    _o(d, (700, 760, 1220, 830), (150, 170, 200, 255), 8, "ellipse")
    _o(d, (740, 740, 1180, 800), (210, 230, 250, 255), 8, "ellipse")
    return im


def arco_escaner(t, activo=True):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.arc((660, 120, 1260, 1240), 180, 360, fill=INK, width=60)
    d.arc((666, 126, 1254, 1234), 180, 360, fill=(120, 140, 170, 255), width=46)
    for k in range(6):
        a = math.radians(190 + k * 32)
        x, y = 960 + 300 * math.cos(a), 680 + 560 * math.sin(a)
        on = activo and (math.sin(t * 8 + k) > 0)
        d.ellipse((x - 14, y - 14, x + 14, y + 14), fill=(80, 255, 220, 255) if on else (60, 80, 100, 255), outline=INK,
                  width=4)
    return im


def brazo_robot(t, ang=0.0):
    """Brazo robótico colgando del techo (sprite)."""
    im = Image.new("RGBA", (500, 560), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    p0 = (250, 0)
    a1 = math.radians(20 + 15 * math.sin(t * 1.5) + ang)
    p1 = (p0[0] + 200 * math.sin(a1), p0[1] + 200 * math.cos(a1))
    a2 = a1 - math.radians(60 + 20 * math.sin(t * 2.1))
    p2 = (p1[0] + 180 * math.sin(a2), p1[1] + 180 * math.cos(a2))
    for a, b in ((p0, p1), (p1, p2)):
        d.line((a, b), fill=INK, width=46)
        d.line((a, b), fill=(240, 160, 60, 255), width=34)
    for c in (p0, p1):
        d.ellipse((c[0] - 30, c[1] - 30, c[0] + 30, c[1] + 30), fill=(90, 100, 120, 255), outline=INK, width=7)
    d.polygon([(p2[0] - 30, p2[1]), (p2[0] + 30, p2[1]), (p2[0] + 12, p2[1] + 60), (p2[0] - 12, p2[1] + 60)],
              fill=(90, 100, 120, 255), outline=INK, width=6)
    d.ellipse((p2[0] - 10, p2[1] + 50, p2[0] + 10, p2[1] + 70), fill=(80, 255, 220, 255))
    return im


# ------------------------------------------------------------------ mapa holográfico
def mapa(q_agua=0.0, seed=6):
    """Mesa holográfica con un mapa; q_agua 0..1 inunda la zona de «tu casa»."""
    im = grad((10, 15, 35), (25, 35, 70))
    d = ImageDraw.Draw(im)
    d.polygon([(260, 880), (1660, 880), (1820, 1080), (100, 1080)], fill=(50, 60, 90, 255), outline=INK, width=8)
    holo = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    dh = ImageDraw.Draw(holo)
    dh.rounded_rectangle((360, 110, 1560, 820), 30, fill=(20, 120, 180, 70), outline=(90, 230, 255, 255), width=6)
    for k in range(1, 12):
        dh.line((360 + k * 100, 110, 360 + k * 100, 820), fill=(90, 230, 255, 50), width=2)
    for k in range(1, 7):
        dh.line((360, 110 + k * 100, 1560, 110 + k * 100), fill=(90, 230, 255, 50), width=2)
    # costa (forma inventada, a lo península)
    rnd = random.Random(seed)
    cx, cy = 960, 470
    pts = []
    for k in range(40):
        a = k / 40 * 2 * math.pi
        r = 300 + 50 * math.sin(a * 3 + 1) + 30 * math.sin(a * 7) + rnd.uniform(-10, 10)
        pts.append((cx + r * 1.3 * math.cos(a), cy + r * 0.95 * math.sin(a)))
    dh.polygon(pts, fill=(80, 220, 140, 120), outline=(120, 255, 190, 255), width=5)
    if q_agua > 0:
        r = 40 + 220 * q_agua
        hx, hy = 1080, 520
        dh.ellipse((hx - r * 1.2, hy - r, hx + r * 1.2, hy + r), fill=(30, 90, 220, 230), outline=(120, 200, 255, 255),
                   width=5)
        for j in range(3):
            rr = r * (0.5 + 0.2 * j)
            dh.arc((hx - rr, hy - rr * 0.5, hx + rr, hy + rr * 0.5), 200, 340, fill=(160, 220, 255, 255), width=4)
    im.alpha_composite(holo.filter(ImageFilter.GaussianBlur(5)))
    im.alpha_composite(holo)
    return im


def pin(t, hundido=0.0):
    im = Image.new("RGBA", (120, 170), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    y = 10 + hundido * 80 + 6 * math.sin(t * 4)
    d.ellipse((20, y, 100, y + 80), fill=(255, 70, 70, 255), outline=INK, width=6)
    d.polygon([(30, y + 60), (90, y + 60), (60, y + 130)], fill=(255, 70, 70, 255), outline=INK, width=6)
    d.ellipse((45, y + 25, 75, y + 55), fill=(255, 255, 255, 255))
    if hundido > 0:
        a = im.getchannel("A")
        ImageDraw.Draw(a).rectangle((0, 140, 120, 170), fill=0)
        im.putalpha(a)
    return im


# ------------------------------------------------------------------ archivo antiguo
def archivo(seed=9):
    im = grad((30, 25, 40), (55, 45, 60))
    d = ImageDraw.Draw(im)
    rnd = random.Random(seed)
    for row in range(3):  # estanterías con trastos del siglo XXI
        y = 180 + row * 230
        for sx in (40, 1440):
            _o(d, (sx, y + 150, sx + 440, y + 175), (110, 80, 60, 255), 6)
            x = sx + 20
            while x < sx + 400:
                kind = rnd.choice(["tele", "movil", "caja", "cinta"])
                if kind == "tele":
                    _o(d, (x, y + 50, x + 120, y + 150), (90, 90, 100, 255), 6, "rounded_rectangle", radius=12)
                    _o(d, (x + 12, y + 62, x + 108, y + 135), (70, 110, 100, 255), 4, "rounded_rectangle", radius=8)
                    x += 135
                elif kind == "movil":
                    _o(d, (x, y + 75, x + 45, y + 150), (40, 40, 45, 255), 5, "rounded_rectangle", radius=8)
                    d.rectangle((x + 7, y + 85, x + 38, y + 138), fill=(60, 80, 110, 255))
                    x += 60
                elif kind == "caja":
                    _o(d, (x, y + 90, x + 90, y + 150), (190, 150, 100, 255), 5)
                    x += 105
                else:
                    _o(d, (x, y + 110, x + 80, y + 150), (30, 30, 35, 255), 5, "rounded_rectangle", radius=6)
                    d.ellipse((x + 12, y + 120, x + 30, y + 138), fill=(200, 200, 200, 255))
                    d.ellipse((x + 50, y + 120, x + 68, y + 138), fill=(200, 200, 200, 255))
                    x += 95
    d.polygon([(0, 860), (W, 860), (W, H), (0, H)], fill=(45, 38, 48, 255))
    d.line((0, 860, W, 860), fill=INK, width=8)
    # polvo flotando
    for _ in range(80):
        x, y = rnd.uniform(0, W), rnd.uniform(0, 860)
        d.ellipse((x - 2, y - 2, x + 2, y + 2), fill=(200, 190, 160, 120))
    return im


def pantalla_holo(t, contenido="kurio", q=1.0):
    """Pantalla holográfica grande (700×420) con el logo del canal reproduciéndose."""
    im = Image.new("RGBA", (760, 480), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    a = int(255 * q)
    d.rounded_rectangle((20, 20, 740, 440), 26, fill=(15, 60, 90, int(200 * q)), outline=(90, 230, 255, a), width=8)
    if contenido == "kurio":
        f = font(130)
        wob = 6 * math.sin(t * 3)
        d.text((380, 200 + wob), "KURIO", font=f, anchor="mm", fill=(255, 217, 59, a), stroke_width=8,
               stroke_fill=(15, 15, 20, a))
        # barra de reproducción
        d.rounded_rectangle((70, 370, 690, 392), 10, fill=(60, 90, 120, a))
        p = (t * 0.12) % 1
        d.rounded_rectangle((70, 370, 70 + 620 * p, 392), 10, fill=(255, 60, 60, a))
        d.ellipse((60 + 620 * p, 362, 90 + 620 * p, 400), fill=(255, 255, 255, a))
        d.polygon([(90, 300), (90, 350), (130, 325)], fill=(255, 255, 255, a))
    for y in range(30, 440, 8):  # líneas de escaneo
        d.line((24, y, 736, y), fill=(120, 230, 255, int(25 * q)), width=2)
    glow = im.filter(ImageFilter.GaussianBlur(10))
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    out.alpha_composite(glow)
    out.alpha_composite(im)
    return out


def comentario(texto, autor, fecha, q=1.0):
    """Tarjeta de comentario estilo YouTube (900×330)."""
    im = Image.new("RGBA", (980, 360), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((14, 20, 970, 350), 30, fill=(0, 0, 0, 110))
    d.rounded_rectangle((0, 0, 950, 330), 30, fill=(255, 255, 255, 255), outline=INK, width=8)
    d.ellipse((40, 40, 150, 150), fill=(255, 120, 60, 255), outline=INK, width=6)
    d.text((95, 98), autor[0].upper(), font=font(70), anchor="mm", fill=(255, 255, 255, 255))
    d.text((180, 52), f"@{autor}".upper(), font=font(42), fill=(30, 30, 40, 255))
    d.text((180 + d.textlength(f"@{autor}".upper(), font=font(42)) + 20, 58), fecha.upper(), font=font(32), fill=(140, 140, 150, 255))
    y = 125
    for line in texto.split("\n"):
        d.text((180, y), line.upper(), font=font(40), fill=(20, 20, 25, 255))
        y += 54
    # corazón y likes
    hx, hy = 200, 285
    d.polygon([(hx, hy + 22), (hx - 22, hy), (hx - 22, hy - 10), (hx - 11, hy - 20), (hx, hy - 10), (hx + 11, hy - 20),
               (hx + 22, hy - 10), (hx + 22, hy)], fill=(255, 60, 80, 255))
    d.text((240, 270), "1.000.000", font=font(38), fill=(90, 90, 100, 255))
    return im
