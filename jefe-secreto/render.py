import math, sys, functools, multiprocessing as mp, numpy as np, cairo
from scipy.io import wavfile
from audio import DUR, SR, T, WORDS, LIP, mix
W, H, FPS = 1080, 1920, 30; TAU = math.tau; sin, cos, pi = math.sin, math.cos, math.pi
lerp = lambda a, b, u: a + (b - a) * u
cl = lambda x: min(1, max(0, x))
ease = lambda x: (x := cl(x)) * x * (3 - 2 * x)
def pop(x): x = cl(x); return 1 + 2.7 * (x-1)**3 + 1.7 * (x-1)**2
hx = lambda s: tuple(int(s[i:i+2], 16) / 255 for i in (0, 2, 4))
mixc = lambda a, b, u: tuple(lerp(p, q, u) for p, q in zip(a, b))
INK, WHITE, GOLD, RED = map(hx, ('1b1230', 'ffffff', 'ffd21f', 'ff3b45'))
SKIN, SUIT, GINGER, PALE = map(hx, ('ffd9b0', '262238', 'e8702a', 'eef0f6'))
def fs(c, col, lw=7, ink=INK):
    c.set_source_rgba(*col); c.fill_preserve()
    if lw: c.set_source_rgba(*ink); c.set_line_width(lw); c.stroke()
    c.new_path()
def rr(c, x, y, w, h, r):
    c.new_sub_path()
    for i, (a, b) in enumerate(((x+w-r, y+r), (x+w-r, y+h-r), (x+r, y+h-r), (x+r, y+r))): c.arc(a, b, r, (i-1)*pi/2, i*pi/2)
    c.close_path()
def el(c, x, y, a, b=None): c.save(); c.translate(x, y); c.scale(a, b or a); c.new_sub_path(); c.arc(0, 0, 1, 0, TAU); c.restore()
def poly(c, *p):
    c.move_to(*p[0])
    for q in p[1:]: c.line_to(*q)
    c.close_path()
def line(c, col, lw, *p):
    c.move_to(*p[0])
    if len(p) == 3: c.curve_to(*p[1], *p[1], *p[2])
    else: c.line_to(*p[1])
    c.set_source_rgba(*col); c.set_line_width(lw); c.stroke()
def box(c, col, x, y, w, h, r=0, lw=7): rr(c, x, y, w, h, r) if r else c.rectangle(x, y, w, h); fs(c, col, lw)
def grad(c, x0, y0, x1, y1, *st):
    g = cairo.LinearGradient(x0, y0, x1, y1)
    for i, s in enumerate(st): g.add_color_stop_rgba(i / (len(st)-1), *(*s, 1)[:4])
    c.set_source(g)
def glow(c, x, y, r, col, a):
    g = cairo.RadialGradient(x, y, 0, x, y, r); g.add_color_stop_rgba(0, *col, a); g.add_color_stop_rgba(1, *col, 0)
    c.set_source(g); c.arc(x, y, r, 0, TAU); c.fill()
def text(c, s, x, y, sz, col=WHITE, lw=.26, rot=0, k=1, shadow=1):
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(k, k); c.select_font_face('Inter Display Black'); c.set_font_size(sz)
    e = c.text_extents(s); q = min(1, 960 / e.width); c.scale(q, q); c.translate(-e.x_bearing - e.width/2, sz*.36)
    for dy, cc in ((sz*.08, INK), (0, INK))[1-shadow:]:
        c.move_to(0, dy); c.text_path(s); c.set_source_rgb(*cc); c.set_line_width(sz*lw); c.stroke()
    c.move_to(0, 0); c.text_path(s); c.set_source_rgb(*col); c.fill(); c.restore()
def head(c, s, y, t, t0, sz=150, col=WHITE, rot=-.03):
    if t >= t0: text(c, s.replace(' ', '  '), W/2, y, sz, col, rot=rot, k=pop((t-t0)/.22) or .01)
def bocata(c, x, y, s=1, rot=0):
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s)
    box(c, hx('d98e3d'), -130, 4, 260, 46, 23)
    c.move_to(-128, 8)
    for i in range(9): c.curve_to(-120+i*29, 34, -108+i*29, 34, -99+i*29, 8)
    fs(c, hx('6cc644'), 5); box(c, hx('ff8f8a'), -118, -10, 236, 18, 9, 5); box(c, hx('ffd75e'), -112, -20, 224, 14, 5, 5)
    rr(c, -135, -76, 270, 62, 31); fs(c, hx('f0ae55'))
    for i in range(4): line(c, hx('ffd9a0'), 9, (-82+i*50, -62), (-64+i*50, -36))
    c.restore()

