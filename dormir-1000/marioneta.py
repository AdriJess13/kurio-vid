"""Marioneta articulada del protagonista (dibujada por código, sin IA).

Unidades locales: ~100 de alto (pies en y=+33, coronilla en y≈-66), origen en la cadera.
Ángulos en grados: 0 = hacia abajo, positivo = hacia la derecha de la pantalla.
"""
import math
import random

from PIL import Image, ImageDraw

INK = (8, 8, 10, 255)
SKIN = (255, 208, 168, 255)
SKIN_HI = (255, 230, 205, 255)
HAIR = (26, 22, 24, 255)
HAIR_HI = (80, 72, 78, 255)
LIP = (120, 50, 50, 255)
BLUSH = (250, 150, 140, 255)
SHIRT = (246, 242, 232, 255)
JEANS = (80, 120, 190, 255)
JEANS_D = (50, 82, 140, 255)
BAND = (222, 38, 38, 255)
BAND_D = (150, 20, 25, 255)
MOUTH = (120, 20, 30, 255)
TONGUE = (235, 110, 120, 255)

NUM = ["x", "y", "lean", "head", "aL1", "aL2", "aR1", "aR2", "lL1", "lL2", "lR1", "lR2", "legk",
       "lookx", "looky", "lid", "open", "squash"]

BASE = dict(x=0, y=0, lean=0, head=0, aL1=-14, aL2=14, aR1=14, aR2=-14, lL1=-8, lL2=4, lR1=8, lR2=-4,
            legk=1.0, lookx=0, looky=0, lid=0, open=0.3, squash=0, mouth="smile", prop=None, propR=None, estilo=None,
            barba=0)

POSES = {
    "idle": {},
    "jarras": dict(aL1=-55, aL2=115, aR1=55, aR2=-115, mouth="grin"),
    "rascar": dict(aR1=150, aR2=75, head=-8, mouth="open", open=0.5, looky=-0.6, lookx=0.5),
    "senalar": dict(aR1=95, aR2=-6, lean=4, mouth="grin", lookx=1),
    "senalar_izq": dict(aL1=-95, aL2=6, lean=-4, mouth="grin", lookx=-1),
    "pensar": dict(aR1=28, aR2=145, head=6, lookx=0.6, looky=-0.8, mouth="flat"),
    "brazos_arriba": dict(aL1=-158, aL2=-12, aR1=158, aR2=12, mouth="open", open=1.0, squash=-0.04),
    "encoger": dict(aL1=-62, aL2=-70, aR1=62, aR2=70, head=8, mouth="flat", lid=0.3),
    "visera": dict(aR1=140, aR2=100, lookx=1, looky=-0.4, mouth="grin", lean=-3),
    "ofrecer": dict(aR1=78, aR2=-12, lean=3, mouth="grin", lookx=1),
    "susto": dict(aL1=-120, aL2=-30, aR1=120, aR2=30, mouth="open", open=1.0, lid=-0.2, lean=-6),
    "aburrido": dict(aL1=-10, aL2=10, aR1=30, aR2=150, head=14, lid=0.55, mouth="flat", looky=0.3),
    "saludo": dict(aR1=150, aR2=20, mouth="grin", lookx=0.2),
    "sentado": dict(lL1=-62, lL2=30, lR1=62, lR2=-30, legk=0.55, aL1=-35, aL2=-10, aR1=35, aR2=10),
    "tumbado": dict(lL1=-80, lL2=10, lR1=75, lR2=-5, legk=0.7, aL1=-120, aL2=-60, aR1=60, aR2=60),
}


def pose(name, **kw):
    p = dict(BASE)
    p.update(POSES[name])
    p.update(kw)
    return p


def smooth(q):
    q = min(1.0, max(0.0, q))
    return q * q * (3 - 2 * q)


