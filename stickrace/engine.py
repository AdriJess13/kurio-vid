"""Motor de vídeos de carreras de stickmen comparativas (formato vertical 9:16)."""
import math
import os
import random
import subprocess
import tempfile

import cairo

from . import audio

W, H, FPS = 1080, 1920, 30
DT = 1 / FPS
FONT = "DejaVu Sans"
FONT_TITLE = "DejaVu Sans"
FONT_SCALE = 1.0
INK = (0.04, 0.04, 0.08)
STYLE = "noche"  # "noche" | "cuaderno"
PAPER = (0.984, 0.969, 0.925, 1.0)
PENCIL = (0.16, 0.16, 0.21, 1.0)
FG = (1, 1, 1, 1)  # color de texto principal según estilo


def set_style(name):
    """Cambia el estilo visual global ("noche" o "cuaderno")."""
    global STYLE, FONT, FONT_TITLE, FONT_SCALE, FG
    STYLE = name
    if name == "cuaderno":
        _ensure_fonts()
        FONT, FONT_TITLE, FONT_SCALE, FG = "Patrick Hand", "Permanent Marker", 1.3, PENCIL
    else:
        FONT, FONT_TITLE, FONT_SCALE, FG = "DejaVu Sans", "DejaVu Sans", 1.0, (1, 1, 1, 1)


def _ensure_fonts():
    """Instala las fuentes manuscritas del repo en ~/.fonts si no están."""
    have = subprocess.run(["fc-list"], capture_output=True, text=True).stdout
    if "Patrick Hand" in have and "Permanent Marker" in have:
        return
    import shutil
    src = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "fonts")
    dst = os.path.expanduser("~/.fonts")
    os.makedirs(dst, exist_ok=True)
    for f in os.listdir(src):
        shutil.copy(os.path.join(src, f), dst)
    subprocess.run(["fc-cache", "-f"], capture_output=True)


def wob(i, t, amp=1.8):
    """Desplazamiento 'tembloroso' de dibujo a mano, cambia 8 veces por segundo."""
    if STYLE != "cuaderno":
        return 0.0, 0.0
    k = int(t * 8)
    return amp * math.sin(i * 12.99 + k * 78.23), amp * math.sin(i * 39.35 + k * 11.13)

# Layout
PX0, PW = 30, 1020
PANELS = [(370, 990), (1010, 1630)]  # (y0, y1) de cada carril
GROUND_OFF = 82  # suelo = y1 - GROUND_OFF

# Esqueleto
TORSO, NECK, HEAD_R, THIGH, SHIN, UARM, FARM = 82, 12, 25, 56, 56, 46, 44
LIMB_W = 13


# ----------------------------------------------------------------- utilidades
def hexc(h, a=1.0):
    h = h.lstrip("#")
    return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255, a)


def mix(c1, c2, t):
    return tuple(c1[i] + (c2[i] - c1[i]) * t for i in range(3)) + ((c1[3] if len(c1) > 3 else 1.0),)


def lerp(a, b, t):
    return a + (b - a) * t


def clamp(x, a, b):
    return max(a, min(b, x))


def smooth(t):
    t = clamp(t, 0, 1)
    return t * t * (3 - 2 * t)


def ease_back(t):
    t = clamp(t, 0, 1)
    c1 = 1.9
    return max(0.01, 1 + (c1 + 1) * (t - 1) ** 3 + c1 * (t - 1) ** 2)


def rgba(ctx, c, a=None):
    if len(c) == 3:
        c = c + (1.0,)
    ctx.set_source_rgba(c[0], c[1], c[2], c[3] if a is None else a)


def rrect(ctx, x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    ctx.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    ctx.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2)
    ctx.close_path()


