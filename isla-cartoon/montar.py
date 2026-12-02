#!/usr/bin/env python3
"""Vídeo cartoon 16:9: ¿Qué pasaría si tuvieras un IQ infinito en una isla desierta?

Ilustraciones de img/ (01-09 generadas con IA, personaje.png = hoja del personaje) + escenas
compuestas por código, rótulos animados, sacudidas, efectos y música sintetizados.
Uso: python montar.py            (vídeo completo en isla_iq_infinito_cartoon.mp4)
     python montar.py --preview  (fotogramas sueltos en build/preview/)
"""
import json
import math
import os
import random
import subprocess
import sys
import wave
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from stickrace import audio as AU  # noqa: E402

os.chdir(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS = 1920, 1080, 30
FONT = "fonts/LuckiestGuy.ttf"
YEL, RED, GRN, INK, WHITE = (255, 217, 59), (235, 64, 52), (70, 200, 90), (15, 15, 20), (255, 255, 255)
BUILD = "build"

# ----------------------------------------------------------------- tiempos de la voz
AL = json.load(open("alignment.json"))
TEXT = "".join(AL["characters"])
CST, CEN = AL["character_start_times_seconds"], AL["character_end_times_seconds"]
FR = json.load(open("frases.json"))
DUR = CEN[-1] + 1.6
STARTS = [0.0] + [FR[i][0] - 0.15 for i in range(1, len(FR))]
ENDS = STARTS[1:] + [DUR]


def wt(scene, word, nth=1):
    """Instante en que se empieza a decir `word` dentro de la frase `scene` (1-based)."""
    s, e, line = FR[scene - 1]
    i = TEXT.find(line[:20])
    while CST[i] < s - 0.01:
        i = TEXT.find(line[:20], i + 1)
    for _ in range(nth):
        i = TEXT.find(word, i + 1)
    return CST[i]


# ----------------------------------------------------------------- utilidades de dibujo
def load(name):
    return Image.open(f"img/{name}").convert("RGB")


def font(size):
    return ImageFont.truetype(FONT, size)


def text_sprite(s, size, fill=YEL, stroke=INK, sw=None, rot=-3, shadow=True):
    sw = sw or max(4, size // 9)
    f = font(size)
    l, t, r, b = f.getbbox(s, stroke_width=sw)
    pad = 30
    im = Image.new("RGBA", (r - l + pad * 2, b - t + pad * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if shadow:
        d.text((pad - l + 8, pad - t + 10), s, font=f, fill=(0, 0, 0, 150), stroke_width=sw, stroke_fill=(0, 0, 0, 150))
    d.text((pad - l, pad - t), s, font=f, fill=fill, stroke_width=sw, stroke_fill=stroke)
    return im.rotate(rot, resample=Image.BICUBIC, expand=True) if rot else im


def badge_sprite(s, size=70, bg=RED, fg=WHITE):
    f = font(size)
    l, t, r, b = f.getbbox(s)
    pw, ph = 34, 18
    im = Image.new("RGBA", (r - l + pw * 2 + 16, b - t + ph * 2 + 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((8, 12, im.width - 4, im.height - 2), 22, fill=(0, 0, 0, 140))
    d.rounded_rectangle((4, 4, im.width - 10, im.height - 12), 22, fill=bg, outline=INK, width=7)
    d.text((pw + 4 - l, ph + 2 - t), s, font=f, fill=fg)
    return im.rotate(-2, resample=Image.BICUBIC, expand=True)


def mark_sprite(kind, size=90):
    im = Image.new("RGBA", (size + 20, size + 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = 10
    if kind == "ok":
        pts = [(c + size * 0.12, c + size * 0.55), (c + size * 0.4, c + size * 0.82), (c + size * 0.9, c + size * 0.2)]
        d.line(pts, fill=INK, width=size // 4, joint="curve")
        d.line(pts, fill=GRN, width=size // 7, joint="curve")
    else:
        for a, b in (((0.18, 0.18), (0.82, 0.82)), ((0.82, 0.18), (0.18, 0.82))):
            p = [(c + size * a[0], c + size * a[1]), (c + size * b[0], c + size * b[1])]
            d.line(p, fill=INK, width=size // 4)
            d.line(p, fill=RED, width=size // 7)
    return im


def label_sprite(s, kind, size=70, strike=False):
    t = text_sprite(s, size, fill=WHITE, rot=0)
    m = mark_sprite(kind, int(size * 1.1))
    im = Image.new("RGBA", (m.width + t.width - 10, max(m.height, t.height)), (0, 0, 0, 0))
    im.alpha_composite(m, (0, (im.height - m.height) // 2 - 6))
    im.alpha_composite(t, (m.width - 10, (im.height - t.height) // 2))
    if strike:
        d = ImageDraw.Draw(im)
        y = im.height // 2 - 4
        d.line((m.width + 10, y, im.width - 30, y + 6), fill=INK, width=11)
        d.line((m.width + 10, y, im.width - 30, y + 6), fill=RED, width=6)
    return im.rotate(-2, resample=Image.BICUBIC, expand=True)


def infinity_sprite(w=420):
    h = int(w * 0.5)
    im = Image.new("RGBA", (w + 60, h + 60), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pts = []
    for k in range(361):
        a = math.radians(k)
        den = 1 + math.sin(a) ** 2
        pts.append((30 + w / 2 + (w / 2 - 30) * math.cos(a) / den, 30 + h / 2 + (w / 2 - 30) * math.sin(a) * math.cos(a) / den * 1.25))
    d.line(pts + pts[:2], fill=(0, 0, 0, 150), width=w // 6)
    d.line(pts + pts[:2], fill=INK, width=w // 7, joint="curve")
    d.line(pts + pts[:2], fill=YEL, width=w // 12, joint="curve")
    return im


def iq_sprite():
    inf = infinity_sprite(360)
    iq = text_sprite("IQ", 230, rot=0)
    im = Image.new("RGBA", (inf.width + iq.width - 20, max(inf.height, iq.height)), (0, 0, 0, 0))
    im.alpha_composite(inf, (0, (im.height - inf.height) // 2))
    im.alpha_composite(iq, (inf.width - 20, (im.height - iq.height) // 2))
    return im.rotate(-4, resample=Image.BICUBIC, expand=True)


def cutouts():
    """Recorta las tres poses de la hoja del personaje (fondo claro conectado con el borde)."""
    sheet = Image.open("img/personaje.png").convert("RGBA")
    a = np.asarray(sheet).astype(int)
    light = (a[..., :3].min(axis=2) > 222).astype(np.uint8) * 255
    m = Image.fromarray(light, "L").copy()
    for x in range(0, m.width, 40):
        for y in (0, m.height - 1):
            if m.getpixel((x, y)) == 255:
                ImageDraw.floodfill(m, (x, y), 128)
    for y in range(0, m.height, 40):
        for x in (0, m.width - 1):
            if m.getpixel((x, y)) == 255:
                ImageDraw.floodfill(m, (x, y), 128)
    alpha = Image.fromarray(np.where(np.asarray(m) == 128, 0, 255).astype(np.uint8), "L").filter(ImageFilter.MinFilter(3))
    sheet.putalpha(alpha)
    s = sheet.width / 1280
    boxes = {"front": (40, 0, 410, 720), "side": (420, 0, 660, 720), "close": (680, 0, 1280, 720)}
    out = {}
    for k, (x0, y0, x1, y1) in boxes.items():
        c = sheet.crop((int(x0 * s), int(y0 * s), int(x1 * s), int(y1 * s)))
        out[k] = c.crop(c.getbbox())
    return out


# ----------------------------------------------------------------- base con movimiento
class KB:
    """Ken Burns: zoom z0→z1 centrado en (cx, cy) (fracciones de la imagen)."""

    def __init__(self, img, z0=1.0, z1=1.12, c0=(0.5, 0.5), c1=None):
        self.src = img.resize((W, H), Image.LANCZOS) if img.size != (W, H) else img
        self.z0, self.z1, self.c0, self.c1 = z0, z1, c0, c1 or c0

    def __call__(self, u, punch=0.0):
        e = u * u * (3 - 2 * u)
        z = self.z0 + (self.z1 - self.z0) * e + punch
        cx = self.c0[0] + (self.c1[0] - self.c0[0]) * e
        cy = self.c0[1] + (self.c1[1] - self.c0[1]) * e
        w, h = W / z, H / z
        x0 = min(max(cx * W - w / 2, 0), W - w)
        y0 = min(max(cy * H - h / 2, 0), H - h)
        return self.src.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + w, y0 + h))


# ----------------------------------------------------------------- escenas especiales
def wave_layer(p, crest_x, rng_seed=3):
    """Ola cartoon que entra desde la izquierda; crest_x = posición del frente (px)."""
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    top = []
    for x in range(-40, int(crest_x) + 41, 20):
        k = (crest_x - x) / 300
        y = 300 + 120 * math.exp(-max(k, 0) * 1.2) * -1 + 35 * math.sin(x / 70 + p * 9)
        top.append((x, y))
    top.append((crest_x + 60, 520))
    top.append((crest_x - 30, H + 20))
    poly = top + [(-40, H + 20)]
    d.polygon(poly, fill=(52, 160, 235, 255))
    d.line(top, fill=INK, width=12, joint="curve")
    band = [(x, y + 70) for x, y in top[:-2]]
    d.line(band, fill=(120, 205, 255, 255), width=30)
    rnd = random.Random(rng_seed)
    for x, y in top[:-2:2]:
        r = rnd.randint(18, 34)
        d.ellipse((x - r, y - r - 5, x + r, y + r - 5), fill=WHITE, outline=INK, width=6)
    return im


def scene_wave():
    base = load("09.png").resize((W, H), Image.LANCZOS)
    smeared = base.copy()
    sand = base.crop((0, int(H * 0.45), W, H)).filter(ImageFilter.GaussianBlur(9))
    sand = ImageEnhance.Color(sand).enhance(0.8)
    smeared.paste(sand, (0, int(H * 0.45)))
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).rectangle((0, int(H * 0.45), W, H), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(25))
    smeared = Image.composite(smeared, base, mask)
    kb0, kb1 = KB(base, 1.05, 1.0), KB(smeared, 1.0, 1.06)
    t_ola = wt(10, "ola")

    def f(t, u):
        tw = t - (t_ola - STARTS[9])
        if tw < 0:
            return kb0(u * 0.3).convert("RGBA")
        if tw < 1.3:  # entra la ola y cubre
            fr = kb0(0.3).convert("RGBA")
            fr.alpha_composite(wave_layer(tw, -100 + (W + 500) * (tw / 1.3) ** 0.8))
            return fr
        if tw < 2.1:  # se retira y deja la arena borrada
            q = (tw - 1.3) / 0.8
            fr = kb1(0).convert("RGBA")
            lay = wave_layer(tw, W + 300)
            lay = lay.transform((W, H), Image.AFFINE, (1, 0, 0, 0, 1, -q * 700), resample=Image.BILINEAR)
            lay.putalpha(lay.getchannel("A").point(lambda v: int(v * (1 - q))))
            fr.alpha_composite(lay)
            return fr
        return kb1(min(1, (tw - 2.1) / 6)).convert("RGBA")
    return f


def scene_night():
    src = np.asarray(load("02.png").resize((W, H), Image.LANCZOS)).astype(float) / 255
    r, g, b = src[..., 0], src[..., 1], src[..., 2]
    glow = ((b - r > 0.25) & (g > 0.65)).astype(float)  # líneas cian del mapa
    glow = np.asarray(Image.fromarray((glow * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))) / 255.0
    night = src * np.array([0.28, 0.33, 0.62])
    night = night * (1 - glow[..., None]) + src * np.array([0.6, 1.05, 1.15]) * glow[..., None]
    sky = (b > 0.75) & (r < 0.55)
    img = Image.fromarray((np.clip(night, 0, 1) * 255).astype(np.uint8))
    rnd = random.Random(11)
    ys, xs = np.nonzero(sky[::8, ::8])
    pick = rnd.sample(range(len(xs)), min(150, len(xs)))
    stars = [(xs[i] * 8, ys[i] * 8, rnd.uniform(2, 6), rnd.uniform(0, 6)) for i in pick]
    kb = KB(img, 1.0, 1.1, (0.55, 0.45))
    t_sock = wt(12, "calcetines") - STARTS[11]

    def f(t, u):
        fr = kb(u).convert("RGBA")
        d = ImageDraw.Draw(fr)
        for x, y, s, ph in stars:
            k = s * (0.6 + 0.5 * math.sin(t * 3 + ph))
            d.ellipse((x - k, y - k, x + k, y + k), fill=(255, 245, 200, 230))
        if t > t_sock - 0.5:
            q = t - t_sock + 0.5
            sx, sy = 1500 - q * 60, 180 + 25 * math.sin(q * 2)
            sock = sock_sprite().rotate(20 * math.sin(q * 1.5) + q * 25, resample=Image.BICUBIC, expand=True)
            fr.alpha_composite(sock, (int(sx), int(sy)))
        return fr
    return f


_SOCK = None


def sock_sprite():
    global _SOCK
    if _SOCK is None:
        im = Image.new("RGBA", (190, 200), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        leg = [(55, 10), (115, 10), (115, 110), (165, 140), (160, 185), (95, 185), (55, 150)]
        d.polygon(leg, fill=(245, 245, 245), outline=INK, width=8)
        d.rectangle((55, 10, 115, 40), fill=RED, outline=INK, width=7)
        d.line((55, 75, 115, 75), fill=RED, width=10)
        _SOCK = im
    return _SOCK


def scene_bored():
    base = load("05.png").resize((W, H), Image.LANCZOS)
    grey = ImageEnhance.Brightness(ImageEnhance.Color(base).enhance(0.12)).enhance(0.8)
    kb, kg = KB(base, 1.05, 1.3, (0.42, 0.4)), KB(grey, 1.05, 1.3, (0.42, 0.4))

    def f(t, u):
        q = min(1, t / 2.5)
        return Image.blend(kb(u), kg(u), q).convert("RGBA")
    return f


def scene_head(cut):
    head_src = cut["side"]
    hh = int(head_src.height * 0.36)
    head = head_src.crop((0, 0, head_src.width, hh))
    head = head.crop(head.getbbox())
    scale = 860 / head.height
    head = head.resize((int(head.width * scale), 860), Image.LANCZOS)
    a = np.asarray(head).astype(int)
    alpha = a[..., 3] > 128
    # dentro de la cabeza: una isla diminuta al atardecer
    inner = Image.new("RGBA", head.size)
    di = ImageDraw.Draw(inner)
    for y in range(head.height):
        q = y / head.height
        col = (int(40 + 120 * q), int(40 + 60 * q), int(110 + 40 * q)) if q < 0.62 else (25, 60, 120)
        di.line((0, y, head.width, y), fill=col + (255,))
    cx, wy = head.width * 0.52, head.height * 0.62
    di.ellipse((cx - 150, wy - 40, cx + 150, wy + 40), fill=(240, 205, 130), outline=INK, width=6)
    di.line((cx + 10, wy - 10, cx + 40, wy - 200), fill=(130, 85, 45), width=16)
    for ang in (-150, -110, -60, -20, 20):
        ax = cx + 40 + 120 * math.cos(math.radians(ang))
        ay = wy - 200 + 70 * math.sin(math.radians(ang)) + 30
        di.line((cx + 40, wy - 200, ax, ay), fill=(60, 170, 80), width=26)
    tiny = cut["front"]
    tiny = tiny.resize((int(tiny.width * 120 / tiny.height), 120), Image.LANCZOS)
    inner.alpha_composite(tiny, (int(cx - 90), int(wy - 125)))
    full = Image.fromarray((alpha * 255).astype(np.uint8))
    pad = 30
    big = Image.new("L", (head.width + pad * 2, head.height + pad * 2), 0)
    big.paste(full, (pad, pad))
    outline = big.filter(ImageFilter.MaxFilter(15))
    composed = Image.new("RGBA", big.size, (0, 0, 0, 0))
    composed.paste(Image.new("RGBA", big.size, INK + (255,)), (0, 0), outline)
    inner_big = Image.new("RGBA", big.size, (0, 0, 0, 0))
    inner_big.paste(inner, (pad, pad))
    composed.paste(inner_big, (0, 0), big.filter(ImageFilter.MinFilter(5)))
    # fondo: océano oscuro
    bg = Image.new("RGB", (W, H))
    db = ImageDraw.Draw(bg)
    for y in range(H):
        q = y / H
        db.line((0, y, W, y), fill=(int(12 + 20 * q), int(16 + 30 * q), int(40 + 50 * q)))
    rnd = random.Random(4)
    stars = [(rnd.uniform(0, W), rnd.uniform(0, H * 0.55), rnd.uniform(1.5, 4), rnd.uniform(0, 6)) for _ in range(90)]

    def f(t, u):
        fr = bg.copy().convert("RGBA")
        d = ImageDraw.Draw(fr)
        for x, y, s, ph in stars:
            k = s * (0.6 + 0.4 * math.sin(t * 2 + ph))
            d.ellipse((x - k, y - k, x + k, y + k), fill=(220, 225, 255, 200))
        for k in range(5):
            y = 860 + k * 45
            pts = [(x, y + 10 * math.sin(x / 90 + t * 1.5 + k)) for x in range(0, W + 40, 40)]
            d.line(pts, fill=(70, 110, 170, 120), width=4)
        z = 0.92 + 0.1 * u
        hd = composed.resize((int(composed.width * z), int(composed.height * z)), Image.BILINEAR)
        fr.alpha_composite(hd, (int(W / 2 - hd.width / 2), int(H * 0.52 - hd.height / 2 + 8 * math.sin(t))))
        return fr
    return f


def scene_machine():
    base = load("07.png").resize((W, H), Image.LANCZOS)
    kb = KB(base, 1.0, 1.12, (0.5, 0.5), (0.6, 0.55))
    t_press = wt(15, "botón") + 0.35 - STARTS[14]

    def button(pressed):
        im = Image.new("RGBA", (300, 230), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.rounded_rectangle((20, 140, 280, 220), 20, fill=(90, 90, 100), outline=INK, width=8)
        top = 95 if pressed else 40
        d.rectangle((70, top + 50, 230, 160), fill=(170, 30, 30), outline=None)
        d.ellipse((70, top + 10, 230, top + 100), fill=(170, 30, 30), outline=INK, width=8)
        d.ellipse((70, top, 230, top + 85), fill=RED, outline=INK, width=8)
        d.ellipse((105, top + 15, 160, top + 40), fill=(255, 140, 130))
        return im
    up, down = button(False), button(True)

    def f(t, u):
        fr = kb(u).convert("RGBA")
        pressed = t >= t_press
        fr.alpha_composite(down if pressed else up, (1520, 760))
        if pressed:
            q = t - t_press
            if q < 1.2:
                fl = Image.new("RGBA", (W, H), (255, 255, 255, int(255 * max(0, 1 - q / 1.2) ** 0.7)))
                fr.alpha_composite(fl)
        return fr
    return f


def scene_wake():
    base = load("01.png").resize((W, H), Image.LANCZOS)
    warm = Image.blend(base, Image.new("RGB", (W, H), (255, 170, 90)), 0.12)
    return lambda t, u: KB(warm, 1.15, 1.0, (0.35, 0.4))(u).convert("RGBA")


def scene_cta(cut):
    base = load("01.png").resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(10))
    base = ImageEnhance.Brightness(base).enhance(0.75)
    char = cut["front"]
    char = char.resize((int(char.width * 940 / char.height), 940), Image.LANCZOS)

    def f(t, u):
        fr = KB(base, 1.0, 1.05)(u).convert("RGBA")
        x = int(1250 + 600 * max(0, 1 - t / 0.5) ** 2)
        fr.alpha_composite(char, (x, H - char.height + 40))
        return fr
    return f


def scene_monkeys():
    base = load("06.png").resize((W, H), Image.LANCZOS)
    base = ImageEnhance.Brightness(base.filter(ImageFilter.GaussianBlur(6))).enhance(0.7)
    board = Image.new("RGBA", (900, 760), (0, 0, 0, 0))
    d = ImageDraw.Draw(board)
    d.rounded_rectangle((20, 40, 880, 750), 40, fill=(0, 0, 0, 120))
    d.rounded_rectangle((10, 25, 870, 735), 40, fill=(178, 128, 76), outline=INK, width=10)
    d.rounded_rectangle((50, 80, 830, 700), 18, fill=(250, 244, 225), outline=INK, width=8)
    d.rounded_rectangle((330, 0, 550, 70), 16, fill=(160, 160, 170), outline=INK, width=8)
    tt = text_sprite("MONOS S.A.", 92, fill=(60, 40, 25), stroke=(250, 244, 225), sw=2, rot=0, shadow=False)
    board.alpha_composite(tt, ((900 - tt.width) // 2, 95))
    kb = KB(base, 1.0, 1.06)
    return lambda t, u: kb(u).convert("RGBA"), board


# ----------------------------------------------------------------- guion visual
def build_scenes():
    cut = cutouts()
    S = []

    def sc(n, base, pops=(), shakes=(), day=None):
        S.append(dict(n=n, t0=STARTS[n - 1], t1=ENDS[n - 1], base=base, pops=list(pops), shakes=list(shakes), day=day))

    def at(n, word, nth=1, d=0.0):
        return wt(n, word, nth) + d

    L = lambda s, k="ok", strike=False: label_sprite(s, k, 72, strike)  # noqa: E731
    sc(1, KB(load("01.png"), 1.0, 1.12, (0.4, 0.45)), pops=[
        (at(1, "Sin"), at(1, "Pero"), L("SIN COMIDA", "no"), (1260, 330)),
        (at(1, "sin móvil"), at(1, "Pero"), L("SIN MÓVIL", "no"), (1260, 450)),
        (at(1, "sin nadie"), at(1, "Pero"), L("SIN NADIE", "no"), (1260, 570)),
        (at(1, "infinito"), None, iq_sprite(), (980, 360))], shakes=[at(1, "infinito")])
    sc(2, KB(load("02.png"), 1.12, 1.0, (0.45, 0.5)), pops=[
        (at(2, "latitud"), None, L("LATITUD"), (1150, 560)),
        (at(2, "longitud"), None, L("LONGITUD"), (1150, 680)),
        (at(2, "hora"), None, L("HORA EXACTA"), (1150, 800))])
    sc(3, KB(load("03.png"), 1.0, 1.15, (0.55, 0.45)), pops=[
        (at(3, "velocidad"), at(3, "y lo"), L("VELOCIDAD"), (80, 520)),
        (at(3, "trayectoria"), at(3, "y lo"), L("TRAYECTORIA"), (80, 640)),
        (at(3, "estado"), at(3, "y lo"), L("ESTADO DE ÁNIMO"), (80, 760)),
        (at(3, "atrapas"), None, text_sprite("¡ZAS!", 200), (1180, 560))], shakes=[at(3, "atrapas")])
    sc(4, KB(load("04.png"), 1.12, 1.0, (0.4, 0.5)), pops=[
        (at(4, "grifo", d=-0.3), None, text_sprite("MÁS QUE UN GRIFO", 110), (820, 80))])
    sc(5, KB(load("05.png"), 1.0, 1.12, (0.6, 0.55)), pops=[
        (at(5, "aficionado"), at(5, "Fundes"), L("FROTAR PALITOS", "no", True), (980, 120)),
        (at(5, "dos segundos"), None, text_sprite("2 SEGUNDOS", 150), (980, 110))],
        shakes=[at(5, "dos segundos")])
    sc(6, KB(load("06.png"), 1.12, 1.0, (0.45, 0.55)), pops=[
        (at(6, "ventilación"), None, L("VENTILACIÓN"), (60, 120)),
        (at(6, "persianas"), None, L("PERSIANAS"), (60, 240)),
        (at(6, "wifi"), None, L("WIFI"), (60, 360)),
        (at(6, "todavía"), None, L("WIFI", "no", True), (60, 360))], day="DÍA 1")
    sc(7, KB(load("07.png"), 1.0, 1.12, (0.45, 0.5)), pops=[
        (at(7, "batería"), None, text_sprite("BATERÍA DE COCOS", 100), (1100, 60)),
        (at(7, "radio"), None, text_sprite("+ RADIO", 130, fill=WHITE), (1350, 250))], day="DÍA 2")
    sc(8, KB(load("08.png"), 1.12, 1.0, (0.55, 0.5)), pops=[
        (at(8, "atascos"), None, L("ATASCOS", "no", True), (1180, 120)),
        (at(8, "facturas"), None, L("FACTURAS", "no", True), (1180, 240)),
        (at(8, "reuniones"), None, L("REUNIONES", "no", True), (1180, 360))])
    sc(9, KB(load("09.png"), 1.0, 1.1, (0.5, 0.5)), pops=[
        (at(9, "millón"), None, text_sprite("$1.000.000 C/U", 130), (520, 70))], day="DÍA 3")
    sc(10, scene_wave(), pops=[
        (at(10, "Millones"), at(10, "Te da"), text_sprite("-$$$$$$$", 190, fill=RED), (600, 110)),
        (at(10, "diez"), None, text_sprite("10 MINUTOS", 150), (620, 90))], shakes=[at(10, "ola", d=0.6)])
    base11, board = scene_monkeys()
    sc(11, base11, pops=[
        (STARTS[10] + 0.3, None, board, (510, 170)),
        (at(11, "turnos"), None, label_sprite("TURNOS", "ok", 68), (600, 400)),
        (at(11, "uniformes"), None, label_sprite("UNIFORMES", "ok", 68), (600, 530)),
        (at(11, "pensiones", d=-0.3), None, label_sprite("PENSIONES", "ok", 68), (600, 660))], day="DÍA 5")
    sc(12, scene_night(), pops=[
        (at(12, "todo"), at(12, "Cada"), text_sprite("LO ENTIENDES TODO", 120), (560, 760))], day="DÍA 7")
    sc(13, scene_bored(), pops=[
        (at(13, "sorprende"), None, text_sprite("NADA TE SORPRENDE", 110, fill=(210, 210, 210)), (900, 60))])
    sc(14, scene_head(cut), pops=[
        (at(14, "cabeza", d=-0.4), None, text_sprite("ERA TU CABEZA", 120), (1060, 820))])
    sc(15, scene_machine(), pops=[
        (at(15, "máquina"), at(15, "botón", d=0.35), text_sprite("MÁQUINA DE OLVIDAR", 100), (1100, 60))],
        shakes=[at(15, "botón", d=0.35)])
    sc(16, scene_wake(), pops=[
        (at(16, "curiosidad", d=-0.2), None, text_sprite("CURIOSIDAD: ON", 130), (900, 760))])
    sc(17, scene_cta(cut), pops=[
        (STARTS[16] + 0.2, None, iq_sprite(), (120, 120)),
        (at(17, "Te leo"), None, text_sprite("¿Y TÚ QUÉ HARÍAS?", 110, fill=WHITE), (90, 600)),
        (at(17, "comentarios", d=-0.2), None, text_sprite("¡COMENTA!", 110), (240, 780))])
    return S


# ----------------------------------------------------------------- render de fotogramas
def ease_pop(q):
    if q < 0:
        return 0
    if q < 0.18:
        return 1.2 * q / 0.18
    if q < 0.3:
        return 1.2 - 0.2 * (q - 0.18) / 0.12
    return 1.0


def render_frame(scn, t, all_scenes):
    lt = t - scn["t0"]
    dur = scn["t1"] - scn["t0"]
    u = min(1, max(0, lt / dur))
    base = scn["base"]
    fr = base(lt, u) if not isinstance(base, KB) else base(u).convert("RGBA")
    # sacudidas
    off = (0, 0)
    for ts in scn["shakes"]:
        q = t - ts
        if 0 <= q < 0.45:
            a = 22 * (1 - q / 0.45)
            off = (int(a * math.sin(q * 90)), int(a * math.cos(q * 77)))
    # rótulos
    for t_on, t_off, spr, (x, y) in scn["pops"]:
        if t < t_on or (t_off is not None and t >= t_off):
            continue
        s = ease_pop(t - t_on)
        if t_off is not None and t_off - t < 0.15:
            s *= max(0.01, (t_off - t) / 0.15)
        if s <= 0.02:
            continue
        sp = spr if abs(s - 1) < 1e-3 else spr.resize((max(1, int(spr.width * s)), max(1, int(spr.height * s))), Image.BILINEAR)
        x, y = min(max(x, 20), W - spr.width - 20), min(max(y, 10), H - spr.height - 10)
        cx, cy = x + spr.width // 2, y + spr.height // 2
        fr.alpha_composite(sp, (max(0, min(W - 1, cx - sp.width // 2)), max(0, min(H - 1, cy - sp.height // 2))))
    if scn["day"]:
        b = BADGES[scn["day"]]
        s = ease_pop(lt - 0.05)
        if s > 0.02:
            sp = b.resize((int(b.width * s), int(b.height * s)), Image.BILINEAR)
            fr.alpha_composite(sp, (60 + (b.width - sp.width) // 2, 50 + (b.height - sp.height) // 2))
    fr = fr.convert("RGB")
    if off != (0, 0):
        fr = fr.transform((W, H), Image.AFFINE, (1.03, 0, -W * 0.015 + off[0], 0, 1.03, -H * 0.015 + off[1]),
                          resample=Image.BILINEAR)
    # entrada de escena: pequeño destello blanco tras el corte
    if lt < 0.12 and scn["n"] > 1:
        fr = Image.blend(fr, Image.new("RGB", (W, H), WHITE), 0.35 * (1 - lt / 0.12))
    return fr


BADGES = {}
SCENES = None


def init():
    global SCENES
    SCENES = build_scenes()
    for s in SCENES:
        if s["day"]:
            BADGES[s["day"]] = badge_sprite(s["day"])


def render_scene(i):
    if SCENES is None:
        init()
    scn = SCENES[i]
    out = f"{BUILD}/esc{i + 1:02d}.mp4"
    f0, f1 = round(scn["t0"] * FPS), round(scn["t1"] * FPS)
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                          "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium",
                          "-crf", "18", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    for f in range(f0, f1):
        p.stdin.write(render_frame(scn, f / FPS, SCENES).tobytes())
    p.stdin.close()
    p.wait()
    return out


# ----------------------------------------------------------------- audio
def build_audio(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", "voz.mp3", "-f", "s16le", "-ac", "1", "-ar",
                          str(AU.SR), "-"], capture_output=True, check=True).stdout
    vo = np.frombuffer(raw, np.int16).astype(float) / 32768
    n = int(DUR * AU.SR)
    vo = np.pad(vo, (0, max(0, n - len(vo))))[:n]
    vo *= 0.92 / (np.max(np.abs(vo)) or 1)
    mus = AU.music(DUR, bpm=104) * 0.32
    t = np.arange(n) / AU.SR
    sad0, sad1 = STARTS[12], STARTS[15]  # tramo melancólico: casi sin música
    mus *= 1 - 0.8 * np.clip((t - sad0) / 1.0, 0, 1) * np.clip((sad1 - t) / 0.5, 0, 1)
    k = int(0.25 * AU.SR)
    c = np.cumsum(np.concatenate([np.zeros(k), (np.abs(vo) > 0.02).astype(float), np.zeros(k)]))
    env = np.clip((c[2 * k:] - c[:-2 * k])[:n] / (2 * k) * 4, 0, 1)
    mus *= 1 - 0.55 * env
    fx = np.zeros(n)

    def add(at, name, g):
        s = AU.SFX[name]()
        i = int(at * AU.SR)
        if 0 <= i < n:
            j = min(n, i + len(s))
            fx[i:j] += s[: j - i] * g
    for s in SCENES:
        if s["n"] > 1:
            add(s["t0"], "whoosh", 0.45)
        for t_on, _, _, _ in s["pops"]:
            add(t_on, "pop", 0.55)
        for ts in s["shakes"]:
            add(ts, "thud", 0.7)
        if s["day"]:
            add(s["t0"] + 0.05, "boing", 0.35)
    add(wt(10, "ola"), "crash", 0.8)
    add(wt(10, "ola") + 0.2, "whoosh", 0.9)
    add(wt(15, "botón") + 0.35, "powerdown", 0.8)
    add(STARTS[15] + 0.3, "chime", 0.7)
    add(wt(1, "infinito"), "powerup", 0.6)
    mix = np.tanh((vo + mus + fx * (1 - 0.3 * env)) * 1.05) * 0.95
    fade = int(1.0 * AU.SR)
    mix[-fade:] *= np.linspace(1, 0, fade)
    pcm = (mix * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(AU.SR)
        w.writeframes(np.repeat(pcm[:, None], 2, axis=1).tobytes())


def main():
    os.makedirs(BUILD, exist_ok=True)
    init()
    if "--preview" in sys.argv:
        os.makedirs(f"{BUILD}/preview", exist_ok=True)
        for s in SCENES:
            for q in (0.35, 0.85):
                t = s["t0"] + (s["t1"] - s["t0"]) * q
                render_frame(s, t, SCENES).resize((640, 360)).save(f"{BUILD}/preview/{s['n']:02d}_{q}.png")
        return
    with Pool(min(8, os.cpu_count() or 4)) as pool:
        segs = pool.map(render_scene, range(len(SCENES)))
    with open(f"{BUILD}/lista.txt", "w") as f:
        f.writelines(f"file '{os.path.basename(s)}'\n" for s in segs)
    build_audio(f"{BUILD}/audio.wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", f"{BUILD}/lista.txt",
                    "-i", f"{BUILD}/audio.wav", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest",
                    "-movflags", "+faststart", "isla_iq_infinito_cartoon.mp4"], check=True)
    print("OK isla_iq_infinito_cartoon.mp4", round(DUR, 1), "s")


if __name__ == "__main__":
    main()
