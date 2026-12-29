import json, subprocess, sys, wave, numpy as np
SR, FPS, TAU = 44100, 30, 2 * np.pi
V = sys.argv[1]; LG = V == 'largo'; OUT = f'build/{V}'
CH = [5, 10, 14, 18, 21, 25, 28, 33] if LG else []
L = json.load(open(f'{V}/voz.json')); rng = np.random.default_rng(7)
raw = subprocess.run(f'ffmpeg -v error -i {V}/voz.mp3 -f f32le -ac 1 -ar 44100 -'.split(), stdout=subprocess.PIPE, check=True).stdout
v = np.frombuffer(raw, np.float32).astype(float); v *= .8 / np.abs(v).max()
# pausas extra (s) antes de cada línea: rótulos de capítulo y silencio previo al giro
gap = {c: .3 for c in CH} | {c + 1: .45 for c in CH} | ({35: .4, 37: .7, 38: .3, 41: .3} if LG else {5: .15, 7: .45, 9: .2})
off, parts, cut, M = 0, [], 0, []
for i, l in enumerate(L):
    if i in gap: m = int((L[i-1][-1][2] + l[0][1]) / 2 * SR); parts += [v[cut:m], np.zeros(int(gap[i] * SR))]; cut = m; off += gap[i]
    M.append([[w, round(a + off, 3), round(b + off, 3)] for w, a, b in l])
v = np.concatenate(parts + [v[cut:]]); L = M
N = int(np.ceil((L[-1][-1][2] + .35) * FPS)); NS = N * SR // FPS; DUR = N / FPS
json.dump(dict(n=N, L=L, ch=CH, w=1920 if LG else 1080, h=1080 if LG else 1920), open(f'{OUT}/tl.json', 'w'))
at = lambda i, w=0: L[i][w][1]
mus, fx = np.zeros((2, NS)), np.zeros((2, NS))
span = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(b, x, t0, g=1, pan=.5):
    i = max(0, int(t0 * SR)); n = max(0, min(len(x), NS - i))
    b[0, i:i+n] += x[:n] * g * (1 - pan) * 2; b[1, i:i+n] += x[:n] * g * pan * 2
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))
def pluck(m, d=1.4): t = span(d); f = hz(m); return (np.sin(TAU*f*t) + .35*np.sin(TAU*2*f*t)*np.exp(-6*t) + .12*np.sin(TAU*4*f*t)*np.exp(-14*t)) * np.exp(-3.2*t) * np.minimum(t*200, 1)
def pad(m, d): t = span(d); return sum(np.sin(TAU*hz(m)*k*t + k) / k**2 for k in (.998, 1.003, 2)) * np.minimum(1, np.minimum(t, d - t) / .5) * .4
noise = lambda d: rng.standard_normal(int(d * SR))
# música: (inicio, fin, acordes, bpm, modo)
A, B, C = [[48,55,64,67],[45,52,60,64],[41,53,57,60],[43,55,59,62]], [[45,52,57,60],[41,48,57,60]], [[38,45,50,53],[34,46,50,53]]
UP = [[x + 2 for x in c] for c in A]
MUS = [(0, at(0, 9), A, 100, 2), (at(1), at(4)-.1, B, 72, 0), (at(4), at(5)-.3, A, 100, 2), (at(6), at(10)-.3, UP, 112, 2), (at(11), at(12, 6)-.1, C, 100, 3), (at(12, 6), at(14)-.3, A, 100, 2),
       (at(15), at(18)-.3, UP, 108, 2), (at(19), at(20, 9), UP, 116, 2), (at(20, 9), at(21)-.3, C, 116, 3), (at(22), at(23), A, 108, 2), (at(23), at(25)-.3, B, 80, 1), (at(26), at(27, 4), UP, 104, 2), (at(27, 4), at(28)-.3, C, 100, 3),
       (at(29), at(32, 13)-.3, B, 66, 0), (at(34), at(35)-.5, B, 66, 0), (at(35), at(37)-.8, A, 76, 1), (at(38), at(41)-.4, A, 88, 1), (at(41), DUR, A, 100, 2)] if LG else [
       (0, at(0, 8), UP, 116, 2), (at(0, 8), at(1, 5), C, 116, 3), (at(1, 5), at(5)-.1, UP, 116, 2), (at(5), at(6)-.2, B, 70, 0), (at(6), at(7)-.5, C, 96, 3), (at(7), at(8, 7)-.4, A, 100, 1), (at(8, 7), DUR, UP, 116, 2)]
