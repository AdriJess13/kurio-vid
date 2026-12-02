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

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from stickrace import audio as AU  # noqa: E402

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dibujos as D  # noqa: E402
import marioneta as M  # noqa: E402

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

    def box(self, u):
        e = u * u * (3 - 2 * u)
        z = self.z0 + (self.z1 - self.z0) * e
        cx = self.c0[0] + (self.c1[0] - self.c0[0]) * e
        cy = self.c0[1] + (self.c1[1] - self.c0[1]) * e
        w, h = W / z, H / z
        return min(max(cx * W - w / 2, 0), W - w), min(max(cy * H - h / 2, 0), H - h), w, h

    def __call__(self, u, punch=0.0):
        e = u * u * (3 - 2 * u)
        z = self.z0 + (self.z1 - self.z0) * e + punch
        cx = self.c0[0] + (self.c1[0] - self.c0[0]) * e
        cy = self.c0[1] + (self.c1[1] - self.c0[1]) * e
        w, h = W / z, H / z
        x0 = min(max(cx * W - w / 2, 0), W - w)
        y0 = min(max(cy * H - h / 2, 0), H - h)
        return self.src.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + w, y0 + h))


# ----------------------------------------------------------------- marioneta en escena
def comp(fr, im, x, y):
    """alpha_composite que admite coordenadas negativas o fuera del cuadro."""
    x, y = int(x), int(y)
    x0, y0 = max(0, -x), max(0, -y)
    x1, y1 = min(im.width, fr.width - x), min(im.height, fr.height - y)
    if x1 > x0 and y1 > y0:
        fr.alpha_composite(im.crop((x0, y0, x1, y1)), (x + x0, y + y0))


LEGS = ("lL1", "lL2", "lR1", "lR2", "legk")


def sent(name, **kw):
    """Pose `name` pero sentado."""
    p = M.pose(name, **kw)
    for k in LEGS:
        p[k] = M.POSES["sentado"][k]
    p["y"] = p.get("y", 0)
    return p


def relax(name="idle", **kw):
    p = M.pose(name, **kw)
    p.update(lL1=-4, lL2=0, lR1=12, lR2=-22, legk=1.0)
    return p


class Pj:
    """Marioneta colocada en una ilustración: cadera en (x, y) px de la ilustración a W×H, s px/unidad."""

    def __init__(self, n, hip, s, keys, flip=False, rot=0.0, clip=None, tint=None, mod=None, extra=None, seed=1):
        self.n, self.hip, self.s = n, hip, s
        self.tl = M.Timeline([(self.cue(c), p) for c, p in keys])
        self.flip, self.rot, self.clip, self.tint, self.mod, self.extra, self.seed = flip, rot, clip, tint, mod, extra, seed
        self.bounces = []

    def cue(self, c):
        if c is None:
            return 0.0
        if isinstance(c, (int, float)):
            return float(c)
        w, dd = (c, 0.0) if isinstance(c, str) else c
        return wt(self.n, w) - STARTS[self.n - 1] - 0.12 + dd

    def render(self, fr, t, box, bounces=()):
        bx, by, bw, bh = box
        k = W / bw
        p = dict(self.tl.at(t))
        if self.mod:
            p = self.mod(t, p)
        jump = 0.0
        for tb in list(bounces) + self.bounces:
            q = t - tb
            if 0 <= q < 0.34:
                jump = max(jump, 9 * math.sin(math.pi * q / 0.34))
                p["squash"] = p["squash"] - 0.06 * math.sin(math.pi * q / 0.34)
            elif 0.34 <= q < 0.8:
                p["squash"] = p["squash"] + 0.12 * math.exp(-(q - 0.34) * 9) * math.cos((q - 0.34) * 25)
        hx, hy = self.hip
        hx += p["x"] * self.s
        hy += (p["y"] - jump) * self.s
        if self.rot:
            r = math.radians(self.rot)
            jx, jy = -math.sin(r) * jump * self.s, (1 - math.cos(r)) * jump * self.s
            hx, hy = hx + jx, hy + jy
        sx, sy = (hx - bx) * k, (hy - by) * k
        im, (ox, oy), _ = M.draw(p, t, self.s * k, self.seed, self.flip)
        if self.rot:
            im = im.rotate(self.rot, center=(ox, oy), resample=Image.BICUBIC)
        if self.tint:
            im = self.tint(im, t)
        if self.clip is not None:
            cy = (self.clip - by) * k - (sy - oy)
            if cy < im.height:
                a = im.getchannel("A")
                ImageDraw.Draw(a).rectangle((0, max(0, int(cy)), im.width, im.height), fill=0)
                im.putalpha(a)
        comp(fr, im, sx - ox, sy - oy)
        if self.extra:
            self.extra(fr, t, lambda x, y: ((x - bx) * k, (y - by) * k), k)


def tinte(col, a):
    def f(im, t):
        c = Image.new("RGBA", im.size, col + (255,))
        out = Image.blend(im, c, a)
        out.putalpha(im.getchannel("A"))
        return out
    return f


def crab_walker(n, t_in, t_catch, y=930):
    """Cangrejo que cruza la arena hasta que lo atrapas."""
    spr = {}

    def f(fr, t, to, k):
        if not (t_in <= t < t_catch):
            return
        q = (t - t_in) / max(0.1, t_catch - t_in)
        x = 1950 - 700 * q
        key = int(t * 10) % 2
        if key not in spr:
            im = Image.new("RGBA", (400, 400), (0, 0, 0, 0))
            d = ImageDraw.Draw(im)
            M.prop(d, "cangrejo", (200, 170), 9 * 2, 3, key * 0.11)
            spr[key] = im.reduce(2)
        sx, sy = to(x, y)
        sp = spr[key].resize((int(200 * k / 1.0 * 0.6), int(200 * k * 0.6)), Image.BILINEAR)
        comp(fr, sp, sx - sp.width / 2, sy - sp.height / 2)
    return f