# who: head corner radius, hair, skin, torso, outfit, body width
HERO = dict(r=85, hair='mop', hc=hx('4a2c1d'), sk=SKIN, col=hx('ff8a1f'), fit='hood', w=125)
BRUNO = dict(r=48, hair='flat', hc=GINGER, sk=hx('ffc9a0'), col=hx('2f9e58'), fit='varsity', w=175)
PADRE = dict(r=48, hair='flat', hc=GINGER, sk=hx('f7bd92'), col=SUIT, fit='suit', w=175, mst=1)
MEN = [PADRE, dict(r=70, hair='', hc=INK, sk=hx('a9714b'), col=SUIT, fit='suit', w=165), dict(r=80, hair='slick', hc=INK, sk=hx('ffd0a6'), col=SUIT, fit='suit', w=140), dict(r=60, hair='slick', hc=hx('b9bccb'), sk=hx('eec09a'), col=SUIT, fit='suit', w=155)]
GIRL = dict(r=85, hair='bob', hc=hx('7a3fa0'), sk=hx('d99a6c'), col=hx('f4577e'), fit='tee', w=105)
KID = dict(r=85, hair='slick', hc=hx('2b2b55'), sk=hx('ffd9b0'), col=hx('3aa7e0'), fit='tee', w=110)
def person(c, x, y, s, P, t=0, look=(0, 0), lid=.12, brow=0, mouth='flat', op=0, tilt=0, bow=0, hands=(), pale=0, legs=None, shades=0, sweat=0, blush=0, lift=0):
    c.save(); c.translate(x, y + sin(t*2.6 + x) * 3 * s); c.scale(s, s); w = P['w']; sk = mixc(P['sk'], PALE, pale); col = P['col']; dk = mixc(col, INK, .35); z = 1100 if legs is None else 360
    if legs is not None:
        for sg in (-1, 1):
            k = max(0, sin(legs) * sg); c.save(); c.translate(sg*w*.42, 300); c.scale(1, 1 - .13*k)
            box(c, dk, -42, 0, 84, 330, 20); box(c, INK, -50, 306, 100, 52, 24); c.restore()
    c.move_to(-w*.55, 0); c.curve_to(-w*1.05, 5, -w*1.1, 60, -w*1.12, z); c.line_to(w*1.12, z); c.curve_to(w*1.1, 60, w*1.05, 5, w*.55, 0); c.close_path(); fs(c, col, 8)
    f = P['fit']
    if f == 'suit':
        poly(c, (-62, -4), (62, -4), (0, 210)); fs(c, WHITE, 6); poly(c, (-17, 12), (17, 12), (11, 42), (24, 150), (0, 180), (-24, 150), (-11, 42)); fs(c, RED if P is PADRE else INK, 5)
        for g in (-1, 1): poly(c, (g*64, -8), (g*108, 70), (g*78, 92), (g*92, 112), (0, 225)); fs(c, mixc(col, WHITE, .1), 6)
    if f == 'hood':
        el(c, 0, 8, 112, 46); fs(c, dk); box(c, dk, -78, 210, 156, 170, 36, 6)
        for g in (-1, 1): line(c, WHITE, 11, (g*36, 42), (g*42 + sin(t*3)*4, 128)); el(c, g*42 + sin(t*3)*4, 134, 9); fs(c, WHITE, 4)
    if f == 'varsity': box(c, WHITE, -30, 0, 60, z+2, 0, 5); c.select_font_face('Inter Display Black'); c.set_font_size(90); c.move_to(62, 125); c.set_source_rgb(*GOLD); c.show_text('B')
    c.save(); c.translate(0, -22 + 95*bow); c.rotate(tilt); c.translate(0, -108)
    box(c, mixc(sk, INK, .15), -34, 60 - 60*bow, 68, 70, 20)
    if P['hair'] == 'bob': box(c, P['hc'], -124, -120, 248, 250, 100, 8)
    for g in (-1, 1): el(c, g*104, 14 - 40*bow, 22, 28); fs(c, sk, 7)
    rr(c, -104, -108, 208, 214, P['r']); fs(c, sk, 8)
    c.save(); rr(c, -100, -104, 200, 206, P['r']); c.clip(); c.set_source_rgba(*INK, .1); c.rectangle(-104, -108, 34, 220); c.rectangle(-104, 78, 208, 40); c.fill()
    a, b = look; fy = 62*bow; c.translate(a*9, b*6 + fy); lid = max(lid, bow, 1 if (t*.31 + x*.013) % 1 > .965 else 0)
    if pale:
        for i in range(5): line(c, (.45, .5, .75, .5*pale), 6, (-60+i*30, -100), (-60+i*30, -64+8*(i % 2)))
    for g in (-1, 1):
        if shades: continue
        ex = g*44; el(c, ex, -2, 31, 36 + 5*pale); c.save(); c.clip_preserve(); c.set_source_rgb(*WHITE); c.paint(); c.new_path()
        el(c, ex + a*15, b*15, 17 - 6*pale, 20 - 7*pale); fs(c, INK, 0); el(c, ex + a*15 + 6, b*15 - 8, 6 - 2*pale); fs(c, WHITE, 0)
        c.rectangle(ex-40, -46, 80, 80*lid); fs(c, mixc(sk, INK, .12), 6); c.restore(); el(c, ex, -2, 31, 36 + 5*pale); c.set_source_rgb(*INK); c.set_line_width(7); c.stroke()
    for g in (-1, 1): line(c, mixc(P['hc'], INK, .45), 13, (g*22, -50 - lift*10 + brow*13), (g*72, -54 - lift*10 - brow*9))
    if shades:
        c.save(); c.translate(0, lerp(0, 34, shades < 1)); line(c, INK, 9, (-104, -14), (104, -14))
        for g in (-1, 1): c.save(); c.translate(g*45, 0); rr(c, -40, -24, 80, 52, 17); fs(c, hx('15101f'), 6); poly(c, (-22, -16), (-6, -16), (-20, 18), (-32, 18)); fs(c, (1, 1, 1, .3), 0); c.restore()
        c.restore()
    if blush:
        for g in (-1, 1): el(c, g*74, 40, 17, 10); fs(c, (1, .35, .4, .45), 0)
    line(c, mixc(sk, INK, .4), 7, (-8, 34), (0, 40), (9, 33))
    if op > .08: el(c, 0, 64, 20 + 8*op, 6 + 20*op); fs(c, hx('6b1226'), 6)
    elif mouth == 'smirk': line(c, INK, 8, (-26, 62), (10, 74), (36, 50))
    elif mouth == 'grin': c.move_to(-46, 50); c.curve_to(-30, 92, 30, 92, 46, 50); c.close_path(); fs(c, WHITE, 7)
    elif mouth == 'sad': line(c, INK, 8, (-26, 70), (0, 52), (26, 70))
    elif mouth == 'gape': el(c, 0, 70, 25, 28 + 3*sin(t*22)); fs(c, hx('6b1226'), 7)
    else: line(c, INK, 8, (-24, 62), (24, 62))
    if P.get('mst'): c.move_to(0, 40); c.curve_to(30, 34, 62, 44, 66, 68); c.curve_to(40, 58, 20, 62, 0, 54); c.curve_to(-20, 62, -40, 58, -66, 68); c.curve_to(-62, 44, -30, 34, 0, 40); fs(c, P['hc'], 6)
    c.restore(); hy = 48*bow
    if P['hair'] == 'mop':
        poly(c, (-112, -20), (-124, -84), (-96, -128), (-70, -120), (-52, -160), (-16, -136), (22, -168), (38, -134), (84, -146), (88, -112), (122, -88), (110, -20), (86, -62), (58, -46), (30, -74), (-4, -48), (-34, -76), (-66, -44), (-90, -66)); c.set_line_join(cairo.LINE_JOIN_ROUND); fs(c, P['hc'], 8)
        for q in (-50, 10, 56): line(c, mixc(P['hc'], WHITE, .25), 7, (q, -122), (q-14, -98))
    if P['hair'] == 'flat': poly(c, (-110, -36+hy), (-116, -112), (-104, -160), (-60, -150), (-20, -166), (24, -152), (66, -166), (106, -154), (116, -110), (110, -36+hy), (90, -76+hy), (-90, -76+hy)); fs(c, P['hc'], 8)
    if P['hair'] in ('slick', 'bob'): c.move_to(-110, -26+hy); c.curve_to(-126, -170, 126, -170, 110, -26+hy); c.curve_to(92, -84+hy, 20, -92+hy, -46, -84+hy); c.curve_to(-80, -78+hy, -98, -60+hy, -110, -26+hy); fs(c, P['hc'], 8)
    if sweat:
        for i in range(3): u = (t*1.3 + i/3) % 1; el(c, (-118, 122, -92)[i], -70 + 130*u, 9, 14); fs(c, (.45, .8, 1, 1-u), 4)
    c.restore()
    for g, h in zip((-1, 1), hands):
        if h: 
            p, q = (g*w*.95, 78), (g*(w*1.12 + 18), lerp(78, h[1], .5) + 90)
            for cc, lw in ((INK, 86), (mixc(col, INK, .1), 70)): line(c, cc, lw, p, q, h)
            el(c, *h, 37); fs(c, sk, 7)
            for k in (-13, 3): line(c, INK, 4, (h[0]+k, h[1]-32), (h[0]+k, h[1]-14))
    c.restore()
