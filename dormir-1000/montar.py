#!/usr/bin/env python3
"""Vídeo cartoon 16:9: ¿Qué pasaría si durmieras 1.000 años?

Todo dibujado por código (fondos.py + marioneta.py), voz offline (voz.py), rótulos animados, cámara,
efectos y música sintetizados. Sin generación con IA ni créditos.
Uso: python montar.py            (vídeo completo en dormir_1000_anos.mp4)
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
import fondos as F  # noqa: E402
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
    i -= 1  # la palabra puede ser la primera de la frase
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
        hx, hy = self.hip(t) if callable(self.hip) else self.hip
        rot = self.rot(t) if callable(self.rot) else self.rot
        hx += p["x"] * self.s
        hy += (p["y"] - jump) * self.s
        if rot:
            r = math.radians(rot)
            jx, jy = -math.sin(r) * jump * self.s, (1 - math.cos(r)) * jump * self.s
            hx, hy = hx + jx, hy + jy
        sx, sy = (hx - bx) * k, (hy - by) * k
        im, (ox, oy), _ = M.draw(p, t, self.s * k, self.seed, self.flip)
        if rot:
            im = im.rotate(rot, center=(ox, oy), resample=Image.BICUBIC)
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



# ----------------------------------------------------------------- motor de escena
class Cam:
    """Planos de cámara: lista de (cue, z0, z1, c0, c1?) con corte seco entre ellos."""

    def __init__(self, n, specs):
        self.t0 = STARTS[n - 1]
        self.shots = []
        for cue, z0, z1, c0, *c1 in specs:
            ts = 0.0 if cue is None else (cue if isinstance(cue, (int, float)) else wt(n, cue) - 0.12 - self.t0)
            self.shots.append((ts, z0, z1, c0, c1[0] if c1 else c0))
        self.ends = [x[0] for x in self.shots[1:]] + [ENDS[n - 1] - self.t0]
        self.cuts = [self.t0 + x[0] for x in self.shots[1:]]

    def box(self, t):
        for (ts, z0, z1, c0, c1), te in zip(reversed(self.shots), reversed(self.ends)):
            if t >= ts:
                u = min(1, (t - ts) / max(0.5, te - ts))
                e = u * u * (3 - 2 * u)
                z = z0 + (z1 - z0) * e
                cx, cy = c0[0] + (c1[0] - c0[0]) * e, c0[1] + (c1[1] - c0[1]) * e
                w, h = W / z, H / z
                return min(max(cx * W - w / 2, 0), W - w), min(max(cy * H - h / 2, 0), H - h), w, h
        return 0, 0, W, H


class Escena:
    """Fondo fijo + capas animadas del mundo + marionetas + capas delanteras, vistas por una Cam."""

    def __init__(self, n, fondo, cam, capas=(), pjs=(), frente=(), pantalla=()):
        self.n, self.fondo, self.cam = n, fondo, Cam(n, cam)
        self.capas, self.pjs, self.frente, self.pantalla = list(capas), list(pjs), list(frente), list(pantalla)
        self.cuts = self.cam.cuts
        self.bounces = []

    def rel(self, w, d=0.0):
        return wt(self.n, w) - STARTS[self.n - 1] + d

    def __call__(self, t, u):
        box = self.cam.box(t)
        fondo = self.fondo(t) if callable(self.fondo) else self.fondo
        world = fondo.copy()
        for c in self.capas:
            c(world, t)
        fr = world.resize((W, H), Image.BILINEAR, box=(box[0], box[1], box[0] + box[2], box[1] + box[3]))
        for i, pj in enumerate(self.pjs):
            pj.render(fr, t, box, self.bounces if i == 0 else ())
        if self.frente:
            lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            for c in self.frente:
                c(lay, t)
            fr.alpha_composite(lay.resize((W, H), Image.BILINEAR, box=(box[0], box[1], box[0] + box[2], box[1] + box[3])))
        k = W / box[2]
        for c in self.pantalla:
            c(fr, t, lambda x, y: ((x - box[0]) * k, (y - box[1]) * k), k)
        return fr


def capa(img_fn, xy=(0, 0), t0=-1e9, t1=1e9, pop=False):
    """Capa del mundo: img_fn(t) -> RGBA pegada en xy (ventana de tiempo opcional, con aparición elástica)."""
    def f(world, t):
        if not (t0 <= t < t1):
            return
        im = img_fn(t)
        x, y = xy(t) if callable(xy) else xy
        if pop:
            s = ease_pop(t - t0)
            if s < 0.02:
                return
            if abs(s - 1) > 1e-3:
                w0, h0 = im.size
                im = im.resize((max(1, int(w0 * s)), max(1, int(h0 * s))), Image.BILINEAR)
                x, y = x + (w0 - im.width) / 2, y + (h0 - im.height) / 2
        comp(world, im, x, y)
    return f


_BUB = {}


def bocadillo(texto, size=62, cola="izq", fondo=(255, 255, 255), color=INK):
    key = (texto, size, cola, fondo)
    if key not in _BUB:
        f = font(size)
        lines = texto.split("\n")
        tw = max(int(f.getlength(x)) for x in lines)
        th = len(lines) * int(size * 1.15)
        w, h = tw + 80, th + 60
        im = Image.new("RGBA", (w + 20, h + 70), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        tx = 60 if cola == "izq" else w - 60
        d.polygon([(tx - 25, h - 10), (tx + 25, h - 10), (tx - 30 if cola == "izq" else tx + 30, h + 55)],
                  fill=fondo + (255,), outline=INK + (255,), width=8)
        d.rounded_rectangle((4, 4, w, h), 40, fill=fondo + (255,), outline=INK + (255,), width=8)
        d.polygon([(tx - 21, h - 16), (tx + 21, h - 16), (tx - 25 if cola == "izq" else tx + 25, h + 44)],
                  fill=fondo + (255,))
        for i, line in enumerate(lines):
            d.text((w / 2 + 2, 34 + i * size * 1.15 + size / 2), line, font=f, anchor="mm", fill=color + (255,))
        _BUB[key] = im
    return _BUB[key]


def zzz(x, y):
    def f(world, t):
        d = ImageDraw.Draw(world)
        for k in range(3):
            q = (t * 0.5 + k / 3) % 1
            s = int(40 + 50 * q)
            d.text((x + 120 * q + 20 * math.sin(t * 2 + k), y - 200 * q), "Z", font=font(s), anchor="mm",
                   fill=(255, 255, 255, int(255 * (1 - q))), stroke_width=5, stroke_fill=INK + (int(255 * (1 - q)),))
    return f


def destellos_foto(seed, t0, t1, n=14):
    """Flashes de cámara del público (en pantalla)."""
    rnd = random.Random(seed)
    ev = sorted((rnd.uniform(t0, t1), rnd.uniform(150, W - 150), rnd.uniform(500, 950)) for _ in range(n))

    def f(fr, t, to, k):
        d = ImageDraw.Draw(fr)
        for te, x, y in ev:
            q = t - te
            if 0 <= q < 0.18:
                r = 60 + 300 * q
                a = int(255 * (1 - q / 0.18))
                d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, a // 3))
                d.ellipse((x - r * 0.3, y - r * 0.3, x + r * 0.3, y + r * 0.3), fill=(255, 255, 255, a))
    return f


def futuro(n, hip, s, keys, estilo, flip=False, seed=2, mod=None):
    keys = [(c, dict(p, estilo=estilo)) for c, p in keys]
    return Pj(n, hip, s, keys, flip=flip, seed=seed, mod=mod)


def andar(t0, t1, x0, x1, y, speed=1.0):
    """Posición de cadera que camina de x0 a x1 entre t0 y t1 (y fija)."""
    def hip(t):
        q = min(1, max(0, (t - t0) / max(0.01, t1 - t0)))
        return (x0 + (x1 - x0) * q, y)

    def mod(t, p):
        if t0 <= t < t1:
            return M.walk(p, t, speed)
        return p
    return hip, mod


BARBA = 0.9
YO = dict(barba=BARBA)


def P(name, **kw):
    """Pose del protagonista con barba (desde la escena 3)."""
    return M.pose(name, **{**YO, **kw})


def build_scenes():
    S = []

    def sc(n, base, pops=(), shakes=(), day=None):
        if hasattr(base, "bounces"):
            base.bounces = [p[0] - STARTS[n - 1] for p in pops][::2] + [x - STARTS[n - 1] for x in shakes]
        S.append(dict(n=n, t0=STARTS[n - 1], t1=ENDS[n - 1], base=base, pops=list(pops), shakes=list(shakes), day=day,
                      cuts=getattr(base, "cuts", [])))

    def at(n, word, nth=1, d=0.0):
        return wt(n, word, nth) + d

    L = lambda s, k="ok", strike=False: label_sprite(s, k, 70, strike)  # noqa: E731
    T = text_sprite
    calle = F.ciudad()
    calle_n = F.ciudad(noche=True)
    islas = capa(lambda t: F.islas_flotantes(t))
    islas_n = capa(lambda t: F.islas_flotantes(t, True))
    coches = capa(lambda t: F.coches(t))
    coches_n = capa(lambda t: F.coches(t, True))
    lab = F.laboratorio()

    # 1 ---- cama, martes, mil años
    dorm, manta = F.dormitorio()
    e = Escena(1, dorm, [(None, 1.0, 1.06, (.5, .5)), ("despertador", 1.35, 1.4, (.7, .55)),
                         ("duermes", 1.25, 1.35, (.5, .55))],
               capas=[capa(lambda t: F.despertador(t, 0.2), (1615, 480))], frente=[lambda lay, t: lay.alpha_composite(manta)])
    rel = e.rel
    e.pjs = [Pj(1, (1080, 690), 5.2, [(None, M.pose("idle", lookx=0.5, mouth="smile")),
                                      ("despertador", M.pose("idle", lookx=1, looky=0.3, mouth="grin")),
                                      ("duermes", M.pose("idle", lid=1.0, mouth="flat"))], rot=90)]
    e.capas.append(lambda w, t: zzz(780, 560)(w, t) if t > rel("duermes") else None)
    sc(1, e, pops=[(STARTS[0] + 0.2, at(1, "pones"), badge_sprite("UN MARTES CUALQUIERA", 64), (640, 90)),
                   (at(1, "mil"), None, T("1.000 AÑOS", 190), (560, 120))], shakes=[at(1, "mil")])

    # 2 ---- time-lapse en el dormitorio
    niveles = [F.dormitorio(ruina=q) for q in (0.0, 0.25, 0.5, 0.75, 1.0)]
    d2 = ENDS[1] - STARTS[1]

    def fondo2(t):
        q = min(0.999, t / d2) * 4
        i = int(q)
        a = Image.blend(niveles[i][0], niveles[i + 1][0], q - i)
        # el cielo de la ventana parpadea día/noche
        if math.sin(t * 9) > 0.2:
            ImageDraw.Draw(a).rectangle((160, 180, 350, 360), fill=(150, 210, 255, 255))
            ImageDraw.Draw(a).rectangle((360, 180, 555, 360), fill=(150, 210, 255, 255))
        return a

    def manta2(lay, t):
        q = min(0.999, t / d2) * 4
        i = int(q)
        lay.alpha_composite(Image.blend(niveles[i][1], niveles[i + 1][1], q - i))

    def contador(fr, t, to, k):
        y = int(2026 + 1000 * min(1, (t / d2) ** 1.4))
        s = T(f"AÑO {y}", 120, fill=WHITE, rot=0)
        comp(fr, s, W / 2 - s.width / 2, 40)

    def movil(t):
        im = Image.new("RGBA", (90, 150), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.rounded_rectangle((5, 5, 85, 145), 14, fill=(40, 40, 50, 255), outline=INK, width=6)
        lv = max(0.0, 1 - max(0, t - rel_b) / 1.2) if (rel_b := e2.rel("batería") - 0.8) else 1
        col = (90, 220, 90, 255) if lv > 0.3 else (240, 60, 60, 255)
        d.rectangle((25, 40, 65, 110), outline=(200, 200, 210, 255), width=4)
        d.rectangle((29, 106 - 62 * lv, 61, 106), fill=col)
        d.rectangle((38, 32, 52, 40), fill=(200, 200, 210, 255))
        return im
    e2 = Escena(2, fondo2, [(None, 1.0, 1.15, (.55, .55))],
                capas=[capa(lambda t: F.despertador(t, 6, roto=t > d2 * 0.7), (1615, 480)), capa(movil, (1580, 690))],
                frente=[manta2], pantalla=[contador])
    e2.pjs = [Pj(2, (1080, 690), 5.2, [(None, M.pose("idle", lid=1.0, mouth="flat"))], rot=90,
                 mod=lambda t, p: dict(p, barba=min(BARBA, t / d2 * 1.1)))]
    e2.capas.append(zzz(780, 560))
    sc(2, e2, pops=[(at(2, "batería"), at(2, "Tu casa"), L("SIN BATERÍA", "no"), (1200, 300)),
                    (at(2, "siglo"), at(2, "Y tu"), L("1 SIGLO: CASA EN RUINAS", "no"), (900, 300)),
                    (at(2, "nunca"), None, L("RIIING", "no", True), (1150, 300))])

    # 3 ---- despiertas en 3026 con barba
    rui, manta3 = F.ruinas()
    t_up = None
    e3 = Escena(3, rui, [(None, 1.3, 1.35, (.55, .55)), ("hambre", 1.0, 1.08, (.5, .55)), ("barba", 1.45, 1.5, (.45, .45))],
                frente=[])
    t_up = e3.rel("Abres") + 1.3

    def hip3(t):
        return (1080, 700) if t < t_up else (560, 900 - 36 * 6)

    def manta3f(lay, t):
        if t < t_up:
            lay.alpha_composite(manta3)
    e3.frente = [manta3f]
    e3.pjs = [Pj(3, hip3, 5.2 if False else 6, [(None, P("idle", lid=1.0, mouth="flat")),
                                               ("Abres", P("idle", lid=-0.2, mouth="open", open=0.8)),
                                               (t_up, P("brazos_arriba", mouth="open", open=1.0)),
                                               ("hambre", P("encoger", mouth="frown")),
                                               ("barba", P("idle", looky=1, lookx=0.3, mouth="open", open=0.9, lid=-0.2,
                                                           aL1=-40, aL2=60, aR1=40, aR2=-60))],
                 rot=lambda t: 90 if t < t_up else 0)]
    e3.pjs[0].bounces = [t_up]
    sc(3, e3, pops=[(at(3, "año"), None, badge_sprite("AÑO 3026", 80), (1300, 60)),
                    (at(3, "hambre"), at(3, "barba"), T("¡HAMBRE!", 130, fill=WHITE), (1050, 300)),
                    (at(3, "barba"), None, T("BARBA DE RÉCORD", 120), (980, 300))], shakes=[at(3, "barba")])

    # 4 ---- la ciudad del futuro
    e4 = Escena(4, calle, [(None, 1.0, 1.05, (.5, .5)), ("Edificios", 1.2, 1.25, (.5, .35)),
                           ("coches", 1.25, 1.3, (.55, .58)), ("nadie", 1.1, 1.15, (.5, .6))], capas=[islas, coches])
    hip4, walk4 = andar(0, e4.rel("no entiendes"), -150, 760, 900 - 36 * 6.2)
    e4.pjs = [Pj(4, hip4, 6.2, [(None, P("idle", lookx=1, mouth="smile")),
                                ("no entiendes", P("susto")),
                                ("Edificios", P("senalar", aR1=140, looky=-1, mouth="open", open=0.8)),
                                ("coches", P("senalar", lookx=1, mouth="open", open=0.5)),
                                ("nadie", P("idle", looky=1, lookx=0.4, mouth="frown", aL1=-30, aR1=30))], mod=walk4)]
    hipa, walka = andar(e4.rel("nadie") - 0.6, ENDS[3] - STARTS[3], 2050, 1250, 900 - 36 * 6)
    hipb, walkb = andar(e4.rel("nadie") - 0.3, ENDS[3] - STARTS[3], 2300, 1550, 900 - 36 * 5.6)
    e4.pjs += [futuro(4, hipa, 6, [(None, M.pose("idle", lookx=-1))], M.FUTURO[1], mod=walka, seed=3),
               futuro(4, hipb, 5.6, [(None, M.pose("idle", lookx=-1))], M.FUTURO[2], mod=walkb, seed=4)]
    sc(4, e4, pops=[(at(4, "Edificios"), None, L("EDIFICIOS FLOTANDO"), (1100, 120)),
                    (at(4, "coches"), None, L("COCHES SIN RUEDAS"), (1100, 240)),
                    (at(4, "vaqueros"), None, L("VAQUEROS", "no", True), (1100, 360))])

    # 5 ---- no entiendes el idioma
    e5 = Escena(5, calle, [(None, 1.15, 1.2, (.5, .55)), ("Ksplorñ", 1.3, 1.35, (.62, .5)),
                           ("El español", 1.3, 1.38, (.4, .5))], capas=[islas, coches])
    y5 = 900 - 36 * 6.2
    e5.pjs = [Pj(5, (700, y5), 6.2, [(None, P("saludo", lookx=1)), ("Y te", P("idle", lookx=1, mouth="smile")),
                                     ("Ksplorñ", P("idle", lookx=1, mouth="open", open=0.6, lid=-0.2)),
                                     ("El español", P("rascar")), ("ni una", P("encoger", mouth="frown"))])]
    e5.pjs.append(futuro(5, (1250, 900 - 36 * 6), 6, [(None, M.pose("idle", lookx=-1)),
                                                       ("Ksplorñ", M.pose("senalar_izq", mouth="open", open=0.7)),
                                                       ("El español", M.pose("encoger", lookx=-1))], M.FUTURO[0], seed=5))
    sc(5, e5, pops=[(at(5, "Perdona"), at(5, "Y te"), bocadillo("¿PERDONA,\nQUÉ HORA ES?", 60), (420, 120)),
                    (at(5, "Ksplorñ"), at(5, "El español"), bocadillo("¿KSPLORÑ?", 90, "der", (200, 255, 240)), (980, 140)),
                    (at(5, "El español"), None, T("?!?!", 160, fill=WHITE), (560, 110))])

    # 6 ---- la cartera y el museo
    def vitrina(t):
        im = Image.new("RGBA", (330, 430), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.rectangle((40, 250, 290, 420), fill=(230, 210, 170, 255), outline=INK, width=8)
        d.rectangle((20, 230, 310, 260), fill=(200, 175, 130, 255), outline=INK, width=7)
        d.rounded_rectangle((50, 30, 280, 235), 30, fill=(200, 240, 255, 90), outline=INK, width=7)
        for k, (x, y) in enumerate(((120, 190), (170, 175), (215, 195))):
            d.ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 205, 60, 255), outline=INK, width=6)
            d.text((x, y), "€", font=font(44), anchor="mm", fill=(180, 120, 0, 255))
        d.line((80, 60, 110, 130), fill=(255, 255, 255, 220), width=8)
        return im
    e6 = Escena(6, calle, [(None, 1.25, 1.3, (.42, .55)), ("euros", 1.4, 1.45, (.42, .45)),
                           ("fortuna", 1.05, 1.1, (.55, .55))], capas=[islas, coches])
    t_mus = e6.rel("fortuna")
    e6.capas.append(capa(vitrina, (1300, 470), t0=t_mus, pop=True))
    e6.pjs = [Pj(6, (720, 900 - 36 * 6.2), 6.2, [(None, P("idle", lookx=0.5)),
                                                 ("cartera", P("ofrecer", propR="cartera", looky=0.6)),
                                                 ("ya no", P("ofrecer", propR="cartera", mouth="frown", lid=0.3)),
                                                 ("fortuna", P("brazos_arriba", mouth="grin")),
                                                 ("museo", P("senalar", mouth="grin"))])]
    sc(6, e6, pops=[(at(6, "euros"), at(6, "Bueno"), L("€ = NADA", "no"), (1000, 160)),
                    (at(6, "fortuna"), None, T("¡UNA FORTUNA!", 130), (900, 70)),
                    (at(6, "museo"), None, L("PIEZA DE MUSEO"), (1180, 300))])

    # 7 ---- al laboratorio
    sci = [futuro(7, (330, 780 - 36 * 6), 6, [(None, M.pose("pensar", lookx=1)),
                                             ("laboratorio", M.pose("senalar", lookx=1, mouth="grin"))], M.CIENTIFICO, seed=6),
           futuro(7, (1600, 780 - 36 * 6), 6, [(None, M.pose("idle", lookx=-1)),
                                              ("descubren", M.pose("brazos_arriba", mouth="open", open=0.9))],
                  dict(M.CIENTIFICO, HAIR=(200, 120, 60, 255), SKIN=(170, 120, 90, 255)), flip=True, seed=7)]
    e7 = Escena(7, lab, [(None, 1.0, 1.05, (.5, .5)), ("tú", 1.35, 1.4, (.5, .45)), ("científicos", 1.0, 1.06, (.5, .5))],
                capas=[capa(lambda t: F.arco_escaner(t, False), (0, 0))])
    e7.pjs = [Pj(7, (960, 770 - 36 * 6.2), 6.2, [(None, P("idle", mouth="flat", lookx=-0.5)),
                                                 ("tú", P("senalar_izq", aL1=-30, aL2=120, mouth="open", open=0.6)),
                                                 ("siglo", P("encoger")), ("laboratorio", P("susto"))])] + sci
    cartel = label_sprite("HUMANO DEL SIGLO XXI", "no", 62)
    sc(7, e7, pops=[(at(7, "humano"), None, cartel, (560, 60))], shakes=[at(7, "tú")])

    # 8 ---- escáner
    def laser(fr, t, to, k):
        y = 140 + (640) * (0.5 + 0.5 * math.sin(t * 2.2))
        _, sy = to(0, y)
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(lay)
        x0, _ = to(640, 0)
        x1, _ = to(1280, 0)
        d.rectangle((x0, sy - 18, x1, sy + 18), fill=(80, 255, 220, 90))
        d.line((x0, sy, x1, sy), fill=(180, 255, 240, 255), width=6)
        fr.alpha_composite(lay)
    e8 = Escena(8, lab, [(None, 1.15, 1.2, (.5, .45)), ("chip", 1.3, 1.35, (.5, .35)), ("virus", 1.05, 1.1, (.5, .5))],
                capas=[capa(lambda t: F.arco_escaner(t, True), (0, 0)),
                       capa(lambda t: F.brazo_robot(t), (1080, -40))], pantalla=[laser])
    e8.pjs = [Pj(8, (960, 770 - 36 * 6.2), 6.2, [(None, P("idle", aL1=-70, aL2=0, aR1=70, aR2=0, mouth="flat", lid=-0.2)),
                                                 ("cuerpo", P("encoger", mouth="frown")),
                                                 ("virus", P("susto"))])]
    sc(8, e8, pops=[(at(8, "chip"), None, L("CHIP CEREBRAL", "no"), (80, 160)),
                    (at(8, "traductor"), None, L("TRADUCTOR", "no"), (80, 290)),
                    (at(8, "virus"), None, L("VIRUS DEL FUTURO", "no"), (1180, 160))])

    # 9 ---- estornudo y curación en 3 segundos
    t_est = None
    e9 = Escena(9, lab, [(None, 1.05, 1.1, (.5, .5)), ("caes", 1.35, 1.4, (.45, .45)), ("medicina", 1.05, 1.1, (.5, .5))],
                capas=[capa(lambda t: F.arco_escaner(t, False), (0, 0))])
    t_est = e9.rel("estornudo")
    t_cura = e9.rel("cura")

    def nube(fr, t, to, k):
        q = t - t_est
        if 0 <= q < 2.2:
            d = ImageDraw.Draw(fr)
            rnd = random.Random(3)
            for j in range(26):
                a = rnd.uniform(-0.5, 0.5)
                r = 300 + 500 * min(1, q * 1.5) * rnd.uniform(0.3, 1)
                x, y = to(1500 - r * math.cos(a), 420 + r * math.sin(a) * 0.6)
                rr = (18 + 30 * rnd.random()) * k
                d.ellipse((x - rr, y - rr, x + rr, y + rr), fill=(140, 220, 80, int(200 * max(0, 1 - q / 2.2))))
        q2 = t - t_cura
        if 0 <= q2 < 1.6:
            d = ImageDraw.Draw(fr)
            cx, cy = to(960, 450)
            for j in range(16):
                a = j * math.pi / 8 + q2 * 3
                r = (120 + 240 * q2) * k
                x, y = cx + r * math.cos(a), cy + r * math.sin(a) * 0.8
                s = 22 * k * (1 - q2 / 1.6)
                d.polygon([(x, y - s), (x + s * 0.3, y - s * 0.3), (x + s, y), (x + s * 0.3, y + s * 0.3), (x, y + s),
                           (x - s * 0.3, y + s * 0.3), (x - s, y), (x - s * 0.3, y - s * 0.3)], fill=(255, 240, 120, 255))
            if q2 < 1.0:
                bx, by = to(960, 0)
                x1, _ = to(1000, 0)
                d.rectangle((bx - (x1 - bx), 0, x1, cy + 200 * k), fill=(120, 255, 230, int(120 * (1 - q2))))
    verde = tinte((90, 200, 60), 0.4)
    e9.pantalla = [nube]
    e9.pjs = [Pj(9, (960, 770 - 36 * 6.2), 6.2, [(None, P("idle", lookx=1, mouth="smile")),
                                                 (("estornudo", 0.4), P("susto")),
                                                 ("caes", P("encoger", lid=0.6, mouth="frown", head=12)),
                                                 ("cura", P("idle", lid=0.2, mouth="open", open=0.5)),
                                                 ("tres segundos", P("brazos_arriba", mouth="grin"))],
                 tint=lambda im, t: verde(im, t) if t_est + 0.6 < t < t_cura + 0.4 else im,
                 mod=jitter(t_est + 0.8, t_cura))]
    e9.pjs.append(futuro(9, (1560, 770 - 36 * 6), 6, [(None, M.pose("idle", lookx=-1)),
                                                      (("estornudo", -0.3), M.pose("pensar", head=-12, lid=0.8, mouth="open",
                                                                                   open=0.3)),
                                                      (("estornudo", 0.2), M.pose("idle", head=18, mouth="open", open=1,
                                                                                  lid=1, lean=-12)),
                                                      (("estornudo", 0.9), M.pose("encoger", lookx=-1))],
                         M.FUTURO[1], flip=True, seed=8))
    sc(9, e9, pops=[(at(9, "estornudo", d=0.2), at(9, "caes"), T("¡ACHÍS!", 170, fill=(150, 230, 90)), (1150, 120)),
                    (at(9, "caes"), at(9, "Por"), L("ENFERMO", "no"), (1200, 220)),
                    (at(9, "tres segundos"), None, T("3 SEGUNDOS", 150), (560, 80))], shakes=[at(9, "estornudo", d=0.2)])

    # 10-12 ---- famoso en la plaza
    publico = []

    def gente(n, poses, seed0=20):
        out = []
        for j, (x, s, st, fl) in enumerate(((180, 5.0, 0, False), (450, 5.4, 1, False), (1480, 5.4, 2, True),
                                             (1760, 5.0, 0, True))):
            out.append(futuro(n, (x, 1000 - 36 * s), s, poses(j), M.FUTURO[st], flip=fl, seed=seed0 + j))
        return out
    escenario = capa(lambda t: _tarima(), (560, 790))

    e10 = Escena(10, calle, [(None, 1.05, 1.1, (.5, .55)), ("humano", 1.3, 1.35, (.5, .4)), ("foto", 1.0, 1.06, (.5, .55))],
                 capas=[islas, coches, escenario], pantalla=[destellos_foto(1, 3.0, 8.0, 18)])
    e10.pjs = [Pj(10, (960, 800 - 36 * 6.4), 6.4, [(None, P("saludo", mouth="grin")), ("humano", P("jarras")),
                                                   ("foto", P("brazos_arriba", mouth="grin"))],
                  mod=wave_arm(0, 2.5))]
    e10.pjs += gente(10, lambda j: [(None, M.pose("brazos_arriba" if j % 2 else "senalar", mouth="open", open=0.8,
                                                  lookx=(1 if j < 2 else -1)))])
    sc(10, e10, pops=[(at(10, "famoso"), None, badge_sprite("FAMOSO", 90), (760, 40)),
                      (at(10, "humano"), None, T("EL HUMANO ANTIGUO", 130), (420, 170))], shakes=[at(10, "humano")])

    e11 = Escena(11, calle, [(None, 1.05, 1.1, (.5, .55)), ("atasco", 1.2, 1.25, (.5, .45)), ("cargar", 1.05, 1.1, (.5, .55))],
                 capas=[islas, coches, escenario])
    e11.pjs = [Pj(11, (960, 800 - 36 * 6.4), 6.4, [(None, P("idle", mouth="smile")), ("conducíais", P("pensar")),
                                                   ("atasco", P("rascar")), ("cargar", P("encoger", mouth="grin"))])]
    e11.pjs += gente(11, lambda j: [(None, M.pose("idle", lookx=(1 if j < 2 else -1))),
                                    (("conducíais", -0.3 + 0.1 * j), M.pose("senalar" if j < 2 else "senalar_izq", aR1=120,
                                                                         aL1=-120, mouth="open", open=0.6))])
    sc(11, e11, pops=[(at(11, "conducíais", d=-0.2), at(11, "atasco"), bocadillo("¿CONDUCÍAIS\nVOSOTROS?", 56), (120, 160)),
                      (at(11, "atasco", d=-0.3), at(11, "cargar"), bocadillo("¿QUÉ ERA UN\nATASCO?", 56, "der"), (1160, 160)),
                      (at(11, "cargar", d=-0.2), None, bocadillo("¿CARGAR\nEL MÓVIL?", 64), (200, 200))])

    e12 = Escena(12, calle, [(None, 1.1, 1.15, (.5, .5)), ("ríen", 1.0, 1.05, (.5, .55))], capas=[islas, coches, escenario])
    t_rien = e12.rel("ríen")

    def reir(j):
        def m(t, p):
            if t >= t_rien:
                p = dict(p)
                p["head"] += 10 * math.sin(t * 14 + j)
                p["y"] += -1.2 * abs(math.sin(t * 14 + j))
            return p
        return m
    e12.pjs = [Pj(12, (960, 800 - 36 * 6.4), 6.4, [(None, P("senalar_izq")), ("autobús", P("senalar")),
                                                   ("wifi", P("jarras", mouth="grin")), ("ríen", P("encoger", mouth="flat",
                                                                                                   lid=0.4))])]
    for j, g in enumerate(gente(12, lambda j: [(None, M.pose("pensar", lookx=(1 if j < 2 else -1))),
                                              ("ríen", M.pose("jarras", mouth="open", open=1.0, lid=0.7))])):
        g.mod = reir(j)
        e12.pjs.append(g)
    sc(12, e12, pops=[(at(12, "cola"), None, L("HACER COLA"), (80, 120)),
                      (at(12, "autobús"), None, L("ESPERAR EL AUTOBÚS"), (80, 240)),
                      (at(12, "wifi"), None, L("PAGAR EL WIFI"), (80, 360)),
                      (at(12, "ríen"), None, T("JAJAJA", 150, fill=WHITE), (1250, 120)),
                      (at(12, "chiste"), None, T("¡QUÉ CHISTE!", 110), (1150, 300))])

    # 13 ---- solo de noche
    def banco(t):
        im = Image.new("RGBA", (520, 200), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.rectangle((10, 60, 510, 100), fill=(120, 130, 170, 255), outline=INK, width=7)
        for x in (60, 440):
            d.rectangle((x, 100, x + 26, 200), fill=(80, 90, 120, 255), outline=INK, width=6)
        return im
    e13 = Escena(13, calle_n, [(None, 1.0, 1.15, (.5, .55))], capas=[islas_n, coches_n, capa(banco, (700, 790))])
    e13.pjs = [Pj(13, (960, 870), 6.0, [(None, M.pose("sentado", **YO, looky=-0.6, mouth="smile")),
                                        ("fama", M.pose("sentado", **YO, mouth="flat", lid=0.3)),
                                        ("noche", M.pose("aburrido", **YO, lid=0.5, mouth="frown")),
                                        ("todas", M.pose("sentado", **YO, looky=-1, lid=0.2, mouth="frown", aL1=-10,
                                                         aR1=10))],
                  tint=tinte((40, 50, 120), 0.3))]
    for p_ in e13.pjs[0].tl.keys:
        for k_ in ("lL1", "lL2", "lR1", "lR2", "legk"):
            p_[1][k_] = M.POSES["sentado"][k_]
    sc(13, e13, pops=[(at(13, "fama"), at(13, "noche"), L("FAMA", "no", True), (1200, 160)),
                      (at(13, "desaparecieron"), None, T("HACE 1.000 AÑOS", 120, fill=WHITE), (560, 90))])

    # 14 ---- tu ciudad es un océano
    d14 = ENDS[13] - STARTS[13]
    e14 = Escena(14, lambda t: _mapa(min(1, max(0, (t - _r14[0]) / 1.2))),
                 [(None, 1.0, 1.06, (.5, .45)), ("océano", 1.25, 1.3, (.56, .48))])
    _r14[0] = e14.rel("océano") - 0.6
    e14.capas = [capa(lambda t: F.pin(t, min(1, max(0, (t - _r14[0]) / 1.2))), (1020, 360))]
    e14.pjs = [Pj(14, (300, 1010 - 36 * 5.5), 5.5, [(None, P("visera", lookx=1)), ("Ya no", P("rascar")),
                                                    ("océano", P("susto"))])]
    sc(14, e14, pops=[(at(14, "Buscas"), at(14, "océano"), bocadillo("TU CASA", 54, "izq", (255, 240, 200)), (1080, 220)),
                      (at(14, "océano"), None, T("¡UN OCÉANO!", 150, fill=(120, 200, 255)), (980, 820))],
       shakes=[at(14, "océano")])

    # 15 ---- el vídeo de este canal
    arch = F.archivo()
    e15 = Escena(15, arch, [(None, 1.05, 1.1, (.5, .55)), ("vídeo", 1.2, 1.25, (.5, .4)), ("este", 1.35, 1.4, (.5, .38))])
    t_v = e15.rel("vídeo")
    e15.capas = [capa(lambda t: F.pantalla_holo(t), (580, 150), t0=t_v, pop=True)]
    h15, w15 = andar(0, t_v - 0.2, -100, 420, 1000 - 36 * 6)
    e15.pjs = [Pj(15, h15, 6, [(None, P("idle", lookx=1)), ("vídeo", P("susto", lookx=1, looky=-0.6)),
                               ("este", P("senalar", aR1=130, lookx=1, looky=-0.8, mouth="open", open=0.8))], mod=w15)]
    sc(15, e15, pops=[(at(15, "este"), None, T("¿ESTE CANAL?", 140), (1000, 720))], shakes=[at(15, "este")])

    # 16 ---- un comentario para ti
    card0 = F.comentario("SI ALGUIEN DEL FUTURO VE ESTO...\n¡HOLA! NO TE OLVIDES\nDE NOSOTROS.", "kurioso_2026", "hace 1000 años")
    card = card0.resize((int(card0.width * 1.35), int(card0.height * 1.35)), Image.LANCZOS)
    e16 = Escena(16, arch, [(None, 1.0, 1.05, (.5, .5))],
                 capas=[capa(lambda t: F.pantalla_holo(t, q=0.5), (580, 150))])
    e16.pantalla = [lambda fr, t, to, k: comp(fr, _pop(card, t - e16.rel("comentario") + 0.2), 1020 - card.width / 2 + 120,
                                              430 - card.height / 2)]
    e16.pjs = [Pj(16, (330, 1000 - 36 * 6), 6, [(None, P("idle", lookx=1, looky=-0.5, mouth="smile")),
                                                ("comentario", P("idle", lookx=1, looky=-0.3, lid=-0.2, mouth="open",
                                                                 open=0.5)),
                                                ("Escrito", P("idle", lookx=1, lid=0.25, mouth="grin", aL1=-40, aL2=120,
                                                              aR1=40, aR2=-120))])]
    sc(16, e16, pops=[(at(16, "Escrito"), None, T("PARA TI", 130), (1250, 820))])

    # 17 ---- CTA
    def halo(world, t):
        cx, cy = 1450, 560
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        dh = ImageDraw.Draw(lay)
        for k in range(16):
            a = math.radians(k * 22.5 + t * 12)
            dh.polygon([(cx, cy), (cx + 1400 * math.cos(a - 0.09), cy + 1400 * math.sin(a - 0.09)),
                        (cx + 1400 * math.cos(a + 0.09), cy + 1400 * math.sin(a + 0.09))], fill=(255, 230, 120, 70))
        world.alpha_composite(lay.filter(ImageFilter.GaussianBlur(8)))
    e17 = Escena(17, calle, [(None, 1.0, 1.05, (.5, .5))], capas=[islas, coches, halo])
    e17.pjs = [Pj(17, (1450, 900 - 36 * 7), 7, [(None, P("saludo", mouth="grin")), ("Qué", P("senalar_izq", lookx=-1)),
                                                ("Te leo", P("senalar_izq", mouth="grin", lookx=-0.3)),
                                                ("comentarios", P("brazos_arriba", mouth="grin"))],
                  mod=wave_arm(0, 1.6))]
    e17.pjs[0].bounces = [0.05, 1.3]
    sc(17, e17, pops=[(STARTS[16] + 0.2, None, badge_sprite("AÑO 3026", 80), (120, 80)),
                      (at(17, "Qué"), None, T("¿Y TÚ QUÉ HARÍAS?", 120, fill=WHITE), (90, 560)),
                      (at(17, "comentarios", d=-0.3), None, T("¡COMENTA!", 130), (240, 760))])
    return S


_r14 = [0.0]
_MAPAS = {}


def _mapa(q):
    k = round(q * 12)
    if k not in _MAPAS:
        _MAPAS[k] = F.mapa(k / 12)
    return _MAPAS[k]


_TAR = []


def _tarima():
    if not _TAR:
        im = Image.new("RGBA", (800, 120), (0, 0, 0, 0))
        d = ImageDraw.Draw(im)
        d.rounded_rectangle((0, 10, 800, 110), 20, fill=(90, 60, 140, 255), outline=INK, width=8)
        d.line((20, 40, 780, 40), fill=(90, 240, 255, 255), width=6)
        _TAR.append(im)
    return _TAR[0]


def _pop(im, q):
    s = ease_pop(q)
    if s < 0.02:
        return Image.new("RGBA", (1, 1), (0, 0, 0, 0))
    sq = squash(q - 0.15)
    return im.resize((max(1, int(im.width * s * (1 + sq))), max(1, int(im.height * s * (1 - sq)))), Image.BILINEAR)


# ----------------------------------------------------------------- audio
def build_audio(path):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", "voz.mp3", "-f", "s16le", "-ac", "1", "-ar",
                          str(AU.SR), "-"], capture_output=True, check=True).stdout
    vo = np.frombuffer(raw, np.int16).astype(float) / 32768
    n = int(DUR * AU.SR)
    vo = np.pad(vo, (0, max(0, n - len(vo))))[:n]
    vo *= 0.92 / (np.max(np.abs(vo)) or 1)
    mus = AU.music(DUR, bpm=110) * 0.3
    t = np.arange(n) / AU.SR
    sad0, sad1 = STARTS[12], STARTS[14]  # tramo melancólico
    mus *= 1 - 0.75 * np.clip((t - sad0) / 1.0, 0, 1) * np.clip((sad1 - t) / 0.5, 0, 1)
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
    add(wt(1, "mil"), "powerdown", 0.6)
    add(wt(3, "Abres"), "chime", 0.6)
    add(wt(9, "estornudo") + 0.2, "crash", 0.5)
    add(wt(9, "cura"), "powerup", 0.6)
    add(wt(14, "océano"), "crash", 0.6)
    add(wt(15, "vídeo"), "chime", 0.6)
    mix = np.tanh((vo + mus + fx * (1 - 0.3 * env)) * 1.05) * 0.95
    fade = int(1.0 * AU.SR)
    mix[-fade:] *= np.linspace(1, 0, fade)
    pcm = (mix * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(AU.SR)
        w.writeframes(np.repeat(pcm[:, None], 2, axis=1).tobytes())


OUT = "dormir_1000_anos.mp4"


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
                    "-movflags", "+faststart", OUT], check=True)
    print("OK", OUT, round(DUR, 1), "s")


if __name__ == "__main__":
    main()