def font(ctx, size, bold=True, title=False):
    if STYLE == "cuaderno":
        ctx.select_font_face(FONT_TITLE if title else FONT, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
        ctx.set_font_size(size * (0.82 if title else FONT_SCALE))
        return
    else:
        ctx.select_font_face(FONT, cairo.FONT_SLANT_NORMAL,
                             cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(size * FONT_SCALE)


def wrap(ctx, text, size, maxw):
    font(ctx, size)
    lines = []
    for para in text.split("\n"):
        cur = ""
        for w in para.split():
            test = (cur + " " + w).strip()
            if cur and ctx.text_extents(test).x_advance > maxw:
                lines.append(cur)
                cur = w
            else:
                cur = test
        lines.append(cur)
    return lines


def text(ctx, s, x, y, size, color, align="center", stroke=None, sw=0, bold=True, title=False):
    font(ctx, size, bold, title)
    ext = ctx.text_extents(s)
    if align == "center":
        x -= ext.x_advance / 2
    elif align == "right":
        x -= ext.x_advance
    ctx.move_to(x, y)
    ctx.text_path(s)
    if stroke is not None:
        ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        ctx.set_line_width(sw)
        rgba(ctx, stroke)
        ctx.stroke_preserve()
    rgba(ctx, color)
    ctx.fill()
    return ext.x_advance


def ridge(x, seed, amp):
    return amp * (
        0.5 * math.sin(x * 0.0021 + seed)
        + 0.3 * math.sin(x * 0.0053 + seed * 2.1)
        + 0.2 * math.sin(x * 0.011 + seed * 3.7)
    )


# --------------------------------------------------------------------- poses
BASE = dict(lean=0.04, thL=0.06, knL=0.08, thR=-0.06, knR=0.08, shL=0.15, elL=0.25, shR=-0.12,
            elR=0.25, rot=0.0, lift=0.0, tilt=0.0, sink=0.0, jx=0.0)
POSE_KEYS = list(BASE)


def p_stand(lt, ph, v, P):
    b = math.sin(lt * 2.6) * 0.03
    return dict(BASE, lean=0.03 + b, shL=0.14 + b, shR=-0.1 - b)


def p_ready(lt, ph, v, P):
    return dict(BASE, lean=0.75, thL=1.25, knL=1.9, thR=-0.15, knR=1.25, shL=-0.5, elL=0.5,
                shR=0.6, elR=0.6, tilt=-0.35)


def _run_leg(p, k):
    th = 0.66 * k * math.sin(p) + 0.08
    kn = 0.3 + 1.45 * k * ((1 + math.cos(p - 0.25)) / 2) ** 2
    return th, kn


def p_run(lt, ph, v, P):
    k = clamp(0.55 + v / 900, 0.55, 1.35)
    thR, knR = _run_leg(ph, k)
    thL, knL = _run_leg(ph + math.pi, k)
    return dict(BASE, lean=0.14 + 0.16 * k, thL=thL, knL=knL, thR=thR, knR=knR,
                shR=-0.85 * k * math.sin(ph) + 0.1, elR=1.45, shL=0.85 * k * math.sin(ph) + 0.1,
                elL=1.45, lift=6 * k * abs(math.sin(ph)))


def p_walk(lt, ph, v, P):
    thR = 0.32 * math.sin(ph)
    thL = 0.32 * math.sin(ph + math.pi)
    knR = 0.1 + 0.55 * max(0, math.sin(ph - 1.2))
    knL = 0.1 + 0.55 * max(0, math.sin(ph + math.pi - 1.2))
    return dict(BASE, lean=0.42, thL=thL, knL=knL, thR=thR, knR=knR, shR=-0.2 * math.sin(ph) + 0.1,
                elR=0.15, shL=0.2 * math.sin(ph) + 0.1, elL=0.15, tilt=0.35)


def p_fall(lt, ph, v, P):
    u = smooth(lt / 0.38)
    fl = math.sin(lt * 30) * 0.3 * (1 - u)
    return dict(BASE, rot=1.48 * u, lean=0.1, thL=-0.4 * u, knL=0.4, thR=-0.9 * u + fl, knR=0.9 * u,
                shL=lerp(0.5, 2.9, u) + fl, elL=0.2, shR=lerp(-0.5, 2.6, u) - fl, elR=0.3, tilt=-0.5 * u)


def p_lie(lt, ph, v, P):
    tw = math.sin(lt * 5) * 0.05
    return dict(BASE, rot=1.5, lean=0.08, thL=-0.25, knL=0.35 + tw, thR=-0.6, knR=1.1, shL=2.95,
                elL=0.1, shR=2.7, elR=0.25, tilt=-0.6)


def p_crash(lt, ph, v, P):
    u = smooth(lt / 0.35)
    return dict(BASE, rot=-1.48 * u, lean=-0.05, thL=0.5 * u, knL=0.3, thR=1.0 * u, knR=0.9 * u,
                shL=lerp(0.4, 1.8, u), elL=0.6, shR=lerp(-0.3, 2.4, u), elR=0.3, tilt=0.3 * u)


def p_lie_back(lt, ph, v, P):
    tw = math.sin(lt * 5) * 0.06
    return dict(BASE, rot=-1.52, lean=-0.03, thL=0.4, knL=0.3, thR=0.9 + tw, knR=1.2 + tw,
                shL=1.6, elL=0.2, shR=2.2, elR=0.3, tilt=0.25)


def p_sit(lt, ph, v, P):
    b = math.sin(lt * 2.0) * 0.03
    return dict(BASE, lean=0.32 + b, thL=1.85, knL=2.45, thR=1.95, knR=2.6, shL=0.9, elL=0.6,
                shR=0.8, elR=0.7, tilt=0.35, sink=4)


def p_sofa(lt, ph, v, P):
    b = math.sin(lt * 1.6) * 0.03
    return dict(BASE, lean=-0.28 + b, thL=1.5, knL=1.45, thR=1.6, knR=1.6, shL=0.1, elL=1.3,
                shR=-0.25, elR=1.8, tilt=0.15)


def p_sulk(lt, ph, v, P):
    b = math.sin(lt * 2.0) * 0.02
    return dict(BASE, lean=0.1 + b, thL=1.85, knL=2.45, thR=1.95, knR=2.6, shL=0.75, elL=1.95,
                shR=0.65, elR=2.05, tilt=-0.2, sink=4)


def p_getup(lt, ph, v, P):
    return dict(BASE, lean=0.25, thL=0.3, knL=0.6, thR=-0.1, knR=0.3, shL=0.5, elL=0.4, shR=0.2, elR=0.4)


def p_brag(lt, ph, v, P):
    w = math.sin(lt * 7) * 0.12
    return dict(BASE, lean=-0.12, thL=0.18, knL=0.05, thR=-0.18, knR=0.05, shR=2.85 + w, elR=0.35,
                shL=-0.55, elL=1.9, tilt=-0.2)


def p_point(lt, ph, v, P):
    w = math.sin(lt * 8) * 0.06
    return dict(BASE, lean=0.0, thL=0.12, knL=0.05, thR=-0.12, knR=0.05, shR=1.6 + w, elR=0.05,
                shL=-0.4, elL=1.9, tilt=0.0)


def p_celebrate(lt, ph, v, P):
    j = abs(math.sin(lt * 6.5))
    w = math.sin(lt * 13) * 0.25
    return dict(BASE, lean=-0.05, thL=0.25 + 0.3 * j, knL=0.3 + 0.8 * j, thR=-0.1 + 0.2 * j,
                knR=0.2 + 0.7 * j, shL=2.75 + w, elL=0.2, shR=2.75 - w, elR=0.2, lift=48 * j, tilt=-0.2)


def p_tremble(lt, ph, v, P):
    return dict(BASE, lean=-0.05, thL=0.3, knL=0.55, thR=0.05, knR=0.5, shL=0.85, elL=2.1, shR=0.7,
                elR=2.2, tilt=0.05, jx=3.0 * math.sin(lt * 75))


def p_jump(lt, ph, v, P):
    d = P.get("_dur", 0.6)
    u = clamp(lt / d, 0, 1)
    base = p_run(lt, ph, v, P)
    return dict(base, lift=150 * math.sin(math.pi * u), thR=1.2, knR=1.6, thL=-0.5, knL=1.4,
                shR=2.4, elR=0.3, shL=-0.9, elL=0.5, lean=0.35)


def p_breathe(lt, ph, v, P):
    u = 0.5 - 0.5 * math.cos(lt * 2.4)
    return dict(BASE, lean=-0.05 * u, shL=0.3 + 1.6 * u, elL=0.3, shR=0.2 + 1.6 * u, elR=0.3,
                tilt=-0.25 * u)


POSES = {
    "stand": (p_stand, dict(look="fwd", mouth="flat")),
    "ready": (p_ready, dict(look="fwd", mouth="flat")),
    "run": (p_run, dict(look="fwd", mouth="flat")),
    "walk": (p_walk, dict(look="fwd", mouth="frown", sweat=True)),
    "fall": (p_fall, dict(look="fwd", mouth="o")),
    "lie": (p_lie, dict(look="fwd", mouth="o", dizzy=True)),
    "crash": (p_crash, dict(look="fwd", mouth="o")),
    "lie_back": (p_lie_back, dict(look="fwd", mouth="o", dizzy=True)),
    "sit": (p_sit, dict(look="fwd", mouth="frown")),
    "sofa": (p_sofa, dict(look="cam", mouth="smile")),
    "sulk": (p_sulk, dict(look="cam", mouth="frown", angry=True)),
    "getup": (p_getup, dict(look="fwd", mouth="flat")),
    "brag": (p_brag, dict(look="cam", mouth="smile")),
    "point": (p_point, dict(look="fwd", mouth="o")),
    "celebrate": (p_celebrate, dict(look="cam", mouth="smile")),
    "tremble": (p_tremble, dict(look="cam", mouth="o", sweat=True)),
    "jump": (p_jump, dict(look="fwd", mouth="o")),
    "breathe": (p_breathe, dict(look="cam", mouth="smile")),
}
MOVING = {"run", "walk", "jump"}


# ------------------------------------------------------------------- runner
class Runner:
    def __init__(self, name, color, script, accessory=None, energy=None, bubbles=(), lose_acc_at=None,
                 dark_text=False):
        self.name = name
        self.color = hexc(color) if isinstance(color, str) else color
        self.accessory = accessory
        self.energy = energy  # lista de (t, valor 0..1)
        self.bubbles = list(bubbles)  # (t0, t1, texto)
        self.lose_acc_at = lose_acc_at
        self.dark_text = dark_text
        self.segs = []
        t = 0.0
        for item in script:
            kind, dur = item[0], item[1]
            P = dict(POSES[kind][1])
            if len(item) > 2:
                P.update(item[2])
            P["_dur"] = dur
            self.segs.append((t, dur, kind, P))
            t += dur

    def energy_at(self, t):
        if not self.energy:
            return None
        e = self.energy
        if t <= e[0][0]:
            return e[0][1]
        for (t0, v0), (t1, v1) in zip(e, e[1:]):
            if t0 <= t <= t1:
                return lerp(v0, v1, smooth((t - t0) / (t1 - t0)))
        return e[-1][1]

    def seg_at(self, t):
        idx = 0
        for i, s in enumerate(self.segs):
            if t >= s[0]:
                idx = i
        return idx

    def simulate(self, n_frames, finish):
        self.frames = []
        x = v = ph = 0.0
        self.win_t = None
        for f in range(n_frames):
            t = f * DT
            if self.win_t is not None:
                kind, P, lt = "celebrate", dict(POSES["celebrate"][1]), t - self.win_t
                start, prev = self.win_t, self.frames[int(self.win_t * FPS) - 1]
                target = 0.0
                v = max(0.0, v - 1600 * DT)
            else:
                i = self.seg_at(t)
                start, dur, kind, P = self.segs[i]
                lt = t - start
                prev = None
                if i > 0 and lt < P.get("blend", 0.22) and f > 0:
                    prev = self.frames[max(0, int(round(start * FPS)) - 1)]
                target = P.get("speed", 0.0) if kind in MOVING else 0.0
                if kind in ("fall",):
                    v *= math.exp(-DT * 4.5)
                elif kind == "crash":
                    if lt < DT * 1.5:
                        v = -260
                    v *= math.exp(-DT * 6)
                elif kind in ("lie", "lie_back"):
                    v *= math.exp(-DT * 12)
                else:
                    acc = P.get("acc", 1500)
                    if v < target:
                        v = min(target, v + acc * DT)
                    else:
                        v = max(target, v - 2200 * DT)
            x += v * DT
            if kind in MOVING:
                ph += 2 * math.pi * (0.7 + abs(v) / 290) * DT
            elif kind != "celebrate":
                ph = lerp(ph, round(ph / math.pi) * math.pi, 0.1)
            fn = POSES[kind][0]
            pose = fn(lt, ph, v, P)
            if prev is not None:
                u = smooth(lt / P.get("blend", 0.22))
                pose = {k: lerp(prev["pose"][k], pose[k], u) for k in POSE_KEYS}
            fr = dict(x=x, v=v, ph=ph, kind=kind, lt=lt, P=P, pose=pose, t=t)
            self.frames.append(fr)
            if self.win_t is None and finish is not None and x >= finish:
                self.win_t = t

    def events(self):
        ev = []
        for start, dur, kind, P in self.segs:
            if kind == "fall":
                ev.append((start + 0.3, "thud", 1.0))
            if kind == "crash":
                ev.append((start, "crash", 1.0))
            if "sfx" in P:
                ev.append((start + P.get("sfx_delay", 0), P["sfx"], P.get("sfx_gain", 1.0)))
        for t0, t1, s in self.bubbles:
            ev.append((t0, "pop", 0.8))
        return ev


# ------------------------------------------------------------------ dibujo
def joints(P):
    s, c = math.sin, math.cos
    hip = (0.0, 0.0)
    lean = P["lean"]
    sh = ((TORSO - 10) * s(lean), -(TORSO - 10) * c(lean))
    neck = (TORSO * s(lean), -TORSO * c(lean))
    ha = lean * 0.6 + P["tilt"] * 0.5
    head = (neck[0] + (NECK + HEAD_R) * s(ha), neck[1] - (NECK + HEAD_R) * c(ha))
    J = dict(hip=hip, sh=sh, neck=neck, head=head)
    for side in "LR":
        th, kn = P["th" + side], P["kn" + side]
        knee = (THIGH * s(th), THIGH * c(th))
        foot = (knee[0] + SHIN * s(th - kn), knee[1] + SHIN * c(th - kn))
        a, e = P["sh" + side], P["el" + side]
        elbow = (sh[0] + UARM * s(a), sh[1] + UARM * c(a))
        hand = (elbow[0] + FARM * s(a + e), elbow[1] + FARM * c(a + e))
        J.update({"knee" + side: knee, "foot" + side: foot, "elbow" + side: elbow, "hand" + side: hand})
    r = P["rot"]
    cr, sr = math.cos(r), math.sin(r)
    return {k: (p[0] * cr - p[1] * sr, p[0] * sr + p[1] * cr) for k, p in J.items()}, ha + r


def draw_stick(ctx, runner, fr, sx, ground, t):
    P = fr["pose"]
    J, head_ang = joints(P)
    low = max(max(p[1] for k, p in J.items() if k != "head"), J["head"][1] + HEAD_R)
    oy = ground - low - P["lift"] + P["sink"]
    ox = sx + P["jx"]
    G = {}
    for i, (k, p) in enumerate(J.items()):
        dx, dy = wob(i + 7 * id(runner) % 13, t)
        G[k] = (ox + p[0] + dx, oy + p[1] + dy)
    col = runner.color
    far = mix(col, INK, 0.38)
    if STYLE == "cuaderno":
        col_body, far = PENCIL, mix(PENCIL, (1, 1, 1, 1), 0.35)
    else:
        col_body = col
    attrs = fr["P"]

    # sombra
    ctx.save()
    ctx.translate(ox + 10, ground + 4)
    ctx.scale(1, 0.18)
    sh_w = 70 if abs(P["rot"]) < 1 else 140
    ctx.arc(0, 0, sh_w * (1 - min(P["lift"], 50) / 120), 0, 2 * math.pi)
    rgba(ctx, (0, 0, 0, 0.35))
    ctx.fill()
    ctx.restore()

    # líneas de velocidad
    if fr["v"] > 520 and fr["kind"] == "run":
        a = clamp((fr["v"] - 520) / 300, 0, 1) * 0.55
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        for i, dy in enumerate((-160, -110, -60)):
            ln = 70 + 40 * ((i * 37 + int(t * 20)) % 3)
            ctx.set_line_width(5)
            rgba(ctx, PENCIL if STYLE == "cuaderno" else col, a)
            ctx.move_to(ox - 70 - i * 15, ground + dy)
            ctx.line_to(ox - 70 - i * 15 - ln, ground + dy)
            ctx.stroke()

    if runner.accessory == "cape":
        draw_cape(ctx, G, fr, t)
    if runner.accessory == "sack" and not (runner.lose_acc_at is not None and t >= runner.lose_acc_at):
        sx_, sy_ = G["sh"]
        draw_sack(ctx, sx_ - 38, sy_ + 18, P["lean"] + P["rot"], t)

    def limb(pts, c, w):
        ctx.move_to(*pts[0])
        for p in pts[1:]:
            ctx.line_to(*p)
        if STYLE == "cuaderno":
            ctx.set_line_width(w - 2)
            rgba(ctx, c)
            ctx.stroke()
            return
        ctx.set_line_width(w + 7)
        rgba(ctx, INK)
        ctx.stroke_preserve()
        ctx.set_line_width(w)
        rgba(ctx, c)
        ctx.stroke()

    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    limb([G["sh"], G["elbowL"], G["handL"]], far, LIMB_W)
    limb([G["hip"], G["kneeL"], G["footL"]], far, LIMB_W)
    limb([G["hip"], G["neck"]], col_body, LIMB_W + 3)
    limb([G["hip"], G["kneeR"], G["footR"]], col_body, LIMB_W)
    if runner.accessory == "headband":
        pass
    # cabeza
    hx, hy = G["head"]
    ctx.arc(hx, hy, HEAD_R + 3.5, 0, 2 * math.pi)
    rgba(ctx, PENCIL if STYLE == "cuaderno" else INK)
    ctx.fill()
    ctx.arc(hx, hy, HEAD_R, 0, 2 * math.pi)
    rgba(ctx, col)
    ctx.fill()
    draw_face(ctx, hx, hy, head_ang, attrs, t)
    draw_accessory(ctx, runner, hx, hy, head_ang, fr, t)
    limb([G["sh"], G["elbowR"], G["handR"]], col_body, LIMB_W)
    if attrs.get("dizzy"):
        for i in range(3):
            a = t * 5 + i * 2.09
            draw_star(ctx, hx + math.cos(a) * 42, hy - 40 + math.sin(a) * 12, 9, hexc("#ffd23f"))
    if attrs.get("sweat"):
        for i in range(2):
            ph = (t * 1.6 + i * 0.5) % 1
            draw_drop(ctx, hx - 30 - i * 12, hy - 12 + ph * 40, 1 - ph)
    if attrs.get("angry"):
        draw_anger(ctx, hx + 24, hy - 30, t)
    if attrs.get("sleep"):
        for i in range(3):
            ph = (t * 0.6 + i / 3) % 1
            text(ctx, "z" if i % 2 else "Z", hx + 20 + ph * 50 + math.sin(ph * 6) * 8, hy - 30 - ph * 90,
                 22 + 14 * ph, (FG[0], FG[1], FG[2], 1 - ph) if STYLE == "cuaderno" else (1, 1, 1, 1 - ph))
    if runner.accessory == "thoughts":
        for i in range(3):
            a = t * 1.8 + i * 2.09
            c = (FG[0], FG[1], FG[2], 0.85)
            text(ctx, "¿y si...?", hx + math.cos(a) * 85, hy - 20 + math.sin(a) * 45, 26, c)
    return G


def draw_sack(ctx, x, y, ang, t):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(ang * 0.6 + math.sin(t * 9) * 0.04)
    ctx.move_to(-6, -52)
    ctx.curve_to(-46, -50, -52, 30, -10, 40)
    ctx.curve_to(30, 46, 40, -20, 10, -50)
    ctx.close_path()
    ctx.set_line_width(5)
    rgba(ctx, PENCIL if STYLE == "cuaderno" else INK)
    ctx.stroke_preserve()
    rgba(ctx, hexc("#9c6b3f"))
    ctx.fill()
    ctx.set_line_width(4)
    rgba(ctx, hexc("#5d3b1e"))
    ctx.move_to(-10, -50)
    ctx.line_to(14, -56)
    ctx.stroke()
    ctx.rotate(-0.15)
    text(ctx, "PASADO", -6, 4, 15, (1, 0.95, 0.85, 1))
    ctx.restore()


def draw_face(ctx, hx, hy, ang, attrs, t):
    ctx.save()
    ctx.translate(hx, hy)
    ctx.rotate(ang)
    look = attrs.get("look", "fwd")
    blink = (t * 0.7 % 3.1) < 0.12
    rgba(ctx, INK)
    if attrs.get("dizzy"):
        ctx.set_line_width(3.5)
        for ex in ((8, -5), (-4, -5)) if look != "cam" else ((-8, -5), (8, -5)):
            for d in (-1, 1):
                ctx.move_to(ex[0] - 4, ex[1] - 4 * d)
                ctx.line_to(ex[0] + 4, ex[1] + 4 * d)
            ctx.stroke()
    else:
        eyes = {"fwd": [(13, -5)], "back": [(-13, -5)], "cam": [(-8, -5), (8, -5)]}[look]
        for ex, ey in eyes:
            if blink:
                ctx.rectangle(ex - 4, ey - 1, 8, 2.5)
            else:
                ctx.arc(ex, ey, 4, 0, 2 * math.pi)
            ctx.fill()
        if attrs.get("angry"):
            ctx.set_line_width(3)
            for ex, ey in eyes:
                ctx.move_to(ex - 6, ey - 9 - (2 if ex < 0 else -2))
                ctx.line_to(ex + 6, ey - 9 + (2 if ex < 0 else -2))
            ctx.stroke()
    mx = {"fwd": 10, "back": -10, "cam": 0}[look]
    ctx.set_line_width(3.2)
    mouth = attrs.get("mouth", "flat")
    if mouth == "smile":
        ctx.arc(mx, 4, 9, 0.25, math.pi - 0.25)
        ctx.stroke()
    elif mouth == "frown":
        ctx.arc(mx, 16, 8, math.pi + 0.4, 2 * math.pi - 0.4)
        ctx.stroke()
    elif mouth == "o":
        ctx.arc(mx, 10, 4.5, 0, 2 * math.pi)
        ctx.fill()
    else:
        ctx.move_to(mx - 6, 9)
        ctx.line_to(mx + 6, 9)
        ctx.stroke()
    ctx.restore()


def draw_crown(ctx, x, y, ang, scale=1.0):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(ang)
    ctx.scale(scale, scale)
    pts = [(-24, 0), (-26, -30), (-12, -14), (0, -36), (12, -14), (26, -30), (24, 0)]
    ctx.move_to(*pts[0])
    for p in pts[1:]:
        ctx.line_to(*p)
    ctx.close_path()
    ctx.set_line_width(4)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    rgba(ctx, INK)
    ctx.stroke_preserve()
    rgba(ctx, hexc("#ffcc2e"))
    ctx.fill()
    for px, c in ((-12, "#e8364b"), (0, "#3fa7ff"), (12, "#e8364b")):
        ctx.arc(px, -7, 3.5, 0, 2 * math.pi)
        rgba(ctx, hexc(c))
        ctx.fill()
    ctx.restore()


def draw_accessory(ctx, runner, hx, hy, ang, fr, t):
    acc = runner.accessory
    if acc == "crown" and not (runner.lose_acc_at is not None and t >= runner.lose_acc_at):
        draw_crown(ctx, hx + math.sin(ang) * (HEAD_R - 4), hy - math.cos(ang) * (HEAD_R - 4), ang)
    elif acc == "flame":
        e = runner.energy_at(t) or 0
        if e > 0.03:
            draw_flame(ctx, hx + math.sin(ang) * HEAD_R, hy - math.cos(ang) * HEAD_R, ang, e, t)
        elif e <= 0.03:
            # humito
            for i in range(3):
                ph = (t * 0.8 + i / 3) % 1
                ctx.arc(hx - 6 + math.sin(ph * 6 + i) * 6, hy - HEAD_R - 10 - ph * 60, 6 + ph * 8, 0, 2 * math.pi)
                rgba(ctx, (0.6, 0.6, 0.65, 0.45 * (1 - ph)))
                ctx.fill()
    elif acc == "headband":
        ctx.save()
        ctx.translate(hx, hy)
        ctx.rotate(ang)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.set_line_width(9)
        rgba(ctx, hexc("#ffffff"))
        ctx.move_to(-HEAD_R + 1, -9)
        ctx.line_to(HEAD_R - 1, -9)
        ctx.stroke()
        flap = math.sin(t * 14) * 6 * clamp(fr["v"] / 300, 0.2, 1)
        ctx.set_line_width(6)
        ctx.move_to(-HEAD_R + 2, -9)
        ctx.curve_to(-HEAD_R - 14, -12 + flap, -HEAD_R - 22, -2 - flap, -HEAD_R - 34, -6 + flap)
        ctx.stroke()
        ctx.restore()
    elif acc == "raincloud":
        cx, cy = hx - 5, hy - HEAD_R - 52 + math.sin(t * 2) * 3
        for i in range(7):
            rx_ = cx - 20 + ((t * 5 + i * 0.37) % 1) * 8 + (i * 11 % 45) - 4
            ph = (t * 2.2 + i * 0.29) % 1
            ry_ = cy + 18 + ph * 55
            ctx.set_line_width(3)
            rgba(ctx, (0.55, 0.75, 1.0, 0.85 * (1 - ph)))
            ctx.move_to(rx_, ry_)
            ctx.line_to(rx_ - 2, ry_ + 9)
            ctx.stroke()
        for dx, dy, r in ((-24, 4, 18), (0, -6, 24), (24, 4, 18), (0, 8, 20)):
            ctx.arc(cx + dx, cy + dy, r + 3, 0, 2 * math.pi)
            rgba(ctx, INK)
            ctx.fill()
        for dx, dy, r in ((-24, 4, 18), (0, -6, 24), (24, 4, 18), (0, 8, 20)):
            ctx.arc(cx + dx, cy + dy, r, 0, 2 * math.pi)
            rgba(ctx, hexc("#6b7385"))
            ctx.fill()
    elif acc == "sparkles":
        for i in range(4):
            a = t * 1.5 + i * math.pi / 2
            ph = (t * 1.3 + i * 0.25) % 1
            r = 6 + 6 * math.sin(ph * math.pi)
            draw_star(ctx, hx + math.cos(a) * 52, hy - 10 + math.sin(a) * 34, r, hexc("#fff4a3"))
    elif acc == "glasses":
        ctx.save()
        ctx.translate(hx, hy)
        ctx.rotate(ang)
        rgba(ctx, INK)
        rrect(ctx, 2, -11, 22, 11, 4)
        ctx.fill()
        ctx.set_line_width(3)
        ctx.move_to(-HEAD_R + 2, -7)
        ctx.line_to(4, -7)
        ctx.stroke()
        ctx.restore()


def draw_flame(ctx, x, y, ang, e, t):
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(ang - 0.25)
    s = 0.45 + 0.85 * e
    for c, k in (("#ff4d1c", 1.0), ("#ffa21c", 0.72), ("#ffe46b", 0.42)):
        f1 = math.sin(t * 17 + k * 5) * 5
        f2 = math.sin(t * 11 + k * 3) * 4
        h = (62 + f1) * s * k
        w = 24 * s * k
        ctx.move_to(-w, 0)
        ctx.curve_to(-w, -h * 0.5, -w * 0.2 + f2, -h * 0.7, f2 - 10 * s, -h)
        ctx.curve_to(w * 0.6, -h * 0.65, w, -h * 0.4, w, 0)
        ctx.close_path()
        rgba(ctx, hexc(c))
        ctx.fill()
    ctx.restore()


def draw_cape(ctx, G, fr, t):
    sx, sy = G["neck"]
    v = clamp(fr["v"] / 450, 0, 1)
    wave = math.sin(t * 12) * 10
    rot = fr["pose"]["rot"]
    tx = sx - 40 - 90 * v
    ty = sy + 110 - 70 * v + wave
    if abs(rot) > 0.8:
        return
    ctx.move_to(sx - 4, sy + 2)
    ctx.curve_to(sx - 30, sy + 30, tx + 20, ty - 30 + wave, tx, ty)
    ctx.line_to(tx + 30 + v * 10, ty + 30 - wave)
    ctx.curve_to(sx - 10, sy + 80, sx + 4, sy + 40, sx + 6, sy + 6)
    ctx.close_path()
    ctx.set_line_width(5)
    ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    rgba(ctx, INK)
    ctx.stroke_preserve()
    rgba(ctx, hexc("#e23b4e"))
    ctx.fill()


def draw_star(ctx, x, y, r, c):
    ctx.move_to(x, y - r)
    for i in range(1, 10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        ctx.line_to(x + math.cos(a) * rr, y + math.sin(a) * rr)
    ctx.close_path()
    rgba(ctx, c)
    ctx.fill()


def draw_drop(ctx, x, y, a):
    ctx.move_to(x, y - 10)
    ctx.curve_to(x + 7, y, x + 7, y + 7, x, y + 7)
    ctx.curve_to(x - 7, y + 7, x - 7, y, x, y - 10)
    rgba(ctx, (0.45, 0.8, 1.0, 0.9 * a))
    ctx.fill()


def draw_anger(ctx, x, y, t):
    s = 1 + 0.15 * math.sin(t * 10)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    ctx.set_line_width(4)
    rgba(ctx, hexc("#ff3b3b"))
    for a in range(4):
        ctx.save()
        ctx.rotate(a * math.pi / 2)
        ctx.move_to(3, -10)
        ctx.curve_to(3, -4, 4, -3, 10, -3)
        ctx.stroke()
        ctx.restore()
    ctx.restore()


# --------------------------------------------------------------- obstáculos
def draw_obstacle(ctx, ob, sx, ground, t, color):
    kind = ob["kind"]
    label = ob.get("label")
    if kind == "hurdle":
        hit = ob.get("hit_t")
        ang = 0.0 if hit is None or t < hit else 1.35 * smooth((t - hit) / 0.3)
        ctx.save()
        ctx.translate(sx + 30, ground)
        ctx.rotate(ang)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        for px in (-30,):
            ctx.set_line_width(9)
            rgba(ctx, INK)
            ctx.move_to(px, 0)
            ctx.line_to(px, -95)
            ctx.stroke()
            ctx.set_line_width(5)
            rgba(ctx, (0.85, 0.85, 0.9))
            ctx.move_to(px, 0)
            ctx.line_to(px, -95)
            ctx.stroke()
        rrect(ctx, -60, -120, 60, 30, 6)
        rgba(ctx, INK)
        ctx.fill()
        for i in range(4):
            ctx.rectangle(-57 + i * 13.5, -117, 13.5, 24)
            rgba(ctx, hexc("#ffffff") if i % 2 == 0 else hexc("#e8364b"))
            ctx.fill()
        ctx.restore()
        if label:
            badge(ctx, label, sx + 15, ground - 150, 26, hexc("#e8364b"))
    elif kind == "wall":
        h = ob.get("h", 300)
        x0 = sx
        rgba(ctx, INK)
        ctx.rectangle(x0 - 4, ground - h - 4, 74, h + 4)
        ctx.fill()
        for row in range(int(h / 30)):
            for col_ in range(3):
                off = 12 if row % 2 else 0
                bx = x0 + col_ * 24 - off
                by = ground - (row + 1) * 30
                ctx.rectangle(max(x0, bx) + 2, by + 2, min(22, x0 + 66 - max(x0, bx)), 26)
                rgba(ctx, hexc("#a8412f") if (row + col_) % 3 else hexc("#8e3526"))
                ctx.fill()
        if label:
            ctx.save()
            ctx.translate(x0 + 33, ground - h / 2)
            ctx.rotate(-math.pi / 2)
            text(ctx, label, 0, 12, 34, (1, 1, 1, 1), stroke=INK, sw=6)
            ctx.restore()
    elif kind == "rock":
        ctx.move_to(sx - 50, ground)
        ctx.curve_to(sx - 55, ground - 60, sx - 10, ground - 80, sx + 20, ground - 62)
        ctx.curve_to(sx + 55, ground - 50, sx + 60, ground - 20, sx + 55, ground)
        ctx.close_path()
        ctx.set_line_width(6)
        rgba(ctx, INK)
        ctx.stroke_preserve()
        rgba(ctx, hexc("#7d8597"))
        ctx.fill()
        if label:
            badge(ctx, label, sx, ground - 110, 26, hexc("#5b6272"))
    elif kind == "sofa":
        c = hexc(ob.get("color", "#7b5cff"))
        dc = mix(c, INK, 0.35)
        rgba(ctx, INK)
        rrect(ctx, sx - 80, ground - 100, 170, 82, 18)
        ctx.fill()
        rgba(ctx, dc)
        rrect(ctx, sx - 98, ground - 165, 30, 150, 14)  # respaldo
        ctx.fill()
        rgba(ctx, c)
        rrect(ctx, sx - 76, ground - 96, 162, 74, 14)
        ctx.fill()
        rgba(ctx, dc)
        rrect(ctx, sx + 70, ground - 120, 32, 100, 14)  # brazo
        ctx.fill()
        rgba(ctx, INK)
        ctx.rectangle(sx - 70, ground - 22, 12, 22)
        ctx.rectangle(sx + 70, ground - 22, 12, 22)
        ctx.fill()
        if label:
            badge(ctx, label, sx, ground - 278, 26, dc)
    elif kind == "sign":
        ctx.set_line_width(8)
        rgba(ctx, INK)
        ctx.move_to(sx, ground)
        ctx.line_to(sx, ground - 170)
        ctx.stroke()
        badge(ctx, label, sx, ground - 190, 28, hexc(ob.get("color", "#2b2d42")))
    elif kind == "crowd":
        chatter = ob.get("chatter", ["bla bla", "¡jaja!", "¿y ese?"])
        for i in range(3):
            fx = sx + i * 95
            fy = ground - 6
            c = (0.55, 0.57, 0.66, 1)
            ctx.set_line_cap(cairo.LINE_CAP_ROUND)
            ctx.set_line_width(8)
            rgba(ctx, c)
            bob = math.sin(t * 6 + i) * 3
            ctx.move_to(fx - 14, fy)
            ctx.line_to(fx, fy - 50)
            ctx.line_to(fx + 14, fy)
            ctx.move_to(fx, fy - 50)
            ctx.line_to(fx, fy - 105 + bob)
            ctx.move_to(fx, fy - 95 + bob)
            ctx.line_to(fx + 30, fy - 120 + bob - (10 if i % 2 else 0))
            ctx.stroke()
            ctx.arc(fx, fy - 122 + bob, 17, 0, 2 * math.pi)
            ctx.fill()
            rgba(ctx, INK)
            ctx.arc(fx - 6, fy - 124 + bob, 2.5, 0, 2 * math.pi)
            ctx.arc(fx + 6, fy - 124 + bob, 2.5, 0, 2 * math.pi)
            ctx.fill()
            if int(t * 1.4 + i * 0.7) % 2 == 0:
                s_ = chatter[i % len(chatter)]
                badge(ctx, s_, fx, fy - 170 - (i % 2) * 34, 20, (1, 1, 1, 0.92), INK)
        if label:
            badge(ctx, label, sx + 95, ground - 250, 24, hexc("#5b6272"))
    elif kind == "shoes":
        # par de zapatillas brillantes
        for i, dx in enumerate((0, 46)):
            x = sx + dx
            rgba(ctx, INK)
            rrect(ctx, x - 4, ground - 30, 48, 30, 10)
            ctx.fill()
            rgba(ctx, hexc("#ffd23f"))
            rrect(ctx, x, ground - 26, 40, 22, 8)
            ctx.fill()
        sp = (math.sin(t * 9) + 1) / 2
        draw_star(ctx, sx + 80, ground - 50, 8 + 6 * sp, (1, 1, 1, 0.9))


def badge(ctx, s, cx, cy, size, bg, fg=(1, 1, 1, 1)):
    font(ctx, size)
    w = ctx.text_extents(s).x_advance + size * 1.0
    h = size * 1.6
    rrect(ctx, cx - w / 2 - 3, cy - h / 2 - 3, w + 6, h + 6, h / 2 + 3)
    rgba(ctx, INK)
    ctx.fill()
    rrect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2)
    rgba(ctx, bg)
    ctx.fill()
    text(ctx, s, cx, cy + size * 0.36, size, fg)
    return w


# ------------------------------------------------------------------- vídeo
class Race:
    def __init__(self, slug, title_a, title_b, a, b, finish, captions=(), moral=(), hook="",
                 obstacles=(), extra_events=(), moral_hold=5.5, cta="¿Y tú cuál eres? Comenta", voiced=True):
        self.slug = slug
        self.hook = hook
        self.runners = [a, b]
        self.finish = finish
        self.captions = list(captions)
        self.moral = list(moral)
        self.obstacles = list(obstacles)
        self.extra_events = list(extra_events)
        self.moral_hold = moral_hold
        self.cta = cta
        self.voiced = voiced
        self.speech = []
        self.moral_reveal = None

    # ---------------------------------------------------------- precomputado
    def prepare(self):
        maxf = FPS * 70
        for r in self.runners:
            r.simulate(maxf, self.finish)
        wins = [(r.win_t, i) for i, r in enumerate(self.runners) if r.win_t is not None]
        if wins:
            self.win_t, self.winner = min(wins)
        else:
            self.win_t, self.winner = 40.0, 0
        # sólo el primero celebra
        for i, r in enumerate(self.runners):
            if i != self.winner and r.win_t is not None:
                r.win_t = None
                r.simulate(maxf, None)
        self.moral_t = self.win_t + 1.7
        self.dur = self.moral_t + self.moral_hold
        if self.voiced:
            self.plan_voice()
        self.n = int(self.dur * FPS)
        # obstáculos con posición relativa a un corredor
        for ob in self.obstacles:
            if "at" in ob:
                ri, t, dx = ob["at"]
                ob["x"] = self.runners[ri].frames[int(t * FPS)]["x"] + dx
        # una cámara por carril que sigue a su corredor
        self.cams = []
        for r in self.runners:
            cams, cam = [], None
            for f in range(self.n):
                target = r.frames[f]["x"] - PW * 0.42
                cam = target if cam is None else cam + (target - cam) * (1 - math.exp(-DT * 6.0))
                cams.append(cam)
            self.cams.append(cams)
        # confeti
        rnd = random.Random(3)
        self.confetti = [
            dict(x=rnd.uniform(0, W), y=rnd.uniform(-500, -20), vy=rnd.uniform(380, 700), sw=rnd.uniform(1, 4),
                 sp=rnd.uniform(-8, 8), c=rnd.choice(["#ff4d6d", "#ffd23f", "#3fa7ff", "#38e09b", "#b07cff", "#ffffff"]),
                 s=rnd.uniform(10, 20))
            for _ in range(170)
        ]
        rnd = random.Random(11)
        self.stars = [(rnd.uniform(0, 3000), rnd.uniform(0, 1), rnd.uniform(1, 2.6), rnd.uniform(0, 6)) for _ in range(70)]

    def plan_voice(self):
        """Coloca cada frase hablada sin solapes y ajusta bocadillos/subtítulos al audio."""
        from . import voice
        lines = []
        for ri, r in enumerate(self.runners):
            for k, (t0, t1, s) in enumerate(r.bubbles):
                lines.append((t0, 1, ri, k, s))
        for k, (t0, t1, s) in enumerate(self.captions):
            lines.append((t0, 0, "n", k, s))
        lines.sort()
        cursor = 0.0
        self.speech, self.shifts = [], []
        new_b = [list(r.bubbles) for r in self.runners]
        cap_start = {}
        for t0, _, who, k, s in lines:
            name = "narrador" if who == "n" else self.runners[who].name
            x, d = voice.speak(name, s)
            st = max(t0, cursor)
            cursor = st + d + 0.15
            self.speech.append((st, x))
            self.shifts.append((t0, st, d, name, s))
            if who == "n":
                cap_start[k] = (st, d)
            else:
                new_b[who][k] = (st - 0.05, st + max(d + 0.5, 1.3), s)
        for ri, r in enumerate(self.runners):
            r.bubbles = new_b[ri]
        caps = []
        order = sorted(cap_start)
        for i, k in enumerate(order):
            st, d = cap_start[k]
            end = st + d + 0.7
            if i + 1 < len(order):
                end = min(end, cap_start[order[i + 1]][0])
            caps.append((st, max(end, st + d + 0.1), self.captions[k][2]))
        self.captions = caps
        # moraleja: cada bloque aparece cuando el narrador lo dice
        self.moral_t = max(self.moral_t, cursor + 0.2)
        mt = self.moral_t + 0.5
        self.moral_reveal = []
        for item in self.moral:
            s = item[0] if isinstance(item, tuple) else item
            x, d = voice.speak("narrador", s)
            self.speech.append((mt, x))
            self.moral_reveal.append(mt - self.moral_t)
            mt += d + 0.35
        self.cta_t = mt - self.moral_t + 0.1
        self.dur = mt + 2.2
        self.n = int(self.dur * FPS)

    def events(self):
        ev = [(0.3, "beep", 1), (0.8, "beep", 1), (1.3, "beep", 1), (1.8, "go", 1)]
        for r in self.runners:
            ev += r.events()
        for t0, t1, _ in self.captions:
            ev.append((t0, "whoosh", 0.7))
        ev.append((self.win_t, "fanfare", 1.0))
        ev.append((self.moral_t, "chime", 1.0))
        ev += self.extra_events
        return [e for e in ev if e[0] < self.dur]

    # --------------------------------------------------------------- render
    def draw_frame(self, ctx, f):
        t = f * DT
        if STYLE == "cuaderno":
            rgba(ctx, mix(PAPER, (0.9, 0.85, 0.75, 1), 0.25))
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
        else:
            rgba(ctx, hexc("#0b0b16"))
            ctx.paint()
        self.draw_header(ctx, f, t)
        for li, r in enumerate(self.runners):
            self.draw_lane(ctx, li, r, f, t, self.cams[li][f])
        self.draw_caption(ctx, t)
        self.draw_countdown(ctx, t)
        if t >= self.win_t:
            self.draw_confetti(ctx, t - self.win_t)
        if t >= self.moral_t:
            self.draw_moral(ctx, t - self.moral_t)

    def draw_header(self, ctx, f, t):
        a, b = self.runners
        # gancho
        if self.hook:
            text(ctx, self.hook, W / 2, 92, 40, (FG[0], FG[1], FG[2], 0.85))
        # título A vs B (auto-ajuste)
        size = 96
        while True:
            font(ctx, size, title=True)
            wa = ctx.text_extents(a.name).x_advance
            wb = ctx.text_extents(b.name).x_advance
            font(ctx, size * 0.55, title=True)
            wv = ctx.text_extents(" vs ").x_advance
            if wa + wb + wv < 990 or size < 40:
                break
            size -= 4
        pulse = 1 + 0.03 * math.sin(t * 4)
        ctx.save()
        ctx.translate(W / 2, 205)
        ctx.scale(pulse, pulse)
        x = -(wa + wb + wv) / 2
        sw_ = 7 if STYLE == "cuaderno" else 10
        sk = PENCIL if STYLE == "cuaderno" else INK
        text(ctx, a.name, x, 0, size, a.color, align="left", stroke=sk, sw=sw_, title=True)
        if STYLE == "cuaderno":
            text(ctx, " vs ", x + wa, -size * 0.12, size * 0.55, PENCIL, align="left", title=True)
        else:
            text(ctx, " vs ", x + wa, -size * 0.12, size * 0.55, (1, 1, 1, 1), align="left", stroke=INK, sw=8)
        text(ctx, b.name, x + wa + wv, 0, size, b.color, align="left", stroke=sk, sw=sw_, title=True)
        ctx.restore()
        # barra de progreso
        y = 305
        x0, x1 = 110, 930
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.set_line_width(12 if STYLE != "cuaderno" else 4)
        rgba(ctx, (1, 1, 1, 0.13) if STYLE != "cuaderno" else PENCIL)
        ctx.move_to(x0, y)
        for i in range(1, 21):
            dx, dy = wob(100 + i, t, 1.2)
            ctx.line_to(x0 + (x1 - x0) * i / 20, y + dy)
        ctx.stroke()
        # bandera
        for i in range(3):
            for j in range(2):
                ctx.rectangle(x1 + 22 + i * 10, y - 22 + j * 10, 10, 10)
                rgba(ctx, (1, 1, 1, 1) if (i + j) % 2 == 0 else INK)
                ctx.fill()
        ctx.set_line_width(4)
        rgba(ctx, FG)
        ctx.move_to(x1 + 22, y - 22)
        ctx.line_to(x1 + 22, y + 18)
        ctx.stroke()
        for i, r in enumerate(self.runners):
            p = clamp(r.frames[f]["x"] / self.finish, 0, 1)
            px = x0 + (x1 - x0) * p
            py = y + (-14 if i == 0 else 14)
            ctx.arc(px, py, 15, 0, 2 * math.pi)
            rgba(ctx, INK)
            ctx.fill()
            ctx.arc(px, py, 12, 0, 2 * math.pi)
            rgba(ctx, r.color)
            ctx.fill()
            text(ctx, r.name[0], px, py + 7, 18, INK)

    def draw_lane(self, ctx, li, r, f, t, cam):
        y0, y1 = PANELS[li]
        ground = y1 - GROUND_OFF
        col = r.color
        ctx.save()
        rrect(ctx, PX0, y0, PW, y1 - y0, 30)
        ctx.clip()
        if STYLE == "cuaderno":
            self.draw_lane_paper(ctx, li, col, ground, y0, y1, cam, t)
        else:
            self.draw_lane_night(ctx, li, col, ground, y0, y1, cam, t)
        # obstáculos de este carril
        for ob in self.obstacles:
            if ob["lane"] == li:
                ox = PX0 + ob["x"] - cam
                if -300 < ox < W + 300:
                    draw_obstacle(ctx, ob, ox, ground, t, col)
        fr = r.frames[f]
        rx = PX0 + fr["x"] - cam
        # accesorio perdido (corona que sale volando)
        if r.lose_acc_at is not None and t >= r.lose_acc_at and r.accessory == "crown":
            lf = int(r.lose_acc_at * FPS)
            x0w = r.frames[lf]["x"] + 30
            dt_ = t - r.lose_acc_at
            vx, vy, gg = 320, -620, 2000
            tl = (-vy) / gg * 2 * 0.86
            tt = min(dt_, tl)
            cx = x0w + vx * tt
            cy = ground - 230 + vy * tt + 0.5 * gg * tt * tt
            ang = 9 * tt if dt_ < tl else 9 * tl
            if dt_ >= tl:
                cy = ground - 8
                ang = 0.25
            draw_crown(ctx, PX0 + cx - cam, cy, ang, 0.9)
        if r.lose_acc_at is not None and t >= r.lose_acc_at and r.accessory == "sack":
            lf = int(r.lose_acc_at * FPS)
            dt_ = min(t - r.lose_acc_at, 0.35)
            cy = ground - 175 + 0.5 * 2600 * dt_ * dt_
            cy = min(cy, ground - 42)
            draw_sack(ctx, PX0 + r.frames[lf]["x"] - 60 - cam, cy, 1.3 * min(1, dt_ / 0.35), t * 0)
        G = draw_stick(ctx, r, fr, rx, ground, t)
        # etiqueta + energía
        tag_y = ground - 335
        if -200 < rx < W + 200:
            tw = badge(ctx, r.name, clamp(rx, PX0 + 140, PX0 + PW - 140), tag_y, 28, col,
                       INK if r.dark_text else (1, 1, 1, 1))
            e = r.energy_at(t)
            if e is not None:
                self.draw_battery(ctx, clamp(rx, PX0 + 140, PX0 + PW - 140) + tw / 2 + 50, tag_y, e)
        # bocadillos
        for t0, t1, s in r.bubbles:
            if t0 <= t < t1:
                self.draw_bubble(ctx, s, rx, tag_y - 34, t - t0, t1 - t, y0)
        # distancia respecto al rival
        other = self.runners[1 - li].frames[f]["x"]
        d = (fr["x"] - other) / 100
        if abs(d) >= 1 and t > 2.2 and -200 < rx < W + 200:
            tx = clamp(rx, PX0 + 140, PX0 + PW - 140) - tw / 2 - 16
            lab = f"{'+' if d > 0 else '-'}{abs(d):.0f} m"
            font(ctx, 26)
            bw = ctx.text_extents(lab).x_advance + 26
            badge(ctx, lab, tx - bw / 2, tag_y, 26, hexc("#38e09b") if d > 0 else hexc("#ff4d5e"),
                  INK if d > 0 else (1, 1, 1, 1))
        ctx.restore()
        # borde del panel
        rrect(ctx, PX0, y0, PW, y1 - y0, 30)
        if STYLE == "cuaderno":
            ctx.set_line_width(7)
            rgba(ctx, col, 0.9)
            ctx.stroke_preserve()
            ctx.set_line_width(2.5)
            rgba(ctx, PENCIL)
            ctx.stroke()
        else:
            ctx.set_line_width(5)
            rgba(ctx, col, 0.85)
            ctx.stroke()

    def draw_lane_night(self, ctx, li, col, ground, y0, y1, cam, t):
        # cielo
        g = cairo.LinearGradient(0, y0, 0, ground)
        top = mix(hexc("#0f1030"), col, 0.12)
        bot = mix(hexc("#232650"), col, 0.32)
        g.add_color_stop_rgb(0, *top[:3])
        g.add_color_stop_rgb(1, *bot[:3])
        ctx.set_source(g)
        ctx.paint()
        # estrellas
        for sx_, sy_, rr, tw in self.stars:
            xx = PX0 + (sx_ - cam * 0.03) % PW
            yy = y0 + 20 + sy_ * (ground - y0 - 220)
            a = 0.4 + 0.4 * math.sin(t * 2 + tw)
            ctx.arc(xx, yy, rr, 0, 2 * math.pi)
            rgba(ctx, (1, 1, 1, a))
            ctx.fill()
        # luna
        ctx.arc(PX0 + PW - 120 - (cam * 0.01) % 50, y0 + 90, 34, 0, 2 * math.pi)
        rgba(ctx, (1, 0.97, 0.85, 0.9))
        ctx.fill()
        # montañas (parallax)
        for par, base, amp, c, seed in ((0.15, ground - 150, 90, mix(top, INK, 0.1), 1.3 + li),
                                        (0.4, ground - 60, 60, mix(bot, INK, 0.45), 4.1 + li)):
            ctx.move_to(PX0, ground)
            for sx in range(0, PW + 21, 20):
                wx = sx + cam * par
                ctx.line_to(PX0 + sx, base - ridge(wx, seed, amp) - amp * 0.5)
            ctx.line_to(PX0 + PW, ground)
            ctx.close_path()
            rgba(ctx, c)
            ctx.fill()
        # árboles cercanos
        par = 0.75
        sp = 420
        k0 = int((cam * par) // sp) - 1
        for k in range(k0, k0 + PW // sp + 3):
            wx = k * sp + (k * 97 % 150)
            sx = PX0 + wx - cam * par
            h = 70 + (k * 53 % 50)
            rgba(ctx, mix(bot, INK, 0.65))
            ctx.rectangle(sx - 5, ground - h, 10, h)
            ctx.fill()
            ctx.arc(sx, ground - h - 22, 36 + (k * 31 % 14), 0, 2 * math.pi)
            ctx.fill()
        # pista
        rgba(ctx, hexc("#c0503f"))
        ctx.rectangle(PX0, ground, PW, y1 - ground)
        ctx.fill()
        rgba(ctx, hexc("#d9654f"))
        ctx.rectangle(PX0, ground, PW, 10)
        ctx.fill()
        rgba(ctx, (1, 1, 1, 0.85))
        ctx.rectangle(PX0, ground + 44, PW, 5)
        ctx.fill()
        # marcas de distancia cada 10 m (1000 px)
        k0 = int(cam // 200) - 1
        for k in range(k0, k0 + PW // 200 + 3):
            sx = PX0 + k * 200 - cam
            rgba(ctx, (1, 1, 1, 0.35))
            ctx.rectangle(sx, ground + 18, 40, 6)
            ctx.fill()
            if k % 5 == 0 and 0 < k * 200 < self.finish:
                text(ctx, f"{k * 2} m", sx + 20, ground + 76, 22, (1, 1, 1, 0.7))
        # salida
        sx = PX0 - cam
        if -50 < sx < W:
            rgba(ctx, (1, 1, 1, 1))
            ctx.rectangle(sx - 4, ground, 8, y1 - ground)
            ctx.fill()
            text(ctx, "SALIDA", sx, ground + 76, 22, (1, 1, 1, 0.9))
        # meta
        fx = PX0 + self.finish - cam
        if -100 < fx < W + 100:
            for i in range(int((y1 - ground) / 14) + 1):
                for j in range(2):
                    ctx.rectangle(fx - 14 + j * 14, ground + i * 14, 14, 14)
                    rgba(ctx, (1, 1, 1, 1) if (i + j) % 2 == 0 else INK)
                    ctx.fill()
            ctx.set_line_width(8)
            rgba(ctx, (0.92, 0.92, 0.95))
            ctx.move_to(fx + 20, ground)
            ctx.line_to(fx + 20, ground - 330)
            ctx.stroke()
            wave = math.sin(t * 6) * 6
            for i in range(4):
                for j in range(3):
                    ctx.rectangle(fx + 24 + i * 22, ground - 330 + j * 22 + wave * (i / 4), 22, 22)
                    rgba(ctx, (1, 1, 1, 1) if (i + j) % 2 == 0 else INK)
                    ctx.fill()
            badge(ctx, "META", fx + 68, ground - 370, 30, hexc("#ffd23f"), INK)

    def draw_lane_paper(self, ctx, li, col, ground, y0, y1, cam, t):
        paper = mix(PAPER, col, 0.07)
        rgba(ctx, paper)
        ctx.paint()
        ctx.set_line_width(2)
        rgba(ctx, (0.45, 0.62, 0.88, 0.3))
        for yy in range(y0 + 40, y1, 46):
            ctx.move_to(PX0, yy)
            ctx.line_to(PX0 + PW, yy)
        ctx.stroke()
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        # sol garabateado
        sx, sy = PX0 + PW - 120, y0 + 95
        ctx.arc(sx, sy, 34, 0, 2 * math.pi)
        rgba(ctx, (1.0, 0.85, 0.25, 0.75))
        ctx.fill_preserve()
        ctx.set_line_width(3.5)
        rgba(ctx, PENCIL)
        ctx.stroke()
        for k in range(10):
            a = k * math.pi / 5 + t * 0.4
            ctx.move_to(sx + math.cos(a) * 44, sy + math.sin(a) * 44)
            ctx.line_to(sx + math.cos(a) * 60, sy + math.sin(a) * 60)
        ctx.stroke()
        # nubes (parallax)
        sp = 560
        k0 = int((cam * 0.15) // sp) - 1
        for k in range(k0, k0 + PW // sp + 3):
            cx = PX0 + k * sp + (k * 131 % 200) - cam * 0.15
            cy = y0 + 70 + (k * 71 % 80)
            for dx, dy, r in ((-34, 6, 22), (0, -8, 30), (36, 6, 22)):
                ctx.new_sub_path()
                ctx.arc(cx + dx, cy + dy, r, 0, 2 * math.pi)
            rgba(ctx, (1, 1, 1, 0.95))
            ctx.fill_preserve()
            ctx.set_line_width(3)
            rgba(ctx, PENCIL, 0.7)
            ctx.stroke()
        # colinas (sólo trazo)
        ctx.set_line_width(3)
        rgba(ctx, PENCIL, 0.45)
        for sx_ in range(0, PW + 21, 20):
            wx = sx_ + cam * 0.35
            yy = ground - 70 - ridge(wx, 2.3 + li, 50) - 25
            (ctx.move_to if sx_ == 0 else ctx.line_to)(PX0 + sx_, yy)
        ctx.stroke()
        # árboles garabato
        sp = 430
        k0 = int((cam * 0.7) // sp) - 1
        for k in range(k0, k0 + PW // sp + 3):
            tx = PX0 + k * sp + (k * 97 % 150) - cam * 0.7
            h = 70 + (k * 53 % 50)
            ctx.set_line_width(5)
            rgba(ctx, PENCIL, 0.75)
            ctx.move_to(tx, ground)
            ctx.line_to(tx, ground - h)
            ctx.stroke()
            r = 34 + (k * 31 % 14)
            ctx.new_path()
            for q in range(0, 37):
                a = q * math.pi / 18
                rr = r + 5 * math.sin(a * 5 + k)
                (ctx.move_to if q == 0 else ctx.line_to)(tx + math.cos(a) * rr, ground - h - 22 + math.sin(a) * rr)
            rgba(ctx, (0.45, 0.8, 0.45, 0.45))
            ctx.fill_preserve()
            ctx.set_line_width(3)
            rgba(ctx, PENCIL, 0.75)
            ctx.stroke()
        # suelo: línea a lápiz + rayado
        ctx.set_line_width(5)
        rgba(ctx, PENCIL)
        for i in range(0, PW // 40 + 2):
            dx, dy = wob(200 + i, t, 1.5)
            (ctx.move_to if i == 0 else ctx.line_to)(PX0 + i * 40, ground + dy)
        ctx.stroke()
        ctx.set_line_width(2.5)
        rgba(ctx, PENCIL, 0.35)
        k0 = int(cam // 34) - 1
        for k in range(k0, k0 + PW // 34 + 3):
            hx = PX0 + k * 34 - cam
            ctx.move_to(hx, ground + 12)
            ctx.line_to(hx - 16, ground + 30)
        ctx.stroke()
        # marcas de distancia
        k0 = int(cam // 1000) - 1
        for k in range(k0, k0 + 3):
            mx = PX0 + k * 1000 - cam
            if 0 < k * 1000 < self.finish:
                text(ctx, f"{k * 10} m", mx, ground + 66, 24, PENCIL)
        # salida (línea discontinua)
        sx = PX0 - cam
        if -50 < sx < W:
            ctx.set_line_width(5)
            rgba(ctx, PENCIL)
            ctx.set_dash([14, 10])
            ctx.move_to(sx, ground - 40)
            ctx.line_to(sx, y1)
            ctx.stroke()
            ctx.set_dash([])
            text(ctx, "SALIDA", sx, ground + 66, 24, PENCIL)
        # meta
        fx = PX0 + self.finish - cam
        if -100 < fx < W + 100:
            for i in range(int((y1 - ground) / 14) + 1):
                for j in range(2):
                    if (i + j) % 2:
                        ctx.rectangle(fx - 14 + j * 14, ground + i * 14, 14, 14)
            rgba(ctx, PENCIL)
            ctx.fill()
            ctx.set_line_width(6)
            ctx.move_to(fx + 20, ground)
            ctx.line_to(fx + 20, ground - 330)
            ctx.stroke()
            wave = math.sin(t * 6) * 6
            ctx.set_line_width(3)
            ctx.rectangle(fx + 24, ground - 330 + wave * 0.3, 88, 66)
            ctx.stroke()
            for i in range(4):
                for j in range(3):
                    if (i + j) % 2:
                        ctx.rectangle(fx + 24 + i * 22, ground - 330 + j * 22 + wave * (i / 4), 22, 22)
            ctx.fill()
            badge(ctx, "META", fx + 68, ground - 370, 30, hexc("#ffd23f"), INK)

    def draw_battery(self, ctx, x, y, e):
        w, h = 74, 34
        rgba(ctx, INK)
        rrect(ctx, x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, 8)
        ctx.fill()
        ctx.rectangle(x + w / 2 + 3, y - 8, 8, 16)
        ctx.fill()
        rgba(ctx, (1, 1, 1, 0.9))
        rrect(ctx, x - w / 2, y - h / 2, w, h, 5)
        ctx.set_line_width(3)
        ctx.stroke()
        c = mix(hexc("#ff3b3b"), hexc("#38e09b"), clamp(e * 1.4 - 0.1, 0, 1))
        if e < 0.2 and int(self._t * 4) % 2 == 0:
            c = hexc("#ff3b3b", 0.3)
        rgba(ctx, c)
        rrect(ctx, x - w / 2 + 4, y - h / 2 + 4, max(3, (w - 8) * e), h - 8, 3)
        ctx.fill()

    def draw_bubble(self, ctx, s, rx, bottom, age, left, y0):
        sc = ease_back(age / 0.28) * smooth(left / 0.15)
        if sc <= 0.01:
            return
        lines = wrap(ctx, s, 34, 520)
        font(ctx, 34)
        tw = max(ctx.text_extents(l).x_advance for l in lines)
        bw, bh = tw + 52, len(lines) * 44 + 30
        cx = clamp(rx, PX0 + 20 + bw / 2, PX0 + PW - 20 - bw / 2)
        ctx.save()
        ctx.translate(rx if PX0 < rx < PX0 + PW else cx, bottom)
        ctx.scale(sc, sc)
        ctx.translate(-(rx if PX0 < rx < PX0 + PW else cx), -bottom)
        top = bottom - 16 - bh
        for pass_ in (0, 1):
            rrect(ctx, cx - bw / 2, top, bw, bh, 24)
            tx = clamp(rx, cx - bw / 2 + 30, cx + bw / 2 - 30)
            ctx.move_to(tx - 14, top + bh - 2)
            ctx.line_to(tx, bottom)
            ctx.line_to(tx + 14, top + bh - 2)
            ctx.close_path()
            if pass_ == 0:
                ctx.set_line_width(9)
                ctx.set_line_join(cairo.LINE_JOIN_ROUND)
                rgba(ctx, INK)
                ctx.stroke()
            else:
                rgba(ctx, (1, 1, 1, 1))
                ctx.fill()
        for i, l in enumerate(lines):
            text(ctx, l, cx, top + 50 + i * 44, 34, INK)
        ctx.restore()

    def draw_offscreen(self, ctx, r, y, s):
        font(ctx, 28)
        w = ctx.text_extents(s).x_advance + 36
        rrect(ctx, PX0 + 16, y - 26, w, 52, 26)
        rgba(ctx, INK, 0.8)
        ctx.fill()
        text(ctx, s, PX0 + 34, y + 10, 28, r.color, align="left")

    def draw_caption(self, ctx, t):
        for t0, t1, s in self.captions:
            if t0 <= t < t1:
                age, left = t - t0, t1 - t
                sc = ease_back(age / 0.3)
                a = smooth(left / 0.2)
                lines = wrap(ctx, s, 56, 960)
                ctx.save()
                cy = 1775
                ctx.translate(W / 2, cy)
                ctx.scale(sc, sc)
                ctx.translate(-W / 2, -cy)
                start = cy - (len(lines) - 1) * 33 + 18
                for i, l in enumerate(lines):
                    if STYLE == "cuaderno":
                        font(ctx, 56)
                        lw = ctx.text_extents(l).x_advance
                        yy = start + i * 66
                        ctx.move_to(W / 2 - lw / 2 - 18, yy - 44)
                        ctx.line_to(W / 2 + lw / 2 + 14, yy - 48)
                        ctx.line_to(W / 2 + lw / 2 + 18, yy + 12)
                        ctx.line_to(W / 2 - lw / 2 - 14, yy + 16)
                        ctx.close_path()
                        rgba(ctx, (1.0, 0.9, 0.2, 0.7 * a))
                        ctx.fill()
                        text(ctx, l, W / 2, yy, 56, (PENCIL[0], PENCIL[1], PENCIL[2], a))
                    else:
                        text(ctx, l, W / 2, start + i * 66, 56, (1, 1, 1, a), stroke=(0, 0, 0, a), sw=12)
                ctx.restore()

    def draw_countdown(self, ctx, t):
        seq = [(0.3, "3"), (0.8, "2"), (1.3, "1"), (1.8, "¡YA!")]
        for i, (t0, s) in enumerate(seq):
            t1 = seq[i + 1][0] if i + 1 < len(seq) else 2.5
            if t0 <= t < t1:
                age = t - t0
                sc = ease_back(age / 0.22) * (1 + 0.1 * age)
                a = smooth((t1 - t) / 0.12)
                ctx.save()
                ctx.translate(W / 2, 1000)
                ctx.scale(sc, sc)
                c = hexc("#ffd23f") if s != "¡YA!" else hexc("#38e09b")
                text(ctx, s, 0, 90, 260 if s != "¡YA!" else 210, (c[0], c[1], c[2], a), stroke=(0, 0, 0, a), sw=22)
                ctx.restore()

    def draw_confetti(self, ctx, age):
        if age > 4:
            return
        for p in self.confetti:
            y = p["y"] + p["vy"] * age
            if y > H + 30:
                continue
            x = p["x"] + math.sin(age * p["sw"] + p["sp"]) * 40
            ctx.save()
            ctx.translate(x, y)
            ctx.rotate(age * p["sp"])
            ctx.scale(1, abs(math.cos(age * p["sw"] * 2)) + 0.2)
            ctx.rectangle(-p["s"] / 2, -p["s"] / 4, p["s"], p["s"] / 2)
            rgba(ctx, hexc(p["c"]))
            ctx.fill()
            ctx.restore()

    def draw_moral(self, ctx, age):
        a = smooth(age / 0.5)
        if STYLE == "cuaderno":
            rgba(ctx, (PAPER[0], PAPER[1], PAPER[2], 0.96 * a))
        else:
            rgba(ctx, (0.03, 0.03, 0.07, 0.9 * a))
        ctx.paint()
        win = self.runners[self.winner]
        lose = self.runners[1 - self.winner]
        blocks = []
        for item in self.moral:
            s, who = item if isinstance(item, tuple) else (item, None)
            c = {"a": self.runners[0].color, "b": self.runners[1].color}.get(who, FG)
            blocks.append((wrap(ctx, s, 66, 920), c))
        total = sum(len(ls) * 82 + 50 for ls, _ in blocks)
        y = H / 2 - total / 2 + 40
        for i, (ls, c) in enumerate(blocks):
            t0 = self.moral_reveal[i] if self.moral_reveal else 0.4 + i * 0.75
            u = smooth((age - t0) / 0.35)
            if u > 0:
                for l in ls:
                    sk = (PENCIL[0], PENCIL[1], PENCIL[2], u) if STYLE == "cuaderno" else (0, 0, 0, u)
                    text(ctx, l, W / 2, y + (1 - u) * 30, 66, (c[0], c[1], c[2], u), stroke=sk,
                         sw=(5 if c != FG else 0) if STYLE == "cuaderno" else 8, title=STYLE == "cuaderno")
                    y += 82
            else:
                y += 82 * len(ls)
            y += 50
        t_cta = self.cta_t if self.moral_reveal else 0.4 + len(blocks) * 0.75 + 0.3
        u = smooth((age - t_cta) / 0.4)
        if u > 0 and self.cta:
            ctx.save()
            ctx.translate(W / 2, H - 260)
            s = 1 + 0.04 * math.sin(age * 5)
            ctx.scale(s, s)
            badge(ctx, self.cta, 0, 0, 40, (win.color[0], win.color[1], win.color[2], u), INK if win.dark_text else (1, 1, 1, u))
            ctx.restore()
        _ = lose

    # --------------------------------------------------------------- salida
    def render(self, out_dir, preview_frames=None, style="noche"):
        set_style(style)
        self.prepare()
        os.makedirs(out_dir, exist_ok=True)
        surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
        ctx = cairo.Context(surf)
        if preview_frames is not None:
            paths = []
            for tt in preview_frames:
                f = min(self.n - 1, int(tt * FPS))
                self._t = f * DT
                self.draw_frame(ctx, f)
                p = os.path.join(out_dir, f"{self.slug}_{tt:05.1f}.png")
                surf.write_to_png(p)
                paths.append(p)
            return paths
        tmp = tempfile.mkdtemp()
        wav = os.path.join(tmp, "a.wav")
        audio.render_audio(wav, self.dur, self.events(), duck_from=self.moral_t, speech=self.speech)
        out = os.path.join(out_dir, f"{self.slug}.mp4")
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra", "-s", f"{W}x{H}",
               "-r", str(FPS), "-i", "-", "-i", wav, "-c:v", "libx264", "-preset", "medium", "-crf", "20",
               "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for f in range(self.n):
            self._t = f * DT
            self.draw_frame(ctx, f)
            surf.flush()
            proc.stdin.write(bytes(surf.get_data()))
        proc.stdin.close()
        proc.wait()
        return out

    def report(self):
        self.prepare()
        for t0, st, d, name, s in getattr(self, "shifts", []):
            flag = "  <-- +%.1fs" % (st - t0) if st - t0 > 0.6 else ""
            print(f"  {t0:5.1f} -> {st:5.1f} ({d:.1f}s) {name:10s} {s}{flag}")
        print(f"[{self.slug}] gana {self.runners[self.winner].name} en t={self.win_t:.1f}s, duración {self.dur:.1f}s")
        for r in self.runners:
            xs = [(round(fr['t']), int(fr['x'])) for fr in r.frames[: self.n : FPS * 2]]
            print(f"  {r.name}: {xs}")