def bust(c, x, y, s, hl, hr): return [((p[0]-x)/s, (p[1]-y)/s) if p else None for p in (hl, hr)]

@functools.lru_cache(None)
def bg(kind):
    S = cairo.ImageSurface(cairo.FORMAT_RGB24, int(W*1.3), int(H*1.3)); c = cairo.Context(S); c.translate(W*.15, H*.15); c.set_line_join(cairo.LINE_JOIN_ROUND)
    X, Y, w, h = -200, -320, W+400, H+640
    if kind == 'dark': grad(c, 0, 0, 0, H, hx('3a1560'), hx('12091f')); c.paint(); glow(c, 540, 850, 900, hx('ff7a2f'), .5); return S
    if kind == 'aula':
        grad(c, 0, 0, 0, 1200, hx('ffe6b0'), hx('f7c27a')); c.paint(); box(c, hx('8a5a34'), 90, 420, 900, 520, 14); box(c, hx('1f7a5c'), 118, 448, 844, 464, 6)
        c.set_source_rgba(1, 1, 1, .5); c.select_font_face('Inter Display'); c.set_font_size(54)
        for s, a, b in (('x² + 4 = 20', 160, 540), ('Tema 7', 740, 540), ('a² + b² = c²', 160, 860)): c.move_to(a, b); c.show_text(s)
        for x in (-150, 1010): box(c, hx('9be0ff'), x, 420, 220, 480, 10, 14); line(c, WHITE, 14, (x+110, 420), (x+110, 900)); line(c, WHITE, 14, (x, 650), (x+220, 650))
        box(c, hx('b7713a'), X, 1180, w, 1200); box(c, hx('e9a35b'), X, 1160, w, 40)
        for i in range(-6, 18): line(c, (*INK, .22), 5, (540+(i-6)*70, 1200), (540+(i-6)*260, 2400))
        c.move_to(-200, 380); poly(c, (60, 420), (420, 420), (1100, 2300), (300, 2300)); fs(c, (1, 1, .8, .13), 0)
    if kind == 'comedor':
        grad(c, 0, 0, 0, 1200, hx('bdeee2'), hx('74cdbd')); c.paint()
        for i in range(12):
            for j in range(4): box(c, hx('ffffff' if (i+j) % 2 else 'e2f7f1'), -200+i*130, 860+j*95, 130, 95, 0, 4)
        for x in (60, 440, 820): line(c, INK, 9, (x+100, -320), (x+100, 330)); c.arc(x+100, 420, 110, pi, TAU); c.close_path(); fs(c, hx('ff6b57')); glow(c, x+100, 460, 260, hx('fff3b0'), .6)
        box(c, hx('fff6de'), 90, 560, 900, 190, 20)
        box(c, hx('4f9f92'), X, 1230, w, 1100)
    if kind == 'pasillo':
        grad(c, 0, 0, 0, 1500, hx('34406f'), hx('6d7fc0')); c.paint(); p = (540, 760)
        for g in (-1, 1):
            for i in range(9):
                a, b = 1.25*.72**i, 1.25*.72**(i+1); f = lambda q, y: (540+g*760*q, 760+y*q)
                poly(c, f(a, -620), f(b, -620), f(b, 760), f(a, 760)); fs(c, hx('e8504f' if i % 2 else 'f2b134'), 7)
                line(c, INK, 6, f(lerp(b, a, .25), -30), f(lerp(b, a, .25), 90))
        poly(c, (-410, 1710), (1490, 1710), (590, 805), (490, 805)); c.new_path(); poly(c, (-1000, 2400), (2080, 2400), (585, 800), (495, 800)); fs(c, hx('cfd6f2'))
        glow(c, 540, 760, 620, hx('fff6c9'), .95)
        for i in range(5): q = .8*.6**i; box(c, hx('fffbe0'), 540-160*q, 760-800*q, 320*q, 60*q, 0, 5)
    if kind == 'calle':
        grad(c, 0, 0, 0, 1100, hx('58b7ff'), hx('d9f3ff')); c.paint()
        for x, y in ((120, 300), (860, 200)): [(el(c, x+d, y+e, r), fs(c, WHITE, 0)) for d, e, r in ((0, 0, 60), (60, -20, 75), (130, 5, 55))]
        box(c, hx('e2825a'), -260, 640, 1600, 720); poly(c, (250, 640), (540, 330), (830, 640)); fs(c, hx('c9603f'))
        for x in (-130, 60, 790, 980):
            for y in (740, 990): box(c, hx('bfeaff'), x, y, 130, 170, 8, 9)
        box(c, hx('5a3322'), 420, 960, 240, 280, 12); line(c, INK, 7, (540, 960), (540, 1240)); box(c, WHITE, 300, 830, 480, 96, 12); text(c, 'INSTITUTO', 540, 878, 66, INK, 0, shadow=0)
        box(c, hx('d6d3dc'), X, 1240, w, 70); box(c, hx('4a4a5e'), X, 1300, w, 1100)
        for i in range(-1, 5): box(c, hx('ffe27a'), i*300, 1690, 170, 26, 0, 0)
    return S
