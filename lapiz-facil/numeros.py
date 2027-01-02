# Shorts «¿qué animal sale de un N?» con el estilo del Short del 6. Los dibujos y los textos están en animales.py.
# U="uv run --python 3.12 --with opencv-python-headless --with pillow --with faster-whisper"
#   $U python numeros.py voz 9       corta voz/numeros/9.mp3 en frases (voz/numeros/9.json)
#   $U python numeros.py hoja 9      un fotograma del final de cada frase, para revisar -> salida/numeros/9-hoja.jpg
#   $U python numeros.py video 9     el Short -> salida/numeros/que-animal-sale-de-un-9.mp4, y su portada 9-portada.jpg
import difflib, json, os, re, subprocess, sys, unicodedata
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
from animales import A, C, E
cv2.setNumThreads(1)
MODO, N = sys.argv[1:3]; D = A[N]; SEG = D["seg"]; W, H, FPS, SR = 1080, 1920, 30, 48000; OX, OY = 540, 1040; OUT = "salida/numeros/"; os.makedirs(OUT, exist_ok=True)
def leer(f): return np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",f,"-f","f32le","-ac","1","-ar",str(SR),"-"], capture_output=True, check=True).stdout, np.float32)
plano = lambda s: re.sub(r"\W", "", unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode())
VOZ = f"voz/numeros/{N}"
if MODO == "voz":                                     # tiempos de cada palabra del guion y corte entre frases en el punto más callado
    from faster_whisper import WhisperModel
    x = leer(VOZ+".mp3"); y = cv2.resize(x[None], (len(x)//3, 1), interpolation=cv2.INTER_AREA)[0]
    s, _ = WhisperModel("small", device="cpu", compute_type="int8").transcribe(y, language="es", word_timestamps=True)
    h = [w for q in s for w in q.words]; g = [(i, plano(p)) for i, q in enumerate(SEG) for p in q[0].split()]; cif = {"0": "cero", "1": "uno", "4": "cuatro", "10": "diez", "2": "dos", "5": "cinco", "7": "siete", "9": "nueve"}
    hp = [plano(w.word) for w in h]; hp = [cif.get(p, p) for p in hp]; par = {}
    for op, a0, a1, b0, b1 in difflib.SequenceMatcher(None, [p for _, p in g], hp, autojunk=False).get_opcodes():
        if a1-a0 == b1-b0: par.update(zip(range(a0, a1), range(b0, b1)))
    ks = sorted(par); ini = np.interp(range(len(g)), ks, [h[par[k]].start for k in ks]); fin = np.interp(range(len(g)), ks, [h[par[k]].end for k in ks])
    e = np.convolve(x**2, np.ones(960)/960, "same")[::480]; vivo = np.flatnonzero(e > e.max()*.0008); cor = [max(0, vivo[0]/100-.06)]
    for i in range(1, len(SEG)):
        j = [k for k, q in enumerate(g) if q[0] == i][0]; a, b = int((ini[j-1]+fin[j-1])*50), int((ini[j]+fin[j])*50)
        z = np.convolve(e[a:b+1], np.ones(5)/5, "same"); cor.append((a+int(z.argmin()))/100)
    cor.append(vivo[-1]/100+.1)
    json.dump(dict(corte=cor, pal=[[i, p, float(a), float(b)] for (i, p), a, b in zip(g, ini, fin)]), open(VOZ+".json", "w"))
    print(N, "sin emparejar:", [g[k][1] for k in range(len(g)) if k not in par], "| oído:", " ".join(w.word.strip() for w in h), "|", np.diff(cor).round(1)); sys.exit()
V = json.load(open(VOZ+".json")); INI, PAL, t0 = [], [], 0.
for i, s in enumerate(SEG):
    INI.append(t0); PAL.append([[p, t0+a-V["corte"][i], t0+b-V["corte"][i]] for k, p, a, b in V["pal"] if k == i]); t0 += max(V["corte"][i+1]-V["corte"][i]+(.0 if i < len(SEG)-1 else .35), s[1])
INI.append(t0); DUR = t0; NF = round(DUR*FPS)
ease = lambda u: (lambda q: q*q*(3-2*q))(min(1., max(0., u)))
def rem(P, paso=6.):
    P = np.asarray(P, float); s = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; n = max(2, int(s[-1]/paso)); u = np.linspace(0, s[-1], n); return np.stack([np.interp(u, s, P[:, 0]), np.interp(u, s, P[:, 1])], 1)
def igual(P, n=160):
    P = rem(P, 1); return P[np.linspace(0, len(P)-1, n).astype(int)]
lista = lambda P: P if isinstance(P, list) else [P]          # el 10 son dos trazos
NUMS, FINS = [[igual(P) for P in lista(D[k])] for k in ("num", "fin")]; NUM, FIN = NUMS[-1], FINS[-1]
# ---------- cuándo se dibuja cada cosa ----------
EV = [(-2.2, .4 if j == len(NUMS)-1 else -.1, dict(P=P, w=11, tapan=(), num=j+1)) for j, P in enumerate(NUMS)]        # el número ya está casi hecho en el primer fotograma
def tramos(e):
    P = rem(e["P"]); v = np.ones(len(P), bool)
    for q in e["tapan"]: v &= np.array([cv2.pointPolygonTest(np.float32(q), (float(x), float(y)), True) < -1 for x, y in P])
    o, i = [], 0
    while i < len(P):
        j = i
        while j < len(P) and v[j] == v[i]: j += 1
        if v[i] and j-i > 2: o.append(dict(P=P[i:j], w=e["w"]))
        i = j
    if len(o) > 1 and v[0] and v[-1] and np.hypot(*(P[0]-P[-1])) < 1: o = [dict(P=np.vstack([o[-1]["P"], o[0]["P"]]), w=e["w"]), *o[1:-1]]     # contorno cerrado: sin costura
    return o
def zig(P, paso):
    """camino en zigzag, como quien colorea, que cubre la caja de P"""
    a = np.radians(-38); c, s = np.cos(a), np.sin(a); P = np.vstack(P) @ [[c, -s], [s, c]]; lo, hi = P.min(0)-8, P.max(0)+8; Q = []
    for i, y in enumerate(np.arange(lo[1], hi[1]+paso, paso)): Q += [(lo[0], y), (hi[0], y)][::1 if i % 2 == 0 else -1]
    return rem(np.array(Q) @ [[c, s], [-s, c]], 8)
for i, s in enumerate(SEG):
    L = [q for e in s[5] for q in (tramos(e) if "tapan" in e else [e])]
    if not L: continue
    peso = [len(e["P"])**.7 if "w" in e else 34 if "ojo" in e else 20 for e in L]; a = INI[i]+.12; hueco = .1; T = INI[i+1]-.12-a-hueco*(len(L)-1)
    for e, p in zip(L, peso): d = T*p/sum(peso); EV.append((a, a+d, e)); a += d+hueco
C0, C1 = INI[-3]-.05, INI[-2]+.35; peso = [np.sqrt(sum(cv2.contourArea(np.float32(p)) for p in ps)) for _, ps in D["color"]]; COL = []; a = C0
for (c, ps), p in zip(D["color"], peso): b = a+(C1-C0)*p/sum(peso); COL.append((a, b, c, ps, zig(ps, 46))); a = b
M0, M1 = INI[1]+.15, INI[1]+1.05                      # el número se transforma
OJOS = [e["ojo"] for _, _, e in EV if "ojo" in e]
# ---------- papel, texto y lápiz ----------
rng = np.random.default_rng(6); TILE = 1024
gr = cv2.GaussianBlur(rng.random((TILE, TILE)).astype(np.float32), (0, 0), 1.1, borderType=cv2.BORDER_REFLECT); gr = (gr-gr.min())/(gr.max()-gr.min()); med, sd = gr.mean(), gr.std()
MOTA = np.clip((gr-med)/sd-.55, 0, 1).astype(np.float32); yy, xx = np.mgrid[:TILE, :TILE]
RAYA = (.5+.5*np.sin((xx+yy*1.0)*2*np.pi/32)).astype(np.float32); ESPESO = np.clip(MOTA*.75+RAYA*.16, 0, 1)
def papel():
    y, x = np.mgrid[:H, :W].astype(np.float32); r = np.hypot((x-540)/760, (y-960)/1250); k = np.clip(r-.35, 0, 1)**1.6*.42; b = np.array([249, 245, 233], np.float32)*(1-k[..., None]*np.array([.22, .26, .42], np.float32))
    return b+cv2.GaussianBlur(np.random.default_rng(1).standard_normal((H, W)).astype(np.float32), (0, 0), .9)[..., None]*2.2
PAPEL = papel(); HEX = lambda c: np.array([int(c[i:i+2], 16) for i in (1, 3, 5)], np.float32)
def fuente(s):
    f = ImageFont.truetype("fuente/Archivo.ttf", s); f.set_variation_by_axes([900, 125]); return f
TXT = {}
def texto(t, tam, fondo=None, col="#17161b", ancho=1000):
    """rótulo como PIL RGBA; con fondo, tira torcida como las del vídeo del 6"""
    k = (t, tam, fondo, ancho)
    if k in TXT: return TXT[k]
    f = fuente(tam); mx = ancho-(tam*.8 if fondo else 0)
    while f.getlength(t) > mx: tam -= 2; f = fuente(tam)
    w = int(f.getlength(t)+(tam*.75 if fondo else 50)); h = int(tam*(1.42 if fondo else 1.6)); im = Image.new("RGBA", (w+24, h+40)); d = ImageDraw.Draw(im); m = (w+24)/2
    if fondo: d.polygon([(6, 22), (w+20, 6), (w+12, h+22), (0, h+34)], fill=fondo); d.text((m, h/2+20), t, font=f, fill=col, anchor="mm")
    else: d.text((m, h/2+20), t, font=f, fill=col, anchor="mm", stroke_width=9, stroke_fill="#fbf8ee")
    if fondo and w > 200: im = im.rotate(.8, Image.BICUBIC, expand=True)
    TXT[k] = im; return im
def pon(im, r, y, u, x=540):
    """aparece con un pequeño rebote; u: segundos desde que sale"""
    if u < 0: return
    z = 1 if u > .3 else .35+.65*ease(u/.13)+.09*np.sin(np.pi*min(1, max(0, u-.1)/.2)); r = r if z == 1 else r.resize((max(1, int(r.width*z)), max(1, int(r.height*z))), Image.BILINEAR); im.paste(r, (int(x-r.width/2), int(y-r.height/2)), r)
def lapiz(col):
    """lápiz hexagonal con la punta en (60, 60) y el cuerpo hacia abajo a la derecha; devuelve cuerpo y sombra"""
    S, L = 2, 1500; im = Image.new("RGBA", (L*S, 130*S)); d = ImageDraw.Draw(im); y = 65; mina = "#1e1d22" if col is None else col; b = HEX(col or "#1fae98"); tono = lambda k: tuple(int(v) for v in np.clip(b*k if k < 1 else b+(255-b)*(k-1), 0, 255))
    R = lambda P, f: d.polygon([(px*S, py*S) for px, py in P], fill=f)
    R([(20, y), (150, y-40), (150, y+40)], "#e9c48f"); R([(20, y), (150, y+12), (150, y+40)], "#d3a468"); R([(20, y), (62, y-13), (62, y+13)], mina)
    for a, c, k in ((-40, -20, 1.25), (-20, 14, 1.02), (14, 40, .66)): R([(138, y+a), (L, y+a), (L, y+c), (138, y+c)], tono(k)); d.ellipse(((126)*S, (y+a)*S, 154*S, (y+c)*S), fill=tono(k))
    R([(150, y-17), (L, y-17), (L, y-13), (150, y-13)], tono(1.55))
    big = Image.new("RGBA", (2*L*S,)*2); big.paste(im, (int((L-20)*S), int((L-y)*S))); o = []
    for g in (-54, -62):                               # cuerpo y sombra, que se abre desde la punta
        r = big.rotate(g, Image.BICUBIC).resize((2*L//1, 2*L//1), Image.LANCZOS).crop((L-60, L-60, L+960, L+1400)); o.append(np.asarray(r).astype(np.float32))
    s = cv2.GaussianBlur(o[1][..., 3], (0, 0), 13)/255*.27; return o[0][..., :3], o[0][..., 3]/255, s
LAP = {}
def pega(im, A3, a, x, y):
    x0, y0 = max(0, x), max(0, y); x1, y1 = min(W, x+a.shape[1]), min(H, y+a.shape[0])
    if x1 <= x0 or y1 <= y0: return
    q = a[y0-y:y1-y, x0-x:x1-x, None]; c = A3 if A3.ndim == 1 else A3[y0-y:y1-y, x0-x:x1-x]; im[y0:y1, x0:x1] += (c-im[y0:y1, x0:x1])*q
def pon_lapiz(im, col, x, y):
    if col not in LAP: LAP[col] = lapiz(col)
    c, a, s = LAP[col]; pega(im, np.array([60, 48, 30], np.float32), s, int(x)-52, int(y)-50); pega(im, c, a, int(x)-60, int(y)-60)
# ---------- cámara y capas ----------
def camara(t):
    i = max(k for k in range(len(SEG)) if INI[k] <= t+1e-6); b = np.array(SEG[i][4], float); a = np.array(SEG[max(0, i-1)][4], float); u = ease((t-INI[i])/.55); c = a+(b-a)*u
    c[2] *= 1+.012*np.sin(t*.9)+.03*ease((t-INI[i])/(INI[i+1]-INI[i]))*(i < len(SEG)-2); return c, i
def frame(t, sin_texto=False, portada=False):
    (cx, cy, z), i = camara(t); rebote = 1+.012*np.sin(2*np.pi*1.5*(t-C1)) if t > C1 and not portada else 1
    if portada: cx, cy, z = D["cam"]; cy -= 40; z *= 1.08
    pt = lambda P: np.stack([(np.asarray(P, float)[..., 0]-cx)*z+OX, ((np.asarray(P, float)[..., 1]-330)*rebote+330-cy)*z+OY], -1)
    im = PAPEL.copy(); M = np.float32([[z*.9, 0, OX-cx*z], [0, z*.9, OY-cy*z]]); tex = lambda q: cv2.warpAffine(q, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); mota = tex(MOTA)
    def capa(m, col, k=.42): a = (m.astype(np.float32)/255*(1-k*mota))[..., None]; im[:] = im+(col-im)*a
    def halo(x, y, r, a):
        if a > 0: X, Y = pt((x, y)); yy, xx = np.ogrid[:H, :W]; q = np.exp(-((xx-X)**2+(yy-Y)**2)/(2*(r*z*.62)**2)).astype(np.float32); im[:] = im+(np.array([252, 214, 40], np.float32)-im)*(q*a*.78)[..., None]
    if not portada:
        halo(0, 0, 330, 1-ease((t-INI[2]+.3)/.4)); u = ease((t-INI[6]-.35)/.3)*(1-ease((t-INI[8]+.25)/.3)); [halo(*h, u) for h in D["halo"]]
    cierra = 0 if portada else (0 < t-INI[-2]-.75 < .32); m2 = np.zeros((H*2, W*2), np.uint8); P2 = lambda P: np.round(pt(P)*2*8).astype(np.int32); red = lambda q: cv2.resize(q, (W, H), interpolation=cv2.INTER_AREA)
    def raya(m, P, w, u=1., punta=True):
        """trazo parcial con las puntas algo más finas"""
        P = P[:max(2, int(len(P)*u))]; Q = P2(P); n = len(Q); k = min(5, n//3); w = w*z*2
        cv2.polylines(m, [Q[k//2:n-k//2]], False, 255, max(1, round(w*.72)), cv2.LINE_AA, 3)
        if n > 2*k: cv2.polylines(m, [Q[k:n-k]], False, 255, max(1, round(w)), cv2.LINE_AA, 3)
        cv2.polylines(m, [Q], False, 255, max(1, round(w*.5)), cv2.LINE_AA, 3); return P[-1]
    punta, col_l = None, None
    if t > C0 or portada:                              # color, de atrás hacia delante
        for a, b, c, ps, Z in COL:
            if t <= a and not portada: break
            u = 1 if portada else min(1, (t-a)/(b-a)); m = np.zeros((H, W), np.uint8)
            for p in ps: cv2.fillPoly(m, [np.round(pt(p)*8).astype(np.int32)], 255, cv2.LINE_AA, 3)
            if u < 1: r = np.zeros((H, W), np.uint8); q = Z[:max(2, int(len(Z)*u))]; cv2.polylines(r, [np.round(pt(q)*8).astype(np.int32)], False, 255, int(62*z), cv2.LINE_AA, 3); m = cv2.min(m, r); punta, col_l = pt(q[-1]), c
            if not cierra:
                for x, y, r in OJOS: X, Y = pt((x, y)); cv2.circle(m, (round(X*8), round(Y*8)), round(r*z*8), 0, -1, cv2.LINE_AA, 3)
            a1 = (m.astype(np.float32)/255*.96)[..., None]; base = HEX(c); im[:] = im+(base+(255-base)*tex(ESPESO)[..., None]*.75-im)*a1
    rojo = None
    for a, b, e in EV:
        if t < a and not portada: break
        u = 1 if portada else min(1, (t-a)/(b-a)); fin = None
        if e.get("num"): q = (t-M0)/(M1-M0); q = 1 if portada else ease(q)+(.07*np.sin(np.pi*(q-1)/.35)*(1 < q < 1.35)); j = e["num"]-1; P = NUMS[j]+(FINS[j]-NUMS[j])*q; fin = raya(m2, P, 11, u); u = min(u, .99) if M0-.15 < t < M1 else u; fin = P[-1] if M0-.15 < t < M1 else fin
        elif "ojo" in e:
            x, y, r = e["ojo"]
            if cierra: raya(m2, C((x-r, y+4), (x, y-r*.55), (x+r, y+4)), 11)
            else:
                br = [(x-r*.32, y-r*.34, r*.34), (x+r*.36, y+r*.38, r*.15)]; o = np.zeros_like(m2); ci = E(x, y, r*.88)
                if u < .4: fin = raya(o, ci, 9, u/.4)
                else:
                    raya(o, ci, 9); v = (u-.4)/.6; zz = zig([E(x, y, r)], r*.4); q = zz[:max(2, int(len(zz)*v))]; f = np.zeros_like(m2); cv2.polylines(f, [P2(q)], False, 255, round(r*z*1.3), cv2.LINE_AA, 3); g = np.zeros_like(m2); cv2.fillPoly(g, [P2(E(x, y, r))], 255, cv2.LINE_AA, 3); o = cv2.max(o, cv2.min(f, g)); fin = q[-1]
                    for k in br: cv2.fillPoly(o, [P2(E(*k))], 0, cv2.LINE_AA, 3)
                    if u < 1: rojo = (br[0], min(1, v*4)*min(1, (1-v)*5))
                m2 = cv2.max(m2, o)
        elif e.get("solido"): zz = zig([e["P"]], 12); q = zz[:max(2, int(len(zz)*u))]; f = np.zeros_like(m2); g = f.copy(); cv2.polylines(f, [P2(q)], False, 255, round(40*z), cv2.LINE_AA, 3); cv2.fillPoly(g, [P2(e["P"])], 255, cv2.LINE_AA, 3); m2 = cv2.max(m2, cv2.min(f, g)); fin = q[-1]
        else: fin = raya(m2, e["P"], e["w"], u)
        if u < 1 and fin is not None and not portada: punta, col_l = pt(fin), None
    capa(red(m2), np.array([36, 34, 40], np.float32))
    if rojo and rojo[1] > 0: r = np.zeros((H, W), np.uint8); (x, y, q), al = rojo; cv2.polylines(r, [np.round(pt(E(x, y, q*1.35))*8).astype(np.int32)], True, int(255*al), max(2, int(4.5*z)), cv2.LINE_AA, 3); capa(r, np.array([226, 48, 52], np.float32), 0)
    if not portada:
        d0 = PAL[0][-1][1]; u = (t-d0)/.5                # interrogaciones a los lados del número
        if 0 < u and t < INI[1]+.2:
            for sx, dy in ((-300, -60), (290, -110)):
                r = np.zeros((H*2, W*2), np.uint8); raya(r, C((sx-42, dy-30), (sx-20, dy-82), (sx+34, dy-72), (sx+38, dy-14), (sx+2, dy+22), (sx, dy+62)), 13, min(1, u))
                if u > 1: raya(r, C((sx-2, dy+104), (sx, dy+106), (sx+2, dy+108)), 18)
                capa(red(r), np.array([240, 128, 66], np.float32))
        w = [next(q for q in PAL[5] if q[0] == plano(x if x != "CABALLITO" else "caballito")) for x in D["dudas"]]   # pistas discontinuas azules
        for k in (0, 1):
            a, b = w[k][1]-.1, w[k+1][1]-.12
            if a < t < b:
                al = min(1, (t-a)/.15, (b-t)/.1); r = np.zeros((H, W), np.uint8)
                for p in D["pistas"][k]: cv2.fillPoly(r, [np.round(pt(p)*8).astype(np.int32)], int(46*al), cv2.LINE_AA, 3)
                for p in D["pistas"][k]:
                    q = pt(rem(p, 5)); [cv2.polylines(r, [np.round(q[j:j+5]*8).astype(np.int32)], False, int(255*al), 8, cv2.LINE_AA, 3) for j in range(0, len(q)-1, 7)]
                capa(r, np.array([48, 104, 226], np.float32), .15)
    if sin_texto or portada:
        return im
    # lápiz: sigue el trazo; entre trazos va al siguiente o descansa abajo a la derecha
    casa = np.array([985., 1500.]); usa = [(a, b, e) for a, b, e in EV]+[(M0-.15, M1, None)]+[(a, b, c) for a, b, c, *_ in COL]; usa.sort(key=lambda q: q[0])
    if punta is None:
        def ext(e, k):
            if e is None: return pt((NUM if k == 0 else FIN)[-1])
            if isinstance(e, str): return pt(next(Z for *_, c, ps, Z in COL if c == e)[0 if k == 0 else -1])
            if "ojo" in e: x, y, r = e["ojo"]; return pt((x, y-r*.88)) if k == 0 else pt((x+r*.5, y+r*.6))
            return pt(e["P"][0 if k == 0 else -1])
        pre = [q for q in usa if q[1] <= t]; sig = [q for q in usa if q[0] > t]; p = ext(pre[-1][2], 1); tp = pre[-1][1]; col_l = pre[-1][2] if isinstance(pre[-1][2], str) else None; q, tq = (ext(sig[0][2], 0), sig[0][0]) if sig else (casa+[0, 700], tp+1.2)
        if tq-tp < .5: punta = p+(q-p)*ease((t-tp)/(tq-tp))
        else: punta = p+(casa-p)*ease((t-tp)/.3) if sig else p+(q-p)*ease((t-tp)/.6); punta = punta+(q-punta)*ease((t-tq+.3)/.3) if sig else punta
    pon_lapiz(im, col_l, *punta); im = Image.fromarray(im.clip(0, 255).astype(np.uint8))
    s = SEG[i]; u = t-INI[i]; paso = i if i <= 4 else {7: 5, 8: 6, 9: 7}.get(i); dy = 0
    if paso: pon(im, texto(f"PASO {paso} DE 7", 46, "#17161b", "#ffffff"), 200, u if s[3][0] != "!" else 1); dy = 55
    if i == 0: u = 9
    if s[2]: pon(im, texto(s[2], 112), 290+dy, u)
    if i == 5:
        r = [texto(x, 62, "#fbcf1f", ancho=400) for x in D["dudas"]]; g = 14; an = sum(q.width for q in r)+2*g; k = min(1, 1040/an); x = 540-an*k/2
        for q, ww in zip(r, w): q = q.resize((int(q.width*k), int(q.height*k))) if k < 1 else q; pon(im, q, 440, t-ww[1], x+q.width/2); x += q.width+g*k
    elif s[3]:
        ya = s[3][0] == "!"; tx = s[3].lstrip("!"); fin = i == len(SEG)-2; ul = PAL[i][-1][1] if i < len(SEG)-1 else PAL[i][-3][1]
        pon(im, texto(tx, 118 if ya else 106, "#2f8fe0" if fin else "#fbcf1f", "#ffffff" if fin else "#17161b"), (440 if i == 0 else 330+dy) if ya else 440+dy, u if ya else t-ul)
    return im
def nota(m, t, midi, v, dur=.5):
    a = int(t*SR); k = min(int(dur*SR), len(m)-a)
    if a >= 0 and k > 0: q = np.arange(k)/SR; f = 440*2**((midi-69)/12); m[a:a+k] += v*np.exp(-q*7/dur)*(np.sin(2*np.pi*f*q)+.25*np.sin(8*np.pi*f*q)*np.exp(-q*25))*np.minimum(1, q/.004)
def audio(f):
    n = int(DUR*SR); v = np.zeros(n, np.float32); x = leer(VOZ+".mp3")
    for i in range(len(SEG)):
        q = x[int(V["corte"][i]*SR):int(V["corte"][i+1]*SR)].copy(); k = 240; q[:k] *= np.linspace(0, 1, k); q[-k:] *= np.linspace(1, 0, k); a = int(INI[i]*SR); q = q[:n-a]; v[a:a+len(q)] += q
    niv = np.sqrt((v[abs(v) > .01]**2).mean()); m = np.zeros(n, np.float32); b = 60/112; corte = INI[-2]-.35; r = np.random.default_rng(int(N)); ac = [(60,64,67),(57,60,64),(53,57,60),(55,59,62)]
    for j in range(int(corte/(b/2))):
        t = j*b/2; c = ac[j//8 % 4]; duda = INI[5] < t < INI[7]
        if not duda or j % 2 == 0: nota(m, t, c[(0,1,2,1,0,2,1,2)[j%8]]+(12 if t > INI[7] else 0), .5)
        if j % 4 == 0: nota(m, t, c[0]-12, .55, .8)
    m *= .1*niv/np.sqrt((m**2).mean()); k = int(1.6*SR); a = int(INI[7]*SR)-k; q = np.arange(k)/k; m[a:a+k] += .22*niv*q**2*np.sin(2*np.pi*np.cumsum(220*2**(2*q))/SR)*np.minimum(1, (1-q)/.02)     # sube antes de la respuesta
    for t in (*INI[1:-1], *[p[-1][1] for p in PAL[1:5]]): a = int(t*SR); k = min(int(.14*SR), n-a); q = np.arange(k)/SR; m[a:a+k] += .3*niv*np.exp(-q*30)*np.sin(2*np.pi*(430*q+1500*q*q))
    for j, c in enumerate((72, 76, 79, 84)): nota(m, INI[-3]+j*.08, c, .5*niv, .7)
    sp = np.fft.rfft(r.standard_normal(n)); fq = np.fft.rfftfreq(n, 1/SR); ru = np.fft.irfft(sp*np.exp(-((np.log(fq+1)-np.log(3200))/.55)**2), n); ru /= ru.std(); env = np.zeros(n)
    for a, b2, *_ in EV+COL:
        a, b2 = max(0, int(a*SR)), max(0, min(n, int(b2*SR))); q = np.arange(b2-a)/SR; env[a:b2] = np.minimum(1, np.minimum(q, q[::-1])/.03)*(.65+.35*np.sin(2*np.pi*7*q))
    y = np.clip(v+m+ru*env*.09*niv, -1, 1); assert np.isfinite(y).all(); y.astype(np.float32).tofile(f)
if __name__ == "__main__":
    if MODO == "hoja":
        ts = [.0]+[t for i in range(len(SEG)) for t in ((INI[i+1]-.15,) if i not in (1, 5) else (PAL[1][-1][1]-.2, INI[2]-.1) if i == 1 else (PAL[5][-1][1]-.7, INI[6]-.1))]+[INI[3]+1.2, DUR-1.3]
        F = [frame(t).resize((324, 576)) for t in ts]; S = Image.new("RGB", (324*6, 576*((len(F)+5)//6))); [S.paste(f, (324*(k%6), 576*(k//6))) for k, f in enumerate(F)]; S.save(f"{OUT}{N}-hoja.jpg", quality=88); print(N, round(DUR, 1), "s", len(F))
    elif MODO == "parte":
        p, q = int(sys.argv[3]), int(sys.argv[4]); ff = subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-c:v","libx264","-crf","23","-maxrate","2300k","-bufsize","4600k","-preset","fast","-threads","2","-pix_fmt","yuv420p",f"{OUT}{N}-{p}.mp4"], stdin=subprocess.PIPE)
        for f in range(NF*p//q, NF*(p+1)//q): ff.stdin.write(frame(f/FPS).tobytes())
        ff.stdin.close(); assert ff.wait() == 0
    else:
        im = Image.fromarray(frame(DUR, portada=True).clip(0, 255).astype(np.uint8)); pon(im, texto("¿QUÉ ANIMAL", 112), 330, 9); pon(im, texto(f"SALE DE UN {N}?", 118, "#fbcf1f"), 480, 9); im.save(f"{OUT}{N}-portada.jpg", quality=92)
        q = max(4, os.cpu_count()); ps = [subprocess.Popen([sys.executable, sys.argv[0], "parte", N, str(p), str(q)]) for p in range(q)]; audio(f"{OUT}{N}.f32"); assert all([p.wait() == 0 for p in ps]); out = f"{OUT}que-animal-sale-de-un-{N}.mp4"
        open(f"{OUT}{N}.txt", "w").write("".join(f"file '{N}-{p}.mp4'\n" for p in range(q)))
        subprocess.run(["ffmpeg","-v","error","-y","-f","concat","-i",f"{OUT}{N}.txt","-f","f32le","-ar",str(SR),"-ac","1","-i",f"{OUT}{N}.f32","-map","0:v","-map","1:a","-c:v","copy","-af","loudnorm=I=-14:TP=-1.5:LRA=11","-ar",str(SR),"-c:a","aac","-b:a","160k","-movflags","+faststart",out], check=True)
        [os.remove(x) for x in [f"{OUT}{N}.f32", f"{OUT}{N}.txt", *[f"{OUT}{N}-{p}.mp4" for p in range(q)]]]; mb = os.path.getsize(out)/1e6; print(out, round(DUR, 1), "s", round(mb, 1), "MB"); assert mb < 10, "Chrome solo deja subir 10 MB"