def mix(a, b, q):
    out = dict(a)
    for k in NUM:
        out[k] = a[k] + (b[k] - a[k]) * q
    if "barba" in a or "barba" in b:
        out["barba"] = a.get("barba", 0) + (b.get("barba", 0) - a.get("barba", 0)) * q
    for k in ("mouth", "prop", "propR", "estilo"):
        out[k] = b[k] if q > 0.5 else a[k]
    return out


class Timeline:
    """Lista de (t, pose) con transiciones suaves de `dur` segundos (overshoot ligero)."""

    def __init__(self, keys, dur=0.28):
        self.keys = sorted(keys, key=lambda k: k[0])
        self.dur = dur

    def at(self, t):
        cur = self.keys[0][1]
        for (t0, p0), (t1, p1) in zip(self.keys, self.keys[1:]):
            if t < t1:
                break
            q = (t - t1) / self.dur
            if q < 1:
                e = smooth(q)
                e = e + 0.12 * math.sin(math.pi * e)  # pequeño rebote al llegar
                cur = mix(p0 if t1 == self.keys[0][0] else cur, p1, e) if False else mix(p0, p1, e)
                return cur
            cur = p1
        return cur


def _dir(a):
    r = math.radians(a)
    return math.sin(r), math.cos(r)


def _limb(d, pts, w, color, out):
    d.line(pts, fill=INK, width=int(w + 2 * out), joint="curve")
    for x, y in (pts[0], pts[-1], pts[1]):
        r = (w + 2 * out) / 2
        d.ellipse((x - r, y - r, x + r, y + r), fill=INK)
    d.line(pts, fill=color, width=int(w), joint="curve")
    for x, y in pts:
        r = w / 2
        d.ellipse((x - r, y - r, x + r, y + r), fill=color)


ESTILO = dict(SKIN=SKIN, HAIR=HAIR, HAIR_HI=HAIR_HI, SHIRT=SHIRT, JEANS=JEANS, BAND=BAND, BAND_D=BAND_D,
              ARM=None, LEG=None, rotos=True, pelo="afro", pelo_k=1.0, panuelo=True, visor=None, cuello=None)

# gente del año 3026: traje plateado de una pieza, visera luminosa
FUTURO = [
    dict(SKIN=(150, 100, 70, 255), HAIR=(230, 230, 240, 255), HAIR_HI=(255, 255, 255, 255), SHIRT=(200, 210, 225, 255),
         JEANS=(150, 160, 185, 255), ARM=(200, 210, 225, 255), LEG=(150, 160, 185, 255), rotos=False, pelo="corto",
         panuelo=False, visor=(60, 240, 255, 255), cuello=(60, 240, 255, 255)),
    dict(SKIN=(240, 200, 170, 255), HAIR=(255, 80, 170, 255), HAIR_HI=(255, 170, 210, 255), SHIRT=(170, 120, 255, 255),
         JEANS=(110, 80, 200, 255), ARM=(170, 120, 255, 255), LEG=(110, 80, 200, 255), rotos=False, pelo="corto",
         panuelo=False, visor=None, cuello=(255, 230, 90, 255)),
    dict(SKIN=(110, 70, 50, 255), HAIR=(30, 30, 35, 255), HAIR_HI=(90, 90, 100, 255), SHIRT=(90, 220, 170, 255),
         JEANS=(40, 140, 120, 255), ARM=(90, 220, 170, 255), LEG=(40, 140, 120, 255), rotos=False, pelo="calvo",
         panuelo=False, visor=(255, 90, 90, 255), cuello=(255, 255, 255, 255)),
]
CIENTIFICO = dict(SKIN=(225, 180, 140, 255), HAIR=(120, 120, 130, 255), HAIR_HI=(200, 200, 210, 255),
                  SHIRT=(250, 250, 255, 255), JEANS=(70, 80, 110, 255), ARM=(250, 250, 255, 255), LEG=(70, 80, 110, 255),
                  rotos=False, pelo="corto", panuelo=False, visor=(60, 240, 255, 255), cuello=None)