def scene(c, kind, z=1, x=540, y=960, rot=0):
    c.translate(W/2, H/2); c.rotate(rot); c.scale(z, z); c.translate(-x, -y); c.set_source_surface(bg(kind), -W*.15, -H*.15); c.paint()
def desk(c, x, y, s=1): box(c, hx('8d95ad'), x-230*s, y+30*s, 30*s, 600*s); box(c, hx('8d95ad'), x+200*s, y+30*s, 30*s, 600*s); box(c, hx('f3a24b'), x-290*s, y, 580*s, 54*s, 14*s)
def coin(c, x, y, s): el(c, x, y, 62*s); fs(c, hx('d9dde8')); el(c, x, y, 42*s); fs(c, hx('f1c33a'), 5); text(c, '2€', x, y, 44*s, INK, 0, shadow=0)
def halo(c, x, y, a, b, t): c.save(); c.translate(x, y); c.scale(1, b/a); c.arc(0, 0, a, -.4, -.4 + TAU*ease(t/.3)); c.restore(); c.set_source_rgb(*RED); c.set_line_width(15); c.stroke()
def fedora(c, x, y, s, a):  # the boss-shaped shadow behind him
    c.push_group(); el(c, x, y-130*s, 118*s, 125*s); el(c, x, y-215*s, 215*s, 34*s); rr(c, x-112*s, y-350*s, 224*s, 150*s, 50*s); rr(c, x-210*s, y-10*s, 420*s, 1200, 90*s); c.set_source_rgb(*INK); c.fill(); c.pop_group_to_source(); c.paint_with_alpha(a)