AMPL = {"07": 0.45, "08": 0.8, "09": 1.0}  # cuánto se mueve el personaje en cada ilustración


class Shots:
    """Varios planos dentro de una ilustración. Si existe capas/NN_pj.png el personaje va en una capa
    aparte que se anima (respira, se balancea, gira en perspectiva, salta) con paralaje: efecto 2.5D."""

    def __init__(self, name, n, specs, pj=None):
        self.pj = pj
        src = (Image.open(f"capas/{name}_fondo.png").convert("RGB") if pj else load(f"{name}.png")).resize((W, H), Image.LANCZOS)
        self.t0 = STARTS[n - 1]
        self.shots = []
        for cue, z0, z1, c0, *c1 in specs:
            ts = 0.0 if cue is None else wt(n, cue) - 0.12 - self.t0
            self.shots.append((ts, KB(src, z0, z1, c0, c1[0] if c1 else None)))
        self.ends = [x[0] for x in self.shots[1:]] + [ENDS[n - 1] - self.t0]
        self.cuts = [self.t0 + x[0] for x in self.shots[1:]]
        self.bounces = []
        self.amp = AMPL.get(name, 1.0)
        self.rig = os.path.exists(f"capas/{name}_pj.png") and pj is None
        if self.rig:
            bg = cv2.cvtColor(cv2.imread(f"capas/{name}_fondo.png"), cv2.COLOR_BGR2RGB)
            self.bg = cv2.GaussianBlur(cv2.resize(bg, (W, H), interpolation=cv2.INTER_AREA), (0, 0), 1.6)
            pj = cv2.cvtColor(cv2.imread(f"capas/{name}_pj.png", cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA)
            self.pj = cv2.resize(pj, (W, H), interpolation=cv2.INTER_AREA)
            ys, xs = np.nonzero(self.pj[..., 3] > 128)
            self.bb = (xs.min(), ys.min(), xs.max(), ys.max())

    def shot(self, t):
        for (ts, kb), te in zip(reversed(self.shots), reversed(self.ends)):
            if t >= ts:
                return kb, min(1, (t - ts) / max(0.5, te - ts)), ts
        return self.shots[0][1], 0.0, 0.0

    def anim(self, t):
        """Homografía del personaje en coordenadas de la ilustración."""
        x0, y0, x1, y1 = self.bb
        A = self.amp
        px, py = (x0 + x1) / 2, y1  # pivote: los pies
        hgt = y1 - y0
        jump, sq = 0.0, 0.0
        for tb in self.bounces:
            q = t - tb
            if 0 <= q < 0.36:
                jump = max(jump, math.sin(math.pi * q / 0.36) * 0.07 * hgt)
                sq = -0.05 * math.sin(math.pi * q / 0.36)  # se estira en el aire
            elif 0.36 <= q < 0.8:
                sq = 0.09 * math.exp(-(q - 0.36) * 9) * math.cos((q - 0.36) * 25)  # aplasta al caer
        breath = 0.018 * math.sin(t * 2.6)
        sy = 1 + (breath - sq) * A
        sx = 1 + (-0.5 * breath + sq) * A
        rot = math.radians(2.2 * A * math.sin(t * 1.25) + 1.2 * A * math.sin(t * 0.55 + 1))
        turn = 0.07 * A * math.sin(t * 0.8 + 0.5)  # giro en Y (perspectiva)
        cx = (x0 + x1) / 2
        src = np.float32([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])
        hw = (x1 - x0) / 2 * (1 - abs(turn) * 0.6)
        lk, rk = 1 + turn, 1 - turn
        dst = np.float32([[cx - hw, y1 - hgt * lk], [cx + hw, y1 - hgt * rk], [cx + hw, y1], [cx - hw, y1]])
        P = cv2.getPerspectiveTransform(src, dst)
        c, s_ = math.cos(rot), math.sin(rot)
        T = np.array([[sx * c, -sy * s_, 0], [sx * s_, sy * c, 0], [0, 0, 1]])
        M = np.array([[1, 0, px], [0, 1, py - jump * A], [0, 0, 1]]) @ T @ np.array([[1, 0, -px], [0, 1, -py], [0, 0, 1]])
        return M @ P

    def __call__(self, t, u):
        kb, uu, ts = self.shot(t)
        if self.pj:
            fr = kb(uu).convert("RGBA")
            self.pj.render(fr, t, kb.box(uu), self.bounces)
            return fr
        if not self.rig:
            return kb(uu).convert("RGBA")
        bx, by, bw, bh = kb.box(uu)
        k = W / bw
        cam = np.array([[k, 0, -bx * k], [0, k, -by * k], [0, 0, 1]])
        # paralaje: el personaje (más cerca) se desplaza más que el fondo durante el plano
        lt = t - ts
        par = np.array([[1, 0, 26 * math.sin(lt * 0.9) + 40 * (uu - 0.5)],
                        [0, 1, 10 * math.sin(lt * 1.3)], [0, 0, 1]])
        bgc = cv2.warpAffine(self.bg, cam[:2], (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        fg = cv2.warpPerspective(self.pj, par @ cam @ self.anim(t), (W, H), flags=cv2.INTER_LINEAR)
        a = fg[..., 3:4].astype(np.float32) / 255
        out = (bgc.astype(np.float32) * (1 - a) + fg[..., :3].astype(np.float32) * a).astype(np.uint8)
        return Image.fromarray(out).convert("RGBA")


# ----------------------------------------------------------------- escenas especiales
def scene_wave():
    base = Image.open("capas/09_fondo.png").convert("RGB").resize((W, H), Image.LANCZOS)
    pj = PJ(10)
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
            fr = kb0(u * 0.3).convert("RGBA")
            pj.render(fr, t, kb0.box(u * 0.3))
            return fr
        if tw < 1.3:  # entra la ola y cubre
            fr = kb0(0.3).convert("RGBA")
            pj.render(fr, t, kb0.box(0.3))
            fr.alpha_composite(D.ola(-300 + (W + 700) * (tw / 1.3) ** 0.8, tw, FONT))
            return fr
        if tw < 2.1:  # se retira y deja la arena borrada
            q = (tw - 1.3) / 0.8
            fr = kb1(0).convert("RGBA")
            pj.render(fr, t, kb1.box(0))
            lay = D.ola(W + 400, tw, FONT)
            lay = lay.transform((W, H), Image.AFFINE, (1, 0, 0, 0, 1, -q * 700), resample=Image.BILINEAR)
            lay.putalpha(lay.getchannel("A").point(lambda v: int(v * (1 - q))))
            fr.alpha_composite(lay)
            return fr
        uu = min(1, (tw - 2.1) / 6)
        fr = kb1(uu).convert("RGBA")
        pj.render(fr, t, kb1.box(uu))
        return fr
    return f


def scene_night(cut):
    """Noche: cielo de galaxia dibujado, constelaciones que se trazan solas, mar y arena."""
    sky, stars, cons = D.galaxia()
    cons = [c for c in cons if not any(x < 700 and y > 300 for x, y in c)]
    fondo = sky.convert("RGBA")
    dd = ImageDraw.Draw(fondo)
    # isla lejana y mar nocturno
    dd.polygon([(1180, 712), (1330, 640), (1450, 655), (1600, 712)], fill=(20, 26, 60, 255))
    dd.rectangle((0, 712, W, H), fill=(18, 30, 75, 255))
    D.arena(fondo, 860, noche=0.85)
    pj = PJ(12)
    t_sock = wt(12, "calcetines") - STARTS[11]
    dur = ENDS[11] - STARTS[11]

    def f(t, u):
        fr = fondo.copy()
        d = ImageDraw.Draw(fr, "RGBA")
        for k in range(6):
            y = 735 + k * 22
            d.line([(x, y + 4 * math.sin(x / 70 + t * 2 + k)) for x in range(0, W + 40, 40)],
                   fill=(110, 150, 230, 90), width=3)
        D.dibuja_cielo(fr, stars, cons, t, min(1, t / (dur * 0.8)))
        pj.render(fr, t, (0, 0, W, H))
        if t > t_sock - 0.5:
            q = t - t_sock + 0.5
            sx, sy = 1500 - q * 60, 180 + 25 * math.sin(q * 2)
            sock = sock_sprite().rotate(20 * math.sin(q * 1.5) + q * 25, resample=Image.BICUBIC, expand=True)
            fr.alpha_composite(sock, (int(sx), int(sy)))
        z = 1.0 + 0.06 * u
        return fr.resize((W, H), Image.BILINEAR, box=(W * (1 - 1 / z) / 2, H * (1 - 1 / z) / 2,
                                                       W * (1 + 1 / z) / 2, H * (1 + 1 / z) / 2))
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
    base = Image.open("capas/05_fondo.png").convert("RGB").resize((W, H), Image.LANCZOS)
    pj = PJ(13)
    grey = ImageEnhance.Brightness(ImageEnhance.Color(base).enhance(0.12)).enhance(0.8)
    kb, kg = KB(base, 1.05, 1.25, (0.38, 0.42)), KB(grey, 1.05, 1.25, (0.38, 0.42))
    rnd = random.Random(13)
    objs = []
    makers = [lambda: D.libro(), lambda: D.bobina(), lambda: D.pieza(), lambda: D.libro((130, 130, 135, 255), 140)]
    for k in range(9):
        objs.append((makers[k % 4](), rnd.uniform(0, W), rnd.uniform(60, H - 200), rnd.uniform(-25, 25),
                     rnd.uniform(-30, 30), rnd.uniform(0, 6)))

    def f(t, u):
        q = min(1, t / 2.5)
        fr = Image.blend(kb(u), kg(u), q).convert("RGBA")
        pj.render(fr, t, kb.box(u))
        a = min(1, max(0, (t - 1.0) / 1.5))
        if a > 0:
            for im, x, y, vx, rot, ph in objs:
                o = im.rotate(rot + 8 * math.sin(t * 0.7 + ph), resample=Image.BICUBIC, expand=True)
                o.putalpha(o.getchannel("A").point(lambda v: int(v * a * 0.9)))
                xx = (x + vx * t) % (W + 200) - 100
                fr.alpha_composite(o, (int(xx), int(y + 18 * math.sin(t * 0.9 + ph))))
        return fr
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
    tiny, (tox, toy), _ = M.draw(M.pose("saludo"), 0.4, 1.25)
    comp(inner, tiny, cx - 40 - tox, wy - 5 - 36 * 1.25 - toy)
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
    base = Image.open("capas/07_fondo.png").convert("RGB").resize((W, H), Image.LANCZOS)
    kb = KB(base, 1.0, 1.12, (0.5, 0.5), (0.55, 0.5))
    pj = PJ(15)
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
    panel = Image.new("RGBA", (420, 120), (0, 0, 0, 0))
    ImageDraw.Draw(panel).rounded_rectangle((5, 5, 415, 115), 22, fill=(70, 70, 80, 255), outline=INK, width=8)
    luces = [(GRN, 0.0), (YEL, 1.3), (RED, 2.1), ((80, 170, 255), 0.7), (GRN, 2.8)]

    def f(t, u):
        fr = kb(u).convert("RGBA")
        pressed = t >= t_press
        vel = 2.2 if not pressed else max(0, 2.2 - (t - t_press) * 1.5)
        ang = 2.2 * min(t, t_press) + (0 if not pressed else (2.2 * (t - t_press) - 0.75 * (t - t_press) ** 2
                                                              if vel > 0 else 2.2 * 2.2 / 3))
        fr.alpha_composite(D.engranaje(120, 12, (220, 170, 60, 255), ang), (-60, 760))
        fr.alpha_composite(D.engranaje(80, 9, (190, 190, 200, 255), -ang * 1.45 + 0.2), (180, 880))
        fr.alpha_composite(D.engranaje(70, 8, (220, 120, 60, 255), ang * 1.6), (1760, 820))
        fr.alpha_composite(panel, (1460, 640))
        d = ImageDraw.Draw(fr)
        for k, (col, ph) in enumerate(luces):
            on = (math.sin(t * 7 + ph * 3) > 0) and not pressed
            x = 1505 + k * 80
            d.ellipse((x - 26, 674, x + 26, 726), fill=col if on else (50, 50, 55), outline=INK, width=6)
        bx, by, bw, bh = kb.box(u)
        kk = W / bw
        bt = down if pressed else up
        bt = bt.resize((int(bt.width * kk * 0.8), int(bt.height * kk * 0.8)), Image.BILINEAR)
        comp(fr, bt, (855 - bx) * kk, (618 - by) * kk)
        pj.render(fr, t, (bx, by, bw, bh), [0.2])
        if pressed:
            q = t - t_press
            if q < 1.2:
                fl = Image.new("RGBA", (W, H), (255, 255, 255, int(255 * max(0, 1 - q / 1.2) ** 0.7)))
                fr.alpha_composite(fl)
        return fr
    return f


def scene_wake():
    sh = Shots("01", 16, [(None, 1.3, 1.0, (.45, .4), (.5, .5))], pj=PJ(16))
    sh.bounces = [0.4, wt(16, "curiosidad") - STARTS[15]]

    def f(t, u):
        fr = sh(t, u)
        q = min(1, t / 3.0)
        e = 1 - (1 - q) ** 2
        kb, uu, _ = sh.shot(t)
        bx, by, bw, bh = kb.box(uu)
        kk = W / bw
        hx, hy = (880 - bx) * kk, (300 - by) * kk  # justo encima del pelo
        x = W + 100 - (W + 100 - hx) * e + 60 * math.sin(t * 2.3) * (1 - 0.7 * e)
        y = 150 + 120 * math.sin(t * 1.7) * (1 - 0.8 * e) + (hy - 150) * e
        fr.alpha_composite(D.mariposa(t * 14, 0.9), (int(x), int(y)))
        return fr
    return f


def scene_cta(cut):
    base = D.playa(load("03.png")).convert("RGB")
    base = ImageEnhance.Brightness(base.filter(ImageFilter.GaussianBlur(3))).enhance(0.8)
    kb = KB(base, 1.0, 1.05)
    pj = PJ(17)
    cx, cy = 1450, 560

    def f(t, u):
        fr = kb(u).convert("RGBA")
        halo = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        dh = ImageDraw.Draw(halo)
        for k in range(16):
            a = math.radians(k * 22.5 + t * 12)
            dh.polygon([(cx, cy), (cx + 1400 * math.cos(a - 0.09), cy + 1400 * math.sin(a - 0.09)),
                        (cx + 1400 * math.cos(a + 0.09), cy + 1400 * math.sin(a + 0.09))], fill=(255, 230, 120, 60))
        dh.ellipse((cx - 380, cy - 380, cx + 380, cy + 380), fill=(255, 235, 150, 90))
        fr.alpha_composite(halo.filter(ImageFilter.GaussianBlur(8)))
        pj.render(fr, t, kb.box(u), [0.05, 1.3, 2.6])
        return fr
    return f


def scene_monkeys(cut):
    """Día 5: monos obreros desfilando por la playa; tú, el jefe, con portapapeles."""
    fondo = D.playa(load("03.png"))
    pj = PJ(11)
    board = Image.new("RGBA", (760, 620), (0, 0, 0, 0))
    d = ImageDraw.Draw(board)
    d.rounded_rectangle((18, 38, 750, 610), 36, fill=(0, 0, 0, 120))
    d.rounded_rectangle((8, 25, 740, 600), 36, fill=(178, 128, 76), outline=INK, width=10)
    d.rounded_rectangle((42, 75, 706, 570), 16, fill=(250, 244, 225), outline=INK, width=8)
    d.rounded_rectangle((280, 0, 470, 62), 16, fill=(160, 160, 170), outline=INK, width=8)
    tt = text_sprite("MONOS S.A.", 84, fill=(60, 40, 25), stroke=(250, 244, 225), sw=2, rot=0, shadow=False)
    board.alpha_composite(tt, ((760 - tt.width) // 2, 88))
    kb = KB(fondo.convert("RGB"), 1.0, 1.05, (0.5, 0.6))
    filas = [(k, 0.68 + 0.05 * (k % 2)) for k in range(6)]

    def f(t, u):
        fr = kb(u).convert("RGBA")
        for k, s in filas:
            x = W + 80 + k * 230 - 380 * t
            x = max(x, 540 + k * 215)  # se paran en fila
            andando = x > 540 + k * 215 + 1
            m = D.mono(s, t * 9 + k if andando else 0.4 * math.sin(t * 3 + k), coco=k % 2 == 0)
            bob = 10 * abs(math.sin(t * 9 + k)) if andando else 0
            fr.alpha_composite(m, (int(x), int(1010 - m.height - bob)))
        pj.render(fr, t, kb.box(u))
        return fr
    return f, board


# ----------------------------------------------------------------- coreografía de la marioneta
def shake_head(t0, t1, amp=12, f=9):
    def m(t, p):
        if t0 <= t < t1:
            p = dict(p)
            p["head"] += amp * math.sin((t - t0) * f)
        return p
    return m


def chain(*mods):
    def m(t, p):
        for x in mods:
            p = x(t, p)
        return p
    return m


def jitter(t0, t1):
    """Tiembla de pánico."""
    def m(t, p):
        if t0 <= t < t1:
            p = dict(p)
            p["x"] += 0.7 * math.sin(t * 47)
            p["lean"] += 3 * math.sin(t * 31)
        return p
    return m


def scribble(t0, t1):
    """Brazo derecho escribiendo en la arena con el palo."""
    def m(t, p):
        if t0 <= t < t1:
            p = dict(p)
            p["aR1"] += 14 * math.sin(t * 11)
            p["aR2"] += 10 * math.sin(t * 11 + 1)
            p["lookx"] = 0.6 + 0.3 * math.sin(t * 11)
        return p
    return m


def wave_arm(t0, t1):
    def m(t, p):
        if t0 <= t < t1:
            p = dict(p)
            p["aR2"] += 28 * math.sin(t * 10)
        return p
    return m


def PJ(n):
    c = lambda w, d=0.0: (w, d)  # noqa: E731
    R = STARTS[n - 1]
    rel = lambda w, d=0.0: wt(n, w) - R + d  # noqa: E731
    if n in (1, 16):
        keys = [(None, sent("idle", lid=0.75, mouth="flat", head=12)),
                (c("despiertas", 0.2), sent("idle", mouth="open", open=0.6, lookx=-1, lid=-0.2)),
                ("isla", sent("idle", lookx=1, mouth="open", open=0.3)),
                ("Sin", sent("rascar")), ("sin móvil", sent("encoger")),
                ("sin nadie", sent("idle", mouth="frown", lookx=-1, lid=0.25, head=-8))]
        if n == 1:
            keys += [("Pero", sent("pensar")), ("infinito", sent("brazos_arriba", mouth="grin"))]
        else:
            keys += [("primera", sent("pensar", looky=-1)), (c("curiosidad", -0.2), sent("brazos_arriba", mouth="grin")),
                     (c("curiosidad", 1.2), sent("senalar", aR1=130, looky=-1, mouth="grin"))]
        return Pj(n, (830, 830), 9.5, keys)
    if n == 2:
        keys = [(None, M.pose("susto")), ("Tú miras", M.pose("visera", looky=-1)),
                ("latitud", M.pose("senalar", looky=-0.6)), ("longitud", M.pose("senalar", aR1=125, looky=-1)),
                ("hora", M.pose("jarras"))]
        return Pj(n, (520, 733), 8.8, keys, mod=jitter(0, rel("Tú miras")))
    if n == 3:
        keys = [(None, M.pose("encoger", mouth="frown")), ("Pasa", M.pose("idle", lookx=1, looky=0.8, mouth="open", open=0.2)),
                ("Calculas", M.pose("pensar", lookx=1, looky=0.7)), ("trayectoria", M.pose("pensar", lookx=0.6, looky=1)),
                ("estado", M.pose("pensar", lookx=1, looky=0.4, head=-10)),
                (c("atrapas", -0.1), M.pose("ofrecer", propR="cangrejo"))]
        return Pj(n, (560, 675), 9.5, keys, extra=crab_walker(n, rel("Pasa"), rel("atrapas") - 0.1, y=950))
    if n == 4:
        keys = [(None, M.pose("encoger", mouth="open", open=0.5)), ("Fácil", M.pose("jarras")),
                ("Con hojas", M.pose("senalar")), ("coco", M.pose("senalar", aR1=70, looky=0.6)),
                (c("grifo", -0.3), M.pose("brazos_arriba", mouth="grin"))]
        return Pj(n, (520, 731), 9, keys)
    if n in (5, 13):
        if n == 5:
            keys = [(None, sent("aburrido")),
                    ("Fundes", sent("ofrecer", aR1=150, aR2=-15, propR="lupa", looky=-1, lookx=1, mouth="grin")),
                    ("dos segundos", sent("brazos_arriba", mouth="grin"))]
            return Pj(n, (520, 790), 10, keys, mod=shake_head(0.3, rel("aficionado", 0.8)))
        keys = [(None, sent("idle", lookx=-0.6, mouth="flat")), ("raro", sent("pensar")),
                ("sorprende", sent("aburrido")), ("Lo sabes", sent("encoger", lid=0.6))]
        return Pj(n, (520, 790), 10, keys, tint=lambda im, t: Image.blend(
            im, ImageEnhance.Color(im).enhance(0.0), min(1, t / 2.5)))
    if n in (7, 15):
        if n == 7:
            keys = [(None, M.pose("jarras")), ("cobre", M.pose("senalar_izq")),
                    ("unes", M.pose("ofrecer", aR1=60, looky=0.8, lookx=0.6)),
                    ("batería", M.pose("brazos_arriba", mouth="grin")), ("conchas", M.pose("pensar")),
                    ("radio", M.pose("idle", aL1=-160, aL2=-95, aR1=160, aR2=95, prop="cascos", mouth="grin"))]
        else:
            tp = rel("botón", 0.35)
            keys = [(None, M.pose("jarras")), ("máquina", M.pose("senalar", aR1=120)),
                    ("botón", M.pose("ofrecer", aR1=55, aR2=10, lookx=1, looky=1, mouth="flat")),
                    (tp, M.pose("ofrecer", aR1=40, aR2=20, lookx=1, looky=1, mouth="open", open=0.6)),
                    (tp + 0.5, M.pose("idle", lid=0.85, mouth="flat", head=14))]
        return Pj(n, (720, 720), 8.5, keys, clip=800)
    if n == 6:
        rl = dict(aL1=-150, aL2=-120, aR1=150, aR2=120)
        keys = [(None, relax("idle", mouth="grin", lid=0.3, **rl)),
                ("ventilación", relax("senalar", aR1=150, looky=-1)), ("persianas", relax("senalar_izq", aL1=-140)),
                ("wifi", relax("brazos_arriba", mouth="grin")), ("todavía", relax("encoger", mouth="frown"))]
        return Pj(n, (980, 505), 6, keys, rot=72)
    if n == 8:
        keys = [(None, relax("idle", aL1=-150, aL2=-120, aR1=150, aR2=120, mouth="grin", lid=0.4, propR=None)),
                ("barco", relax("visera", lookx=-1)), ("ayuda", relax("saludo")),
                ("piensas", relax("pensar")), ("atascos", relax("idle", aL1=-150, aL2=-120, aR1=150, aR2=120,
                                                                mouth="grin", lid=0.4))]
        return Pj(n, (980, 700), 8.5, keys, rot=62, mod=wave_arm(rel("ayuda"), rel("Pero")))
    if n in (9, 10):
        pal = dict(propR="palo", aR1=30, aR2=-10, lookx=0.5, looky=1)
        if n == 9:
            keys = [(None, M.pose("idle", mouth="flat")), ("aburres", M.pose("aburrido")),
                    ("palo", M.pose("idle", **pal)), ("millón", M.pose("brazos_arriba", mouth="grin"))]
            mod = scribble(rel("resuelves"), rel("millón"))
        else:
            keys = [(None, M.pose("jarras")), (c("ola", -0.2), M.pose("susto")),
                    ("borra", M.pose("encoger", mouth="frown")), ("Te da", M.pose("jarras", lid=0.45, mouth="smile")),
                    ("vuelves", M.pose("idle", **pal)), ("diez", M.pose("brazos_arriba", mouth="grin"))]
            mod = scribble(rel("vuelves"), rel("diez"))
        return Pj(n, (922, 414), 4.85, keys, mod=mod)
    if n == 11:
        keys = [(None, M.pose("jarras")), ("organizado", M.pose("senalar")),
                ("turnos", M.pose("ofrecer", aR1=60, aR2=40, propR="portapapeles", lookx=1, looky=0.3)),
                ("pensiones", M.pose("jarras", mouth="grin"))]
        pj = Pj(n, (270, 790), 6.5, keys)
        pj.bounces = [rel("turnos"), rel("uniformes"), rel("pensiones")]
        return pj
    if n == 12:
        keys = [(None, sent("idle", looky=-1, lookx=0.6, mouth="smile")),
                ("todo", sent("brazos_arriba", looky=-1, mouth="grin")),
                ("Cada", sent("pensar", looky=-1, lookx=0.8)),
                ("calcetines", sent("rascar", lookx=1, looky=-1))]
        return Pj(n, (430, 880), 5.5, keys, tint=tinte((30, 40, 95), 0.35))
    if n == 17:
        keys = [(None, M.pose("saludo")), ("IQ", M.pose("senalar_izq", lookx=-1)),
                ("Te leo", M.pose("senalar_izq", mouth="grin", lookx=-0.3)),
                (c("comentarios", 0.2), M.pose("brazos_arriba", mouth="grin"))]
        return Pj(n, (1450, 740), 7.5, keys, mod=wave_arm(0, rel("IQ")))
    raise KeyError(n)


# ----------------------------------------------------------------- guion visual
def build_scenes():
    cut = cutouts()
    S = []

    def sc(n, base, pops=(), shakes=(), day=None):
        if hasattr(base, "bounces"):
            base.bounces = [p[0] - STARTS[n - 1] for p in pops][::2] + [x - STARTS[n - 1] for x in shakes]
        S.append(dict(n=n, t0=STARTS[n - 1], t1=ENDS[n - 1], base=base, pops=list(pops), shakes=list(shakes), day=day,
                      cuts=getattr(base, "cuts", [])))

    def at(n, word, nth=1, d=0.0):
        return wt(n, word, nth) + d

    L = lambda s, k="ok", strike=False: label_sprite(s, k, 72, strike)  # noqa: E731
    sc(1, Shots("01", 1, [(None, 1.0, 1.08, (.5, .5)), ("Sin", 1.3, 1.38, (.45, .42)), ("Pero", 1.1, 1.0, (.5, .5)), ("infinito", 1.3, 1.2, (.45, .35))], pj=PJ(1)), pops=[
        (at(1, "Sin"), at(1, "Pero"), L("SIN COMIDA", "no"), (1260, 330)),
        (at(1, "sin móvil"), at(1, "Pero"), L("SIN MÓVIL", "no"), (1260, 450)),
        (at(1, "sin nadie"), at(1, "Pero"), L("SIN NADIE", "no"), (1260, 570)),
        (at(1, "infinito"), None, iq_sprite(), (980, 360))], shakes=[at(1, "infinito")])
    sc(2, Shots("02", 2, [(None, 1.0, 1.08, (.5, .5)), ("Tú miras", 1.3, 1.38, (.32, .4)), ("latitud", 1.25, 1.15, (.6, .4))], pj=PJ(2)), pops=[
        (at(2, "latitud"), None, L("LATITUD"), (1150, 560)),
        (at(2, "longitud"), None, L("LONGITUD"), (1150, 680)),
        (at(2, "hora"), None, L("HORA EXACTA"), (1150, 800))])
    sc(3, Shots("03", 3, [(None, 1.25, 1.32, (.32, .35)), ("Pasa", 1.0, 1.08, (.5, .5)), ("Calculas", 1.3, 1.38, (.35, .35)), ("atrapas", 1.2, 1.1, (.4, .4))], pj=PJ(3)), pops=[
        (at(3, "velocidad"), at(3, "y lo"), L("VELOCIDAD"), (80, 520)),
        (at(3, "trayectoria"), at(3, "y lo"), L("TRAYECTORIA"), (80, 640)),
        (at(3, "estado"), at(3, "y lo"), L("ESTADO DE ÁNIMO"), (80, 760)),
        (at(3, "atrapas"), None, text_sprite("¡ZAS!", 200), (1180, 560))], shakes=[at(3, "atrapas")])
    sc(4, Shots("04", 4, [(None, 1.3, 1.38, (.3, .38)), ("Con hojas", 1.0, 1.08, (.5, .5)), ("grifo", 1.3, 1.2, (.4, .4))], pj=PJ(4)), pops=[
        (at(4, "grifo", d=-0.3), None, text_sprite("MÁS QUE UN GRIFO", 110), (820, 80))])
    sc(5, Shots("05", 5, [(None, 1.3, 1.38, (.3, .4)), ("Fundes", 1.2, 1.28, (.4, .35)), ("dos segundos", 1.2, 1.0, (.6, .55), (.5, .5))], pj=PJ(5)), pops=[
        (at(5, "aficionado"), at(5, "Fundes"), L("FROTAR PALITOS", "no", True), (980, 120)),
        (at(5, "dos segundos"), None, text_sprite("2 SEGUNDOS", 150), (980, 110))],
        shakes=[at(5, "dos segundos")])
    sc(6, Shots("06", 6, [(None, 1.0, 1.1, (.5, .5)), ("ventilación", 1.6, 1.7, (.45, .42)), ("todavía", 1.3, 1.2, (.5, .5))], pj=PJ(6)), pops=[
        (at(6, "ventilación"), None, L("VENTILACIÓN"), (60, 120)),
        (at(6, "persianas"), None, L("PERSIANAS"), (60, 240)),
        (at(6, "wifi"), None, L("WIFI"), (60, 360)),
        (at(6, "todavía"), None, L("WIFI", "no", True), (60, 360))], day="DÍA 1")
    sc(7, Shots("07", 7, [(None, 1.3, 1.38, (.38, .4)), ("unes", 1.25, 1.3, (.35, .6)), ("batería", 1.1, 1.15, (.45, .5)), ("radio", 1.2, 1.25, (.6, .45))], pj=PJ(7)), pops=[
        (at(7, "batería"), None, text_sprite("BATERÍA DE COCOS", 100), (1100, 60)),
        (at(7, "radio"), None, text_sprite("+ RADIO", 130, fill=WHITE), (1350, 250))], day="DÍA 2")
    sc(8, Shots("08", 8, [(None, 1.0, 1.08, (.5, .5)), ("barco", 1.6, 1.7, (.78, .33)), ("piensas", 1.3, 1.35, (.45, .5)), ("atascos", 1.1, 1.15, (.5, .5))], pj=PJ(8)), pops=[
        (at(8, "atascos"), None, L("ATASCOS", "no", True), (1180, 120)),
        (at(8, "facturas"), None, L("FACTURAS", "no", True), (1180, 240)),
        (at(8, "reuniones"), None, L("REUNIONES", "no", True), (1180, 360))])
    sc(9, Shots("09", 9, [(None, 1.0, 1.1, (.5, .4)), ("aburres", 1.7, 1.8, (.48, .28)), ("palo", 1.5, 1.35, (.47, .38), (.47, .45)), ("millón", 1.1, 1.0, (.5, .5))], pj=PJ(9)), pops=[
        (at(9, "millón"), None, text_sprite("$1.000.000 C/U", 130), (520, 70))], day="DÍA 3")
    sc(10, scene_wave(), pops=[
        (at(10, "Millones"), at(10, "Te da"), text_sprite("-$$$$$$$", 190, fill=RED), (600, 110)),
        (at(10, "diez"), None, text_sprite("10 MINUTOS", 150), (620, 90))], shakes=[at(10, "ola", d=0.6)])
    base11, board = scene_monkeys(cut)
    sc(11, base11, pops=[
        (STARTS[10] + 0.3, None, board, (1060, 40)),
        (at(11, "turnos"), None, label_sprite("TURNOS", "ok", 64), (1130, 210)),
        (at(11, "uniformes"), None, label_sprite("UNIFORMES", "ok", 64), (1130, 330)),
        (at(11, "pensiones", d=-0.3), None, label_sprite("PENSIONES", "ok", 64), (1130, 450))], day="DÍA 5")
    sc(12, scene_night(cut), pops=[
        (at(12, "todo"), at(12, "Cada"), text_sprite("LO ENTIENDES TODO", 120), (760, 800))], day="DÍA 7")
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


def squash(q):
    """Deformación elástica tras aparecer (x se estira cuando y se encoge)."""
    return 0.0 if q < 0 else 0.22 * math.exp(-q * 7) * math.sin(q * 28)


_LINES = None


def speed_lines(seed):
    """Líneas de impacto radiales (estilo cómic) alrededor del borde."""
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rnd = random.Random(seed)
    cx, cy = W / 2, H / 2
    for _ in range(70):
        a = rnd.uniform(0, 2 * math.pi)
        r0 = rnd.uniform(620, 820)
        w = rnd.uniform(0.006, 0.016)
        p = [(cx + math.cos(a) * r0, cy + math.sin(a) * r0 * 0.62),
             (cx + math.cos(a - w) * 1500, cy + math.sin(a - w) * 1500 * 0.62),
             (cx + math.cos(a + w) * 1500, cy + math.sin(a + w) * 1500 * 0.62)]
        d.polygon(p, fill=(255, 255, 255, 210))
    return im


def render_frame(scn, t, all_scenes):
    global _LINES
    lt = t - scn["t0"]
    dur = scn["t1"] - scn["t0"]
    u = min(1, max(0, lt / dur))
    base = scn["base"]
    fr = base(lt, u) if not isinstance(base, KB) else base(u).convert("RGBA")
    # rótulos (rebote elástico y flotación suave)
    for k, (t_on, t_off, spr, (x, y)) in enumerate(scn["pops"]):
        if t < t_on or (t_off is not None and t >= t_off):
            continue
        s = ease_pop(t - t_on)
        if t_off is not None and t_off - t < 0.15:
            s *= max(0.01, (t_off - t) / 0.15)
        if s <= 0.02:
            continue
        sq = squash(t - t_on - 0.15)
        sx, sy = s * (1 + sq), s * (1 - sq)
        sp = spr if abs(sx - 1) < 1e-3 and abs(sy - 1) < 1e-3 else spr.resize(
            (max(1, int(spr.width * sx)), max(1, int(spr.height * sy))), Image.BILINEAR)
        x, y = min(max(x, 20), W - spr.width - 20), min(max(y, 10), H - spr.height - 10)
        y += 7 * math.sin((t - t_on) * 3.2 + k * 1.7) if spr.width < 1000 else 0
        cx, cy = x + spr.width // 2, y + spr.height // 2
        fr.alpha_composite(sp, (max(0, min(W - 1, int(cx - sp.width // 2))), max(0, min(H - 1, int(cy - sp.height // 2)))))
    if scn["day"]:
        b = BADGES[scn["day"]]
        s = ease_pop(lt - 0.05)
        if s > 0.02:
            sq = squash(lt - 0.2)
            sp = b.resize((int(b.width * s * (1 + sq)), int(b.height * s * (1 - sq))), Image.BILINEAR)
            fr.alpha_composite(sp, (60 + (b.width - sp.width) // 2, 50 + (b.height - sp.height) // 2))
    # líneas de impacto en los golpes
    for ts in scn["shakes"]:
        q = t - ts
        if 0 <= q < 0.4:
            if _LINES is None:
                _LINES = [speed_lines(k) for k in range(3)]
            ln = _LINES[int(q * 30) % 3].copy()
            ln.putalpha(ln.getchannel("A").point(lambda v: int(v * (1 - q / 0.4))))
            fr.alpha_composite(ln)
    fr = fr.convert("RGB")
    # cámara: sacudidas + golpes de zoom en cada rótulo/corte + cámara en mano
    ox = 7 * math.sin(t * 1.3) + 4 * math.sin(t * 3.1 + 1)
    oy = 5 * math.sin(t * 1.7 + 2) + 3 * math.sin(t * 2.9)
    for ts in scn["shakes"]:
        q = t - ts
        if 0 <= q < 0.45:
            a = 24 * (1 - q / 0.45)
            ox, oy = ox + a * math.sin(q * 90), oy + a * math.cos(q * 77)
    punch = 0.0
    for ts in [p[0] for p in scn["pops"]] + scn["shakes"] + scn.get("cuts", []):
        q = t - ts
        if 0 <= q < 0.6:
            punch = max(punch, 0.07 * math.exp(-q * 7))
    if lt < 0.6:
        punch = max(punch, 0.09 * math.exp(-lt * 6))
    z = 1.07 + punch
    ang = math.radians(0.5 * math.sin(t * 0.9) + (0.8 * math.sin(lt * 25) * math.exp(-lt * 8) if lt < 0.5 else 0))
    ca, sa = math.cos(ang) / z, math.sin(ang) / z
    cx, cy = W / 2, H / 2
    fr = fr.transform((W, H), Image.AFFINE, (ca, -sa, cx - ca * cx + sa * cy - ox / z,
                                             sa, ca, cy - sa * cx - ca * cy - oy / z), resample=Image.BILINEAR)
    # entrada de escena: barrido lateral con desenfoque de movimiento
    if lt < 0.22 and scn["n"] > 1:
        q = lt / 0.22
        sh = int(W * 0.35 * (1 - q) ** 2)
        a = np.asarray(fr).astype(np.uint16)
        a = np.roll(a, -sh, axis=1)
        acc = sum(np.roll(a, k * max(1, sh // 6), axis=1) for k in range(6)) // 6
        fr = Image.fromarray(acc.astype(np.uint8))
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
                          "-crf", "21", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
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
        for tc in s["cuts"]:
            add(tc, "whoosh", 0.22)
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
