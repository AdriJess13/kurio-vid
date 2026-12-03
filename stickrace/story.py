"""Formato 'historia': un stickman (KURIO) en un escenario + tarjetas con datos + narrador.

Sirve para curiosidades, "¿qué pasaría si...?", tests con cuenta atrás y psicología.
Cada escena es un dict:
    say         texto del narrador (subtítulos sincronizados)
    line        frase de KURIO (bocadillo + su voz)
    line_first  KURIO habla antes que el narrador
    pose        "stand" | ("sit", {"sleep": True}) ...
    card        tarjeta (ver draw_card)
    countdown   segundos de cuenta atrás tras hablar (tests)
    dark        escenario de noche
    sfx         lista de efectos al empezar la escena
    hold        pausa extra al final
"""
import math
import os
import random
import subprocess
import tempfile

import cairo

from . import audio
from . import engine as E
from .engine import (DT, FPS, H, W, Race, Runner, badge, clamp, draw_star, draw_stick, ease_back, font,
                     hexc, mix, rgba, rrect, smooth, text, wob)

KAITO = "Xf1lzg1ngc3CJAUFvDYd"  # voz de KURIO
ENZO = "4L2A19qwD3pMcNlt484F"  # narrador curiosidades / tests
CARMELO = "5egO01tkUjEzu7xSSE8M"  # narrador psicología

STAGE = (40, 330, 1000, 1290)  # x, y, w, h  (y1 = 1620)
GROUND = 1545
HX, HS = 330, 1.45  # posición y escala del protagonista
HX2 = 760  # posición del rival (si lo hay), mirando hacia la izquierda
CARD_Y, CARD_W = 372, 880
GREEN, RED, ORANGE = hexc("#38c98a"), hexc("#ff5a5f"), hexc("#ff8a3d")


def wrap_t(ctx, s, size, maxw, title=True):
    font(ctx, size, title=title)
    out = []
    for para in s.split("\n"):
        cur = ""
        for w in para.split():
            test = (cur + " " + w).strip()
            if cur and ctx.text_extents(test).x_advance > maxw:
                out.append(cur)
                cur = w
            else:
                cur = test
        out.append(cur)
    return out


def chunk_caption(s, maxc=30):
    """Parte una frase larga en trozos cortos para subtítulos tipo Shorts."""
    words, chunks, cur = s.split(), [], ""
    for w in words:
        test = (cur + " " + w).strip()
        if cur and len(test) > maxc:
            chunks.append(cur)
            cur = w
        else:
            cur = test
            if len(cur) >= 18 and cur[-1] in ",.:;?!":
                chunks.append(cur)
                cur = ""
    if cur:
        chunks.append(cur)
    return chunks


# ------------------------------------------------------------------- iconos
def _pen(ctx, w=5, a=1.0):
    ctx.set_line_width(w)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    rgba(ctx, E.PENCIL, a)


def _fs(ctx, col, w=5):
    rgba(ctx, col)
    ctx.fill_preserve()
    _pen(ctx, w)
    ctx.stroke()