for t0, t1, cs, bpm, mode in MUS:
    q = 60 / bpm; j = 0
    while t0 + j * q / 2 < t1 - .05:
        t = t0 + j * q / 2; c = cs[j // 8 % len(cs)]
        if j % 8 == 0:
            for m in c[1:]: put(mus, pad(m, min(4 * q + .4, t1 - t + .2)), t, .1)
            put(mus, pluck(c[0] - 12, 2), t, .4)
        if mode and mode < 3 and (mode == 2 or j % 2 == 0): put(mus, pluck(c[1 + [0,2,1,2,0,1,2,1][j % 8]] + 12), t, .16, .35 + .3 * (j % 2))
        if mode == 2:
            if j % 4 == 0: x = span(.2); put(mus, np.sin(TAU * (50*x + 6*(1 - np.exp(-30*x)))) * np.exp(-16*x), t, .4)
            put(mus, band(noise(.06), 6000, 14000) * np.exp(-70 * span(.06)), t, .07, .6)
        if mode == 3: put(mus, pluck(c[0], .4), t, .4)
        j += 1
def pop(t0, m=76): t = span(.16); put(fx, np.sin(TAU * hz(m) * (t + .5*t*t)) * np.exp(-26*t), t0, .22)
def whoosh(t0, d=.5): x = span(d); put(fx, band(noise(d), 500, 5000) * np.sin(np.pi * x / d) ** 3, t0 - d / 2, .3)
def ding(t0):
    for m in (84, 88, 91): put(fx, pluck(m, 1.2), t0 + (m - 84) * .012, .12)
def boom(t0): t = span(1.6); put(fx, np.sin(TAU * (38*t + 5*(1 - np.exp(-9*t)))) * np.exp(-3*t) + band(noise(1.6), 60, 500) * np.exp(-4*t) * .5, t0, .55)
def riser(t1, d=2.2): t = span(d); f = 180 * 2 ** (2.2 * t / d); put(fx, (np.sin(TAU * np.cumsum(f) / SR) * .5 + band(noise(d), 800, 7000) * .35) * (t / d) ** 2.2, t1 - d, .28)
def buzz(t0): t = span(.55); put(fx, np.sign(np.sin(TAU * 150 * t)) * np.minimum(1, (.55 - t) * 30) * .4, t0, .12)
for c in CH: whoosh(at(c) - .15); ding(at(c) + .1)
POP, DING, BOOM, RISE = ([(0,9),(4,0),(6,5),(8,2),(9,5),(11,5),(11,14),(13,6),(15,2),(15,6),(15,11),(17,2),(17,4),(20,9),(20,10),(20,11),(23,7),(24,9),(24,15),(26,1),(29,7),(32,3),(32,8),(38,7),(39,2),(39,5),(41,5),(41,7)],
    [(0,0),(6,7),(12,8),(19,0),(24,17),(35,7),(37,3),(39,0)], [(1,3),(12,0),(16,4),(17,8),(20,12),(27,4),(30,6),(31,4),(34,8)], [(12,0),(30,6),(37,3)]) if LG else (
    [(1,0),(3,0),(4,0),(4,4),(6,4),(7,2),(7,5),(7,8),(9,5),(9,7)], [(0,0),(2,0),(6,7),(7,0),(8,11)], [(0,11),(1,7),(2,3),(3,7),(5,5)], [(5,5),(7,0)])
for i, w in POP: pop(at(i, w), 72 + (i + w) % 5 * 2)
for i, w in DING: ding(at(i, w))
for i, w in BOOM: boom(at(i, w))
for i, w in RISE: riser(at(i, w) - .08, 1.6)
def beep(t0, f=420, d=.16): t = span(d); put(fx, np.sign(np.sin(TAU * f * t)) * np.minimum(1, (d - t) * 60) * .3, t0, .14)
for k in range(3): beep(at(1, 1) + k * .22 if LG else at(0, 11) + k * .2)
if LG:
    for k in range(9): pop(at(9) + k * .33, 80 + k)
    whoosh(at(39, 6))
vo = np.zeros(NS); vo[:min(NS, len(v))] = v[:NS]
env = np.convolve(np.abs(vo), np.ones(8820) / 8820, 'same'); mus *= .5 * (1 - .5 * np.clip(env / .06, 0, 1))
mix = np.tanh((vo * 1.1 + mus * .8 + fx * .6) * 1.65)
f = int(.03 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
assert np.isfinite(mix).all() and np.abs(mix).max() > .1 and mix.shape == (2, NS)
with wave.open(f'{OUT}/audio.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * .92 * 32767).astype('<i2').tobytes())
