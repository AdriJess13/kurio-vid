import json, subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 38; SR = 44100; TAU = 2 * np.pi; N = DUR * SR
T = [.05, 5.25, 8.75, 11.95, 17.95, 21.2, 26.4, 28.7, 33, 35.95]
WORDS = [[(w, T[i] + a, T[i] + b) for w, a, b in l] for i, l in enumerate(json.load(open('vo/words.json')))]
rng = np.random.default_rng(7)
span = lambda d: np.arange(int(round(d * SR))) / SR
def filt(x, fc, btype='low'): return lfilter(*butter(2, np.array(fc) / (.5 * SR), btype=btype), x)
def put(m, x, t0, g=1, pan=.5):
    i = int(round(t0 * SR)); n = max(0, min(len(x), N - i))
    if n: m[0, i:i+n] += x[:n] * g * 2 * (1 - pan); m[1, i:i+n] += x[:n] * g * 2 * pan
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
noise = lambda d: rng.standard_normal(int(round(d * SR)))
def bass(m, d=.42): t = span(d); return (np.sin(TAU*hz(m)*t) + .4*np.sin(2*TAU*hz(m)*t)*np.exp(-6*t)) * np.exp(-4*t) * np.minimum(1, t*200)
def pluck(m, d=.5): t = span(d); return sum(np.sin(TAU*hz(m)*k*t) / k**1.4 * np.exp(-(5+3*k)*t) for k in range(1, 6)) * np.minimum(1, t*300)
def kick(): t = span(.3); return np.sin(TAU*(48*t + 5*(1-np.exp(-30*t)))) * np.exp(-11*t)
def snap(): return filt(noise(.12), [1500, 5500], 'band') * np.exp(-45*span(.12)) * 2.5
def hat(): return filt(noise(.06), 8000, 'high') * np.exp(-70*span(.06))
def whoosh(d=.38): t = span(d); return filt(noise(d), [500, 3800], 'band') * np.sin(np.pi*t/d)**3
def pop(f=520): t = span(.13); return np.sin(TAU*(f*t + 900*t*t)) * np.exp(-26*t)
def ding(m=88): t = span(.9); return (np.sin(TAU*hz(m)*t) + .5*np.sin(TAU*hz(m)*2.76*t)) * np.exp(-6*t)
def hit(): t = span(1.1); return np.sin(TAU*(38*t + 7*(1-np.exp(-14*t)))) * np.exp(-3.6*t) + .5*filt(noise(1.1), 900) * np.exp(-9*t)
def screech(): t = span(.75); return filt(np.sign(np.sin(TAU*(1250*t - 330*t*t + 3*np.sin(TAU*31*t)))) + .7*noise(.75), [900, 3500], 'band') * np.sin(np.pi*t/.75)**.6
def riser(d): t = span(d); u = t/d; return (np.sin(TAU*(150*t + 300*t*t/d)) + .6*np.sin(TAU*(226*t + 452*t*t/d)) + .5*filt(noise(d), 5000, 'high')) * u**2
def engine(d): t = span(d); return filt(np.sign(np.sin(TAU*(75*t - 9*t*t))) + .4*noise(d), 260) * np.minimum(1, t*2) * np.minimum(1, (d-t)*3)
mus, sfx, vo = (np.zeros((2, N)) for _ in range(3))
B = .5; LINE = [33, 40, 36, 40, 31, 38, 35, 38, 29, 36, 33, 36, 28, 35, 32, 40]; RIFF = [57, 60, 64, 63, 55, 59, 62, 61, 53, 57, 60, 59, 52, 56, 59, 62]
for k in range(int(DUR/B)):  # music: sparse in class, full once the car arrives, mute before the last line
    t = k*B; big = 20.8 < t < 26.3
    if 25.9 < t < 28.2 or 32.3 < t < 35.9: continue
    put(mus, bass(LINE[k % 16] + 12), t, .5)
    if k % 2: put(mus, snap(), t, .35, .62)
    if not 11.9 < t < 17.9 or k % 2 == 0: put(mus, pluck(RIFF[k % 16] + 12), t + B/2, .16, .3)
    if big or t < 5 or 28 < t < 32: put(mus, kick(), t, .55); put(mus, hat(), t + B/2, .25, .7)
    if big: put(mus, pluck(LINE[k % 16] + 24, .8), t, .3, .4); put(mus, hat(), t + B/4, .15, .3)
for m in (45, 52, 57, 60): put(mus, filt(sum(np.sin(TAU*hz(m)*r*span(4.1)) for r in (1, 1.004, 2)), 900) * np.minimum(1, span(4.1)) , 28.3, .035)
for f, g, *at in [(whoosh, .5, 3.2, 5.1, 8.6, 11.8, 14.3, 17.8, 21.05, 24.65, 26.25, 28.55, 35.8), (pop, .3, .95, 9.7, 12.6, 21.7, 22, 22.3, 22.6, 36.2, 36.95),
                  (ding, .22, 1.62, 33.05, 35.05), (hit, .9, 3.4, 27.92), (hit, .5, 16.95, 21.2), (screech, .22, 19.9)]:
    for t in at: put(sfx, f(), t, g)
put(sfx, engine(2.4), 18, .5, .4); put(sfx, riser(1.55), 26.35, .3)
for k in range(8): put(sfx, kick(), 21.3 + k*.42, .5, .4 + .2*(k % 2))
for t in (24.95, 25.5, 26.05, 31.95): put(sfx, kick(), t, .8); put(sfx, kick(), t + .17, .5)
for i, t in enumerate(T):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'vo/{i}.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    x = np.frombuffer(raw, 'f4'); put(vo, x / np.sqrt(np.mean(x[np.abs(x) > .02]**2)) * .17, t)
env = filt(np.abs(vo[0]), 6); LIP = np.clip(env[::SR//30] * 9, 0, 1)
mix = vo + sfx * .55 + mus * .55 * (1 - .5*np.clip(env*12, 0, 1))
mix = np.tanh(mix * 1.35) * .9
assert np.isfinite(mix).all() and np.abs(mix).max() > .1 and mix.shape == (2, N)
