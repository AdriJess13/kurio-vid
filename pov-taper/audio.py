import json, subprocess, wave, numpy as np
SR, FPS, TAU = 44100, 30, 2 * np.pi
CH = [7, 14, 19, 23, 29, 33, 39, 43]
L = json.load(open('voz.json')); rng = np.random.default_rng(7)
raw = subprocess.run('ffmpeg -v error -i voz.mp3 -f f32le -ac 1 -ar 44100 -'.split(), stdout=subprocess.PIPE, check=True).stdout
v = np.frombuffer(raw, np.float32).astype(float); v *= .8 / np.abs(v).max()
# pausas extra (s) antes de cada línea: rótulos de capítulo y silencio previo al giro
gap = {c: .3 for c in CH} | {c + 1: .45 for c in CH} | {41: .5, 45: .35, 46: .3, 47: .25}
off, parts, cut, M = 0, [], 0, []
for i, l in enumerate(L):
    if i in gap: m = int((L[i-1][-1][2] + l[0][1]) / 2 * SR); parts += [v[cut:m], np.zeros(int(gap[i] * SR))]; cut = m; off += gap[i]
    M.append([[w, round(a + off, 3), round(b + off, 3)] for w, a, b in l])
v = np.concatenate(parts + [v[cut:]]); L = M
N = int(np.ceil((L[-1][-1][2] + .35) * FPS)); NS = N * SR // FPS; DUR = N / FPS
json.dump(dict(n=N, L=L, ch=CH), open('build/tl.json', 'w'))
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
for t0, t1, cs, bpm, mode in [(0, at(7)-.3, A, 96, 2), (at(8), at(19)-.3, A, 104, 2), (at(20), at(22), B, 66, 0), (at(22), at(23)-.3, A, 80, 1), (at(24), at(27, 4)-.5, C, 120, 3), (at(28), at(29)-.3, A, 92, 1),
                              (at(30), at(33)-.3, [[x+2 for x in c] for c in A], 108, 2), (at(34), at(35)-.4, C, 70, 0), (at(38), at(39)-.3, B, 66, 0), (at(40), at(41, 9)-.5, A, 88, 1), (at(41, 9), at(43)-.3, A, 84, 1), (at(44), at(45, 4)-.5, A, 96, 2), (at(45, 4), at(47)-.5, A, 100, 2), (at(47), DUR, A, 96, 2)]:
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
for i, w in [(0,6),(2,0),(4,3),(8,0),(9,4),(10,4),(10,8),(11,0),(11,4),(13,3),(16,3),(17,5),(18,4),(20,5),(20,8),(22,1),(26,3),(30,3),(30,8),(36,7),(38,6),(40,0),(40,2),(44,0),(47,2),(47,4)]: pop(at(i, w), 72 + (i + w) % 5 * 2)
for i, w in [(0,0),(6,7),(12,0),(28,8),(31,7),(32,0),(41,9),(45,4)]: ding(at(i, w))
for i, w in [(24,2),(25,0),(35,0)]: boom(at(i, w))
for k in range(3): buzz(at(34) + k * .9)
riser(at(41, 9) - .1); riser(at(45, 4) - .1, 1.4); whoosh(at(45))
V = np.zeros(NS); V[:min(NS, len(v))] = v[:NS]
env = np.convolve(np.abs(V), np.ones(8820) / 8820, 'same'); mus *= .5 * (1 - .5 * np.clip(env / .06, 0, 1))
mix = np.tanh((V * 1.1 + mus * .8 + fx * .6) * 1.65)
f = int(.03 * SR); mix[:, -f:] *= np.linspace(1, 0, f)
assert np.isfinite(mix).all() and np.abs(mix).max() > .1 and mix.shape == (2, NS)
with wave.open('build/audio.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * .92 * 32767).astype('<i2').tobytes())