@functools.lru_cache(None)
def stamp(i, b):
    S = cairo.ImageSurface(cairo.FORMAT_ARGB32, 170, 230); c = cairo.Context(S); person(c, 85, 108, .36, MEN[1+i], 0, shades=1, bow=b/4); return S
def s_intro(c, t):
    scene(c, 'aula', 1.04 + .05*ease(t/3.3)); fedora(c, 660, 900, 1.75, .38); hr = (820, 1240)
    person(c, 540, 1150, 2.15, HERO, t, look=(.0, .1), lid=.3, mouth='smirk', brow=.2, hands=bust(c, 540, 1150, 2.15, None, hr if t > 1.45 else None))
    if t > 1.45: coin(c, 820, 1130 - 90*abs(sin(min(1, (t-1.45)/.6)*pi)), 1.35*max(.01, pop((t-1.45)/.2))); halo(c, 820, 1130, 130, 130, t-2)
def s_army(c, t):
    scene(c, 'dark', 1.5 - .5*ease((t-3.25)/.7), 540, 1000); k = (t-4.1)/.12
    for r in range(15):
        q = lerp(.55, 1.45, r/14); b = round(4*ease((k - (14-r)*.45)/2)); y = 560 + r*r*1.9 + r*22
        for i in range(20): c.save(); c.translate(540 + (i-9.5+.5*(r % 2))*78*q, y); c.scale(q, q); c.set_source_surface(stamp((i*7+r*5) % 3, b), -85, -108); c.paint(); c.restore()
    glow(c, 540, 1180, 560, GOLD, .55); person(c, 540, 1300, 1.7, HERO, t, look=(0, 0), lid=.35, mouth='smirk', brow=.4)
def s_class(c, t):
    u = ease((t-5.2)/3.4); scene(c, 'aula', 1 + .16*u, 540, 960)
    for x in (215, 865): person(c, x, 1050, .72, (KID, GIRL)[x > 500], t, look=((1, -1)[x > 500], 0), mouth='flat', brow=.4); desk(c, x, 1220, .62)
    person(c, 540, 1000, 1.15, HERO, t, look=(sin(t*1.5)*.5, .4), lid=.35, mouth='flat', hands=[(-70, 215), (80, 215)]); desk(c, 540, 1260, 1)
    box(c, hx('5d7be0'), 440, 1222, 200, 40, 8)
    for x, P in ((130 - 30*u, GIRL), (950 + 30*u, KID)): person(c, x, 1840, 1.25, P, t, look=(1 if x < 500 else -1, -.7), mouth='gape' if (t*3 + (x > 500)) % 2 < 1 else 'smirk', tilt=.14 if x < 500 else -.14)
def s_steal(c, t):
    g = ease((t-9.6)/.35); scene(c, 'comedor', 1.02 + .05*ease((t-8.7)/3), 540 + 14*sin(t*60)*(0 < t-9.7 < .2)); sx, sy = lerp(330, 790, g), lerp(1330, 1080, g)
    person(c, 300, 1230, 1.45, HERO, t, look=(.9, -.5*g), lid=.25, mouth='sad' if g > .5 else 'flat', brow=-.7*g, hands=bust(c, 300, 1230, 1.45, (180, 1390), (400, 1390)))
    box(c, hx('ffd98c'), -250, 1480, 1600, 70, 10); box(c, hx('d9a24f'), -200, 1550, 1500, 800); box(c, hx('9fb4c9'), 130, 1440, 400, 40, 18)
    if g < .5: bocata(c, sx, sy)
    person(c, 790, 1140, 1.75, BRUNO, t, look=(-.9, .4), lid=.2, mouth='grin', brow=.9, tilt=.04*sin(t*14)*g, hands=bust(c, 790, 1140, 1.75, (sx+20, sy+60), None))
    if g >= .5: bocata(c, sx-60, sy+20, 1.15, -.2)
    for i in range(5):
        if t > 10.85 + i*.13: x = 190+i*85; line(c, RED, 18, (x, 595) if i < 4 else (145, 695), (x-8, 715) if i < 4 else (490, 610))