def draw_icon(ctx, name, cx, cy, s, t, bg=(1, 1, 1, 1)):
    ctx.save()
    ctx.translate(cx, cy)
    if name == "question":
        ctx.arc(0, 0, s, 0, 2 * math.pi)
        _fs(ctx, hexc("#ffd23f"))
        text(ctx, "?", 0, s * 0.5, s * 1.9, E.PENCIL, title=True)
    elif name == "clock":
        ctx.arc(0, 0, s, 0, 2 * math.pi)
        _fs(ctx, hexc("#fff4d6"))
        _pen(ctx, 4)
        for k in range(12):
            a = k * math.pi / 6
            ctx.move_to(math.cos(a) * s * 0.78, math.sin(a) * s * 0.78)
            ctx.line_to(math.cos(a) * s * 0.9, math.sin(a) * s * 0.9)
        ctx.stroke()
        for ln, sp, w in ((0.5, 0.4, 7), (0.75, 4.0, 5)):
            a = t * sp - math.pi / 2
            _pen(ctx, w)
            ctx.move_to(0, 0)
            ctx.line_to(math.cos(a) * s * ln, math.sin(a) * s * ln)
            ctx.stroke()
    elif name == "brain":
        for side in (-1, 1):
            ctx.new_path()
            for q in range(0, 41):
                a = -math.pi / 2 + side * q * math.pi / 40
                rr = s * (0.85 + 0.08 * math.sin(q * 1.3))
                (ctx.move_to if q == 0 else ctx.line_to)(side * 6 + math.cos(a) * rr * 0.62 + side * s * 0.32,
                                                       math.sin(a) * rr * 0.78)
            ctx.close_path()
            _fs(ctx, hexc("#ffb3c7"))
        _pen(ctx, 3.5, 0.8)
        for side in (-1, 1):
            for k in range(3):
                y = -s * 0.4 + k * s * 0.35
                ctx.move_to(side * s * 0.15, y)
                ctx.curve_to(side * s * 0.45, y - 18, side * s * 0.55, y + 22, side * s * 0.85, y)
            ctx.stroke()
    elif name == "bed":
        rrect(ctx, -s * 1.2, -s * 0.1, s * 2.4, s * 0.55, 10)
        _fs(ctx, hexc("#c9a27a"))
        rrect(ctx, -s * 1.25, -s * 0.75, s * 0.28, s * 1.5, 8)
        _fs(ctx, hexc("#a87b52"))
        rrect(ctx, -s * 0.95, -s * 0.38, s * 0.6, s * 0.3, 14)
        _fs(ctx, (1, 1, 1, 1))
        rrect(ctx, -s * 0.3, -s * 0.4, s * 1.5, s * 0.36, 12)
        _fs(ctx, hexc("#6fb7ff"))
        for i in range(3):
            ph = (t * 0.6 + i / 3) % 1
            text(ctx, "z", -s * 0.5 + ph * s * 0.9, -s * 0.55 - ph * s * 0.8, 30 + ph * 30,
                 (E.PENCIL[0], E.PENCIL[1], E.PENCIL[2], 1 - ph))
    elif name == "eye":
        ctx.move_to(-s * 1.15, 0)
        ctx.curve_to(-s * 0.5, -s * 0.85, s * 0.5, -s * 0.85, s * 1.15, 0)
        ctx.curve_to(s * 0.5, s * 0.85, -s * 0.5, s * 0.85, -s * 1.15, 0)
        _fs(ctx, (1, 1, 1, 1))
        ctx.arc(0, 0, s * 0.42, 0, 2 * math.pi)
        _fs(ctx, hexc("#b07cff"))
        _pen(ctx, 3)
        ctx.new_path()
        for q in range(60):
            a = q * 0.35 + t * 6
            rr = q / 60 * s * 0.38
            (ctx.move_to if q == 0 else ctx.line_to)(math.cos(a) * rr, math.sin(a) * rr)
        ctx.stroke()
    elif name == "trophy":
        ctx.move_to(-s * 0.7, -s * 0.8)
        ctx.line_to(s * 0.7, -s * 0.8)
        ctx.curve_to(s * 0.7, s * 0.1, s * 0.3, s * 0.35, 0, s * 0.35)
        ctx.curve_to(-s * 0.3, s * 0.35, -s * 0.7, s * 0.1, -s * 0.7, -s * 0.8)
        _fs(ctx, hexc("#ffd23f"))
        _pen(ctx, 5)
        for side in (-1, 1):
            ctx.new_sub_path()
            ctx.arc(side * s * 0.75, -s * 0.45, s * 0.25, side * -math.pi / 2 if side > 0 else math.pi / 2,
                    math.pi / 2 if side > 0 else 3 * math.pi / 2)
            ctx.stroke()
        ctx.rectangle(-s * 0.12, s * 0.35, s * 0.24, s * 0.35)
        _fs(ctx, hexc("#ffd23f"))
        rrect(ctx, -s * 0.5, s * 0.68, s, s * 0.25, 6)
        _fs(ctx, hexc("#c9a27a"))
    elif name == "moon":
        ctx.arc(0, 0, s, 0, 2 * math.pi)
        _fs(ctx, hexc("#ffe58a"))
        ctx.arc(s * 0.45, -s * 0.25, s * 0.85, 0, 2 * math.pi)
        rgba(ctx, bg)
        ctx.fill()
        for (x, y, r) in ((s * 1.2, -s * 0.6, 14), (s * 1.0, s * 0.6, 10), (-s * 1.4, -s * 0.7, 9)):
            draw_star(ctx, x, y, r * (1 + 0.2 * math.sin(t * 4 + x)), hexc("#ffd23f"))
    elif name == "earth":
        tilt = math.radians(23) + 0.35 * math.sin(t * 2.2)
        ctx.arc(0, 0, s, 0, 2 * math.pi)
        _fs(ctx, hexc("#6fb7ff"))
        ctx.save()
        ctx.arc(0, 0, s - 3, 0, 2 * math.pi)
        ctx.clip()
        rgba(ctx, hexc("#5fcf7a"))
        for (x, y, r) in ((-0.35, -0.3, 0.38), (0.4, 0.25, 0.32), (-0.1, 0.55, 0.22), (0.45, -0.5, 0.2)):
            ctx.new_sub_path()
            ctx.arc(s * x + (t * 20 % (s * 2)) - s, s * y, s * r, 0, 2 * math.pi)
            ctx.new_sub_path()
            ctx.arc(s * x + (t * 20 % (s * 2)) + s, s * y, s * r, 0, 2 * math.pi)
        ctx.fill()
        ctx.restore()
        ctx.arc(0, 0, s, 0, 2 * math.pi)
        _pen(ctx, 5)
        ctx.stroke()
        _pen(ctx, 5)
        ctx.set_dash([12, 8])
        ctx.move_to(-math.sin(tilt) * s * 1.45, -math.cos(tilt) * s * 1.45)
        ctx.line_to(math.sin(tilt) * s * 1.45, math.cos(tilt) * s * 1.45)
        ctx.stroke()
        ctx.set_dash([])
    elif name == "wave":
        for k, col in enumerate(("#9fd3ff", "#6fb7ff", "#3f8fe0")):
            y = -s * 0.5 + k * s * 0.45
            ctx.move_to(-s * 1.2, y + s * 0.5)
            for q in range(25):
                x = -s * 1.2 + q * s * 0.1
                ctx.line_to(x, y + math.sin(q * 0.5 + t * 3 + k) * s * 0.15)
            ctx.line_to(s * 1.2, y + s * 0.5)
            ctx.close_path()
            _fs(ctx, hexc(col), 4)
    elif name == "fish":
        b = math.sin(t * 6) * 0.15
        ctx.save()
        ctx.rotate(b * 0.3)
        ctx.move_to(s * 0.55, 0)
        ctx.line_to(s * 1.15, -s * 0.45 + b * s)
        ctx.line_to(s * 1.15, s * 0.45 + b * s)
        ctx.close_path()
        _fs(ctx, hexc("#ff8a3d"))
        ctx.save()
        ctx.scale(1, 0.6)
        ctx.arc(0, 0, s * 0.8, 0, 2 * math.pi)
        ctx.restore()
        _fs(ctx, hexc("#ffb36b"))
        ctx.arc(-s * 0.4, -s * 0.1, 7, 0, 2 * math.pi)
        rgba(ctx, E.PENCIL)
        ctx.fill()
        ctx.restore()
    elif name == "bulb":
        on = 0.5 + 0.5 * math.sin(t * 5)
        _pen(ctx, 5, 0.4 + 0.5 * on)
        for k in range(8):
            a = -math.pi + k * math.pi / 7
            ctx.move_to(math.cos(a) * s * 1.0, -s * 0.2 + math.sin(a) * s * 1.0)
            ctx.line_to(math.cos(a) * s * 1.3, -s * 0.2 + math.sin(a) * s * 1.3)
        ctx.stroke()
        ctx.arc(0, -s * 0.2, s * 0.72, math.pi * 0.8, math.pi * 2.2)
        ctx.line_to(s * 0.32, s * 0.6)
        ctx.line_to(-s * 0.32, s * 0.6)
        ctx.close_path()
        _fs(ctx, hexc("#ffe066"))
        rrect(ctx, -s * 0.34, s * 0.6, s * 0.68, s * 0.35, 6)
        _fs(ctx, hexc("#bbbbbb"))
    elif name == "test":
        ctx.save()
        ctx.rotate(-0.06)
        ctx.rectangle(-s * 0.8, -s, s * 1.6, s * 2)
        _fs(ctx, (1, 1, 1, 1))
        _pen(ctx, 3, 0.6)
        for k in range(5):
            ctx.move_to(-s * 0.55, -s * 0.6 + k * s * 0.32)
            ctx.line_to(s * 0.55, -s * 0.6 + k * s * 0.32)
        ctx.stroke()
        text(ctx, "?", s * 0.45, s * 0.85, s * 1.1, RED, title=True)
        ctx.restore()
    elif name == "fridge":
        rrect(ctx, -s * 0.65, -s * 1.0, s * 1.3, s * 2.0, 14)
        _fs(ctx, hexc("#dff1ff"))
        _pen(ctx, 5)
        ctx.move_to(-s * 0.65, -s * 0.3)
        ctx.line_to(s * 0.65, -s * 0.3)
        ctx.move_to(s * 0.45, -s * 0.75)
        ctx.line_to(s * 0.45, -s * 0.5)
        ctx.move_to(s * 0.45, -s * 0.05)
        ctx.line_to(s * 0.45, s * 0.35)
        ctx.stroke()
        text(ctx, "?", -s * 1.05, -s * 0.3 + math.sin(t * 4) * 8, 60, RED, title=True)
    elif name == "tv":
        _pen(ctx, 5)
        ctx.move_to(-s * 0.4, -s * 1.05)
        ctx.line_to(0, -s * 0.7)
        ctx.line_to(s * 0.4, -s * 1.05)
        ctx.stroke()
        rrect(ctx, -s * 1.2, -s * 0.7, s * 2.4, s * 1.5, 16)
        _fs(ctx, hexc("#555a6e"))
        rrect(ctx, -s * 1.02, -s * 0.54, s * 2.04, s * 1.18, 10)
        k = int(t * 2) % 3
        _fs(ctx, hexc(("#ff8a3d", "#6fb7ff", "#b07cff")[k]), 3)
        ctx.move_to(-s * 0.2, -s * 0.25)
        ctx.line_to(s * 0.3, 0.05 * s)
        ctx.line_to(-s * 0.2, s * 0.35)
        ctx.close_path()
        rgba(ctx, (1, 1, 1, 0.9))
        ctx.fill()
    elif name == "snow":
        _pen(ctx, 7)
        rgba(ctx, hexc("#3f8fe0"))
        ctx.rotate(t * 0.6)
        for k in range(6):
            a = k * math.pi / 3
            ca, sa = math.cos(a), math.sin(a)
            ctx.move_to(0, 0)
            ctx.line_to(ca * s, sa * s)
            for d in (0.55, 0.8):
                px, py = ca * s * d, sa * s * d
                for side in (-1, 1):
                    b = a + side * 0.7
                    ctx.move_to(px, py)
                    ctx.line_to(px + math.cos(b) * s * 0.25, py + math.sin(b) * s * 0.25)
        ctx.stroke()
    elif name == "sneeze":
        k = 1 + 0.08 * math.sin(t * 9)
        ctx.scale(k, k)
        ctx.new_path()
        for q in range(25):
            a = q * 2 * math.pi / 24
            rr = s * (1.05 if q % 2 else 0.75)
            (ctx.move_to if q == 0 else ctx.line_to)(math.cos(a) * rr * 1.3, math.sin(a) * rr)
        ctx.close_path()
        _fs(ctx, hexc("#ffd23f"))
        text(ctx, "¡ACHÍS!", 0, 16, 46, E.PENCIL, title=True)
    elif name == "vs":
        ctx.arc(0, 0, s, 0, 2 * math.pi)
        _fs(ctx, hexc("#ffd23f"))
        text(ctx, "VS", 0, s * 0.35, s * 1.1, E.PENCIL, title=True)
    elif name == "heart":
        ctx.move_to(0, s * 0.8)
        ctx.curve_to(-s * 1.4, -s * 0.2, -s * 0.6, -s * 1.2, 0, -s * 0.45)
        ctx.curve_to(s * 0.6, -s * 1.2, s * 1.4, -s * 0.2, 0, s * 0.8)
        _fs(ctx, hexc("#ff5a7a"))
    ctx.restore()