def draw(p, t, s, seed=1, flip=False):
    """Devuelve (imagen RGBA, (ox, oy)) con la marioneta; (ox, oy) = posición de la cadera en la imagen.
    s = píxeles por unidad. t = tiempo (para parpadeo, respiración y pañuelo)."""
    E = dict(ESTILO)
    E.update(p.get("estilo") or {})
    E["ARM"] = E["ARM"] or E["SKIN"]
    E["LEG"] = E["LEG"] or E["SKIN"]
    SS = 2  # superMuestreo
    k = s * SS
    size = int(150 * k)
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    rnd = random.Random(seed)
    breath = math.sin(t * 2.6) * 0.8
    sq = p["squash"]
    cx, cy = size / 2, size * 0.58
    lean = p["lean"] + 1.5 * math.sin(t * 1.3)

    def P(x, y, base=(0, 0), ang=0.0):
        """Punto local (unidades) rotado `ang` alrededor de base, en píxeles."""
        r = math.radians(ang)
        x2 = x * math.cos(r) - y * math.sin(r)
        y2 = x * math.sin(r) + y * math.cos(r)
        return (cx + (base[0] + x2 * (1 + sq)) * k, cy + (base[1] + y2 * (1 - sq)) * k)

    def U(pt):
        return ((pt[0] - cx) / k, (pt[1] - cy) / k)

    out = 1.6 * k
    # ---- piernas
    legs = {}
    for side, a1, a2 in (("L", p["lL1"], p["lL2"]), ("R", p["lR1"], p["lR2"])):
        hx = -5.5 if side == "L" else 5.5
        hip = P(hx, 2, ang=lean * 0.3)
        L = 16.5 * p["legk"]
        dx, dy = _dir(a1)
        knee = (hip[0] + dx * L * k, hip[1] + dy * L * k)
        dx2, dy2 = _dir(a1 + a2)
        foot = (knee[0] + dx2 * 16 * k, knee[1] + dy2 * 16 * k)
        legs[side] = (hip, knee, foot)
    # ---- tronco
    neck = P(0, -27 + breath * 0.3, ang=lean)
    sh_L = P(-10.5, -24 + breath * 0.3, ang=lean)
    sh_R = P(10.5, -24 + breath * 0.3, ang=lean)
    arms = {}
    for side, a1, a2, sh in (("L", p["aL1"], p["aL2"], sh_L), ("R", p["aR1"], p["aR2"], sh_R)):
        dx, dy = _dir(a1 + lean)
        el = (sh[0] + dx * 13.5 * k, sh[1] + dy * 13.5 * k)
        dx2, dy2 = _dir(a1 + a2 + lean)
        ha = (el[0] + dx2 * 12.5 * k, el[1] + dy2 * 12.5 * k)
        arms[side] = (sh, el, ha, a1 + a2 + lean)

    def draw_leg(side):
        hip, knee, foot = legs[side]
        _limb(d, [hip, knee, foot], 7.2 * k, E["LEG"], out)
        ang = (p["lL1"] + p["lL2"]) if side == "L" else (p["lR1"] + p["lR2"])
        fx = -1 if side == "L" else 1
        fw, fh = 6.5 * k, 3.4 * k
        cxf, cyf = foot[0] + fx * 2.5 * k, foot[1] + 1.2 * k
        d.ellipse((cxf - fw - out, cyf - fh - out, cxf + fw + out, cyf + fh + out), fill=INK)
        d.ellipse((cxf - fw, cyf - fh, cxf + fw, cyf + fh), fill=E["SKIN"])
        # pernera rota del vaquero
        L = math.dist(hip, knee)
        q = min(1, 9.5 * k / max(L, 1))
        end = (hip[0] + (knee[0] - hip[0]) * q, hip[1] + (knee[1] - hip[1]) * q)
        d.line([hip, end], fill=INK, width=int(12 * k + 2 * out))
        d.line([hip, end], fill=E["JEANS"], width=int(12 * k))
        nx, ny = (knee[1] - hip[1]) / max(L, 1), -(knee[0] - hip[0]) / max(L, 1)
        for j in range(4):
            u = -0.5 + j / 3
            bx, by = end[0] + nx * u * 13 * k, end[1] + ny * u * 13 * k
            d.polygon([(bx - 2 * k, by - 1 * k), (bx + 2 * k, by - 1 * k),
                       (bx + (knee[0] - hip[0]) / max(L, 1) * 3 * k, by + (knee[1] - hip[1]) / max(L, 1) * 3 * k)],
                      fill=E["JEANS"])

    def draw_arm(side):
        sh, el, ha, ang = arms[side]
        _limb(d, [sh, el, ha], 5.6 * k, E["ARM"], out)
        r = 3.9 * k
        d.ellipse((ha[0] - r - out, ha[1] - r - out, ha[0] + r + out, ha[1] + r + out), fill=INK)
        d.ellipse((ha[0] - r, ha[1] - r, ha[0] + r, ha[1] + r), fill=E["SKIN"])
        # pulgar
        dx, dy = _dir(ang + (60 if side == "R" else -60))
        tx, ty = ha[0] + dx * 4.5 * k, ha[1] + dy * 4.5 * k
        d.ellipse((tx - 2 * k, ty - 2 * k, tx + 2 * k, ty + 2 * k), fill=E["SKIN"], outline=INK, width=int(out * 0.8))

    # pierna y brazo de atrás primero (el izquierdo)
    draw_leg("L")
    draw_leg("R")
    # culo/cintura del pantalón
    waist = [P(-11, -6, ang=lean * 0.6), P(11, -6, ang=lean * 0.6), P(10, 5, ang=lean * 0.3), P(-10, 5, ang=lean * 0.3)]
    d.polygon(waist, fill=E["JEANS"], outline=INK, width=int(out))
    # camiseta de tirantes rota
    shirt = [P(-9.5, -25 + breath * 0.3, ang=lean), P(-4, -25, ang=lean), P(0, -20, ang=lean), P(4, -25, ang=lean),
             P(9.5, -25 + breath * 0.3, ang=lean), P(11.5 + breath * 0.2, -4, ang=lean), P(8, -1, ang=lean),
             P(5, -4, ang=lean), P(1, 0, ang=lean), P(-3, -4, ang=lean), P(-7, -1, ang=lean),
             P(-11.5 - breath * 0.2, -4, ang=lean)]
    d.polygon(shirt, fill=E["SHIRT"], outline=INK, width=int(out))
    for j in range(4 if E["rotos"] else 0):
        x0, y0 = rnd.uniform(-7, 6), rnd.uniform(-19, -6)
        zz = [P(x0, y0, ang=lean), P(x0 + 1.6, y0 + 1.4, ang=lean), P(x0 + 0.4, y0 + 2.4, ang=lean),
              P(x0 + 2.2, y0 + 4.2, ang=lean)]
        d.line(zz, fill=INK, width=int(1.3 * k))
    if E["cuello"]:
        d.line([P(-9, -14, ang=lean), P(9, -14, ang=lean)], fill=E["cuello"], width=int(1.6 * k))
        d.ellipse((*P(-2.5, -10, ang=lean), *P(2.5, -5, ang=lean)), fill=E["cuello"], outline=INK, width=int(out * 0.6))
    # ---- cabeza
    ha = p["head"] + lean + 2 * math.sin(t * 1.1)
    hc = P(0, -41 + breath * 0.4, ang=lean)
    hcu = U(hc)

    def H(x, y):
        return P(x, y, base=hcu, ang=ha)
    # melena revuelta (detrás): mechones redondos + puntas, contorno unido
    tufts = []
    pk = E["pelo_k"] * (0.62 if E["pelo"] == "corto" else 1.0)
    for j in range(17 if E["pelo"] != "calvo" else 0):
        a = math.radians(-125 + j * 250 / 16)
        rr = (15.5 + 2.5 * math.sin(j * 1.9)) * (0.85 + 0.15 * pk)
        tufts.append(("c", H(math.sin(a) * rr, -math.cos(a) * rr - 1), (6.5 + 1.5 * math.sin(j * 2.7)) * k * pk))
        tip = 16 + (7 + 3 * math.sin(j * 3.1 + 1)) * pk + 0.8 * math.sin(t * 5 + j)
        b1, b2 = a - math.radians(10), a + math.radians(10)
        tufts.append(("p", [H(math.sin(b1) * 16, -math.cos(b1) * 16 - 1),
                            H(math.sin(a + 0.12) * tip, -math.cos(a + 0.12) * tip - 1),
                            H(math.sin(b2) * 16, -math.cos(b2) * 16 - 1)], None))
    for kind, pts, rr in tufts:
        if kind == "c":
            d.ellipse((pts[0] - rr - out, pts[1] - rr - out, pts[0] + rr + out, pts[1] + rr + out), fill=INK)
        else:
            d.polygon(pts, fill=INK, outline=INK, width=int(out * 2))
    for kind, pts, rr in tufts:
        if kind == "c":
            d.ellipse((pts[0] - rr, pts[1] - rr, pts[0] + rr, pts[1] + rr), fill=E["HAIR"])
        else:
            d.polygon(pts, fill=E["HAIR"])
    for j in range(7 if E["pelo"] != "calvo" else 0):  # brillos del pelo
        a = math.radians(-70 + j * 22)
        d.line((H(math.sin(a) * 17, -math.cos(a) * 17 - 1), H(math.sin(a + 0.15) * 21, -math.cos(a + 0.15) * 21 - 1)),
               fill=E["HAIR_HI"], width=int(1.0 * k))
    _limb(d, [P(0, -27, ang=lean), H(0, 8)], 5.5 * k, E["SKIN"], out)
    hx, hy = hc
    r = 15 * k
    d.ellipse((hx - r - out, hy - r * 0.95 - out, hx + r + out, hy + r * 0.95 + out), fill=INK)
    d.ellipse((hx - r, hy - r * 0.95, hx + r, hy + r * 0.95), fill=E["SKIN"])
    # mechones sobre la frente
    for j in range(6 if E["pelo"] != "calvo" else 0):
        x0 = -11 + j * 4.4
        d.polygon([H(x0 - 3.2, -15), H(x0 + 3.2, -15), H(x0 + 1.8 * math.sin(j * 2.1), -5.5 - 1.5 * (j % 2))],
                  fill=E["HAIR"], outline=INK, width=int(out * 0.6))
    if not E["panuelo"]:
        band = None
    # pañuelo
    band = None if not E["panuelo"] else [H(-15, -9), H(-6, -12.5), H(6, -12.5), H(15, -9), H(15.3, -4), H(6, -7), H(-6, -7), H(-15.3, -4)]
    if band:
        d.polygon(band, fill=E["BAND"], outline=INK, width=int(out))
    flap = math.sin(t * 7) * 4
    for j, (ln, w) in enumerate(((13, 4.5), (11, 3.5)) if band else ()):
        a0 = H(-15, -7)
        tip = H(-15 - ln + abs(flap) * 0.3, -2 + j * 6 + flap * (1 if j else -1))
        mid = H(-15 - ln * 0.5, -5 + j * 3 + flap * 0.5)
        d.polygon([a0, H(-14, -10 + j * 4), mid, tip, H(-15 - ln * 0.4, -1 + j * 4)], fill=E["BAND"] if j == 0 else E["BAND_D"],
                  outline=INK, width=int(out * 0.8))
    if band:
        d.ellipse((*H(-17.5, -9.5), *H(-12.5, -4.5)), fill=E["BAND_D"], outline=INK, width=int(out * 0.8))
    # ojos
    blink = 0.0
    ph = (t + seed * 0.7) % 3.4
    if ph < 0.14:
        blink = math.sin(ph / 0.14 * math.pi)
    lid = max(-0.25, min(1, p["lid"] + (1 - p["lid"]) * blink))
    for ex in (-5.5, 5.5):
        ew, eh = 4.8, 6.2 * (1 + 0.15 * max(0, -p["lid"]))
        e0, e1 = H(ex - ew, -4 - eh), H(ex + ew, -4 + eh)
        box = (min(e0[0], e1[0]), min(e0[1], e1[1]), max(e0[0], e1[0]), max(e0[1], e1[1]))
        d.ellipse((box[0] - out, box[1] - out, box[2] + out, box[3] + out), fill=INK)
        d.ellipse(box, fill=(255, 255, 255, 255))
        px, py = H(ex + p["lookx"] * 2.2, -4 + p["looky"] * 3 + 1)
        pr = 2.6 * k
        d.ellipse((px - pr, py - pr * 1.25, px + pr, py + pr * 1.25), fill=INK)
        d.ellipse((px - pr * 0.35 + pr * 0.4, py - pr * 0.9, px + pr * 0.35 + pr * 0.4, py - pr * 0.2), fill=(255, 255, 255, 255))
        if lid > 0.02:  # párpado (cubre desde arriba)
            f = min(0.98, lid)
            phi = math.degrees(math.asin(max(-1, min(1, 1 - 2 * f))))
            d.chord((box[0] - 1, box[1] - 1, box[2] + 1, box[3] + 1), 180 + phi, 360 - phi, fill=E["SKIN"], outline=INK,
                    width=int(out))
    # mejillas y nariz
    for ex in (-9.5, 9.5):
        a_, b_ = H(ex - 3, 3), H(ex + 3, 6.5)
        d.ellipse((min(a_[0], b_[0]), min(a_[1], b_[1]), max(a_[0], b_[0]), max(a_[1], b_[1])), fill=BLUSH)
    d.arc((*H(-1.8, 1), *H(1.8, 4.5)), 20, 160, fill=(200, 130, 100, 255), width=int(1.1 * k))
    if E["visor"]:
        d.polygon([H(-13.5, -15.5), H(13.5, -15.5), H(13.5, -11), H(-13.5, -11)], fill=E["visor"], outline=INK,
                  width=int(out * 0.8))
    bar = p.get("barba", 0) or 0
    if bar > 0:
        L = 6 + 34 * bar
        pts = [H(-14.5, -2), H(-15.5, 6)]
        for j in range(9):
            x = -14 + j * 3.5
            pts.append(H(x * (1 - 0.35 * (j % 2)), 10 + L * (1 - abs(x) / 22) + (3 if j % 2 else 0) + 1.5 * math.sin(t * 3 + j)))
        pts += [H(15.5, 6), H(14.5, -2), H(8, 4), H(0, 6), H(-8, 4)]
        d.polygon(pts, fill=E["HAIR"], outline=INK, width=int(out))
        for j in range(6):
            x = -10 + j * 4
            d.line((H(x, 10), H(x * 1.1, 10 + L * 0.6 * (1 - abs(x) / 22))), fill=E["HAIR_HI"], width=int(0.9 * k))
        d.polygon([H(-9, 4.5), H(0, 3), H(9, 4.5), H(6, 7.5), H(0, 6), H(-6, 7.5)], fill=E["HAIR"], outline=INK,
                  width=int(out * 0.7))
    # boca
    m, op = p["mouth"], p["open"]
    mc = H(0, 7)
    if m == "grin":
        a, b = H(-6, 5), H(6, 12)
        bx = (min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1]))
        d.chord(bx, 0, 180, fill=(255, 255, 255, 255), outline=INK, width=int(out))
        d.line((bx[0] + out, (bx[1] + bx[3]) / 2, bx[2] - out, (bx[1] + bx[3]) / 2), fill=INK, width=int(out))
    elif m == "open":
        w, h = 4.2 + 1.2 * op, 2 + 4.5 * op
        a, b = H(-w, 7 - h * 0.4), H(w, 7 + h)
        bx = (min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1]))
        d.ellipse(bx, fill=MOUTH, outline=INK, width=int(out * 0.9))
        ty0, ty1 = bx[1] + (bx[3] - bx[1]) * 0.55, bx[3] - out
        if ty1 > ty0 + 1:
            d.ellipse((bx[0] + (bx[2] - bx[0]) * 0.25, ty0, bx[2] - (bx[2] - bx[0]) * 0.25, ty1), fill=TONGUE)
    elif m == "smile":
        a, b = H(-5, 3), H(5, 10)
        bx = (min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1]))
        d.arc(bx, 20, 160, fill=LIP, width=int(1.6 * k))
    elif m == "flat":
        d.line((H(-4, 8), H(4, 7.4)), fill=LIP, width=int(1.6 * k))
    elif m == "frown":
        a, b = H(-5, 7), H(5, 13)
        bx = (min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1]))
        d.arc(bx, 200, 340, fill=LIP, width=int(1.6 * k))
    del mc
    # brazos encima (el derecho al final)
    draw_arm("L")
    draw_arm("R")
    if p.get("prop") == "cascos":
        for sx_ in (-1, 1):
            c = H(sx_ * 15.5, -2)
            rr = 5 * k
            d.ellipse((c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr), fill=(245, 225, 200, 255), outline=INK, width=int(out))
            for j in range(3):
                d.line((c[0], c[1] + rr * 0.8, c[0] + (j - 1) * rr * 0.7, c[1] - rr * 0.7), fill=(200, 150, 120, 255),
                       width=int(0.8 * k))
        d.arc((*H(-16, -26), *H(16, 6)), 180, 360, fill=(150, 100, 60, 255), width=int(1.6 * k))
    if p.get("propR"):
        prop(d, p["propR"], arms["R"][2], k, out, t)
    out_im = im.reduce(SS)
    if flip:
        out_im = out_im.transpose(Image.FLIP_LEFT_RIGHT)
    hand = {sd: (arms[sd][2][0] / SS, arms[sd][2][1] / SS) for sd in arms}
    if flip:
        hand = {("R" if sd == "L" else "L"): (size // SS - x, y) for sd, (x, y) in hand.items()}
    return out_im, (cx / SS, cy / SS), hand


def walk(p, t, speed=1.0, amp=1.0):
    """Superpone un ciclo de caminar a la pose p."""
    ph = t * 9 * speed
    q = dict(p)
    q["lL1"] = p["lL1"] + 26 * amp * math.sin(ph)
    q["lR1"] = p["lR1"] - 26 * amp * math.sin(ph)
    q["lL2"] = p["lL2"] + 20 * amp * max(0, -math.sin(ph))
    q["lR2"] = p["lR2"] - 20 * amp * max(0, math.sin(ph))
    q["aL1"] = p["aL1"] - 22 * amp * math.sin(ph)
    q["aR1"] = p["aR1"] - 22 * amp * math.sin(ph)
    q["y"] = p["y"] - 1.8 * amp * abs(math.cos(ph))
    return q


def prop(d, name, h, k, out, t):
    x, y = h
    if name == "cangrejo":
        y += 13 * k
        sw = math.sin(t * 14) * 2 * k
        for sx_ in (-1, 1):
            for j in range(3):
                d.line((x + sx_ * 5 * k, y + (j - 1) * 2 * k, x + sx_ * (11 * k), y + (j - 1) * 3 * k + sw * sx_ + 4 * k),
                       fill=INK, width=int(2.6 * k))
            c = (x + sx_ * 10 * k, y - 7 * k + sw)
            d.ellipse((c[0] - 3.6 * k, c[1] - 3 * k, c[0] + 3.6 * k, c[1] + 3 * k), fill=(240, 80, 40, 255), outline=INK,
                      width=int(out * 0.8))
        d.ellipse((x - 7 * k, y - 5 * k, x + 7 * k, y + 5 * k), fill=(240, 80, 40, 255), outline=INK, width=int(out))
        for sx_ in (-1, 1):
            e = (x + sx_ * 2.6 * k, y - 7 * k)
            d.line((x + sx_ * 2 * k, y - 3 * k, *e), fill=INK, width=int(1.2 * k))
            d.ellipse((e[0] - 2 * k, e[1] - 2 * k, e[0] + 2 * k, e[1] + 2 * k), fill=(255, 255, 255, 255), outline=INK,
                      width=int(0.8 * k))
            d.ellipse((e[0] - 0.8 * k, e[1] - 0.8 * k, e[0] + 0.8 * k, e[1] + 0.8 * k), fill=INK)
        d.line((x - 1.8 * k, y + 1 * k, x + 1.8 * k, y + 1 * k), fill=INK, width=int(0.8 * k))
    elif name == "lupa":
        c = (x + 3 * k, y - 8 * k)
        d.line((x, y, *c), fill=(120, 80, 40, 255), width=int(2.2 * k))
        r = 5.5 * k
        d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=(200, 235, 255, 200), outline=INK, width=int(out))
        d.ellipse((c[0] - r * 0.5, c[1] - r * 0.6, c[0] - r * 0.1, c[1] - r * 0.2), fill=(255, 255, 255, 255))
    elif name == "palo":
        d.line((x - 2 * k, y - 10 * k, x + 7 * k, y + 32 * k), fill=INK, width=int(3.6 * k))
        d.line((x - 2 * k, y - 10 * k, x + 7 * k, y + 32 * k), fill=(140, 95, 50, 255), width=int(2.2 * k))
    elif name == "coco":
        r = 5.5 * k
        c = (x, y - 3 * k)
        d.line((c[0] + 1 * k, c[1] - 3 * k, c[0] + 4 * k, c[1] - 11 * k), fill=(240, 90, 120, 255), width=int(1.4 * k))
        d.ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=(140, 90, 45, 255), outline=INK, width=int(out))
        d.ellipse((c[0] - r * 0.6, c[1] - r * 0.9, c[0] + r * 0.6, c[1] - r * 0.3), fill=(250, 245, 230, 255))
    elif name == "portapapeles":
        x0, y0 = x - 6 * k, y - 15 * k
        d.rounded_rectangle((x0, y0, x0 + 13 * k, y0 + 17 * k), int(1.5 * k), fill=(150, 100, 55, 255), outline=INK,
                            width=int(out))
        d.rectangle((x0 + 2 * k, y0 + 2.5 * k, x0 + 11 * k, y0 + 15 * k), fill=(250, 244, 225, 255))
        for j in range(3):
            yy = y0 + 5 * k + j * 3.3 * k
            d.line((x0 + 3 * k, yy, x0 + 4.5 * k, yy + 1.2 * k, x0 + 6.5 * k, yy - 1.5 * k), fill=(60, 170, 80, 255),
                   width=int(0.8 * k))
            d.line((x0 + 7 * k, yy, x0 + 10 * k, yy), fill=(120, 110, 100, 255), width=int(0.7 * k))


def _cartera(d, x, y, k, out):
    d.rounded_rectangle((x - 9 * k, y - 12 * k, x + 9 * k, y + 1 * k), int(2 * k), fill=(120, 75, 40, 255), outline=INK,
                        width=int(out))
    d.line((x - 9 * k, y - 6 * k, x + 9 * k, y - 6 * k), fill=(80, 50, 25, 255), width=int(0.9 * k))
    d.rectangle((x - 7 * k, y - 15 * k, x + 5 * k, y - 11 * k), fill=(140, 200, 140, 255), outline=INK, width=int(out * 0.6))


_prop_base = prop


def prop(d, name, h, k, out, t):  # noqa: F811
    if name == "cartera":
        return _cartera(d, h[0], h[1], k, out)
    return _prop_base(d, name, h, k, out, t)