def s_phone(c, t):
    scene(c, 'dark', 1.1); u = pop((t-11.95)/.35); y = lerp(2300, 1000, u); c.save(); c.translate(540, y); c.rotate(-.05 + .012*sin(t*3))
    box(c, hx('16121f'), -290, -500, 580, 1040, 70, 12); box(c, hx('2b2350'), -260, -466, 520, 972, 46, 5); el(c, 0, -235, 125); fs(c, GOLD, 8)
    el(c, 0, -290, 92, 16); rr(c, -52, -350, 104, 64, 20); el(c, 0, -240, 48, 52); el(c, 0, -122, 84, 40); c.set_source_rgb(*INK); c.fill()
    text(c, 'MIS HOMBRES', 0, -40, 62, WHITE, 0, shadow=0); text(c, '300 en línea', 0, 35, 44, hx('7dff9b'), 0, shadow=0); p = 1 + .08*sin(t*11)
    for i in range(2): q = (t*1.4 + i/2) % 1; el(c, 0, 265, 110 + 110*q); c.set_source_rgba(.3, 1, .5, 1-q); c.set_line_width(9); c.stroke()
    el(c, 0, 265, 110*p); fs(c, hx('2fd463'), 9); c.save(); c.translate(0, 265); c.rotate(-.75); rr(c, -58, -16, 116, 34, 16); rr(c, -64, 4, 40, 40, 10); rr(c, 24, 4, 40, 40, 10); c.set_source_rgb(*WHITE); c.fill(); c.restore(); c.restore()
    h = 1470 - 150*ease((t-12.6)/.9) + 230*ease((t-13.7)/.4); c.save(); c.translate(700, h); c.rotate(-.35); box(c, HERO['col'], -100, 330, 250, 900, 60, 9); box(c, SKIN, -80, 130, 210, 260, 80, 9); box(c, SKIN, -42, -40, 92, 300, 46, 9); rr(c, -24, -26, 56, 60, 26); fs(c, hx('fff0e0'), 5); c.restore()
def s_rule(c, t):
    k = ease((t-16.9)/.35); scene(c, 'aula', 1.02 + .06*ease((t-14.3)/3.6)); fedora(c, 660, 900, 1.75, .5*(1-k))
    person(c, 540, 1220, 2.1, HERO, t, look=(sin(t*2)*.6*(1-k), .1), lid=.3 + .15*k, mouth='flat', brow=-.3*k, tilt=.03*sin(t*2))
def s_car(c, t):
    q = min(1, max(0, (t-18.05)/2.35)); x = lerp(-900, 540, 1-(1-q)**2.6); d = sin(cl((t-19.8)/.9)*pi)*.035; scene(c, 'calle', 1 + .1*q)
    a = pop((t-18.55)/.3); el(c, 540, 530, 105*max(.01, a)); fs(c, WHITE, 12)
    if a > .5: line(c, INK, 13, (540, 530), (540, 456)); line(c, RED, 15, (540, 530), (512, 484))
    for i in range(5): z = (t*2.2 + i/5) % 1; el(c, x-560-150*z, 1390-60*z, 34+60*z); fs(c, (.9, .9, .95, (1-z)*.75*(.15 < q < 1)), 0)
    c.save(); c.translate(x, 1340); c.rotate(d); el(c, 0, 82, 560, 30); fs(c, (*INK, .4), 0)
    c.move_to(-520, 40); c.curve_to(-540, -90, -500, -120, -330, -130); c.curve_to(-240, -270, -190, -280, 0, -280); c.curve_to(150, -280, 200, -230, 270, -130); c.curve_to(430, -115, 520, -90, 525, 40); c.close_path(); fs(c, hx('191523'), 10)
    for p in (((-275, -135), (-205, -240), (-30, -245), (-30, -135)), ((0, -135), (0, -245), (120, -240), (205, -135))): poly(c, *p); fs(c, hx('3d4a78'), 7); a0 = p[0][0]+60; poly(c, (a0+20, -140), (a0+75, -236), (a0+105, -238), (a0+50, -140)); fs(c, (1, 1, 1, .22), 0)
    line(c, hx('6d6690'), 8, (-500, -70), (500, -70)); box(c, GOLD, -100, -45, 60, 14, 7, 4); box(c, GOLD, 130, -45, 60, 14, 7, 4); box(c, hx('fff2a8'), 470, -70, 52, 46, 14, 6); poly(c, (525, -60), (1300, -170), (1300, 160), (525, -28)); grad(c, 525, 0, 1200, 0, (1, .95, .6, .6), (1, .95, .6, 0)); c.fill(); box(c, RED, -526, -70, 32, 50, 8, 6)
    for w in (-320, 320):
        el(c, w, 40, 92); fs(c, INK, 6); el(c, w, 40, 52); fs(c, hx('c8cbe0'), 6)
        for i in range(5): n = x/92 + i*TAU/5; line(c, INK, 9, (w, 40), (w+48*cos(n), 40+48*sin(n)))
    c.restore()