def draw_check(ctx, x, y, s, col):
    _pen(ctx, 9)
    rgba(ctx, col)
    ctx.move_to(x - s * 0.5, y)
    ctx.line_to(x - s * 0.1, y + s * 0.4)
    ctx.line_to(x + s * 0.6, y - s * 0.45)
    ctx.stroke()


def draw_cross(ctx, x, y, s, col):
    _pen(ctx, 9)
    rgba(ctx, col)
    ctx.move_to(x - s * 0.4, y - s * 0.4)
    ctx.line_to(x + s * 0.4, y + s * 0.4)
    ctx.move_to(x + s * 0.4, y - s * 0.4)
    ctx.line_to(x - s * 0.4, y + s * 0.4)
    ctx.stroke()


def sketch_rect(ctx, x, y, w, h, t, seed):
    pts = [(x, y), (x + w, y), (x + w, y + h), (x, y + h)]
    ctx.new_path()
    for i, (px, py) in enumerate(pts):
        dx, dy = wob(seed + i, t, 1.6)
        (ctx.move_to if i == 0 else ctx.line_to)(px + dx, py + dy)
    ctx.close_path()


# ------------------------------------------------------------------- vídeo
class Story:
    finish = 0  # para reutilizar Race.draw_lane_paper (sin salida ni meta)

    def __init__(self, slug, series, title, scenes, narrator=ENZO, hero_voice=KAITO, hero_color="#ff8a3d",
                 series_color="#3fa7ff", hero_name="KURIO", rival=None):
        """rival: dict(name, color, voice) para un segundo personaje (escenas con line2 / pose2 / score)."""
        self.hero_name = hero_name
        self.rival = rival
        self.slug = slug
        self.series = series
        self.title = title
        self.scenes = scenes
        self.narrator = narrator
        self.hero_voice = hero_voice
        self.hero_color = hexc(hero_color)
        self.series_color = hexc(series_color)

    # ---------------------------------------------------------- planificación
    def prepare(self):
        from . import voice
        t = 0.5
        self.speech, self.caps, self.bubbles, self.cards = [], [], [], []
        self.sfx, self.countdowns, self.spans, self.log = [], [], [], []
        script, script2, prev_k, appear = [], [], None, 0.0
        self.scores = []
        for i, sc in enumerate(self.scenes):
            s0 = t
            order = sc.get("order") or (["line", "say"] if sc.get("line_first") else ["say", "line", "line2"])
            if "score" in sc:
                self.scores.append((s0 + 0.2, sc["score"]))
            card = sc.get("card")
            if card is not None:
                k = card.get("k", id(card))
                if k != prev_k:
                    appear = s0
                    self.sfx.append((s0, "whoosh", 0.6))
                prev_k = k
                if card.get("state") == "reveal":
                    self.sfx.append((s0 + 0.1, "correct", 1.0))
            for name in sc.get("sfx", ()):
                self.sfx.append((s0, name, 0.9))
            for kind in order:
                s = sc.get(kind)
                if not s:
                    continue
                narr = kind == "say"
                vid = {"say": self.narrator, "line": self.hero_voice}.get(kind) or self.rival["voice"]
                x, d = voice.speak_id(vid, s, narrator=narr)
                self.speech.append((t, x))
                who = "NARRADOR" if narr else (self.hero_name if kind == "line" else self.rival["name"])
                self.log.append((t, d, who, s))
                if narr:
                    chunks = chunk_caption(s)
                    tot = sum(len(c) for c in chunks)
                    cs = t
                    for c in chunks:
                        cd = d * len(c) / tot
                        self.caps.append((cs, cs + cd + 0.15, c))
                        cs += cd
                else:
                    self.bubbles.append((t - 0.05, t + max(d + 0.45, 1.3), s, 0 if kind == "line" else 1))
                    self.sfx.append((t - 0.05, "pop", 0.8))
                t += d + 0.25
            if sc.get("countdown"):
                n = sc["countdown"]
                self.countdowns.append((t, n))
                for k in range(n):
                    self.sfx.append((t + k, "tick", 1.0))
                self.sfx.append((t + n, "beep", 0.9))
                t += n + 0.2
            t += sc.get("hold", 0.35)
            if card is not None:
                self.cards.append((s0, t, card, appear))
            self.spans.append((s0, t, sc.get("dark", False)))
            pose = sc.get("pose", "stand")
            kind, opts = (pose, {}) if isinstance(pose, str) else pose
            dur = t - (0.0 if i == 0 else s0)
            script.append((kind, dur, dict(opts)))
            pose2 = sc.get("pose2", "stand")
            kind2, opts2 = (pose2, {}) if isinstance(pose2, str) else pose2
            script2.append((kind2, dur, dict(opts2)))
        self.dur = t + 0.4
        self.n = int(self.dur * FPS)
        self.hero = Runner(self.hero_name, self.hero_color, script)
        self.hero.simulate(self.n + 2, None)
        self.rival_r = None
        if self.rival:
            self.rival_r = Runner(self.rival["name"], hexc(self.rival["color"]), script2)
            self.rival_r.simulate(self.n + 2, None)
        rnd = random.Random(5)
        self.night_stars = [(rnd.uniform(60, 1020), rnd.uniform(350, 1150), rnd.uniform(5, 11), rnd.uniform(0, 6))
                            for _ in range(28)]

    def darkness(self, t):
        d = 0.0
        for s0, s1, dark in self.spans:
            if dark:
                d = max(d, clamp((t - s0 + 0.5) / 0.5, 0, 1) * clamp((s1 + 0.5 - t) / 0.5, 0, 1))
        return d

    def events(self):
        ev = list(self.sfx) + [(self.dur - 2.0, "chime", 0.8)]
        return [e for e in ev if 0 <= e[0] < self.dur]

    # --------------------------------------------------------------- dibujo
    def draw_frame(self, ctx, f):
        t = f * DT
        rgba(ctx, mix(E.PAPER, (0.9, 0.85, 0.75, 1), 0.25))
        ctx.paint()
        ctx.set_line_width(2)
        rgba(ctx, (0.45, 0.62, 0.88, 0.35))
        for yy in range(60, H, 46):
            ctx.move_to(0, yy)
            ctx.line_to(W, yy)
        ctx.stroke()
        rgba(ctx, (0.9, 0.35, 0.35, 0.5))
        ctx.move_to(18, 0)
        ctx.line_to(18, H)
        ctx.stroke()
        self.draw_header(ctx, t)
        fr = self.hero.frames[min(f, len(self.hero.frames) - 1)]
        x, y, w, h = STAGE
        ctx.save()
        rrect(ctx, x, y, w, h, 30)
        ctx.clip()
        Race.draw_lane_paper(self, ctx, 0, self.hero_color, GROUND, y, y + h, fr["x"] + 5000, t)
        dk = self.darkness(t)
        if dk > 0:
            rgba(ctx, (0.08, 0.1, 0.25, 0.72 * dk))
            ctx.paint()
            for sx, sy, r, ph in self.night_stars:
                draw_star(ctx, sx, sy, r * (0.8 + 0.25 * math.sin(t * 3 + ph)), (1, 0.9, 0.5, dk))
        ctx.save()
        ctx.translate(HX, GROUND)
        ctx.scale(HS, HS)
        ctx.translate(-HX, -GROUND)
        G = draw_stick(ctx, self.hero, fr, HX, GROUND, t)
        ctx.restore()
        heads = [(HX + (G["head"][0] - HX) * HS, GROUND + (G["head"][1] - GROUND) * HS)]
        score = None
        for ts, sc_ in self.scores:
            if t >= ts:
                score = sc_
        if self.rival_r is not None:
            fr2 = self.rival_r.frames[min(f, len(self.rival_r.frames) - 1)]
            ctx.save()
            ctx.translate(HX2, GROUND)
            ctx.scale(-HS, HS)
            ctx.translate(-HX2, -GROUND)
            G2 = draw_stick(ctx, self.rival_r, fr2, HX2, GROUND, t)
            ctx.restore()
            heads.append((HX2 - (G2["head"][0] - HX2) * HS, GROUND + (G2["head"][1] - GROUND) * HS))
            if score is not None:
                cx_ = (HX + HX2) / 2
                bump = 1 + 0.35 * max(0.0, 1 - (t - max(ts for ts, _ in self.scores if ts <= t)) / 0.4)
                ctx.save()
                ctx.translate(cx_, GROUND - 230)
                ctx.scale(bump, bump)
                rrect(ctx, -110, -62, 220, 100, 22)
                _fs(ctx, (1, 1, 1, 1), 5)
                text(ctx, f"{score[0]} - {score[1]}", 0, 14, 84, E.PENCIL, title=True)
                ctx.restore()
            badge(ctx, self.rival["name"], HX2, GROUND + 50, 26, self.rival_r.color, E.INK)
        badge(ctx, self.hero_name, HX, GROUND + 50, 26, self.hero_color, E.INK)
        ctx.restore()
        rrect(ctx, x, y, w, h, 30)
        _pen(ctx, 6)
        ctx.stroke()
        self.draw_card(ctx, t)
        for t0, t1, s, who in self.bubbles:
            if t0 <= t < t1:
                hx_, hy_ = heads[who]
                Race.draw_bubble(self, ctx, s, hx_ + (70 if who == 0 else -70), hy_ - E.HEAD_R * HS - 18,
                                 t - t0, t1 - t, y)
        self.draw_timer(ctx, t)
        self.draw_caption(ctx, t)
        # barra de progreso
        u = clamp(t / self.dur, 0, 1)
        rrect(ctx, 60, 1878, 960, 16, 8)
        rgba(ctx, (1, 1, 1, 0.8))
        ctx.fill_preserve()
        _pen(ctx, 3)
        ctx.stroke()
        if u > 0.01:
            rrect(ctx, 60, 1878, 960 * u, 16, 8)
            rgba(ctx, self.series_color)
            ctx.fill()

    def draw_header(self, ctx, t):
        badge(ctx, self.series, W / 2, 78, 34, self.series_color, (1, 1, 1, 1))
        lines = wrap_t(ctx, self.title, 78, 960)
        size = 78 if len(lines) <= 2 else 64
        lines = wrap_t(ctx, self.title, size, 960)
        y = 190 if len(lines) == 1 else 172
        for i, l in enumerate(lines):
            text(ctx, l, W / 2, y + i * size * 0.95, size, E.PENCIL, title=True)

    def draw_caption(self, ctx, t):
        cur = None
        for c in self.caps:
            if c[0] <= t < c[1]:
                cur = c
        if cur is None:
            return
        t0, t1, s = cur
        sc = 0.9 + 0.1 * ease_back(clamp((t - t0) / 0.18, 0, 1))
        a = smooth(clamp((t1 - t) / 0.12, 0, 1))
        lines = E.wrap(ctx, s, 58, 940)
        ctx.save()
        cy = 1745
        ctx.translate(W / 2, cy)
        ctx.scale(sc, sc)
        ctx.translate(-W / 2, -cy)
        start = cy - (len(lines) - 1) * 34 + 18
        for i, l in enumerate(lines):
            font(ctx, 58)
            lw = ctx.text_extents(l).x_advance
            yy = start + i * 68
            ctx.move_to(W / 2 - lw / 2 - 18, yy - 46)
            ctx.line_to(W / 2 + lw / 2 + 14, yy - 50)
            ctx.line_to(W / 2 + lw / 2 + 18, yy + 12)
            ctx.line_to(W / 2 - lw / 2 - 14, yy + 16)
            ctx.close_path()
            rgba(ctx, (1.0, 0.9, 0.2, 0.75 * a))
            ctx.fill()
            text(ctx, l, W / 2, yy, 58, (E.PENCIL[0], E.PENCIL[1], E.PENCIL[2], a))
        ctx.restore()

    def draw_timer(self, ctx, t):
        for t0, n in self.countdowns:
            if t0 - 0.2 <= t < t0 + n + 0.6:
                cx, cy, r = 830, 1250, 88
                pop = ease_back(clamp((t - t0 + 0.2) / 0.3, 0.01, 1))
                left = max(0.0, n - (t - t0))
                ctx.save()
                ctx.translate(cx, cy)
                ctx.scale(pop, pop)
                ctx.arc(0, 0, r, 0, 2 * math.pi)
                _fs(ctx, (1, 1, 1, 1), 6)
                if left > 0:
                    ctx.move_to(0, 0)
                    ctx.arc(0, 0, r - 12, -math.pi / 2, -math.pi / 2 + 2 * math.pi * left / n)
                    ctx.close_path()
                    rgba(ctx, mix(GREEN, RED, 1 - left / n), 0.55)
                    ctx.fill()
                    num = str(int(math.ceil(left)))
                    k = 1 + 0.25 * max(0, 1 - ((n - left) % 1) / 0.2)
                    text(ctx, num, 0, 36 * k, 110 * k, E.PENCIL, title=True)
                else:
                    text(ctx, "¡YA!", 0, 22, 64, RED, title=True)
                ctx.restore()

    # ---------------------------------------------------------------- tarjetas
    def draw_card(self, ctx, t):
        cur = None
        for c in self.cards:
            if c[0] <= t < c[1] + 0.001:
                cur = c
        if cur is None:
            if self.cards and t >= self.cards[-1][1]:
                cur = self.cards[-1]
            else:
                return
        s0, s1, card, appear = cur
        age = t - appear
        sc = ease_back(clamp(age / 0.35, 0.01, 1))
        idx = self.cards.index(cur)
        rot = (-0.018 if idx % 2 else 0.015) + 0.004 * math.sin(t * 1.5)
        x0 = (W - CARD_W) / 2
        if "q" in card:
            hgt = self.layout_quiz(ctx, card)
        else:
            hgt = self.layout_info(ctx, card)
        ctx.save()
        ctx.translate(W / 2, CARD_Y + 20)
        ctx.scale(sc, sc)
        ctx.rotate(rot)
        ctx.translate(-W / 2, -CARD_Y - 20)
        # sombra + tarjeta
        rrect(ctx, x0 + 10, CARD_Y + 12, CARD_W, hgt, 18)
        rgba(ctx, (0, 0, 0, 0.12))
        ctx.fill()
        sketch_rect(ctx, x0, CARD_Y, CARD_W, hgt, t, idx * 5)
        rgba(ctx, (1, 1, 1, 1))
        ctx.fill_preserve()
        _pen(ctx, 5)
        ctx.stroke()
        # cinta adhesiva
        ctx.save()
        ctx.translate(W / 2, CARD_Y)
        ctx.rotate(-0.05)
        ctx.rectangle(-90, -22, 180, 44)
        rgba(ctx, (1, 0.93, 0.55, 0.75))
        ctx.fill()
        ctx.restore()
        if "q" in card:
            self.draw_quiz(ctx, card, x0, t, age)
        else:
            self.draw_info(ctx, card, x0, t, age)
        ctx.restore()

    def layout_info(self, ctx, card):
        h = 50
        if card.get("icon"):
            h += 210
        if card.get("big"):
            h += 100 * len(wrap_t(ctx, card["big"], 92, CARD_W - 80))
        if card.get("bars"):
            h += 110 * len(card["bars"]) + 10
        if card.get("small"):
            h += 56 * len(E.wrap(ctx, card["small"], 44, CARD_W - 90)) + 10
        return min(h + 20, 680)

    def draw_info(self, ctx, card, x0, t, age):
        y = CARD_Y + 50
        col = hexc(card["color"]) if card.get("color") else self.series_color
        if card.get("icon"):
            draw_icon(ctx, card["icon"], W / 2, y + 95, 82, t)
            y += 210
        if card.get("big"):
            for l in wrap_t(ctx, card["big"], 92, CARD_W - 80):
                text(ctx, l, W / 2, y + 72, 92, col, stroke=E.PENCIL, sw=5, title=True)
                y += 100
        if card.get("bars"):
            y += 10
            for i, (label, val, c) in enumerate(card["bars"]):
                u = smooth(clamp((age - 0.4 - i * 0.5) / 0.9, 0, 1))
                text(ctx, label, x0 + 40, y + 58, 40, E.PENCIL, align="left")
                bx, bw = x0 + 250, CARD_W - 400
                rrect(ctx, bx, y + 18, bw, 56, 12)
                _pen(ctx, 3, 0.5)
                ctx.stroke()
                if u > 0.01:
                    rrect(ctx, bx, y + 18, bw * val / 100 * u, 56, 12)
                    _fs(ctx, hexc(c), 4)
                    text(ctx, str(int(round(val * u))), bx + bw + 75, y + 66, 54, E.PENCIL, title=True)
                y += 110
        if card.get("small"):
            for l in E.wrap(ctx, card["small"], 44, CARD_W - 90):
                text(ctx, l, W / 2, y + 44, 44, E.PENCIL)
                y += 56

    def layout_quiz(self, ctx, card):
        q = E.wrap(ctx, card["q"], 46, CARD_W - 80)
        return 110 + len(q) * 56 + len(card["options"]) * 104 + 20

    def draw_quiz(self, ctx, card, x0, t, age):
        n, total = card.get("num", (1, 3))
        badge(ctx, f"PREGUNTA {n}/{total}", W / 2, CARD_Y + 58, 30, self.series_color, (1, 1, 1, 1))
        y = CARD_Y + 110
        for l in E.wrap(ctx, card["q"], 46, CARD_W - 80):
            text(ctx, l, W / 2, y + 40, 46, E.PENCIL)
            y += 56
        y += 14
        state = card.get("state", "ask")
        for i, opt in enumerate(card["options"]):
            ox, ow, oh = x0 + 60, CARD_W - 120, 86
            fill = (0.97, 0.97, 0.97, 1)
            if state in ("pick", "reveal") and i == card.get("pick"):
                fill = mix(ORANGE, (1, 1, 1, 1), 0.55) if state == "pick" else mix(RED, (1, 1, 1, 1), 0.55)
            if state == "reveal" and i == card["answer"]:
                fill = mix(GREEN, (1, 1, 1, 1), 0.35)
            sketch_rect(ctx, ox, y, ow, oh, t, 40 + i * 4)
            rgba(ctx, fill)
            ctx.fill_preserve()
            _pen(ctx, 4)
            ctx.stroke()
            text(ctx, "ABC"[i] + ")", ox + 30, y + 60, 46, E.PENCIL, align="left", title=True)
            text(ctx, opt, W / 2 + 20, y + 60, 50, E.PENCIL)
            if state in ("pick", "reveal") and i == card.get("pick"):
                if state == "pick":
                    badge(ctx, self.hero_name, ox + ow - 80, y + oh / 2, 24, ORANGE, E.INK)
                else:
                    draw_cross(ctx, ox + ow - 50, y + oh / 2, 44, RED)
            if state == "reveal" and i == card["answer"]:
                draw_check(ctx, ox + ow - 50, y + oh / 2, 50, (0.1, 0.5, 0.25, 1))
            y += 104

    # --------------------------------------------------------------- salida
    def render(self, out_dir, preview_frames=None, style="cuaderno"):
        E.set_style("cuaderno")
        self.prepare()
        os.makedirs(out_dir, exist_ok=True)
        surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        ctx = cairo.Context(surf)
        if preview_frames is not None:
            paths = []
            for tt in preview_frames:
                f = min(self.n - 1, int(tt * FPS))
                self.draw_frame(ctx, f)
                p = os.path.join(out_dir, f"{self.slug}_{tt:05.1f}.png")
                surf.write_to_png(p)
                paths.append(p)
            return paths
        tmp = tempfile.mkdtemp()
        wav = os.path.join(tmp, "a.wav")
        audio.render_audio(wav, self.dur, self.events(), speech=self.speech)
        out = os.path.join(out_dir, f"{self.slug}.mp4")
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}",
               "-r", str(FPS), "-i", "-", "-i", wav, "-c:v", "libx264", "-preset", "medium", "-crf", "20",
               "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for f in range(self.n):
            self.draw_frame(ctx, f)
            surf.flush()
            proc.stdin.write(bytes(surf.get_data()))
        proc.stdin.close()
        proc.wait()
        return out

    def report(self):
        self.prepare()
        for t0, d, who, s in self.log:
            print(f"  {t0:5.1f} ({d:4.1f}s) {who:8s} {s}")
        print(f"[{self.slug}] duración {self.dur:.1f}s")