def s_walk(c, t):
    u = (t-21.2)/3.5; st = (t-21.3)/.42*pi; scene(c, 'pasillo', 1 + .05*abs(sin(st)), 540, 900)
    for i, x, d in ((3, 930, .55), (2, 165, .62), (1, 790, .82), (0, 400, 1)):
        s = lerp(.62, 1.3, cl(u)**1.3)*lerp(.72, 1, d); a = 540 + (x-540)*lerp(.8, 1.15, u); y = lerp(860, 1010, u)*lerp(.93, 1, d) - 10*abs(sin(st + i)); el(c, a, y + 660*s, 190*s, 26*s); fs(c, (*INK, .35), 0)
        person(c, a, y, s, MEN[i], t, shades=1, brow=.5, legs=st + i*pi)
        if t > 21.7 + i*.3 and t < 23.6: text(c, str(i+1), a, y - 330*s, 150*s, GOLD, k=max(.01, pop((t-21.7-i*.3)/.2)))
def s_pale(c, t):
    k = ease((t-25.2)/.75); z = 1.03 + .16*ease((t-24.7)/1.6); scene(c, 'aula', z, 540 + 5*sin(t*47)*k); c.set_source_rgba(.15, .15, .5, .5*k); c.paint()
    person(c, 540, 1190, 2.35, BRUNO, t, look=(.5*(1-k), -.1), lid=0, mouth='gape' if k > .3 else 'smirk', brow=lerp(.5, -1, k), lift=k*1.5, pale=k, sweat=k > .4)
def s_father(c, t):
    k = t > 27.9; q = pop((t-27.9)/.22) if k else 0
    if not k: scene(c, 'pasillo', 1.1 + .5*ease((t-26.35)/1.6)); person(c, 540, 1080, 1.95, PADRE, t, shades=1, brow=.8); return
    for i, (kd, P) in enumerate((('aula', BRUNO), ('pasillo', PADRE))):
        c.save(); c.translate((i*2-1)*600*(1-q), 0); poly(c, *([(-60, -9), (590, -9), (490, 1930), (-60, 1930)], [(590, -9), (1140, -9), (1140, 1930), (490, 1930)])[i]); c.clip(); c.save(); scene(c, kd); c.restore()
        person(c, (250, 830)[i], 1110, 1.75, P, t, look=((.8, 0), (-.8, 0))[i], lid=0 if i < 1 else .2, brow=(-.9, .9)[i], lift=1-i, pale=(1-i)*.9, sweat=1-i, mouth=('gape', 'flat')[i]); c.restore()
    if q > .9: line(c, WHITE, 20, (590, -9), (490, 1930)); [halo(c, x, 670, 235, 110, t-28.05) for x in (250, 830)]
def s_trio(c, t):
    a = lerp(lerp(-1, 1, ease((t-30.1)/.22)), 0, ease((t-31.2)/.3)); b = ease((t-31.35)/.55); z = 1 + .04*sin((t-28.6)/4*pi); scene(c, 'aula', z + .12*b, 540, 960 + 40*b)
    person(c, 175, 1230, 1.25, BRUNO, t, look=(.9, -.3), lid=0, brow=-1, lift=1, pale=.9, sweat=1, mouth='gape'); person(c, 540, 1060, 1.5, PADRE, t, look=(a, .2), lid=.15, brow=.8*(1-b), bow=b)
    person(c, 915, 1290, 1.2, HERO, t, look=(-.8, -.3), lid=.32, mouth='flat'); desk(c, 915, 1590, .8)
def s_payoff(c, t):
    k = ease((t-32.95)/.4); scene(c, 'aula', 1.05 + .06*ease((t-33)/2.9), 540, 1000); c.set_source_rgba(.12, .05, .2, .35); c.paint()
    person(c, 905, 1010, 1.1, BRUNO, t, look=(-.9, .4), lid=0, brow=-1, lift=1.4, pale=1, sweat=1, mouth='gape'); y = lerp(1500, 1230, pop((t-32.95)/.4))
    person(c, 330, 1000, 1.7, PADRE, t, look=(.7, .5), bow=.55, op=LIP[min(len(LIP)-1, int(t*FPS))]*.9, hands=bust(c, 330, 1000, 1.7, (430, y+80), (690, y+80)))
    c.save(); c.translate(560, y-10); c.rotate(t*.35)
    for i in range(12): c.rotate(TAU/12); poly(c, (0, 0), (-46, 430), (46, 430)); fs(c, (*GOLD, .28*k), 0)
    c.restore(); glow(c, 560, y, 330, hx('fff3a8'), .9*k); bocata(c, 560, y, 1.75, .04*sin(t*3))
def s_ask(c, t):
    scene(c, 'aula', 1.09 - .05*ease((t-35.9)/2)); fedora(c, 660, 900, 1.75, .38*ease((t-36)/.5))
    q = ease((t-37.45)/.4); x, y = lerp(790, 880, q), lerp(1240, 2100, q); person(c, 540, 1150, 2.15, HERO, t, look=(0, .1), lid=.3, mouth='smirk', brow=.2, blush=1-q, hands=bust(c, 540, 1150, 2.15, None, (x+30, y+60) if q < 1 else None))
    if q < 1: bocata(c, x-20, y, 1.2, -.25)
SHOTS = [(0, s_intro, [('JEFE DE', 190, 105, WHITE, 0), ('300 HOMBRES', 325, 160, GOLD, 0), ('17 AÑOS', 480, 92, WHITE, .4)]), (3.3, s_army, [('300', 250, 330, GOLD, 3.42), ('HOMBRES', 440, 120, WHITE, 3.95)]),
    (5.2, s_class, [('EL RARO', 230, 170, WHITE, 7.85), ('DEL FONDO', 395, 150, GOLD, 8.1)]), (8.7, s_steal, [('OTRA VEZ', 330, 170, GOLD, 9.75)]), (11.9, s_phone, [('1 LLAMADA', 270, 170, GOLD, 13.05)]),
    (14.4, s_rule, [('NORMA Nº 1', 190, 110, WHITE, 14.7), ('AQUÍ NO', 350, 170, GOLD, 16), ('ERES NADIE', 505, 150, GOLD, 17.15)]), (17.9, s_car, [('11:00', 260, 230, GOLD, 18.6)]), (21.2, s_walk, [('4 HOMBRES', 250, 165, GOLD, 21.6)]),
    (24.7, s_pale, [('BLANCO', 280, 200, WHITE, 25.6)]), (26.35, s_father, [('¡ES SU', 220, 150, WHITE, 27.92), ('PADRE!', 390, 230, GOLD, 28)]), (28.65, s_trio, [('¿Y AHORA?', 280, 160, WHITE, 29.6)]),
    (32.95, s_payoff, [('«JEFE…»', 290, 220, GOLD, 33.02)]), (35.9, s_ask, [('¿LO CUENTAS', 230, 140, WHITE, 36), ('O TE CALLAS?', 395, 140, GOLD, 36.9)])]
CAPS = []
for l in WORDS:
    cur = []
    for w in l:
        cur.append(w)
        if len(' '.join(x[0] for x in cur)) > 11 or w[0][-1] in '.,:?!': CAPS.append(cur); cur = []
    if cur: CAPS.append(cur)
def caption(c, t):
    for i, k in enumerate(CAPS):
        if k[0][1] - .04 <= t < min(CAPS[i+1][0][1] - .04 if i+1 < len(CAPS) else DUR, k[-1][2] + .35):
            c.save(); s = 1 + .1*(1-cl((t-k[0][1]+.04)/.1)); ws = [x[0].strip('.,:').upper() for x in k]; c.select_font_face('Inter Display Black'); c.set_font_size(92); A = [c.text_extents(q).x_advance for q in ws]
            c.translate(W/2, 1530); c.scale(s, s); q = min(1, 900/(sum(A) + 28*len(A))); c.scale(q, q); x = -(sum(A) + 28*(len(A)-1))/2
            for w, a, z in zip(ws, A, k): text(c, w, x+a/2, 0, 92, GOLD if z[1] <= t+.04 and t < z[2]+.06 else WHITE); x += a + 28
            c.restore()
VIG = cairo.RadialGradient(540, 900, 700, 540, 900, 1300); VIG.add_color_stop_rgba(0, 0, 0, 0, 0); VIG.add_color_stop_rgba(1, .06, 0, .15, .6)
def frame(n):
    t = n / FPS; S = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); c = cairo.Context(S); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND)
    t0, fn, heads = [s for s in SHOTS if s[0] <= t + 1e-6][-1]; d = t - t0; c.save()
    if t0 and d < .2: k = 1 + .22*(1-ease(d/.2)); c.translate(W/2, H/2); c.scale(k, k); c.translate(-W/2, -H/2)
    fn(c, t); c.restore(); c.set_source(VIG); c.paint()
    for s, y, sz, col, at in heads: head(c, s, y, t + (1 if at == 0 else 0), at, sz, col)
    caption(c, t)
    for at in (3.42, 27.92):
        if 0 <= t-at < .16: c.set_source_rgba(1, 1, 1, .8*(1-(t-at)/.16)); c.paint()
    return bytes(S.get_data())
if __name__ == '__main__':
    wavfile.write('build/audio.wav', SR, (mix.T * 32767).astype(np.int16))
    with mp.Pool(4) as p:
        for i, b in enumerate(p.imap(frame, range(DUR*FPS), 4)):
            sys.stdout.buffer.write(b)
            if (i+1) % 180 == 0: print(f'frame {i+1}/{DUR*FPS}', file=sys.stderr)
